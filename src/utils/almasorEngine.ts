import {
  DailyReportTargetsMap,
  DailySliBulletin,
  JORecord,
  PackageTargets,
  PackageType,
  Province,
  SliTrackerRow,
  SummaryRunRateMetrics,
  VendorType,
} from '../types';

export const PROVINCES: Province[] = ['ALBAY', 'MASBATE', 'SORSOGON'];
export const PACKAGES: PackageType[] = ['FIBERX', 'SME', 'BIDA', 'S2S'];
export const MONTHS_ORDER = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * Requirements 4 & 5:
 * Targets from DAILY REPORT ALMASOR tab:
 * - ALBAY:    F11 (FIBERX), G11 (SME), H11 (BIDA), I11 (S2S)
 * - MASBATE:  F15 (FIBERX), G15 (SME), H15 (BIDA), I15 (S2S)
 * - SORSOGON: F19 (FIBERX), G19 (SME), H19 (BIDA), I19 (S2S)
 * - OVERALL:  F23 (FIBERX), G23 (SME), H23 (BIDA), I23 (S2S)
 */
export const DEFAULT_DAILY_REPORT_TARGETS: DailyReportTargetsMap = {
  ALBAY: { fiberX: 456, sme: 62982, bida: 78, s2s: 572 },
  MASBATE: { fiberX: 214, sme: 7742, bida: 10, s2s: 41 },
  SORSOGON: { fiberX: 446, sme: 46451, bida: 17, s2s: 169 },
  OVERALL: { fiberX: 1116, sme: 117175, bida: 105, s2s: 782 },
};

export const TARGET_CELL_REFS: Record<Province | 'OVERALL', Record<PackageType, string>> = {
  ALBAY: {
    FIBERX: 'DAILY REPORT ALMASOR!F11',
    SME: 'DAILY REPORT ALMASOR!G11',
    BIDA: 'DAILY REPORT ALMASOR!H11',
    S2S: 'DAILY REPORT ALMASOR!I11',
  },
  MASBATE: {
    FIBERX: 'DAILY REPORT ALMASOR!F15',
    SME: 'DAILY REPORT ALMASOR!G15',
    BIDA: 'DAILY REPORT ALMASOR!H15',
    S2S: 'DAILY REPORT ALMASOR!I15',
  },
  SORSOGON: {
    FIBERX: 'DAILY REPORT ALMASOR!F19',
    SME: 'DAILY REPORT ALMASOR!G19',
    BIDA: 'DAILY REPORT ALMASOR!H19',
    S2S: 'DAILY REPORT ALMASOR!I19',
  },
  OVERALL: {
    FIBERX: 'DAILY REPORT ALMASOR!F23',
    SME: 'DAILY REPORT ALMASOR!G23',
    BIDA: 'DAILY REPORT ALMASOR!H23',
    S2S: 'DAILY REPORT ALMASOR!I23',
  },
};

/**
 * Requirement 8:
 * Run Rate Count & Percentage from SUMMARY tab:
 * - Run Rate Count: FIBERX col D32, SME col E32, BIDA col F32, S2S col G32
 * - Run Rate %:     FIBERX col D33, SME col D56 (VAT Ex) / E33 (VAT Inc), BIDA col F33, S2S col G33
 */
export const DEFAULT_SUMMARY_RUNRATES: SummaryRunRateMetrics = {
  fiberXRunrateCount: 777,
  smeRunrateCount: 118970,
  smeVatExRunrateCount: 104693.6,
  bidaRunrateCount: 3,
  s2sRunrateCount: 0,
  fiberXRunratePct: 69.6,
  smeRunratePct: 89.35,
  smeVatIncRunratePct: 101.5,
  bidaRunratePct: 3.2,
  s2sRunratePct: 0.0,
  byProvince: {
    ALBAY: {
      fiberXCount: 402,
      fiberXPct: 88.2,
      smeCount: 73755.56,
      smePct: 117.11,
      smeVatExCount: 64904.89,
      smeVatExPct: 103.05,
      bidaCount: 0,
      bidaPct: 0.0,
      s2sCount: 0,
      s2sPct: 0.0,
    },
    SORSOGON: {
      fiberXCount: 149,
      fiberXPct: 33.38,
      smeCount: 40994.44,
      smePct: 88.25,
      smeVatExCount: 36075.11,
      smeVatExPct: 77.66,
      bidaCount: 3,
      bidaPct: 17.6,
      s2sCount: 0,
      s2sPct: 0.0,
    },
    MASBATE: {
      fiberXCount: 203,
      fiberXPct: 94.86,
      smeCount: 4220.0,
      smePct: 54.5,
      smeVatExCount: 3713.6,
      smeVatExPct: 47.97,
      bidaCount: 0,
      bidaPct: 0.0,
      s2sCount: 0,
      s2sPct: 0.0,
    },
  },
};

