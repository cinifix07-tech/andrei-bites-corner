import { useEffect, useMemo, useState } from "react";
import AdminSidebar from "./AdminSidebar.jsx";
import { supabase } from "../utils/supabase.js";

const ORDERS_TABLE = "orders";
const ORDER_ITEMS_TABLE = "order_items";
const MAX_ROWS = 200;
const ROWS_PER_PAGE = 5;
// Do not query a column named "order" via PostgREST filters because `order`
// is a reserved query keyword and can trigger parse errors like:
// "failed to parse order (eq.34)".
const ORDER_ITEM_ORDER_ID_COLUMNS = ["order_id", "orders_id", "id_order", "orderId", "id"];

const STATUS_TABS = [
  { key: "all", label: "All Orders" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
  { key: "in_progress", label: "In-Progress" },
];

const currencyFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function readField(record, candidates = []) {
  if (!record || typeof record !== "object") {
    return "";
  }

  for (const key of candidates) {
    const value = record?.[key];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return value;
    }
  }

  return "";
}

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatCurrency(value) {
  return currencyFormatter.format(toNumber(value));
}

function formatTimestampParts(value) {
  const parsedDate = value ? new Date(value) : null;
  if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
    return { date: "N/A", time: "N/A" };
  }

  return {
    date: parsedDate.toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    }),
    time: parsedDate.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }),
  };
}

function buildInitials(nameValue) {
  const name = String(nameValue ?? "").trim();
  if (!name) {
    return "NA";
  }
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((token) => token[0]?.toUpperCase() ?? "")
    .join("") || "NA";
}

function normalizeProofImageSource(value) {
  const normalized = String(value ?? "").trim();
  if (!normalized) {
    return "";
  }

  if (
    normalized.startsWith("http://") ||
    normalized.startsWith("https://") ||
    normalized.startsWith("data:image/")
  ) {
    return normalized;
  }

  if (/^[A-Za-z0-9+/=\s]+$/.test(normalized) && normalized.length > 80) {
    return `data:image/jpeg;base64,${normalized.replace(/\s+/g, "")}`;
  }

  return normalized;
}

function extractProofImages(row) {
  const fieldCandidates = [
    "proof_of_delivery",
    "proof_delivery",
    "prof_delivery",
    "prof_deliver",
    "delivery_proof",
    "delivery_proof_image",
    "proof_image",
    "proof_images",
    "proof",
    "image",
    "images",
  ];

  for (const fieldName of fieldCandidates) {
    const rawValue = row?.[fieldName];

    if (Array.isArray(rawValue)) {
      const normalizedArray = rawValue
        .map((entry) => normalizeProofImageSource(entry))
        .filter(Boolean);
      if (normalizedArray.length > 0) {
        return normalizedArray;
      }
      continue;
    }

    if (typeof rawValue === "string") {
      const trimmed = rawValue.trim();
      if (!trimmed) {
        continue;
      }

      if ((trimmed.startsWith("[") && trimmed.endsWith("]")) || (trimmed.startsWith("{") && trimmed.endsWith("}"))) {
        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed)) {
            const normalizedParsedArray = parsed
              .map((entry) => normalizeProofImageSource(entry))
              .filter(Boolean);
            if (normalizedParsedArray.length > 0) {
              return normalizedParsedArray;
            }
          } else {
            const singleParsedImage = normalizeProofImageSource(parsed?.url ?? parsed?.image ?? parsed?.proof);
            if (singleParsedImage) {
              return [singleParsedImage];
            }
          }
        } catch {
          // Continue as plain string fallback.
        }
      }

      const singleImage = normalizeProofImageSource(trimmed);
      if (singleImage) {
        return [singleImage];
      }
    }
  }

  return [];
}

