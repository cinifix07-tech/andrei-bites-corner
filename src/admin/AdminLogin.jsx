import { useState } from "react";
import { loginFromUsersTable } from "../createClient";
import "./index.css";
import officialLogo from "../assets/OFFICAL-LOGO.png";

const securityHighlights = [
  {
    icon: "shield_lock",
    title: "Secure authentication",
    detail: "Protected admin sign-in with encrypted sessions and policy enforcement.",
  },
  {
    icon: "fact_check",
    title: "Auditable access",
    detail: "All attempts are logged for operational visibility and compliance.",
  },
  {
    icon: "smartphone",
    title: "MFA verification",
    detail: "A second-factor challenge is required on untrusted devices.",
  },
];

function Login({ onLoginSuccess, onBackToLanding }) {
  const currentYear = new Date().getFullYear();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    rememberDevice: true,
  });
  const [formMessage, setFormMessage] = useState({
    type: "",
    text: "",
  });

  const onInputChange = (event) => {
    const { id, value, checked, type } = event.target;

    setFormData((previous) => ({
      ...previous,
      [id]: type === "checkbox" ? checked : value,
    }));

    if (formMessage.text) {
      setFormMessage({ type: "", text: "" });
    }
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    if (!formData.email.trim() || !formData.password.trim()) {
      setFormMessage({
        type: "error",
        text: "Please enter your email and password.",
      });
      return;
    }

    setIsSubmitting(true);
    setFormMessage({ type: "", text: "" });

    try {
      const { user, error } = await loginFromUsersTable(formData.email, formData.password);

      if (error) {
        setFormMessage({
          type: "error",
          text: `Login failed: ${error.message}`,
        });
        return;
      }

      if (!user) {
        setFormMessage({
          type: "error",
          text: "Invalid credentials. Please check your login details.",
        });
        return;
      }

      if (formData.rememberDevice) {
        localStorage.setItem("abc_admin_user", JSON.stringify(user));
      } else {
        localStorage.removeItem("abc_admin_user");
      }

      setFormMessage({
        type: "success",
        text: `Welcome back${user.first_name ? `, ${user.first_name}` : ""}. Role ID: ${user.role_id}.`,
      });

      onLoginSuccess?.(user);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="admin-shell min-h-screen bg-slate-950 text-slate-100"
      style={{ fontFamily: '"Lexend", sans-serif' }}
    >
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(239,68,68,0.16),transparent_28%),radial-gradient(circle_at_85%_80%,rgba(14,116,144,0.14),transparent_30%)]" />

      <header className="relative z-10 border-b border-slate-800/80 bg-slate-900/70 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 md:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-900">
              <img alt="Andrei Bites Corner logo" className="h-8 w-8 object-contain" src={officialLogo} />
            </div>
            <div>
              <p
                className="text-base font-extrabold tracking-tight text-slate-100"
                style={{ fontFamily: '"Work Sans", sans-serif' }}
              >
                Andrei Bites Corner
              </p>
              <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Admin Portal</p>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-sm text-slate-400 md:flex">
            <a className="transition-colors hover:text-slate-100" href="#">
              Support
            </a>
            <a className="transition-colors hover:text-slate-100" href="#">
              Security Status
            </a>
          </nav>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 md:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:py-16">
        <section className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6 backdrop-blur-md md:p-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-slate-200">
            <span className="material-symbols-outlined text-base">verified_user</span>
            Trusted Access
          </span>

          <h1
            className="mt-5 text-3xl font-extrabold leading-tight text-slate-100 md:text-4xl"
            style={{ fontFamily: '"Work Sans", sans-serif' }}
          >
            Professional access for your operations team.
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 md:text-base">
            Sign in with authorized administrator credentials to manage ordering, inventory, and reporting workflows.
            This environment is monitored and protected at all times.
          </p>

          <div className="mt-8 space-y-3">
            {securityHighlights.map((item) => (
              <article
                className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4"
                key={item.title}
              >
                <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-slate-200">
                  <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-100">{item.title}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400 md:text-sm">{item.detail}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="clean-panel rounded-2xl p-6 shadow-2xl shadow-black/35 md:p-8">
          <h2
            className="text-2xl font-extrabold tracking-tight text-slate-100"
            style={{ fontFamily: '"Work Sans", sans-serif' }}
          >
          ANDREI BITES CORNER
          </h2>
          <p className="mt-2 text-sm text-slate-400">Use your registered email and password to continue.</p>

          <form className="mt-7 space-y-5" onSubmit={onSubmit}>
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.1em] text-slate-400" htmlFor="email">
                Email
              </label>
              <div className="relative">
                <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                  badge
                </span>
                <input
                  autoComplete="email"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/70 py-3 pl-11 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-500/40 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={isSubmitting}
                  id="email"
                  onChange={onInputChange}
                  placeholder="name@andreibites.com"
                  type="email"
                  value={formData.email}
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-400" htmlFor="password">
                  Password
                </label>
                <a className="text-xs font-semibold text-slate-300 transition-colors hover:text-white" href="#">
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                  lock
                </span>
                <input
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/70 py-3 pl-11 pr-12 text-sm text-slate-100 placeholder:text-slate-500 focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-500/40 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={isSubmitting}
                  id="password"
                  onChange={onInputChange}
                  placeholder="Enter your password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                />
                <button
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={isSubmitting}
                  onClick={() => setShowPassword((previous) => !previous)}
                  type="button"
                  href="./dashboard.jsx">
                  <span className="material-symbols-outlined text-[19px]">
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-3" htmlFor="rememberDevice">
              <input
                checked={formData.rememberDevice}
                className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-slate-950 text-red-500 focus:ring-red-500/50"
                disabled={isSubmitting}
                id="rememberDevice"
                onChange={onInputChange}
                type="checkbox"
              />
              <span>
                <span className="block text-sm font-medium text-slate-200">Remember this trusted device</span>
                <span className="block text-xs text-slate-400">Additional verification is still required for sensitive actions.</span>
              </span>
            </label>

            <button
              className="brand-gradient w-full rounded-xl px-4 py-3 text-sm font-extrabold uppercase tracking-[0.12em] text-white transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSubmitting}
              style={{ fontFamily: '"Work Sans", sans-serif' }}
              type="submit"
            >
              {isSubmitting ? "Signing In..." : "Sign In"}
            </button>

            <button
              className="w-full rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-sm font-semibold text-slate-200 transition hover:border-slate-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSubmitting}
              onClick={() => onBackToLanding?.()}
              type="button"
            >
              Back to Landing Page
            </button>

            <p
              aria-live="polite"
              className={`min-h-5 text-sm ${formMessage.type === "error" ? "text-rose-400" : "text-emerald-400"}`}
              role="status"
            >
              {formMessage.text}
            </p>
          </form>
        </section>
      </main>

      <footer className="relative z-10 border-t border-slate-800 bg-slate-900/60 px-4 py-4 text-center text-xs text-slate-500 md:px-8">
        Authorized personnel only | Copyright {currentYear} Andrei Bites Corner | Developed by: Cinifix Team | <a className="underline transition-colors hover:text-slate-300" href="#">Privacy Policy</a>
      </footer>
    </div>
  );
}

export default Login;
