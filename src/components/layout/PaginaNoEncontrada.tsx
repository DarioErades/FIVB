import { Link } from 'react-router-dom';
import { useTituloPagina } from '../../lib/useTituloPagina';

export default function PaginaNoEncontrada() {
  useTituloPagina('Página no encontrada');

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-white/[0.07] bg-white/[0.025] p-8 text-center shadow-xl shadow-black/30">
      <p className="font-mono text-4xl font-black text-fuchsia-400">404</p>
      <h1 className="mt-2 text-xl font-bold text-white">Página no encontrada</h1>
      <p className="mt-2 text-sm text-slate-400">
        La ruta que buscas no existe o el enlace ha cambiado.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-fuchsia-500/25 transition hover:brightness-110"
      >
        ← Volver a torneos
      </Link>
    </div>
  );
}
