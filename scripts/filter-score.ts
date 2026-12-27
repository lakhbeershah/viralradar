import { normalizeUrl } from './http.ts';
import type { RawCandidate } from './types.ts';

const NOISE_BLACKLIST_RE =
  /\b(quarterly earnings|q1\b|q2\b|q3\b|q4\s+results?|appoints\s+cfo|webinar|whitepaper|white paper|sponsored|stock dividend|minor bugfix|minor bug fix|earnings call|fiscal year|investor relations|press release:\s*board|nsfw|porn|hentai|explicit\s+content|onlyfans)\b/i;

const HIGH_ENGAGEMENT_PATTERNS: { re: RegExp; label: string }[] = [
  { re: /\bopen[- ]source\b/i, label: 'open-source' },
  { re: /\bfree alternative\b/i, label: 'free alternative' },
  { re: /\bflying(\s+car)?\b/i, label: 'flying' },
  { re: /\brobot(s|ic|ics)?\b/i, label: 'robot' },
  { re: /\bgemini\b/i, label: 'Gemini' },
  { re: /\bgpt(-\d+)?|chatgpt\b/i, label: 'GPT' },
  { re: /\bleak(s|ed|ing)?\b/i, label: 'leak' },
  { re: /\bhack(ed|er|s|ing)?\b/i, label: 'hacked' },
  { re: /\bcert-?in\b/i, label: 'CERT-In' },
  { re: /\bscam(s|mers?)?\b/i, label: 'scam' },
  { re: /\bisro\b/i, label: 'ISRO' },
  { re: /\bnasa\b/i, label: 'NASA' },
  { re: /\bban(ned|s)?\b/i, label: 'banned' },
  { re: /\bindia(n)?\b/i, label: 'India' },
  { re: /\bsecret(s)?\b/i, label: 'secret' },
  { re: /\bai video\b/i, label: 'AI video' },
  { re: /\bclone(s|d)?\b/i, label: 'clone' },
  { re: /\bdeepseek\b/i, label: 'DeepSeek' },
  { re: /\bclaude\b/i, label: 'Claude' },
  { re: /\bzero-?day|breach|malware|ransomware\b/i, label: 'cyber-threat' },
];

const NOTABLE_ENTITIES = [
  'gemini',
  'tesla',
  'cert-in',
  'whatsapp',
  'deepseek',
  'openai',
  'flying car',
  'anthropic',
  'claude',
  'nvidia',
  'spacex',
  'starship',
  'isro',
  'nasa',
  'iphone',
  'android',
  'grok',
  'sora',
  'chatgpt',
  'perplexity',
  'upi',
  'aadhaar',
  'meity',
  'telegram',
  'instagram',
  'youtube',
  'microsoft',
  'apple',
  'meta',
  'google',
];

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'your', 'about',
  'have', 'will', 'over', 'more', 'than', 'just', 'what', 'when', 'where', 'how',
  'why', 'now', 'new', 'out', 'all', 'are', 'but', 'not', 'you', 'can', 'its',
  'his', 'her', 'their', 'our', 'has', 'had', 'was', 'were', 'been', 'being',
  'says', 'said', 'could', 'would', 'should', 'after', 'before', 'first', 'best',
  'make', 'makes', 'made', 'using', 'used', 'tool', 'tools', 'app', 'apps', 'tech',
  'news', 'update', 'updates', 'show', 'launch', 'launches', 'launched', 'today',
  'report', 'reports', 'via', 'here', 'free', 'open', 'source', 'code', 'project',
  'repo', 'github', 'video', 'india', 'indian', 'global', 'world', 'users', 'user',
  'people', 'built', 'build', 'release', 'releases', 'released', 'like', 'back',
  'down', 'look', 'turn', 'gets', 'getting', 'give', 'gives', 'need', 'want',
]);

function tokenize(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9-\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w));
  return new Set(words);
}

function extractEntities(text: string): Set<string> {
  const lower = text.toLowerCase();
  const found = new Set<string>();
  for (const entity of NOTABLE_ENTITIES) {
    const escaped = entity.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(lower)) {
      found.add(entity);
    }
  }
  return found;
}

function areSameEvent(a: RawCandidate, b: RawCandidate): boolean {
  if (a.sourceName === b.sourceName) return false;
  const timeDiffHrs =
    Math.abs(new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime()) / 3_600_000;
  if (Number.isFinite(timeDiffHrs) && timeDiffHrs > 18) return false;

  const tokensA = tokenize(a.title);
  const tokensB = tokenize(b.title);
  let sharedTokens = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) sharedTokens++;
  }
  const minSize = Math.max(1, Math.min(tokensA.size, tokensB.size));
  const overlapRatio = sharedTokens / minSize;

  if (sharedTokens >= 3 || (sharedTokens >= 2 && overlapRatio >= 0.45)) {
    return true;
  }

  const entitiesA = extractEntities(a.title);
  const entitiesB = extractEntities(b.title);
  for (const e of entitiesA) {
    if (entitiesB.has(e) && sharedTokens >= 2) {
      return true;
    }
  }

  return false;
}

