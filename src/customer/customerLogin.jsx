import { useState } from "react";
import { loginCustomerFromUsersTable } from "../createClient";

function GoogleIcon({ className = "h-5 w-5" }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 533.5 544.3">
      <path
        d="M533.5 278.4c0-18.4-1.5-36.1-4.3-53.1H272v100.6h147.4c-6.4 34.4-25.7 63.6-54.8 83.1v68h88.5c51.8-47.7 80.4-118 80.4-198.6z"
        fill="#4285F4"
      />
      <path
        d="M272 544.3c73.8 0 135.7-24.4 181-66.3l-88.5-68c-24.6 16.5-56.1 26.2-92.5 26.2-71 0-131.1-47.9-152.6-112.3H28.1v70.5c45.1 89.3 137.5 149.9 243.9 149.9z"
        fill="#34A853"
      />
      <path
        d="M119.4 323.9c-10.8-32.3-10.8-67.2 0-99.5V153.9H28.1c-39.9 79.4-39.9 171.1 0 250.5l91.3-70.5z"
        fill="#FBBC04"
      />
      <path
        d="M272 107.7c39.9-.6 78.3 14.4 107.6 42.1l80.2-80.2C413.8 24.1 346.4-.8 272 0 165.6 0 73.2 60.6 28.1 153.9l91.3 70.5C140.9 155.6 201 107.7 272 107.7z"
        fill="#EA4335"
      />
    </svg>
  );
}

