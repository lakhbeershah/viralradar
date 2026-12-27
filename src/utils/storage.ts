import type { GitHubDispatchSettings } from '../types';

const FILMED_KEY = 'viralradar:filmedIds:v1';
const SEEN_WINNERS_KEY = 'viralradar:seenWinnerIds:v1';
const DISPATCH_KEY = 'viralradar:githubDispatch:v1';

function inferDefaultOwnerRepo(): string {
  if (typeof window === 'undefined') return '';
  const host = window.location.hostname;
  if (host.endsWith('.github.io')) {
    const owner = host.replace(/\.github\.io$/i, '');
    const seg = window.location.pathname.split('/').filter(Boolean)[0];
    if (owner && seg) return `${owner}/${seg}`;
  }
  return '';
}

export function loadStringSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((v): v is string => typeof v === 'string'));
    }
  } catch {
    // ignore storage errors
  }
  return new Set();
}

export function saveStringSet(key: string, values: Set<string>): void {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(values)));
  } catch {
    // ignore quota errors
  }
}

export const loadFilmedIds = (): Set<string> => loadStringSet(FILMED_KEY);
export const saveFilmedIds = (ids: Set<string>): void => saveStringSet(FILMED_KEY, ids);

export const loadSeenWinnerIds = (): Set<string> => loadStringSet(SEEN_WINNERS_KEY);
export const saveSeenWinnerIds = (ids: Set<string>): void => saveStringSet(SEEN_WINNERS_KEY, ids);

export function loadDispatchSettings(): GitHubDispatchSettings {
  const defaults: GitHubDispatchSettings = {
    ownerRepo: inferDefaultOwnerRepo(),
    workflowFile: 'update-feed.yml',
    branch: 'main',
    token: '',
  };
  try {
    const raw = localStorage.getItem(DISPATCH_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GitHubDispatchSettings>;
    return {
      ownerRepo: parsed.ownerRepo?.trim() || defaults.ownerRepo,
      workflowFile: parsed.workflowFile?.trim() || defaults.workflowFile,
      branch: parsed.branch?.trim() || defaults.branch,
      token: parsed.token?.trim() || '',
    };
  } catch {
    return defaults;
  }
}

export function saveDispatchSettings(settings: GitHubDispatchSettings): void {
  try {
    localStorage.setItem(DISPATCH_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export function clearDispatchSettings(): void {
  try {
    localStorage.removeItem(DISPATCH_KEY);
  } catch {
    // ignore storage errors
  }
}
