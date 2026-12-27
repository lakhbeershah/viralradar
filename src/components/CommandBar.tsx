import {
  Dices,
  Download,
  FileText,
  RefreshCw,
  Settings,
  Zap,
  Loader2,
} from 'lucide-react';
import { formatLastUpdatedMins } from '../utils/format';

interface CommandBarProps {
  generatedAt: string | null;
  sourcesSucceeded: number;
  totalSources: number;
  engineMode: 'llm' | 'heuristic' | 'hybrid' | null;
  llmModel?: string;
  isRefreshing: boolean;
  isScraping: boolean;
  scrapeStatusText: string | null;
  localDevAvailable: boolean;
  hasCloudDispatch: boolean;
  winnerAvailableCount: number;
  onPickWinner: () => void;
  onOpenTextReport: () => void;
  onDownloadTxt: () => void;
  onRefresh: () => void;
  onLiveScrape: () => void;
  onOpenSettings: () => void;
}

export function CommandBar({
  generatedAt,
  sourcesSucceeded,
  totalSources,
  engineMode,
  llmModel,
  isRefreshing,
  isScraping,
  scrapeStatusText,
  localDevAvailable,
  hasCloudDispatch,
  winnerAvailableCount,
  onPickWinner,
  onOpenTextReport,
  onDownloadTxt,
  onRefresh,
  onLiveScrape,
  onOpenSettings,
}: CommandBarProps) {
  const modeLabel =
    engineMode === 'llm'
      ? `LLM${llmModel ? ` · ${llmModel}` : ''}`
      : engineMode === 'hybrid'
        ? 'Hybrid LLM'
        : 'Heuristic AI';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-xl">
      <div className="w-full max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5">
        <div className="flex flex-col xl:flex-row xl:flex-nowrap xl:items-center xl:justify-between gap-2.5">
          {/* Brand + Live Pulse */}
          <div className="flex items-center justify-between gap-3 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 border border-emerald-500/35 shadow-lg shadow-emerald-500/10">
                <svg viewBox="0 0 36 36" className="h-5 w-5" fill="none" aria-hidden="true">
                  <circle cx="18" cy="18" r="13" stroke="#334155" strokeWidth="1.5" />
                  <circle cx="18" cy="18" r="8" stroke="#10b981" strokeOpacity="0.55" strokeWidth="1.5" />
                  <path d="M18 18L27.5 10.5" stroke="#34d399" strokeWidth="2.2" strokeLinecap="round" />
                  <path d="M18 5A13 13 0 0 1 28.5 10.8L18 18Z" fill="#10b981" fillOpacity="0.25" />
                  <circle cx="25.5" cy="12" r="2.2" fill="#34d399" />
                  <circle cx="18" cy="18" r="2.2" fill="#f8fafc" />
                </svg>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 whitespace-nowrap">
                  <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white">
                    Viral<span className="text-emerald-400">Radar</span>
                  </h1>
                  <span className="hidden sm:inline-flex items-center rounded-md border border-slate-700/80 bg-slate-900/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                    Global + India
                  </span>
                </div>
                <div className="flex flex-wrap xl:flex-nowrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="relative flex h-1.5 w-1.5 shrink-0">
                      <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    </span>
                    <span className="text-slate-300 font-medium">
                      Updated {generatedAt ? formatLastUpdatedMins(generatedAt) : '…'}
                    </span>
                  </span>
                  {totalSources > 0 && (
                    <span className="text-slate-500">
                      • <span className="text-slate-300 tabular-nums">{sourcesSucceeded}/{totalSources}</span> sources
                    </span>
                  )}
                  {engineMode && (
                    <span
                      className={`inline-flex items-center rounded-full px-1.5 py-0.2 text-[10px] font-medium border ${
                        engineMode === 'heuristic'
                          ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                          : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
                      }`}
                    >
                      {modeLabel}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Mobile settings quick icon */}
            <button
              type="button"
              onClick={onOpenSettings}
              className="xl:hidden relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-700 hover:text-white transition"
              title="Scrape & GitHub Actions Settings"
              aria-label="Open Settings"
            >
              <Settings className="h-4 w-4" />
              {(localDevAvailable || hasCloudDispatch) && (
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-emerald-400" />
              )}
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap xl:flex-nowrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onPickWinner}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-gradient-to-r from-emerald-500 to-teal-400 px-3 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/20 hover:brightness-110 active:scale-[0.98] transition"
              title="Randomly pick an unseen high-virality Reel topic (Shortcut: W)"
            >
              <Dices className="h-3.5 w-3.5" />
              <span>Pick Random Viral Winner</span>
              {winnerAvailableCount > 0 && (
                <span className="hidden sm:inline rounded bg-slate-950/20 px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                  {winnerAvailableCount}
                </span>
              )}
            </button>

            <div className="inline-flex items-center rounded-lg border border-slate-700/80 bg-slate-900/90 overflow-hidden shrink-0">
              <button
                type="button"
                onClick={onOpenTextReport}
                className="inline-flex items-center gap-1.5 whitespace-nowrap px-2.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white transition"
                title="Open distraction-free full-screen .TXT digest (Shortcut: T)"
              >
                <FileText className="h-3.5 w-3.5 text-cyan-400" />
                <span className="hidden 2xl:inline">Full-Screen</span>
                <span>.TXT View</span>
              </button>
              <button
                type="button"
                onClick={onDownloadTxt}
                className="border-l border-slate-700/80 px-2 py-2 text-slate-300 hover:bg-slate-800 hover:text-emerald-300 transition"
                title="Download viral-feed.txt offline report"
                aria-label="Download viral-feed.txt"
              >
                <Download className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-700/80 bg-slate-900/90 px-2.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-white disabled:opacity-60 transition"
              title="Re-fetch latest viral-feed.json (Shortcut: R)"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-emerald-400' : 'text-slate-400'}`} />
              <span>Refresh Feed</span>
            </button>

            <button
              type="button"
              onClick={onLiveScrape}
              disabled={isScraping}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                isScraping
                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-200 cursor-wait'
                  : localDevAvailable || hasCloudDispatch
                    ? 'border-amber-400/45 bg-amber-500/12 text-amber-300 hover:bg-amber-500/20'
                    : 'border-slate-700/80 bg-slate-900/90 text-slate-300 hover:border-amber-500/40 hover:text-amber-200'
              }`}
              title={
                localDevAvailable
                  ? 'Run live ingestion pipeline locally via /api/scrape'
                  : hasCloudDispatch
                    ? 'Trigger GitHub Actions update-feed.yml workflow'
                    : 'Configure live cloud scrape in Settings'
              }
            >
              {isScraping ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Zap className="h-3.5 w-3.5" />
              )}
              <span>{scrapeStatusText ?? (localDevAvailable ? 'Live Scrape Now' : hasCloudDispatch ? 'Cloud Scrape' : 'Live Scrape')}</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="hidden xl:inline-flex relative h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/90 text-slate-300 hover:border-slate-600 hover:text-white transition"
              title="Scrape & GitHub Actions Settings"
              aria-label="Open Settings"
            >
              <Settings className="h-4 w-4" />
              {(localDevAvailable || hasCloudDispatch) && (
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-emerald-400" />
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
