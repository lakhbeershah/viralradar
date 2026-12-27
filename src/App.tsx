import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, RotateCcw, SearchX, WifiOff } from 'lucide-react';
import { CommandBar } from './components/CommandBar';
import { FilterBar } from './components/FilterBar';
import { ScriptModal } from './components/ScriptModal';
import { SettingsModal } from './components/SettingsModal';
import { SourceHealthBar } from './components/SourceHealthBar';
import { TextReportModal } from './components/TextReportModal';
import { Toast, type ToastMessage } from './components/Toast';
import { TopicCard } from './components/TopicCard';
import type {
  CategoryFilter,
  GitHubDispatchSettings,
  SortMode,
  TimeWindow,
  ViralFeedPayload,
  ViralTopicCard,
} from './types';

const TIME_WINDOW_MS: Record<Exclude<TimeWindow, 'all'>, number> = {
  '30m': 30 * 60_000,
  '6h': 6 * 3_600_000,
  '24h': 24 * 3_600_000,
  '48h': 48 * 3_600_000,
};
import { buildFullScriptText, downloadTextFile } from './utils/format';
import {
  clearDispatchSettings,
  loadDispatchSettings,
  loadFilmedIds,
  loadSeenWinnerIds,
  saveDispatchSettings,
  saveFilmedIds,
  saveSeenWinnerIds,
} from './utils/storage';

function buildClientFallbackTxt(feed: ViralFeedPayload): string {
  const header = [
    '='.repeat(90),
    'VIRALRADAR — REEL IDEATION REPORT',
    `Generated: ${feed.generatedAt} | Engine: ${feed.engineMode.toUpperCase()}`,
    `Sources: ${feed.sourcesSucceeded}/${feed.totalSourcesScanned} | Cards: ${feed.cards.length}`,
    '='.repeat(90),
    '',
  ].join('\n');

  const body = feed.cards
    .map((card, i) => `[#${String(i + 1).padStart(2, '0')}] ${buildFullScriptText(card)}`)
    .join('\n\n' + '-'.repeat(90) + '\n\n');

  return `${header}${body}\n`;
}

