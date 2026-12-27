import type { ViralFeedPayload } from './types.ts';

function formatRelativeAge(iso: string, refMs: number): string {
  const diffMins = Math.max(0, Math.round((refMs - new Date(iso).getTime()) / 60_000));
  if (diffMins < 60) return `${diffMins}m ago`;
  const hrs = Math.floor(diffMins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function formatTextReport(payload: ViralFeedPayload): string {
  const refMs = new Date(payload.generatedAt).getTime();
  const divider = '='.repeat(78);
  const subDivider = '-'.repeat(78);

  const lines: string[] = [];
  lines.push(divider);
  lines.push('VIRALRADAR — AI TECH & BREAKING NEWS REEL IDEATION REPORT (GLOBAL + INDIA EDITION)');
  lines.push(divider);
  lines.push(
    `Generated   : ${new Date(payload.generatedAt).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    })} IST (${payload.generatedAt})`,
  );
  lines.push(
    `Engine Mode : ${payload.engineMode.toUpperCase()}${payload.llmModel ? ` (${payload.llmModel})` : ' (Deterministic Heuristic Scorer)'}`,
  );
  lines.push(
    `Sources     : ${payload.sourcesSucceeded}/${payload.totalSourcesScanned} live | ${payload.totalRawItems} raw items fetched | ${payload.cards.length} top Reel ideas ranked`,
  );
  lines.push(divider);
  lines.push('');

  payload.cards.forEach((card, index) => {
    const rank = String(index + 1).padStart(2, '0');
    const regionLabel = card.region === 'india' ? 'INDIA' : 'GLOBAL';
    const age = formatRelativeAge(card.publishedAt, refMs);
    const scoreTier =
      card.viralScore >= 85 ? 'MEGA VIRAL' : card.viralScore >= 75 ? 'STRONG TREND' : 'WATCHLIST';

    lines.push(`[#${rank}] ${card.title}`);
    lines.push(
      `Score: ${card.viralScore}/100 (${scoreTier}) | Archetype: ${card.viralArchetype} | Region: ${regionLabel} | Category: ${card.category.toUpperCase()}`,
    );
    lines.push(`Velocity: ${card.velocityBadge} | Source: ${card.sourceName} (${age})`);
    lines.push('');
    lines.push(`  KEY SUMMARY POINTS:`);
    (card.summaryBullets ?? []).forEach((pt) => {
      lines.push(`  • ${pt}`);
    });
    lines.push('');
    lines.push(`  3-SEC HINGLISH HOOK:`);
    lines.push(`  "${card.hinglishHook}"`);
    lines.push('');
    lines.push(`  45-SEC REEL SCRIPT OUTLINE:`);
    card.reelScriptOutline.forEach((step, sIdx) => {
      lines.push(`  ${sIdx + 1}. ${step}`);
    });
    lines.push('');
    lines.push(`  VISUAL / SCREEN-RECORD IDEA:`);
    lines.push(`  ${card.visualIdea}`);
    lines.push('');
    lines.push(`  WHY IT CAN GO VIRAL:`);
    lines.push(`  ${card.whyItCanGoViral}`);
    lines.push('');
    lines.push(`  PRIMARY SOURCE: ${card.sourceUrl}`);
    if (card.relatedSources?.length) {
      lines.push(
        `  CROSS-SOURCES : ${card.relatedSources.map((s) => `${s.name} -> ${s.url}`).join(' | ')}`,
      );
    }
    lines.push(subDivider);
    lines.push('');
  });

  if (payload.archive48h && payload.archive48h.length > 0) {
    const mega48h = [...payload.archive48h]
      .sort((a, b) => (b.popularityScore ?? b.viralScore) - (a.popularityScore ?? a.viralScore))
      .slice(0, 12);
    lines.push('48-HOUR MEGA-VIRAL & MOST POPULAR LEADERBOARD');
    lines.push(subDivider);
    mega48h.forEach((c, idx) => {
      const stars = c.popularityMetrics?.stars ? ` | ⭐ ${c.popularityMetrics.stars.toLocaleString()} stars` : '';
      lines.push(
        `${String(idx + 1).padStart(2, '0')}. [${c.viralScore}] ${c.title}${stars} (${c.sourceName}) -> ${c.sourceUrl}`,
      );
    });
    lines.push('');
  }

  lines.push('SOURCE HEALTH TELEMETRY');
  lines.push(subDivider);
  for (const s of payload.sourceStatuses) {
    const badge = s.ok ? '[OK]  ' : '[FAIL]';
    const detail = s.ok ? `${s.itemCount} items in ${s.durationMs}ms` : `Error: ${s.error ?? 'Unknown'}`;
    lines.push(`${badge} ${s.name.padEnd(32)} (${s.category.padEnd(12)}) — ${detail}`);
  }
  lines.push(divider);
  lines.push('End of ViralRadar report. Generated automatically for fast offline & full-screen review.');
  lines.push('');

  return lines.join('\n');
}
