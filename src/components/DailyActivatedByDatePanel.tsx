import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
} from 'lucide-react';
import { JORecord, PackageType, Province, VendorType } from '../types';
import {
  formatCount,
  formatPct,
  formatPeso,
} from '../utils/almasorEngine';

interface DailyActivatedByDatePanelProps {
  records: JORecord[];
  selectedMonth: string;
  selectedVendorType: 'ALL' | VendorType;
  selectedProvince: 'ALL' | Province;
  selectedPackage: 'ALL' | PackageType;
  activeDateFilter: string; // 'ALL' or 'YYYY-MM-DD'
  onSelectDateFilter: (dateIso: string) => void;
}

export interface DailyDateSummary {
  dateIso: string;
  dateLabel: string;
  monthActivated: string;
  totalJOs: number;
  totalMrc: number;
  inhouseJOs: number;
  inhouseMrc: number;
  msaJOs: number;
  msaMrc: number;
  byProvince: Record<
    Province,
    {
      total: number;
      inhouse: number;
      msa: number;
      fiberX: number;
      sme: number;
      bida: number;
      s2s: number;
    }
  >;
  byPackage: {
    FIBERX: { total: number; inhouse: number; msa: number };
    SME: { total: number; inhouse: number; msa: number; mrc: number };
    BIDA: { total: number; inhouse: number; msa: number };
    S2S: { total: number; inhouse: number; msa: number };
  };
}

function createEmptyDaySummary(iso: string, label: string, month: string): DailyDateSummary {
  return {
    dateIso: iso,
    dateLabel: label || iso,
    monthActivated: month,
    totalJOs: 0,
    totalMrc: 0,
    inhouseJOs: 0,
    inhouseMrc: 0,
    msaJOs: 0,
    msaMrc: 0,
    byProvince: {
      ALBAY: { total: 0, inhouse: 0, msa: 0, fiberX: 0, sme: 0, bida: 0, s2s: 0 },
      MASBATE: { total: 0, inhouse: 0, msa: 0, fiberX: 0, sme: 0, bida: 0, s2s: 0 },
      SORSOGON: { total: 0, inhouse: 0, msa: 0, fiberX: 0, sme: 0, bida: 0, s2s: 0 },
    },
    byPackage: {
      FIBERX: { total: 0, inhouse: 0, msa: 0 },
      SME: { total: 0, inhouse: 0, msa: 0, mrc: 0 },
      BIDA: { total: 0, inhouse: 0, msa: 0 },
      S2S: { total: 0, inhouse: 0, msa: 0 },
    },
  };
}

