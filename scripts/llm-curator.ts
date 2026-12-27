import { normalizeUrl, truncate } from './http.ts';
import type {
  HistoryCache,
  RawCandidate,
  TopicCategory,
  TopicRegion,
  ViralArchetype,
  ViralTopicCard,
} from './types.ts';

const VALID_CATEGORIES = new Set<TopicCategory>([
  'ai-tech',
  'github',
  'apps-tools',
  'space-future',
  'cyber-india',
  'breaking',
]);

const VALID_ARCHETYPES = new Set<ViralArchetype>([
  'Free Open-Source Gem',
  'Big Tech Drop',
  'Urgent Cyber Alert',
  'Future Shock',
  'Secret AI Tool',
  'India Spotlight',
]);

const CACHE_TTL_MS = 72 * 3_600_000;

function cleanRepoOrHeadline(title: string): string {
  return title
    .replace(/\s+\[[^\]]+\]:/, ':')
    .replace(/\s+/g, ' ')
    .trim();
}

function shortSubject(title: string): string {
  const cleaned = cleanRepoOrHeadline(title).split(':')[0].trim();
  if (cleaned.length <= 46) return cleaned;
  return truncate(title.split(/[—–|]/)[0].trim(), 48);
}

export function buildVelocityBadge(c: RawCandidate): string {
  const parts: string[] = [];
  const starsToday = c.rawMetrics.starsToday ?? 0;
  const stars = c.rawMetrics.stars ?? 0;
  const pph = c.rawMetrics.pointsPerHour ?? 0;
  const cluster = c.rawMetrics.clusterSize ?? 1;
  const ageHrs = Math.max(0, (Date.now() - new Date(c.publishedAt).getTime()) / 3_600_000);

  if (c.category === 'github' && starsToday > 0) {
    parts.push(`🔥 +${starsToday.toLocaleString()} Stars Today`);
  } else if (c.category === 'github' && stars > 0) {
    parts.push(`⭐ ${stars.toLocaleString()} Stars`);
  } else if (pph >= 25) {
    parts.push(`⚡ ${Math.round(pph)} pts/hr on HN`);
  } else if ((c.rawMetrics.upvotes ?? 0) >= 400) {
    parts.push(`🔥 ${c.rawMetrics.upvotes!.toLocaleString()} Upvotes`);
  } else if ((c.rawMetrics.trendingScore ?? 0) >= 10) {
    parts.push(`🚀 HF Trend #${Math.round(c.rawMetrics.trendingScore!)}`);
  } else if (c.rawMetrics.approxTraffic) {
    parts.push(`📈 ${c.rawMetrics.approxTraffic} searches`);
  }

  if (cluster >= 2) {
    parts.push(`⚡ Trending on ${cluster} Sources`);
  } else if (parts.length === 0 && ageHrs <= 2.5) {
    parts.push('🚨 Fresh < 2h ago');
  } else if (parts.length === 0 && ageHrs <= 6) {
    parts.push(`⏱ Fresh < ${Math.max(1, Math.ceil(ageHrs))}h ago`);
  } else if (parts.length === 0) {
    parts.push(c.region === 'india' ? '🇮🇳 Rising in India' : '🌐 Global Momentum');
  }

  return parts.slice(0, 2).join(' · ');
}

function inferArchetype(c: RawCandidate): ViralArchetype {
  const text = `${c.title} ${c.summary}`.toLowerCase();
  if (c.category === 'github') return 'Free Open-Source Gem';
  if (c.category === 'cyber-india' || /\b(cert-?in|hack|breach|scam|leak|malware|ransomware|zero-?day|vulnerability)\b/.test(text)) {
    return 'Urgent Cyber Alert';
  }
  if (
    c.region === 'india' &&
    (c.sourceName === 'Google Trends India' ||
      c.sourceName === 'Economic Times Tech' ||
      c.sourceName === 'MediaNama' ||
      /\b(india|isro|upi|aadhaar|delhi|meity|jio|airtel|rupee|npci|govt|bank)\b/.test(text))
  ) {
    return 'India Spotlight';
  }
  if (c.category === 'space-future' || /\b(nasa|isro|mars|moon|rocket|flying car|humanoid|robot|quantum|fusion|spacex)\b/.test(text)) {
    return 'Future Shock';
  }
  if (c.category === 'apps-tools' || /\b(hugging face|product hunt|free tool|secret|extension|generator|sideproject)\b/.test(text)) {
    return 'Secret AI Tool';
  }
  return 'Big Tech Drop';
}

function computeHeuristicScore(c: RawCandidate): number {
  const pre = c.preScore ?? 45;
  // Map typical preScore range [30..135] smoothly into realistic [66..96] reel virality range
  const mapped = Math.round(52 + pre * 0.36);
  const clamped = Math.max(60, Math.min(96, mapped));
  return clamped;
}

function cleanSentence(s: string): string {
  return s
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/\b(Read more|Continue reading|Click here|The post .* appeared first on .*)\.?$/i, '')
    .replace(/^[-•*·|]\s+/, '')
    .trim();
}

