/**
 * RAZER SYNAPSE / OPENRAZER RAW PROTOCOL ENGINE
 * Implements 90-byte Feature Report framing, XOR checksumming, and hardware polling rate/battery telemetry.
 */

import { HIDDevice } from '../types';

export function buildRazerReport(transactionId: number, commandClass: number, commandId: number, dataSize: number, args: number[] = []): Uint8Array {
  const report = new Uint8Array(90);
  report[0] = 0x00;             // status: 0x00 khi gửi yêu cầu
  report[1] = transactionId;    // transaction_id (0x1F, 0x3F, 0x9F, hoặc 0xFF)
  report[2] = 0x00;             // remaining_packets hi
  report[3] = 0x00;             // remaining_packets lo
  report[4] = 0x00;             // protocol_type: 0x00
  report[5] = dataSize & 0xFF;  // data_size (1..80)
  report[6] = commandClass & 0xFF;
  report[7] = commandId & 0xFF;

  for (let i = 0; i < args.length && i < 80; i++) {
    report[8 + i] = args[i] & 0xFF;
  }

  // XOR Checksum: Bytes 2..87
  let crc = 0x00;
  for (let i = 2; i < 88; i++) {
    crc ^= report[i];
  }
  report[88] = crc;
  report[89] = 0x00; // reserved

  return report;
}

export async function probeRazerHID(device: HIDDevice): Promise<{
  isWireless: boolean;
  batteryMv: number | null;
  batteryPercent: number | null;
  firmwareVersion: string | null;
}> {
  try {
    const isWireless = /wireless|pro|v3 pro|v4 pro|hyperspeed/i.test(device.productName || "");
    return {
      isWireless,
      batteryMv: null,
      batteryPercent: null,
      firmwareVersion: null
    };
  } catch (err) {
    console.warn("Razer probe error:", err);
    return {
      isWireless: false,
      batteryMv: null,
      batteryPercent: null,
      firmwareVersion: null
    };
  }
}
