import React, { useState, useRef, useCallback, useEffect } from "react";
import { RotateCcw, Usb, Activity, AlertTriangle, CheckCircle2, Mouse } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import MouseSVG, { ButtonStatus } from "./MouseSVG";
import {
  classifyMouseBounce,
  formatMouseDeltaLog,
  mergeMouseFaultKind,
  MouseButtonFaultKind,
  resolveHighResEventTimestamp,
} from "./mouseBounceDetector";
import { isWebHIDSupported, requestGamingGearDevice, runWebHIDDiagnostics } from "@/lib/webhid/hidManager";
import { WebHIDDiagnosticResult } from "@/lib/webhid/types";
import { useLanguage } from "@/i18n/LanguageContext";

type BtnKey = "left" | "right" | "middle" | "back" | "forward";

const BUTTON_MAP: Record<number, BtnKey> = {
  0: "left",
  1: "middle",
  2: "right",
  3: "back",
  4: "forward",
};

const BUTTON_LABELS: Record<BtnKey, string> = {
  left: "LMB",
  right: "RMB",
  middle: "MMB",
  back: "M4",
  forward: "M5",
};

export default function MouseTester() {
  const { lang } = useLanguage();
  const isVi = lang === "vi";

  const [counts, setCounts] = useState<Record<BtnKey, number>>({
    left: 0,
    right: 0,
    middle: 0,
    back: 0,
    forward: 0,
  });
  const [dblCounts, setDblCounts] = useState<Record<BtnKey, number>>({
    left: 0,
    right: 0,
    middle: 0,
    back: 0,
    forward: 0,
  });
  const [dropCounts, setDropCounts] = useState<Record<BtnKey, number>>({
    left: 0,
    right: 0,
    middle: 0,
    back: 0,
    forward: 0,
  });
  const [warnCounts, setWarnCounts] = useState<Record<BtnKey, number>>({
    left: 0,
    right: 0,
    middle: 0,
    back: 0,
    forward: 0,
  });
  const [active, setActive] = useState<Partial<Record<BtnKey, boolean>>>({});
  const [faultKinds, setFaultKinds] = useState<Partial<Record<BtnKey, MouseButtonFaultKind>>>({});
  const [scrollUp, setScrollUp] = useState(0);
  const [scrollDown, setScrollDown] = useState(0);
  const [reverseScrolls, setReverseScrolls] = useState(0);
  const [wheelDir, setWheelDir] = useState<"up" | "down" | null>(null);
  const [pollingHz, setPollingHz] = useState<number>(0);
  const [peakPollingHz, setPeakPollingHz] = useState<number>(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [hidInfo, setHidInfo] = useState<WebHIDDiagnosticResult | null>(null);
  const [hidError, setHidError] = useState<string | null>(null);

  const lastDownRef = useRef<Partial<Record<BtnKey, number>>>({});
  const lastUpRef = useRef<Partial<Record<BtnKey, number>>>({});
  const prevHoldRef = useRef<Partial<Record<BtnKey, number>>>({});
  const lastWheelRef = useRef<{ dir: "up" | "down"; ts: number } | null>(null);
  const moveTimesRef = useRef<number[]>([]);
  const padRef = useRef<HTMLDivElement | null>(null);

  const resetAll = useCallback(() => {
    setCounts({ left: 0, right: 0, middle: 0, back: 0, forward: 0 });
    setDblCounts({ left: 0, right: 0, middle: 0, back: 0, forward: 0 });
    setDropCounts({ left: 0, right: 0, middle: 0, back: 0, forward: 0 });
    setWarnCounts({ left: 0, right: 0, middle: 0, back: 0, forward: 0 });
    setActive({});
    setFaultKinds({});
    setScrollUp(0);
    setScrollDown(0);
    setReverseScrolls(0);
    setWheelDir(null);
    setPollingHz(0);
    setPeakPollingHz(0);
    setLogs([]);
    lastDownRef.current = {};
    lastUpRef.current = {};
    prevHoldRef.current = {};
    lastWheelRef.current = null;
    moveTimesRef.current = [];
  }, []);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    const key = BUTTON_MAP[e.button];
    if (!key) return;
    const now = resolveHighResEventTimestamp(e.timeStamp);
    const prevDown = lastDownRef.current[key] ?? 0;
    const prevUp = lastUpRef.current[key] ?? 0;
    const prevHold = prevHoldRef.current[key] ?? 0;

    setActive((s) => ({ ...s, [key]: true }));
    setCounts((c) => ({ ...c, [key]: c[key] + 1 }));

    if (prevDown > 0) {
      const sample = {
        deltaDownMs: now - prevDown,
        deltaFromUpMs: prevUp > prevDown ? now - prevUp : 0,
        prevHoldMs: prevHold,
      };
      const result = classifyMouseBounce(sample);
      const entry = formatMouseDeltaLog(` ${BUTTON_LABELS[key]}`, result, prevHold);
      setLogs((prev) => [entry, ...prev].slice(0, 60));

      if (result.tier === "dbl") {
        setDblCounts((c) => ({ ...c, [key]: c[key] + 1 }));
        setFaultKinds((fk) => ({ ...fk, [key]: mergeMouseFaultKind(fk[key], "dbl") }));
      } else if (result.tier === "drop") {
        setDropCounts((c) => ({ ...c, [key]: c[key] + 1 }));
        setFaultKinds((fk) => ({ ...fk, [key]: mergeMouseFaultKind(fk[key], "drop") }));
      } else if (result.tier === "warn") {
        setWarnCounts((c) => ({ ...c, [key]: c[key] + 1 }));
      }
    }

    lastDownRef.current[key] = now;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const now = resolveHighResEventTimestamp(e.timeStamp);
    const dir: "up" | "down" = e.deltaY < 0 ? "up" : "down";
    setWheelDir(dir);
    if (dir === "up") setScrollUp((n) => n + 1);
    else setScrollDown((n) => n + 1);

    const prev = lastWheelRef.current;
    if (prev && prev.dir !== dir && now - prev.ts < 85) {
      setReverseScrolls((n) => n + 1);
      setLogs((l) => [`${((now - prev.ts) / 1000).toFixed(3)}s SCROLL [${isVi ? "CUỘN NGƯỢC" : "REVERSE"}]`, ...l].slice(0, 60));
    }
    lastWheelRef.current = { dir, ts: now };
    window.setTimeout(() => setWheelDir((cur) => (cur === dir ? null : cur)), 140);
  };

  // Guarantee button release even if pointer leaves the test pad before mouseup / tab loses focus
  useEffect(() => {
    const onWinMouseUp = (e: MouseEvent) => {
      const key = BUTTON_MAP[e.button];
      if (!key) return;
      const now = resolveHighResEventTimestamp(e.timeStamp);
      const downTs = lastDownRef.current[key];
      if (downTs) {
        prevHoldRef.current[key] = Math.max(0, now - downTs);
      }
      lastUpRef.current[key] = now;
      setActive((s) => (s[key] ? { ...s, [key]: false } : s));
    };
    const onBlur = () => setActive({});
    window.addEventListener("mouseup", onWinMouseUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("mouseup", onWinMouseUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  // High-frequency polling rate measurement inside test pad
  useEffect(() => {
    const el = padRef.current;
    if (!el) return;
    const onMove = (e: Event) => {
      const pe = e as PointerEvent;
      const now = resolveHighResEventTimestamp(pe.timeStamp);
      const arr = moveTimesRef.current;
      arr.push(now);
      const cutoff = now - 500;
      while (arr.length > 0 && arr[0] < cutoff) arr.shift();
      if (arr.length >= 2) {
        const span = arr[arr.length - 1] - arr[0];
        if (span > 0) {
          const hz = Math.round(((arr.length - 1) / span) * 1000);
          setPollingHz(hz);
          setPeakPollingHz((p) => (hz > p ? hz : p));
        }
      }
    };
    const evtName = "onpointerrawupdate" in window ? "pointerrawupdate" : "pointermove";
    el.addEventListener(evtName, onMove, { passive: true });
    return () => el.removeEventListener(evtName, onMove);
  }, []);

  const connectWebHID = async () => {
    setHidError(null);
    try {
      const dev = await requestGamingGearDevice();
      if (!dev) return;
      const info = await runWebHIDDiagnostics(dev, "mouse");
      setHidInfo(info);
    } catch (err) {
      setHidError(err instanceof Error ? err.message : "Failed to connect WebHID device");
    }
  };

  const toStatus = (k: BtnKey): ButtonStatus => {
    if (dblCounts[k] > 0 || dropCounts[k] > 0) return "double-click";
    if (counts[k] > 0) return "tested";
    return "untested";
  };

  const svgActive: Record<string, boolean> = {
    left: Boolean(active.left),
    right: Boolean(active.right),
    middle: Boolean(active.middle),
    sideBack: Boolean(active.back),
    sideForward: Boolean(active.forward),
    scrollUp: wheelDir === "up",
    scrollDown: wheelDir === "down",
  };

  const svgStatus: Record<string, ButtonStatus> = {
    left: toStatus("left"),
    right: toStatus("right"),
    middle: toStatus("middle"),
    sideBack: toStatus("back"),
    sideForward: toStatus("forward"),
    scrollUp: reverseScrolls > 0 ? "double-click" : scrollUp > 0 ? "tested" : "untested",
    scrollDown: reverseScrolls > 0 ? "double-click" : scrollDown > 0 ? "tested" : "untested",
  };

  const svgFaultKinds: Record<string, MouseButtonFaultKind> = {};
  if (faultKinds.left) svgFaultKinds.left = faultKinds.left;
  if (faultKinds.right) svgFaultKinds.right = faultKinds.right;
  if (faultKinds.middle) svgFaultKinds.middle = faultKinds.middle;
  if (faultKinds.back) svgFaultKinds.sideBack = faultKinds.back;
  if (faultKinds.forward) svgFaultKinds.sideForward = faultKinds.forward;

  const totalFaults =
    Object.values(dblCounts).reduce((a, b) => a + b, 0) +
    Object.values(dropCounts).reduce((a, b) => a + b, 0) +
    reverseScrolls;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D3D7DF] bg-[#FAFBFD] p-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-[#EEF0FA] text-[#4338CA]">
            <Mouse className="size-5" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#181C24]">
              {isVi ? "Kiểm tra Chuột Gaming" : "Gaming Mouse Tester"}
            </h2>
            <p className="text-xs text-[#525A66]">
              {isVi
                ? "Bắt lỗi click đúp, tuột kéo thả, cuộn ngược encoder và đo Polling Rate (Hz)"
                : "Detect double-click bounce, drag dropout, reverse scroll, and measure polling rate (Hz)"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isWebHIDSupported() && (
            <Button variant="outline" size="sm" onClick={connectWebHID}>
              <Usb className="size-4" />
              {hidInfo ? hidInfo.productName : isVi ? "Đọc thông tin USB (WebHID)" : "Read USB Info (WebHID)"}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={resetAll}>
            <RotateCcw className="size-4" />
            {isVi ? "Đặt lại" : "Reset"}
          </Button>
        </div>
      </div>

      {hidError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
          {hidError}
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
          <span className="text-[#525A66]">
            {hidInfo.isWireless ? (isVi ? "Không dây / Receiver" : "Wireless / Receiver") : isVi ? "Có dây" : "Wired"}
          </span>
        </div>
      )}

      {/* Main grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Interactive test pad */}
        <div className="space-y-4 lg:col-span-7">
          <div
            ref={padRef}
            onMouseDown={handleMouseDown}
            onWheel={handleWheel}
            onContextMenu={(e) => e.preventDefault()}
            onAuxClick={(e) => e.preventDefault()}
            className="select-none rounded-2xl border-2 border-dashed border-[#C7CCEE] bg-[#FAFBFD] p-5 transition-colors hover:border-[#4338CA]"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-[#525A66]">
              <span>
                {isVi
                  ? "Click, giữ kéo, lăn cuộn hoặc di chuột nhanh trong vùng này"
                  : "Click, hold, scroll, or move rapidly inside this area"}
              </span>
              <span className="whitespace-nowrap font-mono font-semibold text-[#181C24] tabular-nums">
                {pollingHz} Hz <span className="font-normal text-[#525A66]">(peak {peakPollingHz} Hz)</span>
              </span>
            </div>

            <div className="mx-auto flex max-w-[260px] justify-center rounded-2xl bg-[#14161F] p-5 shadow-inner">
              <MouseSVG
                active={svgActive}
                status={svgStatus}
                faultKinds={svgFaultKinds}
                className="h-auto w-48"
              />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {(["left", "right", "middle", "back", "forward"] as BtnKey[]).map((k) => {
                const err = dblCounts[k] + dropCounts[k];
                return (
                  <div
                    key={k}
                    className={`rounded-xl border px-2.5 py-2 text-center text-xs ${
                      err > 0
                        ? "border-rose-300 bg-rose-50 text-rose-800"
                        : warnCounts[k] > 0
                        ? "border-amber-300 bg-amber-50 text-amber-800"
                        : counts[k] > 0
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-[#D3D7DF] bg-white text-[#525A66]"
                    }`}
                  >
                    <div className="font-mono font-bold">{BUTTON_LABELS[k]}</div>
                    <div className="mt-0.5 font-mono text-sm font-semibold tabular-nums">{counts[k]}</div>
                    {err > 0 && <div className="text-[10px] font-semibold">{err} err</div>}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Scroll stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-[#D3D7DF] bg-[#FAFBFD] p-3 text-center">
              <div className="text-[11px] text-[#525A66]">{isVi ? "Cuộn lên" : "Scroll Up"}</div>
              <div className="mt-0.5 font-mono text-xl font-bold text-[#181C24] tabular-nums">{scrollUp}</div>
            </div>
            <div className="rounded-xl border border-[#D3D7DF] bg-[#FAFBFD] p-3 text-center">
              <div className="text-[11px] text-[#525A66]">{isVi ? "Cuộn xuống" : "Scroll Down"}</div>
              <div className="mt-0.5 font-mono text-xl font-bold text-[#181C24] tabular-nums">{scrollDown}</div>
            </div>
            <div
              className={`rounded-xl border p-3 text-center ${
                reverseScrolls > 0
                  ? "border-rose-300 bg-rose-50 text-rose-800"
                  : "border-[#D3D7DF] bg-[#FAFBFD] text-[#181C24]"
              }`}
            >
              <div className="text-[11px] opacity-80">{isVi ? "Cuộn ngược (<85ms)" : "Reverse Jump (<85ms)"}</div>
              <div className="mt-0.5 font-mono text-xl font-bold tabular-nums">{reverseScrolls}</div>
            </div>
          </div>
        </div>

        {/* Summary & event log */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          <div
            className={`flex items-start gap-3 rounded-2xl border p-4 ${
              totalFaults > 0
                ? "border-rose-200 bg-rose-50 text-rose-900"
                : "border-[#D3D7DF] bg-[#FAFBFD] text-[#181C24]"
            }`}
          >
            {totalFaults > 0 ? (
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-rose-600" />
            ) : (
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
            )}
            <div className="text-xs leading-relaxed">
              <div className="font-semibold">
                {totalFaults > 0
                  ? isVi
                    ? `Phát hiện ${totalFaults} dấu hiệu lỗi`
                    : `${totalFaults} potential fault event(s) detected`
                  : isVi
                  ? "Chưa ghi nhận lỗi click đúp / cuộn ngược"
                  : "No bounce or reverse-scroll faults recorded yet"}
              </div>
              <div className="mt-1 opacity-80">
                {isVi
                  ? "Ngưỡng bắt lỗi: click đúp < 45ms (Down→Down) hoặc < 18ms (Up→Down); tuột kéo thả khi giữ ≥ 150ms rồi nảy < 20ms."
                  : "Thresholds: double-click < 45ms (Down→Down) or < 18ms (Up→Down); drag dropout when hold ≥ 150ms then gap < 20ms."}
              </div>
            </div>
          </div>

          <div className="flex min-h-[260px] flex-1 flex-col rounded-2xl border border-[#D3D7DF] bg-[#FAFBFD] p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#181C24]">
              <Activity className="size-4 text-[#4338CA]" />
              {isVi ? "Nhật ký tín hiệu (delta ms)" : "Signal Log (delta ms)"}
            </div>
            <div className="flex-1 space-y-1 overflow-y-auto font-mono text-[11px] max-h-[300px]">
              {logs.length === 0 ? (
                <p className="py-8 text-center text-[#525A66]">
                  {isVi ? "Bắt đầu click hoặc lăn chuột để xem nhật ký." : "Click or scroll to view live timestamps."}
                </p>
              ) : (
                logs.map((line, i) => (
                  <div
                    key={i}
                    className={`rounded px-2 py-1 ${
                      line.includes("LỖI") || line.includes("REVERSE")
                        ? "bg-rose-50 text-rose-700 font-semibold"
                        : line.includes("NHỊP NHANH")
                        ? "bg-amber-50 text-amber-800"
                        : "bg-zinc-50 text-zinc-700"
                    }`}
                  >
                    {line}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
