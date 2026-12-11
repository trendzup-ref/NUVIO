import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "../../context/contextObjects";

export const AdminRoute = () => {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-nuvio-ivory text-nuvio-obsidian">
        <div className="h-9 w-9 rounded-full border-2 border-nuvio-border border-t-nuvio-gold animate-spin" />
        <p className="mt-4 font-serif text-lg tracking-wide text-nuvio-taupe">
          Verifying NUVIO Admin Session...
        </p>
      </div>
    );
  }

  if (!isAuthenticated || !isAdmin) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};
