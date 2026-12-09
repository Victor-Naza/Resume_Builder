import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../models/context/auth-context";

export const ProtectedLayout = () => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-canvas font-body text-ink">
        <p className="text-sm text-ink/60">Carregando sessão…</p>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
};

