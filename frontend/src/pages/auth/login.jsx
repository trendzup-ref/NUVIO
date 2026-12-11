import { useState } from "react";
import { Link, useNavigate } from "react-router";
import axiosInstance from "../../api/axiosInstance";

const EyeIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
    <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
    <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
    <line x1="2" y1="2" x2="22" y2="22" />
  </svg>
);

const Login = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isHiddenPassword, setIsHiddenPassword] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await axiosInstance.post("/auth/login", {
        email: email.trim(),
        password,
      });

      const role = data?.data?.role;
      if (role === "admin") {
        navigate("/admin", { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || "Invalid email or password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-nuvio-ivory px-4 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white border border-nuvio-border shadow-xl overflow-hidden">
        <div className="bg-nuvio-obsidian px-8 py-7 text-center">
          <p className="font-serif text-3xl tracking-[0.22em] font-semibold text-nuvio-ivory">
            NUVIO
          </p>
          <p className="mt-1 text-xs uppercase tracking-[0.2em] text-nuvio-gold">
            Luxury Gifting
          </p>
        </div>

        <form onSubmit={handleLogin} className="p-8 space-y-5">
          <div>
            <h1 className="font-serif text-2xl font-semibold text-nuvio-obsidian">
              Welcome Back
            </h1>
            <p className="mt-1 text-sm text-nuvio-taupe">
              Sign in to your NUVIO account.
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1.5"
            >
              Email
            </label>
            <input
              type="email"
              name="email"
              id="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-nuvio-border bg-nuvio-ivory/50 px-4 py-2.5 text-sm text-nuvio-obsidian focus:outline-none focus:border-nuvio-gold focus:bg-white transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                type={isHiddenPassword ? "password" : "text"}
                name="password"
                id="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-nuvio-border bg-nuvio-ivory/50 px-4 py-2.5 pr-11 text-sm text-nuvio-obsidian focus:outline-none focus:border-nuvio-gold focus:bg-white transition-colors"
              />
              <button
                type="button"
                onClick={() => setIsHiddenPassword((prev) => !prev)}
                aria-label={isHiddenPassword ? "Show password" : "Hide password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-nuvio-taupe hover:text-nuvio-obsidian cursor-pointer"
              >
                {isHiddenPassword ? <EyeIcon /> : <EyeOffIcon />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-nuvio-obsidian text-nuvio-ivory text-sm font-medium tracking-wide hover:bg-nuvio-charcoal transition-colors cursor-pointer disabled:opacity-60"
          >
            {loading ? "Signing In..." : "Log In"}
          </button>

          <p className="text-center text-sm text-nuvio-taupe">
            Don&apos;t have an account?{" "}
            <Link
              to="/register"
              className="font-medium text-nuvio-gold-dark hover:underline"
            >
              Register
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
};

export default Login;
