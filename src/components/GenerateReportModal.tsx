import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  X,
} from 'lucide-react';
import {
  DailyReportTargetsMap,
  Province,
} from '../types';
import {
  PROVINCES,
  ProvincePackagePerformance,
  VendorChannelBreakdown,
  calcPct,
  formatCount,
  formatPct,
  formatPeso,
} from '../utils/almasorEngine';

interface GenerateReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedMonth: string;
  cutoffDate: string;
  reportLabel: string;
  perfByProvince: Record<Province | 'OVERALL', ProvincePackagePerformance>;
  fullVendorBreakdown: VendorChannelBreakdown;
  targets: DailyReportTargetsMap;
}

interface PackageReportRow {
  province: Province | 'OVERALL';
  packageLabel: 'FIBERX' | 'SME' | 'BIDA' | 'S2S';
  isCurrency: boolean;
  inhouseCount: number;
  inhouseMrc?: number;
  msaCount: number;
  msaMrc?: number;
  activatedCount: number;
  activatedMrc?: number;
  target: number;
  runningPct: number;
}

export const GenerateReportModal: React.FC<GenerateReportModalProps> = ({
  isOpen,
  onClose,
  selectedMonth,
  cutoffDate,
  reportLabel,
  perfByProvince,
  fullVendorBreakdown,
}) => {
  const [copied, setCopied] = useState(false);
  const [selectedTerritoryTab, setSelectedTerritoryTab] = useState<'ALL' | Province>('ALL');

  const dateSubtitle =
    cutoffDate === 'ALL'
      ? `${selectedMonth === 'ALL' ? 'All Months' : selectedMonth} (Month-to-Date)`
      : `${selectedMonth} (Up to ${cutoffDate})`;

  // Build structured rows for each Province + OVERALL across FIBERX, SME, BIDA, S2S
  const reportData = useMemo(() => {
    const buildForProvince = (prov: Province): PackageReportRow[] => {
      const pPerf = perfByProvince[prov];
      const vProv = fullVendorBreakdown.byProvince[prov];

      return [
        {
          province: prov,
          packageLabel: 'FIBERX',
          isCurrency: false,
          inhouseCount: vProv.inhouseFiberX,
          msaCount: vProv.msaFiberX,
          activatedCount: pPerf.fiberXRunning,
          target: pPerf.fiberXTarget,
          runningPct: pPerf.fiberXPct,
        },
        {
          province: prov,
          packageLabel: 'SME',
          isCurrency: true,
          inhouseCount: vProv.inhouseSmeJOs,
          inhouseMrc: vProv.inhouseSmeMrc,
          msaCount: vProv.msaSmeJOs,
          msaMrc: vProv.msaSmeMrc,
          activatedCount: pPerf.smeRunningJOs,
          activatedMrc: pPerf.smeRunningMrc,
          target: pPerf.smeTarget,
          runningPct: pPerf.smePct,
        },
        {
          province: prov,
          packageLabel: 'BIDA',
          isCurrency: false,
          inhouseCount: vProv.inhouseBida,
          msaCount: vProv.msaBida,
          activatedCount: pPerf.bidaRunning,
          target: pPerf.bidaTarget,
          runningPct: pPerf.bidaPct,
        },
        {
          province: prov,
          packageLabel: 'S2S',
          isCurrency: false,
          inhouseCount: vProv.inhouseS2S,
          msaCount: vProv.msaS2S,
          activatedCount: pPerf.s2sRunning,
          target: pPerf.s2sTarget,
          runningPct: pPerf.s2sPct,
        },
      ];
    };

    const oPerf = perfByProvince.OVERALL;
    const overallRows: PackageReportRow[] = [
      {
        province: 'OVERALL',
        packageLabel: 'FIBERX',
        isCurrency: false,
        inhouseCount: fullVendorBreakdown.inhouseFiberX,
        msaCount: fullVendorBreakdown.msaFiberX,
        activatedCount: oPerf.fiberXRunning,
        target: oPerf.fiberXTarget,
        runningPct: oPerf.fiberXPct,
      },
      {
        province: 'OVERALL',
        packageLabel: 'SME',
        isCurrency: true,
        inhouseCount: fullVendorBreakdown.inhouseSmeJOs,
        inhouseMrc: fullVendorBreakdown.inhouseSmeMrc,
        msaCount: fullVendorBreakdown.msaSmeJOs,
        msaMrc: fullVendorBreakdown.msaSmeMrc,
        activatedCount: oPerf.smeRunningJOs,
        activatedMrc: oPerf.smeRunningMrc,
        target: oPerf.smeTarget,
        runningPct: oPerf.smePct,
      },
      {
        province: 'OVERALL',
        packageLabel: 'BIDA',
        isCurrency: false,
        inhouseCount: fullVendorBreakdown.inhouseBida,
        msaCount: fullVendorBreakdown.msaBida,
        activatedCount: oPerf.bidaRunning,
        target: oPerf.bidaTarget,
        runningPct: oPerf.bidaPct,
      },
      {
        province: 'OVERALL',
        packageLabel: 'S2S',
        isCurrency: false,
        inhouseCount: fullVendorBreakdown.inhouseS2S,
        msaCount: fullVendorBreakdown.msaS2S,
        activatedCount: oPerf.s2sRunning,
        target: oPerf.s2sTarget,
        runningPct: oPerf.s2sPct,
      },
    ];

    return {
      ALBAY: buildForProvince('ALBAY'),
      MASBATE: buildForProvince('MASBATE'),
      SORSOGON: buildForProvince('SORSOGON'),
      OVERALL: overallRows,
    };
  }, [perfByProvince, fullVendorBreakdown]);

  // Province totals helper (Total Activated JOs, Inhouse JOs, MSA JOs, Overall JO Target Achievement %)
  const provinceTotals = useMemo(() => {
    const computeSummary = (key: Province | 'OVERALL') => {
      const rows = reportData[key];
      const pPerf = perfByProvince[key];
      const inhouseJOs = rows.reduce((acc, r) => acc + r.inhouseCount, 0);
      const msaJOs = rows.reduce((acc, r) => acc + r.msaCount, 0);
      const totalActivatedJOs = pPerf.totalJOs;
      const totalUnitTarget = pPerf.fiberXTarget + pPerf.bidaTarget + pPerf.s2sTarget;
      const totalUnitRunning = pPerf.fiberXRunning + pPerf.bidaRunning + pPerf.s2sRunning;
      const combinedUnitTargetPct = calcPct(totalUnitRunning, totalUnitTarget);

      return {
        inhouseJOs,
        msaJOs,
        totalActivatedJOs,
        totalMrc: pPerf.totalMrc,
        fiberXPct: pPerf.fiberXPct,
        smePct: pPerf.smePct,
        bidaPct: pPerf.bidaPct,
        s2sPct: pPerf.s2sPct,
        combinedUnitTargetPct,
      };
    };

    return {
      ALBAY: computeSummary('ALBAY'),
      MASBATE: computeSummary('MASBATE'),
      SORSOGON: computeSummary('SORSOGON'),
      OVERALL: computeSummary('OVERALL'),
    };
  }, [reportData, perfByProvince]);

  // Plain-text formatted executive bulletin for Copy-to-Clipboard
  const formattedBulletinText = useMemo(() => {
    const lines: string[] = [];
    lines.push('==================================================');
    lines.push('ALMASOR SLI DASHBOARD — ACTIVATED TO DATE REPORT');
    lines.push(`Period: ${dateSubtitle}`);
    if (reportLabel) lines.push(`${reportLabel}`);
    lines.push('==================================================');
    lines.push('');

    const sections: Array<{ key: Province | 'OVERALL'; title: string }> = [
      { key: 'ALBAY', title: '1. ALBAY PROVINCE' },
      { key: 'MASBATE', title: '2. MASBATE PROVINCE' },
      { key: 'SORSOGON', title: '3. SORSOGON PROVINCE' },
      { key: 'OVERALL', title: '4. OVERALL ALMASOR (3 PROVINCES COMBINED)' },
    ];

    for (const sec of sections) {
      const p = perfByProvince[sec.key];
      const rows = reportData[sec.key];
      const sum = provinceTotals[sec.key];

      lines.push(sec.title);
      lines.push(
        `• Total Activated to Date: ${formatCount(sum.totalActivatedJOs)} JOs (INHOUSE: ${formatCount(sum.inhouseJOs)} | MSA: ${formatCount(sum.msaJOs)})`
      );
      for (const r of rows) {
        if (r.isCurrency) {
          lines.push(
            `  - ${r.packageLabel}: Activated ${formatCount(r.activatedCount)} JOs / ${formatPeso(r.activatedMrc || 0)} | INHOUSE: ${formatCount(r.inhouseCount)} JOs (${formatPeso(r.inhouseMrc || 0)}) | MSA: ${formatCount(r.msaCount)} JOs (${formatPeso(r.msaMrc || 0)}) | Target: ${formatPeso(r.target)} | Running Target %: ${formatPct(r.runningPct)}`
          );
        } else {
          lines.push(
            `  - ${r.packageLabel}: Activated ${formatCount(r.activatedCount)} | INHOUSE: ${formatCount(r.inhouseCount)} | MSA: ${formatCount(r.msaCount)} | Target: ${formatCount(r.target)} | Running Target %: ${formatPct(r.runningPct)}`
          );
        }
      }
      lines.push(
        `  >> Running Target % Summary (${sec.key}): FIBERX ${formatPct(p.fiberXPct)} | SME ${formatPct(p.smePct)} | BIDA ${formatPct(p.bidaPct)} | S2S ${formatPct(p.s2sPct)}`
      );
      lines.push('');
    }

    return lines.join('\n');
  }, [dateSubtitle, reportLabel, perfByProvince, reportData, provinceTotals]);

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(formattedBulletinText);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      // Fallback copy
      const ta = document.createElement('textarea');
      ta.value = formattedBulletinText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const buildFlatExportRows = () => {
    const keys: Array<Province | 'OVERALL'> = ['ALBAY', 'MASBATE', 'SORSOGON', 'OVERALL'];
    const flat: Array<Record<string, string | number>> = [];

    for (const k of keys) {
      for (const r of reportData[k]) {
        flat.push({
          PROVINCE: k === 'OVERALL' ? 'OVERALL ALMASOR' : k,
          PACKAGE: r.packageLabel,
          'INHOUSE ACTIVATED (JOs)': r.inhouseCount,
          'INHOUSE MRC': r.isCurrency ? Number((r.inhouseMrc || 0).toFixed(2)) : '',
          'MSA ACTIVATED (JOs)': r.msaCount,
          'MSA MRC': r.isCurrency ? Number((r.msaMrc || 0).toFixed(2)) : '',
          'TOTAL ACTIVATED TO DATE (JOs)': r.activatedCount,
          'TOTAL ACTIVATED MRC': r.isCurrency ? Number((r.activatedMrc || 0).toFixed(2)) : '',
          'MONTHLY TARGET': r.isCurrency ? Number(r.target.toFixed(2)) : r.target,
          'RUNNING TARGET %': `${r.runningPct.toFixed(2)}%`,
        });
      }
    }
    return flat;
  };

  const handleExportReportCsv = () => {
    const flat = buildFlatExportRows();
    const ws = XLSX.utils.json_to_sheet(flat);
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ALMASOR_SLI_Report_${selectedMonth}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportReportXlsx = () => {
    const wb = XLSX.utils.book_new();
    const flat = buildFlatExportRows();
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(flat),
      'ACTIVATED REPORT'
    );
    XLSX.writeFile(wb, `ALMASOR_SLI_Activated_Report_${selectedMonth}.xlsx`);
  };

  if (!isOpen) return null;

  const visibleProvinces: Array<Province | 'OVERALL'> =
    selectedTerritoryTab === 'ALL'
      ? ['ALBAY', 'MASBATE', 'SORSOGON', 'OVERALL']
      : [selectedTerritoryTab, 'OVERALL'];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-6xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/70 dark:bg-slate-900/60">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
              Generated Executive Performance Report · {dateSubtitle}
            </div>
            <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-0.5">
              ALMASOR SLI DASHBOARD — Activated to Date Report
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Activated to date per Province per Package, Inhouse &amp; MSA breakdown, and Running Target Percentage per Province
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyText}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-teal-600 hover:bg-teal-500 text-white transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied Report!' : 'Copy Report Text'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportReportCsv}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={handleExportReportXlsx}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-500" />
              <span>Excel (.xlsx)</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close report modal"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Report Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Top Summary Strip: Running Target Percentage & Activated Counts by Province */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(['ALBAY', 'MASBATE', 'SORSOGON', 'OVERALL'] as const).map((key) => {
              const p = perfByProvince[key];
              const s = provinceTotals[key];
              const isOverall = key === 'OVERALL';

              return (
                <div
                  key={key}
                  className={`rounded-xl p-4 border ${
                    isOverall
                      ? 'bg-teal-500/10 border-teal-500/40'
                      : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                      {isOverall ? 'OVERALL ALMASOR' : key}
                    </span>
                    <span className="text-xs font-mono tabular-nums font-bold text-teal-600 dark:text-teal-400">
                      {formatCount(s.totalActivatedJOs)} Activated
                    </span>
                  </div>

                  {/* Inhouse vs MSA Split */}
                  <div className="mt-2 flex items-center justify-between text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 pb-2.5 border-b border-slate-200 dark:border-slate-800">
                    <span>Inhouse: <strong className="text-teal-600 dark:text-teal-400">{formatCount(s.inhouseJOs)}</strong></span>
                    <span>MSA: <strong className="text-sky-600 dark:text-sky-400">{formatCount(s.msaJOs)}</strong></span>
                  </div>

                  {/* Running Target Percentage per Package in this Province */}
                  <div className="mt-2.5 space-y-1.5 text-xs">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Running Target Percentage
                    </div>
                    <div className="flex items-center justify-between font-mono tabular-nums">
                      <span className="text-slate-600 dark:text-slate-400">FIBERX ({formatCount(p.fiberXRunning)}/{formatCount(p.fiberXTarget)})</span>
                      <span className="font-bold text-teal-600 dark:text-teal-400">{formatPct(p.fiberXPct)}</span>
                    </div>
                    <div className="flex items-center justify-between font-mono tabular-nums">
                      <span className="text-slate-600 dark:text-slate-400">SME ({formatCount(p.smeRunningJOs)} JOs)</span>
                      <span className="font-bold text-sky-600 dark:text-sky-400">{formatPct(p.smePct)}</span>
                    </div>
                    <div className="flex items-center justify-between font-mono tabular-nums">
                      <span className="text-slate-600 dark:text-slate-400">BIDA ({formatCount(p.bidaRunning)}/{formatCount(p.bidaTarget)})</span>
                      <span className="font-bold text-amber-600 dark:text-amber-400">{formatPct(p.bidaPct)}</span>
                    </div>
                    <div className="flex items-center justify-between font-mono tabular-nums">
                      <span className="text-slate-600 dark:text-slate-400">S2S ({formatCount(p.s2sRunning)}/{formatCount(p.s2sTarget)})</span>
                      <span className="font-bold text-slate-600 dark:text-slate-400">{formatPct(p.s2sPct)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Province Filter Tabs for Detailed Report Table */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              Activated to Date per Province · per Package · Inhouse &amp; MSA · Running Target %
            </div>
            <div className="flex items-center gap-1.5">
              {(['ALL', ...PROVINCES] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSelectedTerritoryTab(tab)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    selectedTerritoryTab === tab
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-teal-500/50'
                  }`}
                >
                  {tab === 'ALL' ? 'All Provinces' : tab}
                </button>
              ))}
            </div>
          </div>

          {/* Detailed Province × Package × Inhouse/MSA × Target × Running % Table */}
          <div className="space-y-5">
            {visibleProvinces.map((territoryKey) => {
              const rows = reportData[territoryKey];
              const pSummary = provinceTotals[territoryKey];
              const pPerf = perfByProvince[territoryKey];
              const isOverall = territoryKey === 'OVERALL';

              return (
                <div
                  key={territoryKey}
                  className={`rounded-xl border overflow-hidden ${
                    isOverall
                      ? 'border-teal-500/40 bg-teal-500/5'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111A2E]'
                  }`}
                >
                  <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900/50">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
                        {isOverall ? 'OVERALL ALMASOR (3 Provinces Combined)' : `${territoryKey} Province`}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        Total Activated: <strong className="text-slate-900 dark:text-white">{formatCount(pSummary.totalActivatedJOs)} JOs</strong> ({formatPeso(pSummary.totalMrc)})
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
                      <span>
                        INHOUSE: <strong className="text-teal-600 dark:text-teal-400">{formatCount(pSummary.inhouseJOs)}</strong>
                      </span>
                      <span>
                        MSA: <strong className="text-sky-600 dark:text-sky-400">{formatCount(pSummary.msaJOs)}</strong>
                      </span>
                      <span>
                        FIBERX Target %: <strong className="text-teal-600 dark:text-teal-400">{formatPct(pPerf.fiberXPct)}</strong>
                      </span>
                      <span>
                        SME Target %: <strong className="text-sky-600 dark:text-sky-400">{formatPct(pPerf.smePct)}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          <th className="py-2.5 px-4">Package</th>
                          <th className="py-2.5 px-4 text-right">Inhouse Activated</th>
                          <th className="py-2.5 px-4 text-right">MSA Activated</th>
                          <th className="py-2.5 px-4 text-right">Total Activated to Date</th>
                          <th className="py-2.5 px-4 text-right">Monthly Target</th>
                          <th className="py-2.5 px-4 text-right">Running Target %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 text-sm">
                        {rows.map((r) => (
                          <tr
                            key={`${territoryKey}-${r.packageLabel}`}
                            className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                          >
                            <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                              {r.packageLabel}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-teal-600 dark:text-teal-400 font-semibold">
                              {r.isCurrency ? (
                                <div>
                                  <div>{formatCount(r.inhouseCount)} JOs</div>
                                  <div className="text-xs text-slate-500 dark:text-slate-400">
                                    {formatPeso(r.inhouseMrc || 0)}
                                  </div>
                                </div>
                              ) : (
                                formatCount(r.inhouseCount)
                              )}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-sky-600 dark:text-sky-400 font-semibold">
                              {r.isCurrency ? (
                                <div>
                                  <div>{formatCount(r.msaCount)} JOs</div>
                                  <div className="text-xs text-slate-500 dark:text-slate-400">
                                    {formatPeso(r.msaMrc || 0)}
                                  </div>
                                </div>
                              ) : (
                                formatCount(r.msaCount)
                              )}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums font-extrabold text-slate-900 dark:text-white">
                              {r.isCurrency ? (
                                <div>
                                  <div>{formatCount(r.activatedCount)} JOs</div>
                                  <div className="text-xs text-sky-600 dark:text-sky-400">
                                    {formatPeso(r.activatedMrc || 0)}
                                  </div>
                                </div>
                              ) : (
                                formatCount(r.activatedCount)
                              )}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                              {r.isCurrency ? formatPeso(r.target) : formatCount(r.target)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums">
                              <div className="inline-flex flex-col items-end gap-1 w-28">
                                <span
                                  className={`font-extrabold ${
                                    r.runningPct >= 100
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : r.runningPct >= 60
                                      ? 'text-teal-600 dark:text-teal-400'
                                      : 'text-amber-600 dark:text-amber-400'
                                  }`}
                                >
                                  {formatPct(r.runningPct)}
                                </span>
                                <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-teal-500 rounded-full"
                                    style={{ width: `${Math.min(100, r.runningPct)}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Copyable Text Summary Preview */}
          <div className="bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <FileText className="w-3.5 h-3.5 text-teal-500" />
                <span>Formatted Text Report Preview (Ready to Paste)</span>
              </div>
              <button
                type="button"
                onClick={handleCopyText}
                className="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
              >
                {copied ? 'Copied!' : 'Copy to Clipboard'}
              </button>
            </div>
            <pre className="text-xs font-mono text-slate-700 dark:text-slate-300 whitespace-pre-wrap overflow-x-auto max-h-56 p-3 rounded-lg bg-white dark:bg-[#0B111E] border border-slate-200 dark:border-slate-800">
              {formattedBulletinText}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