function splitIntoSentences(text: string): string[] {
  if (!text) return [];
  const cleaned = text
    .replace(/\r?\n+/g, '. ')
    .replace(/\s+/g, ' ')
    .replace(/\b(Mr|Mrs|Ms|Dr|Prof|Inc|Ltd|Co|U\.S|U\.K|e\.g|i\.e|vs|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\./gi, '$1<DOT>')
    .replace(/(\d)\.(\d)/g, '$1<DOT>$2');

  return cleaned
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"“‘])|\s+\|\s+/)
    .map((s) => cleanSentence(s.replace(/<DOT>/g, '.')))
    .filter((s) => s.length >= 20);
}

function extractSummaryBullets(c: RawCandidate): string[] {
  const bullets: string[] = [];
  const seenLower = new Set<string>();

  const pushUnique = (raw: string, maxLen = 155) => {
    const cleaned = cleanSentence(raw);
    if (cleaned.length < 18) return;
    const key = cleaned.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 42);
    if (!key || seenLower.has(key)) return;
    // Skip near-duplicate of headline alone
    if (cleaned.toLowerCase() === c.title.toLowerCase()) return;
    seenLower.add(key);
    bullets.push(truncate(cleaned, maxLen));
  };

  // Extract Top HN comment separately BEFORE sentence splitting so quotes aren't broken mid-sentence
  let hnComment = '';
  let mainSummary = c.summary;
  const commentMatch = c.summary.match(/Top HN comment:\s*"([\s\S]*)"$/);
  if (commentMatch) {
    hnComment = cleanSentence(commentMatch[1]);
    mainSummary = c.summary.slice(0, commentMatch.index).trim();
  }

  // Clean trailing duplicate source name from Google News summaries
  if (c.sourceName.startsWith('Google News')) {
    mainSummary = mainSummary.replace(/\s+(NDTV Profit|CNBC TV18|Times of India|The Hindu|Economic Times|Livemint|India Today|Hindustan Times|Business Standard|Moneycontrol|Gadgets 360|TechCrunch)$/i, '').trim();
  }

  // 1. Pull real factual sentences from the fetched article/repo/API summary
  const sentences = splitIntoSentences(mainSummary);
  for (const s of sentences) {
    if (bullets.length >= 4) break;
    // Skip generic boilerplate filler phrases
    if (/^ranked among today's top repositories on github trending\.?$/i.test(s)) continue;
    if (/^community discussion on hacker news/i.test(s)) continue;
    // If Google News summary is literally just the title verbatim, skip duplication
    const titlePrefix = c.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 35);
    const sPrefix = s.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 35);
    if (c.sourceName.startsWith('Google News') && titlePrefix && sPrefix === titlePrefix) continue;
    pushUnique(s);
  }

  // 2. Attach intact Top HN comment bullet ("what people in trending are saying")
  if (hnComment && bullets.length < 5) {
    pushUnique(`Top HN comment: "${truncate(hnComment, 130)}"`, 165);
  }

  // 3. Add structured factual bullets from real metrics & metadata (without duplicating existing stats)
  const hasStatsBullet = bullets.some((b) => /\b(stars|forks|pts\/hr|upvotes|likes)\b/i.test(b));
  if (c.category === 'github' && !hasStatsBullet) {
    const statParts: string[] = [];
    if (c.rawMetrics.starsToday) statParts.push(`+${c.rawMetrics.starsToday.toLocaleString()} stars/day`);
    if (c.rawMetrics.stars) statParts.push(`${c.rawMetrics.stars.toLocaleString()} total stars`);
    if (c.rawMetrics.forks) statParts.push(`${c.rawMetrics.forks.toLocaleString()} forks`);
    if (c.rawMetrics.repoAgeDays) statParts.push(`created ~${Math.max(1, Math.round(c.rawMetrics.repoAgeDays))}d ago`);
    if (statParts.length > 0 && bullets.length < 5) {
      pushUnique(`GitHub traction: ${statParts.join(' · ')}.`);
    }
  }
  if (c.category === 'github' && c.rawMetrics.language && bullets.length < 5 && !bullets.some((b) => b.includes(c.rawMetrics.language!))) {
    pushUnique(`Tech stack: Built primarily in ${c.rawMetrics.language} (open-source).`);
  }
  if (c.sourceName.startsWith('Hacker News') && c.rawMetrics.points && bullets.length < 5 && !hasStatsBullet) {
    pushUnique(
      `HN velocity: ${c.rawMetrics.points.toLocaleString()} upvotes · ${c.rawMetrics.comments ?? 0} comments (~${c.rawMetrics.pointsPerHour ?? 0} pts/hr).`,
    );
  }
  if (c.sourceName === 'Hugging Face Spaces' && c.rawMetrics.likes !== undefined && bullets.length < 5 && !hasStatsBullet) {
    pushUnique(
      `HF traction: ${c.rawMetrics.likes.toLocaleString()} likes · trending score ${Math.round(c.rawMetrics.trendingScore ?? 0)}.`,
    );
  }

  // 4. Cross-source or regional momentum context
  if (c.relatedSources && c.relatedSources.length > 0 && bullets.length < 5) {
    const names = c.relatedSources.map((r) => r.name).join(', ');
    pushUnique(`Also covered by ${c.relatedSources.length} more source${c.relatedSources.length > 1 ? 's' : ''}: ${names}.`);
  }
  if (c.rawMetrics.approxTraffic && bullets.length < 5) {
    pushUnique(`Google Trends India volume: ${c.rawMetrics.approxTraffic} searches right now.`);
  }

  // 5. Crisp non-debug fallback bullets so cards always give useful scan points (never internal +15/+6 scores)
  if (bullets.length < 3) {
    const outletMatch = c.summary.match(/\s(NDTV Profit|CNBC TV18|Times of India|The Hindu|Economic Times|Livemint|India Today|Hindustan Times|Business Standard|Moneycontrol|Gadgets 360)$/i);
    if (outletMatch) {
      pushUnique(`Covered by ${outletMatch[1]} (${c.sourceName}).`);
    } else {
      pushUnique(
        `Source: ${c.sourceName}${c.region === 'india' ? ' (India focus)' : ' (Global)'} · Signal: ${buildVelocityBadge(c)}.`,
      );
    }
  }
  if (bullets.length < 3) {
    const angle =
      c.category === 'cyber-india'
        ? 'Security/alert update relevant for users monitoring scams, data leaks, and policy changes.'
        : c.category === 'space-future'
          ? 'Space/science update — strong visual storytelling angle for Reels.'
          : c.category === 'apps-tools'
            ? 'New tool/demo launch suitable for a live browser screen-recording Reel.'
            : c.category === 'github'
              ? 'Open-source repository — check README/demo GIF directly from the source link.'
              : 'Breaking headline — open original source link for full quote & stats before filming.';
    pushUnique(angle);
  }
  if (bullets.length === 0) {
    pushUnique(truncate(c.title, 150));
  }

  return bullets.slice(0, 5);
}

