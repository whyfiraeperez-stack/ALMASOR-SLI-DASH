import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  FileText,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  Upload,
} from 'lucide-react';
import {
  DailyReportTargetsMap,
  DailySliBulletin,
  JORecord,
  LiveSheetPayload,
  PackageType,
  Province,
  SliTrackerRow,
  SummaryRunRateMetrics,
  VendorType,
} from './types';
import {
  DEFAULT_DAILY_BULLETIN,
  DEFAULT_DAILY_REPORT_TARGETS,
  DEFAULT_SUMMARY_RUNRATES,
  PACKAGES,
  PROVINCES,
  computeMonthlyPackageMatrix,
  computeProvinceMtdVsTarget,
  computeSliRankings,
  computeVendorChannelBreakdown,
  formatCount,
  formatPct,
  formatPeso,
  normalizeMonthName,
  normalizePackage,
  normalizeProvince,
  normalizeSlaBucket,
  normalizeVendorType,
  parseDateToIso,
  parseNumber,
} from './utils/almasorEngine';
import { MonthlyPackageMatrixSection } from './components/MonthlyPackageMatrixSection';
import { PackageTargetsAndOverallSection } from './components/PackageTargetsAndOverallSection';
import { ProvinceMtdAndRunRateSection } from './components/ProvinceMtdAndRunRateSection';
import { InhouseMsaVendorSection } from './components/InhouseMsaVendorSection';
import { TrajectoryAndExplorerSection } from './components/TrajectoryAndExplorerSection';
import { GenerateReportModal } from './components/GenerateReportModal';
import { DailyActivatedByDatePanel } from './components/DailyActivatedByDatePanel';
import { syncLiveGoogleSheetsInBrowser } from './utils/googleSheetClient';

