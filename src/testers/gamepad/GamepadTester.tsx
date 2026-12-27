import React, { useState, useEffect, useRef, useCallback } from "react";
import { RotateCcw, Gamepad2, Usb, Vibrate } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HallEffectCircularityAnalyzer } from "./circularityAnalyzer";
import { isWebHIDSupported, requestGamingGearDevice, runWebHIDDiagnostics } from "@/lib/webhid/hidManager";
import { WebHIDDiagnosticResult } from "@/lib/webhid/types";
import { useLanguage } from "@/i18n/LanguageContext";

const BUTTONS = [
  { index: 0, label: "A / ✕" },
  { index: 1, label: "B / ○" },
  { index: 2, label: "X / □" },
  { index: 3, label: "Y / △" },
  { index: 4, label: "LB / L1" },
  { index: 5, label: "RB / R1" },
  { index: 6, label: "LT / L2" },
  { index: 7, label: "RT / R2" },
  { index: 8, label: "View / Share" },
  { index: 9, label: "Menu / Opt" },
  { index: 10, label: "L3" },
  { index: 11, label: "R3" },
  { index: 12, label: "D-Pad ↑" },
  { index: 13, label: "D-Pad ↓" },
  { index: 14, label: "D-Pad ←" },
  { index: 15, label: "D-Pad →" },
  { index: 16, label: "Home / PS" },
];

const REST_RADIUS_THRESHOLD = 0.25;
const MIN_CIRCULARITY_SECTORS = 65;

interface StickStats {
  x: number;
  y: number;
  restAvg: number | null;
  restMax: number | null;
  circularityPct: number | null;
  sampledBins: number;
  points: number[];
}

function emptyStick(): StickStats {
  return { x: 0, y: 0, restAvg: null, restMax: null, circularityPct: null, sampledBins: 0, points: [] };
}

