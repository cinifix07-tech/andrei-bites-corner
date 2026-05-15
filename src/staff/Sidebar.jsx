import officialLogo from "../assets/OFFICAL-LOGO.png";

function CashierSidebar({
  active = "orders",
 
  onNavigateOrders,
  onNavigateKitchen,
  onNavigateInventory,
  onOpenSettings,
  onClockOut,
}) {
  const navItemClass = (isActive) =>
    isActive
      ? "flex w-full items-center gap-4 border-l-4 border-error bg-white/5 px-6 py-4 font-bold text-white transition-all duration-200"
      : "flex w-full items-center gap-4 px-6 py-4 text-outline-variant/70 transition-all duration-200 hover:translate-x-1 hover:bg-white/10 hover:text-white";

  const handleNavigate = (callback) => {
    callback?.();
  };

  return (
    <>
      <aside
        className="fixed left-0 top-0 z-[65] hidden h-full w-72 flex-col border-r border-outline-variant/10 bg-inverse-surface shadow-[0px_24px_48px_rgba(0,0,0,0.28)] transition-transform duration-300 lg:z-40 lg:flex"
      >
      <div className="flex items-center gap-4 p-8">
        <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-white/10">
          <img
            alt="Andrei Bites Corner Logo"
            className="h-12 w-12 rounded-full object-cover"
            src={officialLogo}
          />
        </div>
        <div>
          <h1 className="font-headline text-2xl font-black tracking-tighter text-white">
            ANDREI BITES
          </h1>
          <p className="font-headline text-[10px] uppercase tracking-widest text-outline-variant">
            CORNER
          </p>
        </div>
      </div>

      <nav className="mt-4 flex-1 px-2">
 
        <button
          className={navItemClass(active === "orders")}
          onClick={() => handleNavigate(onNavigateOrders)}
          type="button"
        >
          <span className="material-symbols-outlined">shopping_cart</span>
          <span className="font-headline uppercase tracking-tight">Orders</span>
        </button>
        <button
          className={navItemClass(active === "kitchen")}
          onClick={() => handleNavigate(onNavigateKitchen)}
          type="button"
        >
          <span className="material-symbols-outlined">restaurant</span>
          <span className="font-headline uppercase tracking-tight">Kitchen</span>
        </button>
        <button
          className={navItemClass(active === "inventory")}
          onClick={() => handleNavigate(onNavigateInventory)}
          type="button"
        >
          <span className="material-symbols-outlined">inventory_2</span>
          <span className="font-headline uppercase tracking-tight">Inventory</span>
        </button>
      </nav>

      <div className="mt-auto border-t border-outline-variant/15 p-2">
        <button
          className="flex w-full items-center gap-4 px-6 py-4 text-outline-variant/70 transition-all duration-200 hover:translate-x-1 hover:bg-white/10 hover:text-white"
          onClick={() => handleNavigate(onOpenSettings)}
          type="button"
        >
          <span className="material-symbols-outlined">settings</span>
          <span className="font-headline uppercase tracking-tight">Settings</span>
        </button>
        <button
          className="flex w-full items-center gap-4 px-6 py-6 text-outline-variant/70 transition-all hover:translate-x-1 hover:bg-white/10 hover:text-white active:scale-95"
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