async function fetchOrderItemProofImages(orderIdRaw) {
  const normalizedOrderId = normalizeOrderIdValue(orderIdRaw);
  if (!normalizedOrderId) {
    return {
      proofImages: [],
      error: null,
    };
  }

  const seenRows = new Set();
  const collectedRows = [];
  const errorMessages = [];
  const numericOrderId = Number(normalizedOrderId);
  const queryValues = [normalizedOrderId];

  if (Number.isFinite(numericOrderId) && String(numericOrderId) !== normalizedOrderId) {
    queryValues.push(numericOrderId);
  }

  for (const orderIdColumn of ORDER_ITEM_ORDER_ID_COLUMNS) {
    for (const queryValue of queryValues) {
      const { data, error } = await supabase
        .from(ORDER_ITEMS_TABLE)
        .select("*")
        .eq(orderIdColumn, queryValue)
        .limit(MAX_ROWS);

      if (error) {
        const errorText = String(error?.message ?? "").toLowerCase();
        const isMissingColumn = errorText.includes(orderIdColumn.toLowerCase()) && errorText.includes("does not exist");
        if (!isMissingColumn) {
          errorMessages.push(error.message || `Unable to query column "${orderIdColumn}".`);
        }
        continue;
      }

      const rows = Array.isArray(data) ? data : [];
      rows.forEach((row) => {
        const rowKey =
          normalizeOrderIdValue(readField(row, ["id", "order_item_id", "order_itemId"])) ||
          JSON.stringify(row);
        if (!seenRows.has(rowKey)) {
          seenRows.add(rowKey);
          collectedRows.push(row);
        }
      });
    }
  }

  return {
    proofImages: buildProofImages({}, collectedRows),
    error: errorMessages.length > 0 ? errorMessages[0] : null,
  };
}

function resolveStatusMeta(rawStatus) {
  const normalized = String(rawStatus ?? "pending").trim().toLowerCase();

  if (normalized.includes("deliver") || normalized.includes("complete") || normalized.includes("paid")) {
    return {
      label: "Delivered",
      statusKey: "delivered",
      statusClass: "bg-tertiary-container text-on-tertiary-container",
      dotClass: "bg-tertiary",
    };
  }

  if (normalized.includes("cancel") || normalized.includes("failed") || normalized.includes("reject")) {
    return {
      label: "Cancelled",
      statusKey: "cancelled",
      statusClass: "bg-error/10 text-error border border-error/30",
      dotClass: "bg-error",
    };
  }

  return {
    label: "In-Progress",
    statusKey: "in_progress",
    statusClass: "bg-primary-container/20 text-primary",
    dotClass: "bg-primary animate-pulse",
  };
}

function normalizeOrderIdValue(value) {
  if (value === null || value === undefined) {
    return "";
  }
  const normalized = String(value).trim();
  return normalized;
}

function resolveOrderIdFromRecord(record) {
  return normalizeOrderIdValue(
    readField(record, ["order_id", "orders_id", "id_order", "orderId", "order", "order_reference", "reference", "id"]),
  );
}

function resolveCustomerName(record) {
  const relationshipCustomerName = readField(record?.customer, ["full_name", "name", "first_name"]);
  const relationshipUsersName = readField(record?.users, ["full_name", "name", "first_name"]);
  return String(
    relationshipCustomerName ||
      relationshipUsersName ||
      readField(record, ["customer_name", "customer", "name", "full_name", "user_name"]) ||
      "Unknown Customer",
  ).trim();
}

function resolveOrderItemsSummary(orderRow, relatedOrderItemsRows = []) {
  const directSummary = String(
    readField(orderRow, [
      "order_notes",
      "customer_notes",
      "notes",
      "order_items",
      "items",
      "item_names",
      "menu_names",
      "menu_name",
      "item_name",
    ]) || "",
  ).trim();

  if (directSummary) {
    return directSummary;
  }

  const builtItems = [];
  let fallbackSummary = "";

  relatedOrderItemsRows.forEach((itemRow) => {
    const itemName = String(
      readField(itemRow, ["item_name", "menu_name", "product_name", "name", "title"]) || "",
    ).trim();
    const quantity = Math.max(
      1,
      Math.floor(toNumber(readField(itemRow, ["quantity", "qty", "item_qty", "count", "item_count"]) || 1)),
    );

    if (itemName) {
      builtItems.push(`${itemName} x${quantity}`);
      return;
    }

    if (!fallbackSummary) {
      fallbackSummary = String(
        readField(itemRow, ["order_items", "items", "item_names", "menu_names", "menu_name"]) || "",
      ).trim();
    }
  });

  if (builtItems.length > 0) {
    return builtItems.join(", ");
  }

  if (fallbackSummary) {
    return fallbackSummary;
  }

  return "No items summary";
}

