import Parser from 'rss-parser';
import crypto from 'node:crypto';
import type { RawCandidate, SourceStatus, TopicCategory } from './types.ts';

export const SOURCE_TIMEOUT_MS = 10_000;
export const DEFAULT_USER_AGENT = 'ViralRadar/1.0 (Tech News Reel Ideation Dashboard)';

const rssParser = new Parser({
  timeout: SOURCE_TIMEOUT_MS,
  customFields: {
    item: [
      ['ht:approx_traffic', 'approxTraffic'],
      ['media:description', 'mediaDescription'],
      ['content:encoded', 'contentEncoded'],
      ['dc:creator', 'creator'],
      ['ht:news_item', 'newsItems'],
    ],
  },
});

export function makeId(input: string): string {
  return crypto.createHash('sha1').update(input).digest('hex').slice(0, 12);
}

export function normalizeUrl(raw: string): string {
  try {
    const u = new URL(raw.trim());
    u.hash = '';
    const dropParams = [
      'utm_source',
      'utm_medium',
      'utm_campaign',
      'utm_term',
      'utm_content',
      'oc',
      'ref',
      'source',
      'fbclid',
      'gclid',
    ];
    for (const p of dropParams) u.searchParams.delete(p);
    u.pathname = u.pathname.replace(/\/+$/, '') || '/';
    return u.toString().toLowerCase();
  } catch {
    return raw.trim().toLowerCase();
  }
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCodePoint(parseInt(dec, 10)));
}

export function stripHtml(input: string | undefined | null): string {
  if (!input) return '';
  return decodeHtmlEntities(
    String(input)
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim();
}

export function truncate(input: string, maxLen: number): string {
  const clean = input.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, Math.max(0, maxLen - 1));
  const lastSpace = sliced.lastIndexOf(' ');
  const trimmed = lastSpace > maxLen * 0.65 ? sliced.slice(0, lastSpace) : sliced;
  return `${trimmed.replace(/[,;:\-–—]+$/, '').trimEnd()}…`;
}

export function safeIsoDate(input: string | number | Date | undefined | null): string {
  if (!input) return new Date().toISOString();
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return new Date().toISOString();
  const now = Date.now();
  // Guard against wildly future dates from buggy feeds
  if (d.getTime() > now + 3_600_000) return new Date(now).toISOString();
  return d.toISOString();
}

