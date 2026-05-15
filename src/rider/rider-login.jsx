import { useState } from "react";
import { loginRiderFromUsersTable } from "../createClient";
import "./rider.css";

function RiderLogin({ onBack, onLoginSuccess, onForgotEntryKey, onRequestAccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showUnderReviewModal, setShowUnderReviewModal] = useState(false);
  const [formMessage, setFormMessage] = useState({
    type: "",
    text: "",
  });

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!email.trim() || !password.trim()) {
      setFormMessage({
        type: "error",
        text: "Please enter your email and password.",
      });
      return;
    }

    setIsSubmitting(true);
    setFormMessage({ type: "", text: "" });

    try {
      const { user, error } = await loginRiderFromUsersTable(email, password);

      if (error) {
        const normalizedErrorMessage = String(error.message ?? "").trim();

        if (normalizedErrorMessage.toLowerCase().includes("under review")) {
          setShowUnderReviewModal(true);
          return;
        }

        setFormMessage({
          type: "error",
          text: `Login failed: ${normalizedErrorMessage || "Unable to log in right now."}`,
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
    <div className="rider-shell rider-login-page bg-background text-on-surface font-body selection:bg-primary-container selection:text-on-primary-container min-h-screen overflow-x-hidden">
      <header className="rider-topbar fixed left-0 right-0 top-0 z-50 border-none bg-zinc-900/50 backdrop-blur-xl">
        <div className="mx-auto flex h-full w-full max-w-[1920px] items-center justify-between px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-4">
            <button
              aria-label="Back"
              className="rounded-full p-2 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
              onClick={() => onBack?.()}
              type="button"
            >
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
            <div className="font-headline text-base font-black tracking-tighter text-[#ba1a1a] uppercase sm:text-xl lg:text-2xl">
              ANDREI BITES CORNER
            </div>
          </div>
          <div className="hidden items-center gap-8 md:flex">
            <span className="font-label text-xs font-medium tracking-widest text-zinc-500 uppercase">Secure Access</span>
          </div>
        </div>
      </header>

      <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 pb-20 pt-20 md:pb-12 md:pt-24">
        <div className="absolute inset-0 z-0">
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "url('https://lh3.googleusercontent.com/aida-public/AB6AXuD3mFFyNrU2Sui5jJ_A8Yv1GDBomFo04gYOrl0DqczFI4GI13Z701LefBWIggHukSh2_UUvbEXGiUMjKmXa-jmjT_alSMGzV2Aiwv2GxdXq7vOK13oo11OeDKFPp8IWvFHcUaXBlLO7crWFxR473JfF-pAHxgJwMOuH8eWAryRhc41kkZATEXcg1KIX01wPUfy9gp7WcD86sD7kIzAcyLDMmx4hmK5kUAAM8Y0k9aNxabKUsisyQdoeefxC2pseTMUhGyEz9i5Nup8')",
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#322f35_100%)]" />
        </div>

        <div className="relative z-10 w-full max-w-xl">
          <div className="flex flex-col gap-7 rounded-xl bg-surface-container-low p-5 shadow-2xl ring-1 ring-outline-variant/15 sm:gap-10 sm:p-10 lg:p-12">
            <div className="space-y-2 text-center">
              <h1 className="font-headline text-4xl font-black tracking-tighter text-on-surface uppercase leading-none sm:text-5xl">
                Welcome <span className="text-primary-container">Back</span>
              </h1>
              <p className="font-label text-sm tracking-[0.1em] text-on-surface-variant uppercase opacity-70">
                Enter the ANDREI EXPRESS logistics network
              </p>
            </div>

            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="group">
                <label className="mb-2 block font-label text-[10px] font-bold tracking-[0.2em] text-on-surface-variant uppercase transition-colors group-focus-within:text-primary">
                  EMAIL
                </label>
                <div className="relative rounded-xl bg-surface-container-lowest transition-all ring-primary-container/30 group-focus-within:ring-2">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant/50">mail</span>
                  <input
                    className="w-full border-none bg-transparent py-4 pl-12 pr-4 font-body text-base text-on-surface placeholder:text-zinc-700 focus:ring-0 sm:py-5 sm:text-lg"
                    onChange={(event) => {
                      setEmail(event.target.value);
                      if (formMessage.text) {
                        setFormMessage({ type: "", text: "" });
                      }
                    }}
                    placeholder="courier.id@andreis.com"
                    type="email"
                    value={email}
                  />
                </div>
              </div>

              <div className="group">
                <div className="mb-2 flex items-center justify-between">
                  <label className="block font-label text-[10px] font-bold tracking-[0.2em] text-on-surface-variant uppercase transition-colors group-focus-within:text-primary">
                    PASSWORD
                  </label>
                  <button
                    className="font-label text-[10px] tracking-[0.15em] text-primary-container uppercase decoration-2 underline-offset-4 hover:underline"
                    onClick={() => onForgotEntryKey?.()}
                    type="button"
                  >
                    Forgot Entry Key?
                  </button>
                </div>
                <div className="relative rounded-xl bg-surface-container-lowest transition-all ring-primary-container/30 group-focus-within:ring-2">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant/50">lock</span>
                  <input
                    className="w-full border-none bg-transparent py-4 pl-12 pr-4 font-body text-base text-on-surface placeholder:text-zinc-700 focus:ring-0 sm:py-5 sm:text-lg"
                    onChange={(event) => {
                      setPassword(event.target.value);
                      if (formMessage.text) {
                        setFormMessage({ type: "", text: "" });
                      }
                    }}
                    placeholder="********"
                    type="password"
                    value={password}
                  />
                </div>
              </div>

              <button
                className="rider-kinetic-gradient group flex w-full items-center justify-center gap-3 rounded-xl py-4 font-headline text-lg font-black tracking-widest text-white uppercase shadow-lg shadow-primary-container/20 transition-transform hover:scale-[0.98] disabled:opacity-60 sm:py-5 sm:text-xl"
                disabled={isSubmitting}
                type="submit"
              >
                {isSubmitting ? "Logging In..." : "Log In"}
                <span className="material-symbols-outlined transition-transform group-hover:translate-x-1">arrow_forward</span>
              </button>

              <p
                aria-live="polite"
                className={`min-h-5 text-sm ${formMessage.type === "error" ? "text-rose-400" : "text-emerald-400"}`}
                role="status"
              >
                {formMessage.text}
              </p>
            </form>

            <div className="relative flex items-center py-2">
              <div className="flex-grow border-t border-outline-variant/10" />
              <span className="mx-4 flex-shrink font-label text-[10px] font-bold tracking-[0.3em] text-zinc-600 uppercase">
                OR PROTOCOL
              </span>
              <div className="flex-grow border-t border-outline-variant/10" />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <button className="group flex items-center justify-center gap-3 rounded-xl bg-surface-container-highest py-4 transition-colors hover:bg-zinc-800" type="button">
                <img
                  alt="Google logo icon"
                  className="h-5 w-5 grayscale opacity-70 transition-all group-hover:grayscale-0 group-hover:opacity-100"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuDt40QyqdviGKYw5AXOp0YED9aq4jgb2aq8s55VGxOU_t0wedz-hyR1ZSwh-crTxB_iAA5Qnf11JfClfd2gdmRLgxZqBcrGtXrI0I3TkQSBsaJSza3k7pMsC5SlQpOtd9wRVNr6AxL1Kfywv6uFlKxpJCqe04B_reejblbV57F4GD4CxhqqTkTxnkdDEil9NtYqJDvoQAF0WgaGd-Pg4nCNV2hU-ghADzEWU_5YqBMv7aIWBiWoqrfljuqZzV7jryjxMGLJCII5f_8"
                />
                <span className="font-label text-[10px] font-bold tracking-[0.2em] text-on-surface-variant uppercase group-hover:text-on-surface">GOOGLE</span>
              </button>
              <button className="group flex items-center justify-center gap-3 rounded-xl bg-surface-container-highest py-4 transition-colors hover:bg-zinc-800" type="button">
                <span className="material-symbols-outlined text-zinc-500 group-hover:text-on-surface">ios</span>
                <span className="font-label text-[10px] font-bold tracking-[0.2em] text-on-surface-variant uppercase group-hover:text-on-surface">APPLE ID</span>
              </button>
            </div>

            <div className="pt-2 text-center">
              <p className="font-label text-xs tracking-widest text-zinc-500 uppercase">
                New Fleet Member?
                <button
                  className="ml-2 font-bold text-primary decoration-2 underline-offset-4 hover:underline"
                  onClick={() => onRequestAccess?.()}
                  type="button"
                >
                  Request Access
                </button>
              </p>
            </div>
          </div>
        </div>
      </main>

      {showUnderReviewModal ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 px-4">
          <div className="w-full max-w-md rounded-2xl border border-outline-variant/20 bg-surface-container p-8 shadow-2xl">
            <div className="flex flex-col items-center text-center">
              <span className="material-symbols-outlined text-6xl text-primary">hourglass_top</span>
              <h2 className="mt-4 font-headline text-2xl font-extrabold uppercase tracking-wide text-on-surface">
                Account Under Review
              </h2>
              <p className="mt-3 text-sm text-on-surface-variant leading-relaxed">
                Your account is under review by the admin.
              </p>
              <button
                className="mt-6 kinetic-gradient rounded-xl px-6 py-3 text-sm font-bold uppercase tracking-widest text-white"
                onClick={() => setShowUnderReviewModal(false)}
                type="button"
              >
                Okay
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <footer className="md:fixed bottom-0 left-0 right-0 z-50 bg-[#322f35]">
        <div className="mx-auto flex w-full max-w-[1920px] flex-col items-center justify-between gap-4 border-t border-zinc-900 px-4 py-5 sm:px-6 sm:py-6 md:flex-row md:px-12 md:py-8">
          <div className="font-['Lexend'] text-[10px] font-light tracking-[0.2em] text-zinc-600 uppercase">
            (c) 2024 VELOCITY EDITORIAL SUITE. KINETIC NOIR LOGISTICS.
          </div>
          <div className="flex flex-wrap justify-center gap-5 md:gap-10">
            <a
              className="font-['Lexend'] text-[10px] font-light tracking-[0.2em] text-zinc-600 uppercase transition-colors decoration-[#ba1a1a] decoration-2 underline-offset-4 hover:text-zinc-300 hover:underline"
              href="#"
            >
              Privacy Protocol
            </a>
            <a
              className="font-['Lexend'] text-[10px] font-light tracking-[0.2em] text-zinc-600 uppercase transition-colors decoration-[#ba1a1a] decoration-2 underline-offset-4 hover:text-zinc-300 hover:underline"
              href="#"
            >
              Service Terms
            </a>
            <a
              className="font-['Lexend'] text-[10px] font-light tracking-[0.2em] text-zinc-600 uppercase transition-colors decoration-[#ba1a1a] decoration-2 underline-offset-4 hover:text-zinc-300 hover:underline"
              href="#"
            >
              Rider Support
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default RiderLogin;
