# ViralRadar — AI Tech & Breaking News Reel Ideation Dashboard

A zero-cost, full-screen dark-mode creator command center built for **India (Delhi) + Global** Tech & Breaking News Instagram Reels / YouTube Shorts creators.

Instead of dumping hundreds of raw links, **ViralRadar** ingests real-time items concurrently from **20 primary sources** across 7 categories, filters out corporate B2B noise, clusters cross-source breaking momentum, scores every topic on virality (0–100), and packages the **Top 24 Reel Ideas** with:

- **Viral Potential Score (0–100)** + archetype tag (`Free Open-Source Gem`, `Big Tech Drop`, `Urgent Cyber Alert`, `Future Shock`, `Secret AI Tool`, `India Spotlight`)
- **3-Second Spoken Hinglish Hook** with 1-click Copy Hook
- **45-Second 3-Step Reel Script Outline** (`0–10s`, `10–35s`, `35–50s`)
- **Visual / Screen-Recording Idea** & **Psychology Trigger**
- **Velocity Signal** (`+stars today`, HN pts/hr, multi-source cluster count)
- **Full-Screen Distraction-Free `.TXT` Report Reader** + 1-click offline download (`viral-feed.txt`)
- **Random Viral Winner Picker** (`🎲`) + **Mark as Filmed / Hide** persisted in `localStorage`
- **Dual Refresh Engine**: instant local live scraping via `POST /api/scrape` in `npm run dev` **and** automated 30-minute GitHub Actions + on-demand Cloud Dispatch in production

---

## Live Architecture

```
20 Live Sources (RSS + REST APIs + GitHub Trending HTML)
        │  Promise.allSettled + 10s timeout per source
        ▼
Stage 1 Quantitative Pre-Filter (scripts/filter-score.ts)
  • Noise blacklist (earnings, Q1–Q4, webinars, CFO, etc.)
  • Cross-source entity clustering (+20 boost within 18h)
  • GitHub (+25), HN pts/hr (+20), Keyword (+15) boosts
  • Diverse Top 45 selection (max 5 slots per single source)
        │
        ▼
Stage 2 Curator (scripts/llm-curator.ts)
  • Universal OpenAI-compatible REST LLM client (xAI Grok / Gemini / Groq / OpenRouter / OpenAI)
  • Rolling 72-hour URL cache (data/history-cache.json) to save tokens
  • Automatic Deterministic Heuristic Scorer + Hinglish Hook Fallback (never crashes!)
        │
        ▼
Outputs:
  • public/data/viral-feed.json  → React Dashboard (Vite + Tailwind)
  • public/data/viral-feed.txt   → Full-Screen Text Reader & offline download
  • data/history-cache.json      → Rolling 72h deduplication cache
```

---

## Local Testing (Laptop par)

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure optional LLM API key:**
   ```bash
   cp .env.example .env
   ```
   Add your `LLM_API_KEY`, `LLM_BASE_URL`, and `LLM_MODEL` (supports xAI Grok, Google Gemini OpenAI endpoint, Groq, OpenRouter, and OpenAI).
   > **Tip:** `LLM_API_KEY` is completely optional — without it, ViralRadar automatically uses its built-in Deterministic Heuristic Viral Scorer & Hinglish Hook Generator.
3. **Run live ingestion:**
   ```bash
   npm run ingest
   ```
4. **Launch the dashboard (with live `POST /api/scrape` button):**
   ```bash
   npm run dev
   ```

---

## 4-Step Free GitHub Hosting & 30-Min Auto-Update Guide

1. **Push this repository to GitHub** (`main` branch).
2. **Add your LLM API Secrets** *(optional but recommended for sharper Hinglish scripts)*:
   - Go to **Repo Settings → Secrets and variables → Actions → New repository secret**
   - Add these 3 secrets:
     - `LLM_API_KEY` — your API key (xAI Grok / Gemini / Groq / OpenRouter / OpenAI)
     - `LLM_BASE_URL` — e.g. `https://api.x.ai/v1` or `https://generativelanguage.googleapis.com/v1beta/openai/`
     - `LLM_MODEL` — e.g. `grok-2-latest` or `gemini-2.5-flash`
   - `GITHUB_TOKEN` is supplied automatically by GitHub Actions for higher GitHub API rate limits and pushing refreshed feed commits (`[skip ci]`).
3. **Enable GitHub Pages:**
   - Go to **Repo Settings → Pages**
   - Under **Build and deployment → Source**, select **GitHub Actions**.
4. **Run / Enjoy Automated Updates:**
   - The workflow `.github/workflows/update-feed.yml` runs automatically on push to `main`, **every 30 minutes** (`*/30 * * * *`), and on manual **workflow_dispatch**.
   - Optional: click the **⚙ Gear icon** in the deployed dashboard to enter your `owner/repo` and a fine-grained GitHub PAT (`actions: write`) — stored strictly in browser `localStorage` — to trigger cloud scrapes on demand right from the UI.

---

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `/` | Focus instant keyword search |
| `W` | Pick Random Viral Winner |
| `T` | Open Full-Screen `.TXT` Reader |
| `R` | Refresh latest `viral-feed.json` |
| `←` / `→` | Step between Reel Blueprints in modal |
| `Esc` | Close active modal |

---

## 20 Ingested Primary Sources

- **GitHub Repos (`github`)**: GitHub Breakout New Repos REST API, GitHub Trending Daily (Cheerio)
- **Developer Buzz (`ai-tech`)**: Hacker News Firebase Top 40 (pts/hr velocity + Show HN)
- **Big Tech & AI (`ai-tech`)**: Techmeme, The Verge, TechCrunch, Google Official Blog
- **Secret Apps & Tools (`apps-tools`)**: Product Hunt RSS, Hugging Face Trending Spaces API, Reddit `r/SideProject`
- **Space & Future (`space-future`)**: Space.com, NASA Breaking News
- **Cyber & India Alerts (`cyber-india`)**: The Hacker News, BleepingComputer, Google News India (CERT-In / Cyber / ISRO)
- **India & Global Breaking (`breaking`)**: BBC Technology, Economic Times Tech, MediaNama, Google Trends India, Reddit `r/technology`
