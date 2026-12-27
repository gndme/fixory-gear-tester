# Contributing

Thanks for helping improve FIXORY Gear Tester.

## Local Setup

```bash
npm install
npm run dev
```

Before opening a pull request, run:

```bash
npm run typecheck
npm run build
```

## Reporting a New HID Device (`VID:PID`)

If your mouse, keyboard, or controller shows up as `GENERIC`, open an issue using the **New HID Device** template with:

- Brand and exact model name
- USB `VID:PID` (shown in the tester after clicking WebHID)
- Connection mode (wired USB, 2.4GHz receiver, or Bluetooth)

## Coding Guidelines

- Keep all tests client-side with zero external telemetry or backend dependencies.
- Never fabricate hardware values: leave unreadable battery, voltage, or firmware fields as `null`.
- Follow the existing folder layout under `src/testers/<device>/`.
- Keep changes small and focused. Use conventional commit messages (e.g., `fix(mouse): ...`, `feat(webhid): ...`).
