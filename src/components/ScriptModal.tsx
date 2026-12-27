import { useEffect, useState } from 'react';
import {
  Brain,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Copy,
  Dices,
  ExternalLink,
  RotateCcw,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import type { ViralTopicCard } from '../types';
import {
  buildFullScriptText,
  CATEGORY_LABEL_MAP,
  copyToClipboard,
  formatRelativeTime,
  getArchetypeClass,
  getScoreStyle,
} from '../utils/format';

interface ScriptModalProps {
  card: ViralTopicCard | null;
  isWinnerSpotlight: boolean;
  isFilmed: boolean;
  canNavigatePrev: boolean;
  canNavigateNext: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onPickAnotherWinner: () => void;
  onToggleFilmed: (id: string) => void;
  onNotify: (msg: string) => void;
}

export function ScriptModal({
  card,
  isWinnerSpotlight,
  isFilmed,
  canNavigatePrev,
  canNavigateNext,
  onClose,
  onPrev,
  onNext,
  onPickAnotherWinner,
  onToggleFilmed,
  onNotify,
}: ScriptModalProps) {
  const [copiedHook, setCopiedHook] = useState(false);
  const [copiedFull, setCopiedFull] = useState(false);

  useEffect(() => {
    setCopiedHook(false);
    setCopiedFull(false);
  }, [card?.id]);

  useEffect(() => {
    if (!card) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && canNavigatePrev) onPrev();
      if (e.key === 'ArrowRight' && canNavigateNext) onNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [card, onClose, onPrev, onNext, canNavigatePrev, canNavigateNext]);

  if (!card) return null;

  const scoreStyle = getScoreStyle(card.viralScore);
  const archetypeClass = getArchetypeClass(card.viralArchetype);

  const handleCopyHook = async () => {
    if (await copyToClipboard(card.hinglishHook)) {
      setCopiedHook(true);
      onNotify('3-sec Hinglish hook copied!');
      setTimeout(() => setCopiedHook(false), 1800);
    }
  };

  const handleCopyFull = async () => {
    if (await copyToClipboard(buildFullScriptText(card))) {
      setCopiedFull(true);
      onNotify('Full Reel Blueprint copied to clipboard!');
      setTimeout(() => setCopiedFull(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Full Reel Blueprint"
    >
      <div
        key={card.id}
        onClick={(e) => e.stopPropagation()}
        className={`animate-winner-pop relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border bg-slate-950 shadow-2xl ${
          isWinnerSpotlight
            ? 'border-emerald-400/70 ring-4 ring-emerald-500/20 shadow-emerald-500/20'
            : 'border-slate-700/80 shadow-black/60'
        }`}
      >
        {/* Top Accent Strip */}
        <div className={`h-1.5 w-full bg-gradient-to-r ${scoreStyle.barClass}`} />

        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-800/90 bg-slate-950/95 backdrop-blur-md px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {isWinnerSpotlight ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                Random Viral Winner Picked!
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 uppercase tracking-wider">
                <Clapperboard className="h-4 w-4 text-emerald-400" />
                Full Script & Shoot Blueprint
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {isWinnerSpotlight && (
              <button
                type="button"
                onClick={onPickAnotherWinner}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition"
              >
                <Dices className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Roll Again</span>
              </button>
            )}
            <button
              type="button"
              onClick={onPrev}
              disabled={!canNavigatePrev}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:text-white disabled:opacity-30 transition"
              title="Previous card (←)"
              aria-label="Previous card"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onNext}
              disabled={!canNavigateNext}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:text-white disabled:opacity-30 transition"
              title="Next card (→)"
              aria-label="Next card"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white transition"
              title="Close (Esc)"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-4">
          {/* Badges & Score */}
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-sm font-bold tabular-nums ${scoreStyle.pillClass}`}
            >
              <span>{card.viralScore}/100</span>
              <span className="font-sans text-xs font-semibold opacity-90">{scoreStyle.label}</span>
            </span>
            <span className={`inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-semibold ${archetypeClass}`}>
              {card.viralArchetype}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-200">
              {card.region === 'india' ? '🇮🇳 India' : '🌐 Global'}
            </span>
            <span className="inline-flex items-center rounded-md border border-slate-800 bg-slate-900/70 px-2.5 py-1 text-xs text-slate-300">
              {CATEGORY_LABEL_MAP[card.category]}
            </span>
            <span className="inline-flex items-center rounded-full bg-slate-800/90 px-2.5 py-1 text-xs font-medium text-slate-200">
              {card.velocityBadge}
            </span>
          </div>

          {/* Title & Meta */}
          <div className="space-y-2">
            <h2 className="font-display text-xl sm:text-2xl font-bold leading-snug text-white">
              {card.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Source: <strong className="text-slate-200">{card.sourceName}</strong> • Published{' '}
              <span className="tabular-nums">{formatRelativeTime(card.publishedAt)}</span>
            </p>
          </div>

          {/* Key Summary Points inside Modal */}
          {card.summaryBullets && card.summaryBullets.length > 0 && (
            <div className="rounded-xl border border-cyan-500/25 border-l-4 border-l-cyan-400 bg-cyan-500/[0.05] p-4 space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                📌 Key Summary Points
              </span>
              <ul className="space-y-1.5 text-sm leading-relaxed text-slate-100">
                {card.summaryBullets.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" aria-hidden="true" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 3-Sec Hinglish Hook */}
          <div className="rounded-xl border border-emerald-500/30 border-l-4 border-l-emerald-400 bg-emerald-500/[0.08] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                🎙️ 3-Second Spoken Hinglish Hook
              </span>
              <button
                type="button"
                onClick={handleCopyHook}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-slate-950/70 px-2.5 py-1 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20 transition"
              >
                {copiedHook ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedHook ? 'Copied Hook' : 'Copy Hook'}
              </button>
            </div>
            <p className="text-base sm:text-lg font-semibold leading-relaxed text-white">
              “{card.hinglishHook}”
            </p>
          </div>

          {/* 3-Step 45-50s Script Timeline */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              📝 45–50 Second Reel Script Outline
            </h3>
            <div className="relative space-y-4 pl-6 before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-px before:bg-slate-700/80">
              {card.reelScriptOutline.map((step, idx) => {
                const badgeColors = [
                  'bg-emerald-500 text-slate-950',
                  'bg-cyan-500 text-slate-950',
                  'bg-amber-400 text-slate-950',
                ];
                return (
                  <div key={idx} className="relative">
                    <span
                      className={`absolute -left-6 top-0.5 flex h-5 w-5 items-center justify-center rounded-full font-mono text-[11px] font-bold ${badgeColors[idx] ?? badgeColors[0]}`}
                    >
                      {idx + 1}
                    </span>
                    <p className="text-sm leading-relaxed text-slate-100">{step}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Visual Idea + Psychology Trigger */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/[0.06] p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-300">
                <Video className="h-4 w-4" />
                <span>What to Show on Screen</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-200">{card.visualIdea}</p>
            </div>

            <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                <Brain className="h-4 w-4" />
                <span>Why Audiences Care</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-200">{card.whyItCanGoViral}</p>
            </div>
          </div>

          {/* Secondary Cluster Sources */}
          {card.relatedSources && card.relatedSources.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Cross-Source Coverage ({card.relatedSources.length + 1} sources matched)
              </div>
              <div className="flex flex-wrap gap-2">
                {card.relatedSources.map((src, i) => (
                  <a
                    key={i}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/70 px-2.5 py-1 text-xs font-medium text-cyan-300 hover:border-cyan-400/50 hover:text-cyan-200 transition"
                  >
                    <span>{src.name}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyFull}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition"
              >
                {copiedFull ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copiedFull ? 'Full Script Copied!' : 'Copy Full Script'}</span>
              </button>

              <a
                href={card.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-100 transition"
              >
                <span>Open Original Source</span>
                <ExternalLink className="h-4 w-4 text-cyan-400" />
              </a>
            </div>

            <button
              type="button"
              onClick={() => onToggleFilmed(card.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition ${
                isFilmed
                  ? 'border-violet-400/40 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-emerald-400/40 hover:text-emerald-300'
              }`}
            >
              {isFilmed ? <RotateCcw className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
              <span>{isFilmed ? 'Restore to Board' : 'Mark as Filmed'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
