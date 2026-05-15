import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchRiderAssignedOrders } from "../createClient.js";

const SEEN_ORDERS_STORAGE_PREFIX = "andrei_bites_rider_seen_orders_v1_";
const POLL_INTERVAL_MS = 7000;
const TERMINAL_STATUSES = new Set(["cancelled", "canceled", "declined", "completed", "delivered"]);

const normalizeStatus = (value) => String(value ?? "").trim().toLowerCase();

const normalizeOrderAmount = (rawAmount) => {
  const parsedAmount = Number(rawAmount);
  if (!Number.isFinite(parsedAmount)) {
    return 0;
  }

  return parsedAmount;
};

const formatMoney = (value) => `PHP ${normalizeOrderAmount(value).toFixed(2)}`;

const readFirstText = (...candidates) => {
  for (const candidate of candidates) {
    if (typeof candidate === "string") {
      const trimmed = candidate.trim();
      if (trimmed) {
        return trimmed;
      }
      continue;
    }

    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      return String(candidate);
    }
  }

  return "";
};

const getOrderIdentity = (order) => {
  const key = readFirstText(
    order?.order_id_custom,
    order?.order_id,
    order?.id,
    order?.reference_number,
    order?.transaction_id,
  );

  return key || "";
};

const getStorageKey = (riderId) => `${SEEN_ORDERS_STORAGE_PREFIX}${String(riderId ?? "")}`;

const loadSeenOrderIds = (riderId) => {
  if (!riderId || riderId === "N/A" || typeof window === "undefined") {
    return new Set();
  }

  try {
    const raw = window.localStorage.getItem(getStorageKey(riderId));
    if (!raw) {
      return new Set();
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return new Set();
    }

    return new Set(parsed.map((value) => String(value)));
  } catch {
    return new Set();
  }
};

const saveSeenOrderIds = (riderId, seenIds) => {
  if (!riderId || riderId === "N/A" || typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(getStorageKey(riderId), JSON.stringify(Array.from(seenIds)));
  } catch {
    // no-op: ignore localStorage failures
  }
};

const isActiveOrder = (order) => !TERMINAL_STATUSES.has(normalizeStatus(order?.status));

