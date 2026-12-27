import { WebHIDDiagnosticResult, HardwareBrand, HIDDevice } from "./types";
import { probeLogitechHID } from "./protocols/logitech";
import { probeRazerHID } from "./protocols/razer";

export const KNOWN_GAMING_VIDS = {
  LOGITECH: 0x046d,
  RAZER: 0x1532,
  SONY: 0x054c,
  WOOTING: 0x31e3,
  ATK_VGN_1: 0x3554,
  ATK_VGN_2: 0x373b,
  VAXEE: 0x342d,
  GLORIOUS: 0x22d4,
  ENDGAME_GEAR: 0x3367,
  FINALMOUSE: 0x361d,
  KEYCHRON: 0x3434,
  AKKO_MONSGEEK: 0x04d9,
  AKKO_WIRELESS: 0x3151,
  CORSAIR: 0x1b1c,
  STEELSERIES: 0x1038,
  NUPHY: 0x19f5,
  DAREU: 0x1a2c,
  MICROSOFT: 0x045e,
  AULA_SINO: 0x258a,
  AULA_MICRO: 0x0c45,
  AULA_SPES: 0x320f,
};

export function isWebHIDSupported(): boolean {
  return typeof window !== "undefined" && "hid" in navigator;
}

export async function requestGamingGearDevice(): Promise<HIDDevice | null> {
  if (!isWebHIDSupported()) {
    throw new Error("WebHID API is not supported in this browser. Use Google Chrome or Microsoft Edge.");
  }

  try {
    const devices = await (navigator as unknown as {
      hid: { requestDevice: (opts: { filters: Array<{ usagePage?: number }> }) => Promise<HIDDevice[]> };
    }).hid.requestDevice({ filters: [] });
    return devices.length > 0 ? devices[0] : null;
  } catch (err: unknown) {
    const e = err as { name?: string; message?: string };
    if (e?.name === "NotFoundError") return null;
    if (e?.message?.toLowerCase().includes("filter")) {
      const devices = await (navigator as unknown as {
        hid: { requestDevice: (opts: { filters: Array<{ usagePage: number }> }) => Promise<HIDDevice[]> };
      }).hid.requestDevice({
        filters: [
          { usagePage: 0x01 },
          { usagePage: 0x0c },
          { usagePage: 0xff00 },
          { usagePage: 0xff60 },
        ],
      });
      return devices.length > 0 ? devices[0] : null;
    }
    throw err;
  }
}

export function resolveHardwareBrand(vid: number, productName?: string | null): HardwareBrand {
  const n = (productName || "").toLowerCase();

  if (vid === 0x046d || /\blogitech\b|\bg\s?pro\b|\bgpx\b|\bg304\b|\bg502\b/.test(n)) return "LOGITECH";
  if (vid === 0x1532 || /\brazer\b|\bviper\b|\bdeathadder\b/.test(n)) return "RAZER";
  if (vid === 0x054c || /\bdualsense\b|\bdualshock\b|\bsony\b/.test(n)) return "SONY";
  if (vid === 0x045e || /\bxbox\b/.test(n)) return "MICROSOFT";
  if (vid === 0x31e3 || /\bwooting\b/.test(n)) return "WOOTING";
  if (vid === 0x3434 || /\bkeychron\b/.test(n)) return "KEYCHRON";
  if (vid === 0x1b1c || /\bcorsair\b/.test(n)) return "CORSAIR";
  if (vid === 0x1038 || /\bsteelseries\b/.test(n)) return "STEELSERIES";
  if (vid === 0x19f5 || /\bnuphy\b/.test(n)) return "NUPHY";
  if (vid === 0x342d || /\bvaxee\b/.test(n)) return "VAXEE";
  if (vid === 0x3367 || /\bendgame\b/.test(n)) return "ENDGAME_GEAR";
  if (vid === 0x361d || /\bfinalmouse\b/.test(n)) return "FINALMOUSE";
  if (vid === 0x22d4 || /\bglorious\b/.test(n)) return "GLORIOUS";
  if (vid === 0x1a2c || /\bdareu\b/.test(n)) return "DAREU";
  if (vid === 0x3554 || vid === 0x373b || /\batk\b|\bvgn\b|\bvxe\b/.test(n)) return "ATK_VGN";
  if (/\bpulsar\b/.test(n)) return "PULSAR";
  if (/\blamzu\b/.test(n)) return "LAMZU";
  if (/\bninjutso\b|\bsora\b/.test(n)) return "NINJUTSO";
  if (/\bdarmoshark\b/.test(n)) return "DARMOSHARK";
  if (/\bscyrox\b/.test(n)) return "SCYROX";
  if (/\bakk[o]\b|\bmonsgeek\b/.test(n)) return "AKKO";
  if (/\baula\b/.test(n)) return "AULA";
  if (/\broyal\s?kludge\b|\brk\d{2}\b/.test(n)) return "ROYAL_KLUDGE";
  if (/\bajazz\b/.test(n)) return "AJAZZ";

  return "GENERIC";
}