function candidateQualityScore(c: RawCandidate): number {
  let base = 30;
  const text = `${c.title} ${c.summary}`;
  const reasons: string[] = [];

  // Recency factor (up to +18 pts)
  const ageHrs = Math.max(0, (Date.now() - new Date(c.publishedAt).getTime()) / 3_600_000);
  if (ageHrs <= 2) {
    base += 18;
    reasons.push('Fresh <2h');
  } else if (ageHrs <= 6) {
    base += 14;
    reasons.push('Fresh <6h');
  } else if (ageHrs <= 18) {
    base += 9;
  } else if (ageHrs <= 36) {
    base += 4;
  } else if (ageHrs > 72) {
    base -= 10;
  }

  // GitHub velocity & mega-star popularity boost
  const starsToday = c.rawMetrics.starsToday ?? 0;
  const stars = c.rawMetrics.stars ?? 0;
  const repoAge = c.rawMetrics.repoAgeDays;
  if (c.category === 'github' && stars >= 10_000) {
    base += 30;
    reasons.push(`Mega GitHub ${Math.round(stars / 1000)}k⭐ +30`);
  } else if (
    c.category === 'github' &&
    (starsToday > 150 || (typeof repoAge === 'number' && repoAge <= 7 && stars >= 120))
  ) {
    base += 25;
    reasons.push('GitHub breakout +25');
  } else if (c.category === 'github' && (starsToday > 50 || stars >= 500)) {
    base += 14;
    reasons.push('GitHub traction +14');
  }

  // Hacker News velocity boost (+20)
  const pph = c.rawMetrics.pointsPerHour ?? 0;
  if (pph > 30) {
    base += 20;
    reasons.push('HN velocity +20');
  } else if (c.rawMetrics.isShowHn) {
    base += 12;
    reasons.push('Show HN +12');
  } else if ((c.rawMetrics.points ?? 0) >= 200) {
    base += 10;
  }

  // Reddit / Hugging Face traction
  if ((c.rawMetrics.upvotes ?? 0) >= 1000) {
    base += 18;
    reasons.push('Reddit surge +18');
  } else if ((c.rawMetrics.upvotes ?? 0) >= 250) {
    base += 10;
  }
  if ((c.rawMetrics.trendingScore ?? 0) >= 20 || (c.rawMetrics.likes ?? 0) >= 500) {
    base += 14;
    reasons.push('HF trending +14');
  }

  // High-engagement keyword boost (+15)
  const matchedKeywords = HIGH_ENGAGEMENT_PATTERNS.filter((p) => p.re.test(text)).map((p) => p.label);
  if (matchedKeywords.length > 0) {
    base += 15;
    reasons.push(`Keyword (${matchedKeywords.slice(0, 2).join(', ')}) +15`);
  }
  if (matchedKeywords.length >= 3) {
    base += 6;
  }

  // Cross-source momentum boost (+20)
  const clusterSize = c.rawMetrics.clusterSize ?? 1;
  if (clusterSize >= 2) {
    base += 20;
    reasons.push(`${clusterSize} sources +20`);
  }

  // Slight boost for India-relevant stories (Delhi creator edition)
  if (c.region === 'india') {
    base += 6;
    reasons.push('India relevance +6');
  }

  // Slight boost for visual/demo-friendly sources
  if (c.sourceName === 'Hugging Face Spaces' || c.sourceName === 'GitHub Trending') {
    base += 5;
  }

  c.boostReasons = reasons;
  return base;
}

