"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  Headphones, 
  Volume2, 
  Mic, 
  Radio, 
  Zap, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  RotateCcw, 
  Play, 
  Square, 
  Sparkles, 
  Activity, 
  Battery, 
  Sliders, 
  ShieldCheck, 
  VolumeX,
  MicOff,
  Check,
  Disc3,
  Loader2,
  ClipboardList,
  Scale,
  Hand
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/i18n/LanguageContext";
import { getTesterWidgetsT } from "@/i18n/testerWidgetsTranslations";

export interface AudioTesterProps {
  deviceCode?: string;
  brand?: string;
  model?: string;
  color?: string;
  mode?: "customer" | "technician";
  testPhase?: "PRE_REPAIR" | "POST_REPAIR";
  onTestComplete?: (result: any) => void;
  onClose?: () => void;
  displayMode?: "modal" | "inline";
}

export function AudioTester({
  deviceCode = "",
  brand = "",
  model = "Tai nghe",
  color = "",
  mode = "technician",
  testPhase = "PRE_REPAIR",
  onTestComplete,
  onClose,
  displayMode = "inline",
}: AudioTesterProps) {
  const { lang } = useLanguage();
  const at = getTesterWidgetsT(lang).audio;
  // AudioContext Ref
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeOscRef = useRef<OscillatorNode | null>(null);
  const activePannerRef = useRef<StereoPannerNode | PannerNode | null>(null);
  const activeGainRef = useRef<GainNode | null>(null);

  // Sound generator state
  const [playingTone, setPlayingTone] = useState<"left" | "right" | "both" | "sweep" | "bass" | "mid" | "treble" | null>(null);
  const [sweepProgress, setSweepProgress] = useState<number>(0);
  const sweepIntervalRef = useRef<any>(null);

  // Audio Input / Output device selector state
  const [outputDevices, setOutputDevices] = useState<MediaDeviceInfo[]>([]);
  const [inputDevices, setInputDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedOutputId, setSelectedOutputId] = useState<string>("");
  const [selectedInputId, setSelectedInputId] = useState<string>("");
  const [sinkSupported, setSinkSupported] = useState<boolean>(false);

  // Bluetooth A/V Sync test state
  const [syncActive, setSyncActive] = useState<boolean>(false);
  const [syncFlash, setSyncFlash] = useState<boolean>(false);
  const syncTimerRef = useRef<any>(null);

  // Enumerate connected audio devices
  const refreshAudioDevices = async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      setOutputDevices(devices.filter((d) => d.kind === "audiooutput"));
      setInputDevices(devices.filter((d) => d.kind === "audioinput"));
    } catch {
      // Ignore permission/enumeration failures
    }
  };

  useEffect(() => {
    refreshAudioDevices();
    if (typeof navigator !== "undefined" && navigator.mediaDevices?.addEventListener) {
      navigator.mediaDevices.addEventListener("devicechange", refreshAudioDevices);
      return () => navigator.mediaDevices.removeEventListener("devicechange", refreshAudioDevices);
    }
  }, []);

  // Microphone recording state
  const [micState, setMicState] = useState<"idle" | "requesting" | "recording" | "playing" | "error">("idle");
  const [micLevel, setMicLevel] = useState<number>(0);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const recordedAudioUrlRef = useRef<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const animFrameRef = useRef<number | null>(null);

  // Detailed Component Checks (null = chưa test, true = đạt, false = lỗi)
  type CheckStatus = boolean | null;
  const [checks, setChecks] = useState<Record<
    "driver_left" | "driver_right" | "stereo_balance" | "no_distortion" | "mic_clear" | "touch_controls" | "anc_ambient" | "battery_charging",
    CheckStatus
  >>({
    driver_left: null,
    driver_right: null,
    stereo_balance: null,
    no_distortion: null,
    mic_clear: null,
    touch_controls: null,
    anc_ambient: null,
    battery_charging: null,
  });

  const [notes, setNotes] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Init AudioContext on user interaction
  const getAudioContext = async () => {
    if (!audioCtxRef.current) {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtxClass) {
        audioCtxRef.current = new AudioCtxClass();
      }
    }
    const ctx = audioCtxRef.current as any;
    if (ctx) {
      if (typeof ctx.setSinkId === "function") {
        setSinkSupported(true);
        if (selectedOutputId) {
          try {
            await ctx.setSinkId(selectedOutputId);
          } catch {}
        }
      }
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
    }
    return audioCtxRef.current;
  };

  // Stop Bluetooth A/V Sync test
  const stopSyncTest = () => {
    if (syncTimerRef.current) {
      clearInterval(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    setSyncActive(false);
    setSyncFlash(false);
  };

  // Start Bluetooth A/V Sync test (visual pulse + audio click every 800ms)
  const toggleSyncTest = async () => {
    if (syncActive) {
      stopSyncTest();
      return;
    }
    stopTone();
    const ctx = await getAudioContext();
    if (!ctx) return;
    setSyncActive(true);

    const triggerBeat = () => {
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(1200, ctx.currentTime);
        gain.gain.setValueAtTime(0.35, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.065);
        setSyncFlash(true);
        setTimeout(() => setSyncFlash(false), 120);
      } catch {}
    };

    triggerBeat();
    syncTimerRef.current = setInterval(triggerBeat, 800);
  };

  // Stop currently playing tone
  const stopTone = () => {
    try {
      if (activeOscRef.current) {
        activeOscRef.current.stop();
        activeOscRef.current.disconnect();
        activeOscRef.current = null;
      }
      if (sweepIntervalRef.current) {
        clearInterval(sweepIntervalRef.current);
        sweepIntervalRef.current = null;
      }
    } catch {}
    setPlayingTone(null);
    setSweepProgress(0);
  };

  // Play fixed frequency tone (Left, Right, Both, or Freq Preset)
  const playChannelTone = async (
    toneId: "left" | "right" | "both" | "bass" | "mid" | "treble",
    freq = 1000
  ) => {
    stopTone();
    stopSyncTest();
    const ctx = await getAudioContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      gain.gain.setValueAtTime(0.01, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.05);

      // Pan Left (-1), Right (1), Both/Presets (0)
      if (ctx.createStereoPanner) {
        const panner = ctx.createStereoPanner();
        const panValue = toneId === "left" ? -1 : toneId === "right" ? 1 : 0;
        panner.pan.setValueAtTime(panValue, ctx.currentTime);
        osc.connect(gain);
        gain.connect(panner);
        panner.connect(ctx.destination);
      } else {
        osc.connect(gain);
        gain.connect(ctx.destination);
      }

      osc.start();
      activeOscRef.current = osc;
      setPlayingTone(toneId);
    } catch (err) {
      console.warn("Failed to play tone:", err);
    }
  };

  // Frequency Sweep Test (20 Hz -> 20,000 Hz in 5s)
  const playSweep = async () => {
    stopTone();
    stopSyncTest();
    const ctx = await getAudioContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      const startTime = ctx.currentTime;
      const duration = 5.0;

      osc.frequency.setValueAtTime(20, startTime);
      osc.frequency.exponentialRampToValueAtTime(20000, startTime + duration);

      gain.gain.setValueAtTime(0.01, startTime);
      gain.gain.linearRampToValueAtTime(0.25, startTime + 0.1);
      gain.gain.setValueAtTime(0.25, startTime + duration - 0.2);
      gain.gain.linearRampToValueAtTime(0.01, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration);
      activeOscRef.current = osc;
      setPlayingTone("sweep");

      const intervalStart = Date.now();
      sweepIntervalRef.current = setInterval(() => {
        const elapsed = (Date.now() - intervalStart) / (duration * 1000);
        if (elapsed >= 1) {
          stopTone();
        } else {
          setSweepProgress(Math.round(elapsed * 100));
        }
      }, 50);

      osc.onended = () => {
        stopTone();
      };
    } catch (err) {
      console.warn("Failed to run sweep:", err);
    }
  };

  // Microphone recording test
  const startMicTest = async () => {
    if (recordedAudioUrlRef.current) {
      URL.revokeObjectURL(recordedAudioUrlRef.current);
      recordedAudioUrlRef.current = null;
    }
    setMicState("requesting");
    setRecordedAudioUrl(null);
    audioChunksRef.current = [];

    try {
      const audioConstraint: boolean | MediaTrackConstraints = selectedInputId
        ? { deviceId: { exact: selectedInputId } }
        : true;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraint });
      await refreshAudioDevices();
      const ctx = await getAudioContext();
      if (ctx) {
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const updateLevel = () => {
          analyser.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const avg = sum / dataArray.length;
          setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
          animFrameRef.current = requestAnimationFrame(updateLevel);
        };
        updateLevel();
      }

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        setMicLevel(0);
        stream.getTracks().forEach((t) => t.stop());

        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(audioBlob);
        if (recordedAudioUrlRef.current) {
          URL.revokeObjectURL(recordedAudioUrlRef.current);
        }
        recordedAudioUrlRef.current = url;
        setRecordedAudioUrl(url);

        // Auto play recorded voice back through earphones
        setMicState("playing");
        const audio = new Audio(url) as any;
        if (selectedOutputId && typeof audio.setSinkId === "function") {
          try {
            await audio.setSinkId(selectedOutputId);
          } catch {}
        }
        audio.play().catch(() => {});
        audio.onended = () => {
          setMicState("idle");
        };
      };

      recorder.start();
      setMicState("recording");

      // Auto stop after 3 seconds
      setTimeout(() => {
        if (recorder.state === "recording") {
          recorder.stop();
        }
      }, 3000);
    } catch (err) {
      console.warn("Mic test error:", err);
      setMicState("error");
      setTimeout(() => setMicState("idle"), 3000);
    }
  };

  // Cycle check status: null (Chưa test) -> true (Đạt) -> false (Lỗi) -> null
  const toggleCheck = (key: keyof typeof checks) => {
    setChecks((prev) => {
      const cur = prev[key];
      const next: CheckStatus = cur === null ? true : cur === true ? false : null;
      return { ...prev, [key]: next };
    });
  };

  // Clean up audio on unmount
  useEffect(() => {
    return () => {
      stopTone();
      stopSyncTest();
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (recordedAudioUrlRef.current) {
        URL.revokeObjectURL(recordedAudioUrlRef.current);
        recordedAudioUrlRef.current = null;
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Compute final verdict
  const passedCount = Object.values(checks).filter((v) => v === true).length;
  const failedCount = Object.values(checks).filter((v) => v === false).length;
  const allPassed = passedCount === 8 && failedCount === 0;

  const handleFinish = (resultOverride?: "PASS" | "FAIL") => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    stopTone();
    stopSyncTest();

    const finalResult = resultOverride || (allPassed ? "PASS" : "FAIL");
    const selectedOutputLabel = outputDevices.find((d) => d.deviceId === selectedOutputId)?.label || null;
    const selectedInputLabel = inputDevices.find((d) => d.deviceId === selectedInputId)?.label || null;

    const formatCheck = (v: CheckStatus) => (v === true ? "PASS" : v === false ? "FAIL" : "NOT_TESTED");

    const payload = {
      type: "audio",
      tester_type: "audio",
      tester_profile: "AUDIO_VERIFICATION",
      result: finalResult,
      test_phase: testPhase,
      output_device: selectedOutputLabel,
      input_device: selectedInputLabel,
      checks: checks,
      left_channel: formatCheck(checks.driver_left),
      right_channel: formatCheck(checks.driver_right),
      stereo_balance: formatCheck(checks.stereo_balance),
      distortion_test: formatCheck(checks.no_distortion),
      mic_status: formatCheck(checks.mic_clear),
      anc_status: formatCheck(checks.anc_ambient),
      battery_dock: formatCheck(checks.battery_charging),
      touch_controls: formatCheck(checks.touch_controls),
      notes: notes || (finalResult === "PASS" ? "Âm thanh 2 tai & micro hoạt động ổn định" : `Phát hiện ${failedCount > 0 ? failedCount : 1} lỗi âm thanh / micro`),
      checklist: {
        powers_on: checks.battery_charging !== false,
        stable_voltage: checks.battery_charging !== false,
        boots_normally: checks.stereo_balance !== false,
        main_function: checks.driver_left !== false && checks.driver_right !== false,
        reconnect_passed: checks.anc_ambient !== false,
      },
    };

    if (onTestComplete) {
      onTestComplete(payload);
    }
    if (mode === "customer") {
      setTimeout(() => setIsSubmitting(false), 300);
    }
  };

  return (
    <div className="w-full flex flex-col relative bg-[#0a0a0f] border border-white/10 rounded-[2rem] overflow-hidden text-white font-sans shadow-2xl">
      {/* 1. HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 sm:p-6 sm:px-8 border-b border-white/10 bg-white/[0.02] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-11 rounded-2xl bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
            <Headphones className="size-6 text-amber-300" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-white font-black text-base sm:text-xl uppercase tracking-widest font-mono">
                {mode === "customer" ? at.title_customer : at.title_tech}
              </h2>
              {mode === "technician" && (
                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono">
                  {testPhase === "PRE_REPAIR" ? "PRE-REPAIR CHẨN ĐOÁN" : "POST-REPAIR RELEASE TEST"}
                </span>
              )}
              <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-mono">
                WEB AUDIO ENGINE
              </span>
            </div>
            <p className="text-neutral-300 text-[10px] sm:text-xs font-bold uppercase tracking-widest mt-0.5 font-mono">
              {brand ? `${brand} ` : ""}{model === "Tai nghe" && lang !== "vi" ? "" : model} {color ? `(${color}) ` : ""}{at.subtitle_suffix}
            </p>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleFinish("FAIL")}
            className="px-3.5 py-2 sm:px-4 sm:py-2.5 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-[11px] font-mono font-bold uppercase rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
          >
            <XCircle className="size-4" />
            <span>{mode === "customer" ? at.btn_fail_customer : at.btn_fail_tech}</span>
          </Button>
          <Button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleFinish("PASS")}
            className="px-4 py-2 sm:px-5 sm:py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-mono font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-emerald-500/25 cursor-pointer flex items-center gap-1.5"
          >
            {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4 stroke-[2.5]" />}
            <span>{mode === "customer" ? at.btn_pass_customer : at.btn_pass_tech}</span>
          </Button>
        </div>
      </div>

      {/* 2. BODY CONTENT */}
      <div className={`p-4 sm:p-6 space-y-6 ${displayMode === "modal" ? "overflow-y-auto max-h-[75vh] custom-scrollbar" : ""}`}>

        {/* DEVICE INPUT / OUTPUT SELECTOR */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-[#0e0e18] border border-white/10 grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-mono font-bold text-white/50 uppercase tracking-wider flex items-center justify-between">
              <span>{at.output_label}</span>
              <button
                type="button"
                onClick={refreshAudioDevices}
                className="text-indigo-400 hover:text-indigo-300 cursor-pointer"
              >
                {at.refresh}
              </button>
            </label>
            <select
              value={selectedOutputId}
              onChange={(e) => setSelectedOutputId(e.target.value)}
              className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500/50"
            >
              <option value="">{at.output_default}</option>
              {outputDevices.map((d, i) => (
                <option key={d.deviceId || i} value={d.deviceId}>
                  {d.label || `Audio Output #${i + 1}`}
                </option>
              ))}
            </select>
            {!sinkSupported && outputDevices.length > 1 && (
              <span className="text-[10px] text-white/40">
                {at.output_fallback}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-mono font-bold text-white/50 uppercase tracking-wider">
              {at.input_label}
            </label>
            <select
              value={selectedInputId}
              onChange={(e) => setSelectedInputId(e.target.value)}
              className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500/50"
            >
              <option value="">{at.input_default}</option>
              {inputDevices.map((d, i) => (
                <option key={d.deviceId || i} value={d.deviceId}>
                  {d.label || `Mic #${i + 1}`}
                </option>
              ))}
            </select>
          </div>
        </div>
        
        {/* ROW 1: INTERACTIVE STEREO ACOUSTIC SUITE (2x2 GRID) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          
          {/* CARD 1: STEREO CHANNEL BALANCER (Left / Right / Stereo) */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#0e0e18] border border-white/10 space-y-3.5 shadow-md flex flex-col justify-between">
            <div className="space-y-1">
              <span className="text-[11px] font-mono font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <Volume2 className="size-4 text-amber-400" />
                <span>{at.c1_title}</span>
              </span>
              <p className="text-[11px] text-white/50">
                {at.c1_desc}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 py-1">
              {/* Left Channel */}
              <button
                type="button"
                onClick={() => playingTone === "left" ? stopTone() : playChannelTone("left")}
                className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  playingTone === "left"
                    ? "bg-amber-500 text-black border-amber-300 font-bold shadow-[0_0_15px_rgba(245,158,11,0.5)] animate-pulse"
                    : "bg-white/5 hover:bg-white/10 text-slate-200 border-white/10"
                }`}
              >
                <Volume2 className="size-5" />
                <span className="text-xs font-mono font-bold uppercase">{at.left_ear}</span>
                <span className="text-[9px] opacity-70">1 kHz Pan L</span>
              </button>

              {/* Both Channels */}
              <button
                type="button"
                onClick={() => playingTone === "both" ? stopTone() : playChannelTone("both", 440)}
                className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  playingTone === "both"
                    ? "bg-amber-500 text-black border-amber-300 font-bold shadow-[0_0_15px_rgba(245,158,11,0.5)] animate-pulse"
                    : "bg-white/5 hover:bg-white/10 text-slate-200 border-white/10"
                }`}
              >
                <Headphones className="size-5" />
                <span className="text-xs font-mono font-bold uppercase">{at.both_ears}</span>
                <span className="text-[9px] opacity-70">Stereo 440Hz</span>
              </button>

              {/* Right Channel */}
              <button
                type="button"
                onClick={() => playingTone === "right" ? stopTone() : playChannelTone("right")}
                className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  playingTone === "right"
                    ? "bg-amber-500 text-black border-amber-300 font-bold shadow-[0_0_15px_rgba(245,158,11,0.5)] animate-pulse"
                    : "bg-white/5 hover:bg-white/10 text-slate-200 border-white/10"
                }`}
              >
                <Volume2 className="size-5" />
                <span className="text-xs font-mono font-bold uppercase">{at.right_ear}</span>
                <span className="text-[9px] opacity-70">1 kHz Pan R</span>
              </button>
            </div>

            {playingTone && (
              <div className="flex items-center justify-between p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs">
                <span className="flex items-center gap-1.5">
                  <Activity className="size-4 animate-spin text-amber-400" />
                  <span>{at.playing_prefix} {playingTone.toUpperCase()}...</span>
                </span>
                <button
                  type="button"
                  onClick={stopTone}
                  className="px-2 py-0.5 rounded bg-amber-500/30 hover:bg-amber-500/50 text-white font-mono text-[10px] font-bold cursor-pointer"
                >
                  {at.stop_tone}
                </button>
              </div>
            )}
          </div>

          {/* CARD 2: FREQUENCY SWEEP TESTER (BASS TO TREBLE) */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#0e0e18] border border-white/10 space-y-3.5 shadow-md flex flex-col justify-between">
            <div className="space-y-1">
              <span className="text-[11px] font-mono font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                <Activity className="size-4 text-indigo-400" />
                <span>{at.c2_title}</span>
              </span>
              <p className="text-[11px] text-white/50">
                {at.c2_desc}
              </p>
            </div>

            {/* Quick Bass / Mid / Treble Presets */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => playingTone === "bass" ? stopTone() : playChannelTone("bass", 60)}
                className={`py-1.5 px-2 rounded-lg border text-[10px] font-mono font-bold transition-all cursor-pointer ${
                  playingTone === "bass"
                    ? "bg-indigo-500 text-black border-indigo-300"
                    : "bg-white/5 hover:bg-white/10 text-white/80 border-white/10"
                }`}
              >
                Bass 60Hz
              </button>
              <button
                type="button"
                onClick={() => playingTone === "mid" ? stopTone() : playChannelTone("mid", 1000)}
                className={`py-1.5 px-2 rounded-lg border text-[10px] font-mono font-bold transition-all cursor-pointer ${
                  playingTone === "mid"
                    ? "bg-indigo-500 text-black border-indigo-300"
                    : "bg-white/5 hover:bg-white/10 text-white/80 border-white/10"
                }`}
              >
                Mid 1kHz
              </button>
              <button
                type="button"
                onClick={() => playingTone === "treble" ? stopTone() : playChannelTone("treble", 10000)}
                className={`py-1.5 px-2 rounded-lg border text-[10px] font-mono font-bold transition-all cursor-pointer ${
                  playingTone === "treble"
                    ? "bg-indigo-500 text-black border-indigo-300"
                    : "bg-white/5 hover:bg-white/10 text-white/80 border-white/10"
                }`}
              >
                Treble 10kHz
              </button>
            </div>

            {/* Sweep progress indicator */}
            <div className="space-y-1.5 p-3 rounded-xl bg-black/40 border border-white/10">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-400">Bass (20Hz)</span>
                <span className="text-indigo-300 font-bold">{playingTone === "sweep" ? `${sweepProgress}%` : at.ready}</span>
                <span className="text-slate-400">Treble (20kHz)</span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 via-indigo-500 to-amber-500 transition-all duration-75"
                  style={{ width: `${playingTone === "sweep" ? sweepProgress : 0}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={playingTone === "sweep" ? stopTone : playSweep}
              className={`w-full py-2.5 rounded-xl font-mono text-xs font-bold uppercase transition-all cursor-pointer flex items-center justify-center gap-2 ${
                playingTone === "sweep"
                  ? "bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500/30"
                  : "bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/40"
              }`}
            >
              {playingTone === "sweep" ? <Square className="size-4 fill-rose-300" /> : <Play className="size-4 fill-indigo-300" />}
              <span>{playingTone === "sweep" ? at.stop_sweep : at.start_sweep}</span>
            </button>
          </div>

          {/* CARD 3: MICROPHONE RECORD & LOOPBACK */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#0e0e18] border border-white/10 space-y-3.5 shadow-md flex flex-col justify-between">
            <div className="space-y-1">
              <span className="text-[11px] font-mono font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <Mic className="size-4 text-emerald-400" />
                <span>{at.c3_title}</span>
              </span>
              <p className="text-[11px] text-white/50">
                {at.c3_desc}
              </p>
            </div>

            {/* Mic Level VU Meter */}
            <div className="space-y-1.5 p-3 rounded-xl bg-black/40 border border-white/10">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-slate-400">{at.mic_level}</span>
                <span className="text-emerald-400 font-bold">{micState === "recording" ? `${micLevel}%` : micState === "playing" ? at.mic_playing : at.mic_waiting}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-amber-500 transition-all duration-75"
                  style={{ width: `${micLevel}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              disabled={micState === "requesting"}
              onClick={startMicTest}
              className={`w-full py-2.5 rounded-xl font-mono text-xs font-bold uppercase transition-all cursor-pointer flex items-center justify-center gap-2 ${
                micState === "recording"
                  ? "bg-rose-500 text-white font-black animate-pulse shadow-[0_0_15px_rgba(244,63,94,0.5)]"
                  : micState === "playing"
                  ? "bg-indigo-500 text-white font-bold"
                  : "bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40"
              }`}
            >
              <Mic className="size-4" />
              <span>
                {micState === "requesting"
                  ? at.mic_req
                  : micState === "recording"
                  ? at.mic_rec
                  : micState === "playing"
                  ? at.mic_play_btn
                  : at.mic_start}
              </span>
            </button>
          </div>

          {/* CARD 4: BLUETOOTH A/V SYNC TEST */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#0e0e18] border border-white/10 space-y-3.5 shadow-md flex flex-col justify-between">
            <div className="space-y-1">
              <span className="text-[11px] font-mono font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                <Radio className="size-4 text-indigo-400" />
                <span>{at.c4_title}</span>
              </span>
              <p className="text-[11px] text-white/50">
                {at.c4_desc}
              </p>
            </div>

            <div className="flex items-center justify-center p-4 rounded-xl bg-black/40 border border-white/10 gap-3">
              <div
                className={`size-8 rounded-full transition-all duration-75 border ${
                  syncFlash
                    ? "bg-indigo-400 border-white scale-110 shadow-[0_0_24px_rgba(129,140,248,0.9)]"
                    : "bg-white/5 border-white/15"
                }`}
              />
              <span className="text-xs font-mono text-white/70">
                {syncActive ? (syncFlash ? at.sync_beep : at.sync_running) : at.sync_idle}
              </span>
            </div>

            <button
              type="button"
              onClick={toggleSyncTest}
              className={`w-full py-2.5 rounded-xl font-mono text-xs font-bold uppercase transition-all cursor-pointer flex items-center justify-center gap-2 ${
                syncActive
                  ? "bg-rose-500/20 text-rose-300 border border-rose-500/40 hover:bg-rose-500/30"
                  : "bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 border border-indigo-500/40"
              }`}
            >
              {syncActive ? <Square className="size-4 fill-rose-300" /> : <Play className="size-4 fill-indigo-300" />}
              <span>{syncActive ? at.sync_stop : at.sync_start}</span>
            </button>
          </div>
        </div>

        {/* ROW 2: DETAILED CRITERIA MATRIX (EARBUDS / HEADPHONES SPECIFIC) */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#0e0e18] border border-white/10 space-y-4 shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
            <div className="space-y-0.5">
              <span className="text-xs font-mono font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <ClipboardList className="size-3.5 text-indigo-400 shrink-0" strokeWidth={1.75} />
                <span>
                  {at.matrix_title} ({passedCount}/8 {at.matrix_pass_unit}{failedCount > 0 ? ` · ${failedCount} ${at.matrix_fail_unit}` : ""})
                </span>
              </span>
              <p className="text-[11px] text-white/50">
                {at.matrix_hint}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setChecks({
                  driver_left: true,
                  driver_right: true,
                  stereo_balance: true,
                  no_distortion: true,
                  mic_clear: true,
                  touch_controls: true,
                  anc_ambient: true,
                  battery_charging: true,
                })}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 font-mono text-[10px] font-bold cursor-pointer"
              >
                {at.select_all_pass}
              </button>
              <button
                type="button"
                onClick={() => setChecks({
                  driver_left: null,
                  driver_right: null,
                  stereo_balance: null,
                  no_distortion: null,
                  mic_clear: null,
                  touch_controls: null,
                  anc_ambient: null,
                  battery_charging: null,
                })}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 font-mono text-[10px] cursor-pointer"
              >
                {at.reset_untested}
              </button>
            </div>
          </div>

          {/* Grid of 8 checkpoints */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {[
              { id: "driver_left", Icon: Headphones },
              { id: "driver_right", Icon: Headphones },
              { id: "stereo_balance", Icon: Scale },
              { id: "no_distortion", Icon: Volume2 },
              { id: "mic_clear", Icon: Mic },
              { id: "touch_controls", Icon: Hand },
              { id: "anc_ambient", Icon: ShieldCheck },
              { id: "battery_charging", Icon: Zap },
            ].map((chk) => {
              const status = checks[chk.id as keyof typeof checks];
              const chkT = at.checks[chk.id];
              const ChkIcon = chk.Icon;
              return (
                <div
                  key={chk.id}
                  onClick={() => toggleCheck(chk.id as keyof typeof checks)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 select-none ${
                    status === true
                      ? "bg-emerald-500/10 border-emerald-500/30 hover:bg-emerald-500/15"
                      : status === false
                      ? "bg-rose-500/10 border-rose-500/30 hover:bg-rose-500/15"
                      : "bg-white/[0.02] border-white/10 hover:bg-white/[0.05]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <span className="text-xs font-mono font-bold text-white flex items-center gap-1.5">
                      <ChkIcon className="size-3.5 text-indigo-400 shrink-0" strokeWidth={1.75} />
                      <span>{chkT.label}</span>
                    </span>
                    <span className={`size-4 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0 ${
                      status === true
                        ? "bg-emerald-500 text-black"
                        : status === false
                        ? "bg-rose-500 text-white"
                        : "bg-white/10 text-white/50"
                    }`}>
                      {status === true ? "✓" : status === false ? "✕" : "–"}
                    </span>
                  </div>
                  <p className="text-[10px] text-white/50 leading-relaxed">
                    {chkT.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Notes Input */}
          <div className="pt-2">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={at.notes_ph}
              className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-white/20 focus:outline-none focus:border-amber-500/50 font-sans"
            />
          </div>
        </div>

      </div>
    </div>
  );
}

export default AudioTester;
