import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Zap, Loader2, RefreshCw, Vibrate, BadgeCheck, Gamepad2, Circle, SlidersHorizontal, Activity } from 'lucide-react';
import { isWebHIDSupported, requestGamingGearDevice, runWebHIDDiagnostics } from '@/lib/webhid/hidManager';
import { HallEffectCircularityAnalyzer } from '@/lib/webhid/protocols/circularityAnalyzer';
import { WebHIDDiagnosticResult } from '@/lib/webhid/types';
import { useLanguage } from '@/i18n/LanguageContext';
import { getTesterWidgetsT } from '@/i18n/testerWidgetsTranslations';

export type GamepadTesterProps = {
    displayMode?: 'modal' | 'inline';
    mode?: 'customer' | 'technician';
    testPhase?: 'PRE_REPAIR' | 'POST_REPAIR';
    passStreak?: number;
    initialReportedIssues?: string[];
    onClose?: () => void;
    onTestComplete?: (result: any) => void;
};

// Standard Gamepad Button Mapping (W3C Standard Gamepad specification)
export const STANDARD_BUTTONS = [
    { index: 0, id: 'btn_a', label: 'A / ✕', name: 'Button A (Cross)', group: 'action' },
    { index: 1, id: 'btn_b', label: 'B / ○', name: 'Button B (Circle)', group: 'action' },
    { index: 2, id: 'btn_x', label: 'X / □', name: 'Button X (Square)', group: 'action' },
    { index: 3, id: 'btn_y', label: 'Y / △', name: 'Button Y (Triangle)', group: 'action' },
    { index: 4, id: 'btn_lb', label: 'LB / L1', name: 'Left Bumper (LB/L1)', group: 'bumper' },
    { index: 5, id: 'btn_rb', label: 'RB / R1', name: 'Right Bumper (RB/R1)', group: 'bumper' },
    { index: 6, id: 'btn_lt', label: 'LT / L2', name: 'Left Trigger (LT/L2)', group: 'trigger' },
    { index: 7, id: 'btn_rt', label: 'RT / R2', name: 'Right Trigger (RT/R2)', group: 'trigger' },
    { index: 8, id: 'btn_back', label: 'View / Share', name: 'Back / Select / Share', group: 'menu' },
    { index: 9, id: 'btn_start', label: 'Menu / Options', name: 'Start / Options', group: 'menu' },
    { index: 10, id: 'btn_ls', label: 'LS / L3', name: 'Left Stick Click (L3)', group: 'stick_click' },
    { index: 11, id: 'btn_rs', label: 'RS / R3', name: 'Right Stick Click (R3)', group: 'stick_click' },
    { index: 12, id: 'btn_dpad_up', label: 'D-Pad ↑', name: 'D-Pad Up', group: 'dpad' },
    { index: 13, id: 'btn_dpad_down', label: 'D-Pad ↓', name: 'D-Pad Down', group: 'dpad' },
    { index: 14, id: 'btn_dpad_left', label: 'D-Pad ←', name: 'D-Pad Left', group: 'dpad' },
    { index: 15, id: 'btn_dpad_right', label: 'D-Pad →', name: 'D-Pad Right', group: 'dpad' },
    { index: 16, id: 'btn_home', label: 'Guide / Home', name: 'Home / PS / Xbox Button', group: 'menu' },
];

