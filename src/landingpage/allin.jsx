import { useEffect, useState } from "react";
import {
  loginAnyRoleFromUsersTable,
  recoverUserPasswordWithMobileOtp,
  requestPasswordRecoveryOtpByMobile,
} from "../createClient.js";
import officialLogo from "../assets/OFFICAL-LOGO.png";
import image1 from "../assets/image1.jpg";
import image2 from "../assets/image2.jpg";
import image3 from "../assets/image3.jpg";

const insetFieldStyle = {
  boxShadow: "inset 0 2px 4px 0 rgba(0, 0, 0, 0.5)",
};

const shieldIconStyle = {
  fontVariationSettings: '"FILL" 1',
};

const backgroundGridStyle = {
  backgroundImage: "radial-gradient(circle at 2px 2px, #e4e2e1 1px, transparent 0)",
  backgroundSize: "40px 40px",
};

const heroSlides = [
  { src: image1, alt: "Andrei Bites Corner Storefront" },
  { src: image2, alt: "Andrei Bites Corner Menu Wall" },
  { src: image3, alt: "Andrei Bites Corner Exterior" },
];

function AllIn({ onBack, onLoginSuccess, onSignIn }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showUnderReviewModal, setShowUnderReviewModal] = useState(false);
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [showRecoverySuccessModal, setShowRecoverySuccessModal] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoveryMobileNumber, setRecoveryMobileNumber] = useState("");
  const [recoveryOtpCode, setRecoveryOtpCode] = useState("");
  const [recoveryInfoMessage, setRecoveryInfoMessage] = useState("");
  const [isSendingRecoveryOtp, setIsSendingRecoveryOtp] = useState(false);
  const [recoveryOtpSent, setRecoveryOtpSent] = useState(false);
  const [recoveryNewPassword, setRecoveryNewPassword] = useState("");
  const [recoveryConfirmPassword, setRecoveryConfirmPassword] = useState("");
  const [recoveryErrorMessage, setRecoveryErrorMessage] = useState("");
  const [isRecoveringPassword, setIsRecoveringPassword] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const slideTimer = setInterval(() => {
      setActiveSlide((previousSlide) => (previousSlide + 1) % heroSlides.length);
    }, 2800);

    return () => clearInterval(slideTimer);
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const normalizedEmail = email.trim();
    const normalizedPassword = password.trim();

    if (!normalizedEmail || !normalizedPassword) {
      setErrorMessage("Email and password are required.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const { user, error } = await loginAnyRoleFromUsersTable(normalizedEmail, normalizedPassword);

      if (error) {
        const normalizedErrorMessage = String(error.message ?? "").trim();

        if (normalizedErrorMessage.toLowerCase().includes("under review")) {
          setShowUnderReviewModal(true);
          return;
        }

        setErrorMessage(error.message ?? "Unable to log in right now.");
        return;
      }

      if (!user) {
        setErrorMessage("Invalid email or password.");
        return;
      }

      const handled = onLoginSuccess?.(user);
      if (handled === false) {
        setErrorMessage("Your account role is not allowed to log in here.");
      }
    } catch (error) {
      setErrorMessage(error?.message ?? "Unable to log in right now.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openRecoveryModal = () => {
    setRecoveryEmail(String(email ?? "").trim());
    setRecoveryMobileNumber("");
    setRecoveryOtpCode("");
    setRecoveryInfoMessage("");
    setRecoveryOtpSent(false);
    setRecoveryNewPassword("");
    setRecoveryConfirmPassword("");
    setRecoveryErrorMessage("");
    setShowRecoverySuccessModal(false);
    setShowRecoveryModal(true);
  };

  const closeRecoveryModal = () => {
    if (isRecoveringPassword || isSendingRecoveryOtp) {
      return;
    }
    setShowRecoveryModal(false);
  };

  const handleSendRecoveryOtp = async () => {
    if (isSendingRecoveryOtp || isRecoveringPassword) {
      return;
    }

    const normalizedRecoveryEmail = String(recoveryEmail ?? "").trim();
    const normalizedRecoveryMobile = String(recoveryMobileNumber ?? "").trim();

    if (!normalizedRecoveryEmail || !normalizedRecoveryMobile) {
      setRecoveryErrorMessage("Registered email and mobile number are required to send OTP.");
      setRecoveryInfoMessage("");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedRecoveryEmail)) {
      setRecoveryErrorMessage("Please provide a valid email address.");
      setRecoveryInfoMessage("");
      return;
    }

    setIsSendingRecoveryOtp(true);
    setRecoveryErrorMessage("");
    setRecoveryInfoMessage("");

    try {
      const { success, error, maskedMobile, otpCode, deliveryMode, deliveryWarning } = await requestPasswordRecoveryOtpByMobile(
        normalizedRecoveryEmail,
        normalizedRecoveryMobile,
      );

      if (!success) {
        setRecoveryErrorMessage(error?.message ?? "Unable to send OTP right now.");
        setRecoveryOtpSent(false);
        return;
      }

      setRecoveryOtpSent(true);
      setRecoveryOtpCode(String(otpCode ?? "").trim());
      if (deliveryMode === "sms") {
        setRecoveryInfoMessage(`OTP sent to ${maskedMobile || "your mobile number"} and auto-filled.`);
      } else {
        setRecoveryInfoMessage(
          `${deliveryWarning ? `${deliveryWarning} ` : ""}OTP generated and auto-filled for ${maskedMobile || "your mobile number"}.`,
        );
      }
    } catch (error) {
      setRecoveryErrorMessage(error?.message ?? "Unable to send OTP right now.");
      setRecoveryOtpSent(false);
    } finally {
      setIsSendingRecoveryOtp(false);
    }
  };

  const handleRecoverPasswordSubmit = async (event) => {
    event.preventDefault();

    if (isRecoveringPassword) {
      return;
    }

    const normalizedRecoveryEmail = String(recoveryEmail ?? "").trim();
    const normalizedRecoveryMobile = String(recoveryMobileNumber ?? "").trim();
    const normalizedOtpCode = String(recoveryOtpCode ?? "").trim();
    const normalizedNewPassword = String(recoveryNewPassword ?? "").trim();
    const normalizedConfirmPassword = String(recoveryConfirmPassword ?? "").trim();

    if (!normalizedRecoveryEmail || !normalizedRecoveryMobile || !normalizedOtpCode || !normalizedNewPassword || !normalizedConfirmPassword) {
      setRecoveryErrorMessage("Email, mobile number, OTP, new password, and confirm password are required.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedRecoveryEmail)) {
      setRecoveryErrorMessage("Please provide a valid email address.");
      return;
    }

    if (normalizedNewPassword.length < 6) {
      setRecoveryErrorMessage("New password must be at least 6 characters.");
      return;
    }

    if (normalizedNewPassword !== normalizedConfirmPassword) {
      setRecoveryErrorMessage("New password and confirm password do not match.");
      return;
    }

    if (!recoveryOtpSent) {
      setRecoveryErrorMessage("Please send OTP to your mobile number first.");
      return;
    }

    setIsRecoveringPassword(true);
    setRecoveryErrorMessage("");
    setRecoveryInfoMessage("");

    try {
      const { success, error } = await recoverUserPasswordWithMobileOtp({
        email: normalizedRecoveryEmail,
        mobileNumber: normalizedRecoveryMobile,
        otpCode: normalizedOtpCode,
        newPassword: normalizedNewPassword,
      });

      if (!success) {
        setRecoveryErrorMessage(error?.message ?? "Unable to recover password right now.");
        return;
      }

      setEmail(normalizedRecoveryEmail);
      setPassword("");
      setShowRecoveryModal(false);
      setShowRecoverySuccessModal(true);
    } catch (error) {
      setRecoveryErrorMessage(error?.message ?? "Unable to recover password right now.");
    } finally {
      setIsRecoveringPassword(false);
    }
  };

  return (
    <div className="bg-background text-on-surface font-body min-h-screen flex flex-col selection:bg-error-container selection:text-on-error-container overflow-hidden">
      {/* Background elements */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.03] z-0" style={backgroundGridStyle} />
      <div className="fixed top-[-10%] left-[-5%] w-[40vw] h-[40vw] rounded-full bg-error-container/5 blur-[120px] pointer-events-none" />
      <div className="fixed bottom-[-10%] right-[-5%] w-[30vw] h-[30vw] rounded-full bg-tertiary-container/5 blur-[100px] pointer-events-none" />

      <nav className="w-full flex items-center justify-between px-4 py-4 sm:px-6 sm:py-5 lg:px-10 lg:py-6 bg-surface-container border-b border-outline-variant/15 z-50">
        <div className="flex items-center gap-4">
          <button
            className="inline-flex items-center gap-2 rounded-full border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-[10px] font-headline font-bold uppercase tracking-wide text-on-surface-variant transition-colors hover:bg-surface-container-highest hover:text-on-surface sm:px-4 sm:text-xs sm:tracking-widest"
            onClick={() => onBack?.()}
            type="button"
          >
            <span className="material-symbols-outlined text-base">arrow_back</span>
            Back
          </button>
        </div>
        <div className="hidden lg:flex items-center gap-3">
          <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant/60">System Operational</span>
        </div>
      </nav>

      <main className="flex-grow flex flex-col lg:flex-row relative z-10 overflow-hidden">
        {/* Left Side: Branding/Visual (Desktop only) */}
        <section className="hidden lg:flex relative w-1/2 flex-col justify-center p-16 xl:p-24 border-r border-outline-variant/10 overflow-hidden">
          <div className="absolute inset-0 z-0">
            <div
              className="flex h-full transition-transform duration-700 ease-in-out"
              style={{ transform: `translateX(-${activeSlide * 100}%)` }}
            >
              {heroSlides.map((slide, index) => (
                <div className="min-w-full h-full" key={`${slide.alt}-${index}`}>
                  <img alt={slide.alt} className="h-full w-full object-cover" src={slide.src} />
                </div>
              ))}
            </div>
          </div>

          <div className="absolute inset-0 z-10 bg-black/55" />
          <div className="absolute inset-0 z-10 bg-gradient-to-b from-black/35 via-black/45 to-black/70" />

          <div className="relative z-20 space-y-10 max-w-xl">
            <div className="space-y-4">
              <h1 className="font-headline text-5xl xl:text-6xl font-black uppercase leading-tight tracking-tighter text-white">
                Andrei Bites <br />
                <span className="text-error">Corner</span>
              </h1>
              <div className="h-1.5 w-24 kinetic-gradient rounded-full" />
            </div>

            <p className="text-white/80 text-xl font-light leading-relaxed max-w-md">
              The unified management gateway for Andrei Bites Corner. Secure, efficient, and built for performance.
            </p>

            <div className="flex items-center gap-2">
              {heroSlides.map((_, index) => (
                <span
                  className={`h-1.5 rounded-full transition-all duration-500 ${activeSlide === index ? "w-8 bg-error" : "w-2.5 bg-white/40"}`}
                  key={`slide-indicator-${index}`}
                />
              ))}
            </div>

          </div>
        </section>

        {/* Right Side: Login Form */}
        <section className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 xl:p-20 overflow-y-auto">
          <div className="w-full max-w-[440px]">
            <div className="lg:hidden flex flex-col items-center mb-10">
              <img alt="Official Logo" className="w-20 h-20 mb-6 object-contain" src={officialLogo} />
              <h2 className="font-headline text-2xl font-black uppercase tracking-tight text-on-surface">Andrei Bites Corner</h2>
            </div>

            <div className="glass-panel border border-outline-variant/20 rounded-[2rem] p-8 sm:p-10 shadow-2xl bg-surface-container/40">
              <header className="mb-10">
                <div className="flex items-center gap-4 justify-center lg:justify-start">
                  <img alt="Official Logo" className="hidden w-20 h-20 object-contain sm:block" src={officialLogo} />
                  <div className="text-center lg:text-left">
                    <h3 className="text-xs font-bold uppercase tracking-[0.3em] text-error mb-2">Authentication</h3>
                    <p className="text-on-surface-variant text-sm font-medium">Please sign in to access your portal</p>
                  </div>
                </div>
              </header>

              <form className="space-y-6" onSubmit={handleSubmit}>
                <div className="space-y-2.5">
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/70 ml-1" htmlFor="admin-id">
                    Credentials Email
                  </label>
                  <div className="relative group">
                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant/40 group-focus-within:text-error transition-colors text-xl">
                      alternate_email
                    </span>
                    <input
                      className="w-full bg-surface-container-lowest border border-outline-variant/10 rounded-2xl py-4 pl-12 pr-4 text-on-surface font-body placeholder:text-on-surface-variant/20 focus:ring-2 focus:ring-error/40 focus:border-error/40 transition-all outline-none"
                      id="admin-id"
                      placeholder="admin@andreibites.com"
                      type="text"
                      autoComplete="email"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        if (errorMessage) setErrorMessage("");
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex justify-between items-center px-1">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/70" htmlFor="password">
                      Security Key
                    </label>
                    <button
                      className="text-[10px] font-bold text-error hover:text-error/80 transition-colors uppercase tracking-widest"
                      onClick={openRecoveryModal}
                      type="button"
                    >
                      Recovery
                    </button>
                  </div>
                  <div className="relative group">
                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant/40 group-focus-within:text-error transition-colors text-xl">
                      lock_open
                    </span>
                    <input
                      className="w-full bg-surface-container-lowest border border-outline-variant/10 rounded-2xl py-4 pl-12 pr-4 text-on-surface font-body placeholder:text-on-surface-variant/20 focus:ring-2 focus:ring-error/40 focus:border-error/40 transition-all outline-none"
                      id="password"
                      placeholder="************"
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        if (errorMessage) setErrorMessage("");
                      }}
                    />
                  </div>
                </div>

                <div className="bg-surface-container-highest/30 rounded-2xl p-4 flex gap-4 items-center border border-outline-variant/10">
                  <div className="bg-tertiary/10 p-2 rounded-lg">
                    <span className="material-symbols-outlined text-tertiary text-xl" style={shieldIconStyle}>
                      verified_user
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-[10px] font-bold text-on-surface tracking-widest uppercase">Encrypted Session</p>
                    <p className="text-[10px] text-on-surface-variant leading-relaxed">Protected by 256-bit AES encryption</p>
                  </div>
                </div>

                {errorMessage ? (
                  <div className="bg-error/10 border border-error/20 rounded-xl py-3 px-4 text-xs text-error text-center font-bold tracking-wide">
                    {errorMessage}
                  </div>
                ) : null}

                <button
                  className="group relative w-full overflow-hidden rounded-2xl bg-[#231917] py-4.5 shadow-xl shadow-error/20 transition-all duration-300 hover:scale-[1.01] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70 sm:py-5"
                  type="submit"
                  disabled={isSubmitting}
                >
                  {/* Back: red fills from bottom on hover */}
                  <div className="absolute inset-x-0 bottom-0 h-0 bg-error transition-all duration-500 ease-out group-hover:h-full" />
                  {/* Front: text + icon stays on top */}
                  <span className="relative z-10 flex items-center justify-center gap-3 font-headline text-base font-black uppercase tracking-[0.2em] text-white">
                    {isSubmitting ? "Processing..." : "Authorize Access"}
                    <span className="material-symbols-outlined transition-transform group-hover:translate-x-1 group-hover:rotate-12">
                      {isSubmitting ? "sync" : "security"}
                    </span>
                  </span>
                </button>
              </form>

              <div className="mt-10 pt-8 border-t border-outline-variant/10 flex flex-col sm:flex-row items-center justify-center gap-4">
                <span className="text-[11px] font-bold text-on-surface-variant/60 uppercase tracking-widest">
                  Not registered?
                </span>
                <button
                  className="text-error font-black uppercase tracking-widest text-xs hover:text-error/80 transition-colors border-b-2 border-error/20 pb-0.5"
                  onClick={() => onSignIn?.()}
                  type="button"
                >
                  Create Account
                </button>
              </div>
            </div>
            
            <p className="mt-10 text-[10px] text-on-surface-variant/40 font-bold text-center uppercase tracking-[0.3em] leading-loose">
              Security Protocol v4.2 &bull; Authorized Access Only <br />
              &copy; 2024 Andrei Bites Corner
            </p>
          </div>
        </section>
      </main>

      {showUnderReviewModal ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 px-4">
          <div className="w-full max-w-md rounded-2xl border border-outline-variant/20 bg-surface-container p-6 sm:p-8 shadow-2xl">
            <div className="flex flex-col items-center text-center">
              <span className="material-symbols-outlined text-5xl sm:text-6xl text-error">hourglass_top</span>
              <h2 className="mt-4 font-headline text-xl sm:text-2xl font-extrabold uppercase tracking-wide text-on-surface">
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

      {showRecoveryModal ? (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 px-4" onClick={closeRecoveryModal}>
          <div
            className="w-full max-w-md rounded-2xl border border-outline-variant/20 bg-surface-container p-6 sm:p-8 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-headline text-xl sm:text-2xl font-extrabold uppercase tracking-wide text-on-surface">
                  Recovery Password
                </h2>
                <p className="mt-2 text-xs text-on-surface-variant">
                  Enter registered email and mobile number, receive OTP, then reset password.
                </p>
              </div>
              <button
                aria-label="Close recovery modal"
                className="rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container-high"
                onClick={closeRecoveryModal}
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <form className="mt-5 space-y-4" onSubmit={handleRecoverPasswordSubmit}>
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/70" htmlFor="recovery-email">
                  Registered Gmail
                </label>
                <input
                  autoComplete="email"
                  className="w-full rounded-xl border border-outline-variant/20 bg-surface-container-lowest px-4 py-3 text-sm text-on-surface outline-none transition-all focus:border-error/40 focus:ring-2 focus:ring-error/30"
                  id="recovery-email"
                  placeholder="name@gmail.com"
                  type="email"
                  value={recoveryEmail}
                  onChange={(event) => {
                    setRecoveryEmail(event.target.value);
                    if (recoveryErrorMessage) setRecoveryErrorMessage("");
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/70" htmlFor="recovery-mobile">
                  Registered Mobile Number
                </label>
                <input
                  autoComplete="tel"
                  className="w-full rounded-xl border border-outline-variant/20 bg-surface-container-lowest px-4 py-3 text-sm text-on-surface outline-none transition-all focus:border-error/40 focus:ring-2 focus:ring-error/30"
                  id="recovery-mobile"
                  placeholder="+63 9XX XXX XXXX"
                  type="tel"
                  value={recoveryMobileNumber}
                  onChange={(event) => {
                    setRecoveryMobileNumber(event.target.value);
                    if (recoveryErrorMessage) setRecoveryErrorMessage("");
                  }}
                />
              </div>

              <div className="rounded-xl border border-outline-variant/15 bg-surface-container-low px-3 py-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant">
                    OTP Verification Required
                  </p>
                  <button
                    className="rounded-lg border border-error/40 px-3 py-2 text-[10px] font-black uppercase tracking-wider text-error transition-colors hover:bg-error/15 disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={isSendingRecoveryOtp || isRecoveringPassword}
                    onClick={handleSendRecoveryOtp}
                    type="button"
                  >
                    {isSendingRecoveryOtp ? "Generating..." : recoveryOtpSent ? "Regenerate OTP" : "Generate OTP"}
                  </button>
                </div>
                <p className="mt-1 text-[10px] text-on-surface-variant/80">
                  OTP is generated only when Gmail + mobile number match your registered Supabase account.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/70" htmlFor="recovery-otp">
                  OTP Code
                </label>
                <input
                  autoComplete="one-time-code"
                  className="w-full rounded-xl border border-outline-variant/20 bg-surface-container-lowest px-4 py-3 text-sm tracking-[0.25em] text-on-surface outline-none transition-all focus:border-error/40 focus:ring-2 focus:ring-error/30"
                  id="recovery-otp"
                  placeholder="6-digit OTP"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={recoveryOtpCode}
                  onChange={(event) => {
                    const digitsOnly = event.target.value.replace(/\D/g, "").slice(0, 6);
                    setRecoveryOtpCode(digitsOnly);
                    if (recoveryErrorMessage) setRecoveryErrorMessage("");
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/70" htmlFor="recovery-new-password">
                  New Password
                </label>
                <input
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-outline-variant/20 bg-surface-container-lowest px-4 py-3 text-sm text-on-surface outline-none transition-all focus:border-error/40 focus:ring-2 focus:ring-error/30"
                  id="recovery-new-password"
                  placeholder="At least 6 characters"
                  type="password"
                  value={recoveryNewPassword}
                  onChange={(event) => {
                    setRecoveryNewPassword(event.target.value);
                    if (recoveryErrorMessage) setRecoveryErrorMessage("");
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/70" htmlFor="recovery-confirm-password">
                  Confirm Password
                </label>
                <input
                  autoComplete="new-password"
                  className="w-full rounded-xl border border-outline-variant/20 bg-surface-container-lowest px-4 py-3 text-sm text-on-surface outline-none transition-all focus:border-error/40 focus:ring-2 focus:ring-error/30"
                  id="recovery-confirm-password"
                  placeholder="Re-enter new password"
                  type="password"
                  value={recoveryConfirmPassword}
                  onChange={(event) => {
                    setRecoveryConfirmPassword(event.target.value);
                    if (recoveryErrorMessage) setRecoveryErrorMessage("");
                  }}
                />
              </div>

              {recoveryErrorMessage ? (
                <div className="rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-xs font-semibold text-error">
                  {recoveryErrorMessage}
                </div>
              ) : null}

              {recoveryInfoMessage ? (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-300">
                  {recoveryInfoMessage}
                </div>
              ) : null}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  className="rounded-xl border border-outline-variant/30 px-4 py-2 text-xs font-bold uppercase tracking-wider text-on-surface-variant transition-colors hover:bg-surface-container-high"
                  onClick={closeRecoveryModal}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="kinetic-gradient rounded-xl px-5 py-2 text-xs font-black uppercase tracking-wider text-white disabled:cursor-not-allowed disabled:opacity-70"
                  disabled={isRecoveringPassword || isSendingRecoveryOtp}
                  type="submit"
                >
                  {isRecoveringPassword ? "Updating..." : "Set New Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {showRecoverySuccessModal ? (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 px-4">
          <div className="w-full max-w-md rounded-2xl border border-outline-variant/20 bg-surface-container p-6 sm:p-8 shadow-2xl">
            <div className="flex flex-col items-center text-center">
              <span className="material-symbols-outlined text-5xl sm:text-6xl text-emerald-400">task_alt</span>
              <h2 className="mt-4 font-headline text-xl sm:text-2xl font-extrabold uppercase tracking-wide text-on-surface">
                Password Updated
              </h2>
              <p className="mt-3 text-sm text-on-surface-variant leading-relaxed">
                Your new password was saved successfully. You can now sign in with your updated password.
              </p>
              <button
                className="mt-6 kinetic-gradient rounded-xl px-6 py-3 text-sm font-bold uppercase tracking-widest text-white"
                onClick={() => setShowRecoverySuccessModal(false)}
                type="button"
              >
                Okay
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default AllIn;
