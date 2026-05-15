import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchMenuItemsFromSupabaseTable, fetchRecentOrders, markCashierKitchenOrderCompleted } from "../createClient.js";
import { startLoadingCap } from "../utils/loadingCap.js";
import "../staff/staff.css";
import CashierSidebar from "../staff/Sidebar.jsx";

const completedKitchenOrdersStorageKey = "abc_kitchen_completed_orders";

function parseNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  const parsed = Number(String(value ?? "").replace(/[^\d.-]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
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

function formatTimerFromTimestamp(timestamp) {
  if (!timestamp) {
    return "00:00";
  }

  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  const minutes = Math.floor(elapsedSeconds / 60);
  const seconds = elapsedSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function resolveKitchenQueueState(rawOrder) {
  const normalizedStatus = [
    rawOrder?.kitchen_status,
    rawOrder?.processing_status,
    rawOrder?.status,
    rawOrder?.order_status,
  ]
    .map((value) => String(value ?? "").trim().toLowerCase())
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .replace(/[_-]+/g, " ");

  if (/(completed|done|served|ready for pickup|ready_pickup|fulfilled)/.test(normalizedStatus)) {
    return "other";
  }

  if (/(preparing|processing|in progress|accepted)/.test(normalizedStatus)) {
    return "preparing";
  }

  if (/(new|pending|queued|waiting)/.test(normalizedStatus)) {
    return "new";
  }

  return "other";
}

function isAcceptedKitchenOrder(rawOrder) {
  if (rawOrder?.accepted_at) {
    return true;
  }

  const normalizedStatus = [
    rawOrder?.kitchen_status,
    rawOrder?.processing_status,
    rawOrder?.status,
    rawOrder?.order_status,
  ]
    .map((value) => String(value ?? "").trim().toLowerCase())
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .replace(/[_-]+/g, " ");

  return /(preparing|processing|in progress|accepted)/.test(normalizedStatus);
}

function resolveOrderTypeLabel(rawOrder) {
  const normalizedType = readFirstText(
    rawOrder?.order_type,
    rawOrder?.service_type,
    rawOrder?.fulfillment_type,
    rawOrder?.channel,
  )
    .toLowerCase()
    .replace(/[_-]+/g, " ");

  if (/(delivery|ship|rider)/.test(normalizedType)) {
    return "DELIVERY";
  }

  if (/(dine in|dinein|table)/.test(normalizedType)) {
    return "DINE IN";
  }

  if (/(takeaway|take away|pickup|pick up)/.test(normalizedType)) {
    return "TAKE OUT";
  }

  return "ORDER";
}

function resolveMenuItemNameFromRow(menuRow) {
  return readFirstText(
    menuRow?.item_name,
    menuRow?.menu_name,
    menuRow?.product_name,
    menuRow?.title,
    menuRow?.name,
  );
}

function resolveMenuItemIdFromRow(menuRow) {
  const idCandidates = [menuRow?.menu_id, menuRow?.id, menuRow?.menuId, menuRow?.product_id, menuRow?.item_id];
  for (const candidate of idCandidates) {
    const parsed = Number(candidate);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return null;
}

function toMenuIdList(value) {
  if (Array.isArray(value)) {
    return value.flatMap((entry) => toMenuIdList(entry));
  }
  if (typeof value === "number") {
    return Number.isFinite(value) && value > 0 ? [Math.floor(value)] : [];
  }
  if (typeof value !== "string") {
    return [];
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return [];
  }
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    try {
      return toMenuIdList(JSON.parse(trimmed));
    } catch {
      return [];
    }
  }
  return trimmed
    .split(",")
    .map((entry) => Number(entry.trim()))
    .filter((entry) => Number.isFinite(entry) && entry > 0)
    .map((entry) => Math.floor(entry));
}

function parseOrderItems(rawOrder, menuNameById = new Map()) {
  const fallbackSummary = readFirstText(
    rawOrder?.order_notes,
    rawOrder?.customer_notes,
    rawOrder?.notes,
    rawOrder?.items,
    rawOrder?.order_items,
  );
  const parsedJsonFields = [
    rawOrder?.order_notes,
    rawOrder?.customer_notes,
    rawOrder?.notes,
    rawOrder?.items_json,
    rawOrder?.order_items_json,
    rawOrder?.line_items_json,
    rawOrder?.menu_items_json,
  ];

  const toItemsArray = (value) => {
    if (Array.isArray(value)) {
      return value;
    }

    if (value && typeof value === "object") {
      return [value];
    }

    if (typeof value !== "string") {
      return null;
    }

    const trimmedValue = value.trim();

    if (!trimmedValue) {
      return null;
    }

    try {
      const firstPass = JSON.parse(trimmedValue);

      if (Array.isArray(firstPass)) {
        return firstPass;
      }

      if (firstPass && typeof firstPass === "object") {
        return [firstPass];
      }

      if (typeof firstPass === "string") {
        const secondPass = JSON.parse(firstPass);

        if (Array.isArray(secondPass)) {
          return secondPass;
        }

        if (secondPass && typeof secondPass === "object") {
          return [secondPass];
        }
      }
    } catch {
      return null;
    }

    return null;
  };

  for (const rawJsonField of parsedJsonFields) {
    const parsedItems = toItemsArray(rawJsonField);

    if (Array.isArray(parsedItems) && parsedItems.length > 0) {
      return parsedItems.map((item, index) => {
        const quantityValue = Math.max(
          1,
          Math.floor(parseNumber(item?.quantity ?? item?.qty ?? item?.item_qty ?? item?.count ?? 1)),
        );

        return {
          qty: `${quantityValue}x`,
          name:
            readFirstText(item?.title, item?.name, item?.menu_name, item?.item_name, item?.product_name) ||
            `Item ${index + 1}`,
          notes: [],
        };
      });
    }
  }

  const menuNamesFromColumns = readFirstText(
    rawOrder?.menu_names,
    rawOrder?.item_names,
    rawOrder?.menu_name,
    rawOrder?.item_name,
  );

  if (menuNamesFromColumns) {
    return menuNamesFromColumns
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean)
      .map((entry, index) => {
        const quantityMatch = entry.match(/x\s*(\d+)/i);
        const quantity = quantityMatch?.[1] ? Number(quantityMatch[1]) : 1;
        const itemName = entry.replace(/\s*x\s*\d+\s*$/i, "").trim() || `Item ${index + 1}`;

        return {
          qty: `${Math.max(1, Math.floor(parseNumber(quantity)))}x`,
          name: itemName,
          notes: [],
        };
      });
  }

  if (!fallbackSummary) {
    const idCandidates = [rawOrder?.menu_ids, rawOrder?.menu_id, rawOrder?.menuIds, rawOrder?.menuId];
    const menuIdList = idCandidates.flatMap((candidate) => toMenuIdList(candidate));

    if (menuIdList.length === 0) {
      return [];
    }

    const quantityById = new Map();
    menuIdList.forEach((menuId) => {
      quantityById.set(menuId, (quantityById.get(menuId) ?? 0) + 1);
    });

    return Array.from(quantityById.entries()).map(([menuId, quantity]) => ({
      qty: `${quantity}x`,
      name: menuNameById.get(menuId) || `Menu #${menuId}`,
      notes: [],
    }));
  }

  return fallbackSummary
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry, index) => {
      const quantityMatch = entry.match(/x\s*(\d+)/i);
      const quantity = quantityMatch?.[1] ? Number(quantityMatch[1]) : 1;
      const name = entry.replace(/\sx\s*\d+\s*$/i, "").trim() || `Item ${index + 1}`;

      return {
        qty: `${Math.max(1, Math.floor(parseNumber(quantity)))}x`,
        name,
        notes: [],
      };
    });
}

