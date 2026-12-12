
import { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router";

const Login = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data } = await axios.post(
        `${import.meta.env.VITE_BACKEND_URL}/api/auth/login`,
        {
          email,
          password,
        },
        {
          withCredentials: true,
        }
      );

      console.log("Login Response:", data);
      console.log("User:", data.data.name);
      console.log("Role:", data.data.role);

      if (data.success) {
        if (data.data.role === "admin") {
          window.location.href = "/admin";
        } else if (data.data.role === "customer") {
          window.location.href = "/";
        }
      }
    } catch (error) {
      setError(
        error.response?.data?.message || "Login failed. Please try again."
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
            <p className="text-sm text-red-600">{error}</p>
          )}

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1.5">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-nuvio-border bg-nuvio-ivory/50 px-4 py-2.5 text-sm focus:outline-none focus:border-nuvio-gold"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-nuvio-border bg-nuvio-ivory/50 px-4 py-2.5 text-sm focus:outline-none focus:border-nuvio-gold"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-nuvio-obsidian text-nuvio-ivory text-sm font-medium hover:bg-nuvio-charcoal disabled:opacity-60"
          >
            {loading ? "Signing In..." : "Log In"}
          </button>

          <p className="text-center text-sm text-nuvio-taupe">
            Don't have an account?{" "}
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