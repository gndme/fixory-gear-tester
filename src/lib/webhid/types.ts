export interface HIDDevice {
  vendorId: number;
  productId: number;
  productName?: string;
  opened: boolean;
  collections: Array<{
    usagePage: number;
    usage: number;
  }>;
  open(): Promise<void>;
  close(): Promise<void>;
  sendReport(reportId: number, data: BufferSource): Promise<void>;
  sendFeatureReport(reportId: number, data: BufferSource): Promise<void>;
  receiveFeatureReport(reportId: number): Promise<DataView>;
  addEventListener(type: string, listener: (ev: Event) => void): void;
  removeEventListener(type: string, listener: (ev: Event) => void): void;
}

export type HardwareBrand =
  | "LOGITECH"
  | "RAZER"
  | "APPLE"
  | "ATK_VGN"
  | "SONY"
  | "WOOTING"
  | "AULA"
  | "KEYCHRON"
  | "AKKO"
  | "CORSAIR"
  | "STEELSERIES"
  | "MICROSOFT"
  | "DELL"
  | "LENOVO"
  | "HP"
  | "PULSAR"
  | "LAMZU"
  | "NINJUTSO"
  | "DARMOSHARK"
  | "FANTECH"
  | "ZOWIE"
  | "VAXEE"
  | "GLORIOUS"
  | "ENDGAME_GEAR"
  | "FINALMOUSE"
  | "DAREU"
  | "NUPHY"
  | "FL_ESPORTS"
  | "ROYAL_KLUDGE"
  | "AJAZZ"
  | "MACHENIKE"
  | "SCYROX"
  | "GENERIC";

export interface WebHIDDiagnosticResult {
  vendorId: number;
  productId: number;
  brand: HardwareBrand;
  productName: string;
  deviceType: "mouse" | "keyboard" | "gamepad" | "other";
  isWireless: boolean;
  connectionBus?: string;
  chipset?: string | null;

  batteryMv: number | null;
  batteryPercent: number | null;
  isCharging: boolean | null;
  chargingStatus?: string | null;

  firmwareVersion: string | null;
  serialNumber: string | null;
  unitId?: string | null;
  protocolVersion?: string | null;
  capturedVia?: "WEBHID" | "BROWSER_STANDARD";
  hidUsages?: Array<{
    usagePage: number;
    usage: number;
    usagePageHex: string;
    usageHex: string;
    inputReportIds?: number[];
    outputReportIds?: number[];
    featureReportIds?: number[];
  }>;

  pollingRateHz: number | null;
  jitterUs: number | null;
  switchBounceMs: number | null;
  hasDoubleClickError: boolean;
  reverseScrollCount: number;

  hallEffect: {
    circularityErrorPercent: number | null;
    restDriftPercent: number | null;
    recommendedDeadzonePercent: number | null;
    grade: "A" | "B" | "C" | "F" | null;
    sectorPoints: number[];
    sampledBins?: number;
  } | null;

  keyboard: {
    totalTestedKeys: number;
    totalExpectedKeys: number;
    deadKeys: string[];
    actuationPointMm: number | null;
    rapidTriggerResetMm: number | null;
  } | null;

  testedAt: string;
}
