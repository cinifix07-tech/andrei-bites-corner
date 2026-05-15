import { useEffect, useMemo, useState } from "react";
import "./index.css";
import AdminSidebar from "./AdminSidebar.jsx";
import {
  fetchActiveRidersCount,
  fetchDailySalesReport,
  fetchDailySalesAuditRows,
  fetchInventoryItems,
  fetchOrdersSummary,
  fetchOrdersByFilter,
  fetchRiderPayoutRows,
  fetchReturnRequests,
} from "../createClient.js";
import { startLoadingCap } from "../utils/loadingCap.js";

const inventoryCategoryCandidates = ["category", "category_name", "type", "group_name", "item_category"];
const inventoryStatusCandidates = ["status", "stock_status", "availability_status"];
const inventoryStockCandidates = [
  "current_stock",
  "stock",
  "quantity",
  "qty",
  "on_hand",
  "available_stock",
  "inventory_stock",
  "available_quantity",
  "available_qty",
  "remaining_stock",
  "remaining_qty",
];
const orderIdCandidates = ["order_id", "orders_id", "id_order", "orderId", "id", "reference", "order_reference", "order_id_custom"];
const orderCustomerCandidates = ["customer_name", "user_name", "customer", "client_name", "account_name", "full_name", "name"];
const orderTypeCandidates = ["order_type", "type", "service_type", "source", "channel"];
const orderStatusCandidates = ["order_status", "status", "delivery_status", "rider_status"];
const orderAmountCandidates = ["total_amount", "amount", "grand_total", "subtotal_amount", "paid_amount", "total"];
const orderPaymentMethodCandidates = ["payment_method", "channel", "payment_type", "paymentMode"];
const orderPaymentStatusCandidates = ["payment_status", "paymentStatus", "is_paid", "paid_status"];
const RECENT_ORDERS_PAGE_SIZE = 10;
const COMMISSION_SNAPSHOT_PLATFORM_FEE_RATE = 0.15;

const dashboardCurrencyFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatDashboardCurrency(value) {
  const normalizedValue = Number(value);
  return dashboardCurrencyFormatter.format(Number.isFinite(normalizedValue) ? normalizedValue : 0);
}

function buildLocalDateInputValue(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function normalizeLookupToken(value) {
  const textValue = String(value ?? "").trim().toLowerCase();
  if (!textValue) {
    return "";
  }

  return textValue.startsWith("#") ? textValue.slice(1) : textValue;
}

function collectOrderLookupTokens(order) {
  const tokens = new Set();

  for (const key of orderIdCandidates) {
    const value = readOrderField(order, [key]);
    const token = normalizeLookupToken(value);
    if (token) {
      tokens.add(token);
    }
  }

  return tokens;
}

function normalizeRefundImages(imagesValue) {
  if (Array.isArray(imagesValue)) {
    return imagesValue.filter((entry) => typeof entry === "string" && entry.trim().length > 0);
  }

  if (typeof imagesValue === "string") {
    const trimmed = imagesValue.trim();
    if (!trimmed) {
      return [];
    }

    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.filter((entry) => typeof entry === "string" && entry.trim().length > 0);
      }
    } catch {
      return [trimmed];
    }

    return [trimmed];
  }

  return [];
}

function getRefundDisplayStatus(refundRequestStatus) {
  const normalizedStatus = String(refundRequestStatus ?? "").trim().toLowerCase();

  if (normalizedStatus === "pending") {
    return "REFUND_REQUESTED";
  }

  if (normalizedStatus === "rejected" || normalizedStatus === "disputed") {
    return "DISPUTED";
  }

  if (normalizedStatus === "approved") {
    return "REFUNDED";
  }

  return "REFUND_REQUESTED";
}

function formatRefundReason(reasonValue) {
  const reason = String(reasonValue ?? "").trim();
  if (!reason) {
    return "No reason provided";
  }

  if (reason.toLowerCase().includes("incorrect")) {
    return "Incorrect Order";
  }

  return reason;
}

function readOrderField(record, candidates = []) {
  if (!record || typeof record !== "object") {
    return null;
  }

  const keys = Object.keys(record);

  for (const candidate of candidates) {
    if (Object.prototype.hasOwnProperty.call(record, candidate)) {
      return record[candidate];
    }

    const matchingKey = keys.find((key) => key.toLowerCase() === String(candidate).toLowerCase());
    if (matchingKey) {
      return record[matchingKey];
    }
  }

  return null;
}

function normalizeRelationRecords(value) {
  if (Array.isArray(value)) {
    return value.filter((entry) => entry && typeof entry === "object");
  }

  if (value && typeof value === "object") {
    return [value];
  }

  return [];
}

function resolveOrderCustomerName(order) {
  const directCustomerName = String(readOrderField(order, orderCustomerCandidates) ?? "").trim();
  if (directCustomerName) {
    return directCustomerName;
  }

  const relationCandidates = [
    order?.customer,
    order?.customers,
    order?.user,
    order?.users,
    order?.profile,
    order?.profiles,
    order?.client,
    order?.clients,
    order?.account,
    order?.accounts,
  ];

  for (const relation of relationCandidates) {
    const rows = normalizeRelationRecords(relation);

    for (const row of rows) {
      const nameValue = String(readOrderField(row, ["full_name", "customer_name", "user_name", "name", "display_name", "email"]) ?? "").trim();
      if (nameValue) {
        return nameValue;
      }
    }
  }

  return "Walk-in Customer";
}

function resolvePaymentStatusLabel(order) {
  const explicitPaymentStatus = String(readOrderField(order, orderPaymentStatusCandidates) ?? "").trim();
  const normalizedIsPaid = String(order?.is_paid ?? "").trim().toLowerCase();

  if (explicitPaymentStatus) {
    return explicitPaymentStatus;
  }

  if (order?.paid_at || order?.is_paid === true || normalizedIsPaid === "true" || normalizedIsPaid === "1") {
    return "Paid";
  }

  return "Unpaid";
}