export function stageOneFilterAndRank(rawItems: RawCandidate[], maxCandidates = 45): RawCandidate[] {
  // 1. Deduplicate by exact normalized URL + apply noise blacklist
  const seenUrls = new Map<string, RawCandidate>();
  for (const item of rawItems) {
    const combined = `${item.title} ${item.summary}`;
    if (NOISE_BLACKLIST_RE.test(combined)) continue;

    // Skip ultra-thin non-informative Google Trends entries without tech/india news context
    if (item.sourceName === 'Google Trends India' && item.title.length < 4) continue;

    const norm = normalizeUrl(item.url);
    const existing = seenUrls.get(norm);
    if (!existing) {
      seenUrls.set(norm, { ...item, relatedSources: item.relatedSources ? [...item.relatedSources] : [] });
    } else {
      // Keep richer metrics / longer summary
      if (item.summary.length > existing.summary.length) existing.summary = item.summary;
      existing.rawMetrics = { ...existing.rawMetrics, ...item.rawMetrics };
      if (existing.sourceName !== item.sourceName) {
        existing.relatedSources = existing.relatedSources ?? [];
        if (!existing.relatedSources.some((r) => r.name === item.sourceName)) {
          existing.relatedSources.push({ name: item.sourceName, url: item.url });
        }
      }
    }
  }

  const deduped = Array.from(seenUrls.values());

  // 2. Cross-source entity/event clustering within 18 hours
  const clusters: RawCandidate[][] = [];
  for (const item of deduped) {
    let placed = false;
    for (const cluster of clusters) {
      if (areSameEvent(cluster[0], item)) {
        cluster.push(item);
        placed = true;
        break;
      }
    }
    if (!placed) clusters.push([item]);
  }

  const merged: RawCandidate[] = clusters.map((cluster) => {
    // Choose richest primary item in cluster (prefer newest + richest metrics)
    cluster.sort((a, b) => {
      const aWeight = (a.summary.length > 40 ? 10 : 0) + (a.rawMetrics.stars ?? 0) / 500 + (a.rawMetrics.points ?? 0) / 100;
      const bWeight = (b.summary.length > 40 ? 10 : 0) + (b.rawMetrics.stars ?? 0) / 500 + (b.rawMetrics.points ?? 0) / 100;
      if (Math.abs(bWeight - aWeight) > 1) return bWeight - aWeight;
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });

    const primary = { ...cluster[0] };
    const uniqueSources = new Map<string, { name: string; url: string }>();
    for (const existing of primary.relatedSources ?? []) {
      if (existing.name !== primary.sourceName) uniqueSources.set(existing.name, existing);
    }
    for (let i = 1; i < cluster.length; i++) {
      const other = cluster[i];
      if (other.sourceName !== primary.sourceName && !uniqueSources.has(other.sourceName)) {
        uniqueSources.set(other.sourceName, { name: other.sourceName, url: other.url });
      }
      if (other.region === 'india') primary.region = 'india';
      if ((other.rawMetrics.starsToday ?? 0) > (primary.rawMetrics.starsToday ?? 0)) {
        primary.rawMetrics = { ...primary.rawMetrics, starsToday: other.rawMetrics.starsToday };
      }
      if ((other.rawMetrics.stars ?? 0) > (primary.rawMetrics.stars ?? 0)) {
        primary.rawMetrics = { ...primary.rawMetrics, stars: other.rawMetrics.stars };
      }
      if ((other.rawMetrics.pointsPerHour ?? 0) > (primary.rawMetrics.pointsPerHour ?? 0)) {
        primary.rawMetrics = { ...primary.rawMetrics, pointsPerHour: other.rawMetrics.pointsPerHour };
      }
    }

    const related = Array.from(uniqueSources.values()).slice(0, 4);
    primary.relatedSources = related.length > 0 ? related : undefined;
    primary.rawMetrics = {
      ...primary.rawMetrics,
      clusterSize: 1 + related.length,
    };
    primary.preScore = candidateQualityScore(primary);
    return primary;
  });

  merged.sort((a, b) => (b.preScore ?? 0) - (a.preScore ?? 0));

  // 3. Diverse Top N selection (allow up to 8 slots per source when building broader 48h pool)
  const MAX_PER_SOURCE = maxCandidates > 50 ? 9 : 5;
  const sourceCounts = new Map<string, number>();
  const selected: RawCandidate[] = [];
  const selectedIds = new Set<string>();

  const canAdd = (c: RawCandidate): boolean => {
    if (selectedIds.has(c.id)) return false;
    return (sourceCounts.get(c.sourceName) ?? 0) < MAX_PER_SOURCE;
  };

  const addCandidate = (c: RawCandidate) => {
    selected.push(c);
    selectedIds.add(c.id);
    sourceCounts.set(c.sourceName, (sourceCounts.get(c.sourceName) ?? 0) + 1);
  };

  // Seed at least up to 4 top items from each of the 6 categories for balanced Reel ideation
  const categories = ['github', 'ai-tech', 'apps-tools', 'space-future', 'cyber-india', 'breaking'] as const;
  for (const cat of categories) {
    let addedForCat = 0;
    for (const c of merged) {
      if (addedForCat >= 4 || selected.length >= maxCandidates) break;
      if (c.category === cat && canAdd(c)) {
        addCandidate(c);
        addedForCat++;
      }
    }
  }

  // Fill remaining slots strictly by preScore descending while respecting per-source cap
  for (const c of merged) {
    if (selected.length >= maxCandidates) break;
    if (canAdd(c)) addCandidate(c);
  }

  return selected.sort((a, b) => (b.preScore ?? 0) - (a.preScore ?? 0));
}
