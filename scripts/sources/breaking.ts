import { detectRegion, fetchJson, fetchRssFeed, makeId, stripHtml, truncate, type SourceTask } from '../http.ts';
import type { RawCandidate } from '../types.ts';

interface RedditChildData {
  id: string;
  title: string;
  selftext?: string;
  url?: string;
  permalink: string;
  ups?: number;
  num_comments?: number;
  created_utc?: number;
  stickied?: boolean;
  is_self?: boolean;
  domain?: string;
}

interface RedditListing {
  data?: {
    children?: { data: RedditChildData }[];
  };
}

async function fetchRedditSub(subreddit: string, limit: number): Promise<RawCandidate[]> {
  const url = `https://www.reddit.com/r/${subreddit}/hot.json?limit=${limit}`;
  const data = await fetchJson<RedditListing>(url, {
    headers: {
      'User-Agent': 'ViralRadar/1.0 (by /u/viralradar_bot)',
      Accept: 'application/json',
    },
  });

  const children = data.data?.children ?? [];
  return children
    .map((child) => child.data)
    .filter((post) => post && !post.stickied && Boolean(post.title))
    .map((post): RawCandidate => {
      const targetUrl =
        !post.is_self && post.url && /^https?:\/\//i.test(post.url)
          ? post.url
          : `https://www.reddit.com${post.permalink}`;
      const ups = post.ups ?? 0;
      const comments = post.num_comments ?? 0;
      const textSnippet = post.selftext ? truncate(stripHtml(post.selftext), 600) : '';
      const summary = textSnippet
        ? `${textSnippet} Traction: ${ups.toLocaleString()} upvotes and ${comments} comments on r/${subreddit}.`
        : `Trending on r/${subreddit} with ${ups.toLocaleString()} upvotes and ${comments} comments.`;

      return {
        id: makeId(`reddit:${subreddit}:${post.id}`),
        title: truncate(stripHtml(post.title), 180),
        summary,
        url: targetUrl,
        sourceName: `Reddit r/${subreddit}`,
        category: subreddit.toLowerCase() === 'sideproject' ? 'apps-tools' : 'breaking',
        publishedAt: post.created_utc ? new Date(post.created_utc * 1000).toISOString() : new Date().toISOString(),
        region: detectRegion(`${post.title} ${summary}`),
        rawMetrics: {
          upvotes: ups,
          comments,
        },
      };
    });
}

export const breakingSources: SourceTask[] = [
  {
    name: 'BBC Technology',
    category: 'breaking',
    run: () =>
      fetchRssFeed({
        name: 'BBC Technology',
        url: 'https://feeds.bbci.co.uk/news/technology/rss.xml',
        category: 'breaking',
        limit: 14,
      }),
  },
  {
    name: 'Economic Times Tech',
    category: 'breaking',
    run: () =>
      fetchRssFeed({
        name: 'Economic Times Tech',
        url: 'https://economictimes.indiatimes.com/tech/rssfeeds/13357270.cms',
        category: 'breaking',
        region: 'india',
        limit: 14,
      }),
  },
  {
    name: 'MediaNama',
    category: 'breaking',
    run: () =>
      fetchRssFeed({
        name: 'MediaNama',
        url: 'https://www.medianama.com/feed/',
        category: 'breaking',
        region: 'india',
        limit: 12,
      }),
  },
  {
    name: 'Google Trends India',
    category: 'breaking',
    run: () =>
      fetchRssFeed({
        name: 'Google Trends India',
        url: 'https://trends.google.com/trending/rss?geo=IN',
        category: 'breaking',
        region: 'india',
        limit: 12,
      }),
  },
  {
    name: 'Reddit r/technology',
    category: 'breaking',
    run: () => fetchRedditSub('technology', 15),
  },
  {
    name: 'Reddit r/SideProject',
    category: 'apps-tools',
    run: () => fetchRedditSub('SideProject', 12),
  },
];