function StickRadar({
  title,
  stick,
  isVi,
}: {
  title: string;
  stick: StickStats;
  isVi: boolean;
}) {
  const driftSeverity =
    stick.restAvg === null
      ? "text-[#525A66]"
      : stick.restAvg >= 0.12
      ? "text-rose-700"
      : stick.restAvg >= 0.06
      ? "text-amber-700"
      : "text-emerald-700";

  const cx = 80;
  const cy = 80;
  const radius = 64;
  const px = cx + stick.x * radius;
  const py = cy + stick.y * radius;

  const polygonPoints =
    stick.sampledBins > 0 && stick.points.length === 72
      ? stick.points
          .map((r, i) => {
            const ang = (i * 5 * Math.PI) / 180;
            const rr = Math.min(r, 1.15) * radius;
            return `${(cx + Math.cos(ang) * rr).toFixed(1)},${(cy + Math.sin(ang) * rr).toFixed(1)}`;
          })
          .join(" ")
      : "";

  return (
    <div className="rounded-2xl border border-[#D3D7DF] bg-[#FAFBFD] p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-bold text-[#181C24]">{title}</span>
        <span className={`font-mono text-xs font-semibold tabular-nums ${driftSeverity}`}>
          {stick.restAvg !== null ? `Drift ${(stick.restAvg * 100).toFixed(1)}%` : isVi ? "Chưa đo" : "Idle"}
        </span>
      </div>

      <div className="mx-auto flex justify-center">
        <svg viewBox="0 0 160 160" className="size-40">
          <circle cx={cx} cy={cy} r={radius} fill="#F1F3F7" stroke="#D3D7DF" strokeWidth="1.5" />
          <circle cx={cx} cy={cy} r={radius * 0.5} fill="none" stroke="#D3D7DF" strokeDasharray="3 3" />
          <line x1={cx - radius} y1={cy} x2={cx + radius} y2={cy} stroke="#D3D7DF" />
          <line x1={cx} y1={cy - radius} x2={cx} y2={cy + radius} stroke="#D3D7DF" />
          {polygonPoints && (
            <polygon points={polygonPoints} fill="rgba(67,56,202,0.12)" stroke="#4338CA" strokeWidth="1.2" />
          )}
          <line x1={cx} y1={cy} x2={px} y2={py} stroke="#4338CA" strokeWidth="1.5" />
          <circle cx={px} cy={py} r="6" fill="#4338CA" />
        </svg>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2 text-center text-[11px]">
        <div className="rounded-lg bg-[#F1F3F7] p-2">
          <div className="text-[#525A66]">X</div>
          <div className="font-mono font-semibold tabular-nums text-[#181C24]">{stick.x.toFixed(3)}</div>
        </div>
        <div className="rounded-lg bg-[#F1F3F7] p-2">
          <div className="text-[#525A66]">Y</div>
          <div className="font-mono font-semibold tabular-nums text-[#181C24]">{stick.y.toFixed(3)}</div>
        </div>
        <div className="rounded-lg bg-[#F1F3F7] p-2">
          <div className="text-[#525A66]">Drift</div>
          <div className={`font-mono font-semibold tabular-nums ${driftSeverity}`}>
            {stick.restAvg !== null ? `${(stick.restAvg * 100).toFixed(1)}%` : "—"}
          </div>
        </div>
        <div className="rounded-lg bg-[#F1F3F7] p-2" title={isVi ? "Xoay cần sát viền đủ ≥ 65/72 góc" : "Rotate stick along outer rim (≥ 65/72 sectors)"}>
          <div className="text-[#525A66]">{isVi ? "Độ tròn" : "Circ."}</div>
          <div className="font-mono font-semibold tabular-nums text-[#181C24]">
            {stick.sampledBins >= MIN_CIRCULARITY_SECTORS && stick.circularityPct !== null
              ? `${stick.circularityPct.toFixed(1)}%`
              : `${stick.sampledBins}/72`}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function GamepadTester() {
  const { lang } = useLanguage();
  const isVi = lang === "vi";

  const [padName, setPadName] = useState<string | null>(null);
  const [padIndex, setPadIndex] = useState<number | null>(null);
  const [sampleHz, setSampleHz] = useState(0);
  const [left, setLeft] = useState<StickStats>(emptyStick);
  const [right, setRight] = useState<StickStats>(emptyStick);
  const [lt, setLt] = useState(0);
  const [rt, setRt] = useState(0);
  const [pressed, setPressed] = useState<boolean[]>(() => new Array(17).fill(false));
  const [counts, setCounts] = useState<number[]>(() => new Array(17).fill(0));
  const [vibrating, setVibrating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [hidInfo, setHidInfo] = useState<WebHIDDiagnosticResult | null>(null);

  const leftAnalyzerRef = useRef(new HallEffectCircularityAnalyzer(72, 0.4));
  const rightAnalyzerRef = useRef(new HallEffectCircularityAnalyzer(72, 0.4));
  const leftRestBufRef = useRef<number[]>([]);
  const rightRestBufRef = useRef<number[]>([]);
  const prevBtnsRef = useRef<boolean[]>(new Array(17).fill(false));
  const countsRef = useRef<number[]>(new Array(17).fill(0));
  const frameTimesRef = useRef<number[]>([]);

  const resetAll = useCallback(() => {
    leftAnalyzerRef.current.reset();
    rightAnalyzerRef.current.reset();
    leftRestBufRef.current = [];
    rightRestBufRef.current = [];
    prevBtnsRef.current = new Array(17).fill(false);
    countsRef.current = new Array(17).fill(0);
    setLeft(emptyStick());
    setRight(emptyStick());
    setLt(0);
    setRt(0);
    setPressed(new Array(17).fill(false));
    setCounts(new Array(17).fill(0));
    setNotice(null);
  }, []);

  useEffect(() => {
    let rafId = 0;

    const onConnected = (e: GamepadEvent) => {
      setPadIndex(e.gamepad.index);
      setPadName(e.gamepad.id);
    };
    const onDisconnected = (e: GamepadEvent) => {
      setPadIndex((cur) => (cur === e.gamepad.index ? null : cur));
      setPadName((cur) => (cur === e.gamepad.id ? null : cur));
    };

    window.addEventListener("gamepadconnected", onConnected);
    window.addEventListener("gamepaddisconnected", onDisconnected);

    const tick = () => {
      const now = performance.now();
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = Array.from(pads).find((p) => p && p.connected) || null;

      if (pad) {
        setPadIndex((cur) => (cur === pad.index ? cur : pad.index));
        setPadName((cur) => (cur === pad.id ? cur : pad.id));

        const ft = frameTimesRef.current;
        ft.push(now);
        while (ft.length > 0 && ft[0] < now - 1000) ft.shift();
        setSampleHz(ft.length);

        const lx = pad.axes[0] ?? 0;
        const ly = pad.axes[1] ?? 0;
        const rx = pad.axes[2] ?? 0;
        const ry = pad.axes[3] ?? 0;

        leftAnalyzerRef.current.processSample(lx, ly);
        rightAnalyzerRef.current.processSample(rx, ry);

        const lr = Math.hypot(lx, ly);
        const rr = Math.hypot(rx, ry);
        if (lr < REST_RADIUS_THRESHOLD) {
          leftRestBufRef.current.push(lr);
          if (leftRestBufRef.current.length > 120) leftRestBufRef.current.shift();
        }
        if (rr < REST_RADIUS_THRESHOLD) {
          rightRestBufRef.current.push(rr);
          if (rightRestBufRef.current.length > 120) rightRestBufRef.current.shift();
        }

        const lRep = leftAnalyzerRef.current.computeReport();
        const rRep = rightAnalyzerRef.current.computeReport();
        const avg = (a: number[]) => (a.length > 0 ? a.reduce((s, v) => s + v, 0) / a.length : null);
        const max = (a: number[]) => (a.length > 0 ? Math.max(...a) : null);

        setLeft({
          x: lx,
          y: ly,
          restAvg: avg(leftRestBufRef.current),
          restMax: max(leftRestBufRef.current),
          circularityPct: lRep.circularityErrorPercent,
          sampledBins: lRep.sampledBins,
          points: lRep.sectorPoints,
        });
        setRight({
          x: rx,
          y: ry,
          restAvg: avg(rightRestBufRef.current),
          restMax: max(rightRestBufRef.current),
          circularityPct: rRep.circularityErrorPercent,
          sampledBins: rRep.sampledBins,
          points: rRep.sectorPoints,
        });

        setLt(pad.buttons[6]?.value ?? 0);
        setRt(pad.buttons[7]?.value ?? 0);

        const nextPressed = BUTTONS.map((b) => Boolean(pad.buttons[b.index]?.pressed));
        let changed = false;
        nextPressed.forEach((isDown, i) => {
          if (isDown && !prevBtnsRef.current[i]) {
            countsRef.current[i] += 1;
            changed = true;
          }
        });
        prevBtnsRef.current = nextPressed;
        setPressed(nextPressed);
        if (changed) setCounts([...countsRef.current]);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("gamepadconnected", onConnected);
      window.removeEventListener("gamepaddisconnected", onDisconnected);
    };
  }, []);

  const connectWebHID = async () => {
    setNotice(null);
    try {
      const dev = await requestGamingGearDevice();
      if (!dev) return;
      const info = await runWebHIDDiagnostics(dev, "gamepad");
      setHidInfo(info);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Failed to connect WebHID device");
    }
  };

  const triggerRumble = async () => {
    if (padIndex === null) return;
    const pad = navigator.getGamepads?.()[padIndex];
    const actuator = (pad as Gamepad & { vibrationActuator?: { playEffect: (t: string, p: Record<string, number>) => Promise<void> } })?.vibrationActuator;
    if (!actuator?.playEffect) {
      setNotice(isVi ? "Tay cầm hoặc kết nối hiện tại không hỗ trợ rung qua trình duyệt." : "This controller or connection does not support browser rumble.");
      return;
    }
    setVibrating(true);
    try {
      await actuator.playEffect("dual-rumble", {
        startDelay: 0,
        duration: 350,
        weakMagnitude: 0.6,
        strongMagnitude: 0.8,
      });
    } catch {
      setNotice(isVi ? "Không kích hoạt được motor rung." : "Could not trigger vibration motor.");
    } finally {
      window.setTimeout(() => setVibrating(false), 380);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D3D7DF] bg-[#FAFBFD] p-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-[#EEF0FA] text-[#4338CA]">
            <Gamepad2 className="size-5" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#181C24]">
              {isVi ? "Kiểm tra Tay cầm (Gamepad)" : "Gamepad Tester"}
            </h2>
            <p className="text-xs text-[#525A66]">
              {padName ? padName : isVi ? "Cắm USB / Bluetooth rồi bấm 1 nút để kết nối" : "Connect via USB / Bluetooth and press any button"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="rounded-lg border border-[#D3D7DF] bg-white px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums text-[#181C24]"
            title={isVi ? "Tốc độ lấy mẫu trình duyệt (rAF)" : "Browser rAF sampling rate"}
          >
            {sampleHz > 0 ? `~${sampleHz} Hz` : "—"}
          </span>
          {isWebHIDSupported() && (
            <Button variant="outline" size="sm" onClick={connectWebHID}>
              <Usb className="size-4" />
              {hidInfo ? hidInfo.productName : "WebHID"}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={triggerRumble} disabled={padIndex === null || vibrating}>
            <Vibrate className="size-4" />
            {isVi ? "Rung" : "Rumble"}
          </Button>
          <Button variant="outline" size="sm" onClick={resetAll}>
            <RotateCcw className="size-4" />
            {isVi ? "Đặt lại" : "Reset"}
          </Button>
        </div>
      </div>

      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="font-semibold underline">
            {isVi ? "Đóng" : "Dismiss"}
          </button>
        </div>
      )}

      {hidInfo && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#C7CCEE] bg-[#EEF0FA] px-4 py-2.5 text-xs text-[#181C24]">
          <Badge>{hidInfo.brand}</Badge>
          <span className="font-semibold">{hidInfo.productName}</span>
          <span className="font-mono text-[#525A66]">
            VID:PID {hidInfo.vendorId.toString(16).toUpperCase().padStart(4, "0")}:
            {hidInfo.productId.toString(16).toUpperCase().padStart(4, "0")}
          </span>
        </div>
      )}

      {/* Analog Sticks */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <StickRadar title={isVi ? "Cần trái (Left Stick / L3)" : "Left Stick (L3)"} stick={left} isVi={isVi} />
        <StickRadar title={isVi ? "Cần phải (Right Stick / R3)" : "Right Stick (R3)"} stick={right} isVi={isVi} />
      </div>

      {/* Triggers */}
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#D3D7DF] bg-[#FAFBFD] p-4 sm:grid-cols-2">
        {[
          { label: "LT / L2", value: lt },
          { label: "RT / R2", value: rt },
        ].map((t) => (
          <div key={t.label} className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="font-mono text-[#181C24]">{t.label}</span>
              <span className="font-mono tabular-nums text-[#525A66]">{Math.round(t.value * 100)}%</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-[#E6E9F0]">
              <div
                className="h-full rounded-full bg-[#4338CA] transition-[width] duration-75"
                style={{ width: `${Math.round(t.value * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Button matrix */}
      <div className="rounded-2xl border border-[#D3D7DF] bg-[#FAFBFD] p-4">
        <div className="mb-3 text-xs font-semibold text-[#181C24]">
          {isVi ? "Ma trận nút bấm (B0 – B16)" : "Button Matrix (B0 – B16)"}
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {BUTTONS.map((b, i) => {
            const isDown = pressed[i];
            const hit = counts[i] > 0;
            return (
              <div
                key={b.index}
                className={`rounded-xl border px-2.5 py-2 text-center text-xs transition-colors ${
                  isDown
                    ? "border-[#4338CA] bg-[#4338CA] text-white"
                    : hit
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                    : "border-[#D3D7DF] bg-white text-[#525A66]"
                }`}
              >
                <div className="font-mono font-bold">{b.label}</div>
                <div className="mt-0.5 font-mono text-[10px] opacity-80 tabular-nums">
                  B{b.index} • {counts[i]}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <p className="text-[11px] text-[#525A66]">
        {isVi
          ? "Lưu ý: Một số tay cầm (đặc biệt Bluetooth/XInput) tự áp deadzone trong firmware. Để đo độ tròn chính xác, xoay cần sát viền đủ ≥ 65/72 góc."
          : "Note: Some controllers (especially over Bluetooth/XInput) apply firmware deadzones. For accurate circularity, rotate the stick along the outer rim across at least 65/72 sectors."}
      </p>
    </div>
  );
}
