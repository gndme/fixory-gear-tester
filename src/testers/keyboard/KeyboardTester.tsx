import React, { useState, useEffect, useRef, useCallback } from "react";
import { RotateCcw, Keyboard, AlertTriangle, CheckCircle2, Usb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { isWebHIDSupported, requestGamingGearDevice, runWebHIDDiagnostics } from "@/lib/webhid/hidManager";
import { WebHIDDiagnosticResult } from "@/lib/webhid/types";
import { useLanguage } from "@/i18n/LanguageContext";

interface KeyDef {
  code: string;
  label: string;
  w?: number;
}

const KEY_ROWS: KeyDef[][] = [
  [
    { code: "Escape", label: "Esc" },
    { code: "F1", label: "F1" }, { code: "F2", label: "F2" }, { code: "F3", label: "F3" }, { code: "F4", label: "F4" },
    { code: "F5", label: "F5" }, { code: "F6", label: "F6" }, { code: "F7", label: "F7" }, { code: "F8", label: "F8" },
    { code: "F9", label: "F9" }, { code: "F10", label: "F10" }, { code: "F11", label: "F11" }, { code: "F12", label: "F12" },
    { code: "Delete", label: "Del", w: 1.4 },
  ],
  [
    { code: "Backquote", label: "`" },
    { code: "Digit1", label: "1" }, { code: "Digit2", label: "2" }, { code: "Digit3", label: "3" }, { code: "Digit4", label: "4" },
    { code: "Digit5", label: "5" }, { code: "Digit6", label: "6" }, { code: "Digit7", label: "7" }, { code: "Digit8", label: "8" },
    { code: "Digit9", label: "9" }, { code: "Digit0", label: "0" }, { code: "Minus", label: "-" }, { code: "Equal", label: "=" },
    { code: "Backspace", label: "Back", w: 2 },
  ],
  [
    { code: "Tab", label: "Tab", w: 1.5 },
    { code: "KeyQ", label: "Q" }, { code: "KeyW", label: "W" }, { code: "KeyE", label: "E" }, { code: "KeyR", label: "R" },
    { code: "KeyT", label: "T" }, { code: "KeyY", label: "Y" }, { code: "KeyU", label: "U" }, { code: "KeyI", label: "I" },
    { code: "KeyO", label: "O" }, { code: "KeyP", label: "P" }, { code: "BracketLeft", label: "[" }, { code: "BracketRight", label: "]" },
    { code: "Backslash", label: "\\", w: 1.5 },
  ],
  [
    { code: "CapsLock", label: "Caps", w: 1.75 },
    { code: "KeyA", label: "A" }, { code: "KeyS", label: "S" }, { code: "KeyD", label: "D" }, { code: "KeyF", label: "F" },
    { code: "KeyG", label: "G" }, { code: "KeyH", label: "H" }, { code: "KeyJ", label: "J" }, { code: "KeyK", label: "K" },
    { code: "KeyL", label: "L" }, { code: "Semicolon", label: ";" }, { code: "Quote", label: "'" },
    { code: "Enter", label: "Enter", w: 2.25 },
  ],
  [
    { code: "ShiftLeft", label: "Shift", w: 2.25 },
    { code: "KeyZ", label: "Z" }, { code: "KeyX", label: "X" }, { code: "KeyC", label: "C" }, { code: "KeyV", label: "V" },
    { code: "KeyB", label: "B" }, { code: "KeyN", label: "N" }, { code: "KeyM", label: "M" }, { code: "Comma", label: "," },
    { code: "Period", label: "." }, { code: "Slash", label: "/" },
    { code: "ShiftRight", label: "Shift", w: 1.75 },
    { code: "ArrowUp", label: "↑" },
  ],
  [
    { code: "ControlLeft", label: "Ctrl", w: 1.25 },
    { code: "MetaLeft", label: "Win", w: 1.25 },
    { code: "AltLeft", label: "Alt", w: 1.25 },
    { code: "Space", label: "Space", w: 5.5 },
    { code: "AltRight", label: "Alt", w: 1.25 },
    { code: "ControlRight", label: "Ctrl", w: 1.25 },
    { code: "ArrowLeft", label: "←" },
    { code: "ArrowDown", label: "↓" },
    { code: "ArrowRight", label: "→" },
  ],
];

const CHATTER_THRESHOLD_MS = 40;

export default function KeyboardTester() {
  const { lang } = useLanguage();
  const isVi = lang === "vi";

  const [pressed, setPressed] = useState<Set<string>>(new Set());
  const [tested, setTested] = useState<Set<string>>(new Set());
  const [chatterKeys, setChatterKeys] = useState<Record<string, number>>({});
  const [peakNkro, setPeakNkro] = useState(0);
  const [lastKey, setLastKey] = useState<string>("-");
  const [totalPresses, setTotalPresses] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [hidInfo, setHidInfo] = useState<WebHIDDiagnosticResult | null>(null);
  const [hidError, setHidError] = useState<string | null>(null);

  const lastUpRef = useRef<Record<string, number>>({});
  const pressedRef = useRef<Set<string>>(new Set());

  const resetAll = useCallback(() => {
    pressedRef.current = new Set();
    lastUpRef.current = {};
    setPressed(new Set());
    setTested(new Set());
    setChatterKeys({});
    setPeakNkro(0);
    setLastKey("-");
    setTotalPresses(0);
    setLogs([]);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      e.preventDefault();
      const code = e.code;
      const now = performance.now();

      const nextPressed = new Set(pressedRef.current);
      nextPressed.add(code);
      pressedRef.current = nextPressed;
      setPressed(nextPressed);
      setPeakNkro((p) => (nextPressed.size > p ? nextPressed.size : p));

      setTested((prev) => {
        const n = new Set(prev);
        n.add(code);
        return n;
      });
      setLastKey(code);
      setTotalPresses((c) => c + 1);

      const prevUp = lastUpRef.current[code];
      if (prevUp) {
        const gap = now - prevUp;
        if (gap > 0 && gap < CHATTER_THRESHOLD_MS) {
          setChatterKeys((ck) => ({ ...ck, [code]: (ck[code] || 0) + 1 }));
          setLogs((l) => [`${gap.toFixed(1)}ms ${code} [${isVi ? "KEY CHATTER" : "CHATTER"}]`, ...l].slice(0, 40));
          return;
        }
      }
      setLogs((l) => [`DOWN ${code}`, ...l].slice(0, 40));
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      lastUpRef.current[code] = performance.now();
      const nextPressed = new Set(pressedRef.current);
      nextPressed.delete(code);
      pressedRef.current = nextPressed;
      setPressed(nextPressed);
    };

    const onBlur = () => {
      pressedRef.current = new Set();
      setPressed(new Set());
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [isVi]);

  const connectWebHID = async () => {
    setHidError(null);
    try {
      const dev = await requestGamingGearDevice();
      if (!dev) return;
      const info = await runWebHIDDiagnostics(dev, "keyboard");
      setHidInfo(info);
    } catch (err) {
      setHidError(err instanceof Error ? err.message : "Failed to connect WebHID device");
    }
  };

  const totalChatter = Object.values(chatterKeys).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D3D7DF] bg-[#FAFBFD] p-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-[#EEF0FA] text-[#4338CA]">
            <Keyboard className="size-5" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#181C24]">
              {isVi ? "Kiểm tra Bàn phím cơ" : "Mechanical Keyboard Tester"}
            </h2>
            <p className="text-xs text-[#525A66]">
              {isVi
                ? "Nhấn từng phím để kiểm tra liệt phím, key chatter (<40ms) và NKRO"
                : "Press keys to detect dead switches, key chatter (<40ms), and NKRO rollover"}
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
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#D3D7DF] bg-[#FAFBFD] p-3">
          <div className="text-[11px] text-[#525A66]">{isVi ? "Phím đã test" : "Keys Tested"}</div>
          <div className="mt-0.5 font-mono text-xl font-bold text-[#181C24] tabular-nums">{tested.size}</div>
        </div>
        <div className="rounded-xl border border-[#D3D7DF] bg-[#FAFBFD] p-3">
          <div className="text-[11px] text-[#525A66]">{isVi ? "NKRO tối đa" : "Peak NKRO"}</div>
          <div className="mt-0.5 font-mono text-xl font-bold text-[#181C24] tabular-nums">{peakNkro}</div>
        </div>
        <div className="rounded-xl border border-[#D3D7DF] bg-[#FAFBFD] p-3">
          <div className="text-[11px] text-[#525A66]">{isVi ? "Phím vừa nhấn" : "Last Key"}</div>
          <div className="mt-0.5 truncate font-mono text-lg font-bold text-[#4338CA]">{lastKey}</div>
        </div>
        <div
          className={`rounded-xl border p-3 ${
            totalChatter > 0
              ? "border-rose-300 bg-rose-50 text-rose-800"
              : "border-[#D3D7DF] bg-[#FAFBFD] text-[#181C24]"
          }`}
        >
          <div className="text-[11px] opacity-80">Key Chatter (&lt;40ms)</div>
          <div className="mt-0.5 font-mono text-xl font-bold tabular-nums">{totalChatter}</div>
        </div>
      </div>

      {/* Keyboard Matrix */}
      <div className="overflow-x-auto rounded-2xl border border-[#D3D7DF] bg-[#FAFBFD] p-4">
        <div className="mx-auto min-w-[740px] max-w-[940px] space-y-2">
          {KEY_ROWS.map((row, ri) => (
            <div key={ri} className="flex gap-1.5">
              {row.map((k) => {
                const isDown = pressed.has(k.code);
                const hasChatter = (chatterKeys[k.code] || 0) > 0;
                const isOk = tested.has(k.code);
                return (
                  <div
                    key={k.code}
                    style={{ flexGrow: k.w || 1, flexBasis: 0 }}
                    className={`flex h-11 items-center justify-center rounded-lg border font-mono text-xs font-semibold select-none transition-colors ${
                      isDown
                        ? "border-[#4338CA] bg-[#4338CA] text-white"
                        : hasChatter
                        ? "border-rose-400 bg-rose-100 text-rose-800"
                        : isOk
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                        : "border-[#D3D7DF] bg-white text-[#181C24]"
                    }`}
                  >
                    {k.label}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-[11px] text-[#525A66]">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded border border-[#D3D7DF] bg-white" />
            {isVi ? "Chưa nhấn" : "Untested"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded border border-[#4338CA] bg-[#4338CA]" />
            {isVi ? "Đang giữ" : "Active"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded border border-emerald-300 bg-emerald-50" />
            {isVi ? "Đã nhận" : "Passed"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded border border-rose-400 bg-rose-100" />
            {isVi ? "Chatter (<40ms)" : "Chatter (<40ms)"}
          </span>
        </div>
      </div>

      {/* Status + recent events */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div
          className={`flex items-start gap-3 rounded-2xl border p-4 ${
            totalChatter > 0
              ? "border-rose-200 bg-rose-50 text-rose-900"
              : "border-[#D3D7DF] bg-[#FAFBFD] text-[#181C24]"
          }`}
        >
          {totalChatter > 0 ? (
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-rose-600" />
          ) : (
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
          )}
          <div className="text-xs leading-relaxed">
            <div className="font-semibold">
              {totalChatter > 0
                ? isVi
                  ? `Phát hiện ${totalChatter} lần lặp phím bất thường (key chatter)`
                  : `Detected ${totalChatter} key chatter event(s)`
                : isVi
                ? `Đã ghi nhận ${totalPresses} lượt nhấn — chưa có lỗi chatter`
                : `${totalPresses} key presses recorded — no chatter detected`}
            </div>
            <div className="mt-1 opacity-80">
              {isVi
                ? "Mỗi lần nhả phím rồi tự kích hoạt lại trong < 40ms sẽ được đánh dấu đỏ."
                : "Re-triggers occurring within 40ms after key release are flagged in red."}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#D3D7DF] bg-[#FAFBFD] p-4">
          <div className="mb-2 text-xs font-semibold text-[#181C24]">
            {isVi ? "Sự kiện gần nhất" : "Recent Key Events"}
          </div>
          <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
            {logs.slice(0, 14).map((l, i) => (
              <span
                key={i}
                className={`rounded px-2 py-0.5 ${
                  l.includes("CHATTER")
                    ? "bg-rose-50 text-rose-700 font-semibold"
                    : "bg-zinc-100 text-zinc-700"
                }`}
              >
                {l}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
