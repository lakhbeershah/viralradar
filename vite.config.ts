import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

function viralRadarLocalScrapePlugin(): Plugin {
  let isScraping = false;

  return {
    name: 'viralradar-local-scrape',
    configureServer(server) {
      server.middlewares.use('/api/health', (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.statusCode = 200;
        res.end(JSON.stringify({ ok: true, mode: 'local-dev', scraping: isScraping }));
      });

      server.middlewares.use('/api/scrape', async (req, res) => {
        res.setHeader('Content-Type', 'application/json');

        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed. Use POST.' }));
          return;
        }

        if (isScraping) {
          res.statusCode = 409;
          res.end(JSON.stringify({ ok: false, error: 'A live scrape is already running. Please wait.' }));
          return;
        }

        isScraping = true;
        try {
          const root = process.cwd();
          const tsxCli = path.join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs');
          const scriptPath = path.join(root, 'scripts', 'ingest.ts');

          const { stdout, stderr } = await execFileAsync(process.execPath, [tsxCli, scriptPath], {
            cwd: root,
            timeout: 180_000,
            maxBuffer: 10 * 1024 * 1024,
            env: { ...process.env },
          });

          const feedPath = path.join(root, 'public', 'data', 'viral-feed.json');
          const feedRaw = await readFile(feedPath, 'utf8');
          const feed = JSON.parse(feedRaw);

          res.statusCode = 200;
          res.end(
            JSON.stringify({
              ok: true,
              feed,
              logs: [stdout, stderr].filter(Boolean).join('\n').trim().slice(-2000),
            }),
          );
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Ingestion failed';
          res.statusCode = 500;
          res.end(JSON.stringify({ ok: false, error: message }));
        } finally {
          isScraping = false;
        }
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), viralRadarLocalScrapePlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
  },
  server: {
    port: 5173,
    open: false,
  },
});
