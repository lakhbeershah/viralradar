import { fetchRssFeed, type SourceTask } from '../http.ts';

export const cyberIndiaSources: SourceTask[] = [
  {
    name: 'The Hacker News',
    category: 'cyber-india',
    run: () =>
      fetchRssFeed({
        name: 'The Hacker News',
        url: 'https://feeds.feedburner.com/TheHackersNews',
        category: 'cyber-india',
        limit: 14,
      }),
  },
  {
    name: 'BleepingComputer',
    category: 'cyber-india',
    run: () =>
      fetchRssFeed({
        name: 'BleepingComputer',
        url: 'https://www.bleepingcomputer.com/feed/',
        category: 'cyber-india',
        limit: 14,
      }),
  },
  {
    name: 'Google News India Cyber & ISRO',
    category: 'cyber-india',
    run: () =>
      fetchRssFeed({
        name: 'Google News India Cyber & ISRO',
        url: 'https://news.google.com/rss/search?q=(CERT-In+OR+%22cyber+attack%22+India+OR+%22data+leak%22+India+OR+ISRO)&hl=en-IN&gl=IN&ceid=IN:en',
        category: 'cyber-india',
        region: 'india',
        isGoogleNews: true,
        limit: 14,
      }),
  },
];