function resolveOrderReference(rawOrder, index) {
  const candidate = readFirstText(
    String(rawOrder?.order_id ?? ""),
    String(rawOrder?.id ?? ""),
    rawOrder?.order_id_custom,
    rawOrder?.order_reference,
    rawOrder?.reference,
  );

  if (candidate) {
    return candidate.startsWith("#") ? candidate.slice(1) : candidate;
  }

  return `ROW-${index + 1}`;
}

function resolveKitchenQueueKey(rawOrder, index) {
  const candidate = readFirstText(
    String(rawOrder?.order_id ?? ""),
    String(rawOrder?.id ?? ""),
    rawOrder?.order_id_custom,
    rawOrder?.order_reference,
    rawOrder?.reference,
  );

  return candidate || `ROW-${index + 1}`;
}

function readCompletedKitchenOrderSet() {
  if (typeof window === "undefined") {
    return new Set();
  }

  try {
    const rawValue = localStorage.getItem(completedKitchenOrdersStorageKey);
    const parsedValue = rawValue ? JSON.parse(rawValue) : [];
    return new Set(Array.isArray(parsedValue) ? parsedValue.map((value) => String(value)) : []);
  } catch {
    return new Set();
  }
}

function persistCompletedKitchenOrderSet(completedSet) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const values = Array.from(completedSet).slice(-500);
    localStorage.setItem(completedKitchenOrdersStorageKey, JSON.stringify(values));
  } catch {
    // Ignore storage issues and continue with in-memory state.
  }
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

