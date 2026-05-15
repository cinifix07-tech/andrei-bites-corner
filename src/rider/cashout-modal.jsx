import { useEffect, useState } from "react";
import {
  fetchRiderCommissionEarnings,
  fetchRiderDetailsForUser,
  fetchRiderPayoutRequestedTotal,
  insertRiderPayout,
} from "../createClient.js";
import "./rider.css";
import officialLogo from "../assets/OFFICAL-LOGO.png";
import RiderLiveOrderNotifications from "./rider-live-order-notifications.jsx";
import { resolveRiderProfileImageUrl } from "./rider-profile.js";

const formatCurrency = (value) => {
  const amount = Number(value);
  return Number.isFinite(amount) ? `PHP ${amount.toFixed(2)}` : "PHP 0.00";
};

function CashoutModal({
  onNavigateDashboard,
  onNavigateEarnings,
  onNavigateDeliveries,
  onNavigateHistory,
  onOpenSettings,
  onOpenSupport,
  onCancel,
  onConfirmTransfer,
  riderUser,
}) {
  const [bankName, setBankName] = useState("");
  const [bankAccountNo, setBankAccountNo] = useState("");
  const [cashoutAmount, setCashoutAmount] = useState(""); 
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [availableBalance, setAvailableBalance] = useState(0);
  const [balanceLoading, setBalanceLoading] = useState(true);
  const [balanceError, setBalanceError] = useState("");
  const [transferSubmitting, setTransferSubmitting] = useState(false);
  const [transferError, setTransferError] = useState("");
  const [transferSuccess, setTransferSuccess] = useState("");
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [latestTransferPayload, setLatestTransferPayload] = useState(null);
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

  useEffect(() => {
    let isMounted = true;

    const loadAvailableBalance = async ({ showLoader = false } = {}) => {
      if (!riderId || riderId === "N/A") {
        if (!isMounted) {
          return;
        }

        setAvailableBalance(0);
        setBalanceError("Rider identity is missing. Please sign in again.");
        setBalanceLoading(false);
        return;
      }

      if (showLoader) {
        setBalanceLoading(true);
      }

      const [{ earnings, error: earningsError }, { totalRequested, error: payoutError }] = await Promise.all([
        fetchRiderCommissionEarnings(riderId, {
          limit: 800,
        }),
        fetchRiderPayoutRequestedTotal(riderId, {
          limit: 800,
          deductionMode: "non_failed",
          riderUserRow: riderUser,
          riderEmail: riderUser?.email ?? "",
        }),
      ]);

      if (!isMounted) {
        return;
      }

      if (earningsError) {
        setBalanceError(earningsError.message ?? "Unable to load available balance.");
      } else if (payoutError) {
        setBalanceError(payoutError.message ?? "Unable to load payout deductions.");
      } else {
        setBalanceError("");
      }

      if (earnings) {
        const totalCommission = Number(earnings.totalCommission ?? 0);
        const payoutDeduction = Number(totalRequested ?? 0);
        const netAvailableBalance = Math.max(0, totalCommission - payoutDeduction);
        setAvailableBalance(netAvailableBalance);
      }

      if (showLoader) {
        setBalanceLoading(false);
      }
    };

    loadAvailableBalance({ showLoader: true });
    const refreshTimer = window.setInterval(() => {
      loadAvailableBalance();
    }, 8000);

    return () => {
      isMounted = false;
      window.clearInterval(refreshTimer);
    };
  }, [riderId]);

  const handleCancel = () => {
    onCancel?.();
  };

  const handleConfirmTransfer = async () => {
    if (transferSubmitting) {
      return;
    }

    const normalizedBankName = String(bankName ?? "").trim();
    const normalizedBankAccountNo = String(bankAccountNo ?? "").trim();
    const normalizedCashoutAmount = Number(cashoutAmount);

    if (!normalizedBankName || !normalizedBankAccountNo) {
      setTransferError("Please provide your bank name and bank account number.");
      setTransferSuccess("");
      return;
    }

    if (!Number.isFinite(normalizedCashoutAmount) || normalizedCashoutAmount <= 0) {
      setTransferError("Please enter a valid cash out amount.");
      setTransferSuccess("");
      return;
    }

    if (normalizedCashoutAmount > availableBalance) {
      setTransferError("Cash out amount cannot exceed your available balance.");
      setTransferSuccess("");
      return;
    }

    setTransferSubmitting(true);
    setTransferError("");
    setTransferSuccess("");

    let resolvedRiderRecordId = null;
    const { rider: riderRecord, error: riderLookupError } = await fetchRiderDetailsForUser({
      userRow: riderUser,
      userId: riderId,
      email: riderUser?.email ?? "",
    });

    if (riderLookupError) {
      setTransferError(riderLookupError.message ?? "Unable to resolve rider profile.");
      setTransferSubmitting(false);
      return;
    }

    if (!riderRecord || typeof riderRecord !== "object") {
      setTransferError("No matching rider record found in riders table. Please contact admin.");
      setTransferSubmitting(false);
      return;
    }

    if (riderRecord && typeof riderRecord === "object") {
      resolvedRiderRecordId =
        riderRecord?.rider_id ??
        riderRecord?.id ??
        riderRecord?.riderId ??
        null;
    }

    if (resolvedRiderRecordId === null || resolvedRiderRecordId === undefined || String(resolvedRiderRecordId).trim() === "") {
      setTransferError("Rider record is missing rider_id. Please contact admin.");
      setTransferSubmitting(false);
      return;
    }

    const { payout, error } = await insertRiderPayout({
      riderUserId: riderId,
      riderId: resolvedRiderRecordId,
      riderName: riderDisplayName,
      riderEmail: riderUser?.email ?? "",
      bankName: normalizedBankName,
      bankAccountNo: normalizedBankAccountNo,
      amount: normalizedCashoutAmount,
      status: "pending",
    });

    if (error) {
      setTransferError(error.message ?? "Unable to submit transfer request.");
      setTransferSubmitting(false);
      return;
    }

    setTransferSuccess("");
    setAvailableBalance((current) => Math.max(0, Number(current || 0) - normalizedCashoutAmount));
    setLatestTransferPayload({
      bankName: normalizedBankName,
      bankAccountNo: normalizedBankAccountNo,
      cashoutAmount: normalizedCashoutAmount.toFixed(2),
      payout,
    });
    setIsReviewModalOpen(true);
    setTransferSubmitting(false);
  };

  const handleReviewModalClose = () => {
    setIsReviewModalOpen(false);
    onConfirmTransfer?.(latestTransferPayload);
  };

  const handleSetMax = () => {
    setCashoutAmount(availableBalance > 0 ? availableBalance.toFixed(2) : "0.00");
  };

  const handleSidebarNavigation = (navigate) => {
    setIsMobileSidebarOpen(false);
    navigate?.();
  };

  return (
    <div className="rider-shell rider-cashout-page min-h-screen overflow-x-hidden bg-surface font-body text-on-surface selection:bg-primary/30">
      {/* TopAppBar */}
      <header className="fixed z-50 flex h-20 w-full items-center justify-between border-b border-white/10 bg-[#322f35] px-4 sm:px-6 lg:px-8 dark:bg-[#322f35]">
        <div className="flex items-center gap-3 sm:gap-8">
          <button
            className="rider-mobile-menu-btn flex items-center gap-3 rounded-full border border-white/10 bg-white/5 px-5 py-3.5 font-headline text-xs font-black tracking-widest text-white uppercase shadow-sm shadow-black/30 transition hover:bg-white/10 lg:hidden"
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
          <span className="hidden font-['Work_Sans'] text-lg font-black uppercase italic tracking-widest text-[#ba1a1a] lg:inline sm:text-2xl">
            ANDREI BITES
          </span>
          <div className="hidden items-center gap-6 md:flex">
            <button
              className="font-['Work_Sans'] font-bold uppercase tracking-tighter text-zinc-400 transition-colors duration-200 hover:text-white"
              onClick={() => handleSidebarNavigation(onNavigateDashboard)}
              type="button"
            >
              Orders
            </button>
            <button
              className="font-['Work_Sans'] font-bold uppercase tracking-tighter text-[#ba1a1a]"
              onClick={() => handleSidebarNavigation(onNavigateEarnings)}
              type="button"
            >
              Earnings
            </button>
            <button
              className="font-['Work_Sans'] font-bold uppercase tracking-tighter text-zinc-400 transition-colors duration-200 hover:text-white"
              onClick={() => handleSidebarNavigation(onNavigateDeliveries)}
              type="button"
            >
              Fleet
            </button>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <RiderLiveOrderNotifications
            buttonClassName="p-2 text-on-surface-variant transition-colors hover:text-white"
            iconClassName="material-symbols-outlined"
            onViewOrders={() => handleSidebarNavigation(onNavigateDeliveries)}
            riderId={riderId}
          />
        </div>
      </header>

      {isMobileSidebarOpen ? (
        <button
          aria-label="Close sidebar"
          className="fixed inset-0 z-30 bg-black/70 lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
          type="button"
        />
      ) : null}

      {/* SideNavBar */}
      <aside className={`fixed left-0 top-0 z-40 flex h-screen w-72 flex-col border-r border-white/5 bg-[#322f35] py-8 shadow-2xl shadow-black/50 transition-transform duration-300 dark:bg-[#322f35] ${isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}>
        <div className="mb-12 mt-20 px-8">
          <div className="mb-6 flex items-center gap-4">
            <div className="h-12 w-12 overflow-hidden rounded-full border border-white/10 bg-surface-container-highest">
              <img
                alt="Rider Profile Picture"
                className="h-full w-full object-cover"
                src={riderProfileImageUrl}
              />
            </div>
            <div>
              <h3 className="font-['Lexend'] text-sm font-bold text-white">{riderDisplayName}</h3>
              <p className="text-xs text-zinc-500">ID: {String(riderId)}</p>
            </div>
          </div>
          <button className="w-full rounded-xl bg-emerald-600 py-3 text-xs font-bold uppercase tracking-widest text-white shadow-lg transition-colors hover:bg-emerald-700" type="button">
            GO ONLINE
          </button>
        </div>

        <nav className="flex-1 space-y-1">
          <button
            className="my-1 flex w-full items-center gap-4 rounded-r-full px-8 py-4 text-zinc-500 transition-all duration-300 hover:translate-x-1 hover:bg-white/5"
            onClick={() => handleSidebarNavigation(onNavigateDashboard)}
            type="button"
          >
            <span className="material-symbols-outlined">dashboard</span>
            <span className="font-['Lexend'] text-sm font-medium">Dashboard</span>
          </button>
          <button
            className="my-1 flex w-full translate-x-1 items-center gap-4 rounded-r-full border-l-4 border-white bg-gradient-to-r from-[#ba1a1a] to-[#765b00] px-8 py-4 text-white"
            onClick={() => handleSidebarNavigation(onNavigateEarnings)}
            type="button"
          >
            <span className="material-symbols-outlined">payments</span>
            <span className="font-['Lexend'] text-sm font-medium">Earnings</span>
          </button>
          <button
            className="my-1 flex w-full items-center gap-4 rounded-r-full px-8 py-4 text-zinc-500 transition-all duration-300 hover:translate-x-1 hover:bg-white/5"
            onClick={() => handleSidebarNavigation(onNavigateDeliveries)}
            type="button"
          >
            <span className="material-symbols-outlined">local_shipping</span>
            <span className="font-['Lexend'] text-sm font-medium">Deliveries</span>
          </button>
          <button
            className="my-1 flex w-full items-center gap-4 rounded-r-full px-8 py-4 text-zinc-500 transition-all duration-300 hover:translate-x-1 hover:bg-white/5"
            onClick={() => handleSidebarNavigation(onNavigateHistory)}
            type="button"
          >
            <span className="material-symbols-outlined">history</span>
            <span className="font-['Lexend'] text-sm font-medium">History</span>
          </button>
        </nav>

        <div className="mt-auto border-t border-white/5 px-8 pt-8">
          <button
            className="flex items-center gap-4 py-3 text-zinc-500 transition-colors hover:text-white"
            onClick={() => handleSidebarNavigation(onOpenSettings)}
            type="button"
          >
            <span className="material-symbols-outlined">settings</span>
            <span className="font-['Lexend'] text-sm font-medium">Settings</span>
          </button>
          <button
            className="flex items-center gap-4 py-3 text-zinc-500 transition-colors hover:text-white"
            onClick={() => handleSidebarNavigation(onOpenSupport)}
            type="button"
          >
            <span className="material-symbols-outlined">help_outline</span>
            <span className="font-['Lexend'] text-sm font-medium">Support</span>
          </button>
        </div>
      </aside>

      {/* Main Content Canvas (Earnings Screen Background) */}
      <main className="ml-0 min-h-screen px-4 pb-8 pt-24 sm:px-6 lg:ml-72 lg:px-12 lg:pb-12 lg:pt-32">
        <div className="mx-auto max-w-6xl">
          <header className="mb-12">
            <h1 className="mb-2 font-headline text-4xl font-black uppercase italic tracking-tighter sm:text-5xl lg:text-6xl">
              Earnings
            </h1>
            <p className="font-body text-on-surface-variant">Track your velocity and daily growth.</p>
          </header>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Earnings Card */}
            <div className="relative overflow-hidden rounded-3xl bg-surface-container p-6 sm:p-8 xl:col-span-8">
              <div className="relative z-10">
                <p className="mb-4 font-label text-xs uppercase tracking-widest text-zinc-500">
                  Available for Cash Out
                </p>
                <h2 className="mb-8 font-headline text-5xl font-black tracking-tighter text-white sm:text-7xl lg:text-8xl">
                  {balanceLoading ? "Syncing..." : formatCurrency(availableBalance)}
                </h2>
                <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
                  <button
                    className="kinetic-gradient rounded-xl px-8 py-4 font-headline text-sm font-bold uppercase tracking-widest shadow-xl shadow-black/40 transition-transform active:scale-95"
                    type="button"
                  >
                    Cash Out Now
                  </button>
                  <button
                    className="rounded-xl bg-surface-container-highest px-8 py-4 font-headline text-sm font-bold uppercase tracking-widest text-zinc-300 transition-colors hover:bg-zinc-700"
                    type="button"
                  >
                    View Breakdown
                  </button>
                </div>
              </div>
              <div className="absolute -bottom-12 -right-12 h-64 w-64 rounded-full border-[40px] border-primary/5" />
            </div>

            {/* Small Stats */}
            <div className="space-y-6 xl:col-span-4">
              <div className="rounded-3xl border-l-4 border-primary bg-surface-container-low p-6">
                <p className="mb-2 font-label text-xs uppercase text-zinc-500">This Week</p>
                <p className="font-headline text-3xl font-black italic text-white">PHP 420.15</p>
              </div>
              <div className="rounded-3xl bg-surface-container-low p-6">
                <p className="mb-2 font-label text-xs uppercase text-zinc-500">Completion Rate</p>
                <p className="font-headline text-3xl font-black italic text-white">98.2%</p>
              </div>
            </div>

            {/* Recent Activity Bento */}
            <div className="col-span-12 mt-6">
              <h3 className="mb-6 font-headline text-xl font-bold uppercase tracking-widest">
                Recent Transactions
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-2xl bg-surface-container-lowest p-6">
                  <div className="flex items-center gap-6">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-container-highest text-primary">
                      <span className="material-symbols-outlined">local_shipping</span>
                    </div>
                    <div>
                      <p className="font-medium text-white">Delivery #90210</p>
                      <p className="text-xs text-zinc-500">Yesterday, 14:32</p>
                    </div>
                  </div>
                  <p className="font-headline text-xl font-black text-white">+PHP 12.50</p>
                </div>
                <div className="flex items-center justify-between rounded-2xl bg-surface-container-lowest p-6">
                  <div className="flex items-center gap-6">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-container-highest text-primary">
                      <span className="material-symbols-outlined">local_shipping</span>
                    </div>
                    <div>
                      <p className="font-medium text-white">Delivery #90208</p>
                      <p className="text-xs text-zinc-500">Yesterday, 13:15</p>
                    </div>
                  </div>
                  <p className="font-headline text-xl font-black text-white">+PHP 18.75</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Cash Out Modal Overlay */}
      <div className="glass-overlay fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
        <div className="rider-cashout-solid-text w-full max-w-xl overflow-hidden rounded-[2rem] border border-white/5 bg-surface-container shadow-[0px_24px_48px_rgba(0,0,0,0.4)]">
          {/* Modal Header */}
          <div className="relative overflow-hidden border-b border-white/5 p-6 sm:p-8 lg:p-10">
            <div className="relative z-10">
              <h2 className="mb-2 font-headline text-3xl font-black uppercase italic tracking-tighter text-white sm:text-4xl">
                Cash Out Earnings
              </h2>
              <p className="font-body text-sm text-on-surface-variant">
                Transfer your kinetic rewards to your registered bank account.
              </p>
            </div>
            <div className="kinetic-gradient absolute right-0 top-0 h-32 w-32 translate-x-1/2 -translate-y-1/2 rounded-full opacity-10 blur-3xl" />
          </div>

          {/* Modal Content */}
          <div className="space-y-6 p-6 sm:space-y-8 sm:p-8 lg:p-10">
            <div className="flex items-center justify-between rounded-2xl border border-white/5 bg-surface-container-highest p-6">
              <div>
                <p className="mb-1 font-label text-xs uppercase text-zinc-400">Max Available Balance</p>
                <p className="font-headline text-3xl font-black italic tracking-tighter text-white">
                  {balanceLoading ? "Syncing..." : formatCurrency(availableBalance)}
                </p>
              </div>
              <div className="kinetic-gradient flex h-12 w-12 items-center justify-center rounded-full text-white shadow-lg shadow-primary-container/20">
                <span className="material-symbols-outlined">account_balance_wallet</span>
              </div>
            </div>

            <div className="space-y-6">
              <div className="space-y-2">
                <label className="ml-1 block font-label text-xs uppercase tracking-widest text-zinc-500">
                  Bank Name Registered
                </label>
                <div className="relative">
                  <input
                    className="w-full rounded-xl border-none bg-surface-container-lowest px-4 py-4 font-body text-on-surface focus:ring-2 focus:ring-primary/20"
                    onChange={(event) => setBankName(event.target.value)}
                    placeholder="Enter bank name"
                    type="text"
                    value={bankName}
                  />
                  <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-sm text-zinc-600">
                    account_balance
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="ml-1 block font-label text-xs uppercase tracking-widest text-zinc-500">
                  Bank Account No.
                </label>
                <div className="relative">
                  <input
                    className="w-full rounded-xl border-none bg-surface-container-lowest px-4 py-4 font-body text-on-surface focus:ring-2 focus:ring-primary/20"
                    onChange={(event) => setBankAccountNo(event.target.value)}
                    placeholder="Enter bank account number"
                    type="text"
                    value={bankAccountNo}
                  />
                  <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-sm text-zinc-600">
                    credit_card
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="ml-1 block font-label text-xs uppercase tracking-widest text-zinc-500">
                  Total Cash Out Amount
                </label>
                <div className="group relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-bold text-primary">PHP</span>
                  <input
                    className="w-full rounded-xl border-2 border-outline-variant/30 bg-surface-container-lowest px-14 py-5 font-headline text-2xl font-bold text-white transition-all placeholder:text-zinc-700 focus:border-primary/50 focus:ring-0"
                    onChange={(event) => setCashoutAmount(event.target.value)}
                    placeholder="0.00"
                    type="number"
                    value={cashoutAmount}
                  />
                  <button
                    className="absolute right-4 top-1/2 -translate-y-1/2 font-label text-xs font-bold uppercase text-primary transition-colors hover:text-white"
                    onClick={handleSetMax}
                    disabled={balanceLoading || transferSubmitting}
                    type="button"
                  >
                    Max
                  </button>
                </div>
                <p className="ml-1 mt-2 font-label text-[10px] uppercase tracking-tighter text-zinc-600 italic">
                  Processing fee: PHP 1.50 applies to instant transfers.
                </p>
                {balanceError ? (
                  <p className="ml-1 text-[10px] uppercase tracking-tighter text-error">{balanceError}</p>
                ) : null}
                {transferError ? (
                  <p className="ml-1 text-[10px] uppercase tracking-tighter text-error">{transferError}</p>
                ) : null}
                {transferSuccess ? (
                  <p className="ml-1 text-[10px] uppercase tracking-tighter text-tertiary">{transferSuccess}</p>
                ) : null}
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex flex-col gap-3 p-6 pt-0 sm:flex-row sm:gap-4 sm:p-8 sm:pt-0 lg:p-10 lg:pt-0">
            <button
              className="rider-cashout-cancel-btn flex-1 rounded-2xl bg-surface-container-highest py-5 font-headline text-sm font-bold uppercase tracking-widest text-zinc-300 transition-colors hover:bg-zinc-700 active:scale-[0.98]"
              disabled={transferSubmitting}
              onClick={handleCancel}
              type="button"
            >
              Cancel
            </button>
            <button
              className="rider-confirm-transfer-btn kinetic-gradient flex-[2] rounded-2xl py-5 font-headline text-sm font-bold uppercase tracking-widest text-white shadow-xl shadow-primary-container/30 transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
              disabled={transferSubmitting || balanceLoading}
              onClick={handleConfirmTransfer}
              type="button"
            >
              {transferSubmitting ? "Submitting..." : "Confirm Transfer"}
            </button>
          </div>
        </div>
      </div>

      {isReviewModalOpen ? (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-surface-container p-8 text-center shadow-2xl shadow-black/50">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/20 text-primary">
              <span className="material-symbols-outlined">hourglass_top</span>
            </div>
            <h3 className="font-headline text-2xl font-black uppercase tracking-tight text-white">
              Transfer Submitted
            </h3>
            <p className="mt-3 font-body text-sm text-zinc-300">
              Your transfer amount is under review.
            </p>
            <button
              className="kinetic-gradient mt-8 w-full rounded-2xl py-4 font-headline text-sm font-bold uppercase tracking-widest text-white shadow-xl shadow-primary-container/30 transition-all hover:brightness-110 active:scale-[0.98]"
              onClick={handleReviewModalClose}
              type="button"
            >
              Okay
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default CashoutModal;