function resolveOrderTotalAmount(orderRow, relatedOrderItemsRows = []) {
  const directTotal = toNumber(
    readField(orderRow, [
      "total_amount",
      "subtotal_amount",
      "subtotal",
      "amount",
      "delivered_total_amount",
      "grand_total",
    ]),
  );

  if (directTotal > 0) {
    return directTotal;
  }

  const summedFromItems = relatedOrderItemsRows.reduce((sum, row) => {
    const rowAmount = toNumber(
      readField(row, ["line_total", "item_total", "total_amount", "subtotal_amount", "subtotal", "amount"]),
    );
    return sum + rowAmount;
  }, 0);

  return summedFromItems;
}

function buildProofImages(orderRow, relatedOrderItemsRows = []) {
  const images = [...extractProofImages(orderRow)];
  relatedOrderItemsRows.forEach((itemRow) => {
    images.push(...extractProofImages(itemRow));
  });

  return Array.from(new Set(images.filter(Boolean)));
}

function normalizeOrderItemRow(row) {
  const orderId = resolveOrderIdFromRecord(row) || "N/A";

  const customerName = resolveCustomerName(row);

  const createdAt = readField(row, ["created_at", "order_date", "updated_at"]);
  const { date, time } = formatTimestampParts(createdAt);

  const statusSource = readField(row, ["status", "order_status", "payment_status"]);
  const statusMeta = resolveStatusMeta(statusSource);

  const totalAmount = readField(row, ["subtotal_amount", "subtotal", "total_amount", "amount", "item_total", "line_total"]);
  const summaryItems = resolveOrderItemsSummary(row, []);

  const searchText = [orderId, customerName, summaryItems, statusMeta.label, date, time]
    .map((entry) => String(entry ?? "").toLowerCase())
    .join(" ");

  return {
    id: `#${orderId.replace(/^#/, "")}`,
    orderIdRaw: orderId,
    customer: customerName,
    initials: buildInitials(customerName),
    date,
    time,
    items: summaryItems,
    total: formatCurrency(totalAmount),
    status: statusMeta.label,
    statusKey: statusMeta.statusKey,
    statusClass: statusMeta.statusClass,
    dotClass: statusMeta.dotClass,
    initialsClass: "bg-primary-container/20 text-primary",
    proofImages: buildProofImages(row, []),
    searchText,
  };
}

function normalizeOrderRow(orderRow, relatedOrderItemsRows = []) {
  const orderId = resolveOrderIdFromRecord(orderRow) || "N/A";
  const customerName = resolveCustomerName(orderRow);
  const createdAt = readField(orderRow, ["created_at", "order_date", "updated_at"]);
  const { date, time } = formatTimestampParts(createdAt);
  const statusSource = readField(orderRow, ["order_status", "status", "payment_status"]);
  const statusMeta = resolveStatusMeta(statusSource);
  const totalAmount = resolveOrderTotalAmount(orderRow, relatedOrderItemsRows);
  const summaryItems = resolveOrderItemsSummary(orderRow, relatedOrderItemsRows);

  const searchText = [orderId, customerName, summaryItems, statusMeta.label, date, time]
    .map((entry) => String(entry ?? "").toLowerCase())
    .join(" ");

  return {
    id: `#${orderId.replace(/^#/, "")}`,
    orderIdRaw: orderId,
    customer: customerName,
    initials: buildInitials(customerName),
    date,
    time,
    items: summaryItems,
    total: formatCurrency(totalAmount),
    status: statusMeta.label,
    statusKey: statusMeta.statusKey,
    statusClass: statusMeta.statusClass,
    dotClass: statusMeta.dotClass,
    initialsClass: "bg-primary-container/20 text-primary",
    proofImages: buildProofImages(orderRow, relatedOrderItemsRows),
    searchText,
  };
}