function CustomerLogin({ onBack, onLoginSuccess, onForgotPassword, onSignUp }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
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
      const { user, error } = await loginCustomerFromUsersTable(email, password);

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
    <div className="customer-shell bg-background text-on-surface font-body selection:bg-primary/30 min-h-screen flex flex-col">
      <nav className="bg-zinc-950/90 backdrop-blur-md docked full-width top-0 z-50 shadow-2xl shadow-black/50 flex justify-between items-center px-6 md:px-12 py-5 w-full fixed">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-3">
            <button
              aria-label="Back"
              className="p-2 rounded-full hover:bg-zinc-800/40 transition-colors"
              onClick={() => onBack?.()}
              type="button"
            >
              <span className="material-symbols-outlined text-zinc-200">arrow_back</span>
            </button>
            <span className="text-2xl font-black text-red-700 dark:text-red-600 italic tracking-tighter font-['Work_Sans']">
              ANDREI EXPRESS
            </span>
          </div>
          <div className="hidden md:flex gap-6 items-center">
            <a className="text-zinc-400 font-medium font-['Work_Sans'] font-bold uppercase tracking-tighter headline-sm hover:text-red-500 hover:bg-zinc-800/30 transition-all duration-200 active:scale-95 transform transition-transform" href="#">
              Solutions
            </a>
            <a className="text-zinc-400 font-medium font-['Work_Sans'] font-bold uppercase tracking-tighter headline-sm hover:text-red-500 hover:bg-zinc-800/30 transition-all duration-200 active:scale-95 transform transition-transform" href="#">
              Fleet
            </a>
            <a className="text-zinc-400 font-medium font-['Work_Sans'] font-bold uppercase tracking-tighter headline-sm hover:text-red-500 hover:bg-zinc-800/30 transition-all duration-200 active:scale-95 transform transition-transform" href="#">
              Network
            </a>
            <a className="text-zinc-400 font-medium font-['Work_Sans'] font-bold uppercase tracking-tighter headline-sm hover:text-red-500 hover:bg-zinc-800/30 transition-all duration-200 active:scale-95 transform transition-transform" href="#">
              Support
            </a>
          </div>
        </div>
        <button className="bg-primary-container text-on-primary-container px-6 py-2 rounded-full font-headline font-bold uppercase tracking-tighter active:scale-95 transform transition-transform" type="button">
          Partner Login
        </button>
      </nav>

      <main className="min-h-screen flex items-center justify-center relative overflow-hidden pt-28 md:pt-20">
        <div className="absolute inset-0 z-0 opacity-10 pointer-events-none">
          <div className="absolute top-[-10%] left-[-5%] w-[60%] h-[60%] bg-primary-container blur-[120px] rounded-full" />
          <div className="absolute bottom-[-10%] right-[-5%] w-[40%] h-[40%] bg-secondary-container blur-[100px] rounded-full" />
        </div>

        <div className="relative z-10 max-w-6xl w-full px-6 grid md:grid-cols-12 gap-12 items-center">
          <div className="md:col-span-5 hidden md:block">
            <h2 className="font-headline font-black text-6xl lg:text-8xl text-on-surface leading-[0.85] tracking-tighter uppercase mb-6">
              Andrei <br />
              <span className="text-primary-fixed-dim italic">Bites</span> <br />
              Corner
            </h2>
            <p className="font-body text-on-surface-variant text-lg max-w-xs leading-relaxed opacity-80 border-l-2 border-primary-container pl-6">
              Enter the command center of premium culinary logistics. Speed, precision, and flavor - synced in real-time.
            </p>
          </div>

          <div className="md:col-span-7 flex justify-center lg:justify-end">
            <div className="w-full max-w-md bg-surface-container rounded-xl shadow-2xl border border-outline-variant/10 p-8 lg:p-12 relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-full h-1 bg-primary-container" />
              <div className="flex flex-col items-center mb-10">
                <div className="bg-surface-container-highest p-4 rounded-xl mb-6 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-4xl" style={{ fontVariationSettings: '"FILL" 1' }}>
                    restaurant
                  </span>
                </div>
                <h1 className="font-headline font-extrabold text-3xl tracking-tight uppercase text-on-surface text-center">Customer Access</h1>
                <p className="font-label text-on-surface-variant text-sm mt-2 opacity-60">Kinetic Noir Protocol 2.4.0</p>
              </div>

              <form className="space-y-6" onSubmit={handleSubmit}>
                <div>
                  <label className="block font-label text-xs uppercase tracking-widest text-on-surface-variant mb-2 ml-1" htmlFor="customer-email">
                    Email Address
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-xl">
                      alternate_email
                    </span>
                    <input
                      className="w-full bg-surface-container-lowest border-none rounded-xl py-4 pl-12 pr-4 text-on-surface focus:ring-1 focus:ring-primary/30 placeholder:text-zinc-700 transition-all"
                      id="customer-email"
                      onChange={(event) => {
                        setEmail(event.target.value);
                        if (formMessage.text) {
                          setFormMessage({ type: "", text: "" });
                        }
                      }}
                      placeholder="customer@gmail.com"
                      type="email"
                      value={email}
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-label text-xs uppercase tracking-widest text-on-surface-variant mb-2 ml-1" htmlFor="customer-password">
                    Secure Password
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant/40 text-xl">lock</span>
                    <input
                      className="w-full bg-surface-container-lowest border-none rounded-xl py-4 pl-12 pr-12 text-on-surface focus:ring-1 focus:ring-primary/30 placeholder:text-zinc-700 transition-all"
                      id="customer-password"
                      onChange={(event) => {
                        setPassword(event.target.value);
                        if (formMessage.text) {
                          setFormMessage({ type: "", text: "" });
                        }
                      }}
                      placeholder="********"
                      type={showPassword ? "text" : "password"}
                      value={password}
                    />
                    <button
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant/60 hover:text-primary transition-colors"
                      onClick={() => setShowPassword((previous) => !previous)}
                      type="button"
                    >
                      <span className="material-symbols-outlined">{showPassword ? "visibility_off" : "visibility"}</span>
                    </button>
                  </div>
                  <div className="flex justify-end mt-2">
                    <button
                      className="text-[10px] uppercase font-bold tracking-tighter text-on-surface-variant hover:text-primary transition-colors"
                      onClick={() => onForgotPassword?.()}
                      type="button"
                    >
                      Forgot Credentials?
                    </button>
                  </div>
                </div>

                <button
                  className="w-full kinetic-gradient py-5 rounded-xl text-on-primary font-headline font-black text-xl tracking-tighter uppercase shadow-lg shadow-primary-container/20 active:scale-[0.98] transition-all flex items-center justify-center gap-3 disabled:opacity-60"
                  disabled={isSubmitting}
                  type="submit"
                >
                  <span>{isSubmitting ? "Logging In..." : "Log In"}</span>
                  <span className="material-symbols-outlined">arrow_forward</span>
                </button>

                <p
                  aria-live="polite"
                  className={`min-h-5 text-sm ${formMessage.type === "error" ? "text-rose-400" : "text-emerald-400"}`}
                  role="status"
                >
                  {formMessage.text}
                </p>
              </form>

              <div className="relative my-10 flex items-center justify-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-outline-variant/20" />
                </div>
                <span className="relative px-4 bg-surface-container text-xs font-label uppercase tracking-widest text-on-surface-variant/50">
                  Federated Access
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button className="flex items-center justify-center gap-2 py-4 bg-surface-container-highest rounded-xl hover:bg-zinc-800 transition-colors group" type="button">
                  <GoogleIcon className="h-5 w-5 transition-transform group-hover:scale-110" />
                  <span className="font-label text-xs uppercase tracking-tighter font-bold">Google</span>
                </button>
                <button className="flex items-center justify-center gap-2 py-4 bg-surface-container-highest rounded-xl hover:bg-zinc-800 transition-colors group" type="button">
                  <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors" style={{ fontVariationSettings: '"FILL" 1' }}>
                    ios
                  </span>
                  <span className="font-label text-xs uppercase tracking-tighter font-bold">Apple ID</span>
                </button>
              </div>

              <p className="text-center mt-10 text-xs font-label text-on-surface-variant/40">
                Don&apos;t have a terminal account?{" "}
                <button className="text-primary font-bold hover:underline" onClick={() => onSignUp?.()} type="button">
                  SIGN UP
                </button>
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-zinc-950 w-full border-t border-zinc-900/50">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-16 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex flex-col items-center md:items-start">
            <span className="text-lg font-black text-zinc-100 font-headline uppercase tracking-tighter">ANDREI EXPRESS</span>
            <p className="font-['Lexend'] text-xs tracking-widest uppercase text-zinc-500 mt-2">@ 2026 ANDREI BITES CORNER. CINIFIX TEAM Editorial.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-8">
            <a className="font-['Lexend'] text-xs tracking-widest uppercase text-zinc-500 hover:text-zinc-100 transition-colors opacity-80 hover:opacity-100" href="#">
              Privacy Policy
            </a>
            <a className="font-['Lexend'] text-xs tracking-widest uppercase text-zinc-500 hover:text-zinc-100 transition-colors opacity-80 hover:opacity-100" href="#">
              Terms of Service
            </a>
            <a className="font-['Lexend'] text-xs tracking-widest uppercase text-zinc-500 hover:text-zinc-100 transition-colors opacity-80 hover:opacity-100" href="#">
              Carrier Agreement
            </a>
            <a className="font-['Lexend'] text-xs tracking-widest uppercase text-zinc-500 hover:text-zinc-100 transition-colors opacity-80 hover:opacity-100" href="#">
              Global Tracking
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default CustomerLogin;

