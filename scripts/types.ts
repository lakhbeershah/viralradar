export type TopicCategory =
  | 'ai-tech'
  | 'github'
  | 'apps-tools'
  | 'space-future'
  | 'cyber-india'
  | 'breaking';

export type TopicRegion = 'india' | 'global';

export type ViralArchetype =
  | 'Free Open-Source Gem'
  | 'Big Tech Drop'
  | 'Urgent Cyber Alert'
  | 'Future Shock'
  | 'Secret AI Tool'
  | 'India Spotlight';

export interface ViralTopicCard {
  id: string;
  title: string;
  category: TopicCategory;
  region: TopicRegion;
  viralScore: number; // 0 - 100
  viralArchetype: ViralArchetype;
  velocityBadge: string;
  summaryBullets: string[]; // 3 - 5 concise factual points capturing full news/repo context
  hinglishHook: string;
  whyItCanGoViral: string;
  visualIdea: string;
  reelScriptOutline: [string, string, string];
  sourceName: string;
  sourceUrl: string;
  relatedSources?: { name: string; url: string }[];
  publishedAt: string; // ISO timestamp
  popularityMetrics?: {
    stars?: number;
    starsToday?: number;
    points?: number;
    upvotes?: number;
    likes?: number;
  };
  popularityScore?: number; // Unified virality/star ranking metric for 48h leaderboard
}

export interface RawMetrics {
  stars?: number;
  starsToday?: number;
  forks?: number;
  language?: string;
  points?: number;
  comments?: number;
  pointsPerHour?: number;
  upvotes?: number;
  trendingScore?: number;
  likes?: number;
  isShowHn?: boolean;
  repoAgeDays?: number;
  clusterSize?: number;
  approxTraffic?: string;
}

export interface RawCandidate {
  id: string;
  title: string;
  summary: string;
  url: string;
  sourceName: string;
  category: TopicCategory;
  publishedAt: string;
  region: TopicRegion;
  rawMetrics: RawMetrics;
  relatedSources?: { name: string; url: string }[];
  preScore?: number;
  boostReasons?: string[];
}

export interface SourceStatus {
  name: string;
  category: TopicCategory;
  ok: boolean;
  itemCount: number;
  durationMs: number;
  error?: string;
}

export interface ViralFeedPayload {
  generatedAt: string;
  engineMode: 'llm' | 'heuristic' | 'hybrid';
  llmModel?: string;
  totalSourcesScanned: number;
  sourcesSucceeded: number;
  totalRawItems: number;
  totalCandidatesPassed: number;
  sourceStatuses: SourceStatus[];
  cards: ViralTopicCard[];
  archive48h?: ViralTopicCard[]; // Broader rolling 48h high-virality pool for 30m/6h/24h/48h filtering
}

export interface HistoryCacheEntry {
  url: string;
  normalizedUrl: string;
  title: string;
  firstSeenAt: string;
  lastSeenAt: string;
  card: ViralTopicCard;
  scoredBy: 'llm' | 'heuristic';
}

export interface HistoryCache {
  updatedAt: string;
  entries: Record<string, HistoryCacheEntry>;
}
