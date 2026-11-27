import React from 'react';
import { DailyReportTargetsMap, Province } from '../types';
import {
  PROVINCES,
  ProvincePackagePerformance,
  formatCount,
  formatPct,
  formatPeso,
} from '../utils/almasorEngine';

interface PackageTargetsAndOverallSectionProps {
  perfByProvince: Record<Province | 'OVERALL', ProvincePackagePerformance>;
  targets: DailyReportTargetsMap;
}

export const PackageTargetsAndOverallSection: React.FC<PackageTargetsAndOverallSectionProps> = ({
  perfByProvince,
}) => {
  const overall = perfByProvince.OVERALL;

  return (
    <section id="section-package-targets" className="space-y-6">
      {/* Section Header */}
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="text-xs font-medium text-teal-600 dark:text-teal-400">
          02. Package Targets &amp; MTD vs Target
        </div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
          FIBERX, SME, BIDA &amp; S2S Monthly Targets by Territory
        </h2>
      </div>

      {/* Package Cards with Embedded Provincial Monthly Targets */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* 1. FIBERX CARD */}
        <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Residential FTTH
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  FIBERX
                </h3>
              </div>
              <span className="text-sm font-bold font-mono tabular-nums text-teal-600 dark:text-teal-400">
                {formatPct(overall.fiberXPct)}
              </span>
            </div>

            {/* Running vs Overall Target */}
            <div className="mt-4 flex items-baseline justify-between">
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 block">
                  Running Installed (MTD)
                </span>
                <span className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatCount(overall.fiberXRunning)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-500 dark:text-slate-400 block">
                  Overall Target
                </span>
                <span className="text-lg font-bold font-mono tabular-nums text-slate-700 dark:text-slate-200">
                  {formatCount(overall.fiberXTarget)}
                </span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-3 h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-500 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, overall.fiberXPct)}%` }}
              />
            </div>

            {/* Monthly Targets & MTD by Province */}
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                Monthly Targets &amp; MTD by Province
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs font-mono tabular-nums">
                {PROVINCES.map((prov) => {
                  const pPerf = perfByProvince[prov];
                  return (
                    <div key={prov} className="py-2 flex items-center justify-between">
                      <span className="font-sans font-semibold text-slate-800 dark:text-slate-200">
                        {prov}
                      </span>
                      <div className="text-right">
                        <span className="text-slate-900 dark:text-white font-bold">
                          {formatCount(pPerf.fiberXRunning)}
                        </span>
                        <span className="text-slate-400 mx-1">/</span>
                        <span className="text-teal-600 dark:text-teal-400 font-semibold">
                          Target {formatCount(pPerf.fiberXTarget)}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 ml-1.5">
                          ({formatPct(pPerf.fiberXPct, 1)})
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs font-mono text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Variance: {formatCount(overall.fiberXRunning - overall.fiberXTarget)}</span>
            <span>Combined 3 Provinces</span>
          </div>
        </div>

        {/* 2. SME CARD */}
        <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Enterprise &amp; SME MRC
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  SME
                </h3>
              </div>
              <span className="text-sm font-bold font-mono tabular-nums text-sky-600 dark:text-sky-400">
                {formatPct(overall.smePct)}
              </span>
            </div>

            {/* Running vs Overall Target */}
            <div className="mt-4 flex items-baseline justify-between">
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 block">
                  Running MTD ({formatCount(overall.smeRunningJOs)} JOs)
                </span>
                <span className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatPeso(overall.smeRunningMrc)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-500 dark:text-slate-400 block">
                  Overall Target
                </span>
                <span className="text-sm font-bold font-mono tabular-nums text-slate-700 dark:text-slate-200">
                  {formatPeso(overall.smeTarget)}
                </span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-3 h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-500 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, overall.smePct)}%` }}
              />
            </div>

            {/* Monthly Targets & MTD by Province */}
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                Monthly Targets &amp; MTD by Province
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs font-mono tabular-nums">
                {PROVINCES.map((prov) => {
                  const pPerf = perfByProvince[prov];
                  return (
                    <div key={prov} className="py-2 flex items-center justify-between">
                      <div>
                        <span className="font-sans font-semibold text-slate-800 dark:text-slate-200">
                          {prov}
                        </span>
                        <span className="text-slate-400 dark:text-slate-500 ml-1">
                          ({pPerf.smeRunningJOs} JOs)
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-900 dark:text-white font-bold">
                          {formatPeso(pPerf.smeRunningMrc, 0)}
                        </span>
                        <span className="text-slate-400 mx-1">/</span>
                        <span className="text-sky-600 dark:text-sky-400 font-semibold">
                          {formatPeso(pPerf.smeTarget, 0)}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 ml-1">
                          ({formatPct(pPerf.smePct, 1)})
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs font-mono text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>VAT-Ex MTD: {formatPeso(overall.smeRunningVatEx)} ({formatPct(overall.smeVatExPct, 1)})</span>
          </div>
        </div>

        {/* 3. BIDA CARD */}
        <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  BIDA Fiber
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  BIDA
                </h3>
              </div>
              <span className="text-sm font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
                {formatPct(overall.bidaPct)}
              </span>
            </div>

            {/* Running vs Overall Target */}
            <div className="mt-4 flex items-baseline justify-between">
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 block">
                  Running Installed (MTD)
                </span>
                <span className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatCount(overall.bidaRunning)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-500 dark:text-slate-400 block">
                  Overall Target
                </span>
                <span className="text-lg font-bold font-mono tabular-nums text-slate-700 dark:text-slate-200">
                  {formatCount(overall.bidaTarget)}
                </span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-3 h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, overall.bidaPct)}%` }}
              />
            </div>

            {/* Monthly Targets & MTD by Province */}
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                Monthly Targets &amp; MTD by Province
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs font-mono tabular-nums">
                {PROVINCES.map((prov) => {
                  const pPerf = perfByProvince[prov];
                  return (
                    <div key={prov} className="py-2 flex items-center justify-between">
                      <span className="font-sans font-semibold text-slate-800 dark:text-slate-200">
                        {prov}
                      </span>
                      <div className="text-right">
                        <span className="text-slate-900 dark:text-white font-bold">
                          {formatCount(pPerf.bidaRunning)}
                        </span>
                        <span className="text-slate-400 mx-1">/</span>
                        <span className="text-amber-600 dark:text-amber-400 font-semibold">
                          Target {formatCount(pPerf.bidaTarget)}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 ml-1.5">
                          ({formatPct(pPerf.bidaPct, 1)})
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs font-mono text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Variance: {formatCount(overall.bidaRunning - overall.bidaTarget)}</span>
            <span>Combined 3 Provinces</span>
          </div>
        </div>

        {/* 4. S2S CARD */}
        <div className="bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Surf2Sawa Prepaid
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  S2S
                </h3>
              </div>
              <span className="text-sm font-bold font-mono tabular-nums text-slate-600 dark:text-slate-300">
                {formatPct(overall.s2sPct)}
              </span>
            </div>

            {/* Running vs Overall Target */}
            <div className="mt-4 flex items-baseline justify-between">
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 block">
                  Running Installed (MTD)
                </span>
                <span className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                  {formatCount(overall.s2sRunning)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-500 dark:text-slate-400 block">
                  Overall Target
                </span>
                <span className="text-lg font-bold font-mono tabular-nums text-slate-700 dark:text-slate-200">
                  {formatCount(overall.s2sTarget)}
                </span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-3 h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-slate-500 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, overall.s2sPct)}%` }}
              />
            </div>

            {/* Monthly Targets & MTD by Province */}
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                Monthly Targets &amp; MTD by Province
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs font-mono tabular-nums">
                {PROVINCES.map((prov) => {
                  const pPerf = perfByProvince[prov];
                  return (
                    <div key={prov} className="py-2 flex items-center justify-between">
                      <span className="font-sans font-semibold text-slate-800 dark:text-slate-200">
                        {prov}
                      </span>
                      <div className="text-right">
                        <span className="text-slate-900 dark:text-white font-bold">
                          {formatCount(pPerf.s2sRunning)}
                        </span>
                        <span className="text-slate-400 mx-1">/</span>
                        <span className="text-slate-600 dark:text-slate-300 font-semibold">
                          Target {formatCount(pPerf.s2sTarget)}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 ml-1.5">
                          ({formatPct(pPerf.s2sPct, 1)})
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs font-mono text-slate-500 dark:text-slate-400 flex items-center justify-between">
            <span>Variance: {formatCount(overall.s2sRunning - overall.s2sTarget)}</span>
            <span>Combined 3 Provinces</span>
          </div>
        </div>
      </div>
    </section>
  );
};
