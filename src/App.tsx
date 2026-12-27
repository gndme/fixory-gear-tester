import React, { useState } from "react";
import { Mouse, Keyboard, Gamepad2, Headphones, Github, Globe } from "lucide-react";
import { LanguageProvider, useLanguage } from "@/i18n/LanguageContext";
import { SUPPORTED_LANGUAGES } from "@/i18n/types";
import MouseTester from "@/components/tester/MouseTester";
import KeyboardTester from "@/components/tester/KeyboardTester";
import GamepadTester from "@/components/tester/GamepadTester";
import AudioTester from "@/components/tester/AudioTester";

type TabId = "mouse" | "keyboard" | "gamepad" | "audio";

const TABS: Array<{ id: TabId; labelVi: string; labelEn: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }> = [
  { id: "mouse", labelVi: "Chuột", labelEn: "Mouse", icon: Mouse },
  { id: "keyboard", labelVi: "Bàn phím", labelEn: "Keyboard", icon: Keyboard },
  { id: "gamepad", labelVi: "Tay cầm", labelEn: "Gamepad", icon: Gamepad2 },
  { id: "audio", labelVi: "Tai nghe & Mic", labelEn: "Audio & Mic", icon: Headphones },
];

function Shell() {
  const [tab, setTab] = useState<TabId>("mouse");
  const { lang, setLang } = useLanguage();
  const isVi = lang === "vi";

  return (
    <div className="flex min-h-screen flex-col bg-[#ECEEF2] text-[#181C24]">
      <header className="sticky top-0 z-30 border-b border-[#D3D7DF] bg-[#FAFBFD]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-[#4F46E5] text-sm font-black text-white">
              F
            </div>
            <div>
              <div className="text-sm font-bold leading-none text-[#181C24]">
                FIXORY <span className="text-[#4338CA]">Gear Tester</span>
              </div>
              <div className="mt-0.5 text-[11px] text-[#525A66]">
                {isVi ? "Kiểm tra phần cứng trực tiếp trên trình duyệt" : "Browser-based hardware diagnostics"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Language"
              value={lang}
              onChange={(e) => setLang(e.target.value as typeof lang)}
              className="h-8 rounded-lg border border-[#D3D7DF] bg-white px-2 text-xs font-medium text-[#181C24] outline-none focus:border-[#4338CA]"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.code.toUpperCase()}
                </option>
              ))}
            </select>
            <a
              href="https://github.com/gndme/fixory-gear-tester"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D3D7DF] bg-white px-2.5 text-xs font-medium text-[#181C24] transition-colors hover:border-zinc-400"
            >
              <Github className="size-3.5" />
              <span className="hidden sm:inline">GitHub</span>
            </a>
          </div>
        </div>

        <div className="mx-auto max-w-6xl overflow-x-auto px-4 pb-0 sm:px-6">
          <nav className="flex gap-1" aria-label="Tester modes">
            {TABS.map(({ id, labelVi, labelEn, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setTab(id);
                    window.scrollTo({ top: 0 });
                  }}
                  className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                    active
                      ? "border-[#4338CA] text-[#4338CA]"
                      : "border-transparent text-[#525A66] hover:text-[#181C24]"
                  }`}
                >
                  <Icon className="size-4" strokeWidth={1.75} />
                  <span>{isVi ? labelVi : labelEn}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        {tab === "mouse" && <MouseTester />}
        {tab === "keyboard" && <KeyboardTester />}
        {tab === "gamepad" && <GamepadTester displayMode="inline" mode="customer" />}
        {tab === "audio" && <AudioTester displayMode="inline" mode="customer" model={isVi ? "Tai nghe" : "Headset"} />}
      </main>

      <footer className="border-t border-[#D3D7DF] bg-[#FAFBFD] py-5 text-xs text-[#525A66]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
          <span>
            {isVi
              ? "Chạy 100% cục bộ trên trình duyệt — không gửi dữ liệu thiết bị ra máy chủ."
              : "Runs 100% locally in your browser — no device telemetry is uploaded."}
          </span>
          <a
            href="https://fixorylab.vn"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-[#4338CA] hover:text-[#3730A3]"
          >
            <Globe className="size-3.5" />
            fixorylab.vn
          </a>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <Shell />
    </LanguageProvider>
  );
}
