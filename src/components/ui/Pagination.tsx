interface Props {
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}

/**
 * Compresses a large page range down to first/last plus a window around the
 * current page, using `null` as an ellipsis marker between gaps.
 */
function pageWindow(page: number, pageCount: number): Array<number | null> {
  const pages = new Set<number>([1, pageCount, page, page - 1, page + 1, page - 2, page + 2]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= pageCount).sort((a, b) => a - b);

  const result: Array<number | null> = [];
  let prev: number | null = null;
  for (const p of sorted) {
    if (prev !== null && p - prev > 1) result.push(null);
    result.push(p);
    prev = p;
  }
  return result;
}

export default function Pagination({ page, pageCount, onChange }: Props) {
  if (pageCount <= 1) return null;

  const buttonClass = (active: boolean) =>
    `min-w-8 rounded-lg px-2.5 py-1.5 text-sm font-medium transition ${
      active
        ? 'bg-fuchsia-500/20 text-fuchsia-300 ring-1 ring-fuchsia-400/40'
        : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
    }`;

  return (
    <nav
      aria-label="Paginación"
      className="mt-6 flex flex-wrap items-center justify-center gap-1.5"
    >
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        className={`${buttonClass(false)} disabled:pointer-events-none disabled:opacity-30`}
        aria-label="Página anterior"
      >
        ‹
      </button>

      {pageWindow(page, pageCount).map((p, i) =>
        p === null ? (
          <span key={`ellipsis-${i}`} className="px-1 text-sm text-slate-600">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={buttonClass(p === page)}
          >
            {p}
          </button>
        )
      )}

      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page === pageCount}
        className={`${buttonClass(false)} disabled:pointer-events-none disabled:opacity-30`}
        aria-label="Página siguiente"
      >
        ›
      </button>
    </nav>
  );
}
