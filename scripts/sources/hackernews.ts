import { detectRegion, fetchJson, makeId, stripHtml, truncate, type SourceTask } from '../http.ts';
import type { RawCandidate } from '../types.ts';

interface HNItem {
  id: number;
  title?: string;
  url?: string;
  text?: string;
  score?: number;
  descendants?: number;
  time?: number;
  type?: string;
  kids?: number[];
  deleted?: boolean;
  dead?: boolean;
}

async function fetchTopCommentSnippet(kids?: number[]): Promise<string> {
  if (!kids || kids.length === 0) return '';
  try {
    const comment = await fetchJson<HNItem>(
      `https://hacker-news.firebaseio.com/v0/item/${kids[0]}.json`,
      {},
      3_500,
    );
    if (!comment || comment.deleted || comment.dead || !comment.text) return '';
    return truncate(stripHtml(comment.text).replace(/^"+|"+$/g, '').replace(/"/g, "'"), 175);
  } catch {
    return '';
  }
}

async function fetchHackerNews(): Promise<RawCandidate[]> {
  const ids = await fetchJson<number[]>('https://hacker-news.firebaseio.com/v0/topstories.json');
  const top40 = (ids ?? []).slice(0, 40);

  const settled = await Promise.allSettled(
    top40.map((id) => fetchJson<HNItem>(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, {}, 7_000)),
  );

  const nowMs = Date.now();
  const candidates: RawCandidate[] = [];

  for (const res of settled) {
    if (res.status !== 'fulfilled' || !res.value?.title) continue;
    const item = res.value;
    if (item.type && item.type !== 'story') continue;

    const title = item.title!.trim();
    const score = item.score ?? 0;
    const comments = item.descendants ?? 0;
    const createdMs = item.time ? item.time * 1000 : nowMs;
    const ageHours = Math.max(0.4, (nowMs - createdMs) / 3_600_000);
    const pointsPerHour = Math.round((score / ageHours) * 10) / 10;
    const isShowHn = /^Show HN:/i.test(title);

    // Keep high-velocity discussions or Show HN launches
    if (!isShowHn && pointsPerHour < 18 && score < 120) continue;

    const targetUrl =
      item.url && /^https?:\/\//i.test(item.url)
        ? item.url
        : `https://news.ycombinator.com/item?id=${item.id}`;
    const snippet = item.text ? truncate(stripHtml(item.text), 520) : '';
    let domain = '';
    try {
      domain = new URL(targetUrl).hostname.replace(/^www\./, '');
    } catch {
      domain = 'news.ycombinator.com';
    }
    const summary = snippet
      ? `${snippet} | Link: ${domain}. | Traction: ${score} upvotes, ${comments} comments (~${pointsPerHour} pts/hr on HN).`
      : `Hosted on ${domain} — reached ${score} upvotes and ${comments} comments (~${pointsPerHour} pts/hr on Hacker News).`;

    candidates.push({
      id: makeId(`hn:${item.id}`),
      title: truncate(title, 180),
      summary,
      url: targetUrl,
      sourceName: isShowHn ? 'Hacker News (Show HN)' : 'Hacker News',
      category: 'ai-tech',
      publishedAt: new Date(createdMs).toISOString(),
      region: detectRegion(`${title} ${summary}`),
      rawMetrics: {
        points: score,
        comments,
        pointsPerHour,
        isShowHn,
      },
    });
  }

  const topItems = candidates
    .sort((a, b) => (b.rawMetrics.pointsPerHour ?? 0) - (a.rawMetrics.pointsPerHour ?? 0))
    .slice(0, 18);

  // Enrich top 10 HN stories that have no self-text with their #1 community comment for real discussion context
  const rawById = new Map<string, HNItem>();
  for (const res of settled) {
    if (res.status === 'fulfilled' && res.value?.id) {
      rawById.set(makeId(`hn:${res.value.id}`), res.value);
    }
  }
  await Promise.allSettled(
    topItems.slice(0, 10).map(async (cand) => {
      const raw = rawById.get(cand.id);
      if (!raw || raw.text) return;
      const topComment = await fetchTopCommentSnippet(raw.kids);
      if (topComment) {
        cand.summary = `${cand.summary} Top HN comment: "${topComment}"`;
      }
    }),
  );

  return topItems;
}

export const hackerNewsSources: SourceTask[] = [
  {
    name: 'Hacker News',
    category: 'ai-tech',
    run: fetchHackerNews,
  },
];
