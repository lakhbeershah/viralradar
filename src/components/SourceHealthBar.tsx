import { useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import type { ViralFeedPayload } from '../types';

interface SourceHealthBarProps {
  feed: ViralFeedPayload;
}

export function SourceHealthBar({ feed }: SourceHealthBarProps) {
  const [open, setOpen] = useState(false);
  const failed = feed.sourceStatuses.filter((s) => !s.ok);

  return (
    <footer className="w-full max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-10">
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/50 overflow-hidden">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs text-slate-400 hover:text-slate-200 transition"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <Activity className="h-3.5 w-3.5 text-emerald-400" />
            <span className="font-semibold text-slate-200">Source Health Telemetry</span>
            <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 font-mono text-[11px] text-emerald-300 tabular-nums">
              {feed.sourcesSucceeded}/{feed.totalSourcesScanned} live
            </span>
            {failed.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 border border-amber-500/30 px-2 py-0.5 font-mono text-[11px] text-amber-300 tabular-nums">
                <AlertTriangle className="h-3 w-3" />
                {failed.length} skipped
              </span>
            )}
            <span className="hidden sm:inline text-slate-500">
              • {feed.totalRawItems} raw → {feed.totalCandidatesPassed} filtered → {feed.cards.length} top / {feed.archive48h?.length ?? feed.cards.length} 48h archive
            </span>
          </div>
          <div className="inline-flex items-center gap-1 text-[11px] text-slate-400">
            <span>{open ? 'Hide details' : 'Inspect feeds'}</span>
            {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </div>
        </button>

        {open && (
          <div className="border-t border-slate-800/80 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-2">
            {feed.sourceStatuses.map((s) => (
              <div
                key={s.name}
                className={`rounded-lg border px-2.5 py-2 text-[11px] flex items-start justify-between gap-2 ${
                  s.ok
                    ? 'border-slate-800 bg-slate-950/60'
                    : 'border-rose-500/30 bg-rose-500/[0.06]'
                }`}
                title={s.error ?? `${s.itemCount} items fetched in ${s.durationMs}ms`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-200 truncate">
                    {s.ok ? (
                      <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="h-3 w-3 shrink-0 text-rose-400" />
                    )}
                    <span className="truncate">{s.name}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 truncate mt-0.5">
                    {s.ok ? `${s.itemCount} items • ${s.durationMs}ms` : s.error ?? 'Failed'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 px-1">
        <span>
          ViralRadar — Built for India + Global Tech Reels Creators. Press{' '}
          <kbd className="rounded border border-slate-800 bg-slate-900 px-1 py-0.2 font-mono text-slate-400">/</kbd> search,{' '}
          <kbd className="rounded border border-slate-800 bg-slate-900 px-1 py-0.2 font-mono text-slate-400">W</kbd> winner,{' '}
          <kbd className="rounded border border-slate-800 bg-slate-900 px-1 py-0.2 font-mono text-slate-400">T</kbd> .TXT report,{' '}
          <kbd className="rounded border border-slate-800 bg-slate-900 px-1 py-0.2 font-mono text-slate-400">R</kbd> refresh.
        </span>
        <span>Auto-updated every 30 min via GitHub Actions</span>
      </div>
    </footer>
  );
}
