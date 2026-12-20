import { Link, isRouteErrorResponse, useRouteError } from 'react-router-dom';

export default function ErrorRuta() {
  const error = useRouteError();
  const mensaje = isRouteErrorResponse(error)
    ? `${error.status} · ${error.statusText || 'Error al cargar la página'}`
    : error instanceof Error
      ? error.message
      : 'Ha ocurrido un error inesperado.';

  return (
    <div className="mx-auto my-12 max-w-md rounded-2xl border border-red-400/20 bg-red-500/[0.06] p-8 text-center shadow-xl shadow-black/30">
      <h1 className="text-xl font-bold text-white">Algo ha salido mal</h1>
      <p className="mt-2 text-sm text-slate-300">{mensaje}</p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/15 transition hover:bg-white/15"
      >
        ← Volver al inicio
      </Link>
    </div>
  );
}