export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = SOURCE_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers = new Headers(options.headers);
    if (!headers.has('User-Agent')) {
      headers.set('User-Agent', DEFAULT_USER_AGENT);
    }
    const res = await fetch(url, {
      ...options,
      headers,
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    return res;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchText(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = SOURCE_TIMEOUT_MS,
): Promise<string> {
  const res = await fetchWithTimeout(url, options, timeoutMs);
  return res.text();
}

export async function fetchJson<T>(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = SOURCE_TIMEOUT_MS,
): Promise<T> {
  const res = await fetchWithTimeout(url, options, timeoutMs);
  return (await res.json()) as T;
}

export interface RssFeedConfig {
  name: string;
  url: string;
  category: TopicCategory;
  region?: 'india' | 'global';
  limit?: number;
  transformTitle?: (title: string) => string;
  isGoogleNews?: boolean;
}

const INDIA_SIGNAL_RE =
  /\b(india|indian|delhi|mumbai|bengaluru|bangalore|hyderabad|chennai|pune|isro|cert-?in|upi|aadhaar|meity|trai|jio|airtel|flipkart|zomato|swiggy|ola|tata|reliance|infosys|tcs|wipro|rupee|inr|₹|lakh|crore|govt|modi|rbi|npci|bhim|digilocker|paytm|phonepe)\b/i;

export function detectRegion(text: string, fallback: 'india' | 'global' = 'global'): 'india' | 'global' {
  if (fallback === 'india') return 'india';
  return INDIA_SIGNAL_RE.test(text) ? 'india' : 'global';
}

export async function fetchRssFeed(config: RssFeedConfig): Promise<RawCandidate[]> {
  const xml = await fetchText(config.url, {
    headers: {
      Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
    },
  });

  const feed = await rssParser.parseString(xml);
  const items = (feed.items ?? []).slice(0, config.limit ?? 16);

  return items
    .map((item): RawCandidate | null => {
      const rawTitle = stripHtml(item.title ?? '');
      if (!rawTitle) return null;

      let title = config.transformTitle ? config.transformTitle(rawTitle) : rawTitle;
      if (config.isGoogleNews) {
        title = title.replace(/\s+-\s+[^-]{2,45}$/, '').trim();
      }
      const link = (item.link ?? item.guid ?? '').trim();
      if (!link || !/^https?:\/\//i.test(link)) return null;

      const extended = item as unknown as Record<string, unknown>;
      const contentEncoded = typeof extended.contentEncoded === 'string' ? stripHtml(extended.contentEncoded) : '';
      const mediaDesc = typeof extended.mediaDescription === 'string' ? stripHtml(extended.mediaDescription) : '';
      const snippet = stripHtml(item.contentSnippet ?? '');
      const fullContent = stripHtml(item.content ?? '');
      const rssSummary = stripHtml(item.summary ?? '');

      // Google Trends RSS embeds related article headlines inside ht:news_item
      let trendsContext = '';
      if (Array.isArray(extended.newsItems)) {
        const titles = extended.newsItems
          .map((ni) => {
            const obj = ni as Record<string, unknown>;
            const rawNewsTitle = obj['ht:news_item_title'];
            const rawSrc = obj['ht:news_item_source'];
            const t = Array.isArray(rawNewsTitle) ? String(rawNewsTitle[0] ?? '') : String(rawNewsTitle ?? '');
            const s = Array.isArray(rawSrc) ? String(rawSrc[0] ?? '') : String(rawSrc ?? '');
            const cleanT = stripHtml(t);
            const cleanS = stripHtml(s);
            return cleanT ? (cleanS ? `${cleanT} (${cleanS})` : cleanT) : '';
          })
          .filter(Boolean)
          .slice(0, 4);
        trendsContext = titles.join('. ');
      }

      // Pick the richest clean text available (up to 950 chars) so we can build 4-5 real summary points
      const candidatesText = [trendsContext, contentEncoded, fullContent, rssSummary, mediaDesc, snippet]
        .filter((t) => t.length > 0)
        .sort((a, b) => b.length - a.length);
      const summary = truncate(candidatesText[0] ?? '', 950);
      const approxTraffic =
        typeof extended.approxTraffic === 'string' ? extended.approxTraffic.trim() : undefined;

      const combined = `${title} ${summary}`;
      return {
        id: makeId(`${config.name}:${normalizeUrl(link)}`),
        title: truncate(title, 180),
        summary,
        url: link,
        sourceName: config.name,
        category: config.category,
        publishedAt: safeIsoDate(item.isoDate ?? item.pubDate),
        region: detectRegion(combined, config.region ?? 'global'),
        rawMetrics: approxTraffic ? { approxTraffic } : {},
      };
    })
    .filter((c): c is RawCandidate => c !== null);
}

export interface SourceTask {
  name: string;
  category: TopicCategory;
  run: () => Promise<RawCandidate[]>;
}

export async function runSourceTask(task: SourceTask): Promise<{
  candidates: RawCandidate[];
  status: SourceStatus;
}> {
  const start = Date.now();
  try {
    const candidates = await task.run();
    return {
      candidates,
      status: {
        name: task.name,
        category: task.category,
        ok: true,
        itemCount: candidates.length,
        durationMs: Date.now() - start,
      },
    };
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    return {
      candidates: [],
      status: {
        name: task.name,
        category: task.category,
        ok: false,
        itemCount: 0,
        durationMs: Date.now() - start,
        error: truncate(error, 140),
      },
    };
  }
}
