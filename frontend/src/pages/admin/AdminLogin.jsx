import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { getApiErrorMessage } from "../../api/adminApi";
import { useAuth, useToast } from "../../context/contextObjects";

export const AdminLogin = () => {
  const { login, logout, isAuthenticated, isAdmin, loading } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const redirectTo = location.state?.from?.pathname || "/admin";

  useEffect(() => {
    if (!loading && isAuthenticated && isAdmin) {
      navigate(redirectTo, { replace: true });
    }
  }, [loading, isAuthenticated, isAdmin, navigate, redirectTo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const userData = await login(email.trim(), password);
      if (userData?.role !== "admin") {
        await logout();
        setError("Access denied. Administrator privileges are required.");
        return;
      }
      toast.success(`Welcome back, ${userData.name || "Admin"}`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Invalid email or password."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-nuvio-ivory px-4 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white border border-nuvio-border shadow-xl overflow-hidden">
        <div className="bg-nuvio-obsidian px-8 py-8 text-center">
          <p className="font-serif text-3xl tracking-[0.22em] font-semibold text-nuvio-ivory">
            NUVIO
          </p>
          <p className="mt-1.5 text-xs uppercase tracking-[0.2em] text-nuvio-gold">
            Admin Atelier
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          <div>
            <h1 className="font-serif text-2xl font-semibold text-nuvio-obsidian">
              Sign In
            </h1>
            <p className="mt-1 text-sm text-nuvio-taupe">
              Enter your administrator credentials to manage the store.
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1.5"
            >
              Email Address
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@nuvio.com"
              className="w-full rounded-xl border border-nuvio-border bg-nuvio-ivory/50 px-4 py-2.5 text-sm text-nuvio-obsidian placeholder:text-stone-400 focus:outline-none focus:border-nuvio-gold focus:bg-white transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-nuvio-border bg-nuvio-ivory/50 px-4 py-2.5 pr-16 text-sm text-nuvio-obsidian placeholder:text-stone-400 focus:outline-none focus:border-nuvio-gold focus:bg-white transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-nuvio-taupe hover:text-nuvio-obsidian cursor-pointer"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-nuvio-obsidian text-nuvio-ivory text-sm font-medium tracking-wide hover:bg-nuvio-charcoal transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting ? "Signing In..." : "Access Dashboard"}
          </button>
        </form>
      </div>
    </div>
  );
};