export function computePopularityScore(
  viralScore: number,
  metrics?: ViralTopicCard['popularityMetrics'],
): number {
  const stars = metrics?.stars ?? 0;
  const starsToday = metrics?.starsToday ?? 0;
  const points = metrics?.points ?? 0;
  const upvotes = metrics?.upvotes ?? 0;
  const likes = metrics?.likes ?? 0;

  // Logarithmic boost so 14k+ star repos & huge HN/HF spikes lead the "Most Popular" 48h leaderboard
  const starBoost = stars > 0 ? Math.log10(stars + 1) * 28 : 0;
  const dailyBoost = starsToday > 0 ? Math.log10(starsToday + 1) * 14 : 0;
  const socialBoost =
    points > 0 ? Math.log10(points + 1) * 16 : upvotes > 0 ? Math.log10(upvotes + 1) * 15 : likes > 0 ? Math.log10(likes + 1) * 12 : 0;

  return Math.round(viralScore + starBoost + dailyBoost + socialBoost);
}

function buildPopularityMetrics(c: RawCandidate): ViralTopicCard['popularityMetrics'] | undefined {
  const m: NonNullable<ViralTopicCard['popularityMetrics']> = {};
  if (c.rawMetrics.stars) m.stars = c.rawMetrics.stars;
  if (c.rawMetrics.starsToday) m.starsToday = c.rawMetrics.starsToday;
  if (c.rawMetrics.points) m.points = c.rawMetrics.points;
  if (c.rawMetrics.upvotes) m.upvotes = c.rawMetrics.upvotes;
  if (c.rawMetrics.likes) m.likes = c.rawMetrics.likes;
  return Object.keys(m).length > 0 ? m : undefined;
}

