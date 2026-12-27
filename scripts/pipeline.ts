import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { stageOneFilterAndRank } from './filter-score.ts';
import { formatTextReport } from './formatter.ts';
import { curateViralTopics } from './llm-curator.ts';
import { ingestAllSources } from './sources/index.ts';
import type { HistoryCache, ViralFeedPayload } from './types.ts';

export async function loadDotEnv(rootDir: string): Promise<void> {
  const envPath = path.join(rootDir, '.env');
  if (!existsSync(envPath)) return;

  const content = await readFile(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

async function readHistoryCache(cachePath: string): Promise<HistoryCache> {
  try {
    const raw = await readFile(cachePath, 'utf8');
    const parsed = JSON.parse(raw) as HistoryCache;
    if (parsed && typeof parsed === 'object' && parsed.entries) return parsed;
  } catch {
    // Missing or invalid cache — start fresh
  }
  return { updatedAt: new Date(0).toISOString(), entries: {} };
}

export async function runIngestion(rootDir: string = process.cwd()): Promise<ViralFeedPayload> {
  await loadDotEnv(rootDir);

  const startedAt = Date.now();
  console.log('[ViralRadar] Fetching all configured sources concurrently...');
  const { candidates: rawItems, sourceStatuses } = await ingestAllSources();

  const succeeded = sourceStatuses.filter((s) => s.ok).length;
  console.log(
    `[ViralRadar] Sources done: ${succeeded}/${sourceStatuses.length} succeeded, ${rawItems.length} raw items collected.`,
  );

  for (const status of sourceStatuses) {
    const tag = status.ok ? 'OK  ' : 'FAIL';
    const extra = status.ok ? `${status.itemCount} items (${status.durationMs}ms)` : status.error;
    console.log(`  [${tag}] ${status.name}: ${extra}`);
  }

  const stageOne = stageOneFilterAndRank(rawItems, 75);
  console.log(`[ViralRadar] Stage 1 selected ${stageOne.length} diverse high-velocity candidates.`);

  const dataDir = path.join(rootDir, 'data');
  const publicDataDir = path.join(rootDir, 'public', 'data');
  await mkdir(dataDir, { recursive: true });
  await mkdir(publicDataDir, { recursive: true });

  const cachePath = path.join(dataDir, 'history-cache.json');
  const existingCache = await readHistoryCache(cachePath);

  const { cards, archive48h, engineMode, llmModel, updatedCache } = await curateViralTopics(stageOne, existingCache);

  const payload: ViralFeedPayload = {
    generatedAt: new Date().toISOString(),
    engineMode,
    llmModel,
    totalSourcesScanned: sourceStatuses.length,
    sourcesSucceeded: succeeded,
    totalRawItems: rawItems.length,
    totalCandidatesPassed: stageOne.length,
    sourceStatuses,
    cards,
    archive48h,
  };

  const jsonPath = path.join(publicDataDir, 'viral-feed.json');
  const txtPath = path.join(publicDataDir, 'viral-feed.txt');

  await Promise.all([
    writeFile(jsonPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8'),
    writeFile(txtPath, formatTextReport(payload), 'utf8'),
    writeFile(cachePath, `${JSON.stringify(updatedCache, null, 2)}\n`, 'utf8'),
  ]);

  const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
  console.log(
    `[ViralRadar] Saved ${cards.length} top Reel cards + ${archive48h.length} 48h archive items (${engineMode}) in ${elapsed}s -> public/data/viral-feed.json & .txt`,
  );

  return payload;
}
