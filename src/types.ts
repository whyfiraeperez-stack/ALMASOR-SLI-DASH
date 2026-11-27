export type Province = 'ALBAY' | 'MASBATE' | 'SORSOGON';
export type VendorType = 'INHOUSE' | 'MSA';
export type PackageType = 'FIBERX' | 'SME' | 'BIDA' | 'S2S';

export interface JORecord {
  id: string;
  joNumber: string;        // Col A: JO NUMBER
  province: Province;      // Col G: STATEORPROVINCE
  sli: string;             // Col Q: SLI
  sliType: VendorType;     // Col S: SLI TYPE
  vendor: string;          // Col T: VENDOR
  vendorType: VendorType;  // Col U: VENDOR TYPE (INHOUSE or MSA)
  sla: string;             // Col Y: SLA
  monthActivated: string;  // Col AA: MONTH ACTIVATED (e.g., "November")
  packageType: PackageType;// Col AC: PACKAGE (FIBERX, SME, BIDA, S2S)
  rawPackage: string;      // Raw Col AC string
  mrc: number;             // Col AE: MRC (VAT Inclusive)
  closingDate: string;     // Col AF: CLOSING DATE (YYYY-MM-DD)
  closingDateRaw: string;  // Raw formatted closing date (e.g. "02-Nov-2026")
  vatExMrc: number;        // Col AU: VAT EX MRC
}

export interface PackageTargets {
  fiberX: number; // Col F (F11 Albay, F15 Masbate, F19 Sorsogon, F23 Overall)
  sme: number;    // Col G (G11 Albay, G15 Masbate, G19 Sorsogon, G23 Overall)
  bida: number;   // Col H (H11 Albay, H15 Masbate, H19 Sorsogon, H23 Overall)
  s2s: number;    // Col I (I11 Albay, I15 Masbate, I19 Sorsogon, I23 Overall)
}

export interface DailyReportTargetsMap {
  ALBAY: PackageTargets;    // DAILY REPORT ALMASOR Row 11 (F11:I11)
  MASBATE: PackageTargets;  // DAILY REPORT ALMASOR Row 15 (F15:I15)
  SORSOGON: PackageTargets; // DAILY REPORT ALMASOR Row 19 (F19:I19)
  OVERALL: PackageTargets;  // DAILY REPORT ALMASOR Row 23 (F23:I23)
}

export interface SummaryRunRateMetrics {
  // SUMMARY Row 32 (Overall Runrate Count)
  fiberXRunrateCount: number; // SUMMARY!D32
  smeRunrateCount: number;    // SUMMARY!E32 (VAT Inc)
  smeVatExRunrateCount: number; // SUMMARY!D55 (VAT Ex Runrate)
  bidaRunrateCount: number;   // SUMMARY!F32
  s2sRunrateCount: number;    // SUMMARY!G32

  // SUMMARY Row 33 & D56 (Overall Runrate Percentage)
  fiberXRunratePct: number;   // SUMMARY!D33 (e.g. 69.6)
  smeRunratePct: number;      // SUMMARY!D56 (VAT Ex %Share, e.g. 89.35)
  smeVatIncRunratePct: number;// SUMMARY!E33 (VAT Inc %Share, e.g. 101.5)
  bidaRunratePct: number;     // SUMMARY!F33 (e.g. 3.2)
  s2sRunratePct: number;      // SUMMARY!G33 (e.g. 0.0)

  // Provincial Runrates from SUMMARY Rows 34-39 & 48-60
  byProvince: Record<Province, {
    fiberXCount: number;
    fiberXPct: number;
    smeCount: number;
    smePct: number;
    smeVatExCount: number;
    smeVatExPct: number;
    bidaCount: number;
    bidaPct: number;
    s2sCount: number;
    s2sPct: number;
  }>;
}

export interface DailySliBulletin {
  reportLabel: string;
  reportingMonth: string;
  asOfDate: string;
  yesterdayDate: string;
  fiberYesterday: number;
  fiberToday: number;
  fsoi: number;
  forCloseout: number;
  forActivation: number;
  fiberMTDText: string;
  smeVatIncMTDText: string;
  smeVatExMTDText: string;
  bidaMTDText: string;
  s2sMTDText: string;
  fiberRunrateText: string;
  smeVatIncRunrateText: string;
  smeVatExRunrateText: string;
  bidaRunrateText: string;
  s2sRunrateText: string;
}

export interface SliTrackerRow {
  sliName: string;
  sliType: VendorType;
  fiberX: number;
  sme: number;
  bida: number;
  s2s: number;
  total: number;
}

export interface LiveSheetPayload {
  success: boolean;
  sheetId: string;
  sourceName: string;
  lastSynced: string;
  reportingMonth: string;
  asOfDateLabel: string;
  joRecords: JORecord[];
  targets: DailyReportTargetsMap;
  runRates: SummaryRunRateMetrics;
  dailyBulletin: DailySliBulletin;
  sliTrackerRows: SliTrackerRow[];
  sliDailyPivot?: {
    title: string;
    dates: string[];
    rows: Array<{
      sliType: VendorType;
      sli: string;
      dailyCounts: Record<string, number>;
      total: number;
    }>;
  };
}
