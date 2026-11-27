import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  DailyReportTargetsMap,
  DailySliBulletin,
  JORecord,
  LiveSheetPayload,
  Province,
  SliTrackerRow,
  SummaryRunRateMetrics,
  VendorType,
} from './src/types';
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
} from './src/utils/almasorEngine';

const PORT = 3000;
const GOOGLE_SHEET_ID = process.env.GOOGLE_SHEET_ID || '17Vpc9LKVa2sD8FIUefqEQaM937dbTFIKnBeQ-5XCSNg';
const GOOGLE_SHEET_URL = `https://docs.google.com/spreadsheets/d/${GOOGLE_SHEET_ID}`;

const DATA_DIR = path.join(process.cwd(), 'data');
const RAW_DUMP_FILE = path.join(DATA_DIR, 'live_raw_dump.json');
const CACHE_FILE = path.join(DATA_DIR, 'live_sheets_cache.json');
const PUBLIC_CACHE_FILE = path.join(process.cwd(), 'public', 'live_sheets_cache.json');
const ATTACHED_SLI_CSV = path.join(
  process.cwd(),
  'public',
  'assets',
  'aistudio',
  'ALMASOR_SLI_MONITORING_5699579f'
);

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

let cachedPayload: LiveSheetPayload | null = null;
let syncInProgress: Promise<LiveSheetPayload> | null = null;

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
 * Maps exact columns:
 * [0] Col A  = JO NUMBER
 * [1] Col G  = STATEORPROVINCE (PROVINCE)
 * [2] Col Q  = SLI
 * [3] Col S  = SLI TYPE
 * [4] Col T  = VENDOR
 * [5] Col U  = VENDOR TYPE (INHOUSE or MSA)
 * [6] Col Y  = SLA
 * [7] Col AA = MONTH ACTIVATED
 * [8] Col AC = PACKAGE (FIBERX, SME, BIDA, S2S)
 * [9] Col AE = MRC
 * [10] Col AF = CLOSING DATE
 * [11] Col AU = VAT EX MRC
 */
function parseJoGvizTable(joJson: any): JORecord[] {
  const rows = joJson?.table?.rows || [];
  const records: JORecord[] = [];
  const seenJoNumbers = new Set<string>();

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r || !r.c) continue;

    const joNumber = String(getCellVal(r, 0) || '').trim();
    const rawProv = String(getCellVal(r, 1) || '').trim();

    // Skip header row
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

    // De-duplicate by JO NUMBER if duplicate row exists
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
 * Requirements 4 & 5:
 * - Col F11:I11 -> ALBAY Targets (F11 FIBERX, G11 SME, H11 BIDA, I11 S2S)
 * - Col F15:I15 -> MASBATE Targets (F15 FIBERX, G15 SME, H15 BIDA, I15 S2S)
 * - Col F19:I19 -> SORSOGON Targets (F19 FIBERX, G19 SME, H19 BIDA, I19 S2S)
 * - Col F23:I23 -> OVERALL Targets (F23 FIBERX, G23 SME, H23 BIDA, I23 S2S)
 * Also parses SLI Team Tracker (Cols AD:AH) and Daily SLI Bulletin (Cols AK:AL).
 */
