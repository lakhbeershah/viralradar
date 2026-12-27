import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Copy,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';
import type { ViralTopicCard } from '../types';
import {
  copyToClipboard,
  formatRelativeTime,
  getArchetypeClass,
  getScoreStyle,
} from '../utils/format';

interface TopicCardProps {
  card: ViralTopicCard;
  isFilmed: boolean;
  index: number;
  onOpenBlueprint: (card: ViralTopicCard) => void;
  onToggleFilmed: (id: string) => void;
  onNotify: (msg: string) => void;
}

export function TopicCard({
  card,
  isFilmed,
  index,
  onOpenBlueprint,
  onToggleFilmed,
  onNotify,
}: TopicCardProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedHook, setCopiedHook] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const scoreStyle = getScoreStyle(card.viralScore);
  const archetypeClass = getArchetypeClass(card.viralArchetype);
  const relativeTime = formatRelativeTime(card.publishedAt);
  const summaryPoints = card.summaryBullets ?? [];

  const handleCopySummary = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const text = `${card.title}\n${summaryPoints.map((pt) => `• ${pt}`).join('\n')}`;
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedSummary(true);
      onNotify('Summary points copied!');
      setTimeout(() => setCopiedSummary(false), 1800);
    }
  };

  const handleCopyHook = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = await copyToClipboard(card.hinglishHook);
    if (ok) {
      setCopiedHook(true);
      onNotify('3-sec Hinglish hook copied!');
      setTimeout(() => setCopiedHook(false), 1800);
    }
  };

  return (
    <article
      style={{ animationDelay: `${Math.min(index * 28, 280)}ms` }}
      className={`animate-card-in glass-card group relative flex flex-col rounded-2xl border overflow-hidden transition-all duration-200 ${
        isFilmed
          ? 'border-slate-800/70 opacity-60 hover:opacity-95'
          : 'border-slate-800/90 hover:border-slate-600/90 hover:-translate-y-0.5 hover:shadow-xl ' +
            scoreStyle.glowClass
      }`}
    >
      {/* Top Viral Score Accent Bar */}
      <div className="h-[3px] w-full bg-slate-900">
        <div
          className={`h-full bg-gradient-to-r ${scoreStyle.barClass}`}
          style={{ width: `${Math.max(8, card.viralScore)}%` }}
        />
      </div>

      <div className="flex flex-1 flex-col p-4 gap-3">
        {/* Top Row: Score Pill + Archetype + Region + Velocity */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 font-mono text-xs font-bold tabular-nums ${scoreStyle.pillClass}`}
              title={scoreStyle.label}
            >
              <span>{card.viralScore}</span>
              <span className="text-[10px] font-sans font-semibold opacity-80">
                {card.viralScore >= 85 ? 'MEGA' : card.viralScore >= 75 ? 'HOT' : 'WATCH'}
              </span>
            </span>

            <span
              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10.5px] font-semibold ${archetypeClass}`}
            >
              {card.viralArchetype}
            </span>
          </div>

          <span
            className="inline-flex items-center gap-1 rounded-md border border-slate-700/70 bg-slate-900/90 px-1.5 py-0.5 text-[11px] font-medium text-slate-300"
            title={card.region === 'india' ? 'India Focus' : 'Global Trend'}
          >
            <span aria-hidden="true">{card.region === 'india' ? '🇮🇳' : '🌐'}</span>
            <span className="text-[10px] uppercase tracking-wider text-slate-400">
              {card.region === 'india' ? 'IN' : 'GLB'}
            </span>
          </span>
        </div>

        {/* Velocity & Star Popularity Badge */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="inline-flex items-center rounded-full bg-slate-800/90 border border-slate-700/60 px-2.5 py-0.5 font-medium text-slate-200 truncate">
              {card.velocityBadge}
            </span>
            {card.popularityMetrics?.stars && card.popularityMetrics.stars >= 500 && (
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10.5px] font-bold tabular-nums ${
                  card.popularityMetrics.stars >= 10_000
                    ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                    : 'border-violet-400/35 bg-violet-500/10 text-violet-200'
                }`}
                title={`${card.popularityMetrics.stars.toLocaleString()} total GitHub stars`}
              >
                ⭐ {card.popularityMetrics.stars >= 1000
                  ? `${(card.popularityMetrics.stars / 1000).toFixed(1)}k`
                  : card.popularityMetrics.stars}
              </span>
            )}
          </div>
          {isFilmed && (
            <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
              <CheckCircle2 className="h-3 w-3" /> Filmed
            </span>
          )}
        </div>

        {/* Headline + Source + Relative Time */}
        <div className="space-y-1.5">
          <h2
            onClick={() => onOpenBlueprint(card)}
            className="cursor-pointer font-display text-[15.5px] font-bold leading-snug text-slate-50 group-hover:text-white line-clamp-3 transition-colors"
          >
            {card.title}
          </h2>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-slate-400">
            <span className="font-medium text-slate-300">{card.sourceName}</span>
            <span>•</span>
            <span className="tabular-nums">{relativeTime}</span>
            {card.relatedSources && card.relatedSources.length > 0 && (
              <>
                <span>•</span>
                <span className="text-cyan-300 font-medium">
                  +{card.relatedSources.length} cross-source{card.relatedSources.length > 1 ? 's' : ''}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Outside Card: Key Summary Bullet Points (4-5 crisp points) */}
        <div className="rounded-xl border border-cyan-500/20 border-l-[3px] border-l-cyan-400 bg-cyan-500/[0.045] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-cyan-300">
              📌 Summary • {summaryPoints.length} Key Points
            </span>
            <button
              type="button"
              onClick={handleCopySummary}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-semibold transition ${
                copiedSummary
                  ? 'border-cyan-400/50 bg-cyan-500/25 text-cyan-200'
                  : 'border-slate-700/80 bg-slate-900/90 text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200'
              }`}
            >
              {copiedSummary ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              <span>{copiedSummary ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <ul className="space-y-1.5 text-[12.5px] leading-[1.45] text-slate-100/92">
            {summaryPoints.map((point, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span
                  className="mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400/85"
                  aria-hidden="true"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Inline Expandable Drawer: 3-Sec Hinglish Hook + 45-50s Script Outline */}
        {expanded && (
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 space-y-2.5 text-xs">
            <div className="rounded-lg border border-emerald-500/25 border-l-2 border-l-emerald-400 bg-emerald-500/[0.06] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  🎙️ 3-Sec Hinglish Hook
                </span>
                <button
                  type="button"
                  onClick={handleCopyHook}
                  className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold transition ${
                    copiedHook
                      ? 'border-emerald-400/50 bg-emerald-500/25 text-emerald-200'
                      : 'border-slate-700/80 bg-slate-900 text-slate-200 hover:border-emerald-400/50 hover:text-emerald-200'
                  }`}
                >
                  {copiedHook ? <Check className="h-2.5 w-2.5" /> : <Copy className="h-2.5 w-2.5" />}
                  <span>{copiedHook ? 'Copied' : 'Copy Hook'}</span>
                </button>
              </div>
              <p className="text-[12.5px] leading-snug text-slate-100 font-medium">
                “{card.hinglishHook}”
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="font-semibold text-slate-300 uppercase tracking-wider text-[10px]">
                45–50s Script Outline
              </div>
              <ol className="space-y-1.5 text-slate-300 leading-relaxed">
                {card.reelScriptOutline.map((step, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="font-mono text-emerald-400 font-bold shrink-0">{i + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="pt-2 border-t border-slate-800/80 space-y-1">
              <div className="font-semibold text-cyan-300 uppercase tracking-wider text-[10px]">
                Visual / Screen-Record Idea
              </div>
              <p className="text-slate-300 leading-relaxed">{card.visualIdea}</p>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="mt-auto pt-2 flex items-center justify-between gap-2 border-t border-slate-800/70">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenBlueprint(card)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800/90 hover:bg-emerald-500/20 border border-slate-700/80 hover:border-emerald-400/40 px-2.5 py-1.5 text-xs font-semibold text-slate-100 hover:text-emerald-200 transition"
            >
              <Clapperboard className="h-3.5 w-3.5 text-emerald-400" />
              <span>Reel Blueprint</span>
            </button>

            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/80 text-slate-400 hover:border-slate-700 hover:text-white transition"
              title={expanded ? 'Collapse script preview' : 'Quick-expand script outline'}
              aria-label={expanded ? 'Collapse script preview' : 'Expand script outline'}
            >
              {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <a
              href={card.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/80 text-slate-400 hover:border-cyan-400/40 hover:text-cyan-300 transition"
              title={`Open original source: ${card.sourceName}`}
              aria-label={`Open ${card.sourceName}`}
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={() => onToggleFilmed(card.id)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                isFilmed
                  ? 'border-violet-400/40 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25'
                  : 'border-slate-800 bg-slate-900/80 text-slate-400 hover:border-emerald-400/40 hover:text-emerald-300'
              }`}
              title={isFilmed ? 'Restore card to active board' : 'Mark as Filmed / Hide from active board'}
            >
              {isFilmed ? (
                <>
                  <RotateCcw className="h-3 w-3" />
                  <span>Restore</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3 w-3" />
                  <span>Filmed</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
