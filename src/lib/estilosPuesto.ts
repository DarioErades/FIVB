export function clasesPuesto(puesto: number | null): string {
  if (puesto === 1) return 'bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950';
  if (puesto === 2) return 'bg-gradient-to-br from-slate-200 to-slate-400 text-slate-900';
  if (puesto === 3) return 'bg-gradient-to-br from-orange-400 to-orange-600 text-orange-950';
  if (puesto === null) return 'bg-white/[0.04] text-slate-600 ring-1 ring-white/10';
  return 'bg-white/[0.06] text-slate-300 ring-1 ring-white/10';
}

export function clasesMedalla(posicion: number): string {
  if (posicion === 1) return 'bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950 shadow-lg shadow-amber-500/30';
  if (posicion === 2) return 'bg-gradient-to-br from-slate-200 to-slate-400 text-slate-900 shadow-lg shadow-slate-400/20';
  if (posicion === 3) return 'bg-gradient-to-br from-orange-400 to-orange-600 text-orange-950 shadow-lg shadow-orange-500/25';
  return 'bg-white/[0.06] text-slate-400 ring-1 ring-white/10';
}