function parseDailyReportGvizTable(drJson: any): {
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

    // 1. Parse MTD VS TARGET table in Columns D (idx 3), E (idx 4), F (idx 5), G (idx 6), H (idx 7), I (idx 8)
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

    // 2. Parse SLI TEAM (TRACKER) in Columns AD (idx 29), AE (idx 30), AF (idx 31), AG (idx 32), AH (idx 33)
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

    // 3. Parse Daily SLI Bulletin in Columns AK (idx 36) & AL (idx 37)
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

const MONTHS_ORDER_LOWER = [
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december',
];

/**
 * Parse SUMMARY GViz table (A1:H75)
 * Requirement 8:
 * - Run Rate Count: FIBERX col D32, SME col E32, BIDA col F32, S2S col G32
 * - Run Rate %:     FIBERX col D33, SME col D56 (VAT Ex %Share) & E33 (VAT Inc %Share), BIDA col F33, S2S col G33
 */
function parseSummaryGvizTable(sumJson: any): SummaryRunRateMetrics {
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
      // Overall Runrate row (Excel Row 32: C32 = "Runrate")
      if (colCUpper === 'RUNRATE') {
        runRates.fiberXRunrateCount = parseNumber(getCellFormatted(r, 3) || getCellVal(r, 3));
        runRates.smeRunrateCount = parseNumber(getCellFormatted(r, 4) || getCellVal(r, 4));
        runRates.bidaRunrateCount = parseNumber(getCellFormatted(r, 5) || getCellVal(r, 5));
        runRates.s2sRunrateCount = parseNumber(getCellFormatted(r, 6) || getCellVal(r, 6));

        // Next row is Excel Row 33: C33 = "%Share"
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
      // Inside VAT-Ex section (Excel Rows 49-75, including SUMMARY!D56)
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
          // SUMMARY!D56 -> SME Runrate Percentage (89.35%)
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
 * Parse attached SLI daily monitoring CSV (/public/assets/aistudio/ALMASOR_SLI_MONITORING_5699579f)
 */
function parseAttachedSliDailyCsv(): LiveSheetPayload['sliDailyPivot'] | undefined {
  try {
    if (!fs.existsSync(ATTACHED_SLI_CSV)) return undefined;
    const raw = fs.readFileSync(ATTACHED_SLI_CSV, 'utf-8');
    const lines = raw.split(/\r?\n/).map((l) => l.split(','));
    const headerRow = lines.find((cols) => cols[1]?.trim() === 'SLI TYPE' && cols[2]?.trim() === 'SLI');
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

      if (
        !col2 ||
        col1.includes('TOTAL') ||
        col2.toUpperCase().includes('TOTAL')
      ) {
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
      title: 'ALMASOR SLI Daily Closing Tracker (Reference CSV)',
      dates,
      rows,
    };
  } catch (e) {
    console.warn('Could not parse attached SLI CSV:', e);
    return undefined;
  }
}

/**
 * Build LiveSheetPayload from raw GViz JSON objects
 */
function buildPayloadFromGviz(
  joJson: any,
  drJson: any,
  sumJson: any,
  fetchedAt?: string
): LiveSheetPayload {
  const joRecords = parseJoGvizTable(joJson);
  const { targets, dailyBulletin, sliTrackerRows } = parseDailyReportGvizTable(drJson);
  const runRates = parseSummaryGvizTable(sumJson);
  const sliDailyPivot = parseAttachedSliDailyCsv();

  return {
    success: true,
    sheetId: GOOGLE_SHEET_ID,
    sourceName: 'Live Google Sheet (ALMASOR SLI Monitoring)',
    lastSynced: fetchedAt || new Date().toISOString(),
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

/**
 * Initialize cache on server boot from data/live_sheets_cache.json or data/live_raw_dump.json
 */
function initCacheOnBoot() {
  try {
    if (fs.existsSync(RAW_DUMP_FILE)) {
      const rawDump = JSON.parse(fs.readFileSync(RAW_DUMP_FILE, 'utf-8'));
      if (rawDump?.jo && rawDump?.dr && rawDump?.sum) {
        cachedPayload = buildPayloadFromGviz(
          rawDump.jo,
          rawDump.dr,
          rawDump.sum,
          rawDump.fetchedAt
        );
        fs.writeFileSync(CACHE_FILE, JSON.stringify(cachedPayload, null, 2));
        fs.writeFileSync(PUBLIC_CACHE_FILE, JSON.stringify(cachedPayload, null, 2));
        console.log(
          `Initialized live cache from raw dump: ${cachedPayload.joRecords.length} JO records.`
        );
        return;
      }
    }
    if (fs.existsSync(CACHE_FILE)) {
      cachedPayload = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf-8'));
      console.log(
        `Loaded ${cachedPayload?.joRecords?.length || 0} JO records from cache.`
      );
    }
  } catch (err) {
    console.error('Cache initialization warning:', err);
  }
}

initCacheOnBoot();

async function fetchGvizSheet(sheetName: string, range?: string, tq?: string): Promise<any> {
  let url = `${GOOGLE_SHEET_URL}/gviz/tq?sheet=${encodeURIComponent(sheetName)}&headers=0&tqx=out:json&_=${Date.now()}`;
  if (range) url += `&range=${encodeURIComponent(range)}`;
  if (tq) url += `&tq=${encodeURIComponent(tq)}`;

  const res = await fetch(url, {
    headers: { Accept: 'text/plain' },
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) {
    throw new Error(`Google Sheet ${sheetName} returned HTTP ${res.status}`);
  }
  const text = await res.text();
  const match = text.match(/google\.visualization\.Query\.setResponse\(([\s\S]*)\);?\s*$/);
  if (!match) {
    throw new Error(`Invalid GViz response format for ${sheetName}`);
  }
  return JSON.parse(match[1]);
}

async function syncLiveGoogleSheets(): Promise<LiveSheetPayload> {
  if (syncInProgress) return syncInProgress;

  syncInProgress = (async () => {
    try {
      const [drJson, sumJson, joJson] = await Promise.all([
        fetchGvizSheet('DAILY REPORT ALMASOR', 'A1:AN45'),
        fetchGvizSheet('SUMMARY', 'A1:H75'),
        fetchGvizSheet('JO ACTIVATED', undefined, 'select A, G, Q, S, T, U, Y, AA, AC, AE, AF, AU'),
      ]);

      const now = new Date().toISOString();
      const payload = buildPayloadFromGviz(joJson, drJson, sumJson, now);
      cachedPayload = payload;

      fs.writeFile(
        RAW_DUMP_FILE,
        JSON.stringify({ dr: drJson, sum: sumJson, jo: joJson, fetchedAt: now }, null, 2),
        () => {}
      );
      fs.writeFile(CACHE_FILE, JSON.stringify(payload, null, 2), () => {});
      fs.writeFile(PUBLIC_CACHE_FILE, JSON.stringify(payload, null, 2), () => {});

      return payload;
    } catch (err) {
      if (cachedPayload) {
        return cachedPayload;
      }
      throw err;
    } finally {
      syncInProgress = null;
    }
  })();

  return syncInProgress;
}

// Periodic background refresh every 60 seconds
setInterval(() => {
  syncLiveGoogleSheets().catch(() => {});
}, 60_000);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '50mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      hasCache: Boolean(cachedPayload),
      recordCount: cachedPayload?.joRecords?.length || 0,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/live-data', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      const force = req.query.force === '1' || req.query.force === 'true';
      if (force) {
        // Trigger background sync and wait up to 6s; if slow, return cachedPayload while sync finishes
        const timeoutPromise = new Promise<LiveSheetPayload | null>((resolve) =>
          setTimeout(() => resolve(cachedPayload), 6000)
        );
        const result = await Promise.race([syncLiveGoogleSheets(), timeoutPromise]);
        if (result) {
          return res.json(result);
        }
      }

      if (cachedPayload) {
        return res.json(cachedPayload);
      }

      const fresh = await syncLiveGoogleSheets();
      return res.json(fresh);
    } catch (err: any) {
      if (cachedPayload) {
        return res.json(cachedPayload);
      }
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/live-data/refresh', async (_req, res) => {
    try {
      const timeoutPromise = new Promise<LiveSheetPayload | null>((resolve) =>
        setTimeout(() => resolve(cachedPayload), 8000)
      );
      const data = await Promise.race([syncLiveGoogleSheets(), timeoutPromise]);
      if (data) {
        return res.json(data);
      }
      res.status(503).json({ success: false, error: 'Sync still in progress' });
    } catch (err: any) {
      if (cachedPayload) return res.json(cachedPayload);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/custom-records', (req, res) => {
    try {
      const { joRecords, targets, runRates, sourceName } = req.body;
      if (!Array.isArray(joRecords) || joRecords.length === 0) {
        return res.status(400).json({ success: false, error: 'joRecords array is required' });
      }
      const now = new Date().toISOString();
      cachedPayload = {
        ...(cachedPayload || {
          success: true,
          sheetId: GOOGLE_SHEET_ID,
          reportingMonth: 'November',
          asOfDateLabel: now,
          targets: DEFAULT_DAILY_REPORT_TARGETS,
          runRates: DEFAULT_SUMMARY_RUNRATES,
          dailyBulletin: DEFAULT_DAILY_BULLETIN,
          sliTrackerRows: [],
        }),
        sourceName: sourceName || 'Imported Workbook / Custom Dataset',
        lastSynced: now,
        joRecords,
        targets: targets || cachedPayload?.targets || DEFAULT_DAILY_REPORT_TARGETS,
        runRates: runRates || cachedPayload?.runRates || DEFAULT_SUMMARY_RUNRATES,
      };
      fs.writeFile(CACHE_FILE, JSON.stringify(cachedPayload, null, 2), () => {});
      res.json(cachedPayload);
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/custom-records/reset', (_req, res) => {
    initCacheOnBoot();
    res.json(cachedPayload);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ALMASOR SLI & Sales Performance Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