export default function App() {
  const [feed, setFeed] = useState<ViralFeedPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isScraping, setIsScraping] = useState(false);
  const [scrapeStatusText, setScrapeStatusText] = useState<string | null>(null);
  const [localDevAvailable, setLocalDevAvailable] = useState(false);

  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('48h');
  const [sortMode, setSortMode] = useState<SortMode>('viral');
  const [indiaOnly, setIndiaOnly] = useState(false);
  const [score85Only, setScore85Only] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [filmedIds, setFilmedIds] = useState<Set<string>>(() => loadFilmedIds());
  const [seenWinnerIds, setSeenWinnerIds] = useState<Set<string>>(() => loadSeenWinnerIds());
  const [dispatchSettings, setDispatchSettings] = useState<GitHubDispatchSettings>(() =>
    loadDispatchSettings(),
  );

  const [selectedCard, setSelectedCard] = useState<ViralTopicCard | null>(null);
  const [isWinnerSpotlight, setIsWinnerSpotlight] = useState(false);
  const [textModalOpen, setTextModalOpen] = useState(false);
  const [reportText, setReportText] = useState('');
  const [reportLoading, setReportLoading] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    setToast({ id: Date.now(), text, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const fetchFeed = useCallback(async (showToast = false) => {
    setIsRefreshing(true);
    try {
      const res = await fetch(`./data/viral-feed.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as ViralFeedPayload;
      setFeed(data);
      setError(null);
      if (showToast) notify(`Feed refreshed (${data.cards.length} ideas loaded)`);
      return data;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to load viral-feed.json';
      setError(msg);
      if (showToast) notify(`Refresh failed: ${msg}`, 'error');
      return null;
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [notify]);

  const fetchTextReport = useCallback(async (): Promise<string> => {
    setReportLoading(true);
    try {
      const res = await fetch(`./data/viral-feed.txt?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const text = await res.text();
        setReportText(text);
        return text;
      }
    } catch {
      // Fallback to generating report from loaded JSON
    } finally {
      setReportLoading(false);
    }
    const fallback = feed ? buildClientFallbackTxt(feed) : 'No feed data loaded yet.';
    setReportText(fallback);
    return fallback;
  }, [feed]);

  // Initial load + detect local Vite dev middleware (only on local hosts to avoid 404 on GitHub Pages)
  useEffect(() => {
    void fetchFeed(false);
    const host = window.location.hostname;
    const isLocalHost =
      host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.local');
    if (!isLocalHost) return;

    fetch('/api/health', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; mode?: string } | null) => {
        if (data?.ok && data.mode === 'local-dev') {
          setLocalDevAvailable(true);
        }
      })
      .catch(() => {
        setLocalDevAvailable(false);
      });
  }, [fetchFeed]);

  // Unified deduplicated pool combining Top 24 cards + broader 48h archive (including mega-star GitHub repos)
  const allCards = useMemo(() => {
    const primary = feed?.cards ?? [];
    const archive = feed?.archive48h ?? [];
    if (archive.length === 0) return primary;
    const byId = new Map<string, ViralTopicCard>();
    for (const c of [...primary, ...archive]) {
      const key = c.sourceUrl.toLowerCase();
      const prev = byId.get(key);
      if (!prev || (c.popularityScore ?? c.viralScore) > (prev.popularityScore ?? prev.viralScore)) {
        byId.set(key, c);
      }
    }
    return Array.from(byId.values());
  }, [feed]);

  const matchesNonTimeFilters = useCallback(
    (card: ViralTopicCard, ignoreCategory = false) => {
      if (!showHidden && filmedIds.has(card.id)) return false;
      if (!ignoreCategory && activeCategory !== 'all' && card.category !== activeCategory) return false;
      if (indiaOnly && card.region !== 'india') return false;
      if (score85Only && card.viralScore < 85) return false;
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const hay = `${card.title} ${(card.summaryBullets ?? []).join(' ')} ${card.hinglishHook} ${card.sourceName} ${card.viralArchetype} ${card.visualIdea} ${card.whyItCanGoViral} ${card.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    },
    [showHidden, filmedIds, activeCategory, indiaOnly, score85Only, searchQuery],
  );

  const isInTimeWindow = useCallback((card: ViralTopicCard, win: TimeWindow, nowMs: number) => {
    if (win === 'all') return true;
    const ts = new Date(card.publishedAt).getTime();
    if (Number.isNaN(ts)) return false;
    return nowMs - ts <= TIME_WINDOW_MS[win];
  }, []);

  // Category counts inside active time window
  const categoryCounts = useMemo(() => {
    const nowMs = Date.now();
    const counts: Record<CategoryFilter, number> = {
      all: 0,
      'ai-tech': 0,
      github: 0,
      'apps-tools': 0,
      'space-future': 0,
      'cyber-india': 0,
      breaking: 0,
    };
    for (const c of allCards) {
      if (!isInTimeWindow(c, timeWindow, nowMs)) continue;
      if (!matchesNonTimeFilters(c, true)) continue;
      counts.all++;
      counts[c.category] = (counts[c.category] ?? 0) + 1;
    }
    return counts;
  }, [allCards, timeWindow, isInTimeWindow, matchesNonTimeFilters]);

  // Live item counts for each time filter (30m / 6h / 24h / 48h / all)
  const timeWindowCounts = useMemo(() => {
    const nowMs = Date.now();
    const counts: Record<TimeWindow, number> = { '30m': 0, '6h': 0, '24h': 0, '48h': 0, all: 0 };
    for (const c of allCards) {
      if (!matchesNonTimeFilters(c, false)) continue;
      counts.all++;
      if (isInTimeWindow(c, '48h', nowMs)) counts['48h']++;
      if (isInTimeWindow(c, '24h', nowMs)) counts['24h']++;
      if (isInTimeWindow(c, '6h', nowMs)) counts['6h']++;
      if (isInTimeWindow(c, '30m', nowMs)) counts['30m']++;
    }
    return counts;
  }, [allCards, matchesNonTimeFilters, isInTimeWindow]);

  const visibleCards = useMemo(() => {
    const nowMs = Date.now();
    const filtered = allCards.filter(
      (card) => isInTimeWindow(card, timeWindow, nowMs) && matchesNonTimeFilters(card, false),
    );

    return filtered.sort((a, b) => {
      if (sortMode === 'popular') {
        const popDiff = (b.popularityScore ?? b.viralScore) - (a.popularityScore ?? a.viralScore);
        if (popDiff !== 0) return popDiff;
        return (b.popularityMetrics?.stars ?? 0) - (a.popularityMetrics?.stars ?? 0);
      }
      if (sortMode === 'latest') {
        return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
      }
      // Default: viral score descending, tie-break by popularity/stars then recency
      if (b.viralScore !== a.viralScore) return b.viralScore - a.viralScore;
      const popDiff = (b.popularityScore ?? 0) - (a.popularityScore ?? 0);
      if (popDiff !== 0) return popDiff;
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });
  }, [allCards, timeWindow, sortMode, isInTimeWindow, matchesNonTimeFilters]);

  const handleTimeWindowChange = useCallback((win: TimeWindow) => {
    setTimeWindow(win);
    // In 48h mode, automatically surface Most Popular mega-viral items first (e.g., 14k+ star repos)
    if (win === '48h') {
      setSortMode('popular');
    } else if (win === '30m') {
      setSortMode('latest');
    } else {
      setSortMode('viral');
    }
  }, []);

  const winnerPool = useMemo(() => {
    const unseenHigh = allCards.filter(
      (c) => !filmedIds.has(c.id) && !seenWinnerIds.has(c.id) && c.viralScore >= 82,
    );
    if (unseenHigh.length > 0) return unseenHigh;
    const anyHigh = allCards.filter((c) => !filmedIds.has(c.id) && c.viralScore >= 82);
    if (anyHigh.length > 0) return anyHigh;
    return allCards.filter((c) => !filmedIds.has(c.id));
  }, [allCards, filmedIds, seenWinnerIds]);

  const handlePickWinner = useCallback(() => {
    if (allCards.length === 0) return;
    const pool = winnerPool.length > 0 ? winnerPool : allCards;
    // Avoid picking the exact same card twice in a row if pool has > 1 item
    const filtered = selectedCard && pool.length > 1 ? pool.filter((c) => c.id !== selectedCard.id) : pool;
    const picked = filtered[Math.floor(Math.random() * filtered.length)];
    if (!picked) return;

    setSeenWinnerIds((prev) => {
      const next = new Set(prev);
      next.add(picked.id);
      if (next.size > 200) {
        const trimmed = Array.from(next).slice(-100);
        const set = new Set(trimmed);
        saveSeenWinnerIds(set);
        return set;
      }
      saveSeenWinnerIds(next);
      return next;
    });

    setIsWinnerSpotlight(true);
    setSelectedCard(picked);
  }, [allCards, winnerPool, selectedCard]);

  const handleToggleFilmed = useCallback(
    (id: string) => {
      setFilmedIds((prev) => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
          notify('Restored card to active board', 'info');
        } else {
          next.add(id);
          notify('Marked as Filmed & hidden from board');
        }
        saveFilmedIds(next);
        return next;
      });
    },
    [notify],
  );

  const handleOpenTextReport = useCallback(() => {
    setTextModalOpen(true);
    void fetchTextReport();
  }, [fetchTextReport]);

  const handleDownloadTxt = useCallback(async () => {
    const text = reportText || (await fetchTextReport());
    downloadTextFile('viral-feed.txt', text);
    notify('Downloaded viral-feed.txt');
  }, [reportText, fetchTextReport, notify]);

  const runCloudDispatch = useCallback(
    async (overrideSettings?: GitHubDispatchSettings) => {
      const cfg = overrideSettings ?? dispatchSettings;
      if (!cfg.ownerRepo || !cfg.token) {
        setSettingsOpen(true);
        notify('Add your GitHub repo & PAT in Settings to trigger cloud scrapes.', 'info');
        return;
      }

      const [owner, repo] = cfg.ownerRepo.split('/').map((s) => s.trim());
      if (!owner || !repo) {
        setSettingsOpen(true);
        notify('Owner/Repo must be in format "owner/repo".', 'error');
        return;
      }

      setIsScraping(true);
      setScrapeStatusText('Dispatching…');
      const headers = {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      };

      try {
        const dispatchTime = Date.now() - 5_000;
        const dispatchRes = await fetch(
          `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${cfg.workflowFile}/dispatches`,
          {
            method: 'POST',
            headers,
            body: JSON.stringify({ ref: cfg.branch || 'main' }),
          },
        );
        if (!dispatchRes.ok) {
          throw new Error(`GitHub dispatch failed (HTTP ${dispatchRes.status}). Check repo & PAT permissions.`);
        }

        notify('GitHub Actions scrape triggered! Waiting for completion…', 'info');
        setScrapeStatusText('Queued…');

        // Poll workflow run status for up to 3 minutes
        let completed = false;
        for (let attempt = 0; attempt < 24; attempt++) {
          await new Promise((r) => setTimeout(r, 7_500));
          const runsRes = await fetch(
            `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${cfg.workflowFile}/runs?event=workflow_dispatch&per_page=5`,
            { headers },
          );
          if (!runsRes.ok) continue;
          const runsData = (await runsRes.json()) as {
            workflow_runs?: {
              id: number;
              status: string;
              conclusion: string | null;
              created_at: string;
            }[];
          };
          const recent = (runsData.workflow_runs ?? []).find(
            (r) => new Date(r.created_at).getTime() >= dispatchTime,
          );
          if (!recent) continue;

          if (recent.status === 'in_progress') setScrapeStatusText('Scraping…');
          if (recent.status === 'completed') {
            completed = true;
            if (recent.conclusion === 'success') {
              await fetchFeed(false);
              notify('Cloud scrape finished! Dashboard updated.');
            } else {
              notify(`Workflow ended with status: ${recent.conclusion}`, 'error');
            }
            break;
          }
        }

        if (!completed) {
          notify('Workflow still running on GitHub. Click Refresh Feed shortly.', 'info');
        }
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Cloud scrape failed', 'error');
      } finally {
        setIsScraping(false);
        setScrapeStatusText(null);
      }
    },
    [dispatchSettings, fetchFeed, notify],
  );

  const handleLiveScrape = useCallback(async () => {
    if (localDevAvailable) {
      setIsScraping(true);
      setScrapeStatusText('Scraping 20 feeds…');
      try {
        const res = await fetch('/api/scrape', { method: 'POST' });
        const data = (await res.json()) as { ok: boolean; feed?: ViralFeedPayload; error?: string };
        if (!res.ok || !data.ok || !data.feed) {
          throw new Error(data.error ?? `HTTP ${res.status}`);
        }
        setFeed(data.feed);
        setReportText('');
        notify(`Live scrape complete! ${data.feed.cards.length} fresh ideas ranked.`);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Local scrape failed', 'error');
      } finally {
        setIsScraping(false);
        setScrapeStatusText(null);
      }
      return;
    }

    await runCloudDispatch();
  }, [localDevAvailable, runCloudDispatch, notify]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;
      if (selectedCard || textModalOpen || settingsOpen) return;

      if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key.toLowerCase() === 'w') {
        handlePickWinner();
      } else if (e.key.toLowerCase() === 't') {
        handleOpenTextReport();
      } else if (e.key.toLowerCase() === 'r') {
        void fetchFeed(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCard, textModalOpen, settingsOpen, handlePickWinner, handleOpenTextReport, fetchFeed]);

  const selectedIndex = selectedCard
    ? visibleCards.findIndex((c) => c.id === selectedCard.id)
    : -1;

  const hasCloudDispatch = Boolean(dispatchSettings.ownerRepo && dispatchSettings.token);
  const filmedInCurrentFeed = allCards.filter((c) => filmedIds.has(c.id)).length;
  const totalActiveCount = allCards.length - (showHidden ? 0 : filmedInCurrentFeed);

  const resetAllFilters = () => {
    setActiveCategory('all');
    setTimeWindow('all');
    setSortMode('viral');
    setIndiaOnly(false);
    setScore85Only(false);
    setSearchQuery('');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <CommandBar
        generatedAt={feed?.generatedAt ?? null}
        sourcesSucceeded={feed?.sourcesSucceeded ?? 0}
        totalSources={feed?.totalSourcesScanned ?? 0}
        engineMode={feed?.engineMode ?? null}
        llmModel={feed?.llmModel}
        isRefreshing={isRefreshing}
        isScraping={isScraping}
        scrapeStatusText={scrapeStatusText}
        localDevAvailable={localDevAvailable}
        hasCloudDispatch={hasCloudDispatch}
        winnerAvailableCount={winnerPool.length}
        onPickWinner={handlePickWinner}
        onOpenTextReport={handleOpenTextReport}
        onDownloadTxt={() => void handleDownloadTxt()}
        onRefresh={() => void fetchFeed(true)}
        onLiveScrape={() => void handleLiveScrape()}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <FilterBar
        ref={searchInputRef}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
        categoryCounts={categoryCounts}
        timeWindow={timeWindow}
        onTimeWindowChange={handleTimeWindowChange}
        timeWindowCounts={timeWindowCounts}
        sortMode={sortMode}
        onSortModeChange={setSortMode}
        indiaOnly={indiaOnly}
        onToggleIndia={() => setIndiaOnly((v) => !v)}
        score85Only={score85Only}
        onToggleScore85={() => setScore85Only((v) => !v)}
        showHidden={showHidden}
        onToggleShowHidden={() => setShowHidden((v) => !v)}
        filmedCount={filmedInCurrentFeed}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        visibleCount={visibleCards.length}
        totalActiveCount={totalActiveCount}
      />

      {/* Main Responsive Card Grid */}
      <main className="flex-1 w-full max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 py-2">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="h-72 rounded-2xl border border-slate-800/80 bg-slate-900/50 animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mx-auto max-w-lg rounded-2xl border border-rose-500/30 bg-rose-950/20 p-8 text-center space-y-3 my-10">
            <WifiOff className="h-9 w-9 text-rose-400 mx-auto" />
            <h2 className="font-display text-lg font-bold text-white">Couldn’t load viral-feed.json</h2>
            <p className="text-sm text-slate-400">
              {error}. Run <code className="text-emerald-300 font-mono">npm run ingest</code> first to generate real live data.
            </p>
            <button
              type="button"
              onClick={() => void fetchFeed(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry Load
            </button>
          </div>
        ) : visibleCards.length === 0 ? (
          <div className="mx-auto max-w-md rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center space-y-3 my-10">
            <SearchX className="h-9 w-9 text-slate-500 mx-auto" />
            <h2 className="font-display text-lg font-bold text-slate-100">
              No stories in this {timeWindow !== 'all' ? `${timeWindow} window` : 'filter view'}
            </h2>
            <p className="text-sm text-slate-400">
              {timeWindow === '30m'
                ? 'Nothing published in the exact last 30 minutes. Widen the window to 6h, 24h, or 48h Most Popular!'
                : 'Try widening your time window or clearing search/quick toggles.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {timeWindow !== '6h' && timeWindowCounts['6h'] > 0 && (
                <button
                  type="button"
                  onClick={() => handleTimeWindowChange('6h')}
                  className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 transition"
                >
                  6h ({timeWindowCounts['6h']})
                </button>
              )}
              {timeWindow !== '24h' && timeWindowCounts['24h'] > 0 && (
                <button
                  type="button"
                  onClick={() => handleTimeWindowChange('24h')}
                  className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 transition"
                >
                  24h ({timeWindowCounts['24h']})
                </button>
              )}
              {timeWindow !== '48h' && timeWindowCounts['48h'] > 0 && (
                <button
                  type="button"
                  onClick={() => handleTimeWindowChange('48h')}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 border border-amber-400/40 px-3 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/30 transition"
                >
                  ⭐ Top 48h ({timeWindowCounts['48h']})
                </button>
              )}
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition"
              >
                <Flame className="h-3.5 w-3.5" />
                Reset Filters
              </button>
              {filmedInCurrentFeed > 0 && !showHidden && (
                <button
                  type="button"
                  onClick={() => setShowHidden(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 transition"
                >
                  Show Filmed ({filmedInCurrentFeed})
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
            {visibleCards.map((card, index) => (
              <TopicCard
                key={card.id}
                card={card}
                index={index}
                isFilmed={filmedIds.has(card.id)}
                onOpenBlueprint={(c) => {
                  setIsWinnerSpotlight(false);
                  setSelectedCard(c);
                }}
                onToggleFilmed={handleToggleFilmed}
                onNotify={notify}
              />
            ))}
          </div>
        )}
      </main>

      {feed && <SourceHealthBar feed={feed} />}

      <ScriptModal
        card={selectedCard}
        isWinnerSpotlight={isWinnerSpotlight}
        isFilmed={selectedCard ? filmedIds.has(selectedCard.id) : false}
        canNavigatePrev={selectedIndex > 0}
        canNavigateNext={selectedIndex >= 0 && selectedIndex < visibleCards.length - 1}
        onClose={() => {
          setSelectedCard(null);
          setIsWinnerSpotlight(false);
        }}
        onPrev={() => {
          if (selectedIndex > 0) {
            setIsWinnerSpotlight(false);
            setSelectedCard(visibleCards[selectedIndex - 1]);
          }
        }}
        onNext={() => {
          if (selectedIndex >= 0 && selectedIndex < visibleCards.length - 1) {
            setIsWinnerSpotlight(false);
            setSelectedCard(visibleCards[selectedIndex + 1]);
          }
        }}
        onPickAnotherWinner={handlePickWinner}
        onToggleFilmed={handleToggleFilmed}
        onNotify={notify}
      />

      <TextReportModal
        open={textModalOpen}
        reportText={reportText}
        isLoading={reportLoading}
        onClose={() => setTextModalOpen(false)}
        onNotify={notify}
      />

      <SettingsModal
        open={settingsOpen}
        localDevAvailable={localDevAvailable}
        settings={dispatchSettings}
        onSave={(next) => {
          setDispatchSettings(next);
          saveDispatchSettings(next);
          notify('Settings saved to localStorage');
        }}
        onClear={() => {
          clearDispatchSettings();
          const reset = loadDispatchSettings();
          setDispatchSettings({ ...reset, token: '' });
          notify('Cleared saved GitHub PAT', 'info');
        }}
        onClose={() => setSettingsOpen(false)}
        onTriggerTestDispatch={() => void runCloudDispatch()}
      />

      <Toast toast={toast} />
    </div>
  );
}
