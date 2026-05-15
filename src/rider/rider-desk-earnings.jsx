import { useEffect, useMemo, useState } from "react";
import {
  fetchRiderCommissionEarnings,
  fetchRiderDetailsForUser,
  fetchRiderPayoutRequestedTotal,
  fetchRiderPayoutRows,
  insertRiderPayout,
} from "../createClient.js";
import "./rider.css";
import officialLogo from "../assets/OFFICAL-LOGO.png";
import RiderLiveOrderNotifications from "./rider-live-order-notifications.jsx";
import { resolveRiderProfileImageUrl } from "./rider-profile.js";

const RECENT_PAYOUTS_PAGE_SIZE = 5;

function formatCurrency(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `PHP ${amount.toFixed(2)}` : "PHP 0.00";
}

function formatDateAndTime(value) {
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
}

function buildFallbackWeeklyBars() {
  const bars = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date(today);
    day.setDate(today.getDate() - offset);

    bars.push({
      day: day.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase(),
      amount: 0,
      deliveries: 0,
      heightPercent: 8,
      highlighted: false,
    });
  }

  return bars;
}

function startOfLocalDay(dateValue) {
  const date = new Date(dateValue);
  date.setHours(0, 0, 0, 0);
  return date;
}

function endOfLocalDay(dateValue) {
  const date = new Date(dateValue);
  date.setHours(23, 59, 59, 999);
  return date;
}

function addDays(dateValue, days) {
  const date = new Date(dateValue);
  date.setDate(date.getDate() + Number(days || 0));
  return date;
}

