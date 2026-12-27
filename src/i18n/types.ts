export type SupportedLanguage = "vi" | "en" | "ko" | "ja" | "zh";

export interface LanguageOption {
  code: SupportedLanguage;
  label: string;
  flag: string;
  shortLabel: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: "vi", label: "Tiếng Việt", flag: "🇻🇳", shortLabel: "VI" },
  { code: "en", label: "English", flag: "🇬🇧", shortLabel: "EN" },
  { code: "ko", label: "한국어", flag: "🇰🇷", shortLabel: "KO" },
  { code: "ja", label: "日本語", flag: "🇯🇵", shortLabel: "JA" },
  { code: "zh", label: "简体中文", flag: "🇨🇳", shortLabel: "ZH" },
];
