# FIXORY Gear Tester

Lightweight browser-based hardware tester for gaming mice, mechanical keyboards, gamepads, and headsets.

Live versions are available on [fixorylab.vn](https://fixorylab.vn): [Mouse](https://fixorylab.vn/test-chuot) · [Keyboard](https://fixorylab.vn/test-ban-phim) · [Gamepad](https://fixorylab.vn/test-tay-cam) · [Audio & Mic](https://fixorylab.vn/test-tai-nghe).

All diagnostics run locally in your browser. No device telemetry is sent to any server.

## Features

- **Mouse**: LMB/RMB/MMB/M4/M5 click counters, double-click bounce detection (`< 45ms` Down→Down, `< 18ms` Up→Down), hold/drag dropout detection (`hold ≥ 150ms` then `< 20ms` gap), scroll reverse-jump check (`< 85ms`), polling rate (`Hz`), interactive SVG, and optional WebHID USB info.
- **Keyboard**: Compact 6-row ANSI matrix, dead-key check, key chatter detection (`< 40ms` release-to-press), peak simultaneous rollover (NKRO), and optional WebHID USB info.
- **Gamepad**: Standard W3C Gamepad API mapping (`B0–B16`), analog stick drift tracking, 72-sector circularity error radar (requires `≥ 65/72` sectors for reading), LT/RT pressure bars, rumble test, and optional WebHID USB info.
- **Audio & Mic**: Left/right stereo check, 60Hz/1kHz/10kHz quick tones, 20Hz–20kHz sweep (6s), 3.5s mic record & playback with live meter, and 1Hz A/V sync pulse.

## Browser Support

- Standard mouse, keyboard, gamepad, and audio tests work in modern Chromium browsers and Firefox.
- **WebHID** (reading USB `VID:PID`, product name, and HID usage collections) requires **Google Chrome** or **Microsoft Edge** over HTTPS or `localhost`.
- Fields that cannot be reliably read from the browser (raw battery voltage in mV, locked firmware versions) remain `null` instead of estimated values.

## Run Locally

```bash
git clone https://github.com/gndme/fixory-gear-tester.git
cd fixory-gear-tester
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

## Project Structure

```text
src/
  testers/
    mouse/
      MouseTester.tsx
      MouseSVG.tsx
      mouseBounceDetector.ts
    keyboard/
      KeyboardTester.tsx
    gamepad/
      GamepadTester.tsx
      circularityAnalyzer.ts
    audio/
      AudioTester.tsx
  components/ui/
    button.tsx
    badge.tsx
  lib/webhid/
    hidManager.ts
    types.ts
  i18n/
    LanguageContext.tsx
    types.ts
```

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines on bug fixes, translations, and submitting new USB `VID:PID` mappings.

## Tiếng Việt (Tóm tắt)

Bộ công cụ kiểm tra chuột gaming, bàn phím cơ, tay cầm và tai nghe/micro chạy trực tiếp trên trình duyệt — không cần cài đặt, không gửi dữ liệu thiết bị lên máy chủ.

- Chạy local: `npm install && npm run dev` (mở bằng Chrome/Edge để dùng đầy đủ WebHID).
- Phát hiện và tách riêng từ bộ công cụ kiểm tra công khai của [FIXORY Lab](https://fixorylab.vn).
- Đóng góp thêm `VID:PID` chuột/phím mới: mở issue theo mẫu **New HID Device** trên GitHub.

## License

MIT — see [LICENSE](./LICENSE).

---

Built by [Lợi Mai Công Trung (gndme)](https://gndme.github.io/) · https://gndme.github.io/