export const DEFAULT_DAILY_BULLETIN: DailySliBulletin = {
  reportLabel: 'Daily SLI Report as of: 27 Nov 2026 1:49 pm',
  reportingMonth: 'November',
  asOfDate: '2026-11-27',
  yesterdayDate: '2026-11-26',
  fiberYesterday: 32,
  fiberToday: 0,
  fsoi: 17,
  forCloseout: 0,
  forActivation: 0,
  fiberMTDText: '699 (63%)',
  smeVatIncMTDText: '107,073 (91%)',
  smeVatExMTDText: '94,224 (80%)',
  bidaMTDText: '3 (3%)',
  s2sMTDText: '0 (0%)',
  fiberRunrateText: '777 / 1,116 (70%)',
  smeVatIncRunrateText: '118,970 / 117,175 (102%)',
  smeVatExRunrateText: '94,224 / 117,175 (89%)',
  bidaRunrateText: '3 / 105 (3%)',
  s2sRunrateText: '0 / 782 (0%)',
};

export function normalizeProvince(val: any): Province | null {
  const s = String(val ?? '').trim().toUpperCase();
  if (s.includes('ALBAY')) return 'ALBAY';
  if (s.includes('MASBATE')) return 'MASBATE';
  if (s.includes('SORSOGON')) return 'SORSOGON';
  return null;
}

export function normalizePackage(val: any): PackageType | null {
  const s = String(val ?? '').trim().toUpperCase().replace(/\s+/g, '');
  if (s.includes('FIBERX')) return 'FIBERX';
  if (s.includes('SME')) return 'SME';
  if (s.includes('BIDA')) return 'BIDA';
  if (s.includes('S2S') || s.includes('SURF2SAWA')) return 'S2S';
  return null;
}

export function normalizeVendorType(val: any, fallbackSliType?: any, fallbackVendor?: any): VendorType {
  const u = String(val ?? '').trim().toUpperCase();
  if (u === 'INHOUSE' || u.includes('INHOUSE') || u.includes('IN-HOUSE') || u.includes('INTERNAL')) {
    return 'INHOUSE';
  }
  if (u === 'MSA' || u.includes('MSA') || u.includes('OUTSOURCE')) {
    return 'MSA';
  }
  const s = String(fallbackSliType ?? '').trim().toUpperCase();
  if (s.includes('INHOUSE') || s.includes('IN-HOUSE')) return 'INHOUSE';
  if (s.includes('MSA')) return 'MSA';
  const v = String(fallbackVendor ?? '').trim().toUpperCase();
  if (v.includes('SLR') || v.includes('RAVENOUS') || v.includes('ONEMSA') || v.includes('INHOUSE')) {
    return 'INHOUSE';
  }
  return 'MSA';
}

export function normalizeMonthName(val: any, closingDateIso?: string): string {
  const raw = String(val ?? '').trim();
  if (raw) {
    const lower = raw.toLowerCase();
    for (const m of MONTHS_ORDER) {
      if (lower === m.toLowerCase() || lower.startsWith(m.slice(0, 3).toLowerCase())) {
        return m;
      }
    }
  }
  if (closingDateIso && /^\d{4}-\d{2}-\d{2}$/.test(closingDateIso)) {
    const monthIdx = parseInt(closingDateIso.slice(5, 7), 10) - 1;
    if (monthIdx >= 0 && monthIdx < 12) return MONTHS_ORDER[monthIdx];
  }
  return raw || 'November';
}

