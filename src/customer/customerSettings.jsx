import { useEffect, useState } from "react";
import { fetchCustomerSupportContact } from "../createClient.js";
import CustomerSupportModal from "./customer-support-modal.jsx";
import "./customer.css";

const sideNavItems = [
  { icon: "dashboard", label: "Dashboard" },
  { icon: "restaurant_menu", label: "Menu" },
  { icon: "local_shipping", label: "Active Orders" },
  { icon: "person", label: "Profile" },
  { icon: "settings", label: "Settings", active: true },
  { icon: "help_center", label: "Support" },
];

function CustomerSettings({
  onNavigateHome,
  onNavigateMenu,
  onNavigateTrack,
  onNavigateProfile,
  onNavigateSettings,
  onNavigateSupport,
  onOpenNotifications,
  onOpenHistory,
  onGoOffline,
  onSignOut,    
}) {
  const sideItemActions = {
    Dashboard: onNavigateHome,
    Menu: onNavigateMenu,
    "Active Orders": onNavigateTrack,
    Profile: onNavigateProfile,
    Settings: onNavigateSettings,
    Support: onNavigateSupport,
  };
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [supportContact, setSupportContact] = useState({
    fullName: "Admin Support",
    mobileNumber: "",
    email: "",
  });
  const [supportLoading, setSupportLoading] = useState(false);
  const [supportError, setSupportError] = useState("");

  const handleSideItemClick = (label) => {
    setIsMobileSidebarOpen(false);
    sideItemActions[label]?.();
  };

  useEffect(() => {
    let isMounted = true;

    const loadSupportContact = async () => {
      setSupportLoading(true);
      const { contact, error } = await fetchCustomerSupportContact();
      if (!isMounted) {
        return;
      }

      setSupportContact({
        fullName: String(contact?.fullName ?? "Admin Support").trim() || "Admin Support",
        mobileNumber: String(contact?.mobileNumber ?? "").trim(),
        email: String(contact?.email ?? "").trim(),
      });
      setSupportError(error?.message ? String(error.message) : "");
      setSupportLoading(false);
    };

    loadSupportContact();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="customer-shell customer-dashboard flex min-h-screen overflow-x-hidden bg-background text-on-surface selection:bg-error-container selection:text-white">
      {isMobileSidebarOpen ? (
        <button
          aria-label="Close sidebar"
          className="fixed inset-0 z-40 bg-surface-container-highest/35 lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
          type="button"
        />
      ) : null}

      <aside className={`fixed left-0 top-0 z-50 h-screen w-72 flex-col border-r border-outline-variant bg-surface py-8 shadow-[24px_0_48px_rgba(0,0,0,0.08)] ${isMobileSidebarOpen ? "flex" : "hidden"} lg:flex`}>
        <div className="mb-12 px-8">
          <h1 className="font-headline text-2xl font-black tracking-tighter text-error italic">ANDREI BITES</h1>
          <p className="font-headline mt-1 text-[10px] font-bold tracking-[0.2em] text-on-surface-variant">CORNER</p>
        </div>

        <nav className="flex-1 space-y-1 px-4">
          {sideNavItems.map((item) => {
            const className = item.active
              ? "my-1 flex w-full items-center gap-4 rounded-r-full border-l-4 border-error bg-error px-6 py-4 text-on-primary"
              : "flex w-full items-center gap-4 px-6 py-4 text-on-surface-variant transition-all duration-300 hover:translate-x-1 hover:bg-surface-container-low hover:text-on-surface";

            const hasAction = Boolean(sideItemActions[item.label]);

            if (hasAction) {
              return (
                <button
                  key={item.label}
                  className={`${className} w-full text-left`}
                  onClick={() => handleSideItemClick(item.label)}
                  type="button"
                >
                  <span className="material-symbols-outlined">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            }

            return (
              <a key={item.label} className={className} href="#">
                <span className="material-symbols-outlined">{item.icon}</span>
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="mt-auto px-4">
          <button
            className="mb-6 w-full rounded-lg bg-error py-4 font-label text-sm font-bold tracking-widest text-on-primary uppercase transition-all hover:bg-error/90 active:scale-95"
            onClick={() => setIsSupportModalOpen(true)}
            type="button"
          >
            Customer Support
          </button>
          <button
            className="flex w-full items-center gap-4 px-6 py-4 text-on-surface-variant transition-all duration-300 hover:text-error"
            onClick={() => onSignOut?.()}
            type="button"
          >
            <span className="material-symbols-outlined">logout</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <header className="fixed right-0 top-0 z-30 flex h-20 w-full items-center justify-between border-b border-outline-variant/50 bg-surface/95 px-4 backdrop-blur-xl sm:px-6 lg:w-[calc(100%-18rem)] lg:px-12">
        <div className="flex items-center gap-8">
          <button
            className="flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-low px-4 py-2 font-headline text-xs font-black tracking-widest text-on-surface uppercase transition hover:bg-surface-container lg:hidden"
            onClick={() => setIsMobileSidebarOpen((prev) => !prev)}
            type="button"
          >
          <span className="font-headline text-xl font-black tracking-widest text-error uppercase">SETTINGS</span>
          </button>
          
          <div className="hidden gap-6 text-sm lg:flex">
           
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-4">
            <button
              className="rounded-full p-2 text-on-surface-variant transition-all hover:bg-surface-container hover:opacity-80"
              onClick={() => onOpenNotifications?.()}
              type="button"
            >
              <span className="material-symbols-outlined">notifications</span>
            </button>
            
            <button
              className="rounded-full p-2 text-on-surface-variant transition-all hover:bg-surface-container hover:opacity-80"
              onClick={() => onOpenHistory?.()}
              type="button"
            >
              <span className="material-symbols-outlined">history</span>
            </button>
          </div>
          
        </div>
      </header>

      <main className="w-full max-w-7xl px-4 pb-12 pt-24 sm:px-6 sm:pb-16 sm:pt-28 lg:ml-72 lg:px-12 lg:pb-20 lg:pt-32">
        <div className="mb-16">
          <h2 className="mb-2 font-headline text-3xl font-black tracking-tight text-on-surface uppercase sm:text-5xl lg:text-6xl">
            Andrei Bites Corner
          </h2>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="h-2 w-2 animate-pulse rounded-full bg-error" />
            <span className="font-label text-xs font-bold tracking-[0.2em] text-error uppercase sm:text-sm sm:tracking-[0.3em]">
              Preferences &amp; Control
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <section className="group relative overflow-hidden rounded-xl border border-outline-variant/50 bg-surface p-5 shadow-sm sm:p-8 md:col-span-2">
            <div className="mb-8 flex items-start justify-between">
              <div>
                <h3 className="mb-1 font-headline text-2xl font-extrabold tracking-tight text-on-surface uppercase">Notifications</h3>
                <p className="text-sm text-on-surface-variant">Manage how you receive critical alerts.</p>
              </div>
              <span className="material-symbols-outlined text-4xl text-error opacity-50 transition-opacity group-hover:opacity-100">
                notifications_active
              </span>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between rounded-lg bg-surface-container-low p-4 transition-colors hover:bg-surface-container-high">
                <div className="flex items-center gap-4">
                  <span className="material-symbols-outlined text-error">shopping_cart</span>
                  <div>
                    <p className="font-semibold text-on-surface">Order Status</p>
                    <p className="text-xs text-on-surface-variant">Real-time updates on active deliveries</p>
                  </div>
                </div>
                <label className="relative inline-flex cursor-pointer items-center">
                  <input className="peer sr-only" defaultChecked type="checkbox" />
                  <div className="relative h-6 w-11 rounded-full bg-surface-container-high peer-focus:outline-none peer-checked:bg-error peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full after:absolute after:start-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-outline-variant after:bg-white after:transition-all after:content-['']" />
                </label>
              </div>

              <div className="flex items-center justify-between rounded-lg bg-surface-container-low p-4 transition-colors hover:bg-surface-container-high">
                <div className="flex items-center gap-4">
                  <span className="material-symbols-outlined text-error">campaign</span>
                  <div>
                    <p className="font-semibold text-on-surface">Promotions</p>
                    <p className="text-xs text-on-surface-variant">Exclusive bonus offers and boosts</p>
                  </div>
                </div>
                <label className="relative inline-flex cursor-pointer items-center">
                  <input className="peer sr-only" type="checkbox" />
                  <div className="relative h-6 w-11 rounded-full bg-surface-container-high peer-focus:outline-none peer-checked:bg-error peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full after:absolute after:start-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-outline-variant after:bg-white after:transition-all after:content-['']" />
                </label>
              </div>
            </div>
          </section>

          <section className="flex flex-col justify-between rounded-xl border border-outline-variant/50 bg-surface p-5 shadow-sm sm:p-8">
            <div>
              <h3 className="mb-1 font-headline text-2xl font-extrabold tracking-tight text-on-surface uppercase">Language</h3>
              <p className="mb-6 text-sm text-on-surface-variant">Preferred interface display.</p>
            </div>
            <div className="relative">
              <button className="group flex w-full items-center justify-between rounded-xl border border-outline-variant/50 bg-surface-container-low px-6 py-4" type="button">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-error">language</span>
                  <span className="font-bold tracking-wider text-on-surface uppercase">English US</span>
                </div>
                <span className="material-symbols-outlined text-on-surface-variant transition-transform group-hover:translate-x-1">chevron_right</span>
              </button>
            </div>
            <div className="mt-8 border-t border-outline-variant/50 pt-8">
              <div className="flex items-center gap-3 opacity-30 grayscale">
                <img
                  alt="Stylized world map texture"
                  className="h-24 w-full rounded-lg object-cover"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBDjqJ3jWtmKV9xLpL7YcgSN2hhdU-Y29TIjGM-eKVvtKj0kW9wchGWjpnQI6ABUFRPFFM1ZBr6lnAUQQqXcD6E68RUu75f0FsgwbD6lDMddVExR4MuaEu-y-AjCPKEe8jwwm_BwNZzvq4ydUpyDLCOt7MZi7rB_Meg64NuC2EgFzUYCFsgwGEy0w17Pci84wC9fzmxf_bK22NsSFdZ0vWtQ4t_NECaN04nxwg6X3vxLY6hxF2YWzllHvwBc9FCUU40ejwGTWQp1kQ"
                />
              </div>
            </div>
          </section>

          <section className="rounded-xl border-l-4 border-error bg-surface-container-low p-5 shadow-sm sm:p-8">
            <h3 className="mb-1 font-headline text-2xl font-extrabold tracking-tight text-on-surface uppercase">Security</h3>
            <p className="mb-8 text-sm text-on-surface-variant">Maintain account integrity.</p>
            <div className="space-y-4">
              <button className="group flex w-full items-center justify-between rounded-lg bg-surface-container-lowest p-4 transition-all hover:bg-surface-container" type="button">
                <div className="flex items-center gap-4">
                  <span className="material-symbols-outlined text-error" style={{ fontVariationSettings: '"FILL" 1' }}>
                    verified_user
                  </span>
                  <span className="font-medium text-on-surface">Two-Factor Auth</span>
                </div>
                <span className="rounded-full bg-error/10 px-3 py-1 text-xs font-bold tracking-widest text-error uppercase">Active</span>
              </button>
              <button className="group flex w-full items-center justify-between rounded-lg bg-surface-container-lowest p-4 transition-all hover:bg-surface-container" type="button">
                <div className="flex items-center gap-4">
                  <span className="material-symbols-outlined text-on-surface-variant">lock_reset</span>
                  <span className="font-medium text-on-surface">Change Password</span>
                </div>
                <span className="material-symbols-outlined text-on-surface-variant transition-transform group-hover:translate-x-1">arrow_forward</span>
              </button>
            </div>
          </section>

          <section className="relative overflow-hidden rounded-xl border border-outline-variant/50 bg-surface p-5 shadow-sm sm:p-8">
            <div className="relative z-10">
              <h3 className="mb-1 font-headline text-2xl font-extrabold tracking-tight text-on-surface uppercase">Support</h3>
              <p className="mb-8 text-sm text-on-surface-variant">24/7 Elite assistance.</p>
              <div className="grid grid-cols-2 gap-4">
                <button className="group flex flex-col items-center rounded-xl border border-outline-variant/40 bg-surface-container-low p-4 text-center transition-all hover:border-error hover:bg-error hover:text-on-primary" type="button">
                  <span className="material-symbols-outlined mb-2 transition-transform group-hover:scale-110">live_help</span>
                  <span className="text-xs font-bold tracking-widest uppercase">FAQ Center</span>
                </button>
                <button className="group flex flex-col items-center rounded-xl border border-outline-variant/40 bg-surface-container-low p-4 text-center transition-all hover:border-error hover:bg-error hover:text-on-primary" type="button">
                  <span className="material-symbols-outlined mb-2 transition-transform group-hover:scale-110">support_agent</span>
                  <span className="text-xs font-bold tracking-widest uppercase">Chat Live</span>
                </button>
              </div>
            </div>
          </section>

          <section className="flex flex-col justify-between rounded-xl border border-outline-variant/50 bg-surface p-5 shadow-sm sm:p-8">
            <div>
              <h3 className="mb-1 font-headline text-2xl font-extrabold tracking-tight text-on-surface uppercase">About App</h3>
              <p className="mb-6 text-sm text-on-surface-variant">Technical specifications.</p>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-on-surface-variant">Version</span>
                <span className="font-bold tracking-widest text-on-surface">v4.8.2-PRO</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-on-surface-variant">Build</span>
                <span className="font-bold tracking-widest text-on-surface">STABLE_328</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-on-surface-variant">Architecture</span>
                <span className="font-bold tracking-widest text-on-surface">64-BIT</span>
              </div>
            </div>
            <div className="mt-8">
              <p className="text-center text-[10px] tracking-[0.2em] text-outline uppercase">ANDREI BITES CORNER Logistics Inc. (c) 2024</p>
            </div>
          </section>
        </div>

        <div className="mt-20 flex flex-col items-center">
          <div className="mb-12 h-[1px] w-full bg-gradient-to-r from-transparent via-outline-variant to-transparent" />
          <button
            className="group relative overflow-hidden rounded-full px-12 py-5 transition-all active:scale-95"
            onClick={() => onSignOut?.()}
            type="button"
          >
            <div className="absolute inset-0 bg-error-container opacity-20 transition-opacity group-hover:opacity-40" />
            <div className="absolute inset-0 rounded-full border border-error/20 group-hover:border-error/50" />
            <div className="relative flex items-center gap-3">
              <span className="material-symbols-outlined text-error">logout</span>
              <span className="font-headline text-xl font-black tracking-[0.2em] text-error uppercase">Sign Out Session</span>
            </div>
          </button>
          <p className="mt-6 text-xs italic text-on-surface-variant">Securely terminates your rider session across all devices.</p>
        </div>
      </main>

      <CustomerSupportModal
        errorMessage={supportError}
        isOpen={isSupportModalOpen}
        loading={supportLoading}
        onClose={() => setIsSupportModalOpen(false)}
        supportContact={supportContact}
      />

      <div className="group fixed bottom-8 right-8 z-50 hidden h-32 w-64 overflow-hidden rounded-2xl border border-outline-variant/50 shadow-xl transition-all duration-500 hover:h-64 lg:block">
        <div className="pointer-events-none absolute inset-0 z-10 bg-surface/50 backdrop-blur-sm" />
        <img
          alt="Abstract dark navigation map display"
          className="h-full w-full object-cover"
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuCz5vVeHa7a8Pcm7yW5N_EAOwr_98YBv-RhkZajZ34klsI5PlWHIWKVmm1h3va5vLGyCJbNm4-MVZtTS2RrhCr6pUcpNyGlfg51osv8Gn-l59Tih2z5U0_f5u8q1IR12EM1yflf3g0TdxtK07us7FhGgXQwDtipZ1BVXFOgYMok52DHht3eq6Mv6vXNDLXv1FqbVb41fUMs8iBwC62jKX1t6dogyM_daE1Xc86IklzhyhHMHdZlg-faf-J3PuNBinaBFDyc9NfVLdk"
        />
        <div className="absolute left-4 top-4 z-20">
          <div className="rounded-full bg-error px-2 py-1 text-[10px] font-black tracking-tighter text-white uppercase">Live Map</div>
        </div>
        <div className="absolute bottom-4 left-4 z-20 opacity-0 transition-opacity group-hover:opacity-100">
          <p className="font-headline text-xs font-bold text-on-surface">AWAITING ORDERS...</p>
        </div>
      </div>
    </div>
  );
}

export default CustomerSettings;
