import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DailyReportTargetsMap, PackageType, Province } from '../types';
import {
  MONTHS_ORDER,
  PROVINCES,
  ProvincePackageMonthMatrix,
  ProvincePackagePerformance,
  formatCount,
  formatPct,
  formatPeso,
} from '../utils/almasorEngine';

interface MonthlyPackageMatrixSectionProps {
  matrix: ProvincePackageMonthMatrix;
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  overallPerf: ProvincePackagePerformance;
  targets: DailyReportTargetsMap;
}

export const MonthlyPackageMatrixSection: React.FC<MonthlyPackageMatrixSectionProps> = ({
  matrix,
  selectedMonth,
  onSelectMonth,
  overallPerf,
  targets,
}) => {
  const [matrixMode, setMatrixMode] = useState<'active_month' | 'twelve_month'>('active_month');
  const [chartPackage, setChartPackage] = useState<PackageType>('FIBERX');
  const [hoveredBarInfo, setHoveredBarInfo] = useState<{
    province: string;
    packageLabel: string;
    count: number;
    mrc?: number;
    color: string;
    x?: number;
    y?: number;
  } | null>(null);

  const bucketKey =
    selectedMonth === 'ALL' ? 'ALL_MONTHS' : selectedMonth || matrix.monthsPresent[0] || 'November';
  const activeBucket =
    matrix.byMonthAndProvince[bucketKey] ||
    matrix.byMonthAndProvince[matrix.monthsPresent[0]] ||
    matrix.byMonthAndProvince['ALL_MONTHS'];

  const chartData = PROVINCES.map((prov: Province) => {
    const cell = activeBucket?.[prov];
    return {
      province: prov,
      FIBERX: cell?.FIBERX || 0,
      SME: cell?.SME || 0,
      SME_MRC: Math.round(cell?.SME_MRC || 0),
      BIDA: cell?.BIDA || 0,
      S2S: cell?.S2S || 0,
    };
  });

  return (
    <section id="section-monthly-matrix" className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="text-xs font-medium text-teal-600 dark:text-teal-400">
            01. Monthly Package Summary
          </div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            FIBERX, SME &amp; BIDA Count Across All 3 Provinces by Month
          </h2>
        </div>

        {/* Interactive View Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
            {matrix.monthsPresent.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onSelectMonth(m)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedMonth === m
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {m}
              </button>
            ))}
            {matrix.monthsPresent.length > 1 && (
              <button
                type="button"
                onClick={() => onSelectMonth('ALL')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedMonth === 'ALL'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All Months
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setMatrixMode('active_month')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                matrixMode === 'active_month'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              3-Package Province Breakdown
            </button>
            <button
              type="button"
              onClick={() => setMatrixMode('twelve_month')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                matrixMode === 'twelve_month'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              12-Month Calendar Grid
            </button>
          </div>
        </div>
      </div>

      {matrixMode === 'active_month' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 1. FIBERX OF ALL 3 PROVINCES BY MONTH */}
          <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Residential Broadband
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    FIBERX Installed by Province
                  </h3>
                </div>
                <span className="text-xs font-mono text-teal-600 dark:text-teal-400">
                  {selectedMonth === 'ALL' ? 'All Months' : selectedMonth}
                </span>
              </div>

              <div className="mt-4 pb-4 border-b border-slate-100 dark:border-slate-800/80 flex items-baseline justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Total 3-Province FIBERX JOs
                </span>
                <span className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatCount(activeBucket?.TOTAL.FIBERX || 0)}
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800/70 mt-2">
                {PROVINCES.map((prov) => {
                  const count = activeBucket?.[prov]?.FIBERX || 0;
                  const total = activeBucket?.TOTAL.FIBERX || 1;
                  const share = total > 0 ? (count / total) * 100 : 0;
                  return (
                    <div key={prov} className="py-3 flex items-center justify-between text-sm">
                      <div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {prov}
                        </span>
                        <span className="text-xs text-slate-400 dark:text-slate-500 ml-2 font-mono tabular-nums">
                          · {share.toFixed(1)}% share
                        </span>
                      </div>
                      <span className="font-mono tabular-nums font-bold text-base text-slate-900 dark:text-white">
                        {formatCount(count)} JOs
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2. SME OF ALL 3 PROVINCES BY MONTH */}
          <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Enterprise &amp; Commercial
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    SME Installed by Province
                  </h3>
                </div>
                <span className="text-xs font-mono text-teal-600 dark:text-teal-400">
                  {selectedMonth === 'ALL' ? 'All Months' : selectedMonth}
                </span>
              </div>

              <div className="mt-4 pb-4 border-b border-slate-100 dark:border-slate-800/80 flex items-baseline justify-between">
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    Total 3-Province SME JOs &amp; MRC
                  </span>
                  <span className="text-xs font-mono tabular-nums text-teal-600 dark:text-teal-400">
                    MRC: {formatPeso(activeBucket?.TOTAL.SME_MRC || 0)} · VAT-Ex: {formatPeso(activeBucket?.TOTAL.SME_VAT_EX || 0)}
                  </span>
                </div>
                <span className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatCount(activeBucket?.TOTAL.SME || 0)} JOs
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800/70 mt-2">
                {PROVINCES.map((prov) => {
                  const count = activeBucket?.[prov]?.SME || 0;
                  const mrc = activeBucket?.[prov]?.SME_MRC || 0;
                  return (
                    <div key={prov} className="py-3 flex items-center justify-between text-sm">
                      <div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {prov}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 ml-2 font-mono tabular-nums">
                          · {formatPeso(mrc)} MRC
                        </span>
                      </div>
                      <span className="font-mono tabular-nums font-bold text-base text-slate-900 dark:text-white">
                        {formatCount(count)} JOs
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. BIDA (& S2S) OF ALL 3 PROVINCES BY MONTH */}
          <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800/80">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    BIDA Fiber &amp; Prepaid
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    BIDA Installed by Province
                  </h3>
                </div>
                <span className="text-xs font-mono text-teal-600 dark:text-teal-400">
                  {selectedMonth === 'ALL' ? 'All Months' : selectedMonth}
                </span>
              </div>

              <div className="mt-4 pb-4 border-b border-slate-100 dark:border-slate-800/80 flex items-baseline justify-between">
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    Total 3-Province BIDA JOs
                  </span>
                  <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500">
                    S2S Installed: {formatCount(activeBucket?.TOTAL.S2S || 0)} JOs
                  </span>
                </div>
                <span className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatCount(activeBucket?.TOTAL.BIDA || 0)} JOs
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800/70 mt-2">
                {PROVINCES.map((prov) => {
                  const count = activeBucket?.[prov]?.BIDA || 0;
                  const s2sCount = activeBucket?.[prov]?.S2S || 0;
                  return (
                    <div key={prov} className="py-3 flex items-center justify-between text-sm">
                      <div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {prov}
                        </span>
                        <span className="text-xs text-slate-400 dark:text-slate-500 ml-2 font-mono tabular-nums">
                          · S2S: {formatCount(s2sCount)}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums font-bold text-base text-slate-900 dark:text-white">
                        {formatCount(count)} JOs
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* 12-Month × 3-Province Complete Matrix Table */
        <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Complete Monthly Package Count Matrix by Province
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Dynamically counts FIBERX, SME, and BIDA JOs across Albay, Masbate, and Sorsogon by month
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
              {(['FIBERX', 'SME', 'BIDA'] as PackageType[]).map((pkg) => (
                <button
                  key={pkg}
                  type="button"
                  onClick={() => setChartPackage(pkg)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    chartPackage === pkg
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {pkg}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-semibold">Month Activated</th>
                  <th className="py-3 px-4 font-semibold text-right">ALBAY {chartPackage}</th>
                  <th className="py-3 px-4 font-semibold text-right">MASBATE {chartPackage}</th>
                  <th className="py-3 px-4 font-semibold text-right">SORSOGON {chartPackage}</th>
                  <th className="py-3 px-4 font-semibold text-right text-teal-600 dark:text-teal-400">
                    3-Province Total {chartPackage}
                  </th>
                  {chartPackage === 'SME' && (
                    <th className="py-3 px-4 font-semibold text-right">SME Total MRC</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70 font-mono tabular-nums">
                {MONTHS_ORDER.map((m) => {
                  const rowBucket = matrix.byMonthAndProvince[m];
                  const albayVal = rowBucket?.ALBAY?.[chartPackage] || 0;
                  const masbateVal = rowBucket?.MASBATE?.[chartPackage] || 0;
                  const sorsogonVal = rowBucket?.SORSOGON?.[chartPackage] || 0;
                  const totalVal = rowBucket?.TOTAL?.[chartPackage] || 0;
                  const smeMrcVal = rowBucket?.TOTAL?.SME_MRC || 0;
                  const isPresent = matrix.monthsPresent.includes(m);

                  return (
                    <tr
                      key={m}
                      className={
                        isPresent
                          ? 'bg-teal-500/5 dark:bg-teal-500/10 font-semibold text-slate-900 dark:text-white'
                          : 'text-slate-400 dark:text-slate-600'
                      }
                    >
                      <td className="py-2.5 px-4 font-sans">
                        <span>{m}</span>
                        {isPresent && (
                          <span className="ml-2 text-xs text-teal-600 dark:text-teal-400">
                            · Active
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right">{formatCount(albayVal)}</td>
                      <td className="py-2.5 px-4 text-right">{formatCount(masbateVal)}</td>
                      <td className="py-2.5 px-4 text-right">{formatCount(sorsogonVal)}</td>
                      <td className="py-2.5 px-4 text-right font-bold text-teal-600 dark:text-teal-400">
                        {formatCount(totalVal)}
                      </td>
                      {chartPackage === 'SME' && (
                        <td className="py-2.5 px-4 text-right">{formatPeso(smeMrcVal)}</td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
          OVERALL ALMASOR MONTHLY TARGETS (PLACED DIRECTLY BELOW FIBERX, SME & BIDA COUNT)
          With Running MTD made much more prominent and visible (Photo 3 request)
      ====================================================================== */}
      <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="text-xs font-medium text-teal-600 dark:text-teal-400">
              Combined Territory Target &amp; Month-to-Date Achievement
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              Overall ALMASOR Monthly Targets (Combined Albay, Masbate &amp; Sorsogon)
            </h3>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 pt-5">
          {/* 1. FIBERX OVERALL TARGET & PROMINENT RUNNING MTD */}
          <div className="py-3 sm:px-5 first:pl-0 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-wide text-slate-600 dark:text-slate-300">
                FIBERX
              </span>
              <span className="text-base font-extrabold font-mono tabular-nums text-teal-600 dark:text-teal-400">
                {formatPct(overallPerf.fiberXPct)}
              </span>
            </div>

            {/* High-visibility Running MTD Block */}
            <div className="p-3.5 rounded-lg bg-teal-500/10 dark:bg-teal-500/15 border border-teal-500/30">
              <div className="text-xs font-semibold text-teal-700 dark:text-teal-300">
                RUNNING MTD
              </div>
              <div className="text-3xl font-extrabold font-mono tabular-nums text-teal-600 dark:text-teal-300 mt-0.5">
                {formatCount(overallPerf.fiberXRunning)}
                <span className="text-sm font-semibold ml-1.5">JOs</span>
              </div>
            </div>

            <div className="flex items-baseline justify-between pt-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Overall Target
              </span>
              <span className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {formatCount(targets.OVERALL.fiberX)}
              </span>
            </div>

            <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-500 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, overallPerf.fiberXPct)}%` }}
              />
            </div>
          </div>

          {/* 2. SME OVERALL TARGET & PROMINENT RUNNING MTD */}
          <div className="py-3 sm:px-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-wide text-slate-600 dark:text-slate-300">
                SME ({formatCount(overallPerf.smeRunningJOs)} JOs)
              </span>
              <span className="text-base font-extrabold font-mono tabular-nums text-sky-600 dark:text-sky-400">
                {formatPct(overallPerf.smePct)}
              </span>
            </div>

            {/* High-visibility Running MTD Block */}
            <div className="p-3.5 rounded-lg bg-sky-500/10 dark:bg-sky-500/15 border border-sky-500/30">
              <div className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                RUNNING MTD
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums text-sky-600 dark:text-sky-300 mt-0.5">
                {formatPeso(overallPerf.smeRunningMrc)}
              </div>
            </div>

            <div className="flex items-baseline justify-between pt-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Overall Target
              </span>
              <span className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {formatPeso(targets.OVERALL.sme)}
              </span>
            </div>

            <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-500 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, overallPerf.smePct)}%` }}
              />
            </div>
          </div>

          {/* 3. BIDA OVERALL TARGET & PROMINENT RUNNING MTD */}
          <div className="py-3 sm:px-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-wide text-slate-600 dark:text-slate-300">
                BIDA
              </span>
              <span className="text-base font-extrabold font-mono tabular-nums text-amber-600 dark:text-amber-400">
                {formatPct(overallPerf.bidaPct)}
              </span>
            </div>

            {/* High-visibility Running MTD Block */}
            <div className="p-3.5 rounded-lg bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/30">
              <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                RUNNING MTD
              </div>
              <div className="text-3xl font-extrabold font-mono tabular-nums text-amber-600 dark:text-amber-300 mt-0.5">
                {formatCount(overallPerf.bidaRunning)}
                <span className="text-sm font-semibold ml-1.5">JOs</span>
              </div>
            </div>

            <div className="flex items-baseline justify-between pt-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Overall Target
              </span>
              <span className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {formatCount(targets.OVERALL.bida)}
              </span>
            </div>

            <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, overallPerf.bidaPct)}%` }}
              />
            </div>
          </div>

          {/* 4. S2S OVERALL TARGET & PROMINENT RUNNING MTD */}
          <div className="py-3 sm:px-5 last:pr-0 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-wide text-slate-600 dark:text-slate-300">
                S2S
              </span>
              <span className="text-base font-extrabold font-mono tabular-nums text-slate-600 dark:text-slate-300">
                {formatPct(overallPerf.s2sPct)}
              </span>
            </div>

            {/* High-visibility Running MTD Block */}
            <div className="p-3.5 rounded-lg bg-slate-500/10 dark:bg-slate-800/80 border border-slate-400/30 dark:border-slate-700">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                RUNNING MTD
              </div>
              <div className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                {formatCount(overallPerf.s2sRunning)}
                <span className="text-sm font-semibold ml-1.5">JOs</span>
              </div>
            </div>

            <div className="flex items-baseline justify-between pt-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Overall Target
              </span>
              <span className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {formatCount(targets.OVERALL.s2s)}
              </span>
            </div>

            <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-slate-500 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, overallPerf.s2sPct)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          COMPARATIVE PROVINCE × PACKAGE BAR CHART
          With visible count labels & cursor-following interactive count badge (Photo 2 request)
      ====================================================================== */}
      <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 relative">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Provincial Package Distribution ({selectedMonth === 'ALL' ? 'All Months' : selectedMonth})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Point cursor at any bar to inspect live package count across Albay, Masbate, and Sorsogon
            </p>
          </div>
          <div className="flex items-center gap-4 flex-wrap">
            {hoveredBarInfo && (
              <div className="px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 border border-teal-500/40 text-white text-xs font-mono tabular-nums flex items-center gap-2 shadow-md transition-all">
                <span className="font-sans font-bold text-teal-400">
                  {hoveredBarInfo.province} · {hoveredBarInfo.packageLabel}:
                </span>
                <span className="text-base font-extrabold">{formatCount(hoveredBarInfo.count)} JOs</span>
                {hoveredBarInfo.mrc !== undefined && hoveredBarInfo.mrc > 0 && (
                  <span className="text-sky-400">({formatPeso(hoveredBarInfo.mrc)})</span>
                )}
              </div>
            )}
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              Total Activated JOs:{' '}
              <strong className="text-slate-900 dark:text-white">
                {formatCount(activeBucket?.TOTAL.TOTAL_JOS || 0)}
              </strong>{' '}
              · Total MRC:{' '}
              <strong className="text-teal-600 dark:text-teal-400">
                {formatPeso(activeBucket?.TOTAL.TOTAL_MRC || 0)}
              </strong>
            </div>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 28, right: 20, left: 0, bottom: 5 }}
              onMouseLeave={() => setHoveredBarInfo(null)}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} vertical={false} />
              <XAxis dataKey="province" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} />
              <Tooltip
                cursor={{ fill: 'rgba(20, 184, 166, 0.08)' }}
                allowEscapeViewBox={{ x: false, y: true }}
                content={({ active, payload, label }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  return (
                    <div className="bg-slate-950/95 border border-teal-500/40 rounded-xl px-4 py-3 shadow-xl text-xs font-mono tabular-nums space-y-1.5 pointer-events-none">
                      <div className="font-sans font-extrabold text-sm text-white border-b border-slate-800 pb-1.5">
                        {label}
                      </div>
                      {payload.map((entry: any) => (
                        <div key={entry.dataKey} className="flex items-center justify-between gap-6">
                          <span style={{ color: entry.color }} className="font-sans font-semibold">
                            {entry.name}
                          </span>
                          <span className="text-base font-extrabold text-white">
                            {formatCount(Number(entry.value) || 0)} JOs
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar
                dataKey="FIBERX"
                name="FIBERX (JOs)"
                fill="#14B8A6"
                radius={[5, 5, 0, 0]}
                onMouseMove={(data: any) =>
                  setHoveredBarInfo({
                    province: data?.province || '',
                    packageLabel: 'FIBERX',
                    count: data?.FIBERX || 0,
                    color: '#14B8A6',
                  })
                }
              >
                <LabelList
                  dataKey="FIBERX"
                  position="top"
                  fill="#2DD4BF"
                  fontSize={13}
                  fontWeight={800}
                  formatter={(v: any) => formatCount(Number(v) || 0)}
                />
              </Bar>
              <Bar
                dataKey="SME"
                name="SME (JOs)"
                fill="#38BDF8"
                radius={[5, 5, 0, 0]}
                onMouseMove={(data: any) =>
                  setHoveredBarInfo({
                    province: data?.province || '',
                    packageLabel: 'SME',
                    count: data?.SME || 0,
                    mrc: data?.SME_MRC || 0,
                    color: '#38BDF8',
                  })
                }
              >
                <LabelList
                  dataKey="SME"
                  position="top"
                  fill="#38BDF8"
                  fontSize={13}
                  fontWeight={800}
                  formatter={(v: any) => formatCount(Number(v) || 0)}
                />
              </Bar>
              <Bar
                dataKey="BIDA"
                name="BIDA (JOs)"
                fill="#F59E0B"
                radius={[5, 5, 0, 0]}
                onMouseMove={(data: any) =>
                  setHoveredBarInfo({
                    province: data?.province || '',
                    packageLabel: 'BIDA',
                    count: data?.BIDA || 0,
                    color: '#F59E0B',
                  })
                }
              >
                <LabelList
                  dataKey="BIDA"
                  position="top"
                  fill="#FBBF24"
                  fontSize={13}
                  fontWeight={800}
                  formatter={(v: any) => formatCount(Number(v) || 0)}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
};
