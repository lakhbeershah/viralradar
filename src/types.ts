export type TopicCategory =
  | 'ai-tech'
  | 'github'
  | 'apps-tools'
  | 'space-future'
  | 'cyber-india'
  | 'breaking';

export type CategoryFilter = 'all' | TopicCategory;

export type TopicRegion = 'india' | 'global';

export type ViralArchetype =
  | 'Free Open-Source Gem'
  | 'Big Tech Drop'
  | 'Urgent Cyber Alert'
  | 'Future Shock'
  | 'Secret AI Tool'
  | 'India Spotlight';

export type TimeWindow = 'all' | '30m' | '6h' | '24h' | '48h';

export type SortMode = 'viral' | 'popular' | 'latest';

export interface ViralTopicCard {
  id: string;
  title: string;
  category: TopicCategory;
  region: TopicRegion;
  viralScore: number;
  viralArchetype: ViralArchetype;
  velocityBadge: string;
  summaryBullets: string[];
  hinglishHook: string;
  whyItCanGoViral: string;
  visualIdea: string;
  reelScriptOutline: [string, string, string];
  sourceName: string;
  sourceUrl: string;
  relatedSources?: { name: string; url: string }[];
  publishedAt: string;
  popularityMetrics?: {
    stars?: number;
    starsToday?: number;
    points?: number;
    upvotes?: number;
    likes?: number;
  };
  popularityScore?: number;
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
  archive48h?: ViralTopicCard[];
}

export interface GitHubDispatchSettings {
  ownerRepo: string;
  workflowFile: string;
  branch: string;
  token: string;
}