function Orders({ onLogout, onNavigate }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [loadNotice, setLoadNotice] = useState("");
  const [selectedProofOrder, setSelectedProofOrder] = useState(null);
  const [isProofModalLoading, setIsProofModalLoading] = useState(false);
  const [proofModalError, setProofModalError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isPageChanging, setIsPageChanging] = useState(false);

  const handleCloseProofModal = () => {
    setSelectedProofOrder(null);
    setProofModalError("");
    setIsProofModalLoading(false);
  };

  const handleOpenProofModal = async (order) => {
    setProofModalError("");
    setIsProofModalLoading(true);
    setSelectedProofOrder({
      ...order,
      proofImages: Array.isArray(order?.proofImages) ? order.proofImages : [],
    });

    const { proofImages, error } = await fetchOrderItemProofImages(order?.orderIdRaw);

    setSelectedProofOrder((previous) => {
      if (!previous) {
        return previous;
      }

      return {
        ...previous,
        proofImages:
          Array.isArray(proofImages) && proofImages.length > 0
            ? proofImages
            : Array.isArray(previous.proofImages)
            ? previous.proofImages
            : [],
      };
    });

    if (error) {
      setProofModalError(error);
    }

    setIsProofModalLoading(false);
  };

  useEffect(() => {
    let isMounted = true;

    const loadOrderRows = async () => {
      setIsLoading(true);
      setErrorMessage("");
      setLoadNotice("");

      const [ordersResult, orderItemsResult] = await Promise.all([
        supabase.from(ORDERS_TABLE).select("*").order("created_at", { ascending: false }).limit(MAX_ROWS),
        supabase.from(ORDER_ITEMS_TABLE).select("*").order("created_at", { ascending: false }).limit(MAX_ROWS * 4),
      ]);

      if (!isMounted) {
        return;
      }

      const ordersData = Array.isArray(ordersResult.data) ? ordersResult.data : [];
      const orderItemsData = Array.isArray(orderItemsResult.data) ? orderItemsResult.data : [];

      const orderItemsByOrderId = new Map();
      orderItemsData.forEach((row) => {
        const key = resolveOrderIdFromRecord(row);
        if (!key) {
          return;
        }
        if (!orderItemsByOrderId.has(key)) {
          orderItemsByOrderId.set(key, []);
        }
        orderItemsByOrderId.get(key).push(row);
      });

      const mappedFromOrders = ordersData.map((orderRow) => {
        const key = resolveOrderIdFromRecord(orderRow);
        const relatedRows = key ? orderItemsByOrderId.get(key) || [] : [];
        return normalizeOrderRow(orderRow, relatedRows);
      });

      if (mappedFromOrders.length > 0) {
        setOrders(mappedFromOrders);
        if (ordersResult.error && !orderItemsResult.error) {
          setLoadNotice('Loaded with fallback: "orders" had issues, using linked data from "order_items".');
        } else if (orderItemsResult.error && !ordersResult.error) {
          setLoadNotice('Loaded from "orders". Note: unable to load linked "order_items" details.');
        }
        setIsLoading(false);
        return;
      }

      if (orderItemsData.length > 0) {
        const fallbackRows = orderItemsData.map((row) => normalizeOrderItemRow(row));
        setOrders(fallbackRows);
        setLoadNotice(
          ordersResult.error?.message
            ? `${ordersResult.error.message} Showing fallback rows from "order_items".`
            : 'Showing fallback rows from "order_items".',
        );
        setIsLoading(false);
        return;
      }

      setOrders([]);
      setErrorMessage(
        ordersResult.error?.message ||
          orderItemsResult.error?.message ||
          'Unable to load "orders" and "order_items" from Supabase.',
      );
      setIsLoading(false);
    };

    loadOrderRows();
    return () => {
      isMounted = false;
    };
  }, []);

  const filteredRows = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    return orders.filter((row) => {
      if (statusFilter !== "all" && row.statusKey !== statusFilter) {
        return false;
      }
      if (!normalizedSearch) {
        return true;
      }
      return row.searchText.includes(normalizedSearch);
    });
  }, [orders, searchTerm, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / ROWS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startRowIndex = filteredRows.length > 0 ? (safeCurrentPage - 1) * ROWS_PER_PAGE : 0;
  const endRowExclusive = Math.min(startRowIndex + ROWS_PER_PAGE, filteredRows.length);
  const paginatedRows = filteredRows.slice(startRowIndex, endRowExclusive);
  const hasPreviousPage = safeCurrentPage > 1;
  const hasNextPage = safeCurrentPage < totalPages;

  const changePage = (nextPage) => {
    const normalizedPage = Math.max(1, Math.min(totalPages, nextPage));
    if (normalizedPage === safeCurrentPage || isPageChanging) {
      return;
    }

    setIsPageChanging(true);
    setCurrentPage(normalizedPage);

    window.setTimeout(() => {
      setIsPageChanging(false);
    }, 180);
  };

  return (
    <div className="admin-shell dashboard-shell flex min-h-screen bg-surface text-on-surface">
      <AdminSidebar
        activePage="orders"
        onLogout={onLogout}
        onNavigate={onNavigate}
      />

      <div className="flex-1">
        <header className="sticky top-0 z-40 flex h-20 items-center justify-between border-b border-outline-variant bg-surface px-4 sm:px-8">
          <div className="flex items-center gap-8">
            <h2 className="font-headline text-2xl font-black tracking-tighter text-on-surface uppercase">Order History</h2>
            <div className="group relative">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant transition-colors group-focus-within:text-primary">
                search
              </span>
              <input
                className="w-80 rounded-full border border-outline-variant bg-surface-container-lowest py-2.5 pl-12 pr-6 text-sm placeholder:text-on-surface-variant transition-all focus:ring-1 focus:ring-primary"
                onChange={(event) => {
                  setSearchTerm(event.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search orders, customers, or ID..."
                type="text"
                value={searchTerm}
              />
            </div>
          </div>
          <div className="h-10 w-px bg-outline-variant" />
        </header>

        <main className="flex-1 p-8">
          <div className="mx-auto max-w-7xl space-y-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="flex w-fit rounded-xl border border-outline-variant bg-surface-container-lowest p-1">
                {STATUS_TABS.map((tab) => (
                  <button
                    key={tab.key}
                    className={`rounded-lg px-6 py-2 font-label text-sm transition-colors ${
                      statusFilter === tab.key
                        ? "bg-primary font-bold text-on-primary shadow-sm"
                        : "font-medium text-on-surface-variant hover:text-on-surface"
                    }`}
                    onClick={() => {
                      setStatusFilter(tab.key);
                      setCurrentPage(1);
                    }}
                    type="button"
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
            {loadNotice ? (
              <div className="rounded-xl border border-tertiary/30 bg-tertiary-container/25 px-4 py-3 text-xs text-on-tertiary-container">
                {loadNotice}
              </div>
            ) : null}

            <div className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-inverse-surface text-on-tertiary">
                      <th className="px-6 py-6 font-headline text-xs font-black tracking-widest uppercase">Order ID</th>
                      <th className="px-6 py-6 font-headline text-xs font-black tracking-widest uppercase">Date/Time</th>
                      <th className="px-6 py-6 font-headline text-xs font-black tracking-widest uppercase">Customer Name</th>
                      <th className="px-6 py-6 font-headline text-xs font-black tracking-widest uppercase">Items Summary</th>
                      <th className="px-6 py-6 font-headline text-xs font-black tracking-widest uppercase">Total</th>
                      <th className="px-6 py-6 text-center font-headline text-xs font-black tracking-widest uppercase">Status</th>
                      <th className="px-6 py-6 text-right font-headline text-xs font-black tracking-widest uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/20">
                    {isLoading || isPageChanging ? (
                      <tr>
                        <td className="px-6 py-8 text-center text-sm text-on-surface-variant" colSpan={7}>
                          {isLoading ? 'Loading "orders" and linked "order_items"...' : "Loading next rows..."}
                        </td>
                      </tr>
                    ) : errorMessage ? (
                      <tr>
                        <td className="px-6 py-8 text-center text-sm text-error" colSpan={7}>
                          {errorMessage}
                        </td>
                      </tr>
                    ) : filteredRows.length === 0 ? (
                      <tr>
                        <td className="px-6 py-8 text-center text-sm text-on-surface-variant" colSpan={7}>
                          No orders found.
                        </td>
                      </tr>
                    ) : (
                      paginatedRows.map((order) => (
                        <tr key={`${order.orderIdRaw}-${order.date}-${order.time}`} className="group transition-colors hover:bg-surface">
                          <td className="px-6 py-5">
                            <span className="font-headline text-sm font-bold text-on-surface">{order.id}</span>
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex flex-col">
                              <span className="font-body text-sm font-medium text-on-surface">{order.date}</span>
                              <span className="font-label text-[10px] text-on-surface-variant">{order.time}</span>
                            </div>
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-3">
                              <div className={`flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-bold ${order.initialsClass}`}>
                                {order.initials}
                              </div>
                              <span className="font-body text-sm font-semibold text-on-surface">{order.customer}</span>
                            </div>
                          </td>
                          <td className="px-6 py-5">
                            <span className="font-body text-sm text-on-surface-variant">{order.items}</span>
                          </td>
                          <td className="px-6 py-5">
                            <span className="font-headline text-base font-black text-on-surface">{order.total}</span>
                          </td>
                          <td className="px-6 py-5 text-center">
                            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-black tracking-tighter uppercase ${order.statusClass}`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${order.dotClass}`} />
                              {order.status}
                            </span>
                          </td>
                          <td className="px-6 py-5 text-right">
                            <div className="flex justify-end gap-2">
                              <button
                                className="rounded-lg p-2 text-on-surface-variant transition-all hover:bg-surface-container-high hover:text-primary"
                                onClick={() => {
                                  handleOpenProofModal(order);
                                }}
                                type="button"
                              >
                                <span className="material-symbols-outlined text-lg">visibility</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

             

              <div className="flex items-center justify-end gap-3 border-t border-outline-variant bg-surface-container-low px-6 py-4">
                <button
                  className="inline-flex items-center gap-2 rounded-xl border border-outline-variant/30 bg-surface-container px-4 py-2 text-xs font-bold tracking-widest text-on-surface uppercase transition-colors hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-40"
                  disabled={!hasPreviousPage || isPageChanging}
                  onClick={() => changePage(safeCurrentPage - 1)}
                  type="button"
                >
                  <span className="material-symbols-outlined text-sm">chevron_left</span>
                  Back
                </button>
                <span className="rounded-lg bg-surface-container px-3 py-2 text-[11px] font-bold tracking-widest text-on-surface uppercase">
                  Page {safeCurrentPage} of {totalPages}
                </span>
                <button
                  className="inline-flex items-center gap-2 rounded-xl bg-error px-4 py-2 text-xs font-bold tracking-widest text-white uppercase transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                  disabled={!hasNextPage || isPageChanging}
                  onClick={() => changePage(safeCurrentPage + 1)}
                  type="button"
                >
                  Next
                  <span className="material-symbols-outlined text-sm">chevron_right</span>
                </button>
              </div>

              <div className="px-6 pb-6">
                <p className="font-label text-[11px] text-on-surface-variant">
                  Table limit: <span className="font-bold text-on-surface">{ROWS_PER_PAGE}</span> rows per page.
                </p>
              </div>
            </div>
          </div>
        </main>
      </div>

      {selectedProofOrder ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-surface-container-highest/30 p-4"
          onClick={handleCloseProofModal}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-outline-variant/10 px-6 py-5">
              <div>
                <h3 className="font-headline text-xl font-black text-on-surface uppercase">Proof Of Delivery</h3>
                <p className="mt-1 text-xs text-on-surface-variant">Order {selectedProofOrder.id}</p>
              </div>
              <button
                className="rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
                onClick={handleCloseProofModal}
                type="button"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="max-h-[70vh] overflow-y-auto p-6">
              {isProofModalLoading ? (
                <div className="mb-4 rounded-2xl border border-outline-variant/15 bg-surface-container-low px-4 py-3 text-sm text-on-surface-variant">
                  Loading proof_of_delivery from Supabase order_items...
                </div>
              ) : null}
              {proofModalError ? (
                <div className="mb-4 rounded-2xl border border-error/30 bg-error/10 px-4 py-3 text-sm text-error">
                  {proofModalError}
                </div>
              ) : null}
              {selectedProofOrder.proofImages.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {selectedProofOrder.proofImages.map((imageUrl, index) => (
                    <div className="overflow-hidden rounded-2xl border border-outline-variant/15 bg-surface-container-low" key={`${selectedProofOrder.id}-${index}`}>
                      <img
                        alt={`Proof of delivery ${index + 1}`}
                        className="h-64 w-full object-cover"
                        src={imageUrl}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-outline-variant/15 bg-surface-container-low p-6 text-sm text-on-surface-variant">
                  No proof of delivery image is available for this order item yet.
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default Orders;
