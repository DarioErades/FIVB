export default function LiveBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-300 ring-1 ring-red-400/40">
      <span className="live-dot h-1.5 w-1.5 rounded-full bg-red-400" aria-hidden="true" />
      En directo
    </span>
  );
}