function generateHeuristicCard(c: RawCandidate, variantSeed = 0): ViralTopicCard {
  const archetype = inferArchetype(c);
  const viralScore = computeHeuristicScore(c);
  const subject = shortSubject(c.title);
  const cleanTitle = truncate(cleanRepoOrHeadline(c.title), 140);
  const velocityBadge = buildVelocityBadge(c);
  const starsText = c.rawMetrics.starsToday
    ? `+${c.rawMetrics.starsToday.toLocaleString()} stars`
    : c.rawMetrics.stars
      ? `${c.rawMetrics.stars.toLocaleString()} stars`
      : 'rapid traction';

  const pickRotating = (items: string[]): string => items[variantSeed % items.length];

  let hinglishHook = '';
  let whyItCanGoViral = '';
  let visualIdea = '';
  let reelScriptOutline: [string, string, string];

  switch (archetype) {
    case 'Free Open-Source Gem':
      hinglishHook = pickRotating([
        `Bhai, GitHub pe abhi "${subject}" viral ho raha hai — ${starsText} mil chuke hain, aur yeh bilkul free open-source hai!`,
        `Paid apps ko bye bolo — "${subject}" naam ka yeh free GitHub repo aaj internet pe dhoom macha raha hai!`,
        `Developers ne chupchaap "${subject}" bana diya hai, aur sirf kuch dino mein ${starsText} cross kar gaya!`,
        `Stop scrolling! "${subject}" aaj GitHub Trending pe hai (${starsText}) — aur iska use case dekh ke shock reh jaoge!`,
        `Kisi ne "${subject}" ko open-source daal diya hai — ${starsText} already, aur subscription zero!`,
        `Agar tech aur coding pasand hai, toh "${subject}" zaroor dekho — ${starsText} ke saath internet pe explode ho raha hai!`,
      ]);
      whyItCanGoViral =
        'Free open-source gems that save money or solve painful daily tech problems trigger massive bookmark and DM-share rates among Indian tech viewers.';
      visualIdea = `Screen-record the GitHub README & demo GIF of ${subject}, zoom into the live star counter (${starsText}), then show a quick split-screen before/after install.`;
      reelScriptOutline = [
        `0-10s Hook & Context: "${hinglishHook}" — flash the GitHub star graph immediately so viewers stop scrolling.`,
        `10-35s Core Breakdown/Demo: Show what ${subject} actually replaces, scroll through 2-3 killer features in its README${c.rawMetrics.language ? ` (built in ${c.rawMetrics.language})` : ''}, and highlight zero subscription cost.`,
        `35-50s Takeaway & CTA: "Link save kar lena aur us developer ya tech friend ko bhejo jo abhi bhi paid alternative use kar raha hai. Comment 'REPO' for the direct link!"`,
      ];
      break;

    case 'Urgent Cyber Alert':
      hinglishHook = pickRotating([
        `Ruko! Agar aap apna phone ya laptop daily use karte ho, toh yeh naya alert — "${subject}" — bilkul ignore mat karna!`,
        `Warning bhai! Abhi ek bada cyber alert saamne aaya hai: ${subject}. 2 minute nikaal ke apna account safe kar lo!`,
        `Yeh video skip kiya toh dikkat ho sakti hai — "${subject}" ko leke security researchers ne red alert diya hai!`,
        `Online fraud aur hacks ruk nahi rahe — abhi "${subject}" saamne aaya hai, aur har user ko yeh pata hona chahiye!`,
        `Apna bank aur data safe rakhna hai? Toh "${subject}" wala yeh fresh cyber alert zaroor suno!`,
      ]);
      whyItCanGoViral =
        'Urgency, safety fear, and practical protection steps create instant WhatsApp/DM shares to family groups across India.';
      visualIdea = `Dark red alert banner overlay with the headline from ${c.sourceName}, highlight the exact threat bullet points on screen, then show quick Settings toggle steps.`;
      reelScriptOutline = [
        `0-10s Hook & Context: Drop the urgency hook right away with a siren/alert sound sting and flash the ${c.sourceName} headline.`,
        `10-35s Core Breakdown/Demo: Explain in simple Hindi how the threat/alert works, who is affected${c.region === 'india' ? ' (especially Indian users)' : ''}, and 2 exact checks/settings to stay safe right now.`,
        `35-50s Takeaway & CTA: "Ise apne family WhatsApp group mein turant share karo aur latest cyber alerts ke liye follow kar lo."`,
      ];
      break;

    case 'Future Shock':
      hinglishHook = pickRotating([
        `Sci-fi movies yaad hain? "${subject}" ab reality ban raha hai — aur visuals dekh ke dimaag hil jayega!`,
        `Bhai hum sach mein future mein ji rahe hain! Abhi yeh crazy update aaya hai: ${subject}.`,
        `10 saal pehle yeh impossible lagta tha — aaj "${subject}" ne officially poori game change kar di!`,
        `Space aur future tech lovers ke liye insane news: "${subject}" — aur yeh abhi abhi bahar aaya hai!`,
        `Yeh dekh ke yakeen nahi hoga — "${subject}" — science ne ek aur bada leap maar liya hai!`,
      ]);
      whyItCanGoViral =
        'Jaw-dropping space, robotics, or futuristic hardware stories create universal awe and high watch-time completion across broad non-tech audiences too.';
      visualIdea = `Open with dramatic high-contrast B-roll/image from the ${c.sourceName} release, add subtle slow zoom + futuristic telemetry HUD caption overlay, then cut to the key stat.`;
      reelScriptOutline = [
        `0-10s Hook & Context: Lead with the jaw-dropping visual hook and ask a curiosity question ("Kya hum iske liye ready hain?").`,
        `10-35s Core Breakdown/Demo: Break down what just happened in 2 crisp facts — the breakthrough tech behind it and what changes in the next 1-3 years.`,
        `35-50s Takeaway & CTA: "Tumhein kya lagta hai, yeh game-changer hai ya scary? Comment mein batao aur aise future updates ke liye follow karo!"`,
      ];
      break;

    case 'Secret AI Tool':
      hinglishHook = pickRotating([
        `Yeh secret AI tool abhi zyada logon ko pata nahi hai — "${subject}" — aur browser mein free try kar sakte ho!`,
        `Ruko! Ek naya crazy tool mila hai: "${subject}". Content creators aur students ke liye seedha cheat code hai!`,
        `Agar AI tools use karte ho toh "${subject}" ko miss mat karna — trending charts pe abhi upar bhaag raha hai!`,
        `Aaj ka hidden internet gem: "${subject}" — 30 seconds mein dekho yeh kya kamaal karta hai!`,
        `Log ghanton waste kar rahe hain, par "${subject}" yeh kaam seconds mein kar deta hai!`,
      ]);
      whyItCanGoViral =
        'Secret/free browser-ready tools drive very high "Save" and "Comment LINK" engagement because viewers want to test them immediately.';
      visualIdea = `Live screen-record opening ${c.sourceName === 'Hugging Face Spaces' ? 'the Hugging Face Space directly in browser' : 'the tool landing page'}, type one crisp prompt/click Demo, and zoom in on the instant output.`;
      reelScriptOutline = [
        `0-10s Hook & Context: Show the final output first in frame 1, then hit the hook naming "${subject}".`,
        `10-35s Core Breakdown/Demo: Walk through 1 real live input -> output demo in 15 seconds and state clearly what is free vs paid.`,
        `35-50s Takeaway & CTA: "Save kar lo baad mein bhool jaoge! Comment 'TOOL' karo main link pin kar dunga."`,
      ];
      break;

    case 'India Spotlight':
      hinglishHook = pickRotating([
        `India se abhi ek bada tech update aaya hai — "${subject}" — aur iska direct asar aapke phone pe pad sakta hai!`,
        `Sunne mein chhota lagta hai, par "${subject}" India ke tech scene ko next level pe le ja sakta hai!`,
        `Breaking India Tech: "${subject}" — 30 seconds mein samjho actually kya hua aur tumhein kya karna chahiye!`,
        `Desi tech Twitter pe abhi "${subject}" hi chal raha hai — asli kahani simple Hindi mein samjho!`,
      ]);
      whyItCanGoViral =
        'Hyper-relevant India stories (policy, UPI, ISRO, Indian startups, consumer tech) trigger strong comment debates and fast regional algorithmic push.';
      visualIdea = `Clean India flag accent pill over the ${c.sourceName} headline card, cut between key facts on bold kinetic subtitles, and finish with a crisp summary slide.`;
      reelScriptOutline = [
        `0-10s Hook & Context: Fast-paced breaking-news opening referencing the India impact from ${c.sourceName}.`,
        `10-35s Core Breakdown/Demo: Explain what happened, why it matters for Indian creators/consumers/students, and one surprising number or rule from the report.`,
        `35-50s Takeaway & CTA: "Is move ko 10 mein se kitne number doge? Comments mein debate shuru karo!"`,
      ];
      break;

    case 'Big Tech Drop':
    default: {
      const isHealthOrScience = /\b(cancer|medical|health|brain|disease|test|vaccine|drug|study|scientists?)\b/i.test(
        `${c.title} ${c.summary}`,
      );
      if (isHealthOrScience) {
        hinglishHook = pickRotating([
          `Yeh science breakthrough miss mat karna — "${subject}" — lakhs logon ki life badal sakta hai!`,
          `Good news bhai! Research world se ek massive update aaya hai: "${subject}"!`,
          `Kya science ne impossible ko possible kar diya? Abhi yeh report viral hai: "${subject}"!`,
        ]);
      } else {
        hinglishHook = pickRotating([
          `Abhi internet pe yeh tech story tezi se viral ho rahi hai — "${subject}" — 30 second mein poori kahani samjho!`,
          `Bhai, ${c.sourceName} pe abhi sabse badi khabar yeh chal rahi hai: "${subject}"!`,
          `Agar AI aur tech follow karte ho, toh "${subject}" aapki feed mein aaj zaroor aane wala hai!`,
          `Yeh update quietly drop hua hai — "${subject}" — par iska impact bohot bada ho sakta hai!`,
          `Everyone in tech is talking about "${subject}" right now — asli scene simple Hinglish mein suno!`,
        ]);
      }
      whyItCanGoViral = isHealthOrScience
        ? 'High-impact science and health breakthroughs trigger strong positive shares across friends and family groups.'
        : 'Breaking moves by major AI/tech platforms spark strong curiosity, instant reaction videos, and opinion-driven comment threads.';
      visualIdea = `Fast zoom onto the ${c.sourceName} article headline, cut to key visuals/diagrams, and use clean green/amber keyword highlights synced to spoken beats.`;
      reelScriptOutline = [
        `0-10s Hook & Context: Deliver the breaking headline fast with a punchy zoom-in and bold 3-word caption stamp.`,
        `10-35s Core Breakdown/Demo: Contrast what existed before vs what just changed, and add one honest creator take on why it matters.`,
        `35-50s Takeaway & CTA: "Kya yeh genuinely game-changer hai ya sirf hype? Comment mein apna take likho aur daily tech radar ke liye follow karo!"`,
      ];
      break;
    }
  }

  const popularityMetrics = buildPopularityMetrics(c);
  return {
    id: c.id,
    title: cleanTitle,
    category: c.category,
    region: c.region,
    viralScore,
    viralArchetype: archetype,
    velocityBadge,
    summaryBullets: extractSummaryBullets(c),
    hinglishHook,
    whyItCanGoViral,
    visualIdea,
    reelScriptOutline,
    sourceName: c.sourceName,
    sourceUrl: c.url,
    relatedSources: c.relatedSources,
    publishedAt: c.publishedAt,
    popularityMetrics,
    popularityScore: computePopularityScore(viralScore, popularityMetrics),
  };
}

