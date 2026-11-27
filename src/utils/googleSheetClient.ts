import {
  DailyReportTargetsMap,
  DailySliBulletin,
  JORecord,
  LiveSheetPayload,
  Province,
  SliTrackerRow,
  SummaryRunRateMetrics,
  VendorType,
} from '../types';
import {
  DEFAULT_DAILY_BULLETIN,
  DEFAULT_DAILY_REPORT_TARGETS,
  DEFAULT_SUMMARY_RUNRATES,
  normalizeMonthName,
  normalizePackage,
  normalizeProvince,
  normalizeSlaBucket,
  normalizeVendorType,
  parseDateToIso,
  parseNumber,
} from './almasorEngine';

export const GOOGLE_SHEET_ID = '17Vpc9LKVa2sD8FIUefqEQaM937dbTFIKnBeQ-5XCSNg';
export const GOOGLE_SHEET_URL = `https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}`;

const MONTHS_ORDER_LOWER = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

function getCellVal(row: any, colIdx: number): any {
  const cell = row?.c?.[colIdx];
  if (!cell) return '';
  return cell.v !== undefined && cell.v !== null ? cell.v : cell.f ?? '';
}

function getCellFormatted(row: any, colIdx: number): string {
  const cell = row?.c?.[colIdx];
  if (!cell) return '';
  if (cell.f !== undefined && cell.f !== null) return String(cell.f).trim();
  if (cell.v !== undefined && cell.v !== null) return String(cell.v).trim();
  return '';
}

/**
 * Parse JO ACTIVATED GViz table into deduplicated JORecord[]
 */
export function parseJoGvizTable(joJson: any): JORecord[] {
  const rows = joJson?.table?.rows || [];
  const records: JORecord[] = [];
  const seenJoNumbers = new Set<string>();

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r || !r.c) continue;

    const joNumber = String(getCellVal(r, 0) || '').trim();
    const rawProv = String(getCellVal(r, 1) || '').trim();

    if (
      !joNumber ||
      joNumber.toUpperCase() === 'JO NUMBER' ||
      rawProv.toUpperCase() === 'STATEORPROVINCE'
    ) {
      continue;
    }

    const province = normalizeProvince(rawProv);
    if (!province) continue;

    const rawPkg = String(getCellVal(r, 8) || '').trim();
    const packageType = normalizePackage(rawPkg);
    if (!packageType) continue;

    const dedupKey = `${joNumber}__${packageType}`;
    if (seenJoNumbers.has(dedupKey)) continue;
    seenJoNumbers.add(dedupKey);

    const sli = String(getCellVal(r, 2) || '').trim();
    const rawSliType = String(getCellVal(r, 3) || '').trim();
    const vendor = String(getCellVal(r, 4) || sli || '').trim();
    const rawVendorType = String(getCellVal(r, 5) || '').trim();

    const vendorType = normalizeVendorType(rawVendorType, rawSliType, vendor);
    const sliType = normalizeVendorType(rawSliType, rawVendorType, sli);
    const sla = normalizeSlaBucket(getCellVal(r, 6));

    const rawClosing = getCellFormatted(r, 10) || getCellVal(r, 10);
    const { iso: closingDate, rawFormatted: closingDateRaw } = parseDateToIso(rawClosing);

    const rawMonth = String(getCellVal(r, 7) || '').trim();
    const monthActivated = normalizeMonthName(rawMonth, closingDate);

    const mrc = parseNumber(getCellVal(r, 9));
    const rawVatEx = parseNumber(getCellVal(r, 11));
    const vatExMrc = rawVatEx > 0 ? rawVatEx : mrc > 0 ? Number((mrc * 0.88).toFixed(2)) : 0;

    records.push({
      id: `${i}-${joNumber}`,
      joNumber,
      province,
      sli: sli || vendor || 'UNASSIGNED',
      sliType,
      vendor: vendor || sli || 'UNASSIGNED',
      vendorType,
      sla,
      monthActivated,
      packageType,
      rawPackage: rawPkg,
      mrc,
      closingDate,
      closingDateRaw,
      vatExMrc,
    });
  }

  return records;
}

/**
 * Parse DAILY REPORT ALMASOR GViz table (A1:AN45)
 */
