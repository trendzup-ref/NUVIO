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

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;
const PASSWORD_REGEX =
  /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

const Register = () => {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isAccepted, setIsAccepted] = useState(false);

  const [isHiddenPassword, setIsHiddenPassword] = useState(true);
  const [isHiddenConfirmPassword, setIsHiddenConfirmPassword] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();

    if (
      !trimmedName ||
      !normalizedEmail ||
      !trimmedPhone ||
      !password ||
      !confirmPassword
    ) {
      setError("All fields are mandatory.");
      return;
    }

    if (trimmedName.length < 3 || trimmedName.length > 12) {
      setError("Name must be between 3 and 12 characters.");
      return;
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!PHONE_REGEX.test(trimmedPhone)) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (!PASSWORD_REGEX.test(password)) {
      setError(
        "Password must be at least 8 characters and include uppercase, lowercase, number, and special character (@$!%*?&)."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (!isAccepted) {
      setError("Please accept the Terms & Conditions.");
      return;
    }

    setLoading(true);
    try {
      await axiosInstance.post("/auth/register", {
        name: trimmedName,
        email: normalizedEmail,
        phone: trimmedPhone,
        password,
        confirmPassword,
        isAccepted,
      });

      setSuccess("Registration successful! Redirecting to login...");
      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 1200);
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || "Registration failed."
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

        <form onSubmit={handleRegister} className="p-8 space-y-4">
          <div>
            <h1 className="font-serif text-2xl font-semibold text-nuvio-obsidian">
              Create Account
            </h1>
            <p className="mt-1 text-sm text-nuvio-taupe">
              Join NUVIO for curated luxury gifting.
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {success}
            </div>
          )}

          <div>
            <label
              htmlFor="name"
              className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1"
            >
              Name
            </label>
            <input
              type="text"
              name="name"
              id="name"
              required
              minLength={3}
              maxLength={12}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="3–12 characters"
              className="w-full rounded-xl border border-nuvio-border bg-nuvio-ivory/50 px-4 py-2.5 text-sm text-nuvio-obsidian focus:outline-none focus:border-nuvio-gold focus:bg-white transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1"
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
              htmlFor="phone"
              className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1"
            >
              Phone Number
            </label>
            <input
              type="tel"
              name="phone"
              id="phone"
              required
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit mobile number"
              className="w-full rounded-xl border border-nuvio-border bg-nuvio-ivory/50 px-4 py-2.5 text-sm text-nuvio-obsidian focus:outline-none focus:border-nuvio-gold focus:bg-white transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1"
            >
              Password
            </label>
            <div className="relative">
              <input
                type={isHiddenPassword ? "password" : "text"}
                name="password"
                id="password"
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars, Aa1@"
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

          <div>
            <label
              htmlFor="confirmPassword"
              className="block text-xs font-medium uppercase tracking-wider text-nuvio-charcoal mb-1"
            >
              Confirm Password
            </label>
            <div className="relative">
              <input
                type={isHiddenConfirmPassword ? "password" : "text"}
                name="confirmPassword"
                id="confirmPassword"
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full rounded-xl border border-nuvio-border bg-nuvio-ivory/50 px-4 py-2.5 pr-11 text-sm text-nuvio-obsidian focus:outline-none focus:border-nuvio-gold focus:bg-white transition-colors"
              />
              <button
                type="button"
                onClick={() => setIsHiddenConfirmPassword((prev) => !prev)}
                aria-label={
                  isHiddenConfirmPassword
                    ? "Show confirm password"
                    : "Hide confirm password"
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-nuvio-taupe hover:text-nuvio-obsidian cursor-pointer"
              >
                {isHiddenConfirmPassword ? <EyeIcon /> : <EyeOffIcon />}
              </button>
            </div>
          </div>

          <label
            htmlFor="acceptTerm"
            className="flex items-center gap-2.5 text-sm text-nuvio-charcoal cursor-pointer pt-1"
          >
            <input
              type="checkbox"
              name="acceptTerm"
              id="acceptTerm"
              checked={isAccepted}
              onChange={(e) => setIsAccepted(e.target.checked)}
              className="rounded border-nuvio-border accent-nuvio-gold"
            />
            <span>I accept the Terms &amp; Conditions</span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-nuvio-obsidian text-nuvio-ivory text-sm font-medium tracking-wide hover:bg-nuvio-charcoal transition-colors cursor-pointer disabled:opacity-60"
          >
            {loading ? "Creating Account..." : "Register"}
          </button>

          <p className="text-center text-sm text-nuvio-taupe">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-medium text-nuvio-gold-dark hover:underline"
            >
              Log In
            </Link>
          </p>
        </form>
      </div>
    </main>
  );
};

export default Register;