export const DailyActivatedByDatePanel: React.FC<DailyActivatedByDatePanelProps> = ({
  records,
  selectedMonth,
  selectedVendorType,
  selectedProvince,
  selectedPackage,
  activeDateFilter,
  onSelectDateFilter,
}) => {
  const [focusedDate, setFocusedDate] = useState<string>('');
  const [showAllDaysTable, setShowAllDaysTable] = useState<boolean>(false);
  const latestSeenMaxDateRef = useRef<string>('');
  const lastMonthRef = useRef<string>(selectedMonth);

  // Group by closingDate (YYYY-MM-DD) sorted newest to oldest.
  // First seed ALL dates present in the selectedMonth so no date ever goes missing when sub-filters are applied.
  const dailySummaries = useMemo<DailyDateSummary[]>(() => {
    const map = new Map<string, DailyDateSummary>();

    for (const r of records) {
      if (selectedMonth !== 'ALL' && r.monthActivated !== selectedMonth) continue;
      const iso = r.closingDate;
      if (!iso) continue;
      if (!map.has(iso)) {
        map.set(iso, createEmptyDaySummary(iso, r.closingDateRaw || iso, r.monthActivated));
      }
    }

    for (const r of records) {
      if (selectedMonth !== 'ALL' && r.monthActivated !== selectedMonth) continue;
      if (selectedProvince !== 'ALL' && r.province !== selectedProvince) continue;
      if (selectedVendorType !== 'ALL' && r.vendorType !== selectedVendorType) continue;
      if (selectedPackage !== 'ALL' && r.packageType !== selectedPackage) continue;
      const iso = r.closingDate;
      if (!iso) continue;

      let item = map.get(iso);
      if (!item) {
        item = createEmptyDaySummary(iso, r.closingDateRaw || iso, r.monthActivated);
        map.set(iso, item);
      }

      const isInhouse = r.vendorType === 'INHOUSE';
      const mrc = r.mrc || 0;

      item.totalJOs += 1;
      item.totalMrc += mrc;

      if (isInhouse) {
        item.inhouseJOs += 1;
        item.inhouseMrc += mrc;
      } else {
        item.msaJOs += 1;
        item.msaMrc += mrc;
      }

      const pBucket = item.byProvince[r.province];
      if (pBucket) {
        pBucket.total += 1;
        if (isInhouse) pBucket.inhouse += 1;
        else pBucket.msa += 1;
        if (r.packageType === 'FIBERX') pBucket.fiberX += 1;
        else if (r.packageType === 'SME') pBucket.sme += 1;
        else if (r.packageType === 'BIDA') pBucket.bida += 1;
        else if (r.packageType === 'S2S') pBucket.s2s += 1;
      }

      if (r.packageType === 'FIBERX') {
        item.byPackage.FIBERX.total += 1;
        if (isInhouse) item.byPackage.FIBERX.inhouse += 1;
        else item.byPackage.FIBERX.msa += 1;
      } else if (r.packageType === 'SME') {
        item.byPackage.SME.total += 1;
        item.byPackage.SME.mrc += mrc;
        if (isInhouse) item.byPackage.SME.inhouse += 1;
        else item.byPackage.SME.msa += 1;
      } else if (r.packageType === 'BIDA') {
        item.byPackage.BIDA.total += 1;
        if (isInhouse) item.byPackage.BIDA.inhouse += 1;
        else item.byPackage.BIDA.msa += 1;
      } else if (r.packageType === 'S2S') {
        item.byPackage.S2S.total += 1;
        if (isInhouse) item.byPackage.S2S.inhouse += 1;
        else item.byPackage.S2S.msa += 1;
      }
    }

    return Array.from(map.values()).sort((a, b) => b.dateIso.localeCompare(a.dateIso));
  }, [records, selectedMonth, selectedProvince, selectedVendorType, selectedPackage]);

  // Keep focusedDate synced with activeDateFilter, and automatically jump to the newest date
  // whenever live Google Sheets data delivers a newer closing date than previously seen.
  useEffect(() => {
    if (activeDateFilter !== 'ALL') {
      setFocusedDate(activeDateFilter);
      return;
    }
    if (dailySummaries.length === 0) {
      setFocusedDate('');
      return;
    }

    const newestIso = dailySummaries[0].dateIso;
    const monthChanged = lastMonthRef.current !== selectedMonth;
    const newerDateArrived = newestIso > latestSeenMaxDateRef.current;

    if (monthChanged || newerDateArrived || !dailySummaries.some((d) => d.dateIso === focusedDate)) {
      lastMonthRef.current = selectedMonth;
      latestSeenMaxDateRef.current = newestIso;
      setFocusedDate(newestIso);
    }
  }, [activeDateFilter, dailySummaries, focusedDate, selectedMonth]);

  const currentDaySummary = useMemo(() => {
    if (dailySummaries.length === 0) return null;
    return (
      dailySummaries.find((d) => d.dateIso === focusedDate) || dailySummaries[0]
    );
  }, [dailySummaries, focusedDate]);

  const currentIdx = useMemo(() => {
    if (!currentDaySummary) return -1;
    return dailySummaries.findIndex((d) => d.dateIso === currentDaySummary.dateIso);
  }, [dailySummaries, currentDaySummary]);

  const handlePrevDay = () => {
    // dailySummaries is sorted newest [0] to oldest [length-1], so older day is currentIdx + 1
    if (currentIdx >= 0 && currentIdx < dailySummaries.length - 1) {
      const targetIso = dailySummaries[currentIdx + 1].dateIso;
      setFocusedDate(targetIso);
      if (activeDateFilter !== 'ALL') onSelectDateFilter(targetIso);
    }
  };

  const handleNextDay = () => {
    // newer day is currentIdx - 1
    if (currentIdx > 0) {
      const targetIso = dailySummaries[currentIdx - 1].dateIso;
      setFocusedDate(targetIso);
      if (activeDateFilter !== 'ALL') onSelectDateFilter(targetIso);
    }
  };

  if (dailySummaries.length === 0 || !currentDaySummary) {
    return null;
  }

  const inhousePct =
    currentDaySummary.totalJOs > 0
      ? (currentDaySummary.inhouseJOs / currentDaySummary.totalJOs) * 100
      : 0;
  const msaPct =
    currentDaySummary.totalJOs > 0
      ? (currentDaySummary.msaJOs / currentDaySummary.totalJOs) * 100
      : 0;

  return (
    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
      {/* Compact Header & Date Dropdown Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-teal-500 shrink-0" />
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-900 dark:text-white">
              Activated Daily by Date
            </span>
          </div>

          {/* Date Selector Dropdown */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrevDay}
              disabled={currentIdx >= dailySummaries.length - 1}
              title="Previous Date"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <select
              value={currentDaySummary.dateIso}
              onChange={(e) => {
                const val = e.target.value;
                setFocusedDate(val);
                if (activeDateFilter !== 'ALL') {
                  onSelectDateFilter(val);
                }
              }}
              aria-label="Select closing date to view daily activated JOs"
              className="px-3 py-1.5 text-xs font-bold font-mono rounded-lg bg-white dark:bg-[#0B111E] border border-teal-500/50 text-slate-900 dark:text-white focus:outline-none focus:border-teal-500 cursor-pointer"
            >
              {dailySummaries.map((d) => (
                <option key={d.dateIso} value={d.dateIso}>
                  {d.dateLabel} ({d.dateIso}) — {formatCount(d.totalJOs)} Activated (Inhouse: {d.inhouseJOs} · MSA: {d.msaJOs})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleNextDay}
              disabled={currentIdx <= 0}
              title="Next Date"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Filter Entire Dashboard to This Date Toggle */}
          <button
            type="button"
            onClick={() => {
              if (activeDateFilter === currentDaySummary.dateIso) {
                onSelectDateFilter('ALL');
              } else {
                onSelectDateFilter(currentDaySummary.dateIso);
              }
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              activeDateFilter === currentDaySummary.dateIso
                ? 'bg-teal-600 text-white border-teal-600'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-500/50'
            }`}
          >
            {activeDateFilter === currentDaySummary.dateIso
              ? `Filtering Dashboard to ${currentDaySummary.dateLabel} (Click for Full Month)`
              : `Filter Entire Dashboard to ${currentDaySummary.dateLabel}`}
          </button>
        </div>

        {/* Toggle Full Month Daily Table */}
        <button
          type="button"
          onClick={() => setShowAllDaysTable((v) => !v)}
          className="flex items-center gap-1.5 text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline self-start lg:self-auto cursor-pointer"
        >
          <span>
            {showAllDaysTable
              ? 'Hide All Daily Dates Table'
              : `View All ${dailySummaries.length} Active Dates in ${selectedMonth}`}
          </span>
          {showAllDaysTable ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Selected Date Daily Metrics Grid: Total Activated, INHOUSE vs MSA, By Package, By Province */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* 1. Selected Date Total Activated */}
        <div className="rounded-xl p-3.5 bg-teal-500/10 border border-teal-500/30 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
              {currentDaySummary.dateLabel} Activated
            </span>
            <span className="font-mono text-slate-500 dark:text-slate-400">
              {currentDaySummary.monthActivated}
            </span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
              {formatCount(currentDaySummary.totalJOs)} JOs
            </span>
            <span className="text-xs font-mono tabular-nums font-semibold text-teal-600 dark:text-teal-400">
              {formatPeso(currentDaySummary.totalMrc)}
            </span>
          </div>
        </div>

        {/* 2. Selected Date Vendor Type (INHOUSE vs MSA) */}
        <div className="rounded-xl p-3.5 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Vendor Type on {currentDaySummary.dateLabel}
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-2 font-mono tabular-nums">
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">INHOUSE</div>
              <div className="text-lg font-extrabold text-teal-600 dark:text-teal-400">
                {formatCount(currentDaySummary.inhouseJOs)}{' '}
                <span className="text-xs font-normal text-slate-400">
                  ({formatPct(inhousePct, 0)})
                </span>
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">MSA</div>
              <div className="text-lg font-extrabold text-sky-600 dark:text-sky-400">
                {formatCount(currentDaySummary.msaJOs)}{' '}
                <span className="text-xs font-normal text-slate-400">
                  ({formatPct(msaPct, 0)})
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Selected Date By Package (FIBERX, SME, BIDA, S2S) */}
        <div className="rounded-xl p-3.5 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Package Split on {currentDaySummary.dateLabel}
          </div>
          <div className="mt-1.5 grid grid-cols-4 gap-1.5 font-mono tabular-nums text-xs">
            <div>
              <div className="text-[10px] text-slate-400">FIBERX</div>
              <div className="font-extrabold text-teal-600 dark:text-teal-400 text-sm">
                {formatCount(currentDaySummary.byPackage.FIBERX.total)}
              </div>
              <div className="text-[10px] text-slate-400">
                {currentDaySummary.byPackage.FIBERX.inhouse}I/{currentDaySummary.byPackage.FIBERX.msa}M
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">SME</div>
              <div className="font-extrabold text-sky-600 dark:text-sky-400 text-sm">
                {formatCount(currentDaySummary.byPackage.SME.total)}
              </div>
              <div className="text-[10px] text-slate-400">
                {currentDaySummary.byPackage.SME.inhouse}I/{currentDaySummary.byPackage.SME.msa}M
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">BIDA</div>
              <div className="font-extrabold text-amber-600 dark:text-amber-400 text-sm">
                {formatCount(currentDaySummary.byPackage.BIDA.total)}
              </div>
              <div className="text-[10px] text-slate-400">
                {currentDaySummary.byPackage.BIDA.inhouse}I/{currentDaySummary.byPackage.BIDA.msa}M
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">S2S</div>
              <div className="font-extrabold text-slate-700 dark:text-slate-300 text-sm">
                {formatCount(currentDaySummary.byPackage.S2S.total)}
              </div>
              <div className="text-[10px] text-slate-400">
                {currentDaySummary.byPackage.S2S.inhouse}I/{currentDaySummary.byPackage.S2S.msa}M
              </div>
            </div>
          </div>
        </div>

        {/* 4. Selected Date By Province (ALBAY, MASBATE, SORSOGON) */}
        <div className="rounded-xl p-3.5 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex flex-col justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Province Split on {currentDaySummary.dateLabel}
          </div>
          <div className="mt-1.5 grid grid-cols-3 gap-2 font-mono tabular-nums text-xs">
            {(['ALBAY', 'MASBATE', 'SORSOGON'] as const).map((prov) => {
              const pb = currentDaySummary.byProvince[prov];
              return (
                <div key={prov}>
                  <div className="text-[10px] text-slate-400">{prov}</div>
                  <div className="font-extrabold text-slate-900 dark:text-white text-sm">
                    {formatCount(pb.total)}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {pb.inhouse} In · {pb.msa} MSA
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Expandable Full Daily Table by Date */}
      {showAllDaysTable && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B111E] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/60">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Daily Activated Breakdown by Closing Date ({selectedMonth})
            </span>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Click any date row to inspect or filter
            </span>
          </div>
          <div className="overflow-x-auto max-h-72">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-2 px-3">Closing Date</th>
                  <th className="py-2 px-3">Month</th>
                  <th className="py-2 px-3 text-right">INHOUSE</th>
                  <th className="py-2 px-3 text-right">MSA</th>
                  <th className="py-2 px-3 text-right">ALBAY</th>
                  <th className="py-2 px-3 text-right">MASBATE</th>
                  <th className="py-2 px-3 text-right">SORSOGON</th>
                  <th className="py-2 px-3 text-right">FIBERX</th>
                  <th className="py-2 px-3 text-right">SME</th>
                  <th className="py-2 px-3 text-right">BIDA</th>
                  <th className="py-2 px-3 text-right">Total Activated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70 font-mono tabular-nums">
                {dailySummaries.map((d) => {
                  const isFocused = d.dateIso === currentDaySummary.dateIso;
                  return (
                    <tr
                      key={d.dateIso}
                      onClick={() => setFocusedDate(d.dateIso)}
                      className={`cursor-pointer transition-colors ${
                        isFocused
                          ? 'bg-teal-500/15 font-bold'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-2 px-3 text-slate-900 dark:text-white font-semibold">
                        {d.dateLabel}
                      </td>
                      <td className="py-2 px-3 text-slate-500 dark:text-slate-400 font-sans">
                        {d.monthActivated}
                      </td>
                      <td className="py-2 px-3 text-right text-teal-600 dark:text-teal-400 font-semibold">
                        {formatCount(d.inhouseJOs)}
                      </td>
                      <td className="py-2 px-3 text-right text-sky-600 dark:text-sky-400 font-semibold">
                        {formatCount(d.msaJOs)}
                      </td>
                      <td className="py-2 px-3 text-right text-slate-700 dark:text-slate-300">
                        {formatCount(d.byProvince.ALBAY.total)}
                      </td>
                      <td className="py-2 px-3 text-right text-slate-700 dark:text-slate-300">
                        {formatCount(d.byProvince.MASBATE.total)}
                      </td>
                      <td className="py-2 px-3 text-right text-slate-700 dark:text-slate-300">
                        {formatCount(d.byProvince.SORSOGON.total)}
                      </td>
                      <td className="py-2 px-3 text-right text-teal-600 dark:text-teal-400">
                        {formatCount(d.byPackage.FIBERX.total)}
                      </td>
                      <td className="py-2 px-3 text-right text-sky-600 dark:text-sky-400">
                        {formatCount(d.byPackage.SME.total)}
                      </td>
                      <td className="py-2 px-3 text-right text-amber-600 dark:text-amber-400">
                        {formatCount(d.byPackage.BIDA.total)}
                      </td>
                      <td className="py-2 px-3 text-right font-extrabold text-slate-900 dark:text-white">
                        {formatCount(d.totalJOs)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
