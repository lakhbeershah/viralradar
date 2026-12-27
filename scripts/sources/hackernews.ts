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
    const snippet = item.text ? truncate(stripHtml(item.text), 260) : '';
    const summary = snippet
      ? `${snippet} (${score} pts, ${comments} comments, ${pointsPerHour} pts/hr on HN)`
      : `${isShowHn ? 'New Show HN developer launch. ' : 'Trending on Hacker News. '}${score} upvotes and ${comments} comments (~${pointsPerHour} pts/hr).`;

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

  return candidates
    .sort((a, b) => (b.rawMetrics.pointsPerHour ?? 0) - (a.rawMetrics.pointsPerHour ?? 0))
    .slice(0, 18);
}

export const hackerNewsSources: SourceTask[] = [
  {
    name: 'Hacker News',
    category: 'ai-tech',
    run: fetchHackerNews,
  },
];
