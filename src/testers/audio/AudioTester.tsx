import React, { useState, useEffect, useRef, useCallback } from "react";
import { Headphones, Volume2, Square, Mic, RotateCcw, RefreshCw, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/i18n/LanguageContext";

type PlayingMode = "left" | "both" | "right" | "bass" | "mid" | "treble" | "sweep" | null;
type MicState = "idle" | "recording" | "playing";

export default function AudioTester() {
  const { lang } = useLanguage();
  const isVi = lang === "vi";

  const [outputs, setOutputs] = useState<MediaDeviceInfo[]>([]);
  const [inputs, setInputs] = useState<MediaDeviceInfo[]>([]);
  const [selectedOut, setSelectedOut] = useState("");
  const [selectedIn, setSelectedIn] = useState("");
  const [playing, setPlaying] = useState<PlayingMode>(null);
  const [sweepHz, setSweepHz] = useState<number | null>(null);
  const [micState, setMicState] = useState<MicState>("idle");
  const [micLevel, setMicLevel] = useState(0);
  const [micUrl, setMicUrl] = useState<string | null>(null);
  const [syncActive, setSyncActive] = useState(false);
  const [syncFlash, setSyncFlash] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const rafRef = useRef<number>(0);
  const syncTimerRef = useRef<number | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const playbackRef = useRef<HTMLAudioElement | null>(null);

  const getCtx = () => {
    if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
      audioCtxRef.current = new AudioContext();
    }
    if (audioCtxRef.current.state === "suspended") {
      void audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  const stopTone = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    if (oscRef.current) {
      try {
        oscRef.current.stop();
        oscRef.current.disconnect();
      } catch {
        // Already stopped
      }
      oscRef.current = null;
    }
    setPlaying(null);
    setSweepHz(null);
  }, []);

  const stopSync = useCallback(() => {
    if (syncTimerRef.current !== null) {
      window.clearInterval(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    setSyncActive(false);
    setSyncFlash(false);
  }, []);

  const stopMic = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state === "recording") {
      recorderRef.current.stop();
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setMicLevel(0);
    setMicState("idle");
  }, []);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const list = await navigator.mediaDevices.enumerateDevices();
      setOutputs(list.filter((d) => d.kind === "audiooutput"));
      setInputs(list.filter((d) => d.kind === "audioinput"));
    } catch {
      // Ignore permission errors before first capture
    }
  }, []);

  useEffect(() => {
    void refreshDevices();
    return () => {
      stopTone();
      stopSync();
      stopMic();
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        void audioCtxRef.current.close();
      }
      if (micUrl) URL.revokeObjectURL(micUrl);
    };
  }, [refreshDevices, stopTone, stopSync, stopMic, micUrl]);

  const playTone = (mode: Exclude<PlayingMode, null | "sweep">, freq: number, pan: number) => {
    stopTone();
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const panner = ctx.createStereoPanner();

    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.value = 0.22;
    panner.pan.value = pan;

    osc.connect(gain).connect(panner).connect(ctx.destination);
    osc.start();
    oscRef.current = osc;
    setPlaying(mode);
  };

  const playSweep = () => {
    stopTone();
    const ctx = getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const duration = 6;
    const startFreq = 20;
    const endFreq = 20000;
    const startTime = ctx.currentTime;

    osc.type = "sine";
    osc.frequency.setValueAtTime(startFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);
    gain.gain.value = 0.18;

    osc.connect(gain).connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration);
    oscRef.current = osc;
    setPlaying("sweep");

    const updateHz = () => {
      const elapsed = ctx.currentTime - startTime;
      if (elapsed >= duration) {
        stopTone();
        return;
      }
      const hz = Math.round(startFreq * Math.pow(endFreq / startFreq, elapsed / duration));
      setSweepHz(hz);
      rafRef.current = requestAnimationFrame(updateHz);
    };
    rafRef.current = requestAnimationFrame(updateHz);
  };

  const toggleSync = () => {
    if (syncActive) {
      stopSync();
      return;
    }
    setSyncActive(true);
    const beep = () => {
      const ctx = getCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 1000;
      gain.gain.value = 0.2;
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
      setSyncFlash(true);
      window.setTimeout(() => setSyncFlash(false), 120);
    };
    beep();
    syncTimerRef.current = window.setInterval(beep, 1000);
  };

  const runMicTest = async () => {
    if (micState === "recording") {
      stopMic();
      return;
    }
    setNotice(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setNotice(isVi ? "Trình duyệt không hỗ trợ ghi âm micro." : "Browser does not support microphone capture.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: selectedIn ? { deviceId: { exact: selectedIn } } : true,
      });
      mediaStreamRef.current = stream;
      void refreshDevices();

      const ctx = getCtx();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const chunks: BlobPart[] = [];
      const rec = new MediaRecorder(stream);
      recorderRef.current = rec;
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        if (chunks.length > 0) {
          if (micUrl) URL.revokeObjectURL(micUrl);
          const url = URL.createObjectURL(new Blob(chunks, { type: "audio/webm" }));
          setMicUrl(url);
        }
        setMicLevel(0);
        setMicState("idle");
      };

      rec.start();
      setMicState("recording");

      const poll = () => {
        if (!mediaStreamRef.current) return;
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setMicLevel(Math.min(100, Math.round((avg / 140) * 100)));
        rafRef.current = requestAnimationFrame(poll);
      };
      rafRef.current = requestAnimationFrame(poll);

      window.setTimeout(() => {
        if (recorderRef.current?.state === "recording") recorderRef.current.stop();
      }, 3500);
    } catch {
      setNotice(isVi ? "Không có quyền truy cập micro hoặc chưa cắm mic." : "Microphone permission denied or no mic detected.");
      setMicState("idle");
    }
  };

  const resetAll = () => {
    stopTone();
    stopSync();
    stopMic();
    setNotice(null);
    if (micUrl) {
      URL.revokeObjectURL(micUrl);
      setMicUrl(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D3D7DF] bg-[#FAFBFD] p-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-[#EEF0FA] text-[#4338CA]">
            <Headphones className="size-5" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#181C24]">
              {isVi ? "Kiểm tra Tai nghe & Micro" : "Headset & Mic Tester"}
            </h2>
            <p className="text-xs text-[#525A66]">
              {isVi
                ? "Test kênh Trái/Phải, quét dải tần 20Hz–20kHz, thu phát mic và nhịp sync"
                : "Test L/R stereo channels, 20Hz–20kHz sweep, mic loopback, and sync pulse"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void refreshDevices()}>
            <RefreshCw className="size-4" />
            {isVi ? "Làm mới" : "Refresh"}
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

      {/* Device selectors */}
      {(outputs.length > 0 || inputs.length > 0) && (
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#D3D7DF] bg-[#FAFBFD] p-4 md:grid-cols-2">
          <label className="space-y-1 text-xs">
            <span className="font-semibold text-[#181C24]">{isVi ? "Thiết bị phát (Output)" : "Output Device"}</span>
            <select
              value={selectedOut}
              onChange={(e) => setSelectedOut(e.target.value)}
              className="h-9 w-full rounded-lg border border-[#D3D7DF] bg-white px-2.5 text-xs text-[#181C24]"
            >
              <option value="">{isVi ? "Mặc định hệ thống" : "System default"}</option>
              {outputs.map((d, i) => (
                <option key={d.deviceId || i} value={d.deviceId}>
                  {d.label || `Output ${i + 1}`}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-semibold text-[#181C24]">{isVi ? "Micro (Input)" : "Input Device (Mic)"}</span>
            <select
              value={selectedIn}
              onChange={(e) => setSelectedIn(e.target.value)}
              className="h-9 w-full rounded-lg border border-[#D3D7DF] bg-white px-2.5 text-xs text-[#181C24]"
            >
              <option value="">{isVi ? "Mặc định hệ thống" : "System default"}</option>
              {inputs.map((d, i) => (
                <option key={d.deviceId || i} value={d.deviceId}>
                  {d.label || `Input ${i + 1}`}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {/* Test cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Stereo L/R */}
        <div className="space-y-3 rounded-2xl border border-[#D3D7DF] bg-[#FAFBFD] p-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-[#181C24]">
              <Volume2 className="size-4 text-[#4338CA]" />
              {isVi ? "1. Kênh Stereo Trái / Phải" : "1. Stereo Channel Check"}
            </span>
            {playing && (
              <Button variant="ghost" size="sm" onClick={stopTone}>
                <Square className="size-3.5" />
                {isVi ? "Dừng" : "Stop"}
              </Button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Button variant={playing === "left" ? "default" : "outline"} onClick={() => (playing === "left" ? stopTone() : playTone("left", 440, -1))}>
              {isVi ? "Trái" : "Left"}
            </Button>
            <Button variant={playing === "both" ? "default" : "outline"} onClick={() => (playing === "both" ? stopTone() : playTone("both", 440, 0))}>
              {isVi ? "Cả hai" : "Both"}
            </Button>
            <Button variant={playing === "right" ? "default" : "outline"} onClick={() => (playing === "right" ? stopTone() : playTone("right", 440, 1))}>
              {isVi ? "Phải" : "Right"}
            </Button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Button size="sm" variant={playing === "bass" ? "default" : "secondary"} onClick={() => (playing === "bass" ? stopTone() : playTone("bass", 60, 0))}>
              Bass 60Hz
            </Button>
            <Button size="sm" variant={playing === "mid" ? "default" : "secondary"} onClick={() => (playing === "mid" ? stopTone() : playTone("mid", 1000, 0))}>
              Mid 1kHz
            </Button>
            <Button size="sm" variant={playing === "treble" ? "default" : "secondary"} onClick={() => (playing === "treble" ? stopTone() : playTone("treble", 10000, 0))}>
              Treble 10kHz
            </Button>
          </div>
        </div>

        {/* Sweep */}
        <div className="space-y-3 rounded-2xl border border-[#D3D7DF] bg-[#FAFBFD] p-5">
          <div className="inline-flex items-center gap-2 text-sm font-bold text-[#181C24]">
            <Activity className="size-4 text-[#4338CA]" />
            {isVi ? "2. Quét dải tần 20Hz – 20kHz" : "2. Frequency Sweep (20Hz – 20kHz)"}
          </div>
          <p className="text-xs text-[#525A66]">
            {isVi ? "Nghe xem loa có bị rè, rung màng hay mất tiếng ở dải tần nào không." : "Listen for rattling, buzz, or dropouts across the full audible range."}
          </p>
          <div className="flex items-center justify-between gap-3">
            <Button variant={playing === "sweep" ? "destructive" : "default"} onClick={() => (playing === "sweep" ? stopTone() : playSweep())}>
              {playing === "sweep" ? (isVi ? "Dừng quét" : "Stop Sweep") : isVi ? "Chạy Sweep (6s)" : "Run Sweep (6s)"}
            </Button>
            <span className="font-mono text-lg font-bold tabular-nums text-[#4338CA]">
              {sweepHz ? `${sweepHz.toLocaleString()} Hz` : "—"}
            </span>
          </div>
        </div>

        {/* Mic */}
        <div className="space-y-3 rounded-2xl border border-[#D3D7DF] bg-[#FAFBFD] p-5">
          <div className="inline-flex items-center gap-2 text-sm font-bold text-[#181C24]">
            <Mic className="size-4 text-[#4338CA]" />
            {isVi ? "3. Kiểm tra Micro (thu 3.5s & nghe lại)" : "3. Microphone Record & Playback (3.5s)"}
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-[#E6E9F0]">
            <div className="h-full rounded-full bg-[#4338CA] transition-[width] duration-75" style={{ width: `${micLevel}%` }} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant={micState === "recording" ? "destructive" : "default"} size="sm" onClick={() => void runMicTest()}>
              {micState === "recording" ? (isVi ? "Dừng thu" : "Stop") : isVi ? "Thu âm thử" : "Record"}
            </Button>
            {micUrl && (
              <audio ref={playbackRef} controls src={micUrl} className="h-8 max-w-full flex-1" />
            )}
          </div>
        </div>

        {/* Sync Beep */}
        <div className="space-y-3 rounded-2xl border border-[#D3D7DF] bg-[#FAFBFD] p-5">
          <div className="inline-flex items-center gap-2 text-sm font-bold text-[#181C24]">
            <Activity className="size-4 text-[#4338CA]" />
            {isVi ? "4. Nhịp Sync (nghe trễ Bluetooth)" : "4. A/V Sync Pulse (Bluetooth latency)"}
          </div>
          <p className="text-xs text-[#525A66]">
            {isVi ? "Quan sát đèn nháy đồng thời với tiếng beep 1kHz mỗi giây." : "Compare the visual flash with the 1kHz beep every second."}
          </p>
          <div className="flex items-center justify-between gap-3">
            <Button variant={syncActive ? "destructive" : "outline"} size="sm" onClick={toggleSync}>
              {syncActive ? (isVi ? "Dừng nhịp" : "Stop Pulse") : isVi ? "Bắt đầu" : "Start Pulse"}
            </Button>
            <div
              className={`size-8 rounded-full border transition-colors ${
                syncFlash
                  ? "border-[#4338CA] bg-[#4338CA]"
                  : "border-[#D3D7DF] bg-[#F1F3F7]"
              }`}
              aria-label="Sync flash indicator"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