type NavView = 'all' | 'monthly_matrix' | 'province_runrate' | 'vendor_sli' | 'jo_explorer';

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [activeNav, setActiveNav] = useState<NavView>('all');
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);

  // Live Google Sheets state
  const [joRecords, setJoRecords] = useState<JORecord[]>([]);
  const [targets, setTargets] = useState<DailyReportTargetsMap>(DEFAULT_DAILY_REPORT_TARGETS);
  const [runRates, setRunRates] = useState<SummaryRunRateMetrics>(DEFAULT_SUMMARY_RUNRATES);
  const [dailyBulletin, setDailyBulletin] = useState<DailySliBulletin>(DEFAULT_DAILY_BULLETIN);
  const [sliTrackerRows, setSliTrackerRows] = useState<SliTrackerRow[]>([]);
  const [sliDailyPivot, setSliDailyPivot] = useState<LiveSheetPayload['sliDailyPivot']>(undefined);
  const [sourceName, setSourceName] = useState<string>('Live Google Sheet');
  const [lastSynced, setLastSynced] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Interactive Filters
  const [selectedMonth, setSelectedMonth] = useState<string>('November');
  const [selectedProvince, setSelectedProvince] = useState<'ALL' | Province>('ALL');
  const [selectedVendorType, setSelectedVendorType] = useState<'ALL' | VendorType>('ALL');
  const [selectedPackage, setSelectedPackage] = useState<'ALL' | PackageType>('ALL');
  const [cutoffDate, setCutoffDate] = useState<string>('ALL');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const hasLoadedRecordsRef = useRef<boolean>(false);
  const hasLoadedLiveRef = useRef<boolean>(false);
  const hasInitializedMonthRef = useRef<boolean>(false);

  // Keep <html> dark class synced
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const showNotice = useCallback((msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? null : prev));
    }, 4000);
  }, []);

  const applyPayload = useCallback((data: LiveSheetPayload, isLiveSource = false) => {
    // Never let a static fallback overwrite already-loaded live Google Sheets data
    if (!isLiveSource && hasLoadedLiveRef.current) {
      return;
    }
    if (Array.isArray(data.joRecords) && data.joRecords.length > 0) {
      hasLoadedRecordsRef.current = true;
      if (isLiveSource) {
        hasLoadedLiveRef.current = true;
      }
      setJoRecords(data.joRecords);
      if (!hasInitializedMonthRef.current) {
        const monthsWithData = Array.from(
          new Set(data.joRecords.map((r) => r.monthActivated).filter(Boolean))
        );
        if (data.reportingMonth && monthsWithData.includes(data.reportingMonth)) {
          setSelectedMonth(data.reportingMonth);
          hasInitializedMonthRef.current = true;
        } else if (monthsWithData.includes('December')) {
          setSelectedMonth('December');
          hasInitializedMonthRef.current = true;
        } else if (monthsWithData.includes('November')) {
          setSelectedMonth('November');
          hasInitializedMonthRef.current = true;
        } else if (monthsWithData.length > 0) {
          setSelectedMonth(monthsWithData[monthsWithData.length - 1]);
          hasInitializedMonthRef.current = true;
        }
      }
    }
    if (data.targets) setTargets(data.targets);
    if (data.runRates) setRunRates(data.runRates);
    if (data.dailyBulletin) setDailyBulletin(data.dailyBulletin);
    if (Array.isArray(data.sliTrackerRows)) setSliTrackerRows(data.sliTrackerRows);
    if (data.sliDailyPivot) setSliDailyPivot(data.sliDailyPivot);
    if (data.sourceName) setSourceName(data.sourceName);
    if (data.lastSynced) setLastSynced(data.lastSynced);
  }, []);

  // Helper to fetch JSON safely (verifies response is JSON, not Cloudflare SPA HTML fallback)
  const fetchJsonSafely = useCallback(async (url: string): Promise<LiveSheetPayload | null> => {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) return null;
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('text/html')) return null;
      const data = await res.json();
      if (data && Array.isArray(data.joRecords) && data.joRecords.length > 0) {
        return data as LiveSheetPayload;
      }
      return null;
    } catch {
      return null;
    }
  }, []);

  const fetchLiveSheetData = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) setSyncing(true);
      try {
        // Step 1: Fetch real-time data directly from Google Sheets in the browser (< 1s via CSV + CORS)
        try {
          const liveBrowserData = await syncLiveGoogleSheetsInBrowser(sliDailyPivot);
          if (liveBrowserData && liveBrowserData.joRecords.length > 0) {
            applyPayload(liveBrowserData, true);
            if (forceRefresh) {
              const novCount = liveBrowserData.joRecords.filter(
                (r) => r.monthActivated === selectedMonth
              ).length;
              showNotice(
                `Real-time Google Sheet synced: ${novCount} ${selectedMonth} JOs (${liveBrowserData.joRecords.length} total JOs).`
              );
            }
            return;
          }
        } catch (browserSyncErr) {
          console.warn('Direct browser sync fallback to API:', browserSyncErr);
        }

        // Step 2: Try live server endpoint (/api/live-data)
        const endpoint = forceRefresh ? '/api/live-data?force=1' : '/api/live-data';
        const apiData = await fetchJsonSafely(endpoint);
        if (apiData && apiData.joRecords.length > 0) {
          applyPayload(apiData, true);
          if (forceRefresh) {
            showNotice(
              `Synchronized ${apiData.joRecords.length} activated JO records from Google Sheets.`
            );
          }
          return;
        }

        // Step 3: Last-resort offline fallback ONLY if no live records have been loaded yet
        if (!hasLoadedLiveRef.current) {
          const staticSnapshot = await fetchJsonSafely('/live_sheets_cache.json');
          if (staticSnapshot) {
            applyPayload(staticSnapshot, false);
          }
        }
      } catch (err: any) {
        console.error('Failed to load live data:', err);
      } finally {
        setLoading(false);
        setSyncing(false);
      }
    },
    [applyPayload, fetchJsonSafely, selectedMonth, showNotice, sliDailyPivot]
  );

  useEffect(() => {
    fetchLiveSheetData(false);
    const interval = setInterval(() => {
      fetchLiveSheetData(false);
    }, 15_000);
    return () => clearInterval(interval);
  }, [fetchLiveSheetData]);

  // 1. Monthly Package Matrix across all records
  const monthlyMatrix = useMemo(
    () => computeMonthlyPackageMatrix(joRecords),
    [joRecords]
  );

  // Available closing dates and daily counts for the selected month (sorted newest to oldest).
  // First seed ALL dates present in the selectedMonth so no date ever disappears when sub-filters are applied.
  const dailyDateOptions = useMemo(() => {
    const map = new Map<
      string,
      { iso: string; label: string; total: number; inhouse: number; msa: number }
    >();

    for (const r of joRecords) {
      if (selectedMonth !== 'ALL' && r.monthActivated !== selectedMonth) continue;
      if (!r.closingDate) continue;
      if (!map.has(r.closingDate)) {
        map.set(r.closingDate, {
          iso: r.closingDate,
          label: r.closingDateRaw || r.closingDate,
          total: 0,
          inhouse: 0,
          msa: 0,
        });
      }
    }

    for (const r of joRecords) {
      if (selectedMonth !== 'ALL' && r.monthActivated !== selectedMonth) continue;
      if (selectedProvince !== 'ALL' && r.province !== selectedProvince) continue;
      if (selectedVendorType !== 'ALL' && r.vendorType !== selectedVendorType) continue;
      if (selectedPackage !== 'ALL' && r.packageType !== selectedPackage) continue;
      if (!r.closingDate) continue;

      let entry = map.get(r.closingDate);
      if (!entry) {
        entry = {
          iso: r.closingDate,
          label: r.closingDateRaw || r.closingDate,
          total: 0,
          inhouse: 0,
          msa: 0,
        };
        map.set(r.closingDate, entry);
      }
      entry.total += 1;
      if (r.vendorType === 'INHOUSE') entry.inhouse += 1;
      else entry.msa += 1;
    }
    return Array.from(map.values()).sort((a, b) => b.iso.localeCompare(a.iso));
  }, [joRecords, selectedMonth, selectedProvince, selectedVendorType, selectedPackage]);

  // Records filtered by Month Activated and Activated by Date (Closing Date)
  const monthScopedRecords = useMemo(() => {
    return joRecords.filter((r) => {
      if (selectedMonth !== 'ALL' && r.monthActivated !== selectedMonth) return false;
      if (cutoffDate !== 'ALL' && r.closingDate !== cutoffDate) return false;
      return true;
    });
  }, [joRecords, selectedMonth, cutoffDate]);

  // Records additionally filtered by Vendor Type, Province, Package
  const filteredRecords = useMemo(() => {
    return monthScopedRecords.filter((r) => {
      if (selectedProvince !== 'ALL' && r.province !== selectedProvince) return false;
      if (selectedVendorType !== 'ALL' && r.vendorType !== selectedVendorType) return false;
      if (selectedPackage !== 'ALL' && r.packageType !== selectedPackage) return false;
      return true;
    });
  }, [monthScopedRecords, selectedProvince, selectedVendorType, selectedPackage]);

  // 2. Provincial & Overall MTD vs Target
  const provinceMtdScopeRecords = useMemo(() => {
    return monthScopedRecords.filter((r) => {
      if (selectedVendorType !== 'ALL' && r.vendorType !== selectedVendorType) return false;
      return true;
    });
  }, [monthScopedRecords, selectedVendorType]);

  const perfByProvince = useMemo(
    () => computeProvinceMtdVsTarget(provinceMtdScopeRecords, targets),
    [provinceMtdScopeRecords, targets]
  );

  // Full 3-province vendor breakdown for Generate Report (unfiltered by single province)
  const fullMonthVendorBreakdown = useMemo(
    () => computeVendorChannelBreakdown(monthScopedRecords),
    [monthScopedRecords]
  );

  // Full 3-province MTD vs Target for Generate Report (includes both Inhouse & MSA)
  const fullMonthPerfByProvince = useMemo(
    () => computeProvinceMtdVsTarget(monthScopedRecords, targets),
    [monthScopedRecords, targets]
  );

  // 3. INHOUSE vs MSA Vendor Channel Breakdown
  const vendorScopeRecords = useMemo(() => {
    return monthScopedRecords.filter((r) => {
      if (selectedProvince !== 'ALL' && r.province !== selectedProvince) return false;
      return true;
    });
  }, [monthScopedRecords, selectedProvince]);

  const vendorBreakdown = useMemo(
    () => computeVendorChannelBreakdown(vendorScopeRecords),
    [vendorScopeRecords]
  );

  // 4. SLI Partner Rankings
  const sliRankings = useMemo(() => {
    const computed = computeSliRankings(vendorScopeRecords);
    if (computed.length > 0) return computed;
    return sliTrackerRows;
  }, [vendorScopeRecords, sliTrackerRows]);

  const handleResetFilters = () => {
    setSelectedMonth(monthlyMatrix.monthsPresent[0] || 'November');
    setSelectedProvince('ALL');
    setSelectedVendorType('ALL');
    setSelectedPackage('ALL');
    setCutoffDate('ALL');
    showNotice('Filters reset to current reporting month.');
  };

  // Export filtered JO records to CSV
  const handleExportCsv = () => {
    const rows = filteredRecords.map((r) => ({
      'JO NUMBER': r.joNumber,
      STATEORPROVINCE: r.province,
      'MONTH ACTIVATED': r.monthActivated,
      PACKAGE: r.packageType,
      'VENDOR TYPE': r.vendorType,
      SLI: r.sli,
      MRC: r.mrc,
      'VAT EX MRC': r.vatExMrc,
      'CLOSING DATE': r.closingDateRaw || r.closingDate,
      SLA: r.sla,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ALMASOR_JO_ACTIVATED_${selectedMonth}_${selectedProvince}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showNotice(`Exported ${rows.length} JO records to CSV.`);
  };

  // Export filtered JO records + Summary & Targets to multi-tab XLSX
  const handleExportXlsx = () => {
    const wb = XLSX.utils.book_new();

    const joSheetRows = filteredRecords.map((r) => ({
      'JO NUMBER': r.joNumber,
      STATEORPROVINCE: r.province,
      'MONTH ACTIVATED': r.monthActivated,
      PACKAGE: r.packageType,
      'VENDOR TYPE': r.vendorType,
      SLI: r.sli,
      MRC: r.mrc,
      'VAT EX MRC': r.vatExMrc,
      'CLOSING DATE': r.closingDateRaw || r.closingDate,
      SLA: r.sla,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(joSheetRows), 'JO ACTIVATED');

    const mtdTargetRows = (['ALBAY', 'MASBATE', 'SORSOGON', 'OVERALL'] as const).map((key) => {
      const p = perfByProvince[key];
      return {
        TERRITORY: key,
        'FIBERX RUNNING': p.fiberXRunning,
        'FIBERX TARGET': p.fiberXTarget,
        'FIBERX %': `${p.fiberXPct.toFixed(2)}%`,
        'SME JOs': p.smeRunningJOs,
        'SME RUNNING MRC': p.smeRunningMrc,
        'SME TARGET': p.smeTarget,
        'SME %': `${p.smePct.toFixed(2)}%`,
        'BIDA RUNNING': p.bidaRunning,
        'BIDA TARGET': p.bidaTarget,
        'BIDA %': `${p.bidaPct.toFixed(2)}%`,
        'S2S RUNNING': p.s2sRunning,
        'S2S TARGET': p.s2sTarget,
        'S2S %': `${p.s2sPct.toFixed(2)}%`,
      };
    });
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(mtdTargetRows),
      'DAILY REPORT ALMASOR'
    );

    XLSX.writeFile(wb, `ALMASOR_Performance_Workbook_${selectedMonth}.xlsx`);
    showNotice('Exported multi-tab Excel workbook (.xlsx).');
  };

  // Import Excel (.xlsx) or CSV file
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const arrayBuf = await file.arrayBuffer();
      const wb = XLSX.read(arrayBuf, { type: 'array' });

      const joSheetName =
        wb.SheetNames.find((n) => n.toUpperCase().includes('JO ACTIVATED')) || wb.SheetNames[0];
      const ws = wb.Sheets[joSheetName];
      const rawRows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

      const parsedRecords: JORecord[] = [];
      let headerMap: Record<string, number> = {};

      for (let i = 0; i < rawRows.length; i++) {
        const row = rawRows[i];
        if (!row || row.length === 0) continue;

        const rowStr = row.map((c) => String(c || '').trim().toUpperCase());
        if (
          rowStr.includes('JO NUMBER') ||
          rowStr.includes('STATEORPROVINCE') ||
          rowStr.includes('PACKAGE')
        ) {
          rowStr.forEach((colName, cIdx) => {
            if (colName) headerMap[colName] = cIdx;
          });
          continue;
        }

        const getCol = (names: string[], exactIdx: number) => {
          for (const n of names) {
            if (headerMap[n] !== undefined) return row[headerMap[n]];
          }
          return row[exactIdx];
        };

        const joNum = String(getCol(['JO NUMBER', 'A'], 0) || '').trim();
        const provRaw = getCol(['STATEORPROVINCE', 'PROVINCE', 'G'], 6);
        const prov = normalizeProvince(provRaw);
        const pkgRaw = getCol(['PACKAGE', 'AC'], 28);
        const pkg = normalizePackage(pkgRaw);

        if (!joNum || !prov || !pkg) continue;

        const sli = String(getCol(['SLI', 'Q'], 16) || '').trim();
        const sliTypeRaw = getCol(['SLI TYPE', 'S'], 18);
        const vendor = String(getCol(['VENDOR', 'T'], 19) || sli || '').trim();
        const vendorTypeRaw = getCol(['VENDOR TYPE', 'U'], 20);
        const slaRaw = getCol(['SLA', 'Y'], 24);
        const monthRaw = getCol(['MONTH ACTIVATED', 'AA'], 26);
        const mrcRaw = getCol(['MRC', 'AE'], 30);
        const closeRaw = getCol(['CLOSING DATE', 'AF'], 31);
        const vatExRaw = getCol(['VAT EX MRC', 'AU'], 46);

        const { iso, rawFormatted } = parseDateToIso(closeRaw);
        const mrc = parseNumber(mrcRaw);
        const vatEx = parseNumber(vatExRaw) || Number((mrc * 0.88).toFixed(2));

        parsedRecords.push({
          id: `imp-${i}-${joNum}`,
          joNumber: joNum,
          province: prov,
          sli: sli || vendor || 'UNASSIGNED',
          sliType: normalizeVendorType(sliTypeRaw, vendorTypeRaw, sli),
          vendor: vendor || sli || 'UNASSIGNED',
          vendorType: normalizeVendorType(vendorTypeRaw, sliTypeRaw, vendor),
          sla: normalizeSlaBucket(slaRaw),
          monthActivated: normalizeMonthName(monthRaw, iso),
          packageType: pkg,
          rawPackage: String(pkgRaw || pkg),
          mrc,
          closingDate: iso,
          closingDateRaw: rawFormatted,
          vatExMrc: vatEx,
        });
      }

      if (parsedRecords.length > 0) {
        hasLoadedRecordsRef.current = true;
        setJoRecords(parsedRecords);
        setSourceName(`Imported: ${file.name}`);
        setLastSynced(new Date().toISOString());
        showNotice(`Imported ${parsedRecords.length} JO records from ${file.name}.`);

        try {
          const res = await fetch('/api/custom-records', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              joRecords: parsedRecords,
              sourceName: `Imported: ${file.name}`,
            }),
          });
          const ct = res.headers.get('content-type') || '';
          if (res.ok && ct.includes('application/json')) {
            const updated: LiveSheetPayload = await res.json();
            applyPayload(updated);
          }
        } catch {
          // Static deployment on Cloudflare Workers: client state is already updated
        }
      } else {
        showNotice('Could not find valid JO ACTIVATED rows in the uploaded file.');
      }
    } catch (err: any) {
      showNotice(`Import error: ${err.message}`);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const activePerf =
    selectedProvince === 'ALL' ? perfByProvince.OVERALL : perfByProvince[selectedProvince];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B111E] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* =====================================================================
          STRICT 3-ZONE TOP BAR CONTRACT
          [Zone 1: Brand Title] — [Zone 2: 5 Single-Line Nav Links] — [Zone 3: 1 Primary Action]
      ====================================================================== */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0B111E]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveNav('all');
          }}
          className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 font-display"
        >
          ALMASOR Performance Hub
        </a>

        {/* Zone 2: 5 clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
          <button
            type="button"
            onClick={() => setActiveNav('all')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeNav === 'all'
                ? 'border-teal-500 text-slate-900 dark:text-white font-semibold'
                : 'border-transparent hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            All Sections
          </button>
          <button
            type="button"
            onClick={() => setActiveNav('monthly_matrix')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeNav === 'monthly_matrix'
                ? 'border-teal-500 text-slate-900 dark:text-white font-semibold'
                : 'border-transparent hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Monthly Matrix
          </button>
          <button
            type="button"
            onClick={() => setActiveNav('province_runrate')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeNav === 'province_runrate'
                ? 'border-teal-500 text-slate-900 dark:text-white font-semibold'
                : 'border-transparent hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Targets &amp; Run Rate
          </button>
          <button
            type="button"
            onClick={() => setActiveNav('vendor_sli')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeNav === 'vendor_sli'
                ? 'border-teal-500 text-slate-900 dark:text-white font-semibold'
                : 'border-transparent hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Inhouse vs MSA
          </button>
          <button
            type="button"
            onClick={() => setActiveNav('jo_explorer')}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeNav === 'jo_explorer'
                ? 'border-teal-500 text-slate-900 dark:text-white font-semibold'
                : 'border-transparent hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            JO Activated Sheet
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action Button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => fetchLiveSheetData(true)}
            disabled={syncing}
            className="px-4 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-500 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {syncing ? 'Syncing Google Sheet...' : 'Sync Google Sheet'}
          </button>
        </div>
      </header>

      {/* =====================================================================
          WORKSPACE CONTROL BAR & EXECUTIVE KPI STRIP
      ====================================================================== */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-8 space-y-10">
        {/* Status Toast Notice */}
        {statusNotice && (
          <div className="bg-teal-500/10 border border-teal-500/30 text-teal-700 dark:text-teal-300 px-4 py-2.5 rounded-lg text-xs font-medium flex items-center justify-between">
            <span>{statusNotice}</span>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              className="text-xs underline ml-4 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Executive Context & Interactive Filter Controls */}
        <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                {sourceName} · {dailyBulletin.reportLabel}
                {lastSynced && (
                  <span>
                    {' '}
                    · Synced{' '}
                    {new Date(lastSynced).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-1">
                ALMASOR SLI DASHBOARD
              </h1>
            </div>

            {/* Utility Controls: Generate Report, Import Workbook, Reset, Theme Toggle */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsReportModalOpen(true)}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-teal-600 hover:bg-teal-500 text-white shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Generate Report</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import Excel / CSV</span>
              </button>

              <button
                type="button"
                onClick={handleResetFilters}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>

              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                aria-label="Toggle color theme"
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
            </div>
          </div>

          {/* 5 Interactive Filter Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* 1. Month Activated */}
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Month Activated
              </label>
              <select
                value={selectedMonth}
                onChange={(e) => {
                  setSelectedMonth(e.target.value);
                  setCutoffDate('ALL');
                }}
                className="w-full px-3 py-2 text-xs font-medium rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
              >
                {monthlyMatrix.monthsPresent.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
                <option value="ALL">All Months</option>
              </select>
            </div>

            {/* 2. Province */}
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Province
              </label>
              <select
                value={selectedProvince}
                onChange={(e) => setSelectedProvince(e.target.value as 'ALL' | Province)}
                className="w-full px-3 py-2 text-xs font-medium rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
              >
                <option value="ALL">All 3 Provinces (ALMASOR)</option>
                {PROVINCES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {/* 3. Vendor Type */}
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Vendor Type
              </label>
              <select
                value={selectedVendorType}
                onChange={(e) => setSelectedVendorType(e.target.value as 'ALL' | VendorType)}
                className="w-full px-3 py-2 text-xs font-medium rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
              >
                <option value="ALL">All Vendor Types (INHOUSE + MSA)</option>
                <option value="INHOUSE">INHOUSE Only</option>
                <option value="MSA">MSA Only</option>
              </select>
            </div>

            {/* 4. Package */}
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Package
              </label>
              <select
                value={selectedPackage}
                onChange={(e) => setSelectedPackage(e.target.value as 'ALL' | PackageType)}
                className="w-full px-3 py-2 text-xs font-medium rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
              >
                <option value="ALL">All Packages (FIBERX · SME · BIDA · S2S)</option>
                {PACKAGES.map((pkg) => (
                  <option key={pkg} value={pkg}>
                    {pkg}
                  </option>
                ))}
              </select>
            </div>

            {/* 5. Activated by Date (Daily) */}
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Activated by Date (Daily)
              </label>
              <select
                value={cutoffDate}
                onChange={(e) => setCutoffDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-medium rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-teal-500"
              >
                <option value="ALL">
                  All Dates in {selectedMonth === 'ALL' ? 'All Months' : selectedMonth} ({dailyDateOptions.length} Active Days)
                </option>
                {dailyDateOptions.map((d) => (
                  <option key={d.iso} value={d.iso}>
                    {d.label} — {formatCount(d.total)} Activated ({d.inhouse} Inhouse · {d.msa} MSA)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 4-Column Executive KPI Summary Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 pt-4 border-t border-slate-200 dark:divide-slate-800">
            <div className="py-2 sm:px-4 first:pl-0">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Activated JOs ({selectedProvince === 'ALL' ? 'ALMASOR' : selectedProvince}
                {cutoffDate !== 'ALL' ? ` · ${cutoffDate}` : ''})
              </div>
              <div className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                {formatCount(filteredRecords.length)}
              </div>
              <div className="text-xs font-mono tabular-nums text-teal-600 dark:text-teal-400 mt-1">
                Total MRC: {formatPeso(filteredRecords.reduce((s, r) => s + (r.mrc || 0), 0))}
              </div>
            </div>

            <div className="py-2 sm:px-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                FIBERX Running vs Target
              </div>
              <div className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                {formatCount(activePerf.fiberXRunning)}{' '}
                <span className="text-base font-normal text-slate-400">
                  / {formatCount(activePerf.fiberXTarget)}
                </span>
              </div>
              <div className="text-xs font-mono tabular-nums text-teal-600 dark:text-teal-400 mt-1">
                Achievement: {formatPct(activePerf.fiberXPct)} · Runrate: {formatCount(runRates.fiberXRunrateCount)} ({formatPct(runRates.fiberXRunratePct, 1)})
              </div>
            </div>

            <div className="py-2 sm:px-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                SME Running vs Target
              </div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                {formatPeso(activePerf.smeRunningMrc, 0)}{' '}
                <span className="text-sm font-normal text-slate-400">
                  / {formatPeso(activePerf.smeTarget, 0)}
                </span>
              </div>
              <div className="text-xs font-mono tabular-nums text-sky-600 dark:text-sky-400 mt-1">
                {formatCount(activePerf.smeRunningJOs)} JOs · {formatPct(activePerf.smePct)} · Runrate: {formatPct(runRates.smeRunratePct, 2)}
              </div>
            </div>

            <div className="py-2 sm:px-4 last:pr-0">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                INHOUSE vs MSA FIBERX
              </div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                {formatCount(vendorBreakdown.inhouseFiberX)} Inhouse{' '}
                <span className="text-slate-400">·</span> {formatCount(vendorBreakdown.msaFiberX)} MSA
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
                Share: {formatPct(vendorBreakdown.inhouseFiberXPct, 1)} Inhouse / {formatPct(vendorBreakdown.msaFiberXPct, 1)} MSA
              </div>
            </div>
          </div>

          {/* Activated Daily by Date Dropdown & Live Daily Breakdown Strip */}
          <DailyActivatedByDatePanel
            records={joRecords}
            selectedMonth={selectedMonth}
            selectedVendorType={selectedVendorType}
            selectedProvince={selectedProvince}
            selectedPackage={selectedPackage}
            activeDateFilter={cutoffDate}
            onSelectDateFilter={setCutoffDate}
          />
        </div>

        {loading ? (
          <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center space-y-3">
            <RefreshCw className="w-6 h-6 text-teal-500 animate-spin mx-auto" />
            <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Loading ALMASOR Sales &amp; Installation Data...
            </div>
          </div>
        ) : (
          <>
            {/* SECTION 1: FIBERX, SME, BIDA Count of all 3 Provinces by Month + Overall ALMASOR Monthly Targets right below */}
            {(activeNav === 'all' || activeNav === 'monthly_matrix') && (
              <MonthlyPackageMatrixSection
                matrix={monthlyMatrix}
                selectedMonth={selectedMonth}
                onSelectMonth={setSelectedMonth}
                overallPerf={perfByProvince.OVERALL}
                targets={targets}
              />
            )}

            {/* SECTION 2: Monthly Targets inside FIBERX, SME, BIDA, S2S */}
            {(activeNav === 'all' || activeNav === 'province_runrate') && (
              <PackageTargetsAndOverallSection
                perfByProvince={perfByProvince}
                targets={targets}
              />
            )}

            {/* SECTION 3: MTD vs Target by Province + 3-Province Run Rate Count & Percentage */}
            {(activeNav === 'all' || activeNav === 'province_runrate') && (
              <ProvinceMtdAndRunRateSection
                perfByProvince={perfByProvince}
                runRates={runRates}
              />
            )}

            {/* SECTION 4: Running Installed INHOUSE & MSA FIBERX + SLI Rankings */}
            {(activeNav === 'all' || activeNav === 'vendor_sli') && (
              <InhouseMsaVendorSection
                vendorBreakdown={vendorBreakdown}
                sliRankings={sliRankings}
                selectedMonth={selectedMonth}
                sliDailyPivot={sliDailyPivot}
              />
            )}

            {/* SECTION 5: Cumulative Trajectory, Daily SLI Bulletin & JO Activated Ledger */}
            {(activeNav === 'all' || activeNav === 'jo_explorer') && (
              <TrajectoryAndExplorerSection
                records={filteredRecords}
                overallPerf={perfByProvince.OVERALL}
                runRates={runRates}
                dailyBulletin={dailyBulletin}
                onExportCsv={handleExportCsv}
                onExportXlsx={handleExportXlsx}
              />
            )}
          </>
        )}
      </main>

      {/* Clean Editorial Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B111E] px-6 py-6 mt-12">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div>
            ALMASOR SLI DASHBOARD · Albay · Masbate · Sorsogon
          </div>
          <div className="font-mono tabular-nums">
            Total Activated Records: {formatCount(joRecords.length)} · Live Territory Analytics
          </div>
        </div>
      </footer>

      {/* Generate Report Modal: Activated to date per Province per Package, Inhouse & MSA, Running Target % */}
      <GenerateReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        selectedMonth={selectedMonth}
        cutoffDate={cutoffDate}
        reportLabel={dailyBulletin.reportLabel}
        perfByProvince={fullMonthPerfByProvince}
        fullVendorBreakdown={fullMonthVendorBreakdown}
        targets={targets}
      />
    </div>
  );
}
