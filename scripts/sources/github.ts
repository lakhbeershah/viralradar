import * as cheerio from 'cheerio';
import { detectRegion, fetchJson, fetchText, makeId, type SourceTask } from '../http.ts';
import type { RawCandidate } from '../types.ts';

interface GitHubRepoItem {
  id: number;
  full_name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  created_at: string;
  pushed_at: string;
  topics?: string[];
}

interface GitHubSearchResponse {
  items?: GitHubRepoItem[];
}

function getDateDaysAgo(days: number): string {
  const d = new Date(Date.now() - days * 86_400_000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

async function fetchGitHubVelocityRepos(): Promise<RawCandidate[]> {
  const since = getDateDaysAgo(7);
  const url = `https://api.github.com/search/repositories?q=created:>${since}&sort=stars&order=desc&per_page=20`;
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const data = await fetchJson<GitHubSearchResponse>(url, { headers });
  const now = Date.now();

  return (data.items ?? []).map((repo) => {
    const createdMs = new Date(repo.created_at).getTime();
    const ageDays = Math.max(0.5, (now - createdMs) / 86_400_000);
    const starsPerDay = Math.round(repo.stargazers_count / ageDays);
    const desc = repo.description?.trim() || 'New breakout open-source project gaining rapid developer traction on GitHub.';
    const langText = repo.language ? ` [${repo.language}]` : '';
    const topicsText = repo.topics?.length ? ` Topics: ${repo.topics.slice(0, 6).join(', ')}.` : '';

    return {
      id: makeId(`gh-api:${repo.full_name}`),
      title: `${repo.full_name}${langText}: ${desc}`.slice(0, 180),
      summary: `${desc}.${topicsText} Built in ${repo.language || 'open-source stack'}. Gained ${repo.stargazers_count.toLocaleString()} stars and ${repo.forks_count.toLocaleString()} forks in ${Math.max(1, Math.round(ageDays))} days (~${starsPerDay.toLocaleString()} stars/day).`.replace(/\.\./g, '.'),
      url: repo.html_url,
      sourceName: 'GitHub Breakout API',
      category: 'github',
      publishedAt: repo.created_at || new Date().toISOString(),
      region: detectRegion(`${repo.full_name} ${desc}`),
      rawMetrics: {
        stars: repo.stargazers_count,
        starsToday: starsPerDay,
        forks: repo.forks_count,
        language: repo.language ?? undefined,
        repoAgeDays: Number(ageDays.toFixed(1)),
      },
    };
  });
}

function parseCompactCount(text: string): number {
  const cleaned = text.replace(/,/g, '').trim();
  const match = cleaned.match(/([\d.]+)\s*([kKmM]?)/);
  if (!match) return 0;
  const val = parseFloat(match[1]);
  const suffix = match[2].toLowerCase();
  if (suffix === 'k') return Math.round(val * 1000);
  if (suffix === 'm') return Math.round(val * 1_000_000);
  return Math.round(val);
}

async function fetchGitHubTrendingDaily(): Promise<RawCandidate[]> {
  const html = await fetchText('https://github.com/trending?since=daily', {
    headers: {
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  const $ = cheerio.load(html);
  const results: RawCandidate[] = [];
  const nowIso = new Date().toISOString();

  $('article.Box-row').each((idx, el) => {
    if (idx >= 18) return false;
    const row = $(el);
    const rawHref = row.find('h2 a').attr('href')?.trim() ?? '';
    if (!rawHref) return;

    const fullName = rawHref.replace(/^\//, '').replace(/\s+/g, '');
    if (!fullName.includes('/')) return;

    const desc = row.find('p').first().text().replace(/\s+/g, ' ').trim();
    const language = row.find('[itemprop="programmingLanguage"]').first().text().trim() || undefined;
    const totalStarsText = row.find('a[href$="/stargazers"]').first().text().trim();
    const forksText = row.find('a[href$="/forks"]').first().text().trim();
    const todayText = row.find('span.float-sm-right, span.d-inline-block.float-sm-right').last().text().trim();

    const stars = parseCompactCount(totalStarsText);
    const forks = parseCompactCount(forksText);
    const starsTodayMatch = todayText.match(/([\d,]+)\s+stars?\s+today/i);
    const starsToday = starsTodayMatch ? parseCompactCount(starsTodayMatch[1]) : 0;

    const summary = desc || 'Trending open-source repository surging on GitHub Trending today.';
    const langTag = language ? ` [${language}]` : '';
    const langSentence = language ? `Primary language: ${language}.` : 'Open-source stack on GitHub.';
    const statsParts = [];
    if (starsToday > 0) statsParts.push(`+${starsToday.toLocaleString()} stars today`);
    if (stars > 0) statsParts.push(`${stars.toLocaleString()} total stars`);
    if (forks > 0) statsParts.push(`${forks.toLocaleString()} forks`);
    const statsSentence = statsParts.length > 0 ? `Momentum: ${statsParts.join(', ')}.` : '';

    results.push({
      id: makeId(`gh-trending:${fullName}`),
      title: `${fullName}${langTag}: ${summary}`.slice(0, 180),
      summary: `${summary}. ${langSentence} ${statsSentence} Ranked among today's top repositories on GitHub Trending.`.replace(/\.\./g, '.').trim(),
      url: `https://github.com/${fullName}`,
      sourceName: 'GitHub Trending',
      category: 'github',
      publishedAt: nowIso,
      region: detectRegion(`${fullName} ${summary}`),
      rawMetrics: {
        stars,
        starsToday,
        forks,
        language,
      },
    });
  });

  if (results.length === 0) {
    throw new Error('Parsed 0 rows from GitHub Trending HTML');
  }
  return results;
}

export const githubSources: SourceTask[] = [
  {
    name: 'GitHub Breakout API',
    category: 'github',
    run: fetchGitHubVelocityRepos,
  },
  {
    name: 'GitHub Trending',
    category: 'github',
    run: fetchGitHubTrendingDaily,
  },
];