function normalizeDashboardOrder(order, refundRequests = []) {
  const resolvedOrderId = String(readOrderField(order, orderIdCandidates) ?? "").trim() || "N/A";
  const orderLookupTokens = collectOrderLookupTokens(order);
  const refundReq = refundRequests.find((requestRow) => {
    const candidateValues = [
      requestRow?.order_id,
      requestRow?.orderId,
      requestRow?.order_reference,
      requestRow?.reference,
    ];

    return candidateValues.some((candidateValue) => orderLookupTokens.has(normalizeLookupToken(candidateValue)));
  });
  
  let resolvedStatus = String(readOrderField(order, orderStatusCandidates) ?? "").trim() || "Pending";
  if (refundReq) {
    resolvedStatus = getRefundDisplayStatus(refundReq.status);
  }
  
  const resolvedType = String(readOrderField(order, orderTypeCandidates) ?? "").trim() || "Standard";
  const resolvedPaymentMethod = String(readOrderField(order, orderPaymentMethodCandidates) ?? "").trim() || "N/A";
  const resolvedAmount = Number(readOrderField(order, orderAmountCandidates));

  return {
    raw: order,
    orderId: resolvedOrderId,
    customerName: resolveOrderCustomerName(order),
    orderType: resolvedType,
    status: resolvedStatus,
    totalAmount: Number.isFinite(resolvedAmount) ? resolvedAmount : 0,
    paymentStatus: resolvePaymentStatusLabel(order),
    paymentMethod: resolvedPaymentMethod,
    hasRefund: !!refundReq,
    refundData: refundReq
      ? {
          ...refundReq,
          order_id: refundReq.order_id ?? resolvedOrderId,
          images: normalizeRefundImages(refundReq.images),
        }
      : null,
    searchText: buildDashboardSearchText([
      resolvedOrderId,
      resolveOrderCustomerName(order),
      resolvedType,
      resolvedStatus,
      resolvedPaymentMethod,
      resolvePaymentStatusLabel(order),
      Number.isFinite(resolvedAmount) ? resolvedAmount.toFixed(2) : "",
      order?.rider_name,
      order?.assigned_rider_name,
      order?.delivery_address,
      order?.address,
    ]),
  };
}

function readInventoryField(record, candidates = []) {
  if (!record || typeof record !== "object") {
    return null;
  }

  const keys = Object.keys(record);

  for (const candidate of candidates) {
    if (Object.prototype.hasOwnProperty.call(record, candidate)) {
      return record[candidate];
    }

    const matchingKey = keys.find((key) => key.toLowerCase() === String(candidate).toLowerCase());
    if (matchingKey) {
      return record[matchingKey];
    }
  }

  return null;
}

function parseInventoryNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === "string") {
    const parsed = Number(value.replace(/[^\d.-]/g, ""));
    return Number.isFinite(parsed) ? parsed : 0;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function resolveInventoryCategoryName(record) {
  const directCategory = String(readInventoryField(record, inventoryCategoryCandidates) ?? "").trim();
  if (directCategory) {
    return directCategory;
  }

  const relationCandidates = [
    record?.categories,
    record?.category,
    record?.Category,
    record?.product_category,
    record?.Product?.categories,
    record?.product?.categories,
    record?.item?.categories,
    record?.menu?.categories,
  ];

  for (const relation of relationCandidates) {
    const rows = Array.isArray(relation) ? relation : relation ? [relation] : [];

    for (const row of rows) {
      const relationCategory = String(readInventoryField(row, ["name", "category_name", "title", "label"]) ?? "").trim();
      if (relationCategory) {
        return relationCategory;
      }
    }
  }

  return "Uncategorized";
}

function resolveInventoryStatusKey(record) {
  const rawStatus = String(readInventoryField(record, inventoryStatusCandidates) ?? "").trim().toLowerCase();

  if (rawStatus.includes("out")) {
    return "out";
  }

  if (rawStatus.includes("low") || rawStatus.includes("critical")) {
    return "low";
  }

  if (rawStatus.includes("in") || rawStatus.includes("available")) {
    return "in";
  }

  const stockValue = parseInventoryNumber(readInventoryField(record, inventoryStockCandidates));
  if (stockValue <= 0) {
    return "out";
  }

  if (stockValue <= 20) {
    return "low";
  }

  return "in";
}

function buildDashboardSearchText(parts = []) {
  return parts
    .map((value) => String(value ?? "").trim().toLowerCase())
    .filter(Boolean)
    .join(" ");
}

function Dashboard({ onLogout, onNavigate }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [orderSummary, setOrderSummary] = useState({
    totalOrders: null,
    todayOrders: null,
    yesterdayOrders: null,
    trendPercent: null,
    loading: true,
    error: null,
  });
  const [dailySales, setDailySales] = useState({
    todaySales: null,
    dailyTotals: [],
    dayKeys: [],
    loading: true,
    error: null,
  });
  const [selectedSalesDayIndex, setSelectedSalesDayIndex] = useState(null);
  const [riderSummary, setRiderSummary] = useState({
    count: null,
    loading: true,
    error: null,
  });
  const [recentOrders, setRecentOrders] = useState({
    orders: [],
    loading: true,
    error: null,
  });
  const [ordersOffset, setOrdersOffset] = useState(0);
  const [filterType, setFilterType] = useState("all");
  const [refundRequests, setRefundRequests] = useState([]);
  const [refundModalData, setRefundModalData] = useState(null);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  
  const [inventoryMonitor, setInventoryMonitor] = useState({
    categories: [],
    totals: {
      inStock: 0,
      lowStock: 0,
      outOfStock: 0,
      totalItems: 0,
    },
    loading: true,
    error: null,
  });
  const [commissionSnapshot, setCommissionSnapshot] = useState({
    grossRevenue: 0,
    platformFee: 0,
    riderPayouts: 0,
    netRevenue: 0,
    loading: true,
    error: null,
    periodLabel: "Current Month",
  });
  const query = searchTerm.trim().toLowerCase();

  useEffect(() => {
    let isMounted = true;
    const loadRefunds = async () => {
      const { requests, error } = await fetchReturnRequests();
      if (isMounted && !error) {
        setRefundRequests(requests || []);
      }
    };
    loadRefunds();
    
    const syncInterval = setInterval(loadRefunds, 10000);
    return () => { 
      isMounted = false; 
      clearInterval(syncInterval);
    };
  }, []);

  const pendingRefundsCount = refundRequests.filter(r => r.status === 'pending').length;

  useEffect(() => {
    let isMounted = true;

    const loadOrderSummary = async () => {
      const cancelLoadingCap = startLoadingCap(() => {
        if (isMounted) {
          setOrderSummary((current) => (current.loading ? { ...current, loading: false } : current));
        }
      });

      try {
        const { summary, error } = await fetchOrdersSummary();

        if (!isMounted) {
          return;
        }

        if (error || !summary) {
          setOrderSummary({
            totalOrders: null,
            todayOrders: null,
            yesterdayOrders: null,
            trendPercent: null,
            loading: false,
            error: error?.message ?? "Unable to load order summary.",
          });
          return;
        }

        setOrderSummary({
          totalOrders: summary.totalOrders,
          todayOrders: summary.todayOrders,
          yesterdayOrders: summary.yesterdayOrders,
          trendPercent: summary.trendPercent,
          loading: false,
          error: null,
        });
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setOrderSummary({
          totalOrders: null,
          todayOrders: null,
          yesterdayOrders: null,
          trendPercent: null,
          loading: false,
          error: error?.message ?? "Unable to load order summary.",
        });
      } finally {
        cancelLoadingCap();
      }
    };

    loadOrderSummary();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadRiderSummary = async () => {
      const cancelLoadingCap = startLoadingCap(() => {
        if (isMounted) {
          setRiderSummary((current) => (current.loading ? { ...current, loading: false } : current));
        }
      });

      try {
        const { count, error } = await fetchActiveRidersCount();

        if (!isMounted) {
          return;
        }

        if (error || !Number.isFinite(count)) {
          setRiderSummary({
            count: null,
            loading: false,
            error: error?.message ?? "Unable to load active riders.",
          });
          return;
        }

        setRiderSummary({
          count,
          loading: false,
          error: null,
        });
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setRiderSummary({
          count: null,
          loading: false,
          error: error?.message ?? "Unable to load active riders.",
        });
      } finally {
        cancelLoadingCap();
      }
    };

    loadRiderSummary();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadDailySales = async () => {
      const cancelLoadingCap = startLoadingCap(() => {
        if (isMounted) {
          setDailySales((current) => (current.loading ? { ...current, loading: false } : current));
        }
      });

      try {
        const { report, error } = await fetchDailySalesReport(9);

        if (!isMounted) {
          return;
        }

        if (error || !report) {
          setDailySales({
            todaySales: null,
            dailyTotals: [],
            dayKeys: [],
            loading: false,
            error: error?.message ?? "Unable to load daily sales report.",
          });
          setSelectedSalesDayIndex(null);
          return;
        }

        const totals = Array.isArray(report.dailyTotals) ? report.dailyTotals : [];
        const dayKeys = Array.isArray(report.dayKeys) ? report.dayKeys : [];
        const defaultSelectedIndex =
          totals.length > 0 ? totals.length - 1 : dayKeys.length > 0 ? dayKeys.length - 1 : null;

        setDailySales({
          todaySales: report.todaySales,
          dailyTotals: totals,
          dayKeys,
          loading: false,
          error: null,
        });
        setSelectedSalesDayIndex(defaultSelectedIndex);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setDailySales({
          todaySales: null,
          dailyTotals: [],
          dayKeys: [],
          loading: false,
          error: error?.message ?? "Unable to load daily sales report.",
        });
        setSelectedSalesDayIndex(null);
      } finally {
        cancelLoadingCap();
      }
    };

    loadDailySales();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadRecentOrders = async () => {
      setRecentOrders((current) => ({
        ...current,
        loading: true,
        error: null,
      }));

      const cancelLoadingCap = startLoadingCap(() => {
        if (isMounted) {
          setRecentOrders((current) => (current.loading ? { ...current, loading: false } : current));
        }
      });

      try {
        const result = await fetchOrdersByFilter(filterType);
        const { orders, error } = result;

        if (!isMounted) {
          return;
        }

        if (error || !Array.isArray(orders)) {
          setRecentOrders({
            orders: [],
            loading: false,
            error: error?.message ?? "Unable to load recent orders.",
          });
          return;
        }

        setRecentOrders({
          orders,
          loading: false,
          error: null,
        });
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setRecentOrders({
          orders: [],
          loading: false,
          error: error?.message ?? "Unable to load recent orders.",
        });
      } finally {
        cancelLoadingCap();
      }
    };

    loadRecentOrders();

    return () => {
      isMounted = false;
    };
  }, [filterType]);

  useEffect(() => {
    let isMounted = true;

    const loadInventoryMonitor = async () => {
      const cancelLoadingCap = startLoadingCap(() => {
        if (isMounted) {
          setInventoryMonitor((current) => (current.loading ? { ...current, loading: false } : current));
        }
      });

      try {
        const { items, error } = await fetchInventoryItems({ fallbackToMenu: false });
        const inventoryRows = Array.isArray(items) ? items : [];

        if (!isMounted) {
          return;
        }

        if (error && inventoryRows.length === 0) {
          setInventoryMonitor({
            categories: [],
            totals: {
              inStock: 0,
              lowStock: 0,
              outOfStock: 0,
              totalItems: 0,
            },
            loading: false,
            error: error.message || "Unable to load inventory monitor.",
          });
          return;
        }

        const totals = {
          inStock: 0,
          lowStock: 0,
          outOfStock: 0,
          totalItems: inventoryRows.length,
        };
        const groupedCategoryMap = new Map();

        for (const row of inventoryRows) {
          const categoryName = resolveInventoryCategoryName(row);
          const statusKey = resolveInventoryStatusKey(row);
          const existingCategory = groupedCategoryMap.get(categoryName) ?? {
            name: categoryName,
            inStock: 0,
            lowStock: 0,
            outOfStock: 0,
            total: 0,
          };

          if (statusKey === "out") {
            totals.outOfStock += 1;
            existingCategory.outOfStock += 1;
          } else if (statusKey === "low") {
            totals.lowStock += 1;
            existingCategory.lowStock += 1;
          } else {
            totals.inStock += 1;
            existingCategory.inStock += 1;
          }

          existingCategory.total += 1;
          groupedCategoryMap.set(categoryName, existingCategory);
        }

        const categories = Array.from(groupedCategoryMap.values()).sort((left, right) => {
          if (right.outOfStock !== left.outOfStock) {
            return right.outOfStock - left.outOfStock;
          }

          if (right.lowStock !== left.lowStock) {
            return right.lowStock - left.lowStock;
          }

          if (right.total !== left.total) {
            return right.total - left.total;
          }

          return left.name.localeCompare(right.name);
        });

        setInventoryMonitor({
          categories,
          totals,
          loading: false,
          error: null,
        });
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setInventoryMonitor({
          categories: [],
          totals: {
            inStock: 0,
            lowStock: 0,
            outOfStock: 0,
            totalItems: 0,
          },
          loading: false,
          error: error?.message || "Unable to load inventory monitor.",
        });
      } finally {
        cancelLoadingCap();
      }
    };

    loadInventoryMonitor();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadCommissionSnapshot = async () => {
      const cancelLoadingCap = startLoadingCap(() => {
        if (isMounted) {
          setCommissionSnapshot((current) => (current.loading ? { ...current, loading: false } : current));
        }
      });

      try {
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const startDate = buildLocalDateInputValue(monthStart);
        const endDate = buildLocalDateInputValue(now);
        const periodLabel = now.toLocaleDateString(undefined, {
          month: "long",
          year: "numeric",
        });

        const [{ rows: salesRows, error: salesError }, { payouts, error: payoutsError }] = await Promise.all([
          fetchDailySalesAuditRows(31, {
            tableName: "order_items",
            startDate,
            endDate,
          }),
          fetchRiderPayoutRows({
            limit: 2000,
          }),
        ]);

        if (!isMounted) {
          return;
        }

        const normalizedSalesRows = Array.isArray(salesRows) ? salesRows : [];
        const normalizedPayoutRows = Array.isArray(payouts) ? payouts : [];

        const grossRevenue = normalizedSalesRows.reduce((sum, row) => {
          const value = Number(row?.revenue);
          return sum + (Number.isFinite(value) ? value : 0);
        }, 0);
        const riderPayouts = normalizedPayoutRows
          .filter((row) => row?.isTransferConfirmed)
          .reduce((sum, row) => {
            const value = Number(row?.totalAmount ?? row?.amount);
            return sum + (Number.isFinite(value) ? value : 0);
          }, 0);

        const platformFee = grossRevenue * COMMISSION_SNAPSHOT_PLATFORM_FEE_RATE;
        const netRevenue = grossRevenue - platformFee - riderPayouts;
        const fallbackError =
          salesError?.message || payoutsError?.message || (normalizedSalesRows.length === 0 ? "No commission data found yet." : null);

        setCommissionSnapshot({
          grossRevenue: Math.max(0, Number(grossRevenue.toFixed(2))),
          platformFee: Math.max(0, Number(platformFee.toFixed(2))),
          riderPayouts: Math.max(0, Number(riderPayouts.toFixed(2))),
          netRevenue: Number(netRevenue.toFixed(2)),
          loading: false,
          error: fallbackError,
          periodLabel,
        });
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setCommissionSnapshot({
          grossRevenue: 0,
          platformFee: 0,
          riderPayouts: 0,
          netRevenue: 0,
          loading: false,
          error: error?.message || "Unable to load commission snapshot.",
          periodLabel: "Current Month",
        });
      } finally {
        cancelLoadingCap();
      }
    };

    loadCommissionSnapshot();

    return () => {
      isMounted = false;
    };
  }, []);

  const totalOrdersLabel =
    orderSummary.loading
      ? "..."
      : Number.isFinite(orderSummary.totalOrders)
        ? orderSummary.totalOrders.toLocaleString()
        : "--";
  const riderCountLabel =
    riderSummary.loading ? "..." : Number.isFinite(riderSummary.count) ? riderSummary.count.toLocaleString() : "--";
  const riderOverflowCount = Number.isFinite(riderSummary.count) ? Math.max(0, riderSummary.count - 2) : 0;
  const normalizedSalesValues = Array.isArray(dailySales.dailyTotals)
    ? dailySales.dailyTotals.map((value) => (Number.isFinite(value) && value > 0 ? value : 0))
    : [];
  const hasSalesChartData = normalizedSalesValues.length > 0;
  const activeSalesIndex =
    hasSalesChartData && Number.isInteger(selectedSalesDayIndex)
      ? Math.max(0, Math.min(selectedSalesDayIndex, normalizedSalesValues.length - 1))
      : hasSalesChartData
        ? normalizedSalesValues.length - 1
        : null;
  const monitorInStockLabel = inventoryMonitor.loading ? "..." : inventoryMonitor.totals.inStock.toLocaleString();
  const monitorLowStockLabel = inventoryMonitor.loading ? "..." : inventoryMonitor.totals.lowStock.toLocaleString();
  const monitorOutOfStockLabel = inventoryMonitor.loading ? "..." : inventoryMonitor.totals.outOfStock.toLocaleString();
  const activeSalesValue = activeSalesIndex !== null ? normalizedSalesValues[activeSalesIndex] : null;
  const activeSalesDayKey =
    activeSalesIndex !== null && Array.isArray(dailySales.dayKeys) ? dailySales.dayKeys[activeSalesIndex] ?? null : null;
  const dailySalesLabel =
    dailySales.loading ? "..." : Number.isFinite(activeSalesValue) ? `₱${activeSalesValue.toFixed(2)}` : "--";
  const selectedSalesDayLabel = (() => {
    if (dailySales.loading || activeSalesIndex === null) {
      return "Today";
    }

    const todayIndex = normalizedSalesValues.length - 1;

    if (activeSalesIndex === todayIndex) {
      return "Today";
    }

    if (typeof activeSalesDayKey === "string" && activeSalesDayKey) {
      const parsedDate = new Date(`${activeSalesDayKey}T00:00:00`);

      if (!Number.isNaN(parsedDate.getTime())) {
        return parsedDate.toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        });
      }
    }

    return "Previous Day";
  })();
  const commissionSnapshotGrossLabel = commissionSnapshot.loading ? "..." : formatDashboardCurrency(commissionSnapshot.grossRevenue);
  const commissionSnapshotPlatformFeeLabel = commissionSnapshot.loading
    ? "..."
    : formatDashboardCurrency(commissionSnapshot.platformFee);
  const commissionSnapshotRiderPayoutLabel = commissionSnapshot.loading
    ? "..."
    : formatDashboardCurrency(commissionSnapshot.riderPayouts);
  const commissionSnapshotNetRevenueLabel = commissionSnapshot.loading
    ? "..."
    : formatDashboardCurrency(commissionSnapshot.netRevenue);
  const commissionPlatformFeeWidth =
    commissionSnapshot.grossRevenue > 0
      ? Math.max(2, Math.min(100, (commissionSnapshot.platformFee / commissionSnapshot.grossRevenue) * 100))
      : 0;
  const commissionRiderPayoutWidth =
    commissionSnapshot.grossRevenue > 0
      ? Math.max(2, Math.min(100, (commissionSnapshot.riderPayouts / commissionSnapshot.grossRevenue) * 100))
      : 0;
  const refundModalImages = useMemo(() => normalizeRefundImages(refundModalData?.images), [refundModalData]);
  const normalizedRecentOrders = useMemo(
    () => (Array.isArray(recentOrders.orders) ? recentOrders.orders : []).map((order) => normalizeDashboardOrder(order, refundRequests)),
    [recentOrders.orders, refundRequests],
  );
  const filteredRecentOrders = useMemo(
    () =>
      normalizedRecentOrders.filter((order) => {
        if (!query) {
          return true;
        }

        return order.searchText.includes(query);
      }),
    [normalizedRecentOrders, query],
  );
  const filteredInventoryCategories = useMemo(
    () =>
      (Array.isArray(inventoryMonitor.categories) ? inventoryMonitor.categories : []).filter((categoryRow) => {
        if (!query) {
          return true;
        }

        const searchableText = buildDashboardSearchText([
          categoryRow?.name,
          categoryRow?.inStock,
          categoryRow?.lowStock,
          categoryRow?.outOfStock,
          categoryRow?.total,
        ]);

        return searchableText.includes(query);
      }),
    [inventoryMonitor.categories, query],
  );
  const totalFilteredOrders = filteredRecentOrders.length;
  const totalOrderPages = Math.max(1, Math.ceil(totalFilteredOrders / RECENT_ORDERS_PAGE_SIZE));
  const currentOrderPage = Math.min(totalOrderPages, Math.floor(ordersOffset / RECENT_ORDERS_PAGE_SIZE) + 1);
  const currentPageOffset = Math.max(0, (currentOrderPage - 1) * RECENT_ORDERS_PAGE_SIZE);
  const paginatedRecentOrders = filteredRecentOrders.slice(
    currentPageOffset,
    currentPageOffset + RECENT_ORDERS_PAGE_SIZE,
  );
  const hasPreviousOrdersPage = currentOrderPage > 1;
  const hasNextOrdersPage = currentOrderPage < totalOrderPages;

  useEffect(() => {
    const maxOffset = Math.max(0, (Math.max(1, Math.ceil(totalFilteredOrders / RECENT_ORDERS_PAGE_SIZE)) - 1) * RECENT_ORDERS_PAGE_SIZE);
    if (ordersOffset > maxOffset) {
      setOrdersOffset(maxOffset);
    }
  }, [ordersOffset, totalFilteredOrders]);

  let trendIcon = "trending_flat";
  let trendClassName = "text-on-surface-variant";
  let trendLabel = "Trend unavailable";

  if (orderSummary.loading) {
    trendLabel = "Loading trend...";
  } else if (typeof orderSummary.trendPercent === "number") {
    const roundedTrend = Number(orderSummary.trendPercent.toFixed(1));

    if (roundedTrend > 0) {
      trendIcon = "trending_up";
      trendClassName = "text-tertiary";
      trendLabel = `+${roundedTrend}% from yesterday`;
    } else if (roundedTrend < 0) {
      trendIcon = "trending_down";
      trendClassName = "text-error";
      trendLabel = `${roundedTrend}% from yesterday`;
    } else {
      trendLabel = "0.0% from yesterday";
    }
  }

  if (!orderSummary.loading && orderSummary.error) {
    trendLabel = "Unable to load order trend";
  }

  const defaultMainBarHeights = [40, 60, 45, 80, 55, 90, 100, 70, 65];
  const defaultMiniBarHeights = [24, 40, 32, 48, 24];
  const peakSalesValue = hasSalesChartData ? Math.max(...normalizedSalesValues, 0) : 0;
  const mainBarHeights = hasSalesChartData
    ? normalizedSalesValues.map((value) => (peakSalesValue > 0 ? Math.max(12, Math.round((value / peakSalesValue) * 100)) : 12))
    : defaultMainBarHeights;
  const miniSalesValues = hasSalesChartData ? normalizedSalesValues.slice(-5) : [];
  const peakMiniSalesValue = miniSalesValues.length > 0 ? Math.max(...miniSalesValues, 0) : 0;
  const miniBarPoints =
    miniSalesValues.length > 0
      ? miniSalesValues.map((value, index) => ({
          height: peakMiniSalesValue > 0 ? Math.max(8, Math.round((value / peakMiniSalesValue) * 48)) : 8,
          absoluteIndex: normalizedSalesValues.length - miniSalesValues.length + index,
        }))
      : defaultMiniBarHeights.map((height, index) => ({
          height,
          absoluteIndex: index,
        }));
  const recentOrderFilterOptions = [
    { value: "today", label: "Today" },
    { value: "pending", label: "Pending" },
    { value: "transit", label: "In Transit" },
    { value: "complete", label: "Complete" },
    { value: "refunded", label: "Refunded" },
    { value: "all", label: "All Activity" },
  ];

  return (
    <div className="admin-shell dashboard-shell flex min-h-screen flex-col bg-surface text-on-surface lg:h-screen lg:flex-row lg:overflow-hidden">
      <AdminSidebar activePage="dashboard" onLogout={onLogout} onNavigate={onNavigate} />
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-surface">
      <header className="sticky top-0 z-50 flex min-h-20 flex-col justify-between gap-4 border-b border-outline-variant bg-surface px-4 py-4 md:h-20 md:flex-row md:items-center md:px-8 md:py-0">
      <div className="flex w-full max-w-xl items-center gap-3 sm:gap-6">
      <div className="relative w-full">
      <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
      <input
        className="w-full bg-surface-container-lowest border border-outline-variant rounded-full py-2.5 pl-12 pr-4 text-sm font-label text-on-surface placeholder:text-outline-variant focus:ring-1 focus:ring-primary"
        onChange={(event) => setSearchTerm(event.target.value)}
        placeholder="Search orders or inventory..."
        type="text"
        value={searchTerm}
      />
      </div>
      </div>
      <div className="flex w-full items-center justify-between gap-6 md:w-auto">
      <div className="flex items-center gap-2">
        <button 
          className="relative p-2 rounded-full text-on-surface-variant hover:bg-surface-container-high transition-colors" 
          onClick={() => onNavigate?.("returnRequest")}
          type="button"
          title="Refund Requests"
        >
          <span className="material-symbols-outlined">assignment_return</span>
          {pendingRefundsCount > 0 && (
            <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-error text-[9px] font-bold text-white flex items-center justify-center border-2 border-surface">
              {pendingRefundsCount}
            </span>
          )}
        </button>

        <div className="relative">
          <button 
            className="relative p-2 rounded-full text-on-surface-variant hover:bg-surface-container-high transition-colors" 
            onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
            type="button"
            title="Notifications"
          >
            <span className="material-symbols-outlined">notifications</span>
            {pendingRefundsCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-error border-2 border-surface"></span>
            )}
          </button>
          
          {isNotificationsOpen && (
            <div className="absolute right-0 top-12 z-50 w-72 rounded-lg border border-outline-variant bg-surface-container-lowest py-2 shadow-xl">
              <div className="px-4 py-3 border-b border-outline-variant flex items-center justify-between">
                <h3 className="font-headline text-sm font-bold text-on-surface">Notifications</h3>
                {pendingRefundsCount > 0 && <span className="text-[10px] font-bold bg-error/20 text-error px-2 py-0.5 rounded-full">{pendingRefundsCount} New</span>}
              </div>
              <div className="max-h-[300px] overflow-y-auto custom-scrollbar">
                {pendingRefundsCount > 0 ? (
                  refundRequests.filter(r => r.status === 'pending').map((req) => (
                    <button 
                      key={req.id}
                      className="w-full text-left px-4 py-3 hover:bg-surface transition-colors border-b border-outline-variant last:border-0"
                      onClick={() => {
                        setIsNotificationsOpen(false);
                        onNavigate?.("returnRequest");
                      }}
                      type="button"
                    >
                      <p className="text-xs font-semibold text-on-surface">New refund request for Order {req.order_id}</p>
                      <p className="text-[10px] font-bold text-error mt-1">Amount: ₱{Number(req.amount).toFixed(2)}</p>
                      <p className="text-[10px] text-on-surface-variant mt-0.5 truncate">{req.reason}</p>
                    </button>
                  ))
                ) : (
                  <div className="px-4 py-6 text-center">
                    <p className="text-xs text-on-surface-variant">No new notifications</p>
                  </div>
                )}
              </div>
              
            </div>
            
          )}
        </div>
      </div>
      </div>
      </header>
      <div className="flex-1 space-y-6 overflow-y-auto p-4 md:p-6 xl:p-8">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
      <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-6">
      <div className="relative z-10">
      <p className="text-xs font-label text-on-surface-variant uppercase tracking-widest mb-4">Total Orders</p>
      <h2 className="text-5xl font-headline font-extrabold text-on-surface">{totalOrdersLabel}</h2>
      <div className={`mt-4 flex items-center gap-2 ${trendClassName}`}>
      <span className="material-symbols-outlined text-sm">{trendIcon}</span>
      <span className="text-xs font-label">{trendLabel}</span>
      </div>
      </div>
      </div>
      <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-6">
      <div className="flex justify-between items-start mb-6">
      <div>
      <p className="text-xs font-label text-on-surface-variant uppercase tracking-widest mb-1">Daily Sales</p>
      <h2 className="text-5xl font-headline font-extrabold text-on-surface">{dailySalesLabel}</h2>
      <p className="mt-1 text-[10px] font-label uppercase tracking-wider text-on-surface-variant">{selectedSalesDayLabel}</p>
      {!dailySales.loading && dailySales.error ? (
        <p className="mt-2 text-[10px] font-label uppercase tracking-wider text-error">Unable to load from order_item</p>
      ) : null}
      </div>
      <div className="rounded-full bg-surface-container-highest p-3">
        <span className="material-symbols-outlined text-on-surface-variant">point_of_sale</span>
      </div>
      </div>
      </div>
      <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-6">
      <p className="text-xs font-label text-on-surface-variant uppercase tracking-widest mb-4">Active Riders</p>
      <div className="flex items-center justify-between gap-4">
      <h2 className="text-5xl font-headline font-extrabold text-on-surface">{riderCountLabel}</h2>
      <div className="rounded-full bg-surface-container-highest p-3">
        <span className="material-symbols-outlined text-on-surface-variant">delivery_dining</span>
      </div>
      </div>
      {!riderSummary.loading && riderSummary.error ? (
        <p className="mt-2 text-[10px] font-label uppercase tracking-wider text-on-surface-variant">Unable to load riders</p>
      ) : null}
      <p className="mt-4 text-xs font-label font-medium text-on-surface-variant">Out of 50 total fleet</p>
      </div>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
      <div className="flex items-center justify-between">
      <h3 className="text-xl font-headline font-bold text-on-surface">Recent Orders</h3>
      <button
        className="inline-flex items-center gap-1 text-xs font-black uppercase tracking-[0.2em] text-on-surface-variant hover:text-on-surface"
        onClick={() => onNavigate?.("orders")}
        type="button"
      >
        View All
        <span className="material-symbols-outlined text-base">arrow_forward</span>
      </button>
      </div>
      <div className="overflow-x-auto rounded-lg border border-outline-variant bg-surface-container-lowest">
      <table className="w-full text-left border-collapse">
      <thead>
      <tr className="bg-inverse-surface text-on-tertiary">
      <th className="px-6 py-4 text-[10px] font-label font-bold uppercase tracking-widest">Order ID</th>
      <th className="px-6 py-4 text-[10px] font-label font-bold uppercase tracking-widest">Customer</th>
      <th className="px-6 py-4 text-[10px] font-label font-bold uppercase tracking-widest">Order Type</th>
      <th className="px-6 py-4 text-[10px] font-label font-bold uppercase tracking-widest">Amount</th>
      <th className="px-6 py-4 text-[10px] font-label font-bold uppercase tracking-widest">Status</th>
      <th className="px-6 py-4 text-[10px] font-label font-bold uppercase tracking-widest">Payment Method</th>
      </tr>
      </thead>
      <tbody className="divide-y divide-outline-variant/5">
      {recentOrders.loading ? (
        <tr>
          <td colSpan="6" className="px-6 py-8 text-center text-sm text-on-surface-variant">Loading orders...</td>
        </tr>
      ) : recentOrders.error ? (
        <tr>
          <td colSpan="6" className="px-6 py-8 text-center text-sm text-error">{recentOrders.error}</td>
        </tr>
      ) : filteredRecentOrders.length === 0 ? (
        <tr>
          <td colSpan="6" className="px-6 py-8 text-center text-sm text-on-surface-variant">
            {query ? "No orders matched your search." : "No orders found for the selected filter."}
          </td>
        </tr>
      ) : (
        paginatedRecentOrders.map((order) => {
          const getStatusColor = (status) => {
            if (!status) return { bg: "bg-surface-container", text: "text-on-surface" };
            const lowerStatus = String(status).toLowerCase();
            if (lowerStatus.includes("refund") || lowerStatus.includes("disputed")) return { bg: "bg-error/10 border border-error/30", text: "text-error" };
            if (lowerStatus.includes("transit") || lowerStatus.includes("delivering")) return { bg: "bg-secondary-container", text: "text-on-secondary-container" };
            if (lowerStatus.includes("delivered") || lowerStatus.includes("completed") || lowerStatus.includes("fulfilled") || lowerStatus.includes("closed")) return { bg: "bg-tertiary-container", text: "text-on-tertiary-container" };
            if (lowerStatus.includes("preparing") || lowerStatus.includes("processing")) return { bg: "bg-primary-container/20", text: "text-primary" };
            if (lowerStatus.includes("pending")) return { bg: "bg-surface-container", text: "text-on-surface" };
            if (lowerStatus.includes("cancelled") || lowerStatus.includes("failed")) return { bg: "bg-error-container", text: "text-on-error-container" };
            return { bg: "bg-surface-container", text: "text-on-surface" };
          };

          const statusColor = getStatusColor(order.status);
          const totalAmount = order.totalAmount;
          return (
            <tr key={order.orderId} className="border-b border-outline-variant transition-colors hover:bg-surface bg-surface-container-lowest">
            <td className="px-6 py-4 font-headline text-sm font-bold">#{order.orderId}</td>
            <td className="px-6 py-4">
            <div className="flex flex-col">
            <span className="text-sm font-label font-medium text-on-surface">{order.customerName}</span>
            </div>
            </td>
            <td className="px-6 py-4 text-sm text-on-surface">{order.orderType}</td>
            <td className="px-6 py-4 font-headline font-bold text-on-surface">₱{Number(totalAmount).toFixed(2)}</td>
            <td className="px-6 py-4">
            <span className={`inline-flex items-center px-3 py-1 rounded-full ${statusColor.bg} ${statusColor.text} text-[10px] font-bold uppercase tracking-wider`}>{order.status}</span>
            </td>
            <td className="px-6 py-4 text-xs text-on-surface-variant">
            <div>{order.paymentStatus}</div>
            <div className="text-[10px]">{order.paymentMethod}</div>
            </td>
            </tr>
          );
        })
      )}
      </tbody>
      </table>
      {!recentOrders.loading && totalFilteredOrders > 0 && totalOrderPages > 1 && (
        <div className="flex justify-center gap-4 p-6">
          <button
            className="px-6 py-2 bg-surface-container text-on-surface rounded text-xs font-label font-semibold hover:bg-surface-container-high transition-colors border border-outline-variant disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!hasPreviousOrdersPage}
            onClick={() => setOrdersOffset(Math.max(0, currentPageOffset - RECENT_ORDERS_PAGE_SIZE))}
            type="button"
          >
            ← Previous
          </button>
          <span className="px-4 py-2 text-xs font-label text-on-surface-variant">
            Page {currentOrderPage} of {totalOrderPages}
          </span>
          <button
            className="px-6 py-2 bg-error text-white rounded text-xs font-label font-semibold hover:opacity-90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!hasNextOrdersPage}
            onClick={() => setOrdersOffset(currentPageOffset + RECENT_ORDERS_PAGE_SIZE)}
            type="button"
          >
            Next →
          </button>
        </div>
      )}
      </div>
      </div>
      <div className="space-y-6 lg:col-span-1">
      <div className="flex flex-col rounded-lg border border-outline-variant bg-surface-container-lowest p-6">
      <div className="flex items-start justify-between gap-3 mb-6">
      <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">Live Inventory</p>
      <h3 className="text-lg font-headline font-bold uppercase tracking-tight text-on-surface">Category Stock Monitoring</h3>
      </div>
      <span className="material-symbols-outlined text-tertiary" style={{ fontVariationSettings: "'FILL' 1" }}>monitoring</span>
      </div>
      <div className="grid grid-cols-3 gap-2 mb-5">
      <div className="rounded-xl border border-tertiary/30 bg-tertiary-container/25 px-3 py-2">
      <p className="text-[10px] uppercase tracking-widest font-bold text-on-surface-variant">In Stock</p>
      <p className="text-xl font-headline font-black text-tertiary">{monitorInStockLabel}</p>
      </div>
      <div className="rounded-xl border border-primary/30 bg-primary-container/20 px-3 py-2">
      <p className="text-[10px] uppercase tracking-widest font-bold text-on-surface-variant">Low</p>
      <p className="text-xl font-headline font-black text-primary">{monitorLowStockLabel}</p>
      </div>
      <div className="rounded-xl border border-error/35 bg-error/10 px-3 py-2">
      <p className="text-[10px] uppercase tracking-widest font-bold text-on-surface-variant">Out</p>
      <p className="text-xl font-headline font-black text-error">{monitorOutOfStockLabel}</p>
      </div>
      </div>
      <div>
      {inventoryMonitor.error ? (
        <p className="rounded-xl bg-error/10 px-3 py-2 text-xs font-semibold text-error">{inventoryMonitor.error}</p>
      ) : inventoryMonitor.loading ? (
        <p className="rounded-xl bg-surface-container-high px-3 py-2 text-xs font-semibold text-on-surface-variant">
          Loading live category monitoring...
        </p>
      ) : filteredInventoryCategories.length === 0 ? (
        <p className="rounded-xl bg-surface-container-high px-3 py-2 text-xs font-semibold text-on-surface-variant">
          {query ? "No inventory categories matched your search." : "No inventory categories available yet."}
        </p>
      ) : (
        <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {filteredInventoryCategories.map((categoryRow) => (
            <li className="rounded-lg border border-outline-variant bg-surface-container-low p-3" key={categoryRow.name}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-on-surface">{categoryRow.name}</span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                  {categoryRow.total.toLocaleString()} Items
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest">
                <span className="rounded-md bg-tertiary-container/35 px-2 py-0.5 text-tertiary">In: {categoryRow.inStock}</span>
                <span className="rounded-md bg-primary-container/35 px-2 py-0.5 text-primary">Low: {categoryRow.lowStock}</span>
                <span className="rounded-md bg-error/15 px-2 py-0.5 text-error">Out: {categoryRow.outOfStock}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      </div>
      <button
        className="mt-5 w-full rounded bg-error py-3 font-headline text-sm font-bold uppercase tracking-widest text-white transition-colors hover:bg-error-container hover:text-on-error-container"
        onClick={() => onNavigate?.("inventory")}
        type="button"
      >
        Manage Inventory
      </button>
      </div>
      <div className="bg-surface-container-lowest rounded-lg p-6 border border-outline-variant relative overflow-hidden">
      <div className="relative z-10">
      <h3 className="text-xs font-label text-on-surface-variant uppercase tracking-widest mb-6">Commission Snapshot</h3>
      <div className="flex items-baseline gap-2 mb-2">
      <span className="text-4xl font-headline font-extrabold text-on-surface">{commissionSnapshotGrossLabel}</span>
      <span className="text-sm font-label text-tertiary">{commissionSnapshot.periodLabel}</span>
      </div>
      <div className="space-y-4 mt-8">
      <div className="flex justify-between items-center text-xs font-label">
      <span className="text-on-surface-variant">Platform Fee (15%)</span>
      <span className="text-on-surface">{commissionSnapshotPlatformFeeLabel}</span>
      </div>
      <div className="w-full bg-surface-container-lowest h-1.5 rounded-full">
      <div className="bg-tertiary h-1.5 rounded-full" style={{ width: `${commissionPlatformFeeWidth}%` }}></div>
      </div>
      <div className="flex justify-between items-center text-xs font-label">
      <span className="text-on-surface-variant">Rider Payouts (Confirmed)</span>
      <span className="text-on-surface">{commissionSnapshotRiderPayoutLabel}</span>
      </div>
      <div className="w-full bg-surface-container-lowest h-1.5 rounded-full">
      <div className="bg-secondary-container h-1.5 rounded-full" style={{ width: `${commissionRiderPayoutWidth}%` }}></div>
      </div>
      <div className="flex justify-between items-center text-xs font-label">
      <span className="text-on-surface-variant">Net Revenue</span>
      <span className="text-on-surface font-bold text-tertiary">{commissionSnapshotNetRevenueLabel}</span>
      </div>
      <p className="text-[10px] font-label uppercase tracking-wider text-on-surface-variant">
        {commissionSnapshot.loading
          ? "Syncing commission snapshot..."
          : commissionSnapshot.error
            ? `Snapshot note: ${commissionSnapshot.error}`
            : "Live snapshot synced from monthly sales and rider payout records."}
      </p>
      </div>
      </div>
      </div>
      </div>
      </div>
      </div>
      </main>

      {/* Refund Details Modal */}
      {refundModalData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-surface-container-highest/30 p-4" onClick={() => setRefundModalData(null)}>
          <div className="w-full max-w-2xl overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="border-b border-outline-variant px-8 py-6 flex items-center justify-between">
              <div>
                <h2 className="font-headline text-2xl font-black uppercase tracking-tight text-on-surface">Refund Details</h2>
                <p className="text-xs text-on-surface-variant mt-1">Customer claim for Order {refundModalData.order_id}</p>
              </div>
              <button onClick={() => setRefundModalData(null)} className="text-on-surface-variant hover:text-on-surface transition-colors" type="button">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <div className="p-8 space-y-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg bg-surface-container-low p-4 border border-outline-variant">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Customer</p>
                  <p className="mt-1 text-sm font-semibold text-on-surface">{refundModalData.customer_name}</p>
                </div>
                <div className="rounded-lg bg-surface-container-low p-4 border border-outline-variant">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Refund Amount</p>
                  <p className="mt-1 text-sm font-semibold text-primary">₱{Number(refundModalData.amount).toFixed(2)}</p>
                </div>
              </div>

              <div>
                <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Reason: {formatRefundReason(refundModalData.reason)}</p>
                <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4 text-sm text-on-surface leading-relaxed">
                  {refundModalData.description || "No additional description provided."}
                </div>
              </div>

              {refundModalImages.length > 0 && (
                <div>
                  <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Attached Proof</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {refundModalImages.map((img, i) => (
                      <img key={i} src={img} alt="Proof" className="w-full h-32 object-cover rounded-lg border border-outline-variant" />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-outline-variant bg-surface-container-low p-6 flex justify-end gap-4">
              <button
                onClick={() => {
                  setRefundModalData(null);
                  onNavigate?.("returnRequest");
                }}
                className="rounded-xl bg-primary px-6 py-3 text-xs font-bold uppercase tracking-widest text-on-primary transition-all hover:bg-primary/90"
                type="button"
              >
                Manage in Refunds
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
