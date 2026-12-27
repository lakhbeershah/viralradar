import type { CategoryFilter, TopicCategory, ViralArchetype, ViralTopicCard } from '../types';

export interface CategoryMeta {
  id: CategoryFilter;
  label: string;
  shortLabel: string;
  emoji: string;
  accent: string;
}

export const CATEGORY_TABS: CategoryMeta[] = [
  { id: 'all', label: 'All Top Picks', shortLabel: 'All Picks', emoji: '🔥', accent: 'emerald' },
  { id: 'ai-tech', label: 'AI & Big Tech', shortLabel: 'AI & Tech', emoji: '🤖', accent: 'cyan' },
  { id: 'github', label: 'Viral GitHub Repos', shortLabel: 'GitHub', emoji: '💻', accent: 'violet' },
  { id: 'apps-tools', label: 'Apps & AI Tools', shortLabel: 'AI Tools', emoji: '✨', accent: 'fuchsia' },
  { id: 'space-future', label: 'Space & Future', shortLabel: 'Space', emoji: '🚀', accent: 'sky' },
  { id: 'cyber-india', label: 'Cyber & India Alerts', shortLabel: 'Cyber Alerts', emoji: '🛡️', accent: 'rose' },
  { id: 'breaking', label: 'Global & India Breaking', shortLabel: 'Breaking', emoji: '🌍', accent: 'amber' },
];

export const CATEGORY_LABEL_MAP: Record<TopicCategory, string> = {
  'ai-tech': 'AI & Big Tech',
  github: 'GitHub Repo',
  'apps-tools': 'Apps & AI Tools',
  'space-future': 'Space & Future',
  'cyber-india': 'Cyber & India',
  breaking: 'Breaking News',
};

export function getScoreStyle(score: number): {
  label: string;
  pillClass: string;
  barClass: string;
  glowClass: string;
} {
  if (score >= 85) {
    return {
      label: 'Mega Viral Potential',
      pillClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40',
      barClass: 'from-emerald-400 to-teal-300',
      glowClass: 'shadow-emerald-500/10',
    };
  }
  if (score >= 75) {
    return {
      label: 'Strong Trend',
      pillClass: 'bg-amber-500/15 text-amber-300 border-amber-400/40',
      barClass: 'from-amber-400 to-orange-300',
      glowClass: 'shadow-amber-500/10',
    };
  }
  return {
    label: 'Rising Watch',
    pillClass: 'bg-rose-500/15 text-rose-300 border-rose-400/35',
    barClass: 'from-rose-400 to-pink-300',
    glowClass: 'shadow-rose-500/10',
  };
}

export function getArchetypeClass(archetype: ViralArchetype): string {
  switch (archetype) {
    case 'Free Open-Source Gem':
      return 'bg-violet-500/12 text-violet-300 border-violet-400/30';
    case 'Urgent Cyber Alert':
      return 'bg-rose-500/15 text-rose-300 border-rose-400/35';
    case 'India Spotlight':
      return 'bg-orange-500/12 text-orange-300 border-orange-400/30';
    case 'Future Shock':
      return 'bg-sky-500/12 text-sky-300 border-sky-400/30';
    case 'Secret AI Tool':
      return 'bg-fuchsia-500/12 text-fuchsia-300 border-fuchsia-400/30';
    case 'Big Tech Drop':
    default:
      return 'bg-cyan-500/12 text-cyan-300 border-cyan-400/30';
  }
}

export function formatRelativeTime(iso: string, nowMs: number = Date.now()): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 'just now';
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return 'just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function formatLastUpdatedMins(iso: string, nowMs: number = Date.now()): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 'Unknown';
  const mins = Math.max(0, Math.floor((nowMs - ts) / 60_000));
  if (mins === 0) return 'just now';
  if (mins === 1) return '1 min ago';
  if (mins < 60) return `${mins} mins ago`;
  const hrs = Math.floor(mins / 60);
  return hrs === 1 ? '1 hr ago' : `${hrs} hrs ago`;
}

export function buildFullScriptText(card: ViralTopicCard): string {
  const lines = [
    `🎬 REEL BLUEPRINT — ${card.title}`,
    `Score: ${card.viralScore}/100 | Archetype: ${card.viralArchetype} | Region: ${card.region === 'india' ? 'India' : 'Global'}`,
    `Velocity: ${card.velocityBadge}`,
    '',
    `📌 KEY SUMMARY POINTS:`,
    ...(card.summaryBullets ?? []).map((pt) => `• ${pt}`),
    '',
    `🎙️ 3-SEC HINGLISH HOOK:`,
    `"${card.hinglishHook}"`,
    '',
    `📝 45-SEC SCRIPT OUTLINE:`,
    `1. ${card.reelScriptOutline[0]}`,
    `2. ${card.reelScriptOutline[1]}`,
    `3. ${card.reelScriptOutline[2]}`,
    '',
    `🎥 VISUAL / SCREEN-RECORD IDEA:`,
    card.visualIdea,
    '',
    `🧠 WHY IT CAN GO VIRAL:`,
    card.whyItCanGoViral,
    '',
    `🔗 SOURCE (${card.sourceName}): ${card.sourceUrl}`,
  ];
  if (card.relatedSources?.length) {
    lines.push(
      `🔁 RELATED: ${card.relatedSources.map((s) => `${s.name} (${s.url})`).join(' | ')}`,
    );
  }
  return lines.join('\n');
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
