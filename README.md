# FIXORY Gear Tester

Standalone browser-based hardware tester for gaming mice, mechanical keyboards, gamepads, and headsets. Extracted from the public diagnostic tools at [fixorylab.vn](https://fixorylab.vn) and released under the MIT license.

Everything runs locally in your browser. No device data is uploaded to any server.

## Included Tools

- **Mouse Tester**: Click counter per button (LMB/RMB/MMB/M4/M5), double-click bounce detection (`< 45ms` Down→Down or `< 18ms` Up→Down), hold/drag dropout detection (`hold >= 150ms` then `< 20ms` gap), scroll reverse-jump detection (`< 85ms`), polling rate measurement (`Hz`), and optional WebHID USB descriptor lookup.
- **Keyboard Tester**: ANSI compact matrix visualizer, dead key check, key chatter detection (`< 40ms` release-to-press), peak simultaneous rollover (NKRO), and optional WebHID descriptor lookup.
- **Gamepad Tester**: Standard W3C Gamepad API mapping, 72-sector angular binning for analog stick circularity error, rest drift / recommended deadzone calculation, trigger pressure bars, and rumble test.
- **Audio & Mic Tester**: Left/right stereo balance check, 20Hz–20kHz frequency sweep, microphone level monitor with short record/playback, and latency beep check.

## Browser Notes

- Standard mouse, keyboard, gamepad, and audio tests work in modern desktop Chromium browsers and Firefox.
- **WebHID** (reading USB `VID:PID`, product name, and HID usage collections) requires **Google Chrome** or **Microsoft Edge** over HTTPS or `localhost`.
- Fields that cannot be read directly from the browser (such as raw battery voltage in mV or internal firmware versions for locked protocols) are reported as `null` rather than estimated.

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Project Structure

```text
src/
  components/
    tester/
      MouseTester.tsx
      MouseSVG.tsx
      mouseBounceDetector.ts
      KeyboardTester.tsx
      GamepadTester.tsx
      AudioTester.tsx
    ui/
      button.tsx
      badge.tsx
  lib/
    webhid/
      hidManager.ts
      types.ts
      protocols/
        circularityAnalyzer.ts
        logitech.ts
        razer.ts
  i18n/
    LanguageContext.tsx
    testerWidgetsTranslations.ts
    types.ts
```

## Contributing

Issues and pull requests are welcome. If you add protocol parsing for a new HID device, include the exact `VID:PID` and keep unreadable fields as `null`.

## License

MIT — see [LICENSE](./LICENSE).
