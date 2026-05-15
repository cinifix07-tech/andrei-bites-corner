import { useEffect, useMemo, useState } from "react";
import { fetchRiderCompletedDeliveries } from "../createClient.js";
import "./rider.css";
import officialLogo from "../assets/OFFICAL-LOGO.png";
import RiderLiveOrderNotifications from "./rider-live-order-notifications.jsx";
import { resolveRiderProfileImageUrl } from "./rider-profile.js";

const HISTORY_ROWS_PER_PAGE = 10;

const formatCurrency = (value) => {
  const amount = Number(value);
  return Number.isFinite(amount) ? `₱${amount.toFixed(2)}` : "₱0.00";
};

const formatDateAndTime = (value) => {
  const parsed = new Date(value ?? "");

  if (Number.isNaN(parsed.getTime())) {
    return {
      date: "-",
      time: "-",
    };
  }

  return {
    date: parsed.toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    }),
    time: parsed.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
};

const normalizeText = (value) => String(value ?? "").trim().toLowerCase();

function RiderDeskHistory({
  onNavigateDashboard,
  onNavigateEarnings,
  onNavigateDeliveries,
  onNavigateHistory,
  onOpenSettings,
  onOpenSupport,
  onToggleOnline,
  riderUser,
}) {
  const riderDisplayName =
    [riderUser?.first_name, riderUser?.last_name].filter(Boolean).join(" ").trim() ||
    riderUser?.name ||
    riderUser?.full_name ||
    riderUser?.username ||
    riderUser?.email ||
    "Kinetic Rider";
  const riderId =
    riderUser?.user_id ??
    riderUser?.id ??
    riderUser?.rider_id ??
    riderUser?.employee_id ??
    riderUser?.uuid ??
    "N/A";
  const riderProfileImageUrl = resolveRiderProfileImageUrl(riderUser);
  const [isOnline, setIsOnline] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [historyRows, setHistoryRows] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [historySummary, setHistorySummary] = useState({
    totalDeliveries: 0,
    totalPayout: 0,
    todayDeliveries: 0,
    thisMonthDeliveries: 0,
    lastDeliveredAt: "",
    syncedAt: "",
  });

  useEffect(() => {
    let isMounted = true;

    const loadHistory = async ({ showLoader = false } = {}) => {
      if (!riderId || riderId === "N/A") {
        if (!isMounted) {
          return;
        }

        setHistoryRows([]);
        setHistorySummary({
          totalDeliveries: 0,
          totalPayout: 0,
          todayDeliveries: 0,
          thisMonthDeliveries: 0,
          lastDeliveredAt: "",
          syncedAt: "",
        });
        setHistoryError("Rider identity is missing. Please sign in again.");
        setHistoryLoading(false);
        return;
      }

      if (showLoader) {
        setHistoryLoading(true);
      }

      const { deliveries, summary, error } = await fetchRiderCompletedDeliveries(riderId, {
        limit: 250,
      });

      if (!isMounted) {
        return;
      }

      if (error) {
        setHistoryError(error.message ?? "Unable to load delivery history.");
      } else {
        setHistoryError("");
      }

      setHistoryRows(Array.isArray(deliveries) ? deliveries : []);

      if (summary) {
        setHistorySummary({
          totalDeliveries: Number(summary.totalDeliveries ?? 0),
          totalPayout: Number(summary.totalPayout ?? 0),
          todayDeliveries: Number(summary.todayDeliveries ?? 0),
          thisMonthDeliveries: Number(summary.thisMonthDeliveries ?? 0),
          lastDeliveredAt: String(summary.lastDeliveredAt ?? ""),
          syncedAt: String(summary.syncedAt ?? ""),
        });
      }

      if (showLoader) {
        setHistoryLoading(false);
      }
    };

    loadHistory({ showLoader: true });
    const refreshTimer = window.setInterval(() => {
      loadHistory();
    }, 10000);

    return () => {
      isMounted = false;
      window.clearInterval(refreshTimer);
    };
  }, [riderId]);

  const filteredRows = useMemo(() => {
    const query = normalizeText(searchQuery);

    if (!query) {
      return historyRows;
    }

    return historyRows.filter((row) => {
      const haystack = [
        row.customerName,
        row.transactionId,
        row.orderId,
        row.deliveryAddress,
        row.status,
      ]
        .map((value) => normalizeText(value))
        .join(" ");

      return haystack.includes(query);
    });
  }, [historyRows, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / HISTORY_ROWS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startRowIndex = filteredRows.length > 0 ? (safeCurrentPage - 1) * HISTORY_ROWS_PER_PAGE : 0;
  const endRowExclusive = Math.min(startRowIndex + HISTORY_ROWS_PER_PAGE, filteredRows.length);
  const paginatedRows = filteredRows.slice(startRowIndex, endRowExclusive);
  const hasPreviousPage = safeCurrentPage > 1;
  const hasNextPage = safeCurrentPage < totalPages;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  useEffect(() => {
    setCurrentPage((previous) => Math.max(1, Math.min(previous, totalPages)));
  }, [totalPages]);

  const changePage = (nextPage) => {
    const normalizedPage = Math.max(1, Math.min(totalPages, nextPage));
    if (normalizedPage === safeCurrentPage) {
      return;
    }

    setCurrentPage(normalizedPage);
  };

  const averagePayout = historySummary.totalDeliveries > 0
    ? historySummary.totalPayout / historySummary.totalDeliveries
    : 0;
  const syncLabel = historySummary.syncedAt
    ? `Synced ${new Date(historySummary.syncedAt).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      })}`
    : "Waiting for sync...";
  const lastDeliveredLabel = historySummary.lastDeliveredAt
    ? `${formatDateAndTime(historySummary.lastDeliveredAt).date} ${formatDateAndTime(historySummary.lastDeliveredAt).time}`
    : "No completed delivery yet";

  const handleStatusToggle = () => {
    if (isOnline) {
      setIsOnline(false);
      onToggleOnline?.();
      return;
    }

    setIsOnline(true);
  };

  const handleSidebarNavigation = (navigate) => {
    setIsMobileSidebarOpen(false);
    navigate?.();
  };

  return (
    <div className="rider-shell rider-customer-theme rider-history-page min-h-screen bg-background text-on-background selection:bg-primary selection:text-on-primary">
      <header className="rider-topbar fixed top-0 z-50 flex w-full items-center justify-between border-b border-white/10 bg-[#131313] px-4 sm:px-6 md:px-8">
        <div className="flex items-center gap-3 sm:gap-8">
          <button
            className="rider-mobile-menu-btn flex items-center gap-3 rounded-full border border-white/10 bg-white/5 px-5 py-3.5 font-headline text-xs font-black tracking-widest text-white uppercase shadow-sm shadow-black/30 transition hover:bg-white/10 md:hidden"
            onClick={() => setIsMobileSidebarOpen((prev) => !prev)}
            type="button"
          >
            <span className="material-symbols-outlined text-2xl">{isMobileSidebarOpen ? "close" : "menu"}</span>
            <img
              alt="Andrei Bites Corner logo"
              className="rider-mobile-logo object-cover drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
              src={officialLogo}
            />
          </button>
          <span className="hidden font-['Work_Sans'] truncate text-base font-black uppercase italic tracking-widest text-error md:inline sm:text-xl lg:text-2xl">
            ANDREI BITES
          </span>
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <RiderLiveOrderNotifications
            buttonClassName="scale-95 text-zinc-400 transition-colors transition-transform hover:text-white active:opacity-80"
            iconClassName="material-symbols-outlined text-[22px]"
            onViewOrders={() => handleSidebarNavigation(onNavigateDeliveries)}
            riderId={riderId}
          />
        </div>
      </header>

      {isMobileSidebarOpen ? (
        <button
          aria-label="Close sidebar"
          className="fixed inset-0 z-30 bg-[#1d1b20]/30 md:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
          type="button"
        />
      ) : null}

      <aside className={`rider-sidebar fixed left-0 top-0 z-40 mt-20 flex h-screen flex-col border-r border-[#cbc4d2] bg-white py-8 shadow-2xl shadow-[#1d1b20]/5 transition-transform duration-300 ${isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0`}>
        <div className="mb-10 flex items-center gap-4 px-8">
          <div className="h-12 w-12 overflow-hidden rounded-full bg-surface-container-highest">
            <img
              alt="Rider Profile Picture"
              className="h-full w-full object-cover"
              src={riderProfileImageUrl}
            />
          </div>
          <div>
              <h3 className="font-headline text-sm font-bold uppercase tracking-tight text-[#1d1b20]">
                {riderDisplayName}
              </h3>
              <p className="font-body text-xs text-[#494551]">ID: {String(riderId)}</p>
            </div>
          </div>

          <nav className="flex-grow">
            <button
              className="tap-highlight-none my-1 flex w-full items-center gap-4 rounded-r-full px-8 py-4 text-[#494551] transition-all duration-300 hover:translate-x-1 hover:bg-[#cbc4d2]/50 active:scale-[0.98]"
              onClick={() => handleSidebarNavigation(onNavigateDashboard)}
              type="button"
            >
            <span className="material-symbols-outlined">dashboard</span>
            <span className="font-['Lexend'] text-sm font-medium tracking-normal">Dashboard</span>
            </button>
            <button
              className="tap-highlight-none my-1 flex w-full items-center gap-4 rounded-r-full px-8 py-4 text-[#494551] transition-all duration-300 hover:translate-x-1 hover:bg-[#cbc4d2]/50 active:scale-[0.98]"
              onClick={() => handleSidebarNavigation(onNavigateEarnings)}
              type="button"
            >
            <span className="material-symbols-outlined">payments</span>
            <span className="font-['Lexend'] text-sm font-medium tracking-normal">Earnings</span>
            </button>
            <button
              className="tap-highlight-none my-1 flex w-full items-center gap-4 rounded-r-full px-8 py-4 text-[#494551] transition-all duration-300 hover:translate-x-1 hover:bg-[#cbc4d2]/50 active:scale-[0.98]"
              onClick={() => handleSidebarNavigation(onNavigateDeliveries)}
              type="button"
            >
            <span className="material-symbols-outlined">local_shipping</span>
            <span className="font-['Lexend'] text-sm font-medium tracking-normal">Deliveries</span>
            </button>
            <button
              className="tap-highlight-none my-1 flex w-full items-center gap-4 rounded-r-full border-l-4 border-[#4f378a] bg-gradient-to-r from-[#4f378a] to-[#6750a4] px-8 py-4 text-white active:scale-[0.98]"
              onClick={() => handleSidebarNavigation(onNavigateHistory)}
              type="button"
            >
            <span className="material-symbols-outlined">history</span>
            <span className="font-['Lexend'] text-sm font-medium tracking-normal">History</span>
          </button>
        </nav>

          <div className="mt-auto px-8 pb-12">
            <button
              aria-pressed={isOnline}
              className={`mb-8 w-full rounded-xl py-4 font-headline text-xs font-bold uppercase tracking-widest text-white transition-all active:scale-95 ${
                isOnline
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-emerald-600 hover:bg-emerald-700"
              }`}
              onClick={handleStatusToggle}
              type="button"
          >
            {isOnline ? "GO OFFLINE" : "GO ONLINE"}
          </button>
            <div className="space-y-2">
              <button
                className="flex items-center gap-4 py-2 text-sm text-[#494551] transition-colors hover:text-[#1d1b20]"
                onClick={() => handleSidebarNavigation(onOpenSettings)}
                type="button"
              >
              <span className="material-symbols-outlined">settings</span>
              <span>Settings</span>
              </button>
              <button
                className="flex items-center gap-4 py-2 text-sm text-[#494551] transition-colors hover:text-[#1d1b20]"
                onClick={() => handleSidebarNavigation(onOpenSupport)}
                type="button"
              >
              <span className="material-symbols-outlined">help_outline</span>
              <span>Support</span>
            </button>
          </div>
        </div>
      </aside>

      <main className="rider-main-content min-h-screen px-4 pb-12 pt-24 sm:px-6 sm:pt-28 md:ml-72 md:px-8 xl:px-12">
        <div className="mx-auto flex w-full max-w-[1480px] flex-col gap-8">
          <section className="overflow-hidden rounded-2xl border border-white/5 bg-surface-container/70 px-6 py-6 backdrop-blur-xl lg:px-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="font-headline text-[11px] font-bold uppercase tracking-[0.24em] text-zinc-500">
                  Rider Records
                </p>
                <h1 className="mt-2 font-headline text-3xl font-black uppercase tracking-tight text-on-surface lg:text-4xl">
                  Completed Delivery History
                </h1>
                <p className="mt-2 text-sm text-zinc-500">
                  Live data from Supabase orders table for {riderDisplayName}.
                </p>
              </div>
              <div className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-primary">
                {syncLabel}
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 xl:grid-cols-4">
            <div className="rounded-2xl border border-white/5 bg-surface-container p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Total Payout</p>
              <p className="mt-3 font-headline text-2xl font-black text-on-surface">
                {historyLoading ? "Syncing..." : formatCurrency(historySummary.totalPayout)}
              </p>
            </div>
            <div className="rounded-2xl border border-white/5 bg-surface-container p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Completed Deliveries</p>
              <p className="mt-3 font-headline text-2xl font-black text-primary">
                {historyLoading ? "..." : historySummary.totalDeliveries}
              </p>
            </div>
            <div className="rounded-2xl border border-white/5 bg-surface-container p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">This Month</p>
              <p className="mt-3 font-headline text-2xl font-black text-on-surface">
                {historyLoading ? "..." : historySummary.thisMonthDeliveries}
              </p>
            </div>
            <div className="rounded-2xl border border-white/5 bg-surface-container p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Average Payout</p>
              <p className="mt-3 font-headline text-2xl font-black text-on-surface">
                {historyLoading ? "Syncing..." : formatCurrency(averagePayout)}
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-white/5 bg-surface-container p-5 lg:p-7">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="font-headline text-xl font-black uppercase tracking-tight text-on-surface">
                  Successful Delivery Ledger
                </h2>
                <p className="mt-1 text-xs uppercase tracking-wider text-zinc-500">
                  Last delivered: {lastDeliveredLabel}
                </p>
              </div>
              <div className="w-full lg:w-[420px]">
                <div className="group relative">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-primary">
                    search
                  </span>
                  <input
                    className="w-full rounded-xl border border-white/10 bg-surface-container-highest py-3 pl-12 pr-4 text-sm text-on-surface placeholder:text-zinc-600 focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/20"
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search by customer, order ID, or address"
                    type="text"
                    value={searchQuery}
                  />
                </div>
              </div>
            </div>

            {historyError ? (
              <div className="mt-5 rounded-xl border border-error/40 bg-error/10 px-4 py-3 text-xs font-semibold text-error">
                {historyError}
              </div>
            ) : null}

            <div className="mt-6 hidden overflow-hidden rounded-xl border border-white/5 xl:block">
              <table className="w-full border-collapse text-left">
                <thead className="bg-surface-container-highest/70">
                  <tr>
                    <th className="rider-history-head-cell px-5 py-4 text-[10px] font-bold uppercase tracking-[0.22em]">Date</th>
                    <th className="rider-history-head-cell px-5 py-4 text-[10px] font-bold uppercase tracking-[0.22em]">Transaction</th>
                    <th className="rider-history-head-cell px-5 py-4 text-[10px] font-bold uppercase tracking-[0.22em]">Customer</th>
                    <th className="rider-history-head-cell px-5 py-4 text-[10px] font-bold uppercase tracking-[0.22em]">Drop-off Address</th>
                    <th className="rider-history-head-cell px-5 py-4 text-right text-[10px] font-bold uppercase tracking-[0.22em]">Commision</th>
                    <th className="rider-history-head-cell px-5 py-4 text-right text-[10px] font-bold uppercase tracking-[0.22em]">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {historyLoading ? (
                    <tr>
                      <td className="px-5 py-8 text-sm text-zinc-500" colSpan="6">Syncing delivery history...</td>
                    </tr>
                  ) : filteredRows.length > 0 ? (
                    paginatedRows.map((row) => {
                      const rowDate = formatDateAndTime(row.completedAt);
                      return (
                        <tr className="bg-surface-container-low/50 transition-colors hover:bg-white/5" key={row.transactionId}>
                          <td className="px-5 py-5">
                            <p className="font-headline text-sm font-bold text-white">{rowDate.date}</p>
                            <p className="text-xs text-zinc-500">{rowDate.time}</p>
                          </td>
                          <td className="px-5 py-5 text-sm font-medium text-zinc-300">{row.transactionId}</td>
                          <td className="px-5 py-5 text-sm font-semibold text-white">{row.customerName}</td>
                          <td className="px-5 py-5 text-sm text-zinc-400">{row.deliveryAddress}</td>
                          <td className="px-5 py-5 text-right font-headline text-lg font-black text-white">{formatCurrency(row.payoutAmount)}</td>
                          <td className="px-5 py-5 text-right">
                            <span className="inline-flex items-center gap-2 rounded-full bg-tertiary/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-tertiary">
                              <span className="h-1.5 w-1.5 rounded-full bg-tertiary" />
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td className="px-5 py-8 text-sm text-zinc-500" colSpan="6">
                        No successful deliveries found for this rider yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-6 space-y-3 xl:hidden">
              {historyLoading ? (
                <div className="rounded-xl border border-white/5 bg-surface-container-low p-4 text-sm text-zinc-500">
                  Syncing delivery history...
                </div>
              ) : filteredRows.length > 0 ? (
                paginatedRows.map((row) => {
                  const rowDate = formatDateAndTime(row.completedAt);
                  return (
                    <article className="rounded-xl border border-white/5 bg-surface-container-low p-4" key={row.transactionId}>
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-headline text-sm font-bold text-white">{row.customerName}</p>
                          <p className="text-[11px] text-zinc-500">{row.transactionId}</p>
                        </div>
                        <span className="inline-flex items-center gap-2 rounded-full bg-tertiary/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-tertiary">
                          <span className="h-1.5 w-1.5 rounded-full bg-tertiary" />
                          {row.status}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400">{row.deliveryAddress}</p>
                      <div className="mt-3 flex items-center justify-between">
                        <p className="text-xs text-zinc-500">{rowDate.date} {rowDate.time}</p>
                        <p className="font-headline text-base font-black text-white">{formatCurrency(row.payoutAmount)}</p>
                      </div>
                    </article>
                  );
                })
              ) : (
                <div className="rounded-xl border border-white/5 bg-surface-container-low p-4 text-sm text-zinc-500">
                  No successful deliveries found for this rider yet.
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-white/5 pt-4">
              <p className="text-xs text-zinc-500">
                Showing {filteredRows.length === 0 ? 0 : startRowIndex + 1}-{endRowExclusive} of {filteredRows.length} successful deliveries
              </p>
              <div className="flex items-center gap-3">
                <button
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-surface-container-highest px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-300 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                  disabled={!hasPreviousPage}
                  onClick={() => changePage(safeCurrentPage - 1)}
                  type="button"
                >
                  <span className="material-symbols-outlined text-sm">chevron_left</span>
                  Prev
                </button>
                <span className="rounded-lg bg-white/5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                  Page {safeCurrentPage} of {totalPages}
                </span>
                <button
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-surface-container-highest px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-300 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                  disabled={!hasNextPage}
                  onClick={() => changePage(safeCurrentPage + 1)}
                  type="button"
                >
                  Next
                  <span className="material-symbols-outlined text-sm">chevron_right</span>
                </button>
                <p className="text-xs font-semibold text-zinc-400">
                  Today: {historySummary.todayDeliveries}
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default RiderDeskHistory;