function normalizeEndpoint(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, '');
  if (/\/chat\/completions$/i.test(trimmed)) return trimmed;
  return `${trimmed}/chat/completions`;
}

function extractJsonArray(text: string): unknown[] {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : text.trim();

  // Try direct JSON parse first (handles both array and { items/cards: [...] })
  try {
    const parsed = JSON.parse(candidate) as unknown;
    if (Array.isArray(parsed)) return parsed;
    if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      for (const key of ['cards', 'ideas', 'items', 'topics', 'results']) {
        if (Array.isArray(obj[key])) return obj[key] as unknown[];
      }
    }
  } catch {
    // Fall through to bracket slicing
  }

  const start = candidate.indexOf('[');
  const end = candidate.lastIndexOf(']');
  if (start !== -1 && end > start) {
    const parsed = JSON.parse(candidate.slice(start, end + 1)) as unknown;
    if (Array.isArray(parsed)) return parsed;
  }

  throw new Error('Could not extract valid JSON array from LLM response');
}

function sanitizeCard(raw: Record<string, unknown>, fallbackCandidate: RawCandidate): ViralTopicCard | null {
  const scoreRaw = Number(raw.viralScore);
  const viralScore = Number.isFinite(scoreRaw)
    ? Math.max(0, Math.min(100, Math.round(scoreRaw)))
    : computeHeuristicScore(fallbackCandidate);

  const catRaw = String(raw.category ?? fallbackCandidate.category) as TopicCategory;
  const category: TopicCategory = VALID_CATEGORIES.has(catRaw) ? catRaw : fallbackCandidate.category;

  const regionRaw = String(raw.region ?? fallbackCandidate.region).toLowerCase();
  const region: TopicRegion = regionRaw === 'india' ? 'india' : 'global';

  const archRaw = String(raw.viralArchetype ?? '') as ViralArchetype;
  const viralArchetype: ViralArchetype = VALID_ARCHETYPES.has(archRaw)
    ? archRaw
    : inferArchetype(fallbackCandidate);

  const outlineRaw = Array.isArray(raw.reelScriptOutline)
    ? raw.reelScriptOutline.map((s) => String(s ?? '').trim()).filter(Boolean)
    : [];

  const heuristic = generateHeuristicCard(fallbackCandidate);
  const reelScriptOutline: [string, string, string] =
    outlineRaw.length >= 3
      ? [outlineRaw[0], outlineRaw[1], outlineRaw[2]]
      : heuristic.reelScriptOutline;

  const title = truncate(String(raw.title ?? '').trim() || heuristic.title, 140);
  const rawBullets = Array.isArray(raw.summaryBullets)
    ? raw.summaryBullets.map((b) => cleanSentence(String(b ?? ''))).filter((b) => b.length >= 10).slice(0, 5)
    : [];
  const summaryBullets = rawBullets.length >= 3 ? rawBullets : heuristic.summaryBullets;
  const hinglishHook = String(raw.hinglishHook ?? '').trim() || heuristic.hinglishHook;
  const whyItCanGoViral = String(raw.whyItCanGoViral ?? '').trim() || heuristic.whyItCanGoViral;
  const visualIdea = String(raw.visualIdea ?? '').trim() || heuristic.visualIdea;
  const velocityBadge = String(raw.velocityBadge ?? '').trim() || heuristic.velocityBadge;

  const sourceUrl =
    typeof raw.sourceUrl === 'string' && /^https?:\/\//i.test(raw.sourceUrl)
      ? raw.sourceUrl
      : fallbackCandidate.url;

  const popularityMetrics = buildPopularityMetrics(fallbackCandidate);
  return {
    id: fallbackCandidate.id,
    title,
    category,
    region,
    viralScore,
    viralArchetype,
    velocityBadge,
    summaryBullets,
    hinglishHook,
    whyItCanGoViral,
    visualIdea,
    reelScriptOutline,
    sourceName: String(raw.sourceName ?? '').trim() || fallbackCandidate.sourceName,
    sourceUrl,
    relatedSources: fallbackCandidate.relatedSources,
    publishedAt: fallbackCandidate.publishedAt,
    popularityMetrics,
    popularityScore: computePopularityScore(viralScore, popularityMetrics),
  };
}

