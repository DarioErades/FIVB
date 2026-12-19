import type { ReactNode } from 'react';

interface Props {
  variant: 'loading' | 'error' | 'empty';
  children: ReactNode;
  hint?: ReactNode;
  onRetry?: () => void;
}

export default function StateMessage({ variant, children, hint, onRetry }: Props) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-white/10 px-6 py-20 text-center">
      {variant === 'loading' && (
        <span
          className="h-7 w-7 animate-spin rounded-full border-2 border-white/10 border-t-fuchsia-400"
          aria-hidden="true"
        />
      )}
      <p className={variant === 'error' ? 'font-medium text-rose-300' : 'text-slate-400'}>{children}</p>
      {hint && <p className="max-w-md text-sm text-slate-600">{hint}</p>}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-1 rounded-lg bg-white/[0.06] px-4 py-2 text-sm font-medium text-slate-200 ring-1 ring-white/10 transition hover:bg-white/10"
        >
          Reintentar
        </button>
      )}
    </div>
  );
}