export function parseDailyReportGvizTable(drJson: any): {
  targets: DailyReportTargetsMap;
  dailyBulletin: DailySliBulletin;
  sliTrackerRows: SliTrackerRow[];
} {
  const rows = drJson?.table?.rows || [];
  const targets: DailyReportTargetsMap = JSON.parse(
    JSON.stringify(DEFAULT_DAILY_REPORT_TARGETS)
  );
  const dailyBulletin: DailySliBulletin = { ...DEFAULT_DAILY_BULLETIN };
  const sliTrackerRows: SliTrackerRow[] = [];

  let activeProvinceForTarget: Province | 'OVERALL' | null = null;
  let akSection = '';

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r || !r.c) continue;

    const colD = getCellFormatted(r, 3).toUpperCase();
    const colE = getCellFormatted(r, 4).toUpperCase();

    if (colD.includes('ALBAY')) activeProvinceForTarget = 'ALBAY';
    else if (colD.includes('MASBATE')) activeProvinceForTarget = 'MASBATE';
    else if (colD.includes('SORSOGON')) activeProvinceForTarget = 'SORSOGON';
    else if (colD.includes('BICOL') || colD.includes('TOTAL') || colD.includes('OVERALL')) {
      activeProvinceForTarget = 'OVERALL';
    }

    if (colE === 'TARGET' && activeProvinceForTarget) {
      const fVal = parseNumber(getCellVal(r, 5));
      const gVal = parseNumber(getCellVal(r, 6));
      const hVal = parseNumber(getCellVal(r, 7));
      const iVal = parseNumber(getCellVal(r, 8));

      if (fVal > 0 || gVal > 0 || hVal > 0 || iVal > 0) {
        targets[activeProvinceForTarget] = {
          fiberX: fVal,
          sme: gVal,
          bida: hVal,
          s2s: iVal,
        };
      }
    }

    const sliName = getCellFormatted(r, 29);
    const sliTotal = parseNumber(getCellVal(r, 33));
    if (
      sliName &&
      !sliName.toUpperCase().includes('COUNTA OF SLI') &&
      !sliName.toUpperCase().includes('SLI TEAM') &&
      !sliName.toUpperCase().includes('GRAND TOTAL') &&
      sliTotal > 0
    ) {
      const fiberX = parseNumber(getCellVal(r, 30));
      const sme = parseNumber(getCellVal(r, 31));
      const bida = parseNumber(getCellVal(r, 32));
      const isInhouse =
        sliName.toUpperCase().includes('SLR') ||
        sliName.toUpperCase().includes('RAVENOUS') ||
        sliName.toUpperCase().includes('ONEMSA');
      sliTrackerRows.push({
        sliName,
        sliType: isInhouse ? 'INHOUSE' : 'MSA',
        fiberX,
        sme,
        bida,
        s2s: 0,
        total: sliTotal,
      });
    }

    const ak = getCellFormatted(r, 36);
    const al = getCellFormatted(r, 37);
    if (ak) {
      const akLower = ak.toLowerCase();
      if (i === 1 && !akLower.includes('daily')) {
        dailyBulletin.asOfDate = ak;
      } else if (i === 2 && MONTHS_ORDER_LOWER.some((m) => akLower.includes(m))) {
        dailyBulletin.reportingMonth = ak;
      } else if (akLower.includes('daily sli report as of')) {
        dailyBulletin.reportLabel = ak.replace(/^\*+|\*+$/g, '').trim();
      } else if (akLower.includes('daily activations and fsoi')) {
        akSection = 'daily';
      } else if (akLower.includes('open jos for closing')) {
        akSection = 'closing';
      } else if (akLower.includes('mtd activations vs target')) {
        akSection = 'mtd';
      } else if (akLower.includes('runrate vs target')) {
        akSection = 'runrate';
      } else if (akSection === 'daily') {
        if (akLower.includes('yesterday')) dailyBulletin.fiberYesterday = parseNumber(al);
        else if (akLower.includes('today')) dailyBulletin.fiberToday = parseNumber(al);
        else if (akLower.includes('fsoi')) dailyBulletin.fsoi = parseNumber(al);
      } else if (akSection === 'closing') {
        if (akLower.includes('closeout')) dailyBulletin.forCloseout = parseNumber(al);
        else if (akLower.includes('activation')) dailyBulletin.forActivation = parseNumber(al);
      } else if (akSection === 'mtd') {
        if (akLower.startsWith('fiberx')) dailyBulletin.fiberMTDText = al || dailyBulletin.fiberMTDText;
        else if (akLower.includes('vat inc')) dailyBulletin.smeVatIncMTDText = al || dailyBulletin.smeVatIncMTDText;
        else if (akLower.includes('vat ex')) dailyBulletin.smeVatExMTDText = al || dailyBulletin.smeVatExMTDText;
        else if (akLower.startsWith('bida')) dailyBulletin.bidaMTDText = al || dailyBulletin.bidaMTDText;
        else if (akLower.startsWith('s2s')) dailyBulletin.s2sMTDText = al || dailyBulletin.s2sMTDText;
      } else if (akSection === 'runrate') {
        if (akLower.startsWith('fiberx')) dailyBulletin.fiberRunrateText = al || dailyBulletin.fiberRunrateText;
        else if (akLower.includes('vat inc')) dailyBulletin.smeVatIncRunrateText = al || dailyBulletin.smeVatIncRunrateText;
        else if (akLower.includes('vat ex')) dailyBulletin.smeVatExRunrateText = al || dailyBulletin.smeVatExRunrateText;
        else if (akLower.startsWith('bida')) dailyBulletin.bidaRunrateText = al || dailyBulletin.bidaRunrateText;
        else if (akLower.startsWith('s2s')) dailyBulletin.s2sRunrateText = al || dailyBulletin.s2sRunrateText;
      }
    }
  }

  sliTrackerRows.sort((a, b) => b.total - a.total);
  return { targets, dailyBulletin, sliTrackerRows };
}

