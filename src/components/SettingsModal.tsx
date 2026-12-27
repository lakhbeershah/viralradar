import { useEffect, useState } from 'react';
import { Cloud, Laptop, ShieldCheck, Trash2, X, Zap } from 'lucide-react';
import type { GitHubDispatchSettings } from '../types';

interface SettingsModalProps {
  open: boolean;
  localDevAvailable: boolean;
  settings: GitHubDispatchSettings;
  onSave: (next: GitHubDispatchSettings) => void;
  onClear: () => void;
  onClose: () => void;
  onTriggerTestDispatch: () => void;
}

export function SettingsModal({
  open,
  localDevAvailable,
  settings,
  onSave,
  onClear,
  onClose,
  onTriggerTestDispatch,
}: SettingsModalProps) {
  const [ownerRepo, setOwnerRepo] = useState(settings.ownerRepo);
  const [workflowFile, setWorkflowFile] = useState(settings.workflowFile);
  const [branch, setBranch] = useState(settings.branch);
  const [token, setToken] = useState(settings.token);

  useEffect(() => {
    if (!open) return;
    setOwnerRepo(settings.ownerRepo);
    setWorkflowFile(settings.workflowFile);
    setBranch(settings.branch);
    setToken(settings.token);
  }, [open, settings]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ownerRepo: ownerRepo.trim(),
      workflowFile: workflowFile.trim() || 'update-feed.yml',
      branch: branch.trim() || 'main',
      token: token.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Live Scrape & GitHub Actions Settings"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl border border-slate-700/80 bg-slate-950 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-400" />
            <h2 className="font-display text-base font-bold text-white">
              Live Scrape & Cloud Dispatch Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-400 hover:text-white transition"
            aria-label="Close Settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Local Dev Status Card */}
          <div
            className={`rounded-xl border p-3.5 flex items-start gap-3 ${
              localDevAvailable
                ? 'border-emerald-500/35 bg-emerald-500/10'
                : 'border-slate-800 bg-slate-900/60'
            }`}
          >
            <Laptop className={`h-5 w-5 shrink-0 mt-0.5 ${localDevAvailable ? 'text-emerald-400' : 'text-slate-500'}`} />
            <div className="text-xs leading-relaxed">
              <div className="font-bold text-slate-100">
                Mode 1: Local Live Scraping (`npm run dev`){' '}
                <span className={localDevAvailable ? 'text-emerald-300' : 'text-slate-500'}>
                  {localDevAvailable ? '• ACTIVE' : '• Static Build'}
                </span>
              </div>
              <p className="text-slate-400 mt-0.5">
                {localDevAvailable
                  ? 'Local Vite middleware (/api/scrape) detected! Clicking "Live Scrape Now" runs scripts/ingest.ts live on your machine.'
                  : 'Currently viewing a static build (e.g. GitHub Pages). Feed auto-updates every 30 minutes via GitHub Actions — or configure Mode 2 below to trigger scrapes on demand.'}
              </p>
            </div>
          </div>

          {/* GitHub Cloud Dispatch Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
              <Cloud className="h-4 w-4" />
              <span>Mode 2: Production GitHub Actions Trigger</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-300">GitHub Owner / Repo</span>
                <input
                  type="text"
                  value={ownerRepo}
                  onChange={(e) => setOwnerRepo(e.target.value)}
                  placeholder="username/viralradar"
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-300">Workflow File</span>
                <input
                  type="text"
                  value={workflowFile}
                  onChange={(e) => setWorkflowFile(e.target.value)}
                  placeholder="update-feed.yml"
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-slate-300">Branch</span>
                <input
                  type="text"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="main"
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
                />
              </label>

              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-medium text-slate-300">
                  Fine-Grained GitHub PAT (`actions: write`)
                </span>
                <input
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="github_pat_..."
                  autoComplete="off"
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
                />
              </label>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-slate-800/90 bg-slate-900/40 p-2.5 text-[11px] text-slate-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
              <span>
                Your token is saved <strong>only in your browser’s localStorage</strong> — never hardcoded, committed, or sent anywhere except GitHub’s official{' '}
                <code className="text-slate-300">POST /repos/&#123;owner&#125;/&#123;repo&#125;/actions/workflows/.../dispatches</code> API.
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={onClear}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 hover:border-rose-500/40 hover:text-rose-300 px-3 py-2 text-xs font-semibold text-slate-400 transition"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear Saved</span>
              </button>

              <div className="flex items-center gap-2">
                {ownerRepo.trim() && token.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      onSave({
                        ownerRepo: ownerRepo.trim(),
                        workflowFile: workflowFile.trim() || 'update-feed.yml',
                        branch: branch.trim() || 'main',
                        token: token.trim(),
                      });
                      onClose();
                      onTriggerTestDispatch();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 hover:bg-amber-500/25 px-3 py-2 text-xs font-semibold text-amber-200 transition"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    <span>Save & Trigger</span>
                  </button>
                )}
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-4 py-2 text-xs font-bold text-slate-950 transition"
                >
                  Save Settings
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
