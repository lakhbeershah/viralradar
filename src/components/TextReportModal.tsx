import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, FileText, Search, X } from 'lucide-react';
import { copyToClipboard, downloadTextFile } from '../utils/format';

interface TextReportModalProps {
  open: boolean;
  reportText: string;
  isLoading: boolean;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

type FontSize = 'sm' | 'base' | 'lg';

export function TextReportModal({
  open,
  reportText,
  isLoading,
  onClose,
  onNotify,
}: TextReportModalProps) {
  const [copied, setCopied] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [fontSize, setFontSize] = useState<FontSize>('sm');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filteredText = useMemo(() => {
    const q = findQuery.trim().toLowerCase();
    if (!q) return reportText;
    const sections = reportText.split(/(?=\[#\d+\])/);
    const matching = sections.filter((s) => s.toLowerCase().includes(q));
    if (matching.length === 0) return `No report sections matched "${findQuery}".`;
    return matching.join('\n');
  }, [reportText, findQuery]);

  if (!open) return null;

  const fontClass =
    fontSize === 'lg' ? 'text-[15.5px] leading-relaxed' : fontSize === 'base' ? 'text-[13.5px] leading-relaxed' : 'text-xs leading-relaxed';

  const handleCopy = async () => {
    if (await copyToClipboard(filteredText)) {
      setCopied(true);
      onNotify('Full .TXT report copied to clipboard!');
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownload = () => {
    downloadTextFile('viral-feed.txt', reportText);
    onNotify('Downloaded viral-feed.txt');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#030712]"
      role="dialog"
      aria-modal="true"
      aria-label="Full-Screen Text Report Reader"
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-950 px-4 sm:px-6 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-display text-sm sm:text-base font-bold text-white">
              viral-feed.txt — Distraction-Free Reader
            </h2>
            <p className="text-[11px] text-slate-400 tabular-nums">
              {reportText.split('\n').length} lines • {(new Blob([reportText]).size / 1024).toFixed(1)} KB offline digest
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value)}
              placeholder="Filter report…"
              className="w-40 sm:w-52 rounded-lg border border-slate-800 bg-slate-900 pl-8 pr-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
            />
          </div>

          <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-[11px] font-mono">
            {(['sm', 'base', 'lg'] as FontSize[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setFontSize(sz)}
                className={`rounded px-2 py-1 uppercase transition ${
                  fontSize === sz ? 'bg-slate-700 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {sz === 'sm' ? 'S' : sz === 'base' ? 'M' : 'L'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 transition"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Copy All'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download .TXT</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white transition"
            title="Close Reader (Esc)"
          >
            <X className="h-4 w-4" />
            <span className="hidden sm:inline">Close</span>
          </button>
        </div>
      </div>

      {/* Monospace Full-Width Reading Canvas */}
      <div className="flex-1 overflow-auto p-4 sm:p-8">
        <div className="w-full max-w-[1400px] mx-auto rounded-xl border border-slate-800/80 bg-slate-950/90 p-5 sm:p-8 shadow-2xl">
          {isLoading ? (
            <div className="py-16 text-center text-sm text-slate-400 font-mono">
              Loading viral-feed.txt…
            </div>
          ) : (
            <pre className={`font-mono whitespace-pre-wrap break-words text-slate-200 ${fontClass}`}>
              {filteredText}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