/**
 * Parse SUMMARY GViz table (A1:H75)
 */
export function parseSummaryGvizTable(sumJson: any): SummaryRunRateMetrics {
  const rows = sumJson?.table?.rows || [];
  const runRates: SummaryRunRateMetrics = JSON.parse(
    JSON.stringify(DEFAULT_SUMMARY_RUNRATES)
  );

  let inVatExSection = false;
  let currentVatExScope: 'OVERALL' | Province = 'OVERALL';

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r || !r.c) continue;

    const colB = getCellFormatted(r, 1).toUpperCase();
    const colC = getCellFormatted(r, 2).trim();
    const colCUpper = colC.toUpperCase();

    if (colCUpper.includes('X = MTD') || colCUpper.includes('SME (12% VAT)')) {
      inVatExSection = true;
    }

    if (!inVatExSection) {
      if (colCUpper === 'RUNRATE') {
        runRates.fiberXRunrateCount = parseNumber(getCellFormatted(r, 3) || getCellVal(r, 3));
        runRates.smeRunrateCount = parseNumber(getCellFormatted(r, 4) || getCellVal(r, 4));
        runRates.bidaRunrateCount = parseNumber(getCellFormatted(r, 5) || getCellVal(r, 5));
        runRates.s2sRunrateCount = parseNumber(getCellFormatted(r, 6) || getCellVal(r, 6));

        const nextRow = rows[i + 1];
        if (nextRow) {
          runRates.fiberXRunratePct = parseNumber(getCellFormatted(nextRow, 3));
          runRates.smeVatIncRunratePct = parseNumber(getCellFormatted(nextRow, 4));
          runRates.bidaRunratePct = parseNumber(getCellFormatted(nextRow, 5));
          runRates.s2sRunratePct = parseNumber(getCellFormatted(nextRow, 6));
        }
      } else if (colCUpper === 'ALBAY RUNRATE') {
        runRates.byProvince.ALBAY.fiberXCount = parseNumber(getCellFormatted(r, 3));
        runRates.byProvince.ALBAY.smeCount = parseNumber(getCellFormatted(r, 4));
        runRates.byProvince.ALBAY.bidaCount = parseNumber(getCellFormatted(r, 5));
        runRates.byProvince.ALBAY.s2sCount = parseNumber(getCellFormatted(r, 6));
        const nextRow = rows[i + 1];
        if (nextRow) {
          runRates.byProvince.ALBAY.fiberXPct = parseNumber(getCellFormatted(nextRow, 3));
          runRates.byProvince.ALBAY.smePct = parseNumber(getCellFormatted(nextRow, 4));
          runRates.byProvince.ALBAY.bidaPct = parseNumber(getCellFormatted(nextRow, 5));
          runRates.byProvince.ALBAY.s2sPct = parseNumber(getCellFormatted(nextRow, 6));
        }
      } else if (colCUpper === 'SORSOGON RUNRATE') {
        runRates.byProvince.SORSOGON.fiberXCount = parseNumber(getCellFormatted(r, 3));
        runRates.byProvince.SORSOGON.smeCount = parseNumber(getCellFormatted(r, 4));
        runRates.byProvince.SORSOGON.bidaCount = parseNumber(getCellFormatted(r, 5));
        runRates.byProvince.SORSOGON.s2sCount = parseNumber(getCellFormatted(r, 6));
        const nextRow = rows[i + 1];
        if (nextRow) {
          runRates.byProvince.SORSOGON.fiberXPct = parseNumber(getCellFormatted(nextRow, 3));
          runRates.byProvince.SORSOGON.smePct = parseNumber(getCellFormatted(nextRow, 4));
          runRates.byProvince.SORSOGON.bidaPct = parseNumber(getCellFormatted(nextRow, 5));
          runRates.byProvince.SORSOGON.s2sPct = parseNumber(getCellFormatted(nextRow, 6));
        }
      } else if (colCUpper === 'MASBATE RUNRATE') {
        runRates.byProvince.MASBATE.fiberXCount = parseNumber(getCellFormatted(r, 3));
        runRates.byProvince.MASBATE.smeCount = parseNumber(getCellFormatted(r, 4));
        runRates.byProvince.MASBATE.bidaCount = parseNumber(getCellFormatted(r, 5));
        runRates.byProvince.MASBATE.s2sCount = parseNumber(getCellFormatted(r, 6));
        const nextRow = rows[i + 1];
        if (nextRow) {
          runRates.byProvince.MASBATE.fiberXPct = parseNumber(getCellFormatted(nextRow, 3));
          runRates.byProvince.MASBATE.smePct = parseNumber(getCellFormatted(nextRow, 4));
          runRates.byProvince.MASBATE.bidaPct = parseNumber(getCellFormatted(nextRow, 5));
          runRates.byProvince.MASBATE.s2sPct = parseNumber(getCellFormatted(nextRow, 6));
        }
      }
    } else {
      if (colCUpper === 'ALBAY' || colB === 'ALBAY') currentVatExScope = 'ALBAY';
      else if (colCUpper === 'SORSOGON' || colB === 'SORSOGON') currentVatExScope = 'SORSOGON';
      else if (colCUpper === 'MASBATE' || colB === 'MASBATE') currentVatExScope = 'MASBATE';

      if (colCUpper === 'RUNRATE') {
        const val = parseNumber(getCellFormatted(r, 3));
        if (currentVatExScope === 'OVERALL') {
          runRates.smeVatExRunrateCount = val;
        } else {
          runRates.byProvince[currentVatExScope].smeVatExCount = val;
        }
      } else if (colCUpper === '%SHARE') {
        const pct = parseNumber(getCellFormatted(r, 3));
        if (currentVatExScope === 'OVERALL') {
          runRates.smeRunratePct = pct;
        } else {
          runRates.byProvince[currentVatExScope].smeVatExPct = pct;
        }
      }
    }
  }

  return runRates;
}

