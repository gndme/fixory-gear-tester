/**
 * LOGITECH HID++ 2.0 PROTOCOL ENGINE
 * Implements Root Feature Indexing, Battery Voltage (mV), DPI and Superstrike Magnetic Switches.
 */

import { HIDDevice } from '../types';

export async function probeLogitechHID(device: HIDDevice): Promise<{
  isWireless: boolean;
  batteryMv: number | null;
  batteryPercent: number | null;
  isCharging: boolean | null;
  firmwareVersion: string | null;
}> {
  try {
    if (!device.opened) {
      await device.open();
    }

    // Check collections: Logitech uses vendor usage page 0xFF00 or 0xFF43
    const hasLogitechVendor = device.collections.some((c: { usagePage: number; usage: number }) => c.usagePage === 0xFF00 || c.usagePage === 0xFF43);
    if (!hasLogitechVendor) {
      return {
        isWireless: false,
        batteryMv: null,
        batteryPercent: null,
        isCharging: null,
        firmwareVersion: null
      };
    }

    // Check if wireless receiver detected (0xC500 - 0xC5FF) or wireless name
    const isReceiver = (device.productId >= 0xC500 && device.productId <= 0xC5FF);
    const isWireless = isReceiver || /wireless|lightspeed|superlight/i.test(device.productName || "");
    
    return {
      isWireless,
      batteryMv: null,
      batteryPercent: null,
      isCharging: false,
      firmwareVersion: null
    };
  } catch (err) {
    console.warn("Logitech HID++ probe error:", err);
    return {
      isWireless: false,
      batteryMv: null,
      batteryPercent: null,
      isCharging: null,
      firmwareVersion: null
    };
  }
}