function buildLocalDateKey(dateValue) {
  const date = new Date(dateValue);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function toDateInputValue(dateValue) {
  return buildLocalDateKey(startOfLocalDay(dateValue));
}

function parseDateInputValue(value) {
  const normalizedValue = String(value ?? "").trim();
  if (!normalizedValue) {
    return null;
  }

  const parsed = new Date(`${normalizedValue}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
}

function getWeekWindow(weekOffset = 0) {
  const today = startOfLocalDay(new Date());
  const end = addDays(today, Number(weekOffset || 0) * 7);
  const start = addDays(end, -6);
  return {
    start: startOfLocalDay(start),
    end: endOfLocalDay(end),
  };
}

function formatRangeLabel(startDate, endDate) {
  if (!(startDate instanceof Date) || Number.isNaN(startDate.getTime())) {
    return "Select date range";
  }
  if (!(endDate instanceof Date) || Number.isNaN(endDate.getTime())) {
    return "Select date range";
  }

  const sameYear = startDate.getFullYear() === endDate.getFullYear();
  const startLabel = startDate.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    ...(sameYear ? {} : { year: "numeric" }),
  });
  const endLabel = endDate.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });

  return `${startLabel} - ${endLabel}`;
}

function getNextMondayLabel() {
  const today = new Date();
  const nextMonday = new Date(today);
  const day = nextMonday.getDay();
  const daysUntilNextMonday = ((8 - day) % 7) || 7;
  nextMonday.setDate(nextMonday.getDate() + daysUntilNextMonday);

  return nextMonday.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "2-digit",
  });
}

function formatPayoutStatusLabel(value) {
  const normalized = String(value ?? "").trim();
  if (!normalized) {
    return "Pending";
  }
  return normalized
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function resolvePayoutStatusTone(value) {
  const normalized = String(value ?? "").trim().toLowerCase();
  if (/(reject|cancel|fail|declin|void|refund|revers)/.test(normalized)) {
    return {
      badgeClass: "bg-error/15 text-error",
      dotClass: "bg-error",
    };
  }
  if (/(confirm|completed|paid|success|sent|done|transferred)/.test(normalized)) {
    return {
      badgeClass: "bg-tertiary/10 text-tertiary",
      dotClass: "bg-tertiary",
    };
  }
  return {
    badgeClass: "bg-primary/10 text-primary",
    dotClass: "bg-primary",
  };
}

function RiderDeskEarnings({
  onNavigateDashboard,
  onNavigateEarnings,
  onNavigateDeliveries,
  onNavigateHistory,
  onOpenSettings,
  onOpenSupport,
  onToggleOnline,
  onCashOut,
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
  const defaultWeekWindow = getWeekWindow(0);

  const [isOnline, setIsOnline] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [earningsLoading, setEarningsLoading] = useState(true);
  const [earningsError, setEarningsError] = useState("");
  const [selectedRangeMode, setSelectedRangeMode] = useState("week");
  const [weekOffset, setWeekOffset] = useState(0);
  const [customStartDateInput, setCustomStartDateInput] = useState(() => toDateInputValue(defaultWeekWindow.start));
  const [customEndDateInput, setCustomEndDateInput] = useState(() => toDateInputValue(defaultWeekWindow.end));
  const [dateRangeError, setDateRangeError] = useState("");
  const [recentPayoutsPage, setRecentPayoutsPage] = useState(1);
  const [earningsSummary, setEarningsSummary] = useState({
    totalCommission: 0,
    availableBalance: 0,
    confirmedPayoutTotal: 0,
    todayCommission: 0,
    completedDeliveries: 0,
    thisWeekDeliveries: 0,
    activeHoursEstimate: 0,
    commissionPerDelivery: 0,
    weeklyBars: buildFallbackWeeklyBars(),
    recentCommissions: [],
    recentPayouts: [],
    syncedAt: "",
  });
  const [isCashoutModalOpen, setIsCashoutModalOpen] = useState(false);
  const [cashoutBankName, setCashoutBankName] = useState("");
  const [cashoutBankAccountNo, setCashoutBankAccountNo] = useState("");
  const [cashoutAmount, setCashoutAmount] = useState("");
  const [cashoutSubmitting, setCashoutSubmitting] = useState(false);
  const [cashoutError, setCashoutError] = useState("");
  const [cashoutSuccess, setCashoutSuccess] = useState("");
  const [isCashoutReviewModalOpen, setIsCashoutReviewModalOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadEarnings = async ({ showLoader = false } = {}) => {
      if (!riderId || riderId === "N/A") {
        if (!isMounted) {
          return;
        }

        setEarningsSummary((current) => ({
          ...current,
          totalCommission: 0,
          availableBalance: 0,
          confirmedPayoutTotal: 0,
          todayCommission: 0,
          completedDeliveries: 0,
          thisWeekDeliveries: 0,
          activeHoursEstimate: 0,
          commissionPerDelivery: 0,
          weeklyBars: buildFallbackWeeklyBars(),
          recentCommissions: [],
          recentPayouts: [],
          syncedAt: "",
        }));
        setEarningsError("Rider identity is missing. Please sign in again.");
        setEarningsLoading(false);
        return;
      }

      if (showLoader) {
        setEarningsLoading(true);
      }

      const [
        { earnings, error },
        { totalRequested, error: payoutsError },
        { payouts, error: payoutRowsError },
      ] = await Promise.all([
        fetchRiderCommissionEarnings(riderId, {
          limit: 800,
        }),
        fetchRiderPayoutRequestedTotal(riderId, {
          limit: 800,
          deductionMode: "non_failed",
          riderUserRow: riderUser,
          riderEmail: riderUser?.email ?? "",
        }),
        fetchRiderPayoutRows({
          riderUserId: riderId,
          limit: 200,
          riderUserRow: riderUser,
          riderEmail: riderUser?.email ?? "",
        }),
      ]);

      if (!isMounted) {
        return;
      }

      if (error) {
        setEarningsError(error.message ?? "Unable to sync earnings from orders.");
      } else if (payoutsError) {
        setEarningsError(payoutsError.message ?? "Unable to sync rider cashout deductions.");
      } else if (payoutRowsError) {
        setEarningsError(payoutRowsError.message ?? "Unable to sync rider payout history.");
      } else {
        setEarningsError("");
      }

      if (earnings) {
        const totalCommission = Number(earnings.totalCommission ?? 0);
        const payoutDeduction = Number(totalRequested ?? 0);
        const availableBalance = Math.max(0, totalCommission - payoutDeduction);

        setEarningsSummary({
          totalCommission,
          availableBalance,
          confirmedPayoutTotal: payoutDeduction,
          todayCommission: Number(earnings.todayCommission ?? 0),
          completedDeliveries: Number(earnings.completedDeliveries ?? 0),
          thisWeekDeliveries: Number(earnings.thisWeekDeliveries ?? 0),
          activeHoursEstimate: Number(earnings.activeHoursEstimate ?? 0),
          commissionPerDelivery: Number(earnings.commissionPerDelivery ?? 0),
          weeklyBars: Array.isArray(earnings.weeklyBars) && earnings.weeklyBars.length > 0
            ? earnings.weeklyBars
            : buildFallbackWeeklyBars(),
          recentCommissions: Array.isArray(earnings.recentCommissions) ? earnings.recentCommissions : [],
          recentPayouts: Array.isArray(payouts) ? payouts : [],
          syncedAt: String(earnings.syncedAt ?? ""),
        });
      }

      if (showLoader) {
        setEarningsLoading(false);
      }
    };

    loadEarnings({ showLoader: true });
    const syncInterval = window.setInterval(() => {
      loadEarnings();
    }, 8000);

    return () => {
      isMounted = false;
      window.clearInterval(syncInterval);
    };
  }, [riderId]);

  const nextPayoutLabel = useMemo(() => getNextMondayLabel(), []);
  const commissionRows = useMemo(
    () => (Array.isArray(earningsSummary.recentCommissions) ? earningsSummary.recentCommissions : []),
    [earningsSummary.recentCommissions],
  );
  const activeRange = useMemo(() => {
    if (selectedRangeMode === "custom") {
      const parsedStart = parseDateInputValue(customStartDateInput);
      const parsedEnd = parseDateInputValue(customEndDateInput);

      if (parsedStart && parsedEnd && parsedStart.getTime() <= parsedEnd.getTime()) {
        return {
          start: startOfLocalDay(parsedStart),
          end: endOfLocalDay(parsedEnd),
        };
      }
    }

    return getWeekWindow(weekOffset);
  }, [customEndDateInput, customStartDateInput, selectedRangeMode, weekOffset]);
  const weeklyRangeLabel = useMemo(
    () => formatRangeLabel(activeRange.start, activeRange.end),
    [activeRange.end, activeRange.start],
  );
  const weeklyBarsForChart = useMemo(() => {
    const bars = [];
    const startDate = startOfLocalDay(activeRange.start);
    const endDate = startOfLocalDay(activeRange.end);
    const bucketByDateKey = new Map();

    for (
      let currentDate = new Date(startDate);
      currentDate.getTime() <= endDate.getTime();
      currentDate = addDays(currentDate, 1)
    ) {
      const dateKey = buildLocalDateKey(currentDate);
      const bucket = {
        dateKey,
        day: currentDate.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase(),
        amount: 0,
        deliveries: 0,
      };
      bars.push(bucket);
      bucketByDateKey.set(dateKey, bucket);
    }

    if (bars.length === 0) {
      return buildFallbackWeeklyBars();
    }

    for (const row of commissionRows) {
      const completedValue = row?.completedAt ?? row?.completed_at ?? row?.completedTimestamp ?? row?.timestamp;
      const completedDate = new Date(completedValue);
      if (Number.isNaN(completedDate.getTime())) {
        continue;
      }

      if (completedDate.getTime() < activeRange.start.getTime() || completedDate.getTime() > activeRange.end.getTime()) {
        continue;
      }

      const dateKey = buildLocalDateKey(completedDate);
      const bucket = bucketByDateKey.get(dateKey);
      if (!bucket) {
        continue;
      }

      bucket.amount += Number(row?.commission ?? 0);
      bucket.deliveries += 1;
    }

    const roundedBars = bars.map((bucket) => ({
      ...bucket,
      amount: Number.isFinite(bucket.amount) ? Math.round(bucket.amount * 100) / 100 : 0,
    }));
    const maxAmount = roundedBars.reduce((max, bucket) => Math.max(max, bucket.amount), 0);

    return roundedBars.map((bucket) => ({
      day: bucket.day,
      amount: bucket.amount,
      deliveries: bucket.deliveries,
      heightPercent: maxAmount > 0 ? Math.max(8, Math.round((bucket.amount / maxAmount) * 100)) : 8,
      highlighted: maxAmount > 0 && bucket.amount === maxAmount,
    }));
  }, [activeRange.end, activeRange.start, commissionRows]);
  const weeklyCommissionTotal = useMemo(
    () => weeklyBarsForChart.reduce((sum, row) => sum + Number(row.amount ?? 0), 0),
    [weeklyBarsForChart],
  );
  const rangeDeliveriesTotal = useMemo(
    () => weeklyBarsForChart.reduce((sum, row) => sum + Number(row.deliveries ?? 0), 0),
    [weeklyBarsForChart],
  );
  const totalCommissionEarnings = Number(earningsSummary.totalCommission ?? 0);
  const netAvailableBalance = Math.max(
    0,
    totalCommissionEarnings - Number(earningsSummary.confirmedPayoutTotal ?? 0),
  );
  const averageCommissionPerDelivery = rangeDeliveriesTotal > 0
    ? weeklyCommissionTotal / rangeDeliveriesTotal
    : earningsSummary.commissionPerDelivery;
  const deliveriesProgress = earningsSummary.completedDeliveries > 0
    ? Math.max(
        8,
        Math.round((rangeDeliveriesTotal / earningsSummary.completedDeliveries) * 100),
      )
    : 8;
  const averageProgress = earningsSummary.commissionPerDelivery > 0
    ? Math.max(8, Math.min(100, Math.round((averageCommissionPerDelivery / earningsSummary.commissionPerDelivery) * 100)))
    : 8;
  const recentPayoutRows = Array.isArray(earningsSummary.recentPayouts)
    ? earningsSummary.recentPayouts
    : [];
  const recentPayoutsTotalPages = Math.max(
    1,
    Math.ceil(recentPayoutRows.length / RECENT_PAYOUTS_PAGE_SIZE),
  );
  const paginatedRecentPayoutRows = useMemo(() => {
    const startIndex = (recentPayoutsPage - 1) * RECENT_PAYOUTS_PAGE_SIZE;
    return recentPayoutRows.slice(startIndex, startIndex + RECENT_PAYOUTS_PAGE_SIZE);
  }, [recentPayoutRows, recentPayoutsPage]);
  const recentPayoutStart = recentPayoutRows.length === 0
    ? 0
    : (recentPayoutsPage - 1) * RECENT_PAYOUTS_PAGE_SIZE + 1;
  const recentPayoutEnd = recentPayoutRows.length === 0
    ? 0
    : Math.min(
        recentPayoutsPage * RECENT_PAYOUTS_PAGE_SIZE,
        recentPayoutRows.length,
      );
  const completionRateValue = earningsSummary.completedDeliveries > 0
    ? Math.min(
        100,
        Math.round((rangeDeliveriesTotal / earningsSummary.completedDeliveries) * 1000) / 10,
      )
    : 0;
  const syncLabel = earningsSummary.syncedAt
    ? `Synced ${new Date(earningsSummary.syncedAt).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      })}`
    : "Waiting for live sync...";

  useEffect(() => {
    setRecentPayoutsPage((currentPage) => {
      if (currentPage < 1) {
        return 1;
      }
      if (currentPage > recentPayoutsTotalPages) {
        return recentPayoutsTotalPages;
      }
      return currentPage;
    });
  }, [recentPayoutsTotalPages]);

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

  const handleOpenCashoutModal = () => {
    setCashoutError("");
    setCashoutSuccess("");
    setIsCashoutModalOpen(true);
  };

  const handleCloseCashoutModal = () => {
    if (cashoutSubmitting) {
      return;
    }
    setIsCashoutModalOpen(false);
  };

  const handleSetCashoutMax = () => {
    const availableAmount = Number(earningsSummary.availableBalance ?? 0);
    setCashoutAmount(availableAmount > 0 ? availableAmount.toFixed(2) : "0.00");
  };

  const handleConfirmCashout = async () => {
    if (cashoutSubmitting) {
      return;
    }

    const normalizedBankName = String(cashoutBankName ?? "").trim();
    const normalizedBankAccountNo = String(cashoutBankAccountNo ?? "").trim();
    const normalizedCashoutAmount = Number(cashoutAmount);
    const availableAmount = Number(earningsSummary.availableBalance ?? 0);

    if (!normalizedBankName || !normalizedBankAccountNo) {
      setCashoutError("Please provide your bank name and bank account number.");
      setCashoutSuccess("");
      return;
    }

    if (!Number.isFinite(normalizedCashoutAmount) || normalizedCashoutAmount <= 0) {
      setCashoutError("Please enter a valid cash out amount.");
      setCashoutSuccess("");
      return;
    }

    if (normalizedCashoutAmount > availableAmount) {
      setCashoutError("Cash out amount cannot exceed your available balance.");
      setCashoutSuccess("");
      return;
    }

    setCashoutSubmitting(true);
    setCashoutError("");
    setCashoutSuccess("");

    const { rider: riderRecord, error: riderLookupError } = await fetchRiderDetailsForUser({
      userRow: riderUser,
      userId: riderId,
      email: riderUser?.email ?? "",
    });

    if (riderLookupError) {
      setCashoutError(riderLookupError.message ?? "Unable to resolve rider profile.");
      setCashoutSubmitting(false);
      return;
    }

    const resolvedRiderRecordId =
      riderRecord?.rider_id ??
      riderRecord?.id ??
      riderRecord?.riderId ??
      null;

    if (resolvedRiderRecordId === null || resolvedRiderRecordId === undefined || String(resolvedRiderRecordId).trim() === "") {
      setCashoutError("Rider record is missing rider_id. Please contact admin.");
      setCashoutSubmitting(false);
      return;
    }

    const { error: payoutError } = await insertRiderPayout({
      riderUserId: riderId,
      riderId: resolvedRiderRecordId,
      riderName: riderDisplayName,
      riderEmail: riderUser?.email ?? "",
      bankName: normalizedBankName,
      bankAccountNo: normalizedBankAccountNo,
      amount: normalizedCashoutAmount,
      status: "pending",
    });

    if (payoutError) {
      setCashoutError(payoutError.message ?? "Unable to submit transfer request.");
      setCashoutSubmitting(false);
      return;
    }

    setEarningsSummary((current) => {
      const currentAvailable = Number(current.availableBalance ?? 0);
      const currentDeductions = Number(current.confirmedPayoutTotal ?? 0);
      return {
        ...current,
        availableBalance: Math.max(0, currentAvailable - normalizedCashoutAmount),
        confirmedPayoutTotal: currentDeductions + normalizedCashoutAmount,
      };
    });

    setCashoutSuccess("Transfer request submitted.");
    setCashoutSubmitting(false);
    setIsCashoutModalOpen(false);
    setIsCashoutReviewModalOpen(true);
  };

  const handleCloseCashoutReviewModal = () => {
    setIsCashoutReviewModalOpen(false);
    setCashoutBankName("");
    setCashoutBankAccountNo("");
    setCashoutAmount("");
    setCashoutError("");
    setCashoutSuccess("");
  };

  const handleApplyCustomDateRange = () => {
    const parsedStart = parseDateInputValue(customStartDateInput);
    const parsedEnd = parseDateInputValue(customEndDateInput);

    if (!parsedStart || !parsedEnd) {
      setDateRangeError("Select a valid start and end date.");
      return;
    }

    if (parsedStart.getTime() > parsedEnd.getTime()) {
      setDateRangeError("Start date must be earlier than or equal to end date.");
      return;
    }

    setDateRangeError("");
    setSelectedRangeMode("custom");
  };

  const handleResetToCurrentWeek = () => {
    const currentWeek = getWeekWindow(0);
    setWeekOffset(0);
    setSelectedRangeMode("week");
    setDateRangeError("");
    setCustomStartDateInput(toDateInputValue(currentWeek.start));
    setCustomEndDateInput(toDateInputValue(currentWeek.end));
  };

  const handleMoveRangeBack = () => {
    if (selectedRangeMode === "custom") {
      const parsedStart = parseDateInputValue(customStartDateInput);
      const parsedEnd = parseDateInputValue(customEndDateInput);
      if (!parsedStart || !parsedEnd) {
        return;
      }

      const spanDays = Math.max(
        1,
        Math.round((startOfLocalDay(parsedEnd).getTime() - startOfLocalDay(parsedStart).getTime()) / (24 * 60 * 60 * 1000)) + 1,
      );
      const nextStart = addDays(parsedStart, -spanDays);
      const nextEnd = addDays(parsedEnd, -spanDays);
      setCustomStartDateInput(toDateInputValue(nextStart));
      setCustomEndDateInput(toDateInputValue(nextEnd));
      setDateRangeError("");
      setSelectedRangeMode("custom");
      return;
    }

    setWeekOffset((currentOffset) => currentOffset - 1);
  };

  const handleMoveRangeForward = () => {
    if (selectedRangeMode === "custom") {
      const parsedStart = parseDateInputValue(customStartDateInput);
      const parsedEnd = parseDateInputValue(customEndDateInput);
      if (!parsedStart || !parsedEnd) {
        return;
      }

      const spanDays = Math.max(
        1,
        Math.round((startOfLocalDay(parsedEnd).getTime() - startOfLocalDay(parsedStart).getTime()) / (24 * 60 * 60 * 1000)) + 1,
      );
      const nextStart = addDays(parsedStart, spanDays);
      const nextEnd = addDays(parsedEnd, spanDays);
      setCustomStartDateInput(toDateInputValue(nextStart));
      setCustomEndDateInput(toDateInputValue(nextEnd));
      setDateRangeError("");
      setSelectedRangeMode("custom");
      return;
    }

    setWeekOffset((currentOffset) => Math.min(0, currentOffset + 1));
  };

  const isForwardDisabled = selectedRangeMode === "week" ? weekOffset >= 0 : false;

  return (
    <div className="rider-shell rider-customer-theme rider-earnings-page min-h-screen bg-background font-body text-on-background selection:bg-primary selection:text-on-primary">
      <header className="rider-topbar fixed top-0 z-50 flex w-full items-center justify-between border-b border-white/10 bg-[#322f35] px-4 sm:px-6 md:px-8 dark:bg-[#322f35]">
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
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <RiderLiveOrderNotifications
            buttonClassName="scale-95 text-zinc-400 transition-transform hover:text-white active:opacity-80"
            iconClassName="material-symbols-outlined text-[22px]"
            onViewOrders={() => handleSidebarNavigation(onNavigateDeliveries)}
            riderId={riderId}
          />
        </div>
      </header>

      {isMobileSidebarOpen ? (
        <button
          aria-label="Close sidebar"
          className="fixed inset-0 z-30 bg-black/70 md:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
          type="button"
        />
      ) : null}

      <aside className={`rider-sidebar fixed left-0 top-0 z-40 mt-20 flex h-screen flex-col border-r border-white/5 bg-[#322f35] py-8 shadow-2xl shadow-black/50 transition-transform duration-300 dark:bg-[#322f35] ${isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0`}>
        <div className="mb-10 flex items-center gap-4 px-8">
          <div className="h-12 w-12 overflow-hidden rounded-full bg-surface-container-highest">
            <img
              alt="Rider Profile Picture"
              className="h-full w-full object-cover"
              src={riderProfileImageUrl}
            />
          </div>
          <div>
            <h3 className="font-headline text-sm font-bold uppercase tracking-tight text-[#000000]">
              {riderDisplayName}
            </h3>
            <p className="font-body text-xs text-[#000000]">ID: {String(riderId)}</p>
          </div>
        </div>

        <nav className="flex-grow">
          <button
            className="tap-highlight-none my-1 flex w-full items-center gap-4 rounded-r-full px-8 py-4 text-zinc-500 transition-all duration-300 hover:translate-x-1 hover:bg-white/5 active:scale-[0.98]"
            onClick={() => handleSidebarNavigation(onNavigateDashboard)}
            type="button"
          >
            <span className="material-symbols-outlined">dashboard</span>
            <span className="font-['Lexend'] text-sm font-medium tracking-normal">Dashboard</span>
          </button>
          <button
            className="tap-highlight-none my-1 flex w-full items-center gap-4 rounded-r-full border-l-4 border-white bg-gradient-to-r from-[#ba1a1a] to-[#765b00] px-8 py-4 text-white active:scale-[0.98]"
            onClick={() => handleSidebarNavigation(onNavigateEarnings)}
            type="button"
          >
            <span className="material-symbols-outlined">payments</span>
            <span className="font-['Lexend'] text-sm font-medium tracking-normal">Earnings</span>
          </button>
          <button
            className="tap-highlight-none my-1 flex w-full items-center gap-4 rounded-r-full px-8 py-4 text-zinc-500 transition-all duration-300 hover:translate-x-1 hover:bg-white/5 active:scale-[0.98]"
            onClick={() => handleSidebarNavigation(onNavigateDeliveries)}
            type="button"
          >
            <span className="material-symbols-outlined">local_shipping</span>
            <span className="font-['Lexend'] text-sm font-medium tracking-normal">Deliveries</span>
          </button>
          <button
            className="tap-highlight-none my-1 flex w-full items-center gap-4 rounded-r-full px-8 py-4 text-zinc-500 transition-all duration-300 hover:translate-x-1 hover:bg-white/5 active:scale-[0.98]"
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
              className="flex items-center gap-4 py-2 text-sm text-zinc-500 transition-colors hover:text-white"
              onClick={() => handleSidebarNavigation(onOpenSettings)}
              type="button"
            >
              <span className="material-symbols-outlined">settings</span>
              <span>Settings</span>
            </button>
            <button
              className="flex items-center gap-4 py-2 text-sm text-zinc-500 transition-colors hover:text-white"
              onClick={() => handleSidebarNavigation(onOpenSupport)}
              type="button"
            >
              <span className="material-symbols-outlined">help_outline</span>
              <span>Support</span>
            </button>
          </div>
        </div>
      </aside>

      <main className="rider-main-content pb-14 pt-24 sm:pt-28 md:ml-72 md:px-8 xl:px-12">
        <div className="mx-auto w-full max-w-[1440px] space-y-10 px-4 sm:px-0">
          <section className="rounded-2xl border border-white/5 bg-surface-container/60 px-6 py-6 backdrop-blur-xl lg:px-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="font-headline text-[11px] font-bold uppercase tracking-[0.24em] text-zinc-500">
                  Rider Finance Desk
                </p>
                <h1 className="mt-2 font-headline text-3xl font-black uppercase tracking-tight text-on-surface lg:text-4xl">
                Earnings ANDREI BITES CORNER
                </h1>
                <p className="mt-2 text-sm text-zinc-500">
                  Professional payout overview for {riderDisplayName}.
                </p>
              </div>
              <div className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-primary">
                {syncLabel}
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-2xl border border-white/5 bg-surface-container p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Total Earnings</p>
              <p className="mt-3 font-headline text-2xl font-black text-on-surface">
                {earningsLoading ? "Syncing..." : formatCurrency(totalCommissionEarnings)}
              </p>
              <p className="mt-1 text-[10px] text-zinc-500">
                Net Available: {formatCurrency(netAvailableBalance)} | Confirmed Cashouts: {formatCurrency(earningsSummary.confirmedPayoutTotal)}
              </p>
            </div>
            <div className="rounded-2xl border border-white/5 bg-surface-container p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Weekly Deliveries</p>
              <p className="mt-3 font-headline text-2xl font-black text-on-surface">{rangeDeliveriesTotal}</p>
            </div>
            <div className="rounded-2xl border border-white/5 bg-surface-container p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-500">Completion Ratio</p>
              <p className="mt-3 font-headline text-2xl font-black text-on-surface">{completionRateValue.toFixed(1)}%</p>
            </div>
          </section>

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="flex flex-col gap-6 lg:col-span-4">
            <div className="relative overflow-hidden rounded-xl border border-white/5 bg-surface-container-high p-5 sm:p-6 lg:p-8">
              <div className="-mr-16 -mt-16 absolute right-0 top-0 h-32 w-32 rounded-full bg-primary/5 blur-3xl" />
              <p className="mb-2 font-headline text-xs font-bold uppercase tracking-widest text-zinc-500">
                Available Balance
              </p>
              <h1 className="mb-8 font-headline text-4xl font-black tracking-tighter text-on-surface sm:text-5xl">
                {earningsLoading ? "Syncing..." : formatCurrency(netAvailableBalance)}
              </h1>
              <button
                className="rider-cashout-btn w-full rounded-xl bg-gradient-to-r from-[#b8121a] to-[#d51f27] py-5 font-headline text-lg font-black uppercase tracking-widest text-white shadow-xl shadow-[#b8121a]/25 transition-all hover:from-[#a90f17] hover:to-[#c51921] hover:scale-[1.02] active:scale-[0.98]"
                onClick={handleOpenCashoutModal}
                type="button"
              >
                Cash Out
              </button>
              <p className="mt-4 text-center font-body text-xs text-zinc-500">Next automatic payout: {nextPayoutLabel}</p>
              <p className="mt-2 text-center font-body text-xs text-primary">
                Cashout Deductions: {formatCurrency(earningsSummary.confirmedPayoutTotal)}
              </p>
              <p className="mt-2 text-center font-body text-[11px] text-zinc-500">{syncLabel} (auto refresh every 8s)</p>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div className="rounded-xl border border-white/5 bg-surface-container p-6">
                <span className="material-symbols-outlined mb-3 text-tertiary">package_2</span>
                <p className="font-headline text-xs uppercase tracking-widest text-zinc-500">
                  Deliveries
                </p>
                <p className="font-headline text-2xl font-black">{rangeDeliveriesTotal}</p>
              </div>
            </div>

            {earningsError ? (
              <div className="rounded-xl border border-error/40 bg-error/10 px-4 py-3 text-xs font-semibold text-error">
                {earningsError}
              </div>
            ) : null}
          </div>

            <div className="flex h-full flex-col rounded-xl border border-white/5 bg-surface-container p-5 sm:p-6 lg:col-span-8 lg:p-8">
            <div className="mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-headline text-xl font-black uppercase tracking-tight">
                  Weekly Earnings
                </h2>
                <p className="text-sm text-zinc-500">{weeklyRangeLabel}</p>
              </div>
              <div className="flex flex-col items-stretch gap-3 sm:items-end">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-[160px_160px_auto_auto]">
                  <input
                    className="rounded-lg border border-white/10 bg-surface-container-highest px-3 py-2 text-xs text-on-surface focus:border-primary focus:outline-none"
                    onChange={(event) => setCustomStartDateInput(event.target.value)}
                    type="date"
                    value={customStartDateInput}
                  />
                  <input
                    className="rounded-lg border border-white/10 bg-surface-container-highest px-3 py-2 text-xs text-on-surface focus:border-primary focus:outline-none"
                    onChange={(event) => setCustomEndDateInput(event.target.value)}
                    type="date"
                    value={customEndDateInput}
                  />
                  <button
                    className="rounded-lg border border-primary/40 bg-primary/15 px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-primary transition hover:bg-primary/20"
                    onClick={handleApplyCustomDateRange}
                    type="button"
                  >
                    Apply Range
                  </button>
                  <button
                    className="rounded-lg border border-white/10 bg-surface-container-highest px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-zinc-300 transition hover:bg-white/5"
                    onClick={handleResetToCurrentWeek}
                    type="button"
                  >
                    This Week
                  </button>
                </div>
                {dateRangeError ? (
                  <p className="text-right text-[10px] font-semibold text-error">{dateRangeError}</p>
                ) : null}
                <div className="flex gap-2">
                <button
                  className="material-symbols-outlined rounded-lg bg-surface-container-highest p-2 text-on-surface transition hover:text-primary disabled:cursor-not-allowed disabled:text-on-surface/40"
                  onClick={handleMoveRangeBack}
                  type="button"
                >
                  chevron_left
                </button>
                <button
                  className="material-symbols-outlined rounded-lg bg-surface-container-highest p-2 text-on-surface transition hover:text-primary disabled:cursor-not-allowed disabled:text-on-surface/40"
                  disabled={isForwardDisabled}
                  onClick={handleMoveRangeForward}
                  type="button"
                >
                  chevron_right
                </button>
                </div>
              </div>
            </div>

            <div className="flex h-64 flex-grow items-end justify-between gap-2 sm:gap-4">
              {weeklyBarsForChart.map((entry, index) => (
                <div className="flex flex-1 flex-col items-center gap-3" key={`${entry.day}-${index}`}>
                  <div className="group relative h-40 w-full rounded-t-lg bg-surface-container-highest">
                    <div
                      className={`absolute bottom-0 w-full rounded-t-lg transition-all ${
                        entry.highlighted
                          ? "bg-zinc-600 shadow-lg shadow-zinc-500/30 group-hover:bg-zinc-500 group-hover:opacity-100"
                          : "bg-zinc-500 group-hover:bg-zinc-400"
                      }`}
                      style={{ height: `${entry.heightPercent}%` }}
                    />
                  </div>
                  <span
                    className={`font-headline text-xs font-bold ${
                      entry.highlighted ? "text-zinc-700" : "text-zinc-500"
                    }`}
                  >
                    {entry.day}
                  </span>
                  <span className="text-[10px] text-zinc-500">
                    {formatCurrency(entry.amount)}
                  </span>
                </div>
              ))}
            </div>
            </div>
          </div>

          <section>
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h3 className="font-headline text-2xl font-black uppercase tracking-tighter">
                Recent Payouts
              </h3>
              <p className="font-body text-sm text-zinc-500">
                Cashout requests from rider_payouts table
              </p>
            </div>
            <button
              className="border-b-2 border-primary/20 pb-1 font-headline text-xs font-bold uppercase tracking-widest text-primary/80"
              disabled
              type="button"
            >
              Live Sync Enabled
            </button>
          </div>

          <div className="rider-mobile-scroll overflow-hidden rounded-xl border border-white/5 bg-surface-container">
            <table className="w-full min-w-[620px] border-collapse text-left">
              <thead>
                <tr className="bg-surface-container-highest/50">
                  <th className="px-8 py-5 font-headline text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                    Date
                  </th>
                  <th className="px-8 py-5 font-headline text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                    Transaction ID
                  </th>
                  <th className="px-8 py-5 font-headline text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                    Payout Status
                  </th>
                  <th className="px-8 py-5 text-right font-headline text-[10px] uppercase tracking-[0.2em] text-zinc-400">
                    Total Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {recentPayoutRows.length > 0 ? (
                  paginatedRecentPayoutRows.map((row) => {
                    const rowDate = formatDateAndTime(row.requestedAt);
                    const statusTone = resolvePayoutStatusTone(row.payoutStatus);
                    const transactionId = String(row.referenceNo ?? "").trim() || String(row.id ?? "-");

                    return (
                      <tr className="transition-colors hover:bg-white/5" key={transactionId}>
                        <td className="px-8 py-6">
                          <p className="font-headline text-sm font-bold">{rowDate.date}</p>
                          <p className="font-body text-xs text-zinc-500">{rowDate.time}</p>
                        </td>
                        <td className="px-8 py-6 font-body text-sm text-zinc-300">
                          {transactionId}
                        </td>
                        <td className="px-8 py-6">
                          <span className={`inline-flex items-center rounded-full px-2.5 py-1 font-headline text-[10px] font-bold uppercase tracking-wider ${statusTone.badgeClass}`}>
                            <span className={`mr-2 h-1.5 w-1.5 rounded-full ${statusTone.dotClass}`} />
                            {formatPayoutStatusLabel(row.payoutStatus)}
                          </span>
                        </td>
                        <td className="px-8 py-6 text-right font-headline text-lg font-black">
                          {formatCurrency(row.totalAmount)}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td className="px-8 py-8 text-sm text-zinc-500" colSpan="4">
                      No payout requests yet. Rider cashouts will appear here automatically.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-white/5 bg-surface-container-high/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-zinc-400">
              Showing {recentPayoutStart}-{recentPayoutEnd} of {recentPayoutRows.length} payouts
            </p>
            <div className="flex items-center gap-2">
              <button
                className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={recentPayoutRows.length === 0 || recentPayoutsPage <= 1}
                onClick={() => setRecentPayoutsPage((page) => Math.max(1, page - 1))}
                type="button"
              >
                Previous
              </button>
              <span className="min-w-[84px] text-center text-xs font-semibold text-zinc-400">
                Page {recentPayoutsPage} / {recentPayoutsTotalPages}
              </span>
              <button
                className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={recentPayoutRows.length === 0 || recentPayoutsPage >= recentPayoutsTotalPages}
                onClick={() => setRecentPayoutsPage((page) => Math.min(recentPayoutsTotalPages, page + 1))}
                type="button"
              >
                Next
              </button>
            </div>
          </div>
          </section>

          <section>
            <div className="relative overflow-hidden rounded-2xl border border-white/5 bg-surface-container-high/40 p-5 backdrop-blur-xl sm:p-8">
            <div className="-right-24 -top-24 absolute h-64 w-64 rounded-full bg-primary-container/10 blur-3xl" />
            <h3 className="mb-8 font-headline text-lg font-black uppercase tracking-tight">
              This Week&apos;s Breakdown
            </h3>
            <div className="grid grid-cols-1 gap-12 md:grid-cols-3">
              <div>
                <p className="mb-4 font-headline text-xs uppercase tracking-widest text-zinc-500">
                  Order Commissions
                </p>
                <div className="flex items-center gap-4">
                  <div className="h-2 flex-grow overflow-hidden rounded-full bg-surface-container-highest">
                    <div
                      className="h-full bg-on-surface-variant"
                      style={{
                        width:
                          earningsSummary.totalCommission > 0
                            ? `${Math.max(8, Math.round((weeklyCommissionTotal / earningsSummary.totalCommission) * 100))}%`
                            : "8%",
                      }}
                    />
                  </div>
                  <span className="font-headline text-sm font-bold">{formatCurrency(weeklyCommissionTotal)}</span>
                </div>
              </div>
              <div>
                <p className="mb-4 font-headline text-xs uppercase tracking-widest text-zinc-500">
                  Successful Deliveries
                </p>
                <div className="flex items-center gap-4">
                  <div className="h-2 flex-grow overflow-hidden rounded-full bg-surface-container-highest">
                    <div className="h-full bg-primary" style={{ width: `${deliveriesProgress}%` }} />
                  </div>
                  <span className="font-headline text-sm font-bold">{rangeDeliveriesTotal}</span>
                </div>
              </div>
              <div>
                <p className="mb-4 font-headline text-xs uppercase tracking-widest text-zinc-500">
                  Avg Per Delivery
                </p>
                <div className="flex items-center gap-4">
                  <div className="h-2 flex-grow overflow-hidden rounded-full bg-surface-container-highest">
                    <div className="h-full bg-tertiary" style={{ width: `${averageProgress}%` }} />
                  </div>
                  <span className="font-headline text-sm font-bold">{formatCurrency(averageCommissionPerDelivery)}</span>
                </div>
              </div>
            </div>
            </div>
          </section>
        </div>
      </main>

      {isCashoutModalOpen ? (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 p-4 sm:p-6" role="dialog" aria-modal="true">
          <div className="rider-cashout-solid-text w-full max-w-2xl overflow-hidden rounded-3xl border border-outline-variant bg-surface-container-lowest shadow-2xl">
            <div className="border-b border-outline-variant px-5 py-5 sm:px-8 sm:py-7">
              <h3 className="font-headline text-3xl font-black uppercase italic tracking-tighter text-on-surface sm:text-5xl">
                Cash Out Earnings
              </h3>
              <p className="mt-2 text-sm text-on-surface-variant">
                Transfer your kinetic rewards to your registered bank account.
              </p>
            </div>

            <div className="space-y-6 px-5 py-5 sm:space-y-7 sm:px-8 sm:py-7">
              <div className="flex items-center justify-between rounded-2xl border border-outline-variant bg-surface-container p-4 sm:p-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">Max Available Balance</p>
                  <p className="mt-2 font-headline text-3xl font-black italic text-on-surface sm:text-5xl">
                    {earningsLoading ? "Syncing..." : formatCurrency(earningsSummary.availableBalance)}
                  </p>
                </div>
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-error text-white shadow-lg">
                  <span className="material-symbols-outlined">account_balance_wallet</span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="ml-1 block text-xs font-bold uppercase tracking-[0.22em] text-on-surface">
                  Bank Name Registered
                </label>
                <div className="relative">
                  <input
                    className="w-full rounded-xl border border-outline-variant bg-surface px-4 py-4 pr-12 text-base text-on-surface outline-none transition focus:border-error"
                    onChange={(event) => setCashoutBankName(event.target.value)}
                    placeholder="Enter bank name"
                    type="text"
                    value={cashoutBankName}
                  />
                  <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant">
                    account_balance
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="ml-1 block text-xs font-bold uppercase tracking-[0.22em] text-on-surface">
                  Bank Account No.
                </label>
                <div className="relative">
                  <input
                    className="w-full rounded-xl border border-outline-variant bg-surface px-4 py-4 pr-12 text-base text-on-surface outline-none transition focus:border-error"
                    onChange={(event) => setCashoutBankAccountNo(event.target.value)}
                    placeholder="Enter bank account number"
                    type="text"
                    value={cashoutBankAccountNo}
                  />
                  <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant">
                    credit_card
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="ml-1 block text-xs font-bold uppercase tracking-[0.22em] text-on-surface">
                  Total Cash Out Amount
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-black text-on-surface">PHP</span>
                  <input
                    className="w-full rounded-xl border border-outline-variant bg-surface px-16 py-5 text-3xl font-black text-on-surface outline-none transition focus:border-error"
                    onChange={(event) => setCashoutAmount(event.target.value)}
                    placeholder="0.00"
                    type="number"
                    value={cashoutAmount}
                  />
                  <button
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-black uppercase tracking-widest text-error transition hover:opacity-80"
                    disabled={earningsLoading || cashoutSubmitting}
                    onClick={handleSetCashoutMax}
                    type="button"
                  >
                    Max
                  </button>
                </div>
                <p className="ml-1 text-[11px] font-semibold italic text-on-surface-variant">
                  Processing fee: PHP 1.50 applies to instant transfers.
                </p>
                {cashoutError ? (
                  <p className="ml-1 text-[11px] font-semibold text-error">{cashoutError}</p>
                ) : null}
                {cashoutSuccess ? (
                  <p className="ml-1 text-[11px] font-semibold text-tertiary">{cashoutSuccess}</p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 px-5 pb-5 sm:grid-cols-3 sm:px-8 sm:pb-8">
              <button
                className="rider-cashout-cancel-btn rounded-xl border border-outline-variant bg-surface py-4 text-base font-black uppercase tracking-widest text-on-surface transition hover:bg-surface-container"
                disabled={cashoutSubmitting}
                onClick={handleCloseCashoutModal}
                type="button"
              >
                Cancel
              </button>
              <button
                className="rider-confirm-transfer-btn rider-solid-white-btn col-span-1 rounded-xl bg-error py-4 text-base font-black uppercase tracking-widest text-white transition hover:bg-error/90 disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2"
                disabled={cashoutSubmitting || earningsLoading}
                onClick={handleConfirmCashout}
                type="button"
              >
                {cashoutSubmitting ? "Submitting..." : "Confirm Transfer"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {isCashoutReviewModalOpen ? (
        <div className="fixed inset-0 z-[125] flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-3xl border border-outline-variant bg-surface-container-lowest p-7 text-center shadow-2xl">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-error text-white">
              <span className="material-symbols-outlined">check</span>
            </div>
            <p className="font-headline text-2xl font-black uppercase tracking-tight text-on-surface">
              Transfer Submitted
            </p>
            <p className="mt-2 text-sm text-on-surface-variant">
              Your transfer request is now under review.
            </p>
            <button
              className="rider-solid-white-btn mt-6 w-full rounded-xl bg-error py-3 text-sm font-black uppercase tracking-widest text-white transition hover:bg-error/90"
              onClick={handleCloseCashoutReviewModal}
              type="button"
            >
              Okay
            </button>
          </div>
        </div>
      ) : null}

      <div className="fixed bottom-5 right-5 z-50 md:hidden">
        <button
          className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-container text-white shadow-2xl transition-transform hover:scale-110 active:scale-95"
          type="button"
        >
          <span
            className="material-symbols-outlined text-3xl"
            style={{ fontVariationSettings: '"FILL" 1' }}
          >
            add
          </span>
        </button>
      </div>
    </div>
  );
}

export default RiderDeskEarnings;
