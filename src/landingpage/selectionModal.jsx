import { useState } from "react";

const roles = [
  {
    key: "rider",
    title: "RIDER",
    icon: "moped",
    description: "Execute urban logistics. Optimize routes and maximize earnings per delivery.",
  },
  {
    key: "customer",
    title: "CUSTOMER",
    icon: "fastfood",
    description: "Experience precision dining. Real-time tracking and premium selections.",
  },
  {
    key: "cashier",
    title: "CASHIER",
    icon: "point_of_sale",
    description: "Manage transactions. Streamline orders and maintain hub velocity.",
  },
  {
    key: "admin",
    title: "ADMIN",
    icon: "admin_panel_settings",
    description: "Orchestrate the network. Full oversight of logistics and operations.",
  },
];

function SelectionModal({ onBackHome, onConfirmSelection, onRoleSelect }) {
  const [selectedRole, setSelectedRole] = useState("rider");

  const onSelect = (role) => {
    setSelectedRole(role.key);
    onRoleSelect?.(role.key);
  };

  const onConfirm = () => {
    onConfirmSelection?.(selectedRole);
  };

  return (
    <div className="bg-surface text-on-surface font-body overflow-x-hidden min-h-screen">
      <div className="fixed inset-0 z-0 hidden opacity-40 blur-sm pointer-events-none lg:block">
        <header className="fixed top-0 left-0 z-50 flex h-16 w-full items-center justify-between bg-surface px-8 dark:bg-[#131313]">
          <div className="text-2xl font-black uppercase tracking-tighter text-[#A52A2A] dark:text-[#A52A2A] font-headline">
            ANDREI BITES CORNER
          </div>
          <div className="flex gap-8">
            <span className="text-[#e0bfbc] font-label font-medium uppercase tracking-widest text-sm">Experience</span>
            <span className="text-[#e0bfbc] font-label font-medium uppercase tracking-widest text-sm">Services</span>
            <span className="text-[#e0bfbc] font-label font-medium uppercase tracking-widest text-sm">Locations</span>
          </div>
        </header>
        <main className="grid grid-cols-2 gap-20 px-20 pt-32">
          <div>
            <h1 className="text-8xl font-black font-headline uppercase leading-none tracking-tighter mb-8">
              Speed.
              <br />
              Precision.
              <br />
              Flavor.
            </h1>
            <p className="text-xl text-on-surface-variant max-w-md">
              The next evolution in urban logistics and gourmet delivery services.
            </p>
          </div>
          <div className="rounded-xl overflow-hidden aspect-video bg-surface-container-highest relative">
            <img
              alt="Dark aesthetic motorcycle delivery in city"
              className="w-full h-full object-cover"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuAJzuyMXlZqoXMMstic--K4e5RISAy4YHNr8ByILBX6yEYTCF1Rh6gMsvCh7SnJV2oVBOPSjdxxBjaN4hYz50R8b2Pe0RFFFfsJzLyioVvY77ZAsdFbFi7s5JBflQwSSXpSIEvSCWZSxBWvNRhbpKe4NIcvYS6LTvsbdefUyYkwgPqMjfCeaHN7VtCIITuXpdgDTTPZ22XV6aZRYDP0JC9xVkx2KJivowR2YYCvMqStdshwP5Ft1_aFOnxoH3F6mxlnV4Sqeiz8uO4"
            />
          </div>
        </main>
      </div>

      <div
        className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6"
        style={{ backdropFilter: "blur(20px)", background: "rgba(19, 19, 19, 0.85)" }}
      >
        <div className="max-h-[95dvh] w-full max-w-6xl overflow-y-auto rounded-xl border border-outline-variant/15 bg-surface-container shadow-2xl">
          <div className="p-6 text-center sm:p-8 lg:p-10">
            <h2 className="mb-2 font-headline text-3xl font-black uppercase tracking-tighter text-on-surface sm:text-4xl lg:text-5xl">
              Initialize Protocol
            </h2>
            <p className="font-body text-sm text-on-surface-variant uppercase tracking-widest opacity-70 sm:text-base lg:text-lg">
              Select your operational interface to continue
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 px-4 pb-6 sm:gap-6 sm:px-8 sm:pb-8 lg:grid-cols-4 lg:px-10 lg:pb-10">
            {roles.map((role) => {
              const isSelected = selectedRole === role.key;

              return (
                <button
                  className={`group relative flex flex-col items-center rounded-xl border-l-4 bg-surface-container-low p-5 text-center transition-all duration-300 sm:p-6 lg:p-8 ${
                    isSelected
                      ? "border-primary-container bg-surface-container-highest"
                      : "border-transparent hover:border-primary-container hover:bg-surface-container-highest"
                  }`}
                  key={role.key}
                  onClick={() => onSelect(role)}
                  type="button"
                >
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-container-highest transition-colors group-hover:bg-primary-container/20 sm:mb-6 sm:h-20 sm:w-20">
                    <span className="material-symbols-outlined text-3xl text-on-surface-variant transition-colors group-hover:text-primary sm:text-4xl">
                      {role.icon}
                    </span>
                  </div>
                  <h3 className="mb-2 font-headline text-xl font-bold uppercase tracking-tight text-on-surface sm:mb-3 sm:text-2xl">{role.title}</h3>
                  <p className="font-body text-sm text-on-surface-variant opacity-80 leading-relaxed">{role.description}</p>
                  <div
                    className={`absolute inset-0 rounded-xl pointer-events-none border-2 border-primary-container transition-opacity ${
                      isSelected ? "opacity-100 bg-primary-container/5" : "opacity-0 group-focus:opacity-100 bg-primary-container/5"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex flex-col items-center border-t border-outline-variant/10 bg-surface-container-high p-6 sm:p-8 lg:p-10">
            <button
              className="kinetic-gradient w-full max-w-md rounded-xl py-4 shadow-xl transition-all duration-300 hover:scale-[1.02] hover:shadow-primary-container/20 active:scale-95 sm:py-5"
              onClick={onConfirm}
              type="button"
            >
              <span className="font-headline text-base font-extrabold uppercase tracking-[0.2em] text-white sm:text-xl">CONFIRM SELECTION</span>
            </button>
            <button
              className="mt-5 text-on-surface-variant uppercase font-label text-xs tracking-widest transition-colors hover:text-primary sm:mt-6"
              onClick={() => onBackHome?.()}
              type="button"
            >
              Back to Homepage
            </button>
          </div>
        </div>
      </div>

      <div className="fixed bottom-8 right-8 z-[70] hidden items-center gap-4 rounded-full border border-outline-variant/20 bg-surface-container-highest/80 px-6 py-3 shadow-2xl backdrop-blur-md sm:flex">
        <div className="flex gap-1">
          <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
          <div className="h-2 w-2 rounded-full bg-on-surface-variant/20" />
          <div className="h-2 w-2 rounded-full bg-on-surface-variant/20" />
        </div>
        <span className="font-label text-xs font-bold tracking-widest uppercase opacity-80">System Ready</span>
      </div>
    </div>
  );
}

export default SelectionModal;
