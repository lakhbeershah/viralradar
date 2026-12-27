import { forwardRef } from 'react';
import { Eye, EyeOff, Search, X } from 'lucide-react';
import type { CategoryFilter } from '../types';
import { CATEGORY_TABS } from '../utils/format';

interface FilterBarProps {
  activeCategory: CategoryFilter;
  onCategoryChange: (cat: CategoryFilter) => void;
  categoryCounts: Record<CategoryFilter, number>;
  indiaOnly: boolean;
  onToggleIndia: () => void;
  last6HoursOnly: boolean;
  onToggleLast6Hours: () => void;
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

export const FilterBar = forwardRef<HTMLInputElement, FilterBarProps>(function FilterBar(
  {
    activeCategory,
    onCategoryChange,
    categoryCounts,
    indiaOnly,
    onToggleIndia,
    last6HoursOnly,
    onToggleLast6Hours,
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
    <section className="w-full max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-3 space-y-3">
      {/* Category Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pb-1">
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

      {/* Quick Toggles + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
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
            <span>India Focus</span>
          </button>

          <button
            type="button"
            onClick={onToggleLast6Hours}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              last6HoursOnly
                ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white'
            }`}
          >
            <span aria-hidden="true">⚡</span>
            <span>Last 6 Hours Only</span>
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
            <span>Score 85+ Only</span>
          </button>

          <button
            type="button"
            onClick={onToggleShowHidden}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              showHidden
                ? 'border-violet-400/50 bg-violet-500/15 text-violet-200'
                : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white'
            }`}
          >
            {showHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span>Show Hidden/Filmed</span>
            {filmedCount > 0 && (
              <span className="rounded bg-slate-800 px-1.5 py-0.2 font-mono text-[10px] tabular-nums text-slate-300">
                {filmedCount}
              </span>
            )}
          </button>

          <span className="hidden sm:inline-block ml-1 text-xs text-slate-500 tabular-nums">
            Showing <strong className="text-slate-300">{visibleCount}</strong> of {totalActiveCount} ideas
          </span>
        </div>

        {/* Search Input */}
        <div className="relative w-full lg:w-80 xl:w-96">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search hooks, repos, AI, CERT-In… ( / )"
            className="w-full rounded-xl border border-slate-800 bg-slate-900/80 pl-9 pr-8 py-2 text-xs sm:text-[13px] text-slate-100 placeholder:text-slate-500 focus:border-emerald-500/50 focus:outline-none focus:ring-2 focus:ring-emerald-500/15 transition"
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