function normalizeKitchenOrder(rawOrder, index, menuNameById = new Map()) {
  const timestamp = resolveTimestamp(rawOrder);
  const timerLabel = formatTimerFromTimestamp(timestamp);
  const elapsedMinutes = timestamp ? Math.max(0, Math.floor((Date.now() - timestamp) / 60000)) : 0;
  const isDelayed = elapsedMinutes >= 20;
  const queueKey = resolveKitchenQueueKey(rawOrder, index);
  const orderTypeLabel = resolveOrderTypeLabel(rawOrder);
  const orderNotes = readFirstText(rawOrder?.order_notes, rawOrder?.customer_notes, rawOrder?.notes);

  return {
    id: resolveOrderReference(rawOrder, index),
    queueKey,
    label: orderTypeLabel,
    isDeliveryOrder: orderTypeLabel === "DELIVERY",
    isAcceptedOrder: isAcceptedKitchenOrder(rawOrder),
    timer: timerLabel,
    state: isDelayed ? "DELAYED" : "IN PROGRESS",
    borderClass: isDelayed ? "border-error" : "border-primary",
    timerClass: isDelayed ? "text-error" : "text-primary",
    stateClass: isDelayed ? "text-error/70" : "text-on-surface-variant",
    actionLabel: "COMPLETE",
    actionClass: "gradient-primary text-white hover:brightness-110 shadow-lg",
    items: parseOrderItems(rawOrder, menuNameById),
    orderNotes,
    cardClass: "",
    timestamp,
    persistedOrderId: resolvePersistedOrderId(rawOrder),
    rawOrder,
  };
}