function inferDeviceType(device: HIDDevice, preferred?: "mouse" | "keyboard" | "gamepad"): WebHIDDiagnosticResult["deviceType"] {
  if (preferred) return preferred;
  const n = (device.productName || "").toLowerCase();
  if (/gamepad|controller|dualsense|dualshock|xbox|joystick/.test(n)) return "gamepad";
  if (/keyboard|keychron|wooting|aula|akko|rk\d{2}/.test(n)) return "keyboard";
  if (/mouse|viper|superlight|deathadder|pulsar|lamzu|sora|vxe/.test(n)) return "mouse";

  const hasMouse = device.collections.some((c) => c.usagePage === 0x01 && c.usage === 0x02);
  const hasKb = device.collections.some((c) => c.usagePage === 0x01 && c.usage === 0x06);
  const hasPad = device.collections.some((c) => c.usagePage === 0x01 && (c.usage === 0x04 || c.usage === 0x05));
  if (hasPad) return "gamepad";
  if (hasMouse && !hasKb) return "mouse";
  if (hasKb) return "keyboard";
  return "other";
}

export async function runWebHIDDiagnostics(
  device: HIDDevice,
  preferredType?: "mouse" | "keyboard" | "gamepad"
): Promise<WebHIDDiagnosticResult> {
  const brand = resolveHardwareBrand(device.vendorId, device.productName);
  const deviceType = inferDeviceType(device, preferredType);

  let isWireless = /wireless|lightspeed|hyperspeed|2\.4g|receiver|dongle|bt/i.test(device.productName || "");
  let batteryMv: number | null = null;
  let batteryPercent: number | null = null;
  let isCharging: boolean | null = null;
  let firmwareVersion: string | null = null;

  if (brand === "LOGITECH") {
    const info = await probeLogitechHID(device);
    isWireless = info.isWireless || isWireless;
    batteryMv = info.batteryMv;
    batteryPercent = info.batteryPercent;
    isCharging = info.isCharging;
    firmwareVersion = info.firmwareVersion;
  } else if (brand === "RAZER") {
    const info = await probeRazerHID(device);
    isWireless = info.isWireless || isWireless;
    batteryMv = info.batteryMv;
    batteryPercent = info.batteryPercent;
    firmwareVersion = info.firmwareVersion;
  }

  const hidUsages = device.collections.map((c) => ({
    usagePage: c.usagePage,
    usage: c.usage,
    usagePageHex: `0x${c.usagePage.toString(16).toUpperCase().padStart(2, "0")}`,
    usageHex: `0x${c.usage.toString(16).toUpperCase().padStart(2, "0")}`,
  }));

  return {
    vendorId: device.vendorId,
    productId: device.productId,
    brand,
    productName: device.productName || "Unknown HID Device",
    deviceType,
    isWireless,
    batteryMv,
    batteryPercent,
    isCharging,
    firmwareVersion,
    serialNumber: null,
    capturedVia: "WEBHID",
    hidUsages,
    pollingRateHz: null,
    jitterUs: null,
    switchBounceMs: null,
    hasDoubleClickError: false,
    reverseScrollCount: 0,
    hallEffect: null,
    keyboard: null,
    testedAt: new Date().toISOString(),
  };
}
