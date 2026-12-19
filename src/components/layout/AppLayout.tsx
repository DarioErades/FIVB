import { Link, NavLink, Outlet } from 'react-router-dom';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `relative rounded-lg px-3.5 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-white/10 text-white shadow-lg shadow-fuchsia-500/10 ring-1 ring-white/10'
      : 'text-slate-400 hover:text-white hover:bg-white/5'
  }`;

export default function AppLayout() {
  return (
    <div className="app-aurora flex min-h-screen flex-col text-slate-200">
      <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-[#07070c]/70 backdrop-blur-xl">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
          <Link to="/" className="group flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 via-violet-500 to-cyan-400 text-sm font-black text-white shadow-lg shadow-fuchsia-500/30">
              V
            </span>
            <span className="text-[15px] font-bold tracking-tight text-white">
              Fivb<span className="text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 to-cyan-300">Beach</span>
            </span>
          </Link>
          <div className="flex items-center gap-1">
            <NavLink to="/" end className={navLinkClass}>Torneos</NavLink>
            <NavLink to="/players" className={navLinkClass}>Jugadores</NavLink>
            <NavLink to="/rankings" className={navLinkClass}>Clasificación</NavLink>
            <NavLink to="/rnvp" className={navLinkClass}>RNVP</NavLink>
          </div>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
        <Outlet />
      </main>

      <footer className="border-t border-white/[0.06] px-5 py-8 text-center text-xs text-slate-600">
        Datos en directo de la API pública VIS de la FIVB
      </footer>
    </div>
  );
}
