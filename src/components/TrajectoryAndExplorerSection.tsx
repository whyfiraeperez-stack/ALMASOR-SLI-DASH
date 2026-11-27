import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Check, Copy, Download, Search } from 'lucide-react';
import { DailySliBulletin, JORecord, SummaryRunRateMetrics } from '../types';
import {
  ProvincePackagePerformance,
  computeDailyTrajectory,
  formatCount,
  formatPct,
  formatPeso,
} from '../utils/almasorEngine';

interface TrajectoryAndExplorerSectionProps {
  records: JORecord[];
  overallPerf: ProvincePackagePerformance;
  runRates: SummaryRunRateMetrics;
  dailyBulletin: DailySliBulletin;
  onExportCsv: () => void;
  onExportXlsx: () => void;
}

export const TrajectoryAndExplorerSection: React.FC<TrajectoryAndExplorerSectionProps> = ({
  records,
  overallPerf,
  runRates,
  dailyBulletin,
  onExportCsv,
  onExportXlsx,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [copiedReport, setCopiedReport] = useState(false);
  const pageSize = 20;

  const trajectoryData = useMemo(
    () => computeDailyTrajectory(records, overallPerf.fiberXTarget),
    [records, overallPerf.fiberXTarget]
  );

  // SLA breakdown
  const slaSummary = useMemo(() => {
    const buckets: Record<string, number> = {
      'within 24 hrs': 0,
      'within 48 hrs': 0,
      'within 3 days': 0,
      'within 5 days': 0,
      'beyond 5 days': 0,
    };
    for (const r of records) {
      const b = r.sla || 'within 24 hrs';
      buckets[b] = (buckets[b] || 0) + 1;
    }
    const total = records.length || 1;
    return Object.entries(buckets).map(([label, count]) => ({
      label,
      count,
      pct: (count / total) * 100,
    }));
  }, [records]);

  // Search filter for JO ACTIVATED explorer
  const searchedRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        r.joNumber.toLowerCase().includes(q) ||
        r.province.toLowerCase().includes(q) ||
        r.sli.toLowerCase().includes(q) ||
        r.vendorType.toLowerCase().includes(q) ||
        r.packageType.toLowerCase().includes(q) ||
        r.monthActivated.toLowerCase().includes(q) ||
        r.closingDateRaw.toLowerCase().includes(q)
    );
  }, [records, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(searchedRecords.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = searchedRecords.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleCopyBulletin = () => {
    const text = [
      `*${dailyBulletin.reportLabel}*`,
      ``,
      `*Daily Activations and FSOI*`,
      `Activated FIBERX Yesterday: ${dailyBulletin.fiberYesterday}`,
      `Activated FIBERX Today: ${dailyBulletin.fiberToday}`,
      `FSOI: ${dailyBulletin.fsoi}`,
      ``,
      `*OPEN JOs for Closing*`,
      `For Closeout: ${dailyBulletin.forCloseout}`,
      `For Activation: ${dailyBulletin.forActivation}`,
      ``,
      `*MTD Activations vs Target*`,
      `FIBERX: ${formatCount(overallPerf.fiberXRunning)} / ${formatCount(overallPerf.fiberXTarget)} (${formatPct(overallPerf.fiberXPct, 1)})`,
      `SME (VAT INC): ${formatPeso(overallPerf.smeRunningMrc, 0)} / ${formatPeso(overallPerf.smeTarget, 0)} (${formatPct(overallPerf.smePct, 1)})`,
      `SME (VAT EX): ${formatPeso(overallPerf.smeRunningVatEx, 0)} / ${formatPeso(overallPerf.smeTarget, 0)} (${formatPct(overallPerf.smeVatExPct, 1)})`,
      `BIDA: ${formatCount(overallPerf.bidaRunning)} / ${formatCount(overallPerf.bidaTarget)} (${formatPct(overallPerf.bidaPct, 1)})`,
      `S2S: ${formatCount(overallPerf.s2sRunning)} / ${formatCount(overallPerf.s2sTarget)} (${formatPct(overallPerf.s2sPct, 1)})`,
      ``,
      `*Runrate vs Target*`,
      `FIBERX: ${formatCount(runRates.fiberXRunrateCount)} / ${formatCount(overallPerf.fiberXTarget)} (${formatPct(runRates.fiberXRunratePct, 1)})`,
      `SME (VAT INC): ${formatPeso(runRates.smeRunrateCount, 0)} / ${formatPeso(overallPerf.smeTarget, 0)} (${formatPct(runRates.smeVatIncRunratePct, 1)})`,
      `SME (VAT EX): ${formatPeso(runRates.smeVatExRunrateCount, 0)} / ${formatPeso(overallPerf.smeTarget, 0)} (${formatPct(runRates.smeRunratePct, 2)})`,
      `BIDA: ${formatCount(runRates.bidaRunrateCount)} / ${formatCount(overallPerf.bidaTarget)} (${formatPct(runRates.bidaRunratePct, 1)})`,
      `S2S: ${formatCount(runRates.s2sRunrateCount)} / ${formatCount(overallPerf.s2sTarget)} (${formatPct(runRates.s2sRunratePct, 1)})`,
    ].join('\n');

    navigator.clipboard.writeText(text).then(() => {
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2500);
    });
  };

  return (
    <section id="section-explorer" className="space-y-8">
      {/* =====================================================================
          1. FIBERX CUMULATIVE TRAJECTORY VS TARGET & DAILY SLI BULLETIN
      ====================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Cumulative Trajectory Line Chart */}
        <div className="xl:col-span-2 bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs font-medium text-teal-600 dark:text-teal-400">
                  06. Cumulative Pacing
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  FIBERX Cumulative Running vs Target Trajectory
                </h3>
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                Running:{' '}
                <strong className="text-teal-600 dark:text-teal-400">
                  {formatCount(overallPerf.fiberXRunning)}
                </strong>{' '}
                · Target:{' '}
                <strong className="text-slate-900 dark:text-white">
                  {formatCount(overallPerf.fiberXTarget)}
                </strong>
              </div>
            </div>

            <div className="h-72 w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trajectoryData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} vertical={false} />
                  <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderColor: '#1E293B',
                      borderRadius: '0.5rem',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="cumulativeFiberX"
                    name="FIBERX Running (MTD)"
                    stroke="#14B8A6"
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="targetTrajectory"
                    name="Linear Target Pace"
                    stroke="#64748B"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* SLA Compliance Summary Bar */}
          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2.5">
              SLA Turnaround Distribution
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs font-mono tabular-nums">
              {slaSummary.map((s) => (
                <div
                  key={s.label}
                  className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800"
                >
                  <div className="font-sans text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {s.label}
                  </div>
                  <div className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                    {formatCount(s.count)}
                    <span className="text-xs font-normal text-teal-600 dark:text-teal-400 ml-1.5">
                      ({s.pct.toFixed(1)}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Daily SLI Bulletin Summary */}
        <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs text-teal-600 dark:text-teal-400 font-medium">
                  Operational Summary
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                  Daily SLI Dispatch Bulletin
                </h3>
              </div>
              <button
                type="button"
                onClick={handleCopyBulletin}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                {copiedReport ? <Check className="w-3.5 h-3.5 text-teal-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedReport ? 'Copied' : 'Copy Report'}</span>
              </button>
            </div>

            <div className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-3">
              {dailyBulletin.reportLabel}
            </div>

            {/* Daily Activations & FSOI */}
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2 text-xs font-mono tabular-nums">
              <div className="font-sans font-semibold text-slate-700 dark:text-slate-300">
                Daily Activations &amp; FSOI
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Activated FIBERX Yesterday:</span>
                <span className="font-bold text-slate-900 dark:text-white">{dailyBulletin.fiberYesterday}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Activated FIBERX Today:</span>
                <span className="font-bold text-teal-600 dark:text-teal-400">{dailyBulletin.fiberToday}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">FSOI / Open Closeout / Activation:</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {dailyBulletin.fsoi} / {dailyBulletin.forCloseout} / {dailyBulletin.forActivation}
                </span>
              </div>
            </div>

            {/* MTD Activations vs Target */}
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2 text-xs font-mono tabular-nums">
              <div className="font-sans font-semibold text-slate-700 dark:text-slate-300">
                MTD Activations vs Target
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">FIBERX:</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {formatCount(overallPerf.fiberXRunning)} / {formatCount(overallPerf.fiberXTarget)} ({formatPct(overallPerf.fiberXPct, 1)})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">SME (VAT INC):</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {formatPeso(overallPerf.smeRunningMrc, 0)} ({formatPct(overallPerf.smePct, 1)})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">SME (VAT EX):</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {formatPeso(overallPerf.smeRunningVatEx, 0)} ({formatPct(overallPerf.smeVatExPct, 1)})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">BIDA / S2S:</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {overallPerf.bidaRunning} ({formatPct(overallPerf.bidaPct, 1)}) · {overallPerf.s2sRunning} ({formatPct(overallPerf.s2sPct, 1)})
                </span>
              </div>
            </div>

            {/* Runrate vs Target */}
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2 text-xs font-mono tabular-nums">
              <div className="font-sans font-semibold text-slate-700 dark:text-slate-300">
                Runrate vs Target
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">FIBERX:</span>
                <span className="font-bold text-teal-600 dark:text-teal-400">
                  {formatCount(runRates.fiberXRunrateCount)} / {formatCount(overallPerf.fiberXTarget)} ({formatPct(runRates.fiberXRunratePct, 1)})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">SME VAT-Ex:</span>
                <span className="font-bold text-sky-600 dark:text-sky-400">
                  {formatPeso(runRates.smeVatExRunrateCount, 0)} ({formatPct(runRates.smeRunratePct, 2)})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">SME VAT-Inc:</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {formatPeso(runRates.smeRunrateCount, 0)} ({formatPct(runRates.smeVatIncRunratePct, 1)})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">BIDA · S2S:</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {runRates.bidaRunrateCount} ({formatPct(runRates.bidaRunratePct, 1)}) · {runRates.s2sRunrateCount} ({formatPct(runRates.s2sRunratePct, 1)})
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          2. JO ACTIVATED RAW DATA EXPLORER (WITH SEARCH & EXPORT)
      ====================================================================== */}
      <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-teal-600 dark:text-teal-400">
              07. Activated Job Orders Ledger
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              Activated Job Orders ({formatCount(searchedRecords.length)} Records)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search JO #, Province, SLI, Package..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-teal-500 w-64"
              />
            </div>

            <button
              type="button"
              onClick={onExportCsv}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={onExportXlsx}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-teal-600 text-white hover:bg-teal-500 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Excel (.xlsx)</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse whitespace-nowrap">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-semibold">JO Number</th>
                <th className="py-3 px-4 font-semibold">Province</th>
                <th className="py-3 px-4 font-semibold">Month Activated</th>
                <th className="py-3 px-4 font-semibold">Package</th>
                <th className="py-3 px-4 font-semibold">Vendor Type</th>
                <th className="py-3 px-4 font-semibold">SLI Partner</th>
                <th className="py-3 px-4 font-semibold text-right">MRC</th>
                <th className="py-3 px-4 font-semibold text-right">VAT-Ex MRC</th>
                <th className="py-3 px-4 font-semibold">Closing Date</th>
                <th className="py-3 px-4 font-semibold">SLA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 font-mono tabular-nums">
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center font-sans text-slate-500 dark:text-slate-400">
                    No matching JO records found for the current filters.
                  </td>
                </tr>
              ) : (
                pageRows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-white">
                      {r.joNumber}
                    </td>
                    <td className="py-2.5 px-4 font-sans font-semibold text-slate-800 dark:text-slate-200">
                      {r.province}
                    </td>
                    <td className="py-2.5 px-4 font-sans text-slate-600 dark:text-slate-300">
                      {r.monthActivated}
                    </td>
                    <td className="py-2.5 px-4 font-sans font-bold text-teal-600 dark:text-teal-400">
                      {r.packageType}
                    </td>
                    <td className="py-2.5 px-4 font-sans text-slate-600 dark:text-slate-300">
                      {r.vendorType}
                    </td>
                    <td className="py-2.5 px-4 font-sans text-slate-700 dark:text-slate-200">
                      {r.sli}
                    </td>
                    <td className="py-2.5 px-4 text-right">{formatPeso(r.mrc)}</td>
                    <td className="py-2.5 px-4 text-right text-slate-500 dark:text-slate-400">
                      {formatPeso(r.vatExMrc)}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                      {r.closingDateRaw || r.closingDate}
                    </td>
                    <td className="py-2.5 px-4 font-sans text-slate-500 dark:text-slate-400">
                      {r.sla}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="font-mono tabular-nums">
            Showing {searchedRecords.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}–
            {Math.min(currentPage * pageSize, searchedRecords.length)} of{' '}
            {formatCount(searchedRecords.length)} JO records
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Previous
            </button>
            <span className="font-mono tabular-nums">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
