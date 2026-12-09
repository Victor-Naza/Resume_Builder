import { ArrowRightStartOnRectangleIcon, TrashIcon } from "@heroicons/react/20/solid";
import clsx from "clsx";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../models/context/auth-context";
import { ThemeMenu } from "./ThemeMenu";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  clsx(
    "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold transition",
    isActive ? "bg-ink/5 text-ink" : "text-ink/60 hover:bg-ink/5 hover:text-ink"
  );

export const AppShell = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isResumeEditPage = /^\/app\/resumes\/[^/]+\/edit$/.test(location.pathname);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // O editor ocupa a tela inteira e tem barra propria (voltar, salvar, exportar).
  if (isResumeEditPage) {
    return <Outlet />;
  }

  return (
    <div className="min-h-screen bg-canvas font-body text-ink">
      <header className="border-b border-ink/10 bg-surface">
        <div className="mx-auto flex w-full max-w-7xl items-center gap-4 px-5 py-3">
          <Link to="/app" className="font-heading text-lg font-bold tracking-tight text-ink">
            Gerador de Currículo
          </Link>
          <nav aria-label="Principal" className="flex items-center gap-1">
            <NavLink to="/app" end className={navLinkClass}>
              Currículos
            </NavLink>
            <NavLink to="/app/trash" className={navLinkClass}>
              <TrashIcon className="h-4 w-4" aria-hidden />
              Lixeira
            </NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <span className="mr-2 hidden text-sm text-ink/60 md:inline">{user?.email}</span>
            <ThemeMenu />
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold text-ink/70 transition hover:bg-ink/5 hover:text-ink"
            >
              <ArrowRightStartOnRectangleIcon className="h-4 w-4" aria-hidden />
              Sair
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl px-5 py-6">
        <Outlet />
      </main>
    </div>
  );
};
