import { useEffect, useRef, useState } from "react";
import officialLogo from "../assets/OFFICAL-LOGO.png";
import image1 from "../assets/image1.jpg";
import image2 from "../assets/image2.jpg";
import image3 from "../assets/image3.jpg";
import { insertAdminUser } from "../createClient.js";

const filledIconStyle = {
  fontVariationSettings: '"FILL" 1',
};

const backgroundGridStyle = {
  backgroundImage: "radial-gradient(circle at 2px 2px, #e4e2e1 1px, transparent 0)",
  backgroundSize: "40px 40px",
};

const INITIAL_FORM_VALUES = {
  firstName: "",
  lastName: "",
  emailAddress: "",
  phoneNumber: "",
  password: "",
  role: "customer",
  birthDate: "",
  gender: "",
  address: "",
};

const STRONG_PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

const heroSlides = [
  { src: image1, alt: "Andrei Bites Corner Storefront" },
  { src: image2, alt: "Andrei Bites Corner Menu Wall" },
  { src: image3, alt: "Andrei Bites Corner Exterior" },
];

function Registration({ onSignIn }) {
  const [formValues, setFormValues] = useState(INITIAL_FORM_VALUES);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const redirectTimeoutRef = useRef(null);

  useEffect(
    () => () => {
      if (redirectTimeoutRef.current !== null) {
        window.clearTimeout(redirectTimeoutRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    const slideTimer = window.setInterval(() => {
      setActiveSlide((previousSlide) => (previousSlide + 1) % heroSlides.length);
    }, 2800);

    return () => {
      window.clearInterval(slideTimer);
    };
  }, []);

  const handleFormValueChange = (event) => {
    const { name, value } = event.target;

    setFormValues((current) => ({
      ...current,
      [name]: value,
    }));

    if (errorMessage) {
      setErrorMessage("");
    }
  };

  const handleRoleSelect = (selectedRole) => {
    setFormValues((current) => ({
      ...current,
      role: selectedRole,
    }));

    if (errorMessage) {
      setErrorMessage("");
    }
  };

  const handleReturnToSignIn = () => {
    if (redirectTimeoutRef.current !== null) {
      window.clearTimeout(redirectTimeoutRef.current);
      redirectTimeoutRef.current = null;
    }

    setShowSuccessModal(false);
    onSignIn?.();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const normalizedFirstName = String(formValues.firstName ?? "").trim();
    const normalizedLastName = String(formValues.lastName ?? "").trim();
    const normalizedEmailAddress = String(formValues.emailAddress ?? "").trim();
    const normalizedPhoneNumber = String(formValues.phoneNumber ?? "").trim();
    const normalizedPassword = String(formValues.password ?? "").trim();
    const normalizedRole = String(formValues.role ?? "").trim();
    const normalizedBirthDate = String(formValues.birthDate ?? "").trim();
    const normalizedGender = String(formValues.gender ?? "").trim();
    const normalizedAddress = String(formValues.address ?? "").trim();

    if (
      !normalizedFirstName ||
      !normalizedLastName ||
      !normalizedEmailAddress ||
      !normalizedPhoneNumber ||
      !normalizedPassword ||
      !normalizedRole ||
      !normalizedBirthDate ||
      !normalizedGender ||
      !normalizedAddress
    ) {
      setErrorMessage("Please complete all registration fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmailAddress)) {
      setErrorMessage("Please provide a valid email address.");
      return;
    }

    if (!STRONG_PASSWORD_PATTERN.test(normalizedPassword)) {
      setErrorMessage(
        "Password must be at least 8 characters and include uppercase, lowercase, number, and special character.",
      );
      return;
    }

    if (normalizedPhoneNumber.replace(/[^\d]/g, "").length < 7) {
      setErrorMessage("Please provide a valid phone number.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const { error } = await insertAdminUser({
        firstName: normalizedFirstName,
        lastName: normalizedLastName,
        email: normalizedEmailAddress,
        password: normalizedPassword,
        phoneNumber: normalizedPhoneNumber,
        role: normalizedRole,
        birthDate: normalizedBirthDate,
        gender: normalizedGender,
        address: normalizedAddress,
        status: normalizedRole.toLowerCase() === "rider" ? "pending" : "active",
        isActive: normalizedRole.toLowerCase() === "rider" ? false : true,
      });

      if (error) {
        setErrorMessage(error.message ?? "Unable to complete registration right now.");
        return;
      }

      setFormValues(INITIAL_FORM_VALUES);
      setShowSuccessModal(true);

      if (redirectTimeoutRef.current !== null) {
        window.clearTimeout(redirectTimeoutRef.current);
      }

      redirectTimeoutRef.current = window.setTimeout(() => {
        redirectTimeoutRef.current = null;
        onSignIn?.();
      }, 1600);
    } catch (error) {
      setErrorMessage(error?.message ?? "Unable to complete registration right now.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-background text-on-surface font-body min-h-screen flex flex-col selection:bg-error-container selection:text-on-error-container overflow-hidden">
      <style>
        {"input[type='date']::-webkit-calendar-picker-indicator { filter: invert(1); opacity: 0.5; }"}
      </style>

      {/* Background Grid */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.03] z-0" style={backgroundGridStyle} />
      <div className="fixed top-[-10%] left-[-5%] w-[40vw] h-[40vw] rounded-full bg-error-container/5 blur-[120px] pointer-events-none" />
      <div className="fixed bottom-[-10%] right-[-5%] w-[30vw] h-[30vw] rounded-full bg-tertiary-container/5 blur-[100px] pointer-events-none" />


      <main className="flex-grow flex flex-col lg:flex-row relative z-10 overflow-hidden">
        {/* Left Side: Hero Slides */}
        <section className="hidden lg:flex relative w-1/2 flex-col justify-start p-16 xl:p-20 border-r border-outline-variant/10 overflow-hidden">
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

          <div className="relative z-20 max-w-lg space-y-8 pt-4 xl:pt-6">
            <div className="space-y-4">
              <h1 className="font-headline text-5xl xl:text-6xl font-black uppercase leading-tight tracking-tighter text-white">
                Create Your <br />
                <span className="text-error">Andrei Profile</span>
              </h1>
              <div className="h-1.5 w-24 kinetic-gradient rounded-full" />
            </div>

            <p className="text-white/80 text-lg font-light leading-relaxed">
              Register once and unlock real-time ordering, delivery tracking, and exclusive member access across the full Andrei Bites ecosystem.
            </p>

            <div className="rounded-2xl border border-white/15 bg-black/25 p-5 backdrop-blur-sm">
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-error text-2xl" style={filledIconStyle}>
                  verified_user
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-on-surface">Secure Registration</p>
                  <p className="mt-1 text-xs text-on-surface-variant leading-relaxed">
                    Identity checks and encrypted credentials protect your account from first sign-up to daily use.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {heroSlides.map((_, index) => (
                <span
                  className={`h-1.5 rounded-full transition-all duration-500 ${activeSlide === index ? "w-8 bg-error" : "w-2.5 bg-white/40"}`}
                  key={`registration-slide-indicator-${index}`}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Right Side: Registration Form */}
        <section className="w-full lg:w-1/2 flex flex-col items-center p-6 sm:p-12 xl:p-16 overflow-y-auto">
          <div className="w-full max-w-2xl">
            <div className="lg:hidden flex flex-col items-center mb-10 text-center">
              <h2 className="font-headline text-3xl font-black uppercase tracking-tight text-on-surface">Create Account</h2>
              <p className="text-on-surface-variant text-sm mt-2">Initialize your profile to begin.</p>
            </div>

            <div className="glass-panel border border-outline-variant/20 rounded-[2.5rem] p-8 sm:p-12 shadow-2xl bg-surface-container/30 relative">
              <header className="hidden lg:block mb-12">
                <h3 className="text-xs font-bold uppercase tracking-[0.3em] text-error mb-3">Registry Initialization</h3>
                <h2 className="font-headline text-4xl font-black uppercase tracking-tighter text-on-surface">Registration</h2>
              </header>

              <form className="space-y-10" onSubmit={handleSubmit}>
                {/* Name Group */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                  <div className="space-y-2.5">
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/70 ml-1" htmlFor="firstName">First Name</label>
                    <input
                      className="w-full bg-surface-container-lowest border border-outline-variant/10 rounded-2xl py-4 px-6 text-on-surface font-body placeholder:text-on-surface-variant/20 focus:ring-2 focus:ring-error/40 focus:border-error/40 transition-all outline-none"
                      id="firstName" name="firstName" placeholder="ANDREI" type="text" value={formValues.firstName} onChange={handleFormValueChange}
                    />
                  </div>
                  <div className="space-y-2.5">
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/70 ml-1" htmlFor="lastName">Last Name</label>
                    <input
                      className="w-full bg-surface-container-lowest border border-outline-variant/10 rounded-2xl py-4 px-6 text-on-surface font-body placeholder:text-on-surface-variant/20 focus:ring-2 focus:ring-error/40 focus:border-error/40 transition-all outline-none"
                      id="lastName" name="lastName" placeholder="BITES" type="text" value={formValues.lastName} onChange={handleFormValueChange}
                    />
                  </div>
                </div>

                {/* Contact Group */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                  <div className="space-y-2.5">
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/70 ml-1" htmlFor="emailAddress">Email Address</label>
                    <input
                      className="w-full bg-surface-container-lowest border border-outline-variant/10 rounded-2xl py-4 px-6 text-on-surface font-body placeholder:text-on-surface-variant/20 focus:ring-2 focus:ring-error/40 focus:border-error/40 transition-all outline-none"
                      id="emailAddress" name="emailAddress" placeholder="HQ@ANDREIBITES.COM" type="email" value={formValues.emailAddress} onChange={handleFormValueChange}
                    />
                  </div>
                  <div className="space-y-2.5">
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/70 ml-1" htmlFor="phoneNumber">Phone Number</label>
                    <input
                      className="w-full bg-surface-container-lowest border border-outline-variant/10 rounded-2xl py-4 px-6 text-on-surface font-body placeholder:text-on-surface-variant/20 focus:ring-2 focus:ring-error/40 focus:border-error/40 transition-all outline-none"
                      id="phoneNumber" name="phoneNumber" placeholder="+63 9XX XXX XXXX" type="tel" value={formValues.phoneNumber} onChange={handleFormValueChange}
                    />
                  </div>
                </div>

                {/* Password Section */}
                <div className="space-y-3">
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/70 ml-1" htmlFor="password">Security Password</label>
                  <div className="relative group">
                    <input
                      className="w-full bg-surface-container-lowest border border-outline-variant/10 rounded-2xl py-4 px-6 text-on-surface font-body placeholder:text-on-surface-variant/20 focus:ring-2 focus:ring-error/40 focus:border-error/40 transition-all outline-none"
                      id="password" name="password" placeholder="************" type="password" value={formValues.password} onChange={handleFormValueChange}
                    />
                    <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant/30">lock</span>
                  </div>
                  <p className="text-[10px] font-medium text-on-surface-variant/50 flex items-center gap-2">
                    <span className="material-symbols-outlined text-xs">info</span>
                    Requires uppercase, lowercase, number, and special character.
                  </p>
                </div>

                {/* Role Selection */}
                <div className="space-y-4">
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/70 ml-1">Identity Assignment</label>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { id: "customer", label: "Customer", icon: "person", color: "error" },
                      { id: "rider", label: "Rider", icon: "motorcycle", color: "tertiary" }
                    ].map((role) => (
                      <button
                        key={role.id}
                        type="button"
                        onClick={() => handleRoleSelect(role.id)}
                        className={`flex flex-col items-center gap-3 p-6 rounded-3xl border-2 transition-all duration-300 ${
                          formValues.role === role.id 
                            ? `border-${role.color} bg-${role.color}/5 ring-4 ring-${role.color}/10` 
                            : 'border-outline-variant/10 bg-surface-container-lowest hover:border-outline-variant/30'
                        }`}
                      >
                        <span className={`material-symbols-outlined text-2xl ${formValues.role === role.id ? `text-${role.color}` : 'text-on-surface-variant/40'}`}>
                          {role.icon}
                        </span>
                        <span className={`text-[11px] font-black uppercase tracking-[0.2em] ${formValues.role === role.id ? `text-${role.color}` : 'text-on-surface-variant/60'}`}>
                          {role.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Info Group */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                  <div className="space-y-2.5">
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/70 ml-1" htmlFor="birthDate">Birth Date</label>
                    <input
                      className="w-full bg-surface-container-lowest border border-outline-variant/10 rounded-2xl py-4 px-6 text-on-surface font-body focus:ring-2 focus:ring-error/40 focus:border-error/40 transition-all outline-none"
                      id="birthDate" name="birthDate" type="date" value={formValues.birthDate} onChange={handleFormValueChange}
                    />
                  </div>
                  <div className="space-y-2.5">
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/70 ml-1" htmlFor="gender">Gender Identity</label>
                    <div className="relative">
                      <select
                        className="w-full bg-surface-container-lowest border border-outline-variant/10 rounded-2xl py-4 pl-6 pr-12 text-on-surface font-body focus:ring-2 focus:ring-error/40 focus:border-error/40 transition-all outline-none appearance-none"
                        id="gender" name="gender" value={formValues.gender} onChange={handleFormValueChange}
                      >
                        <option disabled value="">SELECT</option>
                        <option value="Male">MALE</option>
                        <option value="Female">FEMALE</option>
                        <option value="Non Binary">NON-BINARY</option>
                        <option value="Prefer Not To Say">OTHER</option>
                      </select>
                      <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant/30 pointer-events-none">expand_more</span>
                    </div>
                  </div>
                </div>

                {/* Address */}
                <div className="space-y-2.5">
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/70 ml-1" htmlFor="address">Operating Address</label>
                  <textarea
                    className="w-full bg-surface-container-lowest border border-outline-variant/10 rounded-2xl py-4 px-6 text-on-surface font-body placeholder:text-on-surface-variant/20 focus:ring-2 focus:ring-error/40 focus:border-error/40 transition-all outline-none resize-none"
                    id="address" name="address" placeholder="Unit, Street, Barangay, City, Province" rows={3} value={formValues.address} onChange={handleFormValueChange}
                  />
                </div>

                {/* Action Section */}
                <div className="pt-6 space-y-6">
                  {errorMessage ? (
                    <div className="bg-error/10 border border-error/20 rounded-2xl py-4 px-6 text-xs text-error font-bold tracking-wide flex items-center gap-3 animate-head-shake">
                      <span className="material-symbols-outlined text-sm">warning</span>
                      {errorMessage}
                    </div>
                  ) : null}

                  <button
                    className="group relative w-full overflow-hidden rounded-2xl bg-[#231917] py-5 shadow-2xl shadow-error/30 transition-all duration-300 hover:scale-[1.01] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
                    type="submit"
                    disabled={isSubmitting}
                  >
                    {/* Back: red fills from bottom on hover */}
                    <div className="absolute inset-x-0 bottom-0 h-0 bg-error transition-all duration-500 ease-out group-hover:h-full" />
                    {/* Front: text + icon stays on top */}
                    <span className="relative z-10 flex items-center justify-center gap-4 font-headline text-base font-black uppercase tracking-[0.2em] text-white">
                      {isSubmitting ? "Processing Profile..." : "Initialize Profile"}
                      <span className="material-symbols-outlined transition-transform group-hover:translate-x-1">
                        {isSubmitting ? "sync" : "assignment_ind"}
                      </span>
                    </span>
                  </button>

                  <div className="flex flex-col items-center gap-3 pt-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#1d1b20]">Already Have an Account?</span>
                    <button
                      className="group relative w-full overflow-hidden rounded-2xl bg-[#231917] py-5 text-base font-headline font-black uppercase tracking-[0.2em] text-white transition-all duration-300 hover:scale-[1.01] active:scale-[0.98]"
                      onClick={() => onSignIn?.()}
                      type="button"
                    >
                      <div className="absolute inset-x-0 bottom-0 h-0 bg-[#10b981] transition-all duration-500 ease-out group-hover:h-full" />
                      <span className="relative z-10">Login</span>
                    </button>
                  </div>

                  <p className="text-center text-[10px] text-on-surface-variant/40 font-bold uppercase tracking-widest leading-relaxed px-6">
                    By initializing your profile, you acknowledge and accept our <br className="hidden sm:block" />
                    <a href="#" className="text-error/60 hover:text-error underline">Terms of Engagement</a> and <a href="#" className="text-error/60 hover:text-error underline">Data Privacy Protocol</a>.
                  </p>
                </div>
              </form>
            </div>
          </div>
        </section>
      </main>

      {showSuccessModal ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm px-4">
          <div className="w-full max-w-md rounded-[2.5rem] border border-outline-variant/20 bg-surface-container p-10 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] text-center animate-scale-in">
            <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center text-emerald-500 mx-auto mb-6">
              <span className="material-symbols-outlined text-4xl">verified</span>
            </div>
            <h2 className="font-headline text-2xl font-black uppercase tracking-tight text-on-surface">Registry Complete</h2>
            <p className="mt-4 text-sm text-on-surface-variant font-medium leading-relaxed">
              Your profile has been successfully initialized in the central registry. Preparing your session...
            </p>
            <div className="mt-8 h-1 w-full bg-surface-container-highest rounded-full overflow-hidden">
              <div className="h-full kinetic-gradient animate-shimmer" style={{ width: '100%' }} />
            </div>
            <button
              className="mt-8 w-full bg-surface-container-highest py-4 rounded-2xl text-xs font-black uppercase tracking-widest text-on-surface hover:bg-surface-container-lowest transition-colors"
              onClick={handleReturnToSignIn}
              type="button"
            >
              Enter Gateway
            </button>
          </div>
        </div>
      ) : null}

    
    </div>
  );
}

export default Registration;