/**
 * Parse raw SLI monitoring CSV text into sliDailyPivot
 */
export function parseSliDailyCsvText(raw: string): LiveSheetPayload['sliDailyPivot'] | undefined {
  try {
    if (!raw) return undefined;
    const lines = raw.split(/\r?\n/).map((l) => l.split(','));
    const headerRow = lines.find(
      (cols) => cols[1]?.trim() === 'SLI TYPE' && cols[2]?.trim() === 'SLI'
    );
    if (!headerRow) return undefined;

    const dates = headerRow
      .slice(3, headerRow.length - 1)
      .map((d) => d.trim())
      .filter(Boolean);

    const rows: NonNullable<LiveSheetPayload['sliDailyPivot']>['rows'] = [];
    let currentType: VendorType = 'MSA';

    const headerIdx = lines.indexOf(headerRow);
    for (let i = headerIdx + 1; i < lines.length; i++) {
      const cols = lines[i];
      if (!cols || cols.length < 4) continue;
      const col1 = (cols[1] || '').trim().toUpperCase();
      const col2 = (cols[2] || '').trim();

      if (col1 === 'MSA') currentType = 'MSA';
      else if (col1 === 'INHOUSE') currentType = 'INHOUSE';

      if (!col2 || col1.includes('TOTAL') || col2.toUpperCase().includes('TOTAL')) {
        continue;
      }

      const dailyCounts: Record<string, number> = {};
      dates.forEach((dt, idx) => {
        const val = parseNumber(cols[3 + idx]);
        if (val > 0) dailyCounts[dt] = val;
      });
      const total = parseNumber(cols[3 + dates.length]);
      rows.push({
        sliType: currentType,
        sli: col2,
        dailyCounts,
        total,
      });
    }

    return {
      title: 'ALMASOR SLI Daily Closing Tracker',
      dates,
      rows,
    };
  } catch {
    return undefined;
  }
}

