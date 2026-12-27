import { fetchRssFeed, type SourceTask } from '../http.ts';

export const bigTechSources: SourceTask[] = [
  {
    name: 'Techmeme',
    category: 'ai-tech',
    run: () =>
      fetchRssFeed({
        name: 'Techmeme',
        url: 'https://www.techmeme.com/feed.xml',
        category: 'ai-tech',
        limit: 16,
      }),
  },
  {
    name: 'The Verge',
    category: 'ai-tech',
    run: () =>
      fetchRssFeed({
        name: 'The Verge',
        url: 'https://www.theverge.com/rss/index.xml',
        category: 'ai-tech',
        limit: 15,
      }),
  },
  {
    name: 'TechCrunch',
    category: 'ai-tech',
    run: () =>
      fetchRssFeed({
        name: 'TechCrunch',
        url: 'https://techcrunch.com/feed/',
        category: 'ai-tech',
        limit: 15,
      }),
  },
  {
    name: 'Google Official Blog',
    category: 'ai-tech',
    run: () =>
      fetchRssFeed({
        name: 'Google Official Blog',
        url: 'https://blog.google/rss/',
        category: 'ai-tech',
        limit: 12,
      }),
  },
];
