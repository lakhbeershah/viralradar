import { fetchRssFeed, type SourceTask } from '../http.ts';

export const spaceFutureSources: SourceTask[] = [
  {
    name: 'Space.com',
    category: 'space-future',
    run: () =>
      fetchRssFeed({
        name: 'Space.com',
        url: 'https://www.space.com/feeds/all',
        category: 'space-future',
        limit: 14,
      }),
  },
  {
    name: 'NASA Breaking News',
    category: 'space-future',
    run: () =>
      fetchRssFeed({
        name: 'NASA Breaking News',
        url: 'https://www.nasa.gov/news-release/feed/',
        category: 'space-future',
        limit: 12,
      }),
  },
];
