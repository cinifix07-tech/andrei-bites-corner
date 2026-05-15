import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchRecentOrders } from "../createClient.js";

const incomingSeenStorageKey = "abc_cashier_incoming_seen_v1";

function parseNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  const parsed = Number(String(value ?? "").replace(/[^\d.-]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatCurrency(value) {
  const normalized = parseNumber(value);
  return `₱${normalized.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function readFirstText(...values) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return "";
}

function resolveTimestamp(rawOrder) {
  const timestamp = new Date(rawOrder?.created_at ?? rawOrder?.order_date ?? rawOrder?.updated_at ?? "").getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function formatTimeLabel(timestamp) {
  if (!timestamp) {
    return "No timestamp";
  }

  return new Date(timestamp).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function resolveStatusKey(rawOrder) {
  const normalizedStatus = readFirstText(
    rawOrder?.status,
    rawOrder?.order_status,
    rawOrder?.rider_status,
    rawOrder?.payment_status,
  )
    .toLowerCase()
    .replace(/[_-]+/g, " ");

  if (/(completed|delivered|served|paid|done|closed)/.test(normalizedStatus)) {
    return "completed";
  }

  if (/(delivery|dispatch|transit|on the way|out for)/.test(normalizedStatus)) {
    return "on_delivery";
  }

  if (/(preparing|processing|accepted|cooking|in progress|ready)/.test(normalizedStatus)) {
    return "preparing";
  }

  return "new";
}

function resolveOrderTypeKey(rawOrder) {
  const normalizedType = readFirstText(
    rawOrder?.order_type,
    rawOrder?.service_type,
    rawOrder?.fulfillment_type,
    rawOrder?.channel,
  )
    .toLowerCase()
    .replace(/[_-]+/g, " ");

  if (/(delivery|ship|rider)/.test(normalizedType)) {
    return "delivery";
  }

  if (/(dine in|dinein|table)/.test(normalizedType)) {
    return "dine_in";
  }

  if (/(takeaway|take away|pickup|pick up)/.test(normalizedType)) {
    return "takeaway";
  }

  return "delivery";
}

function resolvePersistedOrderId(rawOrder) {
  const candidates = [rawOrder?.order_id, rawOrder?.id];

  for (const candidate of candidates) {
    if (candidate === null || candidate === undefined || candidate === "") {
      continue;
    }

    const numericCandidate = Number(candidate);

    if (Number.isFinite(numericCandidate) && numericCandidate > 0) {
      return numericCandidate;
    }

    const textCandidate = String(candidate).trim();
    if (textCandidate) {
      return textCandidate;
    }
  }

  return null;
}

function resolveOrderSource(rawOrder, orderTypeKey) {
  const normalizedSource = readFirstText(
    rawOrder?.source,
    rawOrder?.channel,
    rawOrder?.order_origin,
    rawOrder?.origin,
    rawOrder?.platform,
    rawOrder?.app_source,
  )
    .toLowerCase()
    .replace(/[_-]+/g, " ");

  if (/(cashier|pos|counter|walk in|walkin|desk)/.test(normalizedSource)) {
    return {
      key: "cashier",
      label: "Cashier POS",
    };
  }

  if (
    orderTypeKey === "delivery" ||
    /(online|mobile|website|web|app|delivery|rider|grab|foodpanda)/.test(normalizedSource)
  ) {
    return {
      key: "online",
      label: "Online",
    };
  }

  if (/(customer|guest|member|client|user)/.test(normalizedSource)) {
    return {
      key: "customer",
      label: "Customer",
    };
  }

  return {
    key: "customer",
    label: "Customer",
  };
}

function resolveItemsSummary(rawOrder) {
  const candidate = readFirstText(
    rawOrder?.items,
    rawOrder?.order_items,
    rawOrder?.menu_names,
    rawOrder?.item_names,
    rawOrder?.menu_name,
    rawOrder?.item_name,
  );

  if (!candidate) {
    return "No items listed";
  }

  return candidate.length > 120 ? `${candidate.slice(0, 117)}...` : candidate;
}

function resolveCashierScope() {
  if (typeof window === "undefined") {
    return {
      idSet: new Set(),
      normalizedName: "",
    };
  }

  try {
    const rawUser = localStorage.getItem("abc_cashier_user");
    const parsedUser = rawUser ? JSON.parse(rawUser) : null;
    const idCandidates = [
      parsedUser?.user_id,
      parsedUser?.id,
      parsedUser?.cashier_id,
      parsedUser?.cashierId,
    ]
      .map((value) => String(value ?? "").trim())
      .filter(Boolean);

    const displayName =
      [parsedUser?.first_name, parsedUser?.last_name].filter(Boolean).join(" ").trim() ||
      parsedUser?.name ||
      parsedUser?.full_name ||
      parsedUser?.employee_code ||
      parsedUser?.email ||
      "";

    return {
      idSet: new Set(idCandidates),
      normalizedName: String(displayName).trim().toLowerCase(),
    };
  } catch {
    return {
      idSet: new Set(),
      normalizedName: "",
    };
  }
}

function belongsToCashier(rawOrder, orderTypeKey, cashierScope) {
  if (orderTypeKey === "delivery") {
    return true;
  }

  const rowCashierIds = [
    rawOrder?.cashier_id,
    rawOrder?.cashier_user_id,
    rawOrder?.processed_by_id,
    rawOrder?.created_by,
    rawOrder?.staff_id,
  ]
    .map((value) => String(value ?? "").trim())
    .filter(Boolean);

  const rowCashierName = readFirstText(
    rawOrder?.cashier_name,
    rawOrder?.processed_by,
    rawOrder?.staff_name,
  ).toLowerCase();

  const hasCashierIdentity = rowCashierIds.length > 0 || Boolean(rowCashierName);

  if (cashierScope.idSet.size === 0 && !cashierScope.normalizedName) {
    return true;
  }

  if (rowCashierIds.some((id) => cashierScope.idSet.has(id))) {
    return true;
  }

  if (rowCashierName && cashierScope.normalizedName && rowCashierName === cashierScope.normalizedName) {
    return true;
  }

  return !hasCashierIdentity;
}

function normalizeIncomingOrder(rawOrder, index) {
  const timestamp = resolveTimestamp(rawOrder);
  const orderTypeKey = resolveOrderTypeKey(rawOrder);
  const source = resolveOrderSource(rawOrder, orderTypeKey);
  const orderReferenceValue = readFirstText(
    rawOrder?.order_id_custom,
    rawOrder?.order_reference,
    rawOrder?.reference,
    String(rawOrder?.order_id ?? ""),
    String(rawOrder?.id ?? ""),
  );
  const displayId = orderReferenceValue
    ? orderReferenceValue.startsWith("#")
      ? orderReferenceValue
      : `#${orderReferenceValue}`
    : `#ROW-${index + 1}`;

  const channelLabel =
    orderTypeKey === "delivery"
      ? "Online Delivery"
      : source.key === "cashier"
        ? "Cashier POS"
        : source.key === "online"
          ? "Online Order"
          : "Customer Order";

  return {
    id: `${displayId}-${timestamp || index}`,
    identity: String(resolvePersistedOrderId(rawOrder) ?? displayId),
    displayId,
    timeLabel: formatTimeLabel(timestamp),
    timestamp,
    customerName:
      readFirstText(
        rawOrder?.customer_name,
        rawOrder?.customer?.name,
        rawOrder?.customers?.name,
        rawOrder?.user?.name,
        rawOrder?.users?.name,
        rawOrder?.customer_email,
        rawOrder?.email,
      ) || "Walk-in Customer",
    itemsSummary: resolveItemsSummary(rawOrder),
    totalAmount: parseNumber(rawOrder?.total_amount ?? 0),
    channelLabel,
    sourceKey: source.key,
    statusKey: resolveStatusKey(rawOrder),
    orderTypeKey,
    rawOrder,
  };
}

function isIncomingOnlineOrCustomerOrder(order) {
  if (!order) {
    return false;
  }

  const isIncomingSource = order.sourceKey === "online" || order.sourceKey === "customer";
  return isIncomingSource && order.statusKey === "new";
}

function readSeenIncomingOrderSet() {
  if (typeof window === "undefined") {
    return new Set();
  }

  try {
    const rawValue = localStorage.getItem(incomingSeenStorageKey);
    const parsedValue = rawValue ? JSON.parse(rawValue) : [];

    return new Set(Array.isArray(parsedValue) ? parsedValue.map((value) => String(value)) : []);
  } catch {
    return new Set();
  }
}

function persistSeenIncomingOrderSet(seenOrderSet) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const values = Array.from(seenOrderSet).slice(-600);
    localStorage.setItem(incomingSeenStorageKey, JSON.stringify(values));
  } catch {
    // Ignore storage issues and continue with in-memory state.
  }
}

