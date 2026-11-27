import React from 'react';
import { Province, SummaryRunRateMetrics } from '../types';
import {
  PROVINCES,
  ProvincePackagePerformance,
  formatCount,
  formatPct,
  formatPeso,
} from '../utils/almasorEngine';

interface ProvinceMtdAndRunRateSectionProps {
  perfByProvince: Record<Province | 'OVERALL', ProvincePackagePerformance>;
  runRates: SummaryRunRateMetrics;
}

export const ProvinceMtdAndRunRateSection: React.FC<ProvinceMtdAndRunRateSectionProps> = ({
  perfByProvince,
  runRates,
}) => {
  const overall = perfByProvince.OVERALL;

  return (
    <section id="section-province-runrate" className="space-y-8">
      {/* =====================================================================
          MTD VS TARGET BY PROVINCE (ALBAY, MASBATE, SORSOGON)
          Includes FIBERX, SME, BIDA, S2S with RUNNING, TARGET, and PERCENTAGE
      ====================================================================== */}
      <div className="space-y-5">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="text-xs font-medium text-teal-600 dark:text-teal-400">
            03. Provincial Performance Breakdown
          </div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            MTD vs Target by Province (Albay · Masbate · Sorsogon) — FIBERX, SME, BIDA &amp; S2S
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {PROVINCES.map((prov) => {
            const p = perfByProvince[prov];
            const pRun = runRates.byProvince[prov];

            const rows = [
              {
                pkg: 'FIBERX',
                runningDisplay: `${formatCount(p.fiberXRunning)} JOs`,
                subRunning: `Runrate: ${formatCount(pRun?.fiberXCount || 0)} (${formatPct(pRun?.fiberXPct || 0, 1)})`,
                targetDisplay: formatCount(p.fiberXTarget),
                pct: p.fiberXPct,
                barColor: 'bg-teal-500',
                accentText: 'text-teal-600 dark:text-teal-400',
              },
              {
                pkg: 'SME',
                runningDisplay: formatPeso(p.smeRunningMrc),
                subRunning: `${formatCount(p.smeRunningJOs)} Installed JOs · VAT-Ex: ${formatPeso(p.smeRunningVatEx)} (${formatPct(p.smeVatExPct, 1)})`,
                targetDisplay: formatPeso(p.smeTarget),
                pct: p.smePct,
                barColor: 'bg-sky-500',
                accentText: 'text-sky-600 dark:text-sky-400',
              },
              {
                pkg: 'BIDA',
                runningDisplay: `${formatCount(p.bidaRunning)} JOs`,
                subRunning: `Runrate: ${formatCount(pRun?.bidaCount || 0)} (${formatPct(pRun?.bidaPct || 0, 1)})`,
                targetDisplay: formatCount(p.bidaTarget),
                pct: p.bidaPct,
                barColor: 'bg-amber-500',
                accentText: 'text-amber-600 dark:text-amber-400',
              },
              {
                pkg: 'S2S',
                runningDisplay: `${formatCount(p.s2sRunning)} JOs`,
                subRunning: `Runrate: ${formatCount(pRun?.s2sCount || 0)} (${formatPct(pRun?.s2sPct || 0, 1)})`,
                targetDisplay: formatCount(p.s2sTarget),
                pct: p.s2sPct,
                barColor: 'bg-slate-500',
                accentText: 'text-slate-600 dark:text-slate-300',
              },
            ];

            return (
              <div
                key={prov}
                className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  {/* Province Header */}
                  <div className="flex items-baseline justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                        {prov}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                        Total Activated: {formatCount(p.totalJOs)} JOs · {formatPeso(p.totalMrc)}
                      </p>
                    </div>
                    <span className="text-xs font-mono text-teal-600 dark:text-teal-400">
                      Provincial Target
                    </span>
                  </div>

                  {/* 4 Package Rows (FIBERX, SME, BIDA, S2S) */}
                  <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
                    {rows.map((item) => (
                      <div key={item.pkg} className="py-4 space-y-2">
                        <div className="flex items-baseline justify-between">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {prov} {item.pkg}
                          </span>
                          <span className={`text-sm font-extrabold font-mono tabular-nums ${item.accentText}`}>
                            {formatPct(item.pct)}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums pt-0.5">
                          <div>
                            <span className="text-slate-400 dark:text-slate-500 block font-sans">
                              RUNNING
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white text-sm">
                              {item.runningDisplay}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 dark:text-slate-500 block font-sans">
                              TARGET
                            </span>
                            <span className="font-bold text-slate-700 dark:text-slate-300 text-sm">
                              {item.targetDisplay}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-slate-400 dark:text-slate-500 block font-sans">
                              PERCENTAGE
                            </span>
                            <span className={`font-bold text-sm ${item.accentText}`}>
                              {formatPct(item.pct)}
                            </span>
                          </div>
                        </div>

                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${item.barColor} rounded-full transition-all duration-300`}
                            style={{ width: `${Math.min(100, item.pct)}%` }}
                          />
                        </div>

                        <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {item.subRunning}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* =====================================================================
          3-PROVINCE RUNNING INSTALLED & RUN RATE PROJECTION
      ====================================================================== */}
      <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-teal-600 dark:text-teal-400">
              04. Run Rate Projection
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
              3-Province Running Installed vs End-of-Month Run Rate Count &amp; Percentage
            </h2>
          </div>
        </div>

        {/* 4-Column Run Rate Highlight Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800">
          {/* FIBERX RUN RATE */}
          <div className="p-6 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400">
              <span>FIBERX RUN RATE</span>
              <span>FTTH</span>
            </div>
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-xs text-slate-400">Run Rate Count</div>
                <div className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {formatCount(runRates.fiberXRunrateCount)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-400">Run Rate %</div>
                <div className="text-2xl font-extrabold font-mono tabular-nums text-teal-600 dark:text-teal-400 mt-0.5">
                  {formatPct(runRates.fiberXRunratePct, 1)}
                </div>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 flex justify-between">
              <span>Running Installed: {formatCount(overall.fiberXRunning)}</span>
              <span>Target: {formatCount(overall.fiberXTarget)}</span>
            </div>
          </div>

          {/* SME RUN RATE */}
          <div className="p-6 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400">
              <span>SME RUN RATE</span>
              <span>Enterprise</span>
            </div>
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-xs text-slate-400">Run Rate Amount</div>
                <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {formatPeso(runRates.smeRunrateCount)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-400">Run Rate %</div>
                <div className="text-2xl font-extrabold font-mono tabular-nums text-sky-600 dark:text-sky-400 mt-0.5">
                  {formatPct(runRates.smeRunratePct, 2)}
                </div>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 flex justify-between">
              <span>Installed: {formatCount(overall.smeRunningJOs)} JOs ({formatPeso(overall.smeRunningMrc, 0)})</span>
              <span>VAT-Inc: {formatPct(runRates.smeVatIncRunratePct, 1)}</span>
            </div>
          </div>

          {/* BIDA RUN RATE */}
          <div className="p-6 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400">
              <span>BIDA RUN RATE</span>
              <span>BIDA Fiber</span>
            </div>
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-xs text-slate-400">Run Rate Count</div>
                <div className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {formatCount(runRates.bidaRunrateCount)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-400">Run Rate %</div>
                <div className="text-2xl font-extrabold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-0.5">
                  {formatPct(runRates.bidaRunratePct, 1)}
                </div>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 flex justify-between">
              <span>Running Installed: {formatCount(overall.bidaRunning)}</span>
              <span>Target: {formatCount(overall.bidaTarget)}</span>
            </div>
          </div>

          {/* S2S RUN RATE */}
          <div className="p-6 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400">
              <span>S2S RUN RATE</span>
              <span>Prepaid</span>
            </div>
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-xs text-slate-400">Run Rate Count</div>
                <div className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {formatCount(runRates.s2sRunrateCount)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-400">Run Rate %</div>
                <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-600 dark:text-slate-300 mt-0.5">
                  {formatPct(runRates.s2sRunratePct, 1)}
                </div>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 flex justify-between">
              <span>Running Installed: {formatCount(overall.s2sRunning)}</span>
              <span>Target: {formatCount(overall.s2sTarget)}</span>
            </div>
          </div>
        </div>

        {/* Detailed Run Rate Table (3 Provinces + Overall) */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-semibold">Package</th>
                <th className="py-3 px-4 font-semibold text-right">Albay Installed</th>
                <th className="py-3 px-4 font-semibold text-right">Masbate Installed</th>
                <th className="py-3 px-4 font-semibold text-right">Sorsogon Installed</th>
                <th className="py-3 px-4 font-semibold text-right">3-Province Running Installed</th>
                <th className="py-3 px-4 font-semibold text-right">Overall Target</th>
                <th className="py-3 px-4 font-semibold text-right text-teal-600 dark:text-teal-400">
                  Run Rate Count
                </th>
                <th className="py-3 px-4 font-semibold text-right text-teal-600 dark:text-teal-400">
                  Run Rate %
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/70 font-mono tabular-nums">
              {/* FIBERX */}
              <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <td className="py-3 px-4 font-sans font-bold text-slate-900 dark:text-white">
                  FIBERX
                </td>
                <td className="py-3 px-4 text-right">{formatCount(perfByProvince.ALBAY.fiberXRunning)}</td>
                <td className="py-3 px-4 text-right">{formatCount(perfByProvince.MASBATE.fiberXRunning)}</td>
                <td className="py-3 px-4 text-right">{formatCount(perfByProvince.SORSOGON.fiberXRunning)}</td>
                <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white">
                  {formatCount(overall.fiberXRunning)}
                </td>
                <td className="py-3 px-4 text-right">{formatCount(overall.fiberXTarget)}</td>
                <td className="py-3 px-4 text-right font-bold text-teal-600 dark:text-teal-400">
                  {formatCount(runRates.fiberXRunrateCount)}
                </td>
                <td className="py-3 px-4 text-right font-bold text-teal-600 dark:text-teal-400">
                  {formatPct(runRates.fiberXRunratePct, 1)}
                </td>
              </tr>

              {/* SME */}
              <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <td className="py-3 px-4 font-sans font-bold text-slate-900 dark:text-white">
                  SME (JOs &amp; MRC)
                </td>
                <td className="py-3 px-4 text-right">
                  {formatCount(perfByProvince.ALBAY.smeRunningJOs)} JOs · {formatPeso(perfByProvince.ALBAY.smeRunningMrc, 0)}
                </td>
                <td className="py-3 px-4 text-right">
                  {formatCount(perfByProvince.MASBATE.smeRunningJOs)} JOs · {formatPeso(perfByProvince.MASBATE.smeRunningMrc, 0)}
                </td>
                <td className="py-3 px-4 text-right">
                  {formatCount(perfByProvince.SORSOGON.smeRunningJOs)} JOs · {formatPeso(perfByProvince.SORSOGON.smeRunningMrc, 0)}
                </td>
                <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white">
                  {formatCount(overall.smeRunningJOs)} JOs · {formatPeso(overall.smeRunningMrc)}
                </td>
                <td className="py-3 px-4 text-right">{formatPeso(overall.smeTarget)}</td>
                <td className="py-3 px-4 text-right font-bold text-sky-600 dark:text-sky-400">
                  {formatPeso(runRates.smeRunrateCount)}
                </td>
                <td className="py-3 px-4 text-right font-bold text-sky-600 dark:text-sky-400">
                  {formatPct(runRates.smeRunratePct, 2)} (VAT-Inc: {formatPct(runRates.smeVatIncRunratePct, 1)})
                </td>
              </tr>

              {/* BIDA */}
              <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <td className="py-3 px-4 font-sans font-bold text-slate-900 dark:text-white">
                  BIDA
                </td>
                <td className="py-3 px-4 text-right">{formatCount(perfByProvince.ALBAY.bidaRunning)}</td>
                <td className="py-3 px-4 text-right">{formatCount(perfByProvince.MASBATE.bidaRunning)}</td>
                <td className="py-3 px-4 text-right">{formatCount(perfByProvince.SORSOGON.bidaRunning)}</td>
                <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white">
                  {formatCount(overall.bidaRunning)}
                </td>
                <td className="py-3 px-4 text-right">{formatCount(overall.bidaTarget)}</td>
                <td className="py-3 px-4 text-right font-bold text-amber-600 dark:text-amber-400">
                  {formatCount(runRates.bidaRunrateCount)}
                </td>
                <td className="py-3 px-4 text-right font-bold text-amber-600 dark:text-amber-400">
                  {formatPct(runRates.bidaRunratePct, 1)}
                </td>
              </tr>

              {/* S2S */}
              <tr className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                <td className="py-3 px-4 font-sans font-bold text-slate-900 dark:text-white">
                  S2S
                </td>
                <td className="py-3 px-4 text-right">{formatCount(perfByProvince.ALBAY.s2sRunning)}</td>
                <td className="py-3 px-4 text-right">{formatCount(perfByProvince.MASBATE.s2sRunning)}</td>
                <td className="py-3 px-4 text-right">{formatCount(perfByProvince.SORSOGON.s2sRunning)}</td>
                <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white">
                  {formatCount(overall.s2sRunning)}
                </td>
                <td className="py-3 px-4 text-right">{formatCount(overall.s2sTarget)}</td>
                <td className="py-3 px-4 text-right font-bold text-slate-700 dark:text-slate-300">
                  {formatCount(runRates.s2sRunrateCount)}
                </td>
                <td className="py-3 px-4 text-right font-bold text-slate-700 dark:text-slate-300">
                  {formatPct(runRates.s2sRunratePct, 1)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