const formatSyncTime = (value) => {
  const parsed = new Date(value ?? "");
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return parsed.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

function RiderLiveOrderNotifications({
  riderId,
  buttonClassName = "p-2 text-zinc-400 transition-colors hover:text-white",
  iconClassName = "material-symbols-outlined",
  onViewOrders,
}) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeOrders, setActiveOrders] = useState([]);
  const [latestIncomingOrder, setLatestIncomingOrder] = useState(null);
  const [isIncomingModalOpen, setIsIncomingModalOpen] = useState(false);
  const [isCenterModalOpen, setIsCenterModalOpen] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState("");

  const seenOrderIdsRef = useRef(new Set());
  const initializedRef = useRef(false);

  useEffect(() => {
    seenOrderIdsRef.current = loadSeenOrderIds(riderId);
    initializedRef.current = false;
    setUnreadCount(0);
    setActiveOrders([]);
    setLatestIncomingOrder(null);
    setIsIncomingModalOpen(false);
    setIsCenterModalOpen(false);
  }, [riderId]);

  const syncOrders = useCallback(async () => {
    if (!riderId || riderId === "N/A") {
      return;
    }

    const { orders, error } = await fetchRiderAssignedOrders(riderId);
    if (error) {
      return;
    }

    const normalizedOrders = Array.isArray(orders) ? orders.filter(Boolean) : [];
    const liveOrders = normalizedOrders.filter(isActiveOrder);

    setActiveOrders(liveOrders);
    setLastSyncedAt(new Date().toISOString());

    const liveOrderIds = liveOrders
      .map((order) => getOrderIdentity(order))
      .filter((value) => value.length > 0);

    if (!initializedRef.current) {
      if (seenOrderIdsRef.current.size === 0) {
        liveOrderIds.forEach((id) => {
          seenOrderIdsRef.current.add(id);
        });

        saveSeenOrderIds(riderId, seenOrderIdsRef.current);
      }

      initializedRef.current = true;
      return;
    }

    const incomingOrders = liveOrders.filter((order) => {
      const identity = getOrderIdentity(order);
      return identity && !seenOrderIdsRef.current.has(identity);
    });

    if (incomingOrders.length < 1) {
      return;
    }

    incomingOrders.forEach((order) => {
      const identity = getOrderIdentity(order);
      if (identity) {
        seenOrderIdsRef.current.add(identity);
      }
    });

    saveSeenOrderIds(riderId, seenOrderIdsRef.current);
    setLatestIncomingOrder(incomingOrders[0]);
    setUnreadCount((previous) => previous + incomingOrders.length);
    setIsIncomingModalOpen(true);
  }, [riderId]);

  useEffect(() => {
    let isMounted = true;

    const runSync = async () => {
      if (!isMounted) {
        return;
      }
      await syncOrders();
    };

    runSync();
    const timer = window.setInterval(runSync, POLL_INTERVAL_MS);

    return () => {
      isMounted = false;
      window.clearInterval(timer);
    };
  }, [syncOrders]);

  const activeOrderCount = activeOrders.length;
  const syncLabel = useMemo(() => {
    const formatted = formatSyncTime(lastSyncedAt);
    return formatted ? `Live synced ${formatted}` : "Waiting for live sync...";
  }, [lastSyncedAt]);

  const incomingTitle = readFirstText(
    latestIncomingOrder?.customer_name,
    latestIncomingOrder?.reference_number,
    latestIncomingOrder?.order_id_custom,
    latestIncomingOrder?.order_id,
    "New incoming order",
  );
  const incomingAddress = readFirstText(
    latestIncomingOrder?.delivery_address,
    latestIncomingOrder?.address,
    "Customer destination is being prepared",
  );

  const openCenterModal = () => {
    setUnreadCount(0);
    setIsCenterModalOpen(true);
  };

  const closeIncomingModal = () => {
    setIsIncomingModalOpen(false);
  };

  const closeCenterModal = () => {
    setIsCenterModalOpen(false);
  };

  const handleViewOrders = () => {
    setUnreadCount(0);
    setIsIncomingModalOpen(false);
    setIsCenterModalOpen(false);
    onViewOrders?.();
  };

  return (
    <>
      <div className="relative">
        <button aria-label="Open live order notifications" className={buttonClassName} onClick={openCenterModal} type="button">
          <span className={`${iconClassName} rider-notification-bell-icon`}>notifications</span>
        </button>
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-primary px-1.5 py-0.5 text-center text-[10px] font-black text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </div>

      {isIncomingModalOpen ? (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true">
          <div className="rider-notif-modal-panel w-full max-w-md rounded-3xl border border-primary/40 bg-[#322f35] p-6 shadow-2xl shadow-black/70">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold tracking-[0.22em] text-primary uppercase">Incoming Order</p>
                <h3 className="mt-1 font-headline text-2xl font-black uppercase text-white">Order Coming In</h3>
              </div>
              <span className="material-symbols-outlined text-primary">bolt</span>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-sm font-bold text-white">{incomingTitle}</p>
              <p className="mt-2 text-xs text-zinc-300">{incomingAddress}</p>
              <div className="mt-3 flex items-center justify-between text-xs text-zinc-400">
                <span>Status: {readFirstText(latestIncomingOrder?.status, "assigned")}</span>
                <span>{formatMoney(latestIncomingOrder?.total_amount ?? 0)}</span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button className="rounded-xl border border-white/10 px-4 py-3 text-xs font-bold tracking-widest text-zinc-200 uppercase transition hover:bg-white/10" onClick={closeIncomingModal} type="button">
                Dismiss
              </button>
              <button className="rounded-xl bg-gradient-to-r from-[#ba1a1a] to-[#765b00] px-4 py-3 text-xs font-black tracking-widest text-white uppercase transition hover:opacity-90" onClick={handleViewOrders} type="button">
                View Orders
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {isCenterModalOpen ? (
        <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/65 p-4" role="dialog" aria-modal="true">
          <div className="rider-notif-modal-panel w-full max-w-lg rounded-3xl border border-white/10 bg-[#322f35] p-6 shadow-2xl shadow-black/70">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold tracking-[0.22em] text-zinc-400 uppercase">Notifications</p>
                <h3 className="font-headline text-xl font-black uppercase text-white">Live Order Center</h3>
              </div>
              <button className="rounded-full p-2 text-zinc-400 transition hover:bg-white/10 hover:text-white" onClick={closeCenterModal} type="button">
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            </div>

            <div className="mb-3 flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <span className="text-xs text-zinc-300">Active assigned orders</span>
              <span className="font-headline text-lg font-black text-primary">{activeOrderCount}</span>
            </div>

            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {activeOrderCount > 0 ? (
                activeOrders.slice(0, 8).map((order) => {
                  const identity = getOrderIdentity(order);
                  const customerLabel = readFirstText(order?.customer_name, order?.reference_number, identity, "Order");
                  const addressLabel = readFirstText(order?.delivery_address, order?.address, "Destination not available");

                  return (
                    <div className="rounded-xl border border-white/10 bg-white/5 p-3" key={identity || `${customerLabel}-${addressLabel}`}>
                      <p className="text-sm font-semibold text-white">{customerLabel}</p>
                      <p className="mt-1 text-xs text-zinc-400">{addressLabel}</p>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-400">
                        <span>{readFirstText(order?.status, "assigned")}</span>
                        <span>{formatMoney(order?.total_amount ?? 0)}</span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.03] p-6 text-center text-sm text-zinc-500">
                  No incoming orders right now.
                </div>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between">
              <p className="text-[11px] text-zinc-500">{syncLabel}</p>
              <button className="rounded-lg bg-white/5 px-3 py-2 text-[10px] font-bold tracking-widest text-zinc-200 uppercase transition hover:bg-white/10" onClick={handleViewOrders} type="button">
                Open Deliveries
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

export default RiderLiveOrderNotifications;