export default function GamepadTester({
    displayMode = 'inline',
    mode = 'customer',
    testPhase = 'POST_REPAIR',
    passStreak = 0,
    initialReportedIssues = [],
    onClose,
    onTestComplete
}: GamepadTesterProps) {
    const { lang } = useLanguage();
    const gt = getTesterWidgetsT(lang).gamepad;
    const [connectedIndex, setConnectedIndex] = useState<number | null>(null);
    const [gamepadName, setGamepadName] = useState<string>('');
    const [buttonStates, setButtonStates] = useState<boolean[]>(new Array(17).fill(false));
    const [buttonValues, setButtonValues] = useState<number[]>(new Array(17).fill(0));
    const [buttonPressCounts, setButtonPressCounts] = useState<number[]>(new Array(17).fill(0));
    
    // Axes: [LeftX, LeftY, RightX, RightY]
    const [axes, setAxes] = useState<[number, number, number, number]>([0, 0, 0, 0]);

    // Stick Drift stats (null = chưa đo, tránh hiện 0.0% giả khi chưa cắm tay cầm)
    // Rolling resting window (up to 120 samples ≈ 2s @60Hz) instead of single last frame
    const [leftRestOffset, setLeftRestOffset] = useState<number | null>(null);
    const [rightRestOffset, setRightRestOffset] = useState<number | null>(null);
    const [leftRestMax, setLeftRestMax] = useState<number | null>(null);
    const [rightRestMax, setRightRestMax] = useState<number | null>(null);
    const leftRestBufRef = useRef<number[]>([]);
    const rightRestBufRef = useRef<number[]>([]);
    const [leftMaxOffset, setLeftMaxOffset] = useState<number>(0);
    const [rightMaxOffset, setRightMaxOffset] = useState<number>(0);
    const [leftCircularityError, setLeftCircularityError] = useState<number | null>(null);
    const [rightCircularityError, setRightCircularityError] = useState<number | null>(null);
    const [leftSampledBins, setLeftSampledBins] = useState<number>(0);
    const [rightSampledBins, setRightSampledBins] = useState<number>(0);
    const [ltMax, setLtMax] = useState<number>(0);
    const [rtMax, setRtMax] = useState<number>(0);
    const leftAnalyzerRef = useRef<HallEffectCircularityAnalyzer>(new HallEffectCircularityAnalyzer());
    const rightAnalyzerRef = useRef<HallEffectCircularityAnalyzer>(new HallEffectCircularityAnalyzer());
    const lastCircularityUpdateRef = useRef<number>(0);

    // Circularity Error estimation
    const [leftPoints, setLeftPoints] = useState<Array<[number, number]>>([]);
    const [rightPoints, setRightPoints] = useState<Array<[number, number]>>([]);

    // Vibration feedback status & inline notice (zero native alert())
    const [vibrating, setVibrating] = useState<boolean>(false);
    const [vibrationSupported, setVibrationSupported] = useState<boolean>(true);
    const [notice, setNotice] = useState<string | null>(null);

    // Performance & Polling rate
    const [pollingRate, setPollingRate] = useState<number>(0);
    const frameCountRef = useRef<number>(0);
    const lastFpsCalcRef = useRef<number>(performance.now());
    const prevButtonStatesRef = useRef<boolean[]>(new Array(17).fill(false));


    // WebHID Direct Hardware-Grade Telemetry State
    const [hidResult, setHidResult] = useState<WebHIDDiagnosticResult | null>(null);
    const [isConnectingHid, setIsConnectingHid] = useState(false);
    const [isMounted, setIsMounted] = useState<boolean>(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    const handleConnectWebHID = async () => {
        if (!isWebHIDSupported()) {
            setNotice("Trình duyệt không hỗ trợ WebHID API. Vui lòng mở trang trên Google Chrome hoặc Microsoft Edge.");
            return;
        }
        setNotice(null);
        setIsConnectingHid(true);
        try {
            const dev = await requestGamingGearDevice();
            if (dev) {
                const diag = await runWebHIDDiagnostics(dev, 'gamepad');
                setHidResult(diag);
                if (diag.pollingRateHz) {
                    setPollingRate(diag.pollingRateHz);
                }
            }
        } catch (err: any) {
            console.error("Gamepad WebHID connection error:", err);
        } finally {
            setIsConnectingHid(false);
        }
    };

    // Focus controls for technician mode
    const [focusControls, setFocusControls] = useState<string[]>(initialReportedIssues || []);

    // ── 1. Gamepad Detection & Loop ──────────────────────────────────────────
    const scanGamepads = useCallback(() => {
        if (typeof window === 'undefined' || !navigator.getGamepads) return;
        const pads = navigator.getGamepads();
        for (let i = 0; i < pads.length; i++) {
            const pad = pads[i];
            if (pad && pad.connected) {
                setConnectedIndex(pad.index);
                setGamepadName(pad.id || `Gamepad #${pad.index + 1}`);
                return pad;
            }
        }
        return null;
    }, []);

    useEffect(() => {
        const handleConnected = (e: GamepadEvent) => {
            setConnectedIndex(e.gamepad.index);
            setGamepadName(e.gamepad.id || 'Gamepad');
        };

        const handleDisconnected = (e: GamepadEvent) => {
            if (connectedIndex === e.gamepad.index) {
                setConnectedIndex(null);
                setGamepadName('');
            }
        };

        window.addEventListener('gamepadconnected', handleConnected);
        window.addEventListener('gamepaddisconnected', handleDisconnected);

        // Initial scan
        scanGamepads();

        return () => {
            window.removeEventListener('gamepadconnected', handleConnected);
            window.removeEventListener('gamepaddisconnected', handleDisconnected);
        };
    }, [connectedIndex, scanGamepads]);

    // ── 2. Real-Time Read Loop via requestAnimationFrame ──────────────────────
    useEffect(() => {
        let animId: number;

        const updateLoop = () => {
            if (typeof window !== 'undefined' && navigator.getGamepads && connectedIndex !== null) {
                const pads = navigator.getGamepads();
                const pad = pads[connectedIndex];

                if (pad && pad.connected) {
                    // Update buttons
                    const currentButtons: boolean[] = [];
                    const currentValues: number[] = [];

                    pad.buttons.forEach((btn, idx) => {
                        const pressed = btn.pressed || btn.value > 0.15;
                        currentButtons[idx] = pressed;
                        currentValues[idx] = btn.value;

                        // Increment press counter on transition from false -> true
                        if (pressed && !prevButtonStatesRef.current[idx]) {
                            setButtonPressCounts(prev => {
                                const next = [...prev];
                                next[idx] = (next[idx] || 0) + 1;
                                return next;
                            });
                        }
                    });

                    prevButtonStatesRef.current = currentButtons;
                    setButtonStates(currentButtons);
                    setButtonValues(currentValues);
                    if (currentValues[6] !== undefined) {
                        const ltVal = Number(currentValues[6].toFixed(4));
                        setLtMax(prev => Math.max(prev, ltVal));
                    }
                    if (currentValues[7] !== undefined) {
                        const rtVal = Number(currentValues[7].toFixed(4));
                        setRtMax(prev => Math.max(prev, rtVal));
                    }

                    // Update Axes
                    const lx = Number(pad.axes[0]?.toFixed(4) || 0);
                    const ly = Number(pad.axes[1]?.toFixed(4) || 0);
                    const rx = Number(pad.axes[2]?.toFixed(4) || 0);
                    const ry = Number(pad.axes[3]?.toFixed(4) || 0);

                    setAxes([lx, ly, rx, ry]);

                    // Calculate Rest Offset, Drift & real Circularity Error
                    const lOffset = Math.hypot(lx, ly);
                    const rOffset = Math.hypot(rx, ry);
                    leftAnalyzerRef.current.processSample(lx, ly);
                    rightAnalyzerRef.current.processSample(rx, ry);

                    // When stick is near resting center (released), collect rolling window (~2s) and compute avg/max
                    if (lOffset < 0.25) {
                        const buf = leftRestBufRef.current;
                        buf.push(lOffset);
                        if (buf.length > 120) buf.shift();
                        const avgL = buf.reduce((a, b) => a + b, 0) / buf.length;
                        const maxL = Math.max(...buf);
                        setLeftRestOffset(Number(avgL.toFixed(4)));
                        setLeftRestMax(Number(maxL.toFixed(4)));
                    } else {
                        setLeftMaxOffset(prev => Math.max(prev, Number(lOffset.toFixed(4))));
                        setLeftPoints(prev => prev.length < 200 ? [...prev, [lx, ly]] : prev);
                    }

                    if (rOffset < 0.25) {
                        const buf = rightRestBufRef.current;
                        buf.push(rOffset);
                        if (buf.length > 120) buf.shift();
                        const avgR = buf.reduce((a, b) => a + b, 0) / buf.length;
                        const maxR = Math.max(...buf);
                        setRightRestOffset(Number(avgR.toFixed(4)));
                        setRightRestMax(Number(maxR.toFixed(4)));
                    } else {
                        setRightMaxOffset(prev => Math.max(prev, Number(rOffset.toFixed(4))));
                        setRightPoints(prev => prev.length < 200 ? [...prev, [rx, ry]] : prev);
                    }

                    // Update Circularity report ~4x/sec (avoid redundant recomputation every frame)
                    const nowTs = performance.now();
                    if (nowTs - lastCircularityUpdateRef.current >= 250) {
                        const lRep = leftAnalyzerRef.current.computeReport();
                        const rRep = rightAnalyzerRef.current.computeReport();
                        setLeftCircularityError(lRep.circularityErrorPercent);
                        setRightCircularityError(rRep.circularityErrorPercent);
                        setLeftSampledBins(lRep.sampledBins);
                        setRightSampledBins(rRep.sampledBins);
                        lastCircularityUpdateRef.current = nowTs;
                    }

                    // Browser rAF sampling rate (NOT true USB hardware polling rate)
                    frameCountRef.current++;
                    const now = performance.now();
                    if (now - lastFpsCalcRef.current >= 1000) {
                        setPollingRate(frameCountRef.current);
                        frameCountRef.current = 0;
                        lastFpsCalcRef.current = now;
                    }
                }
            }

            animId = requestAnimationFrame(updateLoop);
        };

        animId = requestAnimationFrame(updateLoop);
        return () => cancelAnimationFrame(animId);
    }, [connectedIndex]);

    // ── 3. Vibration / Haptic Feedback Test ──────────────────────────────────
    const triggerVibration = async () => {
        if (connectedIndex === null) return;

        try {
            const pads = navigator.getGamepads();
            const pad = pads[connectedIndex];
            // @ts-ignore
            const actuator = pad?.vibrationActuator || pad?.hapticActuators?.[0];

            if (actuator && typeof actuator.playEffect === 'function') {
                setVibrating(true);
                await actuator.playEffect('dual-rumble', {
                    startDelay: 0,
                    duration: 600,
                    weakMagnitude: 0.7,
                    strongMagnitude: 1.0,
                });
                setTimeout(() => setVibrating(false), 600);
            } else {
                setVibrationSupported(false);
                setNotice('Tay cầm này hoặc kết nối Bluetooth hiện tại không phản hồi motor rung qua trình duyệt.');
            }
        } catch (err) {
            console.error('Vibration test error:', err);
            setVibrationSupported(false);
        }
    };

    // ── 4. Reset & Simulation Helpers ─────────────────────────────────────────
    const resetTester = () => {
        setButtonPressCounts(new Array(17).fill(0));
        setLeftRestOffset(null);
        setRightRestOffset(null);
        setLeftRestMax(null);
        setRightRestMax(null);
        leftRestBufRef.current = [];
        rightRestBufRef.current = [];
        setLeftMaxOffset(0);
        setRightMaxOffset(0);
        setLeftCircularityError(null);
        setRightCircularityError(null);
        setLeftSampledBins(0);
        setRightSampledBins(0);
        setLtMax(0);
        setRtMax(0);
        setLeftPoints([]);
        setRightPoints([]);
        setAxes([0, 0, 0, 0]);
        setNotice(null);
        leftAnalyzerRef.current.reset();
        rightAnalyzerRef.current.reset();
    };


    // ── 5. Diagnostic Severity Calculation ───────────────────────────────────
    const getDriftSeverity = (offset: number | null) => {
        if (offset === null) {
            return {
                label: lang === 'vi' ? 'CHƯA ĐO' : lang === 'en' ? 'UNMEASURED' : '—',
                color: 'text-zinc-600 bg-zinc-100 border-zinc-200'
            };
        }
        if (offset < 0.06) {
            return { label: lang === 'vi' ? 'TÂM CHUẨN (PERFECT)' : lang === 'en' ? 'CENTERED (PERFECT)' : lang === 'ko' ? '중심 정상 (PERFECT)' : lang === 'ja' ? '正常 (PERFECT)' : '归中正常 (PERFECT)', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
        }
        if (offset < 0.12) {
            return { label: lang === 'vi' ? 'RƠ NHẸ (DRIFT CẢNH BÁO)' : lang === 'en' ? 'SLIGHT PLAY (WARNING)' : lang === 'ko' ? '미세 유격 (주의)' : lang === 'ja' ? '軽微なズレ (注意)' : '轻微虚位 (警告)', color: 'text-amber-700 bg-amber-50 border-amber-200' };
        }
        return { label: lang === 'vi' ? 'TRÔI NẶNG (STICK DRIFT LỖI)' : lang === 'en' ? 'STICK DRIFT (FAIL)' : lang === 'ko' ? '심각한 쏠림 (불량)' : lang === 'ja' ? 'ドリフト異常 (不良)' : '严重漂移 (故障)', color: 'text-rose-700 bg-rose-50 border-rose-200' };
    };

    const leftDriftInfo = getDriftSeverity(leftRestOffset);
    const rightDriftInfo = getDriftSeverity(rightRestOffset);

    // ── 6. Save Hardware Test Run (Technician Mode) ───────────────────────────
    const handleCompleteTechnicianTest = () => {
        if (!onTestComplete) return;

        const lVal = leftRestOffset ?? 0;
        const rVal = rightRestOffset ?? 0;
        const hasLeftDrift = leftRestOffset !== null && leftRestOffset >= 0.12;
        const hasRightDrift = rightRestOffset !== null && rightRestOffset >= 0.12;
        const hasWarningDrift = !hasLeftDrift && !hasRightDrift && ((leftRestOffset !== null && leftRestOffset >= 0.06) || (rightRestOffset !== null && rightRestOffset >= 0.06));
        const hasSevereIssue = hasLeftDrift || hasRightDrift;

        const failedControls: string[] = [];
        if (hasLeftDrift) failedControls.push('left_analog_drift');
        if (hasRightDrift) failedControls.push('right_analog_drift');

        const resultStatus = hasSevereIssue ? 'FAIL' : 'PASS';
        const leftReport = leftAnalyzerRef.current.computeReport();
        const rightReport = rightAnalyzerRef.current.computeReport();

        const payload = {
            result: resultStatus,
            type: 'gamepad',
            tester_type: 'gamepad',
            tester_profile: 'STANDARD_GAMEPAD',
            gamepad_id: gamepadName,
            polling_rate: pollingRate > 0 ? pollingRate : null,
            polling_rate_source: 'BROWSER_RAF',
            stick_left: {
                rest_drift: leftRestOffset,
                rest_drift_max: leftRestMax,
                rest_sample_count: leftRestBufRef.current.length,
                max_reach: leftMaxOffset,
                has_drift: hasLeftDrift,
                circularity_error_pct: leftReport.sampledBins >= 65 ? leftReport.circularityErrorPercent : null,
                circularity_grade: leftReport.sampledBins >= 65 ? leftReport.grade : null,
                circularity_sampled_bins: leftReport.sampledBins,
            },
            stick_right: {
                rest_drift: rightRestOffset,
                rest_drift_max: rightRestMax,
                rest_sample_count: rightRestBufRef.current.length,
                max_reach: rightMaxOffset,
                has_drift: hasRightDrift,
                circularity_error_pct: rightReport.sampledBins >= 65 ? rightReport.circularityErrorPercent : null,
                circularity_grade: rightReport.sampledBins >= 65 ? rightReport.grade : null,
                circularity_sampled_bins: rightReport.sampledBins,
            },
            triggers: {
                lt_max: ltMax,
                rt_max: rtMax
            },
            buttons_tested: STANDARD_BUTTONS.filter((_, idx) => buttonPressCounts[idx] > 0).map(b => b.id),
            passed_controls: STANDARD_BUTTONS.filter((_, idx) => buttonPressCounts[idx] > 0).map(b => b.id),
            applicable_controls: STANDARD_BUTTONS.map(b => b.id),
            failed_controls: failedControls,
            all_green: !hasSevereIssue,
            webhid: hidResult,
            battery_mv: hidResult?.batteryMv ?? null,
            is_wireless: hidResult?.isWireless ?? null,
            hardware_brand: hidResult?.brand ?? null,
            checklist: {
                powers_on: connectedIndex !== null,
                stable_voltage: null,
                boots_normally: connectedIndex !== null,
                main_function: !hasSevereIssue,
                reconnect_passed: null
            },
            notes: hasSevereIssue 
                ? `Phát hiện lỗi phần cứng: ${failedControls.join(', ')} (Left Drift: ${(lVal * 100).toFixed(1)}%, Right Drift: ${(rVal * 100).toFixed(1)}%)`
                : hasWarningDrift
                ? `Cảnh báo rơ nhẹ tâm analog (Left Drift: ${(lVal * 100).toFixed(1)}%, Right Drift: ${(rVal * 100).toFixed(1)}%), các nút phản hồi tốt`
                : `Đo kiểm tay cầm đạt chuẩn (Left Drift: ${leftRestOffset !== null ? `${(leftRestOffset * 100).toFixed(1)}%` : 'chưa đo'}, Right Drift: ${rightRestOffset !== null ? `${(rightRestOffset * 100).toFixed(1)}%` : 'chưa đo'})`
        };

        onTestComplete(payload);
    };

    return (
        <div className="w-full max-w-6xl mx-auto flex flex-col gap-6 text-[#181C24] font-sans select-none">
            {/* INLINE NOTICE BANNER (replaces native alert()) */}
            {notice && (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-3">
                    <span>{notice}</span>
                    <button
                        type="button"
                        onClick={() => setNotice(null)}
                        className="text-amber-800 font-bold text-xs px-2 py-1 rounded hover:bg-amber-100 cursor-pointer shrink-0"
                    >
                        Đóng
                    </button>
                </div>
            )}

            {/* TOP BAR: Device Status & Sampling Rate */}
            <div className="bg-[#FAFBFD] border border-[#D3D7DF] rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
                <div className="flex items-center gap-3">
                    <div className={`size-3 rounded-full ${connectedIndex !== null ? 'bg-emerald-600 animate-pulse' : 'bg-rose-500'}`} />
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-zinc-500 uppercase tracking-widest">
                                {gt.conn_status}
                            </span>
                        </div>
                        <h2 className="text-base sm:text-lg font-bold text-[#181C24] tracking-tight flex items-center gap-2">
                            <Gamepad2 className="size-5 text-[#4338CA] shrink-0" strokeWidth={1.75} />
                            <span>{connectedIndex !== null ? gamepadName : gt.disconnected}</span>
                        </h2>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    {/* Browser rAF sampling rate (NOT true USB hardware polling rate) */}
                    <div
                        className="bg-white border border-[#D3D7DF] rounded-xl px-3 py-2 text-right shrink-0"
                        title={lang === 'vi' ? 'Tốc độ khung hình trình duyệt (rAF), không phải USB Polling Rate thật của tay cầm' : 'Browser requestAnimationFrame sampling rate, not true USB hardware polling rate'}
                    >
                        <div className="text-[10px] font-mono text-zinc-500 uppercase">{lang === 'vi' ? 'Lấy mẫu (rAF)' : 'Sample (rAF)'}</div>
                        <div className="text-sm sm:text-base font-mono font-bold text-[#181C24]">
                            {pollingRate > 0 ? `~${pollingRate} Hz` : '—'}
                        </div>
                    </div>

                    {/* WebHID Hardware Connection Button */}
                    {isMounted && isWebHIDSupported() && (
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={isConnectingHid}
                            onClick={handleConnectWebHID}
                            className={`text-xs h-9 font-bold transition-all border ${
                                hidResult
                                    ? 'bg-emerald-500/20 text-emerald-800 border-emerald-500/40 hover:bg-emerald-500/30'
                                    : 'border-zinc-300 text-zinc-700 hover:bg-[#EEF0FA]'
                            }`}
                            title={hidResult ? `WebHID: ${hidResult.productName}` : 'WebHID USB'}
                        >
                            {isConnectingHid ? (
                                <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                            ) : (
                                <Zap className={`size-3.5 mr-1.5 ${hidResult ? 'text-emerald-700 fill-emerald-400' : 'text-zinc-900'}`} />
                            )}
                            {hidResult ? (
                                <span>
                                    {hidResult.brand} (0x{hidResult.vendorId.toString(16).toUpperCase().padStart(4, '0')}:0x{hidResult.productId.toString(16).toUpperCase().padStart(4, '0')}){hidResult.batteryPercent !== null ? ` · ${hidResult.batteryPercent}%` : ''}
                                </span>
                            ) : (
                                <span>{gt.connect_hid}</span>
                            )}
                        </Button>
                    )}

                    {/* Reset Button */}
                    <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={resetTester} 
                        className="border-zinc-300 text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100 text-xs h-9"
                    >
                        <RefreshCw className="size-3.5 mr-1" strokeWidth={1.75} />
                        {gt.reset}
                    </Button>


                    {/* Rumble Test */}
                    <Button
                        size="sm"
                        onClick={triggerVibration}
                        disabled={connectedIndex === null || vibrating}
                        className={`text-xs h-9 font-bold transition-all ${vibrating ? 'bg-amber-500 text-black animate-pulse' : 'bg-[#4338CA] hover:bg-[#3730A3] text-white'}`}
                    >
                        <Vibrate className="size-3.5 mr-1" strokeWidth={1.75} />
                        {vibrating ? gt.vibrating : gt.test_rumble}
                    </Button>

                    {/* Technician Mode Save Button */}
                    {mode === 'technician' && (
                        <Button
                            size="sm"
                            onClick={handleCompleteTechnicianTest}
                            disabled={connectedIndex === null}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold h-9 shadow-sm"
                        >
                            <BadgeCheck className="size-3.5 mr-1" strokeWidth={1.75} />
                            Lưu Kết Quả Test ({testPhase})
                        </Button>
                    )}
                </div>
            </div>

            {/* CONNECT INSTRUCTION BANNER IF NOT CONNECTED */}
            {connectedIndex === null && (
                <div className="bg-[#FAFBFD] border border-[#D3D7DF] rounded-2xl p-6 text-center shadow-sm">
                    <div className="relative z-10 flex flex-col items-center gap-3">
                        <div className="size-14 rounded-2xl bg-[#EEF0FA] border border-[#C7CCEE] flex items-center justify-center text-[#4338CA]">
                            <Gamepad2 className="size-8" strokeWidth={1.75} />
                        </div>
                        <h3 className="text-lg font-bold text-[#181C24] tracking-tight">
                            {gt.guide_title}
                        </h3>
                        <p className="text-zinc-600 text-xs sm:text-sm max-w-xl leading-relaxed">
                            {gt.guide_desc}
                        </p>
                    </div>
                </div>
            )}

            {/* MAIN TEST WORKBENCH: 2 COLUMNS */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                
                {/* LEFT RADAR MODULE: STICK DRIFT & DEADZONE (5 Cols) */}
                <div className="lg:col-span-5 flex flex-col gap-6">
                    {/* LEFT STICK RADAR */}
                    <div className="bg-[#FAFBFD] border border-[#D3D7DF] rounded-2xl p-5 shadow-sm">
                        <div className="flex items-center justify-between mb-3 gap-2">
                            <div className="flex items-center gap-2">
                                <Circle className="size-5 text-[#4338CA]" strokeWidth={1.75} />
                                <h3 className="text-sm font-bold text-[#181C24] tracking-tight">{gt.left_stick}</h3>
                            </div>
                            <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border ${leftDriftInfo.color}`}>
                                {leftDriftInfo.label}
                            </span>
                        </div>

                        {/* Radar Visualizer Box */}
                        <div className="relative aspect-square w-full max-w-[280px] mx-auto bg-white rounded-full border border-[#D3D7DF] p-2 flex items-center justify-center shadow-inner overflow-hidden">
                            {/* Crosshairs & Deadzone Circles */}
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className="w-full h-[1px] bg-zinc-200" />
                                <div className="h-full w-[1px] bg-zinc-200 absolute" />
                                {/* 5% Safe deadzone circle */}
                                <div className="size-[10%] rounded-full border border-dashed border-emerald-500/60 absolute" />
                                {/* 12% Warning deadzone circle */}
                                <div className="size-[24%] rounded-full border border-dashed border-amber-500/60 absolute" />
                                {/* 100% outer boundary */}
                                <div className="size-[90%] rounded-full border border-zinc-300 absolute" />
                            </div>

                            {/* Circularity Scatter trace */}
                            <svg viewBox="0 0 280 280" className="absolute inset-0 size-full pointer-events-none">
                                {leftPoints.map(([px, py], i) => (
                                    <circle
                                        key={i}
                                        cx={140 + px * 126}
                                        cy={140 + py * 126}
                                        r="1.5"
                                        className="fill-indigo-500/40"
                                    />
                                ))}
                            </svg>

                            {/* Position Indicator Dot */}
                            <div
                                className="size-5 rounded-full bg-[#4338CA] border-2 border-white shadow-md flex items-center justify-center transition-all duration-75 relative z-10"
                                style={{
                                    transform: `translate(${axes[0] * 126}px, ${axes[1] * 126}px)`
                                }}
                            >
                                <span className="size-1.5 bg-white rounded-full"></span>
                            </div>
                        </div>

                        {/* Metrics Bar */}
                        <div className="grid grid-cols-4 gap-2 mt-4 text-center">
                            <div className="bg-zinc-100 rounded-xl p-2">
                                <div className="text-[10px] font-mono text-zinc-500">{gt.axis_x}</div>
                                <div className="text-xs font-mono font-bold text-[#181C24]">{axes[0] >= 0 ? `+${axes[0].toFixed(3)}` : axes[0].toFixed(3)}</div>
                            </div>
                            <div className="bg-zinc-100 rounded-xl p-2">
                                <div className="text-[10px] font-mono text-zinc-500">{gt.axis_y}</div>
                                <div className="text-xs font-mono font-bold text-[#181C24]">{axes[1] >= 0 ? `+${axes[1].toFixed(3)}` : axes[1].toFixed(3)}</div>
                            </div>
                            <div className="bg-zinc-100 rounded-xl p-2" title="Trung bình độ lệch tâm trong ~2 giây thả tay (r < 0.25)">
                                <div className="text-[10px] font-mono text-zinc-500">{gt.drift}</div>
                                <div className={`text-xs font-mono font-bold ${leftRestOffset === null ? 'text-zinc-500' : leftRestOffset >= 0.12 ? 'text-rose-700' : leftRestOffset >= 0.06 ? 'text-amber-700' : 'text-emerald-700'}`}>
                                    {leftRestOffset !== null ? `${(leftRestOffset * 100).toFixed(1)}%` : '—'}
                                </div>
                                {leftRestMax !== null && (
                                    <div className="text-[9px] font-mono text-zinc-500 mt-0.5">
                                        max {(leftRestMax * 100).toFixed(1)}%
                                    </div>
                                )}
                            </div>
                            <div className="bg-zinc-100 rounded-xl p-2" title={lang === 'vi' ? 'Sai số độ tròn Circularity Error — cần xoay tròn sát viền tối thiểu 65/72 góc để đủ độ tin cậy' : 'Circularity error — sweep stick along outer rim across at least 65/72 sectors'}>
                                <div className="text-[10px] font-mono text-zinc-500">{lang === 'vi' ? 'Độ tròn' : 'Circularity'}</div>
                                <div className="text-xs font-mono font-bold text-[#181C24]">
                                    {leftSampledBins >= 65 && leftCircularityError !== null
                                        ? `${leftCircularityError.toFixed(1)}%`
                                        : leftSampledBins > 0
                                        ? `${leftSampledBins}/72`
                                        : '—'}
                                </div>
                                {leftSampledBins > 0 && (
                                    <div className="text-[9px] font-mono text-zinc-500 mt-0.5">
                                        {leftSampledBins}/72 {lang === 'vi' ? 'góc' : 'sectors'}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* RIGHT STICK RADAR */}
                    <div className="bg-[#FAFBFD] border border-[#D3D7DF] rounded-2xl p-5 shadow-sm">
                        <div className="flex items-center justify-between mb-3 gap-2">
                            <div className="flex items-center gap-2">
                                <Circle className="size-5 text-[#4338CA]" strokeWidth={1.75} />
                                <h3 className="text-sm font-bold text-[#181C24] tracking-tight">{gt.right_stick}</h3>
                            </div>
                            <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border ${rightDriftInfo.color}`}>
                                {rightDriftInfo.label}
                            </span>
                        </div>

                        {/* Radar Visualizer Box */}
                        <div className="relative aspect-square w-full max-w-[280px] mx-auto bg-white rounded-full border border-[#D3D7DF] p-2 flex items-center justify-center shadow-inner overflow-hidden">
                            {/* Crosshairs & Deadzone Circles */}
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className="w-full h-[1px] bg-zinc-200" />
                                <div className="h-full w-[1px] bg-zinc-200 absolute" />
                                <div className="size-[10%] rounded-full border border-dashed border-emerald-500/60 absolute" />
                                <div className="size-[24%] rounded-full border border-dashed border-amber-500/60 absolute" />
                                <div className="size-[90%] rounded-full border border-zinc-300 absolute" />
                            </div>

                            {/* Circularity Scatter trace */}
                            <svg viewBox="0 0 280 280" className="absolute inset-0 size-full pointer-events-none">
                                {rightPoints.map(([px, py], i) => (
                                    <circle
                                        key={i}
                                        cx={140 + px * 126}
                                        cy={140 + py * 126}
                                        r="1.5"
                                        className="fill-indigo-500/40"
                                    />
                                ))}
                            </svg>

                            {/* Position Indicator Dot */}
                            <div
                                className="size-5 rounded-full bg-[#4338CA] border-2 border-white shadow-md flex items-center justify-center transition-all duration-75 relative z-10"
                                style={{
                                    transform: `translate(${axes[2] * 126}px, ${axes[3] * 126}px)`
                                }}
                            >
                                <span className="size-1.5 bg-white rounded-full"></span>
                            </div>
                        </div>

                        {/* Metrics Bar */}
                        <div className="grid grid-cols-4 gap-2 mt-4 text-center">
                            <div className="bg-zinc-100 rounded-xl p-2">
                                <div className="text-[10px] font-mono text-zinc-500">{gt.axis_x}</div>
                                <div className="text-xs font-mono font-bold text-[#181C24]">{axes[2] >= 0 ? `+${axes[2].toFixed(3)}` : axes[2].toFixed(3)}</div>
                            </div>
                            <div className="bg-zinc-100 rounded-xl p-2">
                                <div className="text-[10px] font-mono text-zinc-500">{gt.axis_y}</div>
                                <div className="text-xs font-mono font-bold text-[#181C24]">{axes[3] >= 0 ? `+${axes[3].toFixed(3)}` : axes[3].toFixed(3)}</div>
                            </div>
                            <div className="bg-zinc-100 rounded-xl p-2" title="Trung bình độ lệch tâm trong ~2 giây thả tay (r < 0.25)">
                                <div className="text-[10px] font-mono text-zinc-500">{gt.drift}</div>
                                <div className={`text-xs font-mono font-bold ${rightRestOffset === null ? 'text-zinc-500' : rightRestOffset >= 0.12 ? 'text-rose-700' : rightRestOffset >= 0.06 ? 'text-amber-700' : 'text-emerald-700'}`}>
                                    {rightRestOffset !== null ? `${(rightRestOffset * 100).toFixed(1)}%` : '—'}
                                </div>
                                {rightRestMax !== null && (
                                    <div className="text-[9px] font-mono text-zinc-500 mt-0.5">
                                        max {(rightRestMax * 100).toFixed(1)}%
                                    </div>
                                )}
                            </div>
                            <div className="bg-zinc-100 rounded-xl p-2" title={lang === 'vi' ? 'Sai số độ tròn Circularity Error — cần xoay tròn sát viền tối thiểu 65/72 góc để đủ độ tin cậy' : 'Circularity error — sweep stick along outer rim across at least 65/72 sectors'}>
                                <div className="text-[10px] font-mono text-zinc-500">{lang === 'vi' ? 'Độ tròn' : 'Circularity'}</div>
                                <div className="text-xs font-mono font-bold text-[#181C24]">
                                    {rightSampledBins >= 65 && rightCircularityError !== null
                                        ? `${rightCircularityError.toFixed(1)}%`
                                        : rightSampledBins > 0
                                        ? `${rightSampledBins}/72`
                                        : '—'}
                                </div>
                                {rightSampledBins > 0 && (
                                    <div className="text-[9px] font-mono text-zinc-500 mt-0.5">
                                        {rightSampledBins}/72 {lang === 'vi' ? 'góc' : 'sectors'}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* RIGHT CONTROLLER DIAGRAM & BUTTONS (7 Cols) */}
                <div className="lg:col-span-7 flex flex-col gap-6">
                    {/* ANALOG TRIGGERS (LT / RT) */}
                    <div className="bg-[#FAFBFD] border border-[#D3D7DF] rounded-2xl p-5 shadow-sm">
                        <h3 className="text-sm font-bold text-[#181C24] tracking-tight mb-4 flex items-center gap-2">
                            <SlidersHorizontal className="size-5 text-[#4338CA]" strokeWidth={1.75} />
                            {gt.trigger_title}
                        </h3>

                        <div className="grid grid-cols-2 gap-4">
                            {/* LT (Button 6) */}
                            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 flex flex-col gap-2">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-bold text-zinc-700">{gt.left_trigger}</span>
                                    <span className="font-mono font-bold text-[#181C24]">{Math.round(buttonValues[6] * 100)}%</span>
                                </div>
                                <div className="w-full h-3 bg-zinc-200 rounded-full overflow-hidden p-0.5">
                                    <div
                                        className="h-full bg-[#4338CA] rounded-full transition-all duration-75"
                                        style={{ width: `${Math.round(buttonValues[6] * 100)}%` }}
                                    />
                                </div>
                                <div className="flex justify-between text-[9px] font-mono text-zinc-500">
                                    <span>{gt.released}</span>
                                    <span>{gt.value_label} {buttonValues[6].toFixed(3)}</span>
                                    <span>{gt.full_press}</span>
                                </div>
                            </div>

                            {/* RT (Button 7) */}
                            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 flex flex-col gap-2">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-bold text-zinc-700">{gt.right_trigger}</span>
                                    <span className="font-mono font-bold text-[#181C24]">{Math.round(buttonValues[7] * 100)}%</span>
                                </div>
                                <div className="w-full h-3 bg-zinc-200 rounded-full overflow-hidden p-0.5">
                                    <div
                                        className="h-full bg-[#4338CA] rounded-full transition-all duration-75"
                                        style={{ width: `${Math.round(buttonValues[7] * 100)}%` }}
                                    />
                                </div>
                                <div className="flex justify-between text-[9px] font-mono text-zinc-500">
                                    <span>{gt.released}</span>
                                    <span>{gt.value_label} {buttonValues[7].toFixed(3)}</span>
                                    <span>{gt.full_press}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* INTERACTIVE CONTROLLER BUTTON MATRIX */}
                    <div className="bg-[#FAFBFD] border border-[#D3D7DF] rounded-2xl p-5 shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-sm font-bold text-[#181C24] tracking-tight flex items-center gap-2">
                                <Gamepad2 className="size-5 text-[#4338CA]" strokeWidth={1.75} />
                                {gt.matrix_title}
                            </h3>
                            <span className="text-[11px] text-zinc-500 font-mono">
                                {gt.tested_prefix} {STANDARD_BUTTONS.filter((_, idx) => buttonPressCounts[idx] > 0).length}/17 {gt.tested_unit}
                            </span>
                        </div>

                        {/* Button Grid grouped by Controller Ergonomics */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                            {STANDARD_BUTTONS.map((btn) => {
                                const isPressed = buttonStates[btn.index];
                                const count = buttonPressCounts[btn.index];
                                const isTested = count > 0;

                                return (
                                    <div
                                        key={btn.id}
                                        className={`p-3 rounded-xl border transition-all flex flex-col justify-between gap-1 relative overflow-hidden ${
                                            isPressed
                                                ? 'bg-[#4338CA] border-[#4338CA] text-white scale-[1.02]'
                                                : isTested
                                                ? 'bg-emerald-50 border-emerald-200 text-[#181C24]'
                                                : 'bg-white border-zinc-200 text-zinc-700'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <span className={`text-[10px] font-mono font-bold ${isPressed ? 'text-indigo-100' : isTested ? 'text-emerald-700' : 'text-zinc-500'}`}>
                                                B{btn.index}
                                            </span>
                                            {isTested && (
                                                <Badge className={`text-[9px] px-1 py-0 ${isPressed ? 'bg-white/20 text-white border-transparent' : 'bg-emerald-100 text-emerald-800 border-emerald-200'}`}>
                                                    {count}x
                                                </Badge>
                                            )}
                                        </div>

                                        <div className={`font-bold text-xs sm:text-sm tracking-tight mt-1 ${isPressed ? 'text-white' : 'text-[#181C24]'}`}>
                                            {btn.label}
                                        </div>
                                        <div className={`text-[10px] truncate ${isPressed ? 'text-indigo-100' : 'text-zinc-500'}`}>
                                            {btn.name}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* DIAGNOSTIC SUMMARY CARD */}
                    <div className="bg-[#FAFBFD] border border-[#D3D7DF] rounded-2xl p-5 flex flex-col gap-3 shadow-sm">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-mono font-bold text-[#181C24] uppercase tracking-wider flex items-center gap-1.5">
                                <Activity className="size-3.5 text-[#4338CA]" strokeWidth={1.75} />
                                {gt.summary_title}
                            </span>
                            <span className="text-[10px] text-zinc-500 font-mono">
                                FIXORY Lab Standard
                            </span>
                        </div>

                        <div className="text-xs text-zinc-700 leading-relaxed">
                            {connectedIndex === null || (leftRestOffset === null && rightRestOffset === null) ? (
                                gt.summary_empty
                            ) : ((leftRestOffset ?? 0) >= 0.12 || (rightRestOffset ?? 0) >= 0.12) ? (
                                <span className="text-rose-700 font-semibold">
                                    {gt.summary_fail}
                                </span>
                            ) : ((leftRestOffset ?? 0) >= 0.06 || (rightRestOffset ?? 0) >= 0.06) ? (
                                <span className="text-amber-700 font-medium">
                                    {gt.summary_warn}
                                </span>
                            ) : (
                                <span className="text-emerald-700 font-medium">
                                    {gt.summary_pass}
                                </span>
                            )}
                        </div>
                        <p className="text-[11px] text-zinc-500 leading-relaxed pt-2 border-t border-zinc-200">
                            {lang === 'vi' ? (
                                <>Lưu ý kỹ thuật: Một số tay cầm (đặc biệt qua Bluetooth/XInput) tự áp deadzone ở firmware, nên giá trị 0.0% trên trình duyệt cần được đối chiếu thêm thao tác thực tế. Với chỉ số <strong className="text-zinc-700">Độ tròn</strong>, hãy xoay cần sát viền đủ ≥ 65/72 góc.</>
                            ) : (
                                <>Note: Some controllers (especially over Bluetooth/XInput) apply internal firmware deadzones, so a 0.0% reading in the browser should be double-checked in practice. For <strong className="text-zinc-700">Circularity</strong>, rotate the stick along the outer rim across at least 65/72 sectors.</>
                            )}
                        </p>
                    </div>
                </div>

            </div>
        </div>
    );
}