function CashierNotificationsModal({ onNavigateOrders }) {
  const [incomingOrders, setIncomingOrders] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const isFetchingRef = useRef(false);
  const hasHydratedRef = useRef(false);
  const knownIncomingIdsRef = useRef(readSeenIncomingOrderSet());
  const cashierScope = useMemo(() => resolveCashierScope(), []);

  const loadIncomingOrders = useCallback(async () => {
    if (isFetchingRef.current) {
      return;
    }

    isFetchingRef.current = true;

    try {
      const { orders, error } = await fetchRecentOrders(250, 0);

      if (error) {
        return;
      }

      const normalizedOrders = (Array.isArray(orders) ? orders : [])
        .map((rawOrder, index) => normalizeIncomingOrder(rawOrder, index))
        .filter((order) => belongsToCashier(order.rawOrder, order.orderTypeKey, cashierScope));

      const incomingCandidateOrders = normalizedOrders.filter((order) => isIncomingOnlineOrCustomerOrder(order));

      if (hasHydratedRef.current) {
        const newlyIncomingOrders = incomingCandidateOrders.filter(
          (order) => !knownIncomingIdsRef.current.has(order.identity),
        );

        if (newlyIncomingOrders.length > 0) {
          setIncomingOrders((currentOrders) => {
            const mergedByIdentity = new Map(
              (Array.isArray(currentOrders) ? currentOrders : []).map((order) => [order.identity, order]),
            );

            newlyIncomingOrders.forEach((order) => {
              mergedByIdentity.set(order.identity, order);
            });

            return Array.from(mergedByIdentity.values())
              .sort((first, second) => second.timestamp - first.timestamp)
              .slice(0, 8);
          });
          setIsModalOpen(true);
        }
      }

      incomingCandidateOrders.forEach((order) => {
        knownIncomingIdsRef.current.add(order.identity);
      });
      persistSeenIncomingOrderSet(knownIncomingIdsRef.current);
      hasHydratedRef.current = true;
    } finally {
      isFetchingRef.current = false;
    }
  }, [cashierScope]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadIncomingOrders();
    }, 0);

    return () => {
      clearTimeout(timer);
    };
  }, [loadIncomingOrders]);

  useEffect(() => {
    const poller = setInterval(() => {
      void loadIncomingOrders();
    }, 12000);

    return () => {
      clearInterval(poller);
    };
  }, [loadIncomingOrders]);

  const hasIncomingIndicator = incomingOrders.length > 0;

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setIncomingOrders([]);
  }, []);

  const handleViewOrders = useCallback(() => {
    setIsModalOpen(false);
    setIncomingOrders([]);
    onNavigateOrders?.();
  }, [onNavigateOrders]);

  return (
    <>
      <button
        aria-label="Open cashier notifications"
        className="fixed right-4 top-4 z-[72] flex h-11 w-11 items-center justify-center rounded-full border border-outline-variant/25 bg-surface-container text-on-surface-variant shadow-xl transition-colors hover:text-primary lg:right-6 lg:top-5"
        onClick={() => {
          setIsModalOpen(true);
        }}
        type="button"
      >
        <span className="material-symbols-outlined">notifications</span>
        <span
          className={`absolute right-2 top-2 h-2 w-2 rounded-full ${
            hasIncomingIndicator ? "bg-primary animate-pulse" : "bg-outline-variant"
          }`}
        />
      </button>

      {isModalOpen ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={handleCloseModal}
          role="presentation"
        >
          <section
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-outline-variant/20 bg-surface shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="border-b border-outline-variant/20 bg-surface-container px-5 py-4 sm:px-6 sm:py-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">Notifications</p>
                  <h3 className="mt-1 font-headline text-xl font-black tracking-tight text-on-surface sm:text-2xl">
                    Incoming Online / Customer Orders
                  </h3>
                  <p className="mt-2 text-xs text-on-surface-variant">
                    {incomingOrders.length > 0
                      ? `${incomingOrders.length} new order${incomingOrders.length === 1 ? "" : "s"} waiting for cashier action.`
                      : "No new incoming orders right now."}
                  </p>
                </div>
                <button
                  className="rounded-lg bg-surface-container-high p-2 text-on-surface-variant transition-colors hover:text-on-surface"
                  onClick={handleCloseModal}
                  type="button"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              </div>
            </header>

            <div className="max-h-[55vh] space-y-3 overflow-y-auto px-5 py-4 sm:px-6">
              {incomingOrders.length > 0 ? (
                incomingOrders.map((order) => (
                  <article
                    className="rounded-xl border border-outline-variant/15 bg-surface-container-high/40 p-4"
                    key={`incoming-alert-${order.identity}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-headline text-base font-bold text-on-surface">{order.displayId}</p>
                        <p className="text-xs text-on-surface-variant">{order.timeLabel}</p>
                      </div>
                      <span className="rounded-full bg-primary-container/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                        {order.channelLabel}
                      </span>
                    </div>
                    <p className="mt-3 text-sm font-semibold text-on-surface">{order.customerName}</p>
                    <p className="mt-1 line-clamp-2 text-sm text-on-surface-variant">{order.itemsSummary}</p>
                    <div className="mt-3 flex items-center justify-between">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-primary">New Order</p>
                      <p className="font-headline text-base font-bold text-on-surface">
                        {formatCurrency(order.totalAmount)}
                      </p>
                    </div>
                  </article>
                ))
              ) : (
                <div className="rounded-xl border border-outline-variant/15 bg-surface-container-high/40 p-5 text-center text-sm text-on-surface-variant">
                  You are all caught up. New online and customer orders will appear here.
                </div>
              )}
            </div>

            <footer className="flex flex-col gap-3 border-t border-outline-variant/20 bg-surface-container px-5 py-4 sm:flex-row sm:justify-end sm:px-6 sm:py-5">
              <button
                className="rounded-xl bg-surface-container-high px-5 py-3 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-highest"
                onClick={handleCloseModal}
                type="button"
              >
                Close
              </button>
              <button
                className="kinetic-gradient rounded-xl px-5 py-3 text-xs font-black uppercase tracking-widest text-white"
                onClick={handleViewOrders}
                type="button"
              >
                View Orders
              </button>
            </footer>
          </section>
        </div>
      ) : null}
    </>
  );
}

export default CashierNotificationsModal;
