import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface ToastProps {
  toast: ToastMessage | null;
}

export function Toast({ toast }: ToastProps) {
  if (!toast) return null;

  const styles =
    toast.tone === 'error'
      ? 'border-rose-500/40 bg-rose-950/95 text-rose-100'
      : toast.tone === 'info'
        ? 'border-cyan-500/40 bg-slate-900/95 text-cyan-100'
        : 'border-emerald-500/40 bg-slate-900/95 text-emerald-100';

  const Icon = toast.tone === 'error' ? AlertCircle : toast.tone === 'info' ? Info : CheckCircle2;

  return (
    <div className="fixed bottom-5 right-5 z-[60] pointer-events-none">
      <div
        className={`animate-winner-pop inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-semibold shadow-2xl backdrop-blur-md ${styles}`}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span>{toast.text}</span>
      </div>
    </div>
  );
}