function CashiersKit({
  onNavigateDashboard,
  onNavigateOrders,
  onNavigateKitchen,
  onNavigateInventory,
  onOpenSettings,
  onLogout,
  onClockOut,
}) {
  const [kitchenOrders, setKitchenOrders] = useState([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [kitchenError, setKitchenError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [lastSyncLabel, setLastSyncLabel] = useState("Never");
  const [completingOrderId, setCompletingOrderId] = useState(null);
  const [completedKitchenOrderSet, setCompletedKitchenOrderSet] = useState(() => readCompletedKitchenOrderSet());
  const [menuNameById, setMenuNameById] = useState(() => new Map());
  const hasLoadedKitchenOrdersRef = useRef(false);
  const previousKitchenOrderKeysRef = useRef(new Set());
  const kitchenAudioContextRef = useRef(null);

  const playNewKitchenOrderChime = useCallback(() => {
    if (typeof window === "undefined") {
      return;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return;
    }

    try {
      if (!kitchenAudioContextRef.current) {
        kitchenAudioContextRef.current = new AudioContextClass();
      }

      const context = kitchenAudioContextRef.current;
      if (!context) {
        return;
      }

      if (context.state === "suspended") {
        void context.resume();
      }

      const now = context.currentTime;
      const tones = [880, 1174];

      tones.forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gainNode = context.createGain();

        oscillator.type = "sine";
        oscillator.frequency.value = frequency;

        const toneStart = now + index * 0.14;
        const toneEnd = toneStart + 0.18;

        gainNode.gain.setValueAtTime(0.0001, toneStart);
        gainNode.gain.exponentialRampToValueAtTime(0.14, toneStart + 0.02);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, toneEnd);

        oscillator.connect(gainNode);
        gainNode.connect(context.destination);
        oscillator.start(toneStart);
        oscillator.stop(toneEnd);
      });
    } catch {
      // Ignore audio errors (for example browser autoplay restrictions).
    }
  }, []);

  const loadMenuLookup = useCallback(async () => {
    const { items, error } = await fetchMenuItemsFromSupabaseTable();
    if (error) {
      return;
    }

    const nextMap = new Map();
    (Array.isArray(items) ? items : []).forEach((menuRow) => {
      const menuId = resolveMenuItemIdFromRow(menuRow);
      const menuName = resolveMenuItemNameFromRow(menuRow);
      if (menuId && menuName) {
        nextMap.set(menuId, menuName);
      }
    });

    if (nextMap.size > 0) {
      setMenuNameById(nextMap);
    }
  }, []);

  const loadKitchenOrders = useCallback(async () => {
    setIsLoadingOrders(true);
    setKitchenError("");
    const cancelLoadingCap = startLoadingCap(() => {
      setIsLoadingOrders(false);
    });

    try {
      const { orders, error } = await fetchRecentOrders(250, 0);

      if (error) {
        setKitchenOrders([]);
        setKitchenError(error.message || "Unable to load kitchen queue.");
        return;
      }

      const normalizedOrders = (Array.isArray(orders) ? orders : [])
        .filter((rawOrder) => resolveKitchenQueueState(rawOrder) === "preparing")
        .map((rawOrder, index) => normalizeKitchenOrder(rawOrder, index, menuNameById))
        .filter((order) => !completedKitchenOrderSet.has(order.queueKey))
        .sort((first, second) => first.timestamp - second.timestamp);

      const nextKitchenOrderKeys = new Set(
        normalizedOrders.map((order) => String(order.queueKey ?? order.id)),
      );

      if (hasLoadedKitchenOrdersRef.current) {
        let hasNewOrder = false;
        for (const queueKey of nextKitchenOrderKeys) {
          if (!previousKitchenOrderKeysRef.current.has(queueKey)) {
            hasNewOrder = true;
            break;
          }
        }

        if (hasNewOrder) {
          playNewKitchenOrderChime();
        }
      } else {
        hasLoadedKitchenOrdersRef.current = true;
      }

      previousKitchenOrderKeysRef.current = nextKitchenOrderKeys;

      setKitchenOrders(normalizedOrders);
      setLastSyncLabel(
        new Date().toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        }),
      );
    } catch (error) {
      setKitchenOrders([]);
      setKitchenError(error?.message || "Unable to load kitchen queue.");
    } finally {
      cancelLoadingCap();
      setIsLoadingOrders(false);
    }
  }, [completedKitchenOrderSet, menuNameById, playNewKitchenOrderChime]);

  useEffect(() => {
    void loadMenuLookup();
  }, [loadMenuLookup]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadKitchenOrders();
    }, 0);

    return () => {
      clearTimeout(timer);
    };
  }, [loadKitchenOrders]);

  useEffect(() => {
    const refreshTimer = setInterval(() => {
      void loadKitchenOrders();
    }, 15000);

    return () => {
      clearInterval(refreshTimer);
    };
  }, [loadKitchenOrders]);

  useEffect(() => {
    return () => {
      const context = kitchenAudioContextRef.current;
      if (context && typeof context.close === "function") {
        void context.close();
      }
      kitchenAudioContextRef.current = null;
    };
  }, []);

  const filteredKitchenOrders = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return kitchenOrders.filter((order) => {
      if (!normalizedSearch) {
        return true;
      }

      const itemNames = order.items.map((item) => item.name).join(" ");
      const searchableText = `${order.id} ${order.label} ${order.state} ${itemNames} ${order.orderNotes ?? ""}`.toLowerCase();
      return searchableText.includes(normalizedSearch);
    });
  }, [kitchenOrders, searchTerm]);

  const delayedCount = filteredKitchenOrders.filter((order) => order.state === "DELAYED").length;
  const inProgressCount = filteredKitchenOrders.filter((order) => order.state === "IN PROGRESS").length;

  const handleCompleteOrder = useCallback(
    async (order) => {
      if (!order) {
        return;
      }

      const queueKey = String(order.queueKey ?? order.id);

      // Hide immediately from kitchen queue for responsive UX.
      setKitchenOrders((currentOrders) => currentOrders.filter((currentOrder) => currentOrder.id !== order.id));
      setCompletedKitchenOrderSet((currentSet) => {
        const nextSet = new Set(currentSet);
        nextSet.add(queueKey);
        persistCompletedKitchenOrderSet(nextSet);
        return nextSet;
      });
      setKitchenError("");

      if (!order.persistedOrderId) {
        return;
      }

      setCompletingOrderId(order.id);

      try {
        const completionOptions = order.isDeliveryOrder
          ? order.isAcceptedOrder
            ? {
                updateOrderStatus: true,
                nextOrderStatus: "preparing",
              }
            : {
                updateOrderStatus: false,
              }
          : {
              updateOrderStatus: order.isAcceptedOrder,
              nextOrderStatus: order.isAcceptedOrder ? "completed" : "",
            };
        const { error } = await markCashierKitchenOrderCompleted(order.persistedOrderId, completionOptions);

        if (error) {
          setKitchenError(error.message || "Unable to complete kitchen order.");
          await loadKitchenOrders();
          return;
        }

        setLastSyncLabel(
          new Date().toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
          }),
        );
      } catch (error) {
        setKitchenError(error?.message || "Unable to complete kitchen order.");
        await loadKitchenOrders();
      } finally {
        setCompletingOrderId(null);
      }
    },
    [loadKitchenOrders],
  );

  return (
    <div className="cashier-shell flex min-h-screen bg-background font-body text-on-surface selection:bg-primary-container selection:text-on-primary-container">
      <CashierSidebar
        active="kitchen"
        onClockOut={() => (onClockOut ?? onLogout)?.()}
        onNavigateDashboard={onNavigateDashboard}
        onNavigateInventory={onNavigateInventory}
        onNavigateKitchen={onNavigateKitchen}
        onNavigateOrders={onNavigateOrders}
        onOpenSettings={onOpenSettings}
      />

      <main className="flex min-h-screen min-w-0 flex-1 flex-col overflow-hidden pb-24 lg:ml-72 lg:h-screen lg:pb-0">
        <header className="flex h-20 shrink-0 items-center justify-between border-b border-outline-variant/15 bg-surface px-4 sm:px-6 lg:px-8">
          <div className="flex max-w-xl flex-1 items-center gap-6">
            <div className="relative w-full">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">
                search
              </span>
              <input
                className="w-full rounded-full border-none bg-surface-container-lowest py-2.5 pl-12 pr-4 text-sm transition-all focus:ring-1 focus:ring-primary-container"
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search kitchen queue..."
                type="text"
                value={searchTerm}
              />
            </div>
          </div>
          <div className="flex items-center gap-3 sm:gap-6">
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase text-on-surface-variant">Last Sync</p>
              <p className="font-headline text-sm font-extrabold text-primary">{lastSyncLabel}</p>
            </div>
            <button
              className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-high disabled:opacity-50"
              disabled={isLoadingOrders}
              onClick={loadKitchenOrders}
              type="button"
            >
              <span className="material-symbols-outlined">sync</span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-x-auto overflow-y-hidden bg-surface p-4 sm:p-6">
          <div className="flex h-full items-start gap-6">
            {isLoadingOrders ? (
              <div className="flex h-full w-80 shrink-0 items-center justify-center rounded-xl border border-outline-variant/20 bg-surface-container">
                <p className="text-sm text-on-surface-variant">Loading kitchen queue...</p>
              </div>
            ) : null}

            {!isLoadingOrders && kitchenError ? (
              <div className="flex h-full w-[30rem] shrink-0 flex-col justify-center rounded-xl border border-error/30 bg-error-container/10 p-6">
                <p className="mb-4 text-sm text-error">{kitchenError}</p>
                <button
                  className="w-fit rounded-lg bg-surface-container-high px-4 py-2 text-xs font-bold uppercase tracking-wider text-on-surface"
                  onClick={loadKitchenOrders}
                  type="button"
                >
                  Retry
                </button>
              </div>
            ) : null}

            {!isLoadingOrders && !kitchenError && filteredKitchenOrders.length === 0 ? (
              <div className="flex h-full w-[30rem] shrink-0 items-center justify-center rounded-xl border border-outline-variant/20 bg-surface-container">
                <p className="text-sm text-on-surface-variant">No preparing orders in kitchen queue.</p>
              </div>
            ) : null}

            {!isLoadingOrders && !kitchenError
              ? filteredKitchenOrders.map((order) => (
                  <div
                    className={`flex h-full w-80 shrink-0 flex-col overflow-hidden rounded-xl border-l-4 bg-surface-container shadow-lg ${order.borderClass} ${order.cardClass}`}
                    key={order.id}
                  >
                    <div className="flex items-center justify-between bg-surface-container-high p-4">
                      <div>
                        <p className="font-headline text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                          Order #{order.id}
                        </p>
                        <h2 className="font-headline text-xl font-extrabold">{order.label}</h2>
                      </div>
                      <div className="text-right">
                        <p className={`font-headline text-2xl font-black ${order.timerClass}`}>{order.timer}</p>
                        <p className={`text-[10px] font-bold uppercase tracking-tighter ${order.stateClass}`}>{order.state}</p>
                      </div>
                    </div>
                    <div className="flex-1 space-y-6 overflow-y-auto p-4">
                      {order.orderNotes ? (
                        <div className="rounded-lg border border-primary/20 bg-primary/10 p-3">
                          <p className="text-[10px] font-bold uppercase tracking-widest text-primary">Chef Note</p>
                          <p className="mt-1 text-sm leading-relaxed text-on-surface">{order.orderNotes}</p>
                        </div>
                      ) : null}
                      {order.items.length > 0 ? (
                        order.items.map((item) => (
                          <div className="space-y-1" key={`${order.id}-${item.name}`}>
                            <div className="flex items-start gap-3">
                              <span className="font-headline text-xl font-bold text-primary">{item.qty}</span>
                              <span className="font-body text-lg font-semibold leading-tight">{item.name}</span>
                            </div>
                            {item.notes.length > 0 ? (
                              <div className="ml-8 space-y-1">
                                {item.notes.map((note) => (
                                  <p
                                    className={`flex items-center gap-1 text-sm font-medium ${note.className}`}
                                    key={`${order.id}-${item.name}-${note.text}`}
                                  >
                                    {note.icon ? (
                                      <span className="material-symbols-outlined text-xs">{note.icon}</span>
                                    ) : null}
                                    {note.text}
                                  </p>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-on-surface-variant">No item details provided.</p>
                      )}
                    </div>
                    <div className="border-t border-outline-variant/15 bg-surface-container-lowest p-4">
                      <button
                        className={`w-full rounded-xl py-4 font-headline text-lg font-black uppercase tracking-widest transition-all active:scale-95 ${order.actionClass}`}
                        disabled={completingOrderId === order.id}
                        onClick={() => {
                          void handleCompleteOrder(order);
                        }}
                        type="button"
                      >
                        {completingOrderId === order.id ? "COMPLETING..." : order.actionLabel}
                      </button>
                    </div>
                  </div>
                ))
              : null}
          </div>
        </div>

        <footer className="flex min-h-16 flex-col items-start justify-between gap-3 border-t border-outline-variant/15 bg-surface-container-lowest px-4 py-3 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex gap-4 sm:gap-8">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-error" />
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                {delayedCount} Delayed
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-primary" />
              <span className="font-label text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                {inProgressCount} In Progress
              </span>
            </div>
          </div>
          <div className="kinetic-glass flex items-center gap-2 rounded-full border border-outline-variant/20 px-4 py-1.5">
            <span className="material-symbols-outlined text-sm text-tertiary">bolt</span>
            <span className="font-headline text-xs font-black uppercase tracking-widest">
              Kitchen Queue: Live
            </span>
          </div>
        </footer>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-outline-variant/15 bg-surface px-2 py-2 lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
          <button
            className="flex flex-col items-center justify-center rounded-lg px-1 py-2 text-[10px] font-bold uppercase tracking-wide text-on-surface-variant"
            onClick={() => onNavigateOrders?.()}
            type="button"
          >
            <span className="material-symbols-outlined text-base">shopping_cart</span>
            Orders
          </button>
          <button
            className="flex flex-col items-center justify-center rounded-lg bg-primary-container/20 px-1 py-2 text-[10px] font-bold uppercase tracking-wide text-primary"
            onClick={() => onNavigateKitchen?.()}
            type="button"
          >
            <span className="material-symbols-outlined text-base">restaurant</span>
            Kitchen
          </button>
          <button
            className="flex flex-col items-center justify-center rounded-lg px-1 py-2 text-[10px] font-bold uppercase tracking-wide text-on-surface-variant"
            onClick={() => onNavigateInventory?.()}
            type="button"
          >
            <span className="material-symbols-outlined text-base">inventory_2</span>
            Stock
          </button>
          <button
            className="flex flex-col items-center justify-center rounded-lg px-1 py-2 text-[10px] font-bold uppercase tracking-wide text-on-surface-variant"
            onClick={() => (onClockOut ?? onLogout)?.()}
            type="button"
          >
            <span className="material-symbols-outlined text-base">logout</span>
            Logout
          </button>
        </div>
      </nav>
    </div>
  );
}

export default CashiersKit;
