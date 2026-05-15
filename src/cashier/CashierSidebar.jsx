import { useState } from "react";
import officialLogo from "../assets/OFFICAL-LOGO.png";

function CashierSidebar({
  active = "dashboard",
  onNavigateDashboard,
  onNavigateOrders,
  onNavigateKitchen,
  onNavigateInventory,
  onOpenSettings,
  onClockOut,
  showDashboard = true,
  showOrders = true,
  showKitchen = true,
  showInventory = true,
  sidebarTitle = "",
  categoryItems = [],
  activeCategory = "",
  onCategorySelect,
  categoryActionLabel = "",
  onCategoryAction,
  categoryActionIcon = "assessment",
  categoryActionDisabled = false,
}) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navItemClass = (isActive) =>
    isActive
      ? "flex w-full items-center gap-4 rounded-xl bg-[#f4efe9] px-6 py-4 font-bold text-[#2d1e1c] transition-all duration-200"
      : "flex w-full items-center gap-4 rounded-xl px-6 py-4 text-white/75 transition-colors duration-200 hover:bg-white/10 hover:text-white";

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  const handleNavigate = (callback) => {
    callback?.();
    closeMobileMenu();
  };
  const hasCategorySidebar = Array.isArray(categoryItems) && categoryItems.length > 0;

  return (
    <>
      <button
        className={`fixed left-4 top-4 flex items-center gap-2 rounded-full border border-[#d3c3c1] bg-[#fdfbf9]/95 px-4 py-2 text-xs font-black uppercase tracking-widest text-[#2d1e1c] shadow-xl lg:hidden ${
          isMobileMenuOpen ? "z-[62]" : "z-[70]"
        }`}
        onClick={() => setIsMobileMenuOpen((previous) => !previous)}
        type="button"
      >
        <span className="material-symbols-outlined text-base">{isMobileMenuOpen ? "close" : "menu"}</span>
       POINT OF SALE
       
      </button>

      {isMobileMenuOpen ? (
        <button
          aria-label="Close mobile navigation"
          className="fixed inset-0 z-[60] bg-black/35 lg:hidden"
          onClick={closeMobileMenu}
          type="button"
        />
      ) : null}

      <aside
        className={`fixed left-0 top-0 z-[65] flex h-full w-72 flex-col border-r border-[#58413f] bg-[#3d2d2a] shadow-[0px_24px_48px_rgba(0,0,0,0.22)] transition-transform duration-300 lg:z-40 ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
      <div className="relative z-[66] flex items-center gap-4 p-8">
        <div className="relative z-[67] flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl bg-[#6b7280]">
          <img
            alt="Andrei Bites Corner Logo"
            className="relative z-[68] h-10 w-10 object-contain"
            src={officialLogo}
          />
        </div>
        <div>
          <h1 className="font-headline text-2xl font-black tracking-tighter text-white">
            ANDREI BITES
          </h1>
          <p className="font-headline text-[10px] uppercase tracking-widest text-white/70">
            CORNER
          </p>
        </div>
        <button
          className="ml-auto rounded-full p-2 text-white/70 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
          onClick={closeMobileMenu}
          type="button"
        >
          <span className="material-symbols-outlined">close</span>
        </button>
      </div>

      <nav className="mt-4 flex-1 px-2">
        {hasCategorySidebar ? (
          <>
            {categoryActionLabel ? (
              <button
                className="mb-3 flex w-full items-center gap-3 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-left text-white transition-colors duration-200 hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={categoryActionDisabled}
                onClick={() => handleNavigate(onCategoryAction)}
                type="button"
              >
                <span className="material-symbols-outlined text-[18px]">{categoryActionIcon}</span>
                <span className="font-headline text-[11px] font-black uppercase tracking-[0.14em]">
                  {categoryActionLabel}
                </span>
              </button>
            ) : null}
            <p className="px-4 pb-2 pt-1 font-headline text-[11px] font-black uppercase tracking-[0.18em] text-white">
              {sidebarTitle || "Categories"}
            </p>
            <div className="space-y-1">
              {categoryItems.map((category) => {
                const isActive = activeCategory === category;

                return (
                  <button
                    className={
                      isActive
                        ? "flex w-full items-center gap-3 rounded-xl bg-[#f4efe9] px-4 py-3 text-left text-[#2d1e1c] transition-all duration-200"
                        : "flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-white/75 transition-colors duration-200 hover:bg-white/10 hover:text-white"
                    }
                    key={`sidebar-category-${category}`}
                    onClick={() => handleNavigate(() => onCategorySelect?.(category))}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[18px]">label</span>
                    <span className="font-headline text-sm font-bold uppercase tracking-wide">{category}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            {showDashboard ? (
              <button
                className={navItemClass(active === "dashboard")}
                onClick={() => handleNavigate(onNavigateDashboard)}
                type="button"
              >
                <span className="material-symbols-outlined">dashboard</span>
                <span className="font-headline uppercase tracking-tight">Dashboard</span>
              </button>
            ) : null}
            {showOrders ? (
              <button
                className={navItemClass(active === "orders")}
                onClick={() => handleNavigate(onNavigateOrders)}
                type="button"
              >
                <span className="material-symbols-outlined">shopping_cart</span>
                <span className="font-headline uppercase tracking-tight">Orders</span>
              </button>
            ) : null}
            {showKitchen ? (
              <button
                className={navItemClass(active === "kitchen")}
                onClick={() => handleNavigate(onNavigateKitchen)}
                type="button"
              >
                <span className="material-symbols-outlined">restaurant</span>
                <span className="font-headline uppercase tracking-tight">Kitchen</span>
              </button>
            ) : null}
            {showInventory ? (
              <button
                className={navItemClass(active === "inventory")}
                onClick={() => handleNavigate(onNavigateInventory)}
                type="button"
              >
                <span className="material-symbols-outlined">inventory_2</span>
                <span className="font-headline uppercase tracking-tight">Inventory</span>
              </button>
            ) : null}
          </>
        )}
      </nav>

      <div className="mt-auto border-t border-[#58413f] p-2">
        <button
          className="flex w-full items-center gap-4 rounded-xl px-6 py-4 text-white/75 transition-colors duration-200 hover:bg-white/10 hover:text-white"
          onClick={() => handleNavigate(onOpenSettings)}
          type="button"
        >
          <span className="material-symbols-outlined">settings</span>
          <span className="font-headline uppercase tracking-tight">Settings</span>
        </button>
        <button
          className="flex w-full items-center gap-4 rounded-xl px-6 py-6 text-[#ffb4ab] transition-all hover:bg-white/10 hover:text-white active:scale-95"
          onClick={() => handleNavigate(onClockOut)}
          type="button"
        >
          <span className="material-symbols-outlined">logout</span>
          <span className="font-headline font-bold uppercase tracking-tight">Clock Out</span>
        </button>
      </div>
      </aside>
    </>
  );
}

export default CashierSidebar;
