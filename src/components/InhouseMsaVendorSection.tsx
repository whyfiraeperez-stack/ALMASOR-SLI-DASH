import React, { useState } from 'react';
import { LiveSheetPayload, SliTrackerRow } from '../types';
import {
  PROVINCES,
  VendorChannelBreakdown,
  formatCount,
  formatPct,
  formatPeso,
} from '../utils/almasorEngine';

interface InhouseMsaVendorSectionProps {
  vendorBreakdown: VendorChannelBreakdown;
  sliRankings: SliTrackerRow[];
  selectedMonth: string;
  sliDailyPivot?: LiveSheetPayload['sliDailyPivot'];
}

export const InhouseMsaVendorSection: React.FC<InhouseMsaVendorSectionProps> = ({
  vendorBreakdown,
  sliRankings,
  selectedMonth,
  sliDailyPivot,
}) => {
  const [showDailyPivot, setShowDailyPivot] = useState(false);

  return (
    <section id="section-vendor-sli" className="space-y-8">
      {/* =====================================================================
          INHOUSE VS MSA FIBERX RUNNING INSTALLED
      ====================================================================== */}
      <div className="space-y-5">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-teal-600 dark:text-teal-400">
              05. Channel Distribution
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
              Running Installed INHOUSE &amp; MSA FIBERX ({selectedMonth === 'ALL' ? 'All Months' : selectedMonth})
            </h2>
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Combined FIBERX Installed:{' '}
            <strong className="text-slate-900 dark:text-white">
              {formatCount(vendorBreakdown.totalFiberX)} JOs
            </strong>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* INHOUSE FIBERX CARD */}
          <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-baseline justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Internal Installation Teams · {selectedMonth === 'ALL' ? 'All Months' : selectedMonth}
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
                    INHOUSE FIBERX INSTALLED
                  </h3>
                </div>
                <span className="text-base font-extrabold font-mono tabular-nums text-teal-600 dark:text-teal-400">
                  {formatPct(vendorBreakdown.inhouseFiberXPct)} Share
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    Running INHOUSE FIBERX JOs
                  </span>
                  <span className="text-4xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                    {formatCount(vendorBreakdown.inhouseFiberX)}
                  </span>
                </div>
                <div className="text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                  <div>All Packages Inhouse: {formatCount(vendorBreakdown.inhouseTotalJOs)} JOs</div>
                  <div className="text-teal-600 dark:text-teal-400 font-semibold mt-0.5">
                    Total Inhouse MRC: {formatPeso(vendorBreakdown.inhouseTotalMrc)}
                  </div>
                </div>
              </div>

              <div className="mt-3 h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-teal-500 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, vendorBreakdown.inhouseFiberXPct)}%` }}
                />
              </div>

              {/* Provincial breakdown of INHOUSE FIBERX */}
              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                  INHOUSE Breakdown by Province (FIBERX · SME · BIDA)
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs font-mono tabular-nums">
                  {PROVINCES.map((prov) => {
                    const p = vendorBreakdown.byProvince[prov];
                    return (
                      <div key={prov} className="py-2 flex items-center justify-between">
                        <span className="font-sans font-semibold text-slate-800 dark:text-slate-200">
                          {prov} INHOUSE
                        </span>
                        <div>
                          <span className="text-slate-900 dark:text-white font-bold">
                            FIBERX: {formatCount(p.inhouseFiberX)}
                          </span>
                          <span className="text-slate-400 mx-1.5">·</span>
                          <span className="text-sky-600 dark:text-sky-400">
                            SME: {formatCount(p.inhouseSmeJOs)} ({formatPeso(p.inhouseSmeMrc, 0)})
                          </span>
                          <span className="text-slate-400 mx-1.5">·</span>
                          <span className="text-amber-600 dark:text-amber-400">
                            BIDA: {formatCount(p.inhouseBida)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* MSA FIBERX CARD */}
          <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-baseline justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Partner Contractor Teams · {selectedMonth === 'ALL' ? 'All Months' : selectedMonth}
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
                    MSA FIBERX INSTALLED
                  </h3>
                </div>
                <span className="text-base font-extrabold font-mono tabular-nums text-sky-600 dark:text-sky-400">
                  {formatPct(vendorBreakdown.msaFiberXPct)} Share
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    Running MSA FIBERX JOs
                  </span>
                  <span className="text-4xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                    {formatCount(vendorBreakdown.msaFiberX)}
                  </span>
                </div>
                <div className="text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                  <div>All Packages MSA: {formatCount(vendorBreakdown.msaTotalJOs)} JOs</div>
                  <div className="text-sky-600 dark:text-sky-400 font-semibold mt-0.5">
                    Total MSA MRC: {formatPeso(vendorBreakdown.msaTotalMrc)}
                  </div>
                </div>
              </div>

              <div className="mt-3 h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-500 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, vendorBreakdown.msaFiberXPct)}%` }}
                />
              </div>

              {/* Provincial breakdown of MSA FIBERX */}
              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                  MSA Breakdown by Province (FIBERX · SME · BIDA)
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs font-mono tabular-nums">
                  {PROVINCES.map((prov) => {
                    const p = vendorBreakdown.byProvince[prov];
                    return (
                      <div key={prov} className="py-2 flex items-center justify-between">
                        <span className="font-sans font-semibold text-slate-800 dark:text-slate-200">
                          {prov} MSA
                        </span>
                        <div>
                          <span className="text-slate-900 dark:text-white font-bold">
                            FIBERX: {formatCount(p.msaFiberX)}
                          </span>
                          <span className="text-slate-400 mx-1.5">·</span>
                          <span className="text-sky-600 dark:text-sky-400">
                            SME: {formatCount(p.msaSmeJOs)} ({formatPeso(p.msaSmeMrc, 0)})
                          </span>
                          <span className="text-slate-400 mx-1.5">·</span>
                          <span className="text-amber-600 dark:text-amber-400">
                            BIDA: {formatCount(p.msaBida)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          TOP PERFORMING SLI PARTNERS & DAILY SLI TRACKER
      ====================================================================== */}
      <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-teal-600 dark:text-teal-400">
              SLI Partner Performance
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              Top Performing SLI Partners by Package (INHOUSE &amp; MSA)
            </h3>
          </div>

          {sliDailyPivot && (
            <button
              type="button"
              onClick={() => setShowDailyPivot((prev) => !prev)}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showDailyPivot ? 'Hide Daily SLI Matrix' : 'View Daily SLI Closing Matrix'}
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-semibold w-12">#</th>
                <th className="py-3 px-4 font-semibold">SLI Partner</th>
                <th className="py-3 px-4 font-semibold">Vendor Type</th>
                <th className="py-3 px-4 font-semibold text-right">FIBERX</th>
                <th className="py-3 px-4 font-semibold text-right">SME</th>
                <th className="py-3 px-4 font-semibold text-right">BIDA</th>
                <th className="py-3 px-4 font-semibold text-right">S2S</th>
                <th className="py-3 px-4 font-semibold text-right text-teal-600 dark:text-teal-400">
                  Total Installed JOs
                </th>
                <th className="py-3 px-4 font-semibold w-48">Volume Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70 font-mono tabular-nums">
              {sliRankings.map((row, idx) => {
                const grandTotal = sliRankings.reduce((acc, item) => acc + item.total, 0) || 1;
                const share = (row.total / grandTotal) * 100;
                return (
                  <tr key={row.sliName} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 text-slate-400">{String(idx + 1).padStart(2, '0')}</td>
                    <td className="py-3 px-4 font-sans font-bold text-slate-900 dark:text-white">
                      {row.sliName}
                    </td>
                    <td className="py-3 px-4 font-sans text-slate-600 dark:text-slate-300">
                      {row.sliType}
                    </td>
                    <td className="py-3 px-4 text-right">{formatCount(row.fiberX)}</td>
                    <td className="py-3 px-4 text-right">{formatCount(row.sme)}</td>
                    <td className="py-3 px-4 text-right">{formatCount(row.bida)}</td>
                    <td className="py-3 px-4 text-right">{formatCount(row.s2s)}</td>
                    <td className="py-3 px-4 text-right font-bold text-teal-600 dark:text-teal-400">
                      {formatCount(row.total)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              row.sliType === 'INHOUSE' ? 'bg-teal-500' : 'bg-sky-500'
                            }`}
                            style={{ width: `${Math.min(100, share)}%` }}
                          />
                        </div>
                        <span className="w-12 text-right text-slate-500 dark:text-slate-400">
                          {share.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Attached Reference CSV Daily SLI Closing Table */}
        {showDailyPivot && sliDailyPivot && (
          <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                {sliDailyPivot.title}
              </h4>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {sliDailyPivot.dates.length} Closing Days
              </span>
            </div>
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
              <table className="w-full text-left text-xs border-collapse whitespace-nowrap">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                    <th className="py-2 px-3 font-semibold">SLI Type</th>
                    <th className="py-2 px-3 font-semibold">SLI Partner</th>
                    {sliDailyPivot.dates.map((d) => (
                      <th key={d} className="py-2 px-2 font-mono text-right">
                        {d.slice(0, 6)}
                      </th>
                    ))}
                    <th className="py-2 px-3 font-semibold text-right text-teal-600 dark:text-teal-400">
                      Grand Total
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 font-mono tabular-nums">
                  {sliDailyPivot.rows.map((r) => (
                    <tr key={r.sli} className="bg-white dark:bg-[#111A2E]">
                      <td className="py-2 px-3 font-sans text-slate-500 dark:text-slate-400">
                        {r.sliType}
                      </td>
                      <td className="py-2 px-3 font-sans font-semibold text-slate-900 dark:text-white">
                        {r.sli}
                      </td>
                      {sliDailyPivot.dates.map((d) => (
                        <td key={d} className="py-2 px-2 text-right text-slate-600 dark:text-slate-300">
                          {r.dailyCounts[d] ? r.dailyCounts[d] : '·'}
                        </td>
                      ))}
                      <td className="py-2 px-3 text-right font-bold text-teal-600 dark:text-teal-400">
                        {formatCount(r.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