/**
 * Fetch a Google Sheet tab via GViz in the browser.
 * Tries direct CORS fetch first, then falls back to JSONP script injection so it works
 * on Cloudflare Workers, Cloudflare Pages, Vercel, GitHub Pages, and local dev.
 */
let jsonpCounter = 0;

function fetchGvizJsonpBrowser(
  sheetName: string,
  range?: string,
  tq?: string
): Promise<any> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      reject(new Error('JSONP only available in browser'));
      return;
    }
    const cbName = `__almasorGvizCb_${Date.now()}_${++jsonpCounter}`;
    let url = `${GOOGLE_SHEET_URL}/gviz/tq?sheet=${encodeURIComponent(
      sheetName
    )}&headers=0&tqx=out:json;responseHandler:${cbName}&_=${Date.now()}`;
    if (range) url += `&range=${encodeURIComponent(range)}`;
    if (tq) url += `&tq=${encodeURIComponent(tq)}`;

    const script = document.createElement('script');
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error(`GViz JSONP timeout for ${sheetName}`));
    }, 25000);

    const cleanup = () => {
      window.clearTimeout(timer);
      delete (window as any)[cbName];
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };

    (window as any)[cbName] = (data: any) => {
      cleanup();
      if (data && data.table) {
        resolve(data);
      } else {
        reject(new Error(`Invalid GViz JSONP payload for ${sheetName}`));
      }
    };

    script.onerror = () => {
      cleanup();
      reject(new Error(`GViz JSONP script load error for ${sheetName}`));
    };

    script.src = url;
    script.async = true;
    document.head.appendChild(script);
  });
}

export async function fetchGvizSheetBrowser(
  sheetName: string,
  range?: string,
  tq?: string
): Promise<any> {
  let url = `${GOOGLE_SHEET_URL}/gviz/tq?sheet=${encodeURIComponent(
    sheetName
  )}&headers=0&tqx=out:json&_=${Date.now()}`;
  if (range) url += `&range=${encodeURIComponent(range)}`;
  if (tq) url += `&tq=${encodeURIComponent(tq)}`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(url, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    const match = text.match(/google\.visualization\.Query\.setResponse\(([\s\S]*)\);?\s*$/);
    if (!match) throw new Error('Invalid GViz format');
    return JSON.parse(match[1]);
  } catch {
    // Fallback to JSONP script tag which bypasses any browser CORS policies
    return fetchGvizJsonpBrowser(sheetName, range, tq);
  }
}

/**
 * Fetch and parse all 3 live Google Sheet tabs directly from the browser
 * (Works on Cloudflare Workers / Pages / Vercel without requiring a Node.js backend).
 */
export async function syncLiveGoogleSheetsInBrowser(
  existingSliDailyPivot?: LiveSheetPayload['sliDailyPivot']
): Promise<LiveSheetPayload> {
  const [drJson, sumJson, joJson] = await Promise.all([
    fetchGvizSheetBrowser('DAILY REPORT ALMASOR', 'A1:AN45'),
    fetchGvizSheetBrowser('SUMMARY', 'A1:H75'),
    fetchGvizSheetBrowser(
      'JO ACTIVATED',
      undefined,
      'select A, G, Q, S, T, U, Y, AA, AC, AE, AF, AU'
    ),
  ]);

  const joRecords = parseJoGvizTable(joJson);
  const { targets, dailyBulletin, sliTrackerRows } = parseDailyReportGvizTable(drJson);
  const runRates = parseSummaryGvizTable(sumJson);

  let sliDailyPivot = existingSliDailyPivot;
  if (!sliDailyPivot && typeof window !== 'undefined') {
    try {
      const csvRes = await fetch('/assets/aistudio/ALMASOR_SLI_MONITORING_5699579f');
      if (csvRes.ok) {
        const csvText = await csvRes.text();
        sliDailyPivot = parseSliDailyCsvText(csvText);
      }
    } catch {
      // Optional asset
    }
  }

  return {
    success: true,
    sheetId: GOOGLE_SHEET_ID,
    sourceName: 'Live Google Sheet (ALMASOR SLI Monitoring)',
    lastSynced: new Date().toISOString(),
    reportingMonth: dailyBulletin.reportingMonth || 'November',
    asOfDateLabel: dailyBulletin.reportLabel || '27 Nov 2026 1:49 pm',
    joRecords,
    targets,
    runRates,
    dailyBulletin,
    sliTrackerRows,
    sliDailyPivot,
  };
}
