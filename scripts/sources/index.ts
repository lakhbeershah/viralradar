import { runSourceTask, type SourceTask } from '../http.ts';
import type { RawCandidate, SourceStatus } from '../types.ts';
import { appsToolsSources } from './appsTools.ts';
import { bigTechSources } from './bigtech.ts';
import { breakingSources } from './breaking.ts';
import { cyberIndiaSources } from './cyberIndia.ts';
import { githubSources } from './github.ts';
import { hackerNewsSources } from './hackernews.ts';
import { spaceFutureSources } from './spaceFuture.ts';

export const ALL_SOURCES: SourceTask[] = [
  ...githubSources,
  ...hackerNewsSources,
  ...bigTechSources,
  ...appsToolsSources,
  ...spaceFutureSources,
  ...cyberIndiaSources,
  ...breakingSources,
];

export async function ingestAllSources(): Promise<{
  candidates: RawCandidate[];
  sourceStatuses: SourceStatus[];
}> {
  const settled = await Promise.allSettled(ALL_SOURCES.map((task) => runSourceTask(task)));

  const candidates: RawCandidate[] = [];
  const sourceStatuses: SourceStatus[] = [];

  for (let i = 0; i < settled.length; i++) {
    const result = settled[i];
    const task = ALL_SOURCES[i];
    if (result.status === 'fulfilled') {
      candidates.push(...result.value.candidates);
      sourceStatuses.push(result.value.status);
    } else {
      sourceStatuses.push({
        name: task.name,
        category: task.category,
        ok: false,
        itemCount: 0,
        durationMs: 0,
        error: result.reason instanceof Error ? result.reason.message : String(result.reason),
      });
    }
  }

  return { candidates, sourceStatuses };
}