export function parseNumber(val: any): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val === null || val === undefined || val === '') return 0;
  const cleaned = String(val).replace(/[₱,%$,\s]/g, '').trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

export function parseDateToIso(val: any): { iso: string; rawFormatted: string } {
  if (!val) return { iso: '', rawFormatted: '' };
  const raw = String(val).trim();

  // GViz Date(YYYY, M, D) where M is 0-indexed
  const gvizMatch = raw.match(/^Date\((\d{4}),\s*(\d{1,2}),\s*(\d{1,2})\)$/);
  if (gvizMatch) {
    const y = Number(gvizMatch[1]);
    const m = Number(gvizMatch[2]) + 1;
    const d = Number(gvizMatch[3]);
    const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dt = new Date(y, m - 1, d);
    const monShort = dt.toLocaleDateString('en-US', { month: 'short' });
    return { iso, rawFormatted: `${String(d).padStart(2, '0')}-${monShort}-${y}` };
  }

  // DD-MMM-YYYY (e.g. 02-Nov-2026)
  const dmyMatch = raw.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
  if (dmyMatch) {
    const d = Number(dmyMatch[1]);
    const monStr = dmyMatch[2].toLowerCase();
    const y = Number(dmyMatch[3]);
    const mIdx = MONTHS_ORDER.findIndex((m) => m.slice(0, 3).toLowerCase() === monStr);
    if (mIdx >= 0) {
      const iso = `${y}-${String(mIdx + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      return { iso, rawFormatted: raw };
    }
  }

  // YYYY-MM-DD
  const isoMatch = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return { iso, rawFormatted: raw };
  }

  // MM/DD/YYYY
  const slashMatch = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashMatch) {
    const m = Number(slashMatch[1]);
    const d = Number(slashMatch[2]);
    const y = Number(slashMatch[3]);
    const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return { iso, rawFormatted: raw };
  }

  return { iso: '', rawFormatted: raw };
}

export function normalizeSlaBucket(val: any): string {
  const raw = String(val ?? '').trim().toLowerCase();
  if (!raw) return 'within 24 hrs';
  if (raw.includes('beyond') || raw.includes('> 5') || raw.includes('>5')) return 'beyond 5 days';
  if (raw.includes('within 24') || raw.includes('24 hr') || raw === '24') return 'within 24 hrs';
  if (raw.includes('within 48') || raw.includes('48 hr') || raw === '48') return 'within 48 hrs';
  if (raw.includes('within 3') || raw.includes('3 day') || raw.includes('72')) return 'within 3 days';
  if (raw.includes('within 5') || raw.includes('5 day') || raw.includes('120')) return 'within 5 days';
  return 'within 24 hrs';
}

/**
 * Formatters
 */
export function formatCount(n: number): string {
  if (!Number.isFinite(n)) return '0';
  return Math.round(n).toLocaleString('en-PH');
}

export function formatPeso(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return '₱0.00';
  return `₱${n.toLocaleString('en-PH', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatPct(n: number, decimals = 2): string {
  if (!Number.isFinite(n) || n < 0) return '0.00%';
  return `${n.toFixed(decimals)}%`;
}

export function calcPct(actual: number, target: number): number {
  if (!Number.isFinite(target) || target <= 0) return 0;
  if (!Number.isFinite(actual) || actual <= 0) return 0;
  return (actual / target) * 100;
}

/**
 * Requirements 1, 2, 3:
 * Count FIBERX (Req 1), SME (Req 2), and BIDA (Req 3) of all 3 provinces by month
 * from JO ACTIVATED tab:
 * - col G  = PROVINCE (ALBAY, MASBATE, SORSOGON)
 * - col AA = MONTH ACTIVATED
 * - col AC = PACKAGE (FIBERX, SME, BIDA, S2S)
 */
export interface ProvincePackageMonthMatrix {
  monthsPresent: string[];
  byMonthAndProvince: Record<
    string,
    Record<
      Province | 'TOTAL',
      {
        FIBERX: number;
        SME: number;
        SME_MRC: number;
        SME_VAT_EX: number;
        BIDA: number;
        S2S: number;
        TOTAL_JOS: number;
        TOTAL_MRC: number;
      }
    >
  >;
}

export function computeMonthlyPackageMatrix(records: JORecord[]): ProvincePackageMonthMatrix {
  const monthSet = new Set<string>();
  records.forEach((r) => {
    if (r.monthActivated) monthSet.add(r.monthActivated);
  });

  const monthsPresent = MONTHS_ORDER.filter((m) => monthSet.has(m));
  monthSet.forEach((m) => {
    if (!monthsPresent.includes(m)) monthsPresent.push(m);
  });
  if (monthsPresent.length === 0) monthsPresent.push('November');

  const createEmptyCell = () => ({
    FIBERX: 0,
    SME: 0,
    SME_MRC: 0,
    SME_VAT_EX: 0,
    BIDA: 0,
    S2S: 0,
    TOTAL_JOS: 0,
    TOTAL_MRC: 0,
  });

  const byMonthAndProvince: ProvincePackageMonthMatrix['byMonthAndProvince'] = {};

  for (const m of [...monthsPresent, 'ALL_MONTHS']) {
    byMonthAndProvince[m] = {
      ALBAY: createEmptyCell(),
      MASBATE: createEmptyCell(),
      SORSOGON: createEmptyCell(),
      TOTAL: createEmptyCell(),
    };
  }

  for (const r of records) {
    const m = r.monthActivated || 'November';
    const p = r.province;
    if (!PROVINCES.includes(p)) continue;

    for (const bucketKey of [m, 'ALL_MONTHS']) {
      const bucket = byMonthAndProvince[bucketKey];
      if (!bucket) continue;

      const provCell = bucket[p];
      const totCell = bucket.TOTAL;

      if (r.packageType === 'FIBERX') {
        provCell.FIBERX += 1;
        totCell.FIBERX += 1;
      } else if (r.packageType === 'SME') {
        provCell.SME += 1;
        totCell.SME += 1;
        provCell.SME_MRC += r.mrc || 0;
        totCell.SME_MRC += r.mrc || 0;
        provCell.SME_VAT_EX += r.vatExMrc || (r.mrc ? r.mrc * 0.88 : 0);
        totCell.SME_VAT_EX += r.vatExMrc || (r.mrc ? r.mrc * 0.88 : 0);
      } else if (r.packageType === 'BIDA') {
        provCell.BIDA += 1;
        totCell.BIDA += 1;
      } else if (r.packageType === 'S2S') {
        provCell.S2S += 1;
        totCell.S2S += 1;
      }

      provCell.TOTAL_JOS += 1;
      totCell.TOTAL_JOS += 1;
      provCell.TOTAL_MRC += r.mrc || 0;
      totCell.TOTAL_MRC += r.mrc || 0;
    }
  }

  return { monthsPresent, byMonthAndProvince };
}

/**
 * Requirements 4, 5, 6:
 * Compute Running Installed vs Target & Running Percentage by Province (ALBAY, MASBATE, SORSOGON)
 * and Overall ALMASOR for FIBERX, SME, BIDA, S2S.
 */
export interface ProvincePackagePerformance {
  province: Province | 'OVERALL';
  fiberXRunning: number;
  fiberXTarget: number;
  fiberXPct: number;
  fiberXCellRef: string;

  smeRunningJOs: number;
  smeRunningMrc: number;
  smeRunningVatEx: number;
  smeTarget: number;
  smePct: number;
  smeVatExPct: number;
  smeCellRef: string;

  bidaRunning: number;
  bidaTarget: number;
  bidaPct: number;
  bidaCellRef: string;

  s2sRunning: number;
  s2sTarget: number;
  s2sPct: number;
  s2sCellRef: string;

  totalJOs: number;
  totalMrc: number;
}

export function computeProvinceMtdVsTarget(
  records: JORecord[],
  targetsMap: DailyReportTargetsMap
): Record<Province | 'OVERALL', ProvincePackagePerformance> {
  const counts: Record<
    Province | 'OVERALL',
    {
      fiberX: number;
      smeJOs: number;
      smeMrc: number;
      smeVatEx: number;
      bida: number;
      s2s: number;
      totalJOs: number;
      totalMrc: number;
    }
  > = {
    ALBAY: { fiberX: 0, smeJOs: 0, smeMrc: 0, smeVatEx: 0, bida: 0, s2s: 0, totalJOs: 0, totalMrc: 0 },
    MASBATE: { fiberX: 0, smeJOs: 0, smeMrc: 0, smeVatEx: 0, bida: 0, s2s: 0, totalJOs: 0, totalMrc: 0 },
    SORSOGON: { fiberX: 0, smeJOs: 0, smeMrc: 0, smeVatEx: 0, bida: 0, s2s: 0, totalJOs: 0, totalMrc: 0 },
    OVERALL: { fiberX: 0, smeJOs: 0, smeMrc: 0, smeVatEx: 0, bida: 0, s2s: 0, totalJOs: 0, totalMrc: 0 },
  };

  for (const r of records) {
    const p = r.province;
    if (!PROVINCES.includes(p)) continue;

    for (const key of [p, 'OVERALL'] as const) {
      const c = counts[key];
      if (r.packageType === 'FIBERX') c.fiberX += 1;
      else if (r.packageType === 'SME') {
        c.smeJOs += 1;
        c.smeMrc += r.mrc || 0;
        c.smeVatEx += r.vatExMrc || (r.mrc ? r.mrc * 0.88 : 0);
      } else if (r.packageType === 'BIDA') c.bida += 1;
      else if (r.packageType === 'S2S') c.s2s += 1;

      c.totalJOs += 1;
      c.totalMrc += r.mrc || 0;
    }
  }

  const buildPerf = (key: Province | 'OVERALL'): ProvincePackagePerformance => {
    const c = counts[key];
    const t: PackageTargets = targetsMap[key] || DEFAULT_DAILY_REPORT_TARGETS[key];
    const refs = TARGET_CELL_REFS[key];

    return {
      province: key,
      fiberXRunning: c.fiberX,
      fiberXTarget: t.fiberX,
      fiberXPct: calcPct(c.fiberX, t.fiberX),
      fiberXCellRef: refs.FIBERX,

      smeRunningJOs: c.smeJOs,
      smeRunningMrc: c.smeMrc,
      smeRunningVatEx: c.smeVatEx,
      smeTarget: t.sme,
      smePct: calcPct(c.smeMrc, t.sme),
      smeVatExPct: calcPct(c.smeVatEx, t.sme),
      smeCellRef: refs.SME,

      bidaRunning: c.bida,
      bidaTarget: t.bida,
      bidaPct: calcPct(c.bida, t.bida),
      bidaCellRef: refs.BIDA,

      s2sRunning: c.s2s,
      s2sTarget: t.s2s,
      s2sPct: calcPct(c.s2s, t.s2s),
      s2sCellRef: refs.S2S,

      totalJOs: c.totalJOs,
      totalMrc: c.totalMrc,
    };
  };

  return {
    ALBAY: buildPerf('ALBAY'),
    MASBATE: buildPerf('MASBATE'),
    SORSOGON: buildPerf('SORSOGON'),
    OVERALL: buildPerf('OVERALL'),
  };
}

/**
 * Requirement 7:
 * Count the running installed package of INHOUSE and MSA FIBERX in JO ACTIVATED tab
 * of current month (col AA = MONTH ACTIVATED, col AC = PACKAGE, col U = VENDOR TYPE).
 */
export interface VendorChannelBreakdown {
  inhouseFiberX: number;
  msaFiberX: number;
  totalFiberX: number;
  inhouseFiberXPct: number;
  msaFiberXPct: number;

  inhouseSmeJOs: number;
  inhouseSmeMrc: number;
  msaSmeJOs: number;
  msaSmeMrc: number;

  inhouseBida: number;
  msaBida: number;

  inhouseS2S: number;
  msaS2S: number;

  inhouseTotalJOs: number;
  inhouseTotalMrc: number;
  msaTotalJOs: number;
  msaTotalMrc: number;

  byProvince: Record<
    Province,
    {
      inhouseFiberX: number;
      msaFiberX: number;
      totalFiberX: number;
      inhouseSmeJOs: number;
      inhouseSmeMrc: number;
      msaSmeJOs: number;
      msaSmeMrc: number;
      inhouseBida: number;
      msaBida: number;
      inhouseS2S: number;
      msaS2S: number;
    }
  >;
}

export function computeVendorChannelBreakdown(records: JORecord[]): VendorChannelBreakdown {
  const byProvince: VendorChannelBreakdown['byProvince'] = {
    ALBAY: {
      inhouseFiberX: 0,
      msaFiberX: 0,
      totalFiberX: 0,
      inhouseSmeJOs: 0,
      inhouseSmeMrc: 0,
      msaSmeJOs: 0,
      msaSmeMrc: 0,
      inhouseBida: 0,
      msaBida: 0,
      inhouseS2S: 0,
      msaS2S: 0,
    },
    MASBATE: {
      inhouseFiberX: 0,
      msaFiberX: 0,
      totalFiberX: 0,
      inhouseSmeJOs: 0,
      inhouseSmeMrc: 0,
      msaSmeJOs: 0,
      msaSmeMrc: 0,
      inhouseBida: 0,
      msaBida: 0,
      inhouseS2S: 0,
      msaS2S: 0,
    },
    SORSOGON: {
      inhouseFiberX: 0,
      msaFiberX: 0,
      totalFiberX: 0,
      inhouseSmeJOs: 0,
      inhouseSmeMrc: 0,
      msaSmeJOs: 0,
      msaSmeMrc: 0,
      inhouseBida: 0,
      msaBida: 0,
      inhouseS2S: 0,
      msaS2S: 0,
    },
  };

  let inhouseFiberX = 0;
  let msaFiberX = 0;
  let inhouseSmeJOs = 0;
  let inhouseSmeMrc = 0;
  let msaSmeJOs = 0;
  let msaSmeMrc = 0;
  let inhouseBida = 0;
  let msaBida = 0;
  let inhouseS2S = 0;
  let msaS2S = 0;
  let inhouseTotalJOs = 0;
  let inhouseTotalMrc = 0;
  let msaTotalJOs = 0;
  let msaTotalMrc = 0;

  for (const r of records) {
    const isInhouse = r.vendorType === 'INHOUSE';
    const p = r.province;
    const pBucket = PROVINCES.includes(p) ? byProvince[p] : null;

    if (isInhouse) {
      inhouseTotalJOs += 1;
      inhouseTotalMrc += r.mrc || 0;
    } else {
      msaTotalJOs += 1;
      msaTotalMrc += r.mrc || 0;
    }

    if (r.packageType === 'FIBERX') {
      if (isInhouse) {
        inhouseFiberX += 1;
        if (pBucket) pBucket.inhouseFiberX += 1;
      } else {
        msaFiberX += 1;
        if (pBucket) pBucket.msaFiberX += 1;
      }
      if (pBucket) pBucket.totalFiberX += 1;
    } else if (r.packageType === 'SME') {
      if (isInhouse) {
        inhouseSmeJOs += 1;
        inhouseSmeMrc += r.mrc || 0;
        if (pBucket) {
          pBucket.inhouseSmeJOs += 1;
          pBucket.inhouseSmeMrc += r.mrc || 0;
        }
      } else {
        msaSmeJOs += 1;
        msaSmeMrc += r.mrc || 0;
        if (pBucket) {
          pBucket.msaSmeJOs += 1;
          pBucket.msaSmeMrc += r.mrc || 0;
        }
      }
    } else if (r.packageType === 'BIDA') {
      if (isInhouse) {
        inhouseBida += 1;
        if (pBucket) pBucket.inhouseBida += 1;
      } else {
        msaBida += 1;
        if (pBucket) pBucket.msaBida += 1;
      }
    } else if (r.packageType === 'S2S') {
      if (isInhouse) {
        inhouseS2S += 1;
        if (pBucket) pBucket.inhouseS2S += 1;
      } else {
        msaS2S += 1;
        if (pBucket) pBucket.msaS2S += 1;
      }
    }
  }

  const totalFiberX = inhouseFiberX + msaFiberX;

  return {
    inhouseFiberX,
    msaFiberX,
    totalFiberX,
    inhouseFiberXPct: totalFiberX > 0 ? (inhouseFiberX / totalFiberX) * 100 : 0,
    msaFiberXPct: totalFiberX > 0 ? (msaFiberX / totalFiberX) * 100 : 0,
    inhouseSmeJOs,
    inhouseSmeMrc,
    msaSmeJOs,
    msaSmeMrc,
    inhouseBida,
    msaBida,
    inhouseS2S,
    msaS2S,
    inhouseTotalJOs,
    inhouseTotalMrc,
    msaTotalJOs,
    msaTotalMrc,
    byProvince,
  };
}

/**
 * Compute SLI / Vendor ranking from JO records
 */
export function computeSliRankings(records: JORecord[]): SliTrackerRow[] {
  const map = new Map<string, SliTrackerRow>();

  for (const r of records) {
    const name = (r.sli || r.vendor || 'UNASSIGNED').trim().toUpperCase();
    const existing = map.get(name) || {
      sliName: name,
      sliType: r.vendorType,
      fiberX: 0,
      sme: 0,
      bida: 0,
      s2s: 0,
      total: 0,
    };

    if (r.packageType === 'FIBERX') existing.fiberX += 1;
    else if (r.packageType === 'SME') existing.sme += 1;
    else if (r.packageType === 'BIDA') existing.bida += 1;
    else if (r.packageType === 'S2S') existing.s2s += 1;
    existing.total += 1;

    map.set(name, existing);
  }

  return Array.from(map.values()).sort((a, b) => b.total - a.total);
}

/**
 * Compute cumulative daily FiberX trajectory vs linear target
 */
export function computeDailyTrajectory(
  records: JORecord[],
  fiberXMonthlyTarget: number
): Array<{
  date: string;
  label: string;
  dailyFiberX: number;
  dailySme: number;
  dailyBida: number;
  cumulativeFiberX: number;
  targetTrajectory: number;
}> {
  const fiberRecords = records.filter((r) => r.closingDate);
  if (fiberRecords.length === 0) return [];

  // Determine year & month from records
  const sampleIso = fiberRecords[0].closingDate;
  const [yStr, mStr] = sampleIso.split('-');
  const year = Number(yStr) || 2026;
  const month = Number(mStr) || 11;
  const daysInMonth = new Date(year, month, 0).getDate();

  let maxObservedDay = 1;
  const byDay: Record<number, { fiberX: number; sme: number; bida: number }> = {};

  for (const r of fiberRecords) {
    const [ry, rm, rd] = r.closingDate.split('-').map(Number);
    if (ry === year && rm === month && rd >= 1 && rd <= 31) {
      if (rd > maxObservedDay) maxObservedDay = rd;
      if (!byDay[rd]) byDay[rd] = { fiberX: 0, sme: 0, bida: 0 };
      if (r.packageType === 'FIBERX') byDay[rd].fiberX += 1;
      else if (r.packageType === 'SME') byDay[rd].sme += 1;
      else if (r.packageType === 'BIDA') byDay[rd].bida += 1;
    }
  }

  const series = [];
  let runningFiberX = 0;
  const monShort = MONTHS_ORDER[month - 1]?.slice(0, 3) || 'Nov';

  for (let d = 1; d <= daysInMonth; d++) {
    const dayCounts = byDay[d] || { fiberX: 0, sme: 0, bida: 0 };
    if (d <= maxObservedDay) {
      runningFiberX += dayCounts.fiberX;
    }
    const iso = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    series.push({
      date: iso,
      label: `${monShort} ${String(d).padStart(2, '0')}`,
      dailyFiberX: dayCounts.fiberX,
      dailySme: dayCounts.sme,
      dailyBida: dayCounts.bida,
      cumulativeFiberX: d <= maxObservedDay ? runningFiberX : runningFiberX,
      targetTrajectory: Math.round((fiberXMonthlyTarget / daysInMonth) * d),
    });
  }

  return series;
}
