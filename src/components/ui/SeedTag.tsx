/** Small "[N]" badge for a team's real seed number (verified against live bracket draws). */
export default function SeedTag({ seed }: { seed: number | null }) {
  if (seed === null) return null;
  return <span className="ml-1 font-mono text-[11px] text-slate-500">[{seed}]</span>;
}
