import { detectRegion, fetchJson, fetchRssFeed, makeId, truncate, type SourceTask } from '../http.ts';
import type { RawCandidate } from '../types.ts';

interface HfSpace {
  id: string;
  likes?: number;
  trendingScore?: number;
  sdk?: string;
  lastModified?: string;
  cardData?: {
    title?: string;
    short_description?: string;
    emoji?: string;
  };
  tags?: string[];
}

async function fetchHuggingFaceSpaces(): Promise<RawCandidate[]> {
  const spaces = await fetchJson<HfSpace[]>(
    'https://huggingface.co/api/spaces?sort=trendingScore&direction=-1&limit=15',
  );

  return (spaces ?? [])
    .filter((s) => Boolean(s?.id))
    .map((space) => {
      const displayTitle = space.cardData?.title?.trim() || space.id.split('/').pop() || space.id;
      const emoji = space.cardData?.emoji ? `${space.cardData.emoji} ` : '';
      const shortDesc =
        space.cardData?.short_description?.trim() ||
        `Live interactive ${space.sdk || 'AI'} demo trending right now on Hugging Face Spaces.`;
      const title = truncate(`${emoji}${displayTitle} (${space.id}): ${shortDesc}`, 180);
      const likes = space.likes ?? 0;
      const trendingScore = space.trendingScore ?? 0;

      const tagSnippet = space.tags?.length
        ? ` Tags: ${space.tags.filter((t) => !t.startsWith('region:')).slice(0, 5).join(', ')}.`
        : '';

      return {
        id: makeId(`hf-space:${space.id}`),
        title,
        summary: `${shortDesc}.${tagSnippet} Powered by ${space.sdk ?? 'web'} SDK on Hugging Face Spaces. ${likes.toLocaleString()} likes with trending score ${Math.round(trendingScore)}. Interactive browser demo ready to test live.`.replace(/\.\./g, '.'),
        url: `https://huggingface.co/spaces/${space.id}`,
        sourceName: 'Hugging Face Spaces',
        category: 'apps-tools',
        publishedAt: space.lastModified || new Date().toISOString(),
        region: detectRegion(`${space.id} ${shortDesc}`),
        rawMetrics: {
          likes,
          trendingScore,
        },
      };
    });
}

export const appsToolsSources: SourceTask[] = [
  {
    name: 'Product Hunt',
    category: 'apps-tools',
    run: () =>
      fetchRssFeed({
        name: 'Product Hunt',
        url: 'https://www.producthunt.com/feed',
        category: 'apps-tools',
        limit: 16,
      }),
  },
  {
    name: 'Hugging Face Spaces',
    category: 'apps-tools',
    run: fetchHuggingFaceSpaces,
  },
];
