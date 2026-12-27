import { runIngestion } from './pipeline.ts';

runIngestion(process.cwd()).catch((err) => {
  console.error('[ViralRadar] Fatal ingestion error:', err);
  process.exit(1);
});
