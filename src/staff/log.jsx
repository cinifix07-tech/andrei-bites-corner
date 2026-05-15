import { useState } from "react";
import { loginCashierFromUsersTable } from "../createClient";
import "../staff/staff.css";

function CashiersLog({ onBackToLanding, onLoginSuccess }) {
  const [cashierEmail, setCashierEmail] = useState("");
  const [securityPin, setSecurityPin] = useState("");
  const [activeField, setActiveField] = useState("email");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState({
    type: "",
    text: "",
  });

  const handleBackToLanding = () => {
    if (typeof onBackToLanding === "function") {
      onBackToLanding();
      return;
    }

    if (typeof window !== "undefined" && window.history.length > 1) {
      window.history.back();
    }
  };

  const handleLogin = async () => {
    if (!cashierEmail.trim() || !securityPin.trim()) {
      setFormMessage({
        type: "error",
        text: "Please enter cashier email and password.",
      });
      return;
    }

    setIsSubmitting(true);
    setFormMessage({ type: "", text: "" });

    try {
      const { user, error } = await loginCashierFromUsersTable(cashierEmail, securityPin);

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
          text: "Invalid credentials. Please verify email and password.",
        });
        return;
      }

      localStorage.setItem("abc_cashier_user", JSON.stringify(user));
      setFormMessage({
        type: "success",
        text: `Welcome back${user.first_name ? `, ${user.first_name}` : ""}.`,
      });
      onLoginSuccess?.(user);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="cashier-shell min-h-screen overflow-x-hidden bg-background font-body text-on-surface selection:bg-primary-container selection:text-white">
      <div className="flex min-h-screen flex-col">
        {/* Top Navigation Bar */}
        <header className="flex h-16 items-center justify-between border-b border-outline-variant/15 bg-surface-container px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              aria-label="Back to landing page"
              className="flex h-10 items-center justify-center gap-2 rounded-full px-3 text-white transition-colors hover:bg-surface-container-high"
              onClick={handleBackToLanding}
              type="button"
            >
              <span aria-hidden="true" className="text-lg leading-none">
                
              </span>
              <span className="material-symbols-outlined">arrow_back</span>
              <span className="font-label text-xs font-bold uppercase tracking-wider">Back</span>
            </button>
           
            <span className="font-headline text-lg font-bold tracking-tight">ANDREI BITES POS</span>
          </div>
          <div className="hidden items-center gap-6 sm:flex">
            <button
              className="flex items-center gap-2 text-on-surface-variant transition-colors hover:text-on-surface"
              type="button"
            >
              <span className="material-symbols-outlined">lock</span>
            </button>
            <button
              className="flex items-center gap-2 text-on-surface-variant transition-colors hover:text-on-surface"
              type="button"
            >
              <span className="material-symbols-outlined">settings</span>
            </button>
          </div>
        </header>

        <main className="relative flex flex-grow items-center justify-center p-4 sm:p-6">
          {/* Background Editorial Element */}
          <div className="pointer-events-none absolute inset-0 z-0 hidden items-center justify-center overflow-hidden opacity-5 lg:flex">
            <h1 className="whitespace-nowrap font-headline text-[30rem] font-black leading-none">
              ANDREI BITES
            </h1>
          </div>

          {/* Main Login Container */}
          <div className="glass-panel z-10 grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-xl border border-outline-variant/10 shadow-2xl lg:grid-cols-12">
            {/* Left Side: Branding & Visuals */}
            <div className="relative hidden flex-col justify-between border-r border-outline-variant/15 bg-surface-container-high p-12 lg:col-span-5 lg:flex">
              <div className="space-y-4">
                <div className="mb-8 h-1 w-16 bg-primary-container" />
                <h2 className="font-headline text-5xl font-bold uppercase leading-tight tracking-tighter">
                  Andrei
                  <br />
                  Bites
                  <br />
                  <span className="text-primary-container">Corner</span>
                </h2>
                <p className="max-w-xs font-light tracking-wide text-on-surface-variant">
                  Secure terminal access for authorized culinary personnel only.
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 font-label text-xs uppercase tracking-widest text-on-surface-variant/50">
                  <span
                    className="material-symbols-outlined text-sm"
                    style={{ fontVariationSettings: '"FILL" 1' }}
                  >
                    verified_user
                  </span>
                  <span>Terminal encrypted</span>
                </div>
                <div className="text-headline text-6xl font-black opacity-10">V.04</div>
              </div>

              {/* Decorative Image Section */}
              <div className="absolute bottom-0 right-0 h-32 w-32 translate-x-8 translate-y-8 transform opacity-20">
                <img
                  alt="Dark moody kitchen aesthetic"
                  className="h-full w-full rounded-full object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuDwfqDw8C3DyiS7kaeTga8v1SLpivvLVbd0O_w9rJwMda-AdP_jvbk1egxLRuqbkjvcKxRQ7J2IuOGPuJqo_SzjhGWUOAdVM2yeD1Ekxx4WNSqf6x-eppBM3D-r1mrjEA4KgaEuaCwBmpwu9teNQp41-hk4rnfzgGwGHbeL8bP_WnWgia0wjnUe9lWqg83orKb3IxJMLnQlAkxD0q6yVToCPl8IROFSM7HspKisKyI0tgHQmL524NvYL2P4UzEZImdUQvFgkwy1BXE"
                />
              </div>
            </div>

            {/* Right Side: Interaction */}
            <div className="flex flex-col bg-surface-dim p-6 sm:p-8 lg:col-span-7 lg:p-16">
              <div className="flex flex-col gap-10">
                <div className="space-y-6">
                  {/* Inputs */}
                  <div className="space-y-4">
                    <div className="group">
                      <label className="mb-2 block font-label text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant transition-colors group-focus-within:text-primary">
                        CASHIER EMAIL
                      </label>
                      <div
                        className={`rounded-lg border bg-surface-container-lowest p-1 transition-all ${
                          activeField === "email"
                            ? "border-primary-container/50"
                            : "border-transparent focus-within:border-primary-container/50"
                        }`}
                      >
                        <input
                          className="w-full border-none bg-transparent px-4 py-3 font-headline text-2xl font-bold tracking-wide text-on-surface placeholder:text-surface-container-highest focus:ring-0"
                          onChange={(event) => setCashierEmail(event.target.value.trim().toLowerCase())}
                          onClick={() => setActiveField("email")}
                          onFocus={() => setActiveField("email")}
                          onKeyDown={() => setActiveField("email")}
                          placeholder="ENTER EMAIL"
                          type="email"
                          value={cashierEmail}
                        />
                      </div>
                    </div>

                    <div className="group">
                      <div className="mb-2 flex items-end justify-between">
                        <label className="block font-label text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant transition-colors group-focus-within:text-primary">
                          Security PIN
                        </label>
                        <a
                          className="font-label text-[10px] font-bold uppercase tracking-widest text-primary-container transition-colors hover:text-primary"
                          href="#"
                        >
                          Forgot PIN?
                        </a>
                      </div>
                      <div
                        className={`rounded-lg border bg-surface-container-lowest p-1 transition-all ${
                          activeField === "securityPin"
                            ? "border-primary-container/50"
                            : "border-transparent focus-within:border-primary-container/50"
                        }`}
                      >
                        <input
                          className="w-full border-none bg-transparent px-4 py-3 font-headline text-2xl font-bold tracking-[0.5em] text-on-surface placeholder:text-surface-container-highest focus:ring-0"
                          onChange={(event) => setSecurityPin(event.target.value)}
                          onClick={() => setActiveField("securityPin")}
                          onFocus={() => setActiveField("securityPin")}
                          onKeyDown={() => setActiveField("securityPin")}
                          placeholder="****"
                          type="password"
                          value={securityPin}
                        />
                      </div>
                    </div>
                  </div>

                 

                  {/* Login Action */}
                  <button
                    className="kinetic-gradient group flex h-16 w-full items-center justify-center gap-3 rounded-xl shadow-lg shadow-primary-container/20 transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
                    disabled={isSubmitting}
                    onClick={handleLogin}
                    type="button"
                  >
                    <span className="font-headline text-lg font-bold uppercase tracking-widest text-white">
                      {isSubmitting ? "Logging In..." : "Log In"}
                    </span>
                    <span className="material-symbols-outlined text-white transition-transform group-hover:translate-x-1">
                      arrow_forward
                    </span>
                  </button>
                  <p
                    aria-live="polite"
                    className={`min-h-5 text-sm ${
                      formMessage.type === "error" ? "text-rose-400" : "text-emerald-400"
                    }`}
                    role="status"
                  >
                    {formMessage.text}
                  </p>
                </div>

                {/* Footer Info */}
                <div className="flex items-center justify-between border-t border-outline-variant/10 pt-4 font-label text-[10px] uppercase tracking-widest text-on-surface-variant/40">
                  <span>Station: MAIN-FRONT-01</span>
                  <span>Shift: AM-OPEN</span>
                </div>
              </div>
            </div>
          </div>

          {/* Peripheral Decorative Elements */}
          <div className="pointer-events-none absolute bottom-12 right-12 hidden flex-col items-end gap-1 opacity-20 lg:flex">
            <span className="font-headline text-8xl font-bold leading-none">08:42</span>
            <span className="font-label text-sm tracking-[0.5em]">MONDAY MORNING</span>
          </div>
        </main>

        {/* Bottom Notification */}
        <footer className="flex min-h-10 flex-col items-start justify-between gap-2 bg-surface-container-lowest px-4 py-2 font-label text-[10px] uppercase tracking-widest text-on-surface-variant/60 sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-tertiary shadow-[0_0_8px_rgba(138,209,230,0.5)]" />
              <span>System Online</span>
            </div>
            <span>Encrypted Tunnel: active</span>
          </div>
          <div>BUILD 2.4.0-NOIR</div>
        </footer>
      </div>
    </div>
  );
}

export default CashiersLog;