async function callLlmCurator(
  candidates: RawCandidate[],
  apiKey: string,
  baseUrl: string,
  model: string,
): Promise<ViralTopicCard[]> {
  const endpoint = normalizeEndpoint(baseUrl);
  const compactBatch = candidates.map((c) => ({
    id: c.id,
    title: c.title,
    summary: truncate(c.summary, 700),
    sourceName: c.sourceName,
    sourceUrl: c.url,
    category: c.category,
    region: c.region,
    publishedAt: c.publishedAt,
    metrics: c.rawMetrics,
    relatedSources: c.relatedSources,
  }));

  const systemPrompt = `You are an elite Instagram Reels & YouTube Shorts Content Strategist for an India-based (Delhi) Tech & Breaking News Creator covering Global + India topics.
Evaluate each candidate on 4 pillars (0-25 points each = 0-100 total viralScore):
1. Scroll-Stop Curiosity / Shock Factor (future tech, jaw-dropping capability, major controversy)
2. Mass Relatability & Utility (free open-source app replacing paid/annoying thing, secret website, daily phone/WhatsApp/AI impact)
3. Urgency / Fear / India Relevance (cyber attack in India, government warning, scam alert, major breaking launch happening right now)
4. Visual Demo-ability (cool UI, GitHub GIF, Hugging Face live demo, dramatic visual)

Rules:
- Deduplicate identical stories.
- Drop bland corporate/low-hook items scoring below 68.
- Select up to the Top 24 highest-virality Reel ideas across categories.
- Return ONLY a strict valid JSON object with key "cards" containing an array matching this exact schema (no markdown commentary):
{
  "cards": [
    {
      "id": "exact id from input",
      "title": "Crisp, clear headline",
      "category": "ai-tech" | "github" | "apps-tools" | "space-future" | "cyber-india" | "breaking",
      "region": "india" | "global",
      "viralScore": 0-100 integer,
      "viralArchetype": "Free Open-Source Gem" | "Big Tech Drop" | "Urgent Cyber Alert" | "Future Shock" | "Secret AI Tool" | "India Spotlight",
      "velocityBadge": "e.g. 🔥 +840 Stars Today or ⚡ Trending on 3 Sources or 🚨 Fresh < 2h ago",
      "summaryBullets": ["4 to 5 crisp, factual bullet points summarizing EVERYTHING important in this story: what happened, who built/said it, key numbers/features/comments, and why it matters. No filler, strictly grounded in input."],
      "hinglishHook": "Spoken 3-second opening line in natural conversational Delhi Hinglish (Roman script)",
      "whyItCanGoViral": "1-sentence audience psychology explanation",
      "visualIdea": "Specific B-roll or screen-recording instruction for the Reel",
      "reelScriptOutline": ["0-10s Hook & Context: ...", "10-35s Core Breakdown/Demo: ...", "35-50s Takeaway & CTA: ..."],
      "sourceName": "string",
      "sourceUrl": "exact sourceUrl from input"
    }
  ]
}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 50_000);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.45,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: JSON.stringify({ candidates: compactBatch }) },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`LLM HTTP ${res.status}: ${truncate(errText, 180)}`);
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error('LLM returned empty content');

    const parsedItems = extractJsonArray(content);
    const byId = new Map(candidates.map((c) => [c.id, c]));
    const cards: ViralTopicCard[] = [];

    for (const item of parsedItems) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const id = String(obj.id ?? '').trim();
      const matched = byId.get(id);
      if (!matched) continue;
      const card = sanitizeCard(obj, matched);
      if (card) cards.push(card);
    }

    return cards;
  } finally {
    clearTimeout(timer);
  }
}

export interface CurationResult {
  cards: ViralTopicCard[];
  archive48h: ViralTopicCard[];
  engineMode: 'llm' | 'heuristic' | 'hybrid';
  llmModel?: string;
  updatedCache: HistoryCache;
}

export async function curateViralTopics(
  candidates: RawCandidate[],
  existingCache: HistoryCache,
): Promise<CurationResult> {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const forceRescore = process.env.FORCE_RESCORE === '1';

  // Prune cache entries older than 72 hours
  const activeEntries: HistoryCache['entries'] = {};
  for (const [key, entry] of Object.entries(existingCache.entries ?? {})) {
    const ageMs = nowMs - new Date(entry.firstSeenAt).getTime();
    if (Number.isFinite(ageMs) && ageMs <= CACHE_TTL_MS) {
      activeEntries[key] = entry;
    }
  }

  const apiKey = process.env.LLM_API_KEY?.trim() || '';
  const baseUrl = process.env.LLM_BASE_URL?.trim() || 'https://api.x.ai/v1';
  const model = process.env.LLM_MODEL?.trim() || 'grok-2-latest';
  const hasLlmKey = Boolean(apiKey && !/your_.*api_key/i.test(apiKey));

  const reusedCards: ViralTopicCard[] = [];
  const toScore: RawCandidate[] = [];

  for (const c of candidates) {
    const norm = normalizeUrl(c.url);
    const cached = activeEntries[norm];
    // Reuse cached card only when it already has summaryBullets and LLM isn't newly available
    const canReuse =
      !forceRescore &&
      Boolean(cached) &&
      Array.isArray(cached.card.summaryBullets) &&
      cached.card.summaryBullets.length > 0 &&
      (cached.scoredBy === 'llm' || !hasLlmKey);

    if (canReuse && cached) {
      cached.lastSeenAt = nowIso;
      reusedCards.push({
        ...cached.card,
        velocityBadge: buildVelocityBadge(c),
        relatedSources: c.relatedSources ?? cached.card.relatedSources,
      });
    } else {
      toScore.push(c);
    }
  }

  let newlyScoredCards: ViralTopicCard[] = [];
  let scoredByLlm = false;

  const scoreBatchHeuristically = (batch: RawCandidate[]): ViralTopicCard[] => {
    const archetypeCounters = new Map<ViralArchetype, number>();
    return batch.map((cand) => {
      const arch = inferArchetype(cand);
      const count = archetypeCounters.get(arch) ?? 0;
      archetypeCounters.set(arch, count + 1);
      return generateHeuristicCard(cand, count);
    });
  };

  if (hasLlmKey && toScore.length > 0) {
    // Cap LLM batch at 45 to avoid token-limit truncation; score remainder deterministically for 48h archive
    const llmBatch = toScore.slice(0, 45);
    const overflowBatch = toScore.slice(45);
    try {
      console.log(`[LLM] Scoring ${llmBatch.length} new candidates via ${model} (${baseUrl})...`);
      newlyScoredCards = await callLlmCurator(llmBatch, apiKey, baseUrl, model);
      if (newlyScoredCards.length > 0) {
        scoredByLlm = true;
        console.log(`[LLM] Returned ${newlyScoredCards.length} curated Reel cards.`);
        if (overflowBatch.length > 0) {
          newlyScoredCards.push(...scoreBatchHeuristically(overflowBatch));
        }
      } else {
        throw new Error('LLM returned 0 valid matched cards');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[LLM] Fallback to deterministic heuristic scorer (${msg})`);
      newlyScoredCards = scoreBatchHeuristically(toScore);
    }
  } else if (toScore.length > 0) {
    if (!hasLlmKey) {
      console.log(`[Heuristic] No LLM_API_KEY configured — scoring ${toScore.length} candidates deterministically.`);
    }
    newlyScoredCards = scoreBatchHeuristically(toScore);
  }

  // Update cache with newly scored items
  const scoredBy: 'llm' | 'heuristic' = scoredByLlm ? 'llm' : 'heuristic';
  for (const card of newlyScoredCards) {
    const norm = normalizeUrl(card.sourceUrl);
    const existing = activeEntries[norm];
    activeEntries[norm] = {
      url: card.sourceUrl,
      normalizedUrl: norm,
      title: card.title,
      firstSeenAt: existing?.firstSeenAt ?? nowIso,
      lastSeenAt: nowIso,
      card,
      scoredBy,
    };
  }

  // Combine reused + newly scored + retain active 48h cached viral items so 30m/6h/24h/48h filters stay rich
  const combinedByNorm = new Map<string, ViralTopicCard>();
  for (const card of [...newlyScoredCards, ...reusedCards]) {
    const norm = normalizeUrl(card.sourceUrl);
    const prev = combinedByNorm.get(norm);
    const pop = card.popularityScore ?? computePopularityScore(card.viralScore, card.popularityMetrics);
    const enriched: ViralTopicCard = { ...card, popularityScore: pop };
    if (!prev || enriched.viralScore > prev.viralScore || (enriched.popularityScore ?? 0) > (prev.popularityScore ?? 0)) {
      combinedByNorm.set(norm, enriched);
    }
  }

  // Pull high-virality cached items from the last 48 hours into the archive pool
  const FORTY_EIGHT_HOURS_MS = 48 * 3_600_000;
  const archiveByNorm = new Map<string, ViralTopicCard>(combinedByNorm);
  for (const [norm, entry] of Object.entries(activeEntries)) {
    if (archiveByNorm.has(norm)) continue;
    const pubMs = new Date(entry.card.publishedAt).getTime();
    const seenMs = new Date(entry.lastSeenAt).getTime();
    const isWithin48h =
      (Number.isFinite(pubMs) && nowMs - pubMs <= FORTY_EIGHT_HOURS_MS) ||
      (Number.isFinite(seenMs) && nowMs - seenMs <= FORTY_EIGHT_HOURS_MS);
    if (isWithin48h && Array.isArray(entry.card.summaryBullets) && entry.card.summaryBullets.length > 0) {
      archiveByNorm.set(norm, {
        ...entry.card,
        popularityScore:
          entry.card.popularityScore ??
          computePopularityScore(entry.card.viralScore, entry.card.popularityMetrics),
      });
    }
  }

  const allSorted = Array.from(combinedByNorm.values()).sort((a, b) => {
    if (b.viralScore !== a.viralScore) return b.viralScore - a.viralScore;
    return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
  });

  const archive48h = Array.from(archiveByNorm.values())
    .sort((a, b) => {
      const popDiff = (b.popularityScore ?? b.viralScore) - (a.popularityScore ?? a.viralScore);
      if (popDiff !== 0) return popDiff;
      return b.viralScore - a.viralScore;
    })
    .slice(0, 80);

  // Drop bland items below 68; keep floor up to 24 if fewer pass strictly
  const strong = allSorted.filter((c) => c.viralScore >= 68);
  const pool = strong.length >= 20 ? strong : allSorted;

  // Balance top 24: guarantee up to 2 top picks from every category, max 6 per category, then fill best
  const top24: ViralTopicCard[] = [];
  const catCounts = new Map<TopicCategory, number>();
  const usedIds = new Set<string>();

  const seedCategories: TopicCategory[] = [
    'github',
    'ai-tech',
    'apps-tools',
    'space-future',
    'cyber-india',
    'breaking',
  ];
  for (const cat of seedCategories) {
    const matches = pool.filter((c) => c.category === cat && !usedIds.has(c.id));
    for (const card of matches.slice(0, 2)) {
      if (top24.length >= 24) break;
      top24.push(card);
      usedIds.add(card.id);
      catCounts.set(cat, (catCounts.get(cat) ?? 0) + 1);
    }
  }

  for (const card of pool) {
    if (top24.length >= 24) break;
    if (usedIds.has(card.id)) continue;
    if ((catCounts.get(card.category) ?? 0) >= 6) continue;
    top24.push(card);
    usedIds.add(card.id);
    catCounts.set(card.category, (catCounts.get(card.category) ?? 0) + 1);
  }
  for (const card of pool) {
    if (top24.length >= 24) break;
    if (!usedIds.has(card.id)) {
      top24.push(card);
      usedIds.add(card.id);
    }
  }

  // Present final Top 24 ordered strictly by viralScore descending
  top24.sort((a, b) => {
    if (b.viralScore !== a.viralScore) return b.viralScore - a.viralScore;
    return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
  });

  const engineMode: 'llm' | 'heuristic' | 'hybrid' =
    scoredByLlm
      ? reusedCards.length > 0 && Object.values(activeEntries).some((e) => e.scoredBy === 'heuristic')
        ? 'hybrid'
        : 'llm'
      : hasLlmKey && reusedCards.some((r) => activeEntries[normalizeUrl(r.sourceUrl)]?.scoredBy === 'llm')
        ? 'hybrid'
        : 'heuristic';

  return {
    cards: top24,
    archive48h,
    engineMode,
    llmModel: scoredByLlm ? model : undefined,
    updatedCache: {
      updatedAt: nowIso,
      entries: activeEntries,
    },
  };
}
