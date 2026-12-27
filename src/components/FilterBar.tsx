import { forwardRef } from 'react';
import { Clock, Eye, EyeOff, Search, X } from 'lucide-react';
import type { CategoryFilter, SortMode, TimeWindow } from '../types';
import { CATEGORY_TABS } from '../utils/format';

interface FilterBarProps {
  activeCategory: CategoryFilter;
  onCategoryChange: (cat: CategoryFilter) => void;
  categoryCounts: Record<CategoryFilter, number>;
  timeWindow: TimeWindow;
  onTimeWindowChange: (win: TimeWindow) => void;
  timeWindowCounts: Record<TimeWindow, number>;
  sortMode: SortMode;
  onSortModeChange: (mode: SortMode) => void;
  indiaOnly: boolean;
  onToggleIndia: () => void;
  score85Only: boolean;
  onToggleScore85: () => void;
  showHidden: boolean;
  onToggleShowHidden: () => void;
  filmedCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  visibleCount: number;
  totalActiveCount: number;
}

const TIME_OPTIONS: { id: TimeWindow; label: string; title: string }[] = [
  { id: '30m', label: '30m', title: 'Last 30 minutes' },
  { id: '6h', label: '6h', title: 'Last 6 hours' },
  { id: '24h', label: '24h', title: 'Last 24 hours' },
  { id: '48h', label: '48h', title: 'Last 48 hours — top viral & popular pool' },
  { id: 'all', label: 'All', title: 'All ranked stories (up to 72h archive)' },
];

const SORT_OPTIONS: { id: SortMode; label: string; title: string }[] = [
  { id: 'viral', label: '🔥 Viral', title: 'Sort by Viral Potential Score (0-100)' },
  { id: 'popular', label: '⭐ Popular', title: 'Sort by total stars / upvotes / viral momentum' },
  { id: 'latest', label: '🆕 Latest', title: 'Sort newest first' },
];

export const FilterBar = forwardRef<HTMLInputElement, FilterBarProps>(function FilterBar(
  {
    activeCategory,
    onCategoryChange,
    categoryCounts,
    timeWindow,
    onTimeWindowChange,
    timeWindowCounts,
    sortMode,
    onSortModeChange,
    indiaOnly,
    onToggleIndia,
    score85Only,
    onToggleScore85,
    showHidden,
    onToggleShowHidden,
    filmedCount,
    searchQuery,
    onSearchChange,
    visibleCount,
    totalActiveCount,
  },
  searchInputRef,
) {
  return (
    <section className="w-full max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-3 space-y-2.5">
      {/* Category Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        {CATEGORY_TABS.map((tab) => {
          const isActive = activeCategory === tab.id;
          const count = categoryCounts[tab.id] ?? 0;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onCategoryChange(tab.id)}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition ${
                isActive
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 shadow-sm shadow-emerald-500/15'
                  : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <span aria-hidden="true">{tab.emoji}</span>
              <span className="whitespace-nowrap 2xl:hidden">{tab.shortLabel}</span>
              <span className="whitespace-nowrap hidden 2xl:inline">{tab.label}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-mono tabular-nums ${
                  isActive ? 'bg-emerald-400/20 text-emerald-200' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Time Window Filters + Sort + Quick Toggles + Search */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* 4 Time Window Pills + All */}
          <div
            className="inline-flex items-center rounded-xl border border-cyan-500/25 bg-slate-900/90 p-0.5 gap-0.5"
            role="group"
            aria-label="Time window filter"
          >
            <span className="hidden sm:inline-flex items-center gap-1 pl-2 pr-1 text-[11px] font-semibold text-cyan-300/90">
              <Clock className="h-3.5 w-3.5" />
              <span>Time</span>
            </span>
            {TIME_OPTIONS.map((opt) => {
              const active = timeWindow === opt.id;
              const count = timeWindowCounts[opt.id] ?? 0;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onTimeWindowChange(opt.id)}
                  title={opt.title}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11.5px] font-bold transition whitespace-nowrap ${
                    active
                      ? 'bg-cyan-500/25 text-cyan-100 border border-cyan-400/50 shadow-sm shadow-cyan-500/20'
                      : 'border border-transparent text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      active ? 'text-cyan-200' : 'text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Sort Mode Selector */}
          <div
            className="inline-flex items-center rounded-xl border border-slate-800 bg-slate-900/90 p-0.5 gap-0.5"
            role="group"
            aria-label="Sort order"
          >
            {SORT_OPTIONS.map((opt) => {
              const active = sortMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSortModeChange(opt.id)}
                  title={opt.title}
                  className={`rounded-lg px-2 py-1 text-[11.5px] font-semibold transition whitespace-nowrap ${
                    active
                      ? 'bg-amber-500/20 text-amber-200 border border-amber-400/45'
                      : 'border border-transparent text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleIndia}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              indiaOnly
                ? 'border-orange-400/50 bg-orange-500/15 text-orange-200'
                : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white'
            }`}
          >
            <span aria-hidden="true">🇮🇳</span>
            <span>India</span>
          </button>

          <button
            type="button"
            onClick={onToggleScore85}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              score85Only
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white'
            }`}
          >
            <span aria-hidden="true">💎</span>
            <span>85+</span>
          </button>

          <button
            type="button"
            onClick={onToggleShowHidden}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              showHidden
                ? 'border-violet-400/50 bg-violet-500/15 text-violet-200'
                : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white'
            }`}
            title="Show Hidden/Filmed cards"
          >
            {showHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">Filmed</span>
            {filmedCount > 0 && (
              <span className="rounded bg-slate-800 px-1.5 py-0.2 font-mono text-[10px] tabular-nums text-slate-300">
                {filmedCount}
              </span>
            )}
          </button>

          <span className="hidden 2xl:inline-block ml-1 text-xs text-slate-500 tabular-nums">
            Showing <strong className="text-slate-300">{visibleCount}</strong> / {totalActiveCount}
          </span>
        </div>

        {/* Search Input */}
        <div className="relative w-full xl:w-72 2xl:w-80 shrink-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search repos, stars, AI… ( / )"
            className="w-full rounded-xl border border-slate-800 bg-slate-900/80 pl-9 pr-8 py-1.5 text-xs sm:text-[13px] text-slate-100 placeholder:text-slate-500 focus:border-emerald-500/50 focus:outline-none focus:ring-2 focus:ring-emerald-500/15 transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-white"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
});
