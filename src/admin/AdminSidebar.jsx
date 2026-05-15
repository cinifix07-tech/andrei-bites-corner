import { useEffect, useState } from "react";
import officialLogo from "../assets/OFFICAL-LOGO.png";

const NAV_SECTIONS = [
  {
    key: "overview",
    label: "Overview",
    items: [{ id: "dashboard", icon: "dashboard", label: "Dashboard" }],
  },
  {
    key: "services",
    label: "Services",
    items: [
      { id: "orders", icon: "receipt_long", label: "Orders" },
      { id: "menu", icon: "restaurant_menu", label: "Menu Management" },
      { id: "inventory", icon: "inventory_2", label: "Inventory" },
      { id: "returnRequest", icon: "assignment_return", label: "Return Request" },
    ],
  },
  {
    key: "people",
    label: "People",
    items: [
      { id: "users", icon: "group", label: "Users" },
      { id: "suppliers", icon: "local_shipping", label: "Suppliers" },
    ],
  },
  {
    key: "auditing",
    label: "Auditing",
    items: [
      { id: "riderCashouts", icon: "account_balance_wallet", label: "Rider Cashout" },
      { id: "reports", icon: "assessment", label: "Reports" },
      { id: "userLogs", icon: "history", label: "User Logs" },
    ],
  },
];

function AdminSidebar({ activePage = "dashboard", className = "", onNavigate, onLogout }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isMobileMenuOpen) {
      return undefined;
    }

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isMobileMenuOpen]);

  const handleNavigate = (nextPage) => {
    setIsMobileMenuOpen(false);
    onNavigate?.(nextPage);
  };

  const handleLogout = () => {
    setIsMobileMenuOpen(false);
    onLogout?.();
  };

  return (
    <>
      <button
        aria-label={isMobileMenuOpen ? "Close admin menu" : "Open admin menu"}
        className="fixed left-4 top-4 z-[75] flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#2e2b34] text-white shadow-xl transition-colors hover:bg-[#383540] lg:hidden"
        onClick={() => setIsMobileMenuOpen((previous) => !previous)}
        type="button"
      >
        <span className="material-symbols-outlined text-[22px]">
          {isMobileMenuOpen ? "close" : "menu"}
        </span>
      </button>

      {isMobileMenuOpen ? (
        <button
          aria-label="Close admin menu overlay"
          className="fixed inset-0 z-[70] bg-black/55 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
          type="button"
        />
      ) : null}

      <aside
        className={[
          "sidebar-scrollbar fixed inset-y-0 left-0 z-[80] flex h-full w-[17.25rem] max-w-[86vw] shrink-0 flex-col overflow-y-auto border-r border-white/10 bg-[#2f2c36] text-white shadow-2xl transition-transform duration-300 lg:static lg:z-auto lg:h-screen lg:max-w-none lg:translate-x-0",
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full",
          className,
        ]
          .join(" ")
          .trim()}
      >
        <div className="relative border-b border-white/10 px-6 pb-5 pt-5">
          <button
            aria-label="Close sidebar"
            className="absolute right-4 top-4 rounded-full p-1 text-white/80 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
            type="button"
          >
            <span className="material-symbols-outlined text-[22px]">close</span>
          </button>
          <div className="mx-auto mb-4 h-16 w-16 overflow-hidden rounded-full border border-white/20 bg-[#201d25] p-1">
            <img alt="Andrei Bites Corner Logo" className="h-full w-full object-contain" src={officialLogo} />
          </div>
          <h1 className="text-center text-[2.35rem] font-extrabold leading-[1.02] tracking-tight text-white">
            <span className="block">Andrei Bites</span>
            <span className="block">Corner</span>
          </h1>
        </div>

        <nav className="flex-1 px-3 pb-3 pt-4 pr-1">
          {NAV_SECTIONS.map((section) => (
            <div className="mb-4" key={section.key}>
              <p className="px-3 pb-2 text-[11px] font-black uppercase tracking-[0.22em] text-white/95">{section.label}</p>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const isActive =
                    activePage === item.id || (activePage === "riderDispatch" && item.id === "orders");

                  return (
                    <button
                      className={[
                        "group relative flex w-full items-center gap-3 rounded-md px-4 py-2.5 text-left transition-colors",
                        isActive
                          ? "bg-white/8 text-white"
                          : "text-white/65 hover:bg-white/8 hover:text-white",
                      ].join(" ")}
                      key={item.id}
                      onClick={() => handleNavigate(item.navigateTo ?? item.id)}
                      type="button"
                    >
                      {isActive ? <span className="absolute inset-y-1 left-0 w-1 rounded-r bg-white/95" /> : null}
                      <span className="material-symbols-outlined text-[22px]">{item.icon}</span>
                      <span className="text-[14px] font-semibold leading-none">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="px-4 pb-4 pt-2">
          <button
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 px-4 py-2 text-[13px] font-semibold text-white/90 transition-colors hover:bg-white/10"
            onClick={handleLogout}
            type="button"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}

export default AdminSidebar;
