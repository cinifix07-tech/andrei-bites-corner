import { useEffect, useMemo, useRef, useState } from "react";
import {
  fetchCustomerSupportContact,
  fetchCustomerOrders,
  fetchCustomerRefundRequests,
  fetchInventoryItems,
  fetchMenuCategoriesFromSupabaseTable,
  fetchMenuItems,
} from "../createClient";
import CustomerOrderSummary from "./customer-order-summary.jsx";
import CustomerSupportModal from "./customer-support-modal.jsx";
import "./customer.css";

const sideNavItems = [
  { icon: "dashboard", label: "Dashboard" },
  { icon: "restaurant_menu", label: "Menu", active: true },
  { icon: "local_shipping", label: "Active Orders" },
  { icon: "person", label: "Profile" },
  
];

const menuImageFallback = "https://via.placeholder.com/400x300?text=No+Image";
const heroImageFallback =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuC5N60cXt0Va30I2_EbbAWZgSrxRpywdexfpOoLbEjomCqxx5UF815YgwVni8-hmezPcFlEkMDj7Sgmosy-RoB2bcUasAIH8MFPbjjHQoYX9pyCYKU_KdamjXUHtyFXROI0nT3YZEezJYQ4M4jBvp0lgP5GDHZJTZcOcm5NtNPcxJK0fX7nRPem0iOSPkexDITyDRtyopa2jVsprT6gzK5l7w1vceXucg_KlY7oyxZdbH2HCLr7FmKVCJx4xwCyoxaFfxDk3X-hIro";

function readFirstText(...values) {
  return values.find((value) => typeof value === "string" && value.trim().length > 0)?.trim() || "";
}

function parseTimestamp(rawValue) {
  const timestamp = new Date(rawValue ?? "").getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function formatNotificationTime(timestamp) {
  if (!Number.isFinite(timestamp) || timestamp <= 0) {
    return "Just now";
  }

  const diffMs = Date.now() - timestamp;
  const diffMinutes = Math.floor(diffMs / (60 * 1000));
  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Date(timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function buildOrderNotification(order) {
  if (!order) return null;

  const orderId = String(order.order_id_custom || order.reference || order.id || order.order_id || "").trim();
  if (!orderId) {
    return null;
  }

  const status = String(order.status || order.order_status || "").trim().toLowerCase();
  const timestamp = parseTimestamp(order.updated_at || order.created_at || order.order_date);
  let title = "";
  let body = "";
  let icon = "notifications";

  if (status.includes("refund") || status.includes("disputed")) {
    title = `Update on Order #${orderId}`;
    body = `Refund status changed to ${status.replace(/_/g, " ")}.`;
    icon = "rule";
  } else if (status.includes("transit") || status.includes("delivering") || status.includes("assigned")) {
    title = `Order #${orderId} is on the way`;
    body = "Your order is currently in transit.";
    icon = "local_shipping";
  } else if (status.includes("completed") || status.includes("delivered")) {
    title = `Order #${orderId} was delivered`;
    body = "Enjoy your meal. You can submit feedback any time.";
    icon = "done_all";
  } else if (status.includes("pending") || status.includes("preparing") || status.includes("processing")) {
    title = `Order #${orderId} is being prepared`;
    body = "The kitchen is working on your order.";
    icon = "hourglass_top";
  } else {
    return null;
  }

  return {
    id: `order-${orderId}-${status || "update"}`,
    title,
    body,
    icon,
    timestamp,
    action: "track",
  };
}

function buildRefundNotification(refundRequest) {
  if (!refundRequest) return null;

  const refundId = String(refundRequest.id ?? "").trim();
  const orderId = String(refundRequest.order_id ?? "").trim() || "N/A";
  if (!refundId) {
    return null;
  }

  const status = String(refundRequest.status ?? "").trim().toLowerCase();
  const amount = Number(refundRequest.amount || 0).toFixed(2);
  const timestamp = parseTimestamp(refundRequest.updated_at || refundRequest.created_at);
  let title = `Refund request for Order #${orderId}`;
  let body = `Status: ${status || "pending"}. Amount: PHP ${amount}.`;
  let icon = "receipt_long";

  if (status === "approved") {
    title = `Refund approved for Order #${orderId}`;
    body = `Your refund of PHP ${amount} has been approved.`;
    icon = "check_circle";
  } else if (status === "rejected" || status === "disputed") {
    title = `Refund update for Order #${orderId}`;
    body = `Your request is marked as ${status}.`;
    icon = "error";
  } else if (status === "pending") {
    body = `We're reviewing your request for PHP ${amount}.`;
    icon = "pending_actions";
  }

  return {
    id: `refund-${refundId}-${status || "pending"}`,
    title,
    body,
    icon,
    timestamp,
    action: "none",
  };
}

function toPositiveCategoryId(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : null;
}

function resolveMenuCategoryId(item) {
  return (
    toPositiveCategoryId(item?.category_id) ??
    toPositiveCategoryId(item?.categoryId) ??
    toPositiveCategoryId(item?.categories_id) ??
    toPositiveCategoryId(item?.Category?.category_id) ??
    toPositiveCategoryId(item?.Category?.id) ??
    toPositiveCategoryId(item?.category?.category_id) ??
    toPositiveCategoryId(item?.category?.id) ??
    toPositiveCategoryId(item?.categories?.category_id) ??
    toPositiveCategoryId(item?.categories?.id) ??
    toPositiveCategoryId(item?.product_category?.category_id) ??
    toPositiveCategoryId(item?.product_category?.id) ??
    null
  );
}

function resolveInventoryStock(row) {
  const stockCandidates = [
    row?.current_stock_production,
    row?.current_stock,
    row?.stock,
    row?.quantity,
    row?.stock_in,
    row?.available_stock,
    row?.stocks,
  ]
    .map((value) => Number(value))
    .filter((value) => Number.isFinite(value))
    .map((value) => Math.max(0, Math.floor(value)));
  if (stockCandidates.length === 0) {
    return 0;
  }
  return Math.max(...stockCandidates);
}

function normalizeInventoryIdentifier(value) {
  const textCandidate = String(value ?? "").trim();
  return textCandidate || null;
}

function resolveInventoryItemIdentifier(row) {
  const candidates = [row?.item_id, row?.product_id, row?.menu_id, row?.sku, row?.code];
  for (const candidate of candidates) {
    const normalized = normalizeInventoryIdentifier(candidate);
    if (normalized) {
      return candidate;
    }
  }
  return null;
}

function resolveInventoryName(row) {
  return readFirstText(row?.item_name, row?.name, row?.product_name, row?.menu_name, row?.title, row?.label) || "";
}

function resolveInventoryCategory(row) {
  return (
    readFirstText(
      row?.item_category,
      row?.product_category,
      row?.category_name,
      row?.category,
      row?.Category?.name,
      row?.category?.name,
      row?.categories?.name,
      row?.Category?.category_name,
      row?.category?.category_name,
      row?.categories?.category_name,
    ) || ""
  );
}

const CATEGORY_ALIAS_IGNORED_WORDS = new Set([
  "production",
  "ingredient",
  "ingredients",
  "inventory",
  "stock",
  "stocks",
  "item",
  "items",
  "product",
  "products",
  "raw",
  "material",
  "materials",
  "unit",
  "units",
  "supply",
  "supplies",
]);
const LOW_STOCK_MIN = 1;
const LOW_STOCK_MAX = 20;
const IN_STOCK_MIN = 21;
const IN_STOCK_MAX = 1000;
const DRINKS_CATEGORY_ALIASES = [
  "drink",
  "drinks",
  "beverage",
  "beverages",
  "drinks production",
  "beverages production",
  "drinks station",
];
const DRINKS_TITLE_KEYWORDS = ["drink", "drinks", "beverage", "swakto", "swackto", "shake", "shakes", "milkshake"];
const COKE_CATEGORY_ALIASES = [
  "coke",
  "coca cola",
  "coke production",
  "coca cola production",
  "soft drinks production",
  "softdrinks production",
];
const COKE_TITLE_KEYWORDS = ["coke", "coca cola", "mismo"];
const PRODUCTION_CATEGORY_OVERRIDES = [
  {
    menuToken: "burger",
    productionCategoryAliases: [
      "burger",
      "burgers",
      "burger production",
      "burgers production",
    ],
  },
  {
    menuToken: "pizza",
    productionCategoryAliases: [
      "pizza",
      "pezza",
      "pizza production",
      "pezza production",
    ],
  },
  {
    menuToken: "pezza",
    productionCategoryAliases: [
      "pizza",
      "pezza",
      "pizza production",
      "pezza production",
    ],
  },
  {
    menuToken: "tempura",
    productionCategoryAliases: [
      "street foods",
      "street food",
      "street foods production",
      "street food production",
      "streetfoods",
    ],
  },
  {
    menuToken: "fries",
    productionCategoryAliases: [
      "fries",
      "french fries",
      "fries production",
      "french fries production",
    ],
  },
  {
    menuToken: "street food",
    productionCategoryAliases: [
      "street foods",
      "street food",
      "street foods production",
      "street food production",
      "streetfoods",
    ],
  },
  {
    menuToken: "street foods",
    productionCategoryAliases: [
      "street foods",
      "street food",
      "street foods production",
      "street food production",
      "streetfoods",
    ],
  },
  {
    menuToken: "drink",
    productionCategoryAliases: [
      "drink",
      "drinks",
      "beverage",
      "beverages",
      "drinks production",
      "beverages production",
      "drinks station",
    ],
  },
  {
    menuToken: "drinks",
    productionCategoryAliases: [
      "drink",
      "drinks",
      "beverage",
      "beverages",
      "drinks production",
      "beverages production",
      "drinks station",
    ],
  },
  {
    menuToken: "beverage",
    productionCategoryAliases: [
      "drink",
      "drinks",
      "beverage",
      "beverages",
      "drinks production",
      "beverages production",
      "drinks station",
    ],
  },
  {
    menuToken: "beverages",
    productionCategoryAliases: [
      "drink",
      "drinks",
      "beverage",
      "beverages",
      "drinks production",
      "beverages production",
      "drinks station",
    ],
  },
  {
    menuToken: "swakto",
    productionCategoryAliases: [
      "swakto",
      "drink",
      "drinks",
      "beverage",
      "beverages",
      "drinks production",
      "beverages production",
      "drinks station",
    ],
  },
  {
    menuToken: "shake",
    productionCategoryAliases: [
      "shake",
      "shakes",
      "milkshake",
      "drink",
      "drinks",
      "beverage",
      "beverages",
      "drinks production",
      "beverages production",
      "drinks station",
    ],
  },
  {
    menuToken: "coke",
    productionCategoryAliases: [
      "coke",
      "coca cola",
      "coke production",
      "coca cola production",
      "beverages production",
      "drinks production",
    ],
  },
  {
    menuToken: "coca cola",
    productionCategoryAliases: [
      "coke",
      "coca cola",
      "coke production",
      "coca cola production",
      "beverages production",
      "drinks production",
    ],
  },
  {
    menuToken: "mismo",
    productionCategoryAliases: [
      "mismo",
      "coke",
      "coca cola",
      "coke production",
      "coca cola production",
      "beverages production",
      "drinks production",
    ],
  },
];

function normalizeCategoryLabel(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function normalizeCategoryToken(token) {
  const normalizedToken = String(token ?? "").trim().toLowerCase();

  if (normalizedToken.length > 3 && normalizedToken.endsWith("s")) {
    return normalizedToken.slice(0, -1);
  }

  return normalizedToken;
}

function buildCategoryAliases(value) {
  const normalizedLabel = normalizeCategoryLabel(value);

  if (!normalizedLabel) {
    return [];
  }

  const rawTokens = normalizedLabel.split(" ").filter(Boolean);
  const singularTokens = rawTokens.map((token) => normalizeCategoryToken(token)).filter(Boolean);
  const meaningfulTokens = singularTokens.filter((token) => !CATEGORY_ALIAS_IGNORED_WORDS.has(token));
  const aliases = new Set([normalizedLabel]);

  if (singularTokens.length > 0) {
    aliases.add(singularTokens.join(" "));
  }

  if (meaningfulTokens.length > 0) {
    aliases.add(meaningfulTokens.join(" "));
    if (meaningfulTokens.length === 1) {
      aliases.add(meaningfulTokens[0]);
    }
  }

  return Array.from(aliases).filter(Boolean);
}

function normalizeNameForMatch(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function addEntryToLookupMap(lookupMap, key, entry) {
  if (!key) {
    return;
  }
  const existingEntries = lookupMap.get(key);
  if (Array.isArray(existingEntries)) {
    existingEntries.push(entry);
    return;
  }
  lookupMap.set(key, [entry]);
}

function hasCategoryAliasOverlap(firstAliases = [], secondAliases = []) {
  if (!Array.isArray(firstAliases) || !Array.isArray(secondAliases) || firstAliases.length === 0 || secondAliases.length === 0) {
    return false;
  }
  const firstSet = new Set(firstAliases);
  return secondAliases.some((alias) => firstSet.has(alias));
}

function pickHighestStockEntry(entries = []) {
  if (!Array.isArray(entries) || entries.length === 0) {
    return null;
  }
  return [...entries].sort((firstEntry, secondEntry) => Number(secondEntry.stock) - Number(firstEntry.stock))[0] ?? null;
}

function resolveProductionCategoryAliasesForMenuItem(menuItem) {
  const aliasSet = new Set(buildCategoryAliases(menuItem?.category));
  const normalizedTitle = normalizeNameForMatch(menuItem?.title);

  PRODUCTION_CATEGORY_OVERRIDES.forEach((overrideEntry) => {
    const normalizedMenuToken = normalizeNameForMatch(overrideEntry?.menuToken);
    if (!normalizedTitle || !normalizedMenuToken || !normalizedTitle.includes(normalizedMenuToken)) {
      return;
    }

    (Array.isArray(overrideEntry?.productionCategoryAliases) ? overrideEntry.productionCategoryAliases : []).forEach(
      (categoryAlias) => {
        buildCategoryAliases(categoryAlias).forEach((alias) => aliasSet.add(alias));
      },
    );
  });

  const hasDrinkKeyword = DRINKS_TITLE_KEYWORDS.some((keyword) => {
    const normalizedKeyword = normalizeNameForMatch(keyword);
    return normalizedTitle && normalizedKeyword && normalizedTitle.includes(normalizedKeyword);
  });
  if (hasDrinkKeyword) {
    DRINKS_CATEGORY_ALIASES.forEach((categoryAlias) => {
      buildCategoryAliases(categoryAlias).forEach((alias) => aliasSet.add(alias));
    });
  }
  const hasCokeKeyword = COKE_TITLE_KEYWORDS.some((keyword) => {
    const normalizedKeyword = normalizeNameForMatch(keyword);
    return normalizedTitle && normalizedKeyword && normalizedTitle.includes(normalizedKeyword);
  });
  if (hasCokeKeyword) {
    COKE_CATEGORY_ALIASES.forEach((categoryAlias) => {
      buildCategoryAliases(categoryAlias).forEach((alias) => aliasSet.add(alias));
    });
  }

  return Array.from(aliasSet).filter(Boolean);
}

function isDrinkProductionMenuItem(menuItem) {
  const aliases = resolveProductionCategoryAliasesForMenuItem(menuItem);
  const normalizedAliasSet = new Set(aliases.map((alias) => normalizeCategoryLabel(alias)));
  return DRINKS_CATEGORY_ALIASES.some((candidateAlias) =>
    normalizedAliasSet.has(normalizeCategoryLabel(candidateAlias)),
  );
}

function isCokeProductionMenuItem(menuItem) {
  const aliases = resolveProductionCategoryAliasesForMenuItem(menuItem);
  const normalizedAliasSet = new Set(aliases.map((alias) => normalizeCategoryLabel(alias)));
  return COKE_CATEGORY_ALIASES.some((candidateAlias) =>
    normalizedAliasSet.has(normalizeCategoryLabel(candidateAlias)),
  );
}

function resolveStockStateFromSpecificProduction(stockValue) {
  const safeStock = Math.max(0, Math.floor(Number(stockValue) || 0));

  if (safeStock <= 0) {
    return "out_of_stock";
  }

  if (safeStock >= LOW_STOCK_MIN && safeStock <= LOW_STOCK_MAX) {
    return "low_stock";
  }

  if (safeStock >= IN_STOCK_MIN && safeStock <= IN_STOCK_MAX) {
    return "in_stock";
  }

  return "in_stock";
}

function buildInventoryLookup(rows) {
  const byIdentifier = new Map();
  const byName = new Map();
  const categoryAliasBestStock = new Map();
  const allEntries = [];

  (Array.isArray(rows) ? rows : []).forEach((row) => {
    const normalizedIdentifier = normalizeInventoryIdentifier(resolveInventoryItemIdentifier(row));
    const normalizedName = normalizeNameForMatch(resolveInventoryName(row));
    const stock = resolveInventoryStock(row);
    const category = resolveInventoryCategory(row);
    const categoryAliases = buildCategoryAliases(category);
    const normalizedRow = {
      stock,
      name: resolveInventoryName(row),
      category,
      categoryAliases,
      status: String(row?.status ?? "").trim().toLowerCase(),
    };
    allEntries.push(normalizedRow);

    if (normalizedIdentifier) {
      const normalizedKey = normalizedIdentifier.toLowerCase();
      addEntryToLookupMap(byIdentifier, normalizedKey, normalizedRow);
    }
    if (normalizedName) {
      addEntryToLookupMap(byName, normalizedName, normalizedRow);
    }

    categoryAliases.forEach((alias) => {
      const currentBestStock = categoryAliasBestStock.get(alias);
      if (currentBestStock === undefined || stock > currentBestStock) {
        categoryAliasBestStock.set(alias, stock);
      }
    });
  });

  return {
    byIdentifier,
    byName,
    categoryAliasBestStock,
    allEntries,
  };
}

function resolveInventoryEntryForMenuItem(menuItem, inventoryLookup) {
  const menuCategoryAliases = resolveProductionCategoryAliasesForMenuItem(menuItem);
  const categoryScopedEntries = (entries) => {
    if (!Array.isArray(entries) || entries.length === 0) {
      return [];
    }
    if (menuCategoryAliases.length === 0) {
      return entries;
    }

    const strictMatches = entries.filter((entry) =>
      hasCategoryAliasOverlap(entry?.categoryAliases, menuCategoryAliases),
    );
    if (strictMatches.length > 0) {
      return strictMatches;
    }

    const entriesWithoutCategory = entries.filter(
      (entry) => !Array.isArray(entry?.categoryAliases) || entry.categoryAliases.length === 0,
    );
    return entriesWithoutCategory;
  };

  const identifierCandidates = [
    menuItem?.menuId,
    menuItem?.id,
    typeof menuItem?.id === "string" && menuItem.id.startsWith("menu-") ? menuItem.id.slice(5) : "",
  ]
    .map((value) => normalizeInventoryIdentifier(value))
    .filter(Boolean);

  for (const identifierCandidate of identifierCandidates) {
    const normalizedIdentifierCandidate = String(identifierCandidate).toLowerCase();
    if (inventoryLookup.byIdentifier.has(normalizedIdentifierCandidate)) {
      const identifierMatches = categoryScopedEntries(inventoryLookup.byIdentifier.get(normalizedIdentifierCandidate));
      const bestIdentifierMatch = pickHighestStockEntry(identifierMatches);
      if (bestIdentifierMatch) {
        return bestIdentifierMatch;
      }
    }
  }

  const normalizedTitle = normalizeNameForMatch(menuItem?.title);
  if (normalizedTitle && inventoryLookup.byName.has(normalizedTitle)) {
    const nameMatches = categoryScopedEntries(inventoryLookup.byName.get(normalizedTitle));
    const bestNameMatch = pickHighestStockEntry(nameMatches);
    if (bestNameMatch) {
      return bestNameMatch;
    }
  }

  if (normalizedTitle) {
    const fuzzyMatches = (Array.isArray(inventoryLookup.allEntries) ? inventoryLookup.allEntries : []).filter((entry) => {
      const entryName = normalizeNameForMatch(entry?.name ?? "");
      if (!entryName) {
        return false;
      }
      return entryName.includes(normalizedTitle) || normalizedTitle.includes(entryName);
    });

    const categoryFuzzyMatches = categoryScopedEntries(fuzzyMatches);
    if (categoryFuzzyMatches.length > 0) {
      return pickHighestStockEntry(categoryFuzzyMatches);
    }
  }

  return null;
}

function resolveCategorySpecificProductionStock(menuItem, inventoryLookup) {
  const menuAliases = resolveProductionCategoryAliasesForMenuItem(menuItem);

  if (menuAliases.length === 0) {
    return null;
  }

  const exactAliasStocks = [];

  for (const alias of menuAliases) {
    if (inventoryLookup.categoryAliasBestStock.has(alias)) {
      exactAliasStocks.push(Number(inventoryLookup.categoryAliasBestStock.get(alias)));
    }
  }

  const normalizedStockValues = exactAliasStocks
    .filter((value) => Number.isFinite(value))
    .map((value) => Math.max(0, Math.floor(value)));

  if (normalizedStockValues.length === 0) {
    return null;
  }

  return Math.max(...normalizedStockValues);
}

function toPriceNumber(value) {
  const normalized = String(value ?? "").replace(/[^\d.-]/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatPhpPrice(value) {
  return `\u20B1${toPriceNumber(value).toFixed(2)}`;
}

function resolveOrderItemKey(item) {
  const menuId = Number(item?.menuId ?? item?.menu_id ?? item?.id);
  if (Number.isFinite(menuId) && menuId > 0) {
    return `menu-${Math.floor(menuId)}`;
  }
  return `title-${String(item?.title ?? item?.name ?? "").trim().toLowerCase()}`;
}

function resolveItemCartQuantity(item, cartQuantityByKey) {
  const itemKey = resolveOrderItemKey(item);
  return Number(cartQuantityByKey.get(itemKey) || 0);
}

function resolveItemStockPresentation(item, cartQuantityByKey) {
  const stockLimit = Number(item?.stockLimit);
  const hasStockLimit = Number.isFinite(stockLimit) && stockLimit >= 0;
  const normalizedStockLimit = hasStockLimit ? Math.max(0, Math.floor(stockLimit)) : null;
  const cartQuantity = resolveItemCartQuantity(item, cartQuantityByKey);
  const remainingQuantity = normalizedStockLimit === null ? null : Math.max(0, normalizedStockLimit - cartQuantity);
  const limitReached = normalizedStockLimit !== null && cartQuantity >= normalizedStockLimit;
  const canAddMore = Boolean(item?.available) && !limitReached;
  const stockLabelPrefix = isCokeProductionMenuItem(item)
    ? "Coke Production Stock"
    : isDrinkProductionMenuItem(item)
      ? "Drinks Production Stock"
      : null;

  if (!item?.available || normalizedStockLimit === 0) {
    return {
      stockText: stockLabelPrefix ? `${stockLabelPrefix}: Out of Stock` : "Out of Stock",
      stockToneClass: "text-error",
      buttonText: "NOT AVAILABLE",
      canAddMore: false,
      remainingQuantity: 0,
    };
  }

  if (item?.stockState === "low_stock") {
    return {
      stockText:
        stockLabelPrefix
          ? remainingQuantity !== null
            ? `${stockLabelPrefix}: ${remainingQuantity} left`
            : `${stockLabelPrefix}: Low Stock`
          : remainingQuantity !== null
            ? `Low Stock - ${remainingQuantity} left`
            : "Low Stock",
      stockToneClass: "text-on-surface-variant",
      buttonText: canAddMore ? "ADD TO ORDER" : "MAX STOCK REACHED",
      canAddMore,
      remainingQuantity,
    };
  }

  return {
    stockText:
      stockLabelPrefix
        ? remainingQuantity !== null
          ? `${stockLabelPrefix}: ${remainingQuantity} left`
          : `${stockLabelPrefix}: Available`
        : remainingQuantity !== null
          ? `In Stock - ${remainingQuantity} left`
          : "In Stock",
    stockToneClass: "text-on-surface",
    buttonText: canAddMore ? "ADD TO ORDER" : "MAX STOCK REACHED",
    canAddMore,
    remainingQuantity,
  };
}

function CustomerDeskMenu({
  customerUser,
  onNavigateDashboard,
  onNavigateMenu,
  onNavigateTrack,
  onNavigateProfile,
  onNavigateSettings,
  onNavigateSupport,
  onGoOffline,
  onLogout,
  onOpenSettings,
  onAddToOrder,
  orderItems,
  onRemoveOrderItem,
  onUpdateOrderQuantity,
  onClearOrder,
  onViewOrder,
}) {
  const sideItemActions = {
    Dashboard: onNavigateDashboard,
    Menu: onNavigateMenu,
    "Active Orders": onNavigateTrack,
    Profile: onNavigateProfile,
    Settings: onNavigateSettings ?? onOpenSettings,
    Support: onNavigateSupport,
  };

  const handleSideItemClick = (label) => {
    setIsMobileSidebarOpen(false);
    sideItemActions[label]?.();
  };

  const normalizeMenuId = (item) => {
    const rawValue = item?.menuId ?? item?.menu_id ?? item?.id ?? item?.item_id ?? item?.product_id;
    const numericValue = Number(rawValue);
    return Number.isFinite(numericValue) && numericValue > 0 ? numericValue : null;
  };

  const [menuItems, setMenuItems] = useState([]);
  const [menuCategories, setMenuCategories] = useState([]);
  const [inventoryRows, setInventoryRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeCategoryKey, setActiveCategoryKey] = useState("all");
  const [showCart, setShowCart] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [orders, setOrders] = useState([]);
  const [refundRequests, setRefundRequests] = useState([]);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [supportContact, setSupportContact] = useState({
    fullName: "Admin Support",
    mobileNumber: "",
    email: "",
  });
  const [supportLoading, setSupportLoading] = useState(false);
  const [supportError, setSupportError] = useState("");
  const [lastSeenNotificationAt, setLastSeenNotificationAt] = useState(() => {
    if (typeof window === "undefined") {
      return 0;
    }

    const lookupKey = `abc_customer_notifications_seen_${String(
      customerUser?.user_id ?? customerUser?.id ?? customerUser?.customer_id ?? customerUser?.email ?? "guest",
    ).toLowerCase()}`;
    const storedValue = Number(window.localStorage.getItem(lookupKey) || 0);
    return Number.isFinite(storedValue) && storedValue > 0 ? storedValue : 0;
  });
  const notificationPanelRef = useRef(null);

  const safeOrderItems = useMemo(() => (Array.isArray(orderItems) ? orderItems : []), [orderItems]);
  const totalItems = safeOrderItems.reduce((sum, item) => sum + (Number(item?.quantity) || 0), 0);
  const customerUserId =
    customerUser?.user_id ??
    customerUser?.id ??
    customerUser?.customer_id ??
    null;
  const customerEmail = String(customerUser?.email ?? "").trim();
  const notificationStorageKey = useMemo(
    () => `abc_customer_notifications_seen_${String(customerUserId ?? customerEmail ?? "guest").toLowerCase()}`,
    [customerEmail, customerUserId],
  );
  const cartQuantityByKey = useMemo(() => {
    const quantityMap = new Map();
    safeOrderItems.forEach((item) => {
      const itemKey = resolveOrderItemKey(item);
      const currentQuantity = Number(quantityMap.get(itemKey) || 0);
      const nextQuantity = Math.max(0, Math.floor(Number(item?.quantity) || 0));
      quantityMap.set(itemKey, currentQuantity + nextQuantity);
    });
    return quantityMap;
  }, [safeOrderItems]);

  const handleAddToOrder = (item) => {
    if (!onAddToOrder) {
      return;
    }

    const itemKey = resolveOrderItemKey(item);
    const currentCartQuantity = Number(cartQuantityByKey.get(itemKey) || 0);
    const stockLimit = Number(item?.stockLimit);
    const hasStockLimit = Number.isFinite(stockLimit) && stockLimit >= 0;

    if (hasStockLimit && currentCartQuantity >= stockLimit) {
      return;
    }

    onAddToOrder({
      id: item.title + Date.now(),
      menuId: item.menuId ?? null,
      title: item.title,
      price: parseFloat(String(item.price).replace(/[^\d.-]/g, "")) || 0,
      image: item.image,
      description: item.description,
      quantity: 1,
      notes: "",
    });
  };

  useEffect(() => {
    const loadMenuItems = async () => {
      try {
        setLoading(true);
        const [menuResult, categoriesResult, inventoryResult] = await Promise.all([
          fetchMenuItems(),
          fetchMenuCategoriesFromSupabaseTable(),
          fetchInventoryItems({ preferredTableName: "inventory_items" }),
        ]);
        if (menuResult.error) {
          setError(menuResult.error.message);
          setMenuItems([]);
        } else {
          const normalizedCategories = Array.isArray(categoriesResult?.categories) ? categoriesResult.categories : [];
          const categoryLabelById = new Map();
          normalizedCategories.forEach((category) => {
            const id = Number(category?.id ?? category?.category_id);
            const label = readFirstText(category?.label, category?.name, category?.category_name);
            if (Number.isFinite(id) && id > 0 && label) {
              categoryLabelById.set(id, label);
            }
          });

          const normalizedCategoryRows = normalizedCategories
            .map((category) => ({
              id: toPositiveCategoryId(category?.id ?? category?.category_id),
              label: readFirstText(category?.label, category?.name, category?.category_name),
            }))
            .filter((category) => category.id && category.label);

          // Map Supabase data and skip rows with no valid product name.
          const mappedItems = (menuResult.items || [])
            .map((item) => {
              const title = readFirstText(
                item.productname,
                item.product_name,
                item.productName,
                item.item_name,
                item.itemName,
                item.name,
                item.title,
                item?.Product?.productname,
                item?.Product?.product_name,
                item?.Product?.productName,
                item?.Product?.name,
                item?.product?.productname,
                item?.product?.product_name,
                item?.product?.productName,
                item?.product?.name,
              );

              if (!title) {
                return null;
              }

              const resolvedCategoryId = resolveMenuCategoryId(item);
              const categoryFromId =
                Number.isFinite(resolvedCategoryId) && resolvedCategoryId > 0
                  ? categoryLabelById.get(resolvedCategoryId) || ""
                  : "";

              return {
                menuId: normalizeMenuId(item),
                title,
                price: item.price ? `${item.price}` : "0",
                description: item.description || "",
                image: item.image_url || item.image || menuImageFallback,
                category: readFirstText(
                  item?.category_name,
                  item?.category,
                  item?.category?.name,
                  item?.categories?.name,
                  item?.Category?.category_name,
                  item?.category?.category_name,
                  item?.categories?.category_name,
                  item?.product_category?.name,
                  categoryFromId,
                ),
                categoryId: resolvedCategoryId,
                favorite: item.is_favorite || item.favorite || false,
                createdAt: Date.parse(item.created_at || item.createdAt || item.updated_at || item.updatedAt || ""),
              };
            })
            .filter(Boolean);
          setMenuCategories(normalizedCategoryRows);
          setMenuItems(mappedItems);
          setInventoryRows(Array.isArray(inventoryResult?.items) ? inventoryResult.items : []);
          setError(null);
        }
      } catch (err) {
        setError(err.message || "Failed to load menu");
        setMenuItems([]);
      } finally {
        setLoading(false);
      }
    };

    loadMenuItems();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(notificationStorageKey, String(lastSeenNotificationAt || 0));
  }, [lastSeenNotificationAt, notificationStorageKey]);

  useEffect(() => {
    let isMounted = true;
    const loadOrders = async () => {
      if (!customerUserId && !customerEmail) {
        return;
      }

      const { orders: fetchedOrders, error: fetchOrdersError } = await fetchCustomerOrders({
        customerUserId,
        customerEmail,
        limit: 50,
      });

      if (!isMounted || fetchOrdersError) {
        return;
      }

      setOrders(Array.isArray(fetchedOrders) ? fetchedOrders : []);
    };

    loadOrders();
    return () => {
      isMounted = false;
    };
  }, [customerUserId, customerEmail]);

  useEffect(() => {
    let isMounted = true;
    const loadRefundRequests = async () => {
      const { requests: fetchedRefundRequests, error: fetchRefundError } = await fetchCustomerRefundRequests({
        customerEmail,
        limit: 25,
      });

      if (!isMounted || fetchRefundError) {
        return;
      }

      setRefundRequests(Array.isArray(fetchedRefundRequests) ? fetchedRefundRequests : []);
    };

    loadRefundRequests();
    const intervalId = setInterval(loadRefundRequests, 30000);
    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [customerEmail]);

  useEffect(() => {
    let isMounted = true;

    const loadSupportContact = async () => {
      setSupportLoading(true);
      const { contact, error: supportContactError } = await fetchCustomerSupportContact();
      if (!isMounted) {
        return;
      }

      setSupportContact({
        fullName: String(contact?.fullName ?? "Admin Support").trim() || "Admin Support",
        mobileNumber: String(contact?.mobileNumber ?? "").trim(),
        email: String(contact?.email ?? "").trim(),
      });
      setSupportError(supportContactError?.message ? String(supportContactError.message) : "");
      setSupportLoading(false);
    };

    loadSupportContact();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const handleDocumentClick = (event) => {
      if (!notificationPanelRef.current) {
        return;
      }

      if (!notificationPanelRef.current.contains(event.target)) {
        setIsNotificationOpen(false);
      }
    };

    if (isNotificationOpen) {
      document.addEventListener("mousedown", handleDocumentClick);
    }

    return () => {
      document.removeEventListener("mousedown", handleDocumentClick);
    };
  }, [isNotificationOpen]);

  const inventoryLookup = useMemo(() => buildInventoryLookup(inventoryRows), [inventoryRows]);

  const menuItemsWithAvailability = useMemo(
    () =>
      menuItems.map((item) => {
        const inventoryEntry = resolveInventoryEntryForMenuItem(item, inventoryLookup);
        const hasInventoryEntry = Boolean(inventoryEntry);
        const itemLevelStock = hasInventoryEntry
          ? Math.max(0, Math.floor(Number(inventoryEntry.stock)))
          : null;
        const categoryLevelStock = resolveCategorySpecificProductionStock(item, inventoryLookup);
        const specificProductionStockCandidates = [itemLevelStock, categoryLevelStock]
          .filter((value) => Number.isFinite(Number(value)) && Number(value) >= 0)
          .map((value) => Math.max(0, Math.floor(Number(value))));
        const specificProductionStock =
          specificProductionStockCandidates.length > 0
            ? Math.max(...specificProductionStockCandidates)
            : null;
        const stockState =
          specificProductionStock === null || specificProductionStock === undefined
            ? "in_stock"
            : resolveStockStateFromSpecificProduction(specificProductionStock);
        const available = stockState !== "out_of_stock";
        const stockLimit =
          Number.isFinite(Number(specificProductionStock)) && Number(specificProductionStock) >= 0
            ? Math.max(0, Math.floor(Number(specificProductionStock)))
            : null;

        return {
          ...item,
          available,
          stockState,
          stockLimit,
        };
      }),
    [menuItems, inventoryLookup],
  );

  const categoryFilterOptions = useMemo(() => {
    const tableOptions = menuCategories.map((category) => ({
      key: `id-${category.id}`,
      categoryId: category.id,
      label: category.label,
    }));

    if (tableOptions.length > 0) {
      return [{ key: "all", categoryId: null, label: "ALL" }, ...tableOptions];
    }

    const fallbackByLabel = new Map();
    menuItems.forEach((menuItem) => {
      const label = readFirstText(menuItem?.category);
      if (!label) {
        return;
      }
      const key = normalizeCategoryLabel(label);
      if (!key || fallbackByLabel.has(key)) {
        return;
      }
      fallbackByLabel.set(key, {
        key: `label-${key}`,
        categoryId: null,
        label: label.toUpperCase(),
      });
    });

    return [{ key: "all", categoryId: null, label: "ALL" }, ...Array.from(fallbackByLabel.values())];
  }, [menuCategories, menuItems]);

  const activeCategoryFilter = useMemo(
    () => categoryFilterOptions.find((option) => option.key === activeCategoryKey) ?? categoryFilterOptions[0] ?? null,
    [activeCategoryKey, categoryFilterOptions],
  );

  useEffect(() => {
    if (!categoryFilterOptions.some((option) => option.key === activeCategoryKey)) {
      setActiveCategoryKey("all");
    }
  }, [activeCategoryKey, categoryFilterOptions]);

  const filteredMenuItems = useMemo(() => {
    if (!activeCategoryFilter || activeCategoryFilter.key === "all") {
      return menuItemsWithAvailability;
    }

    if (activeCategoryFilter.categoryId) {
      return menuItemsWithAvailability.filter((item) => item.categoryId === activeCategoryFilter.categoryId);
    }

    const selectedAliases = new Set(buildCategoryAliases(activeCategoryFilter.label));
    return menuItemsWithAvailability.filter((item) => buildCategoryAliases(item.category).some((alias) => selectedAliases.has(alias)));
  }, [activeCategoryFilter, menuItemsWithAvailability]);

  const featuredMenuItem = useMemo(() => {
    if (!Array.isArray(menuItems) || menuItems.length === 0) {
      return null;
    }

    return [...menuItems]
      .filter((item) => item?.image && item.image !== menuImageFallback)
      .sort((first, second) => {
        const firstCreatedAt = Number.isFinite(first?.createdAt) ? first.createdAt : 0;
        const secondCreatedAt = Number.isFinite(second?.createdAt) ? second.createdAt : 0;
        if (secondCreatedAt !== firstCreatedAt) {
          return secondCreatedAt - firstCreatedAt;
        }

        const firstMenuId = Number(first?.menuId) || 0;
        const secondMenuId = Number(second?.menuId) || 0;
        return secondMenuId - firstMenuId;
      })[0] ?? null;
  }, [menuItems]);
  const notificationItems = useMemo(() => {
    const rows = [];

    for (const order of orders) {
      const item = buildOrderNotification(order);
      if (item) rows.push(item);
    }

    for (const refundRequest of refundRequests) {
      const item = buildRefundNotification(refundRequest);
      if (item) rows.push(item);
    }

    return rows
      .sort((left, right) => right.timestamp - left.timestamp)
      .slice(0, 12);
  }, [orders, refundRequests]);
  const unreadNotificationCount = useMemo(
    () => notificationItems.filter((item) => item.timestamp > lastSeenNotificationAt).length,
    [lastSeenNotificationAt, notificationItems],
  );

  const handleStockBoundOrderQuantityUpdate = (index, nextQuantity) => {
    const currentItem = safeOrderItems[index];
    if (!currentItem) {
      return;
    }

    const itemKey = resolveOrderItemKey(currentItem);
    const rawRequestedQuantity = Math.max(0, Math.floor(Number(nextQuantity) || 0));
    if (rawRequestedQuantity <= 0) {
      onUpdateOrderQuantity?.(index, rawRequestedQuantity);
      return;
    }

    const matchingMenuItem = menuItemsWithAvailability.find(
      (menuItem) => resolveOrderItemKey(menuItem) === itemKey,
    );
    const stockLimit = Number(matchingMenuItem?.stockLimit);
    const hasStockLimit = Number.isFinite(stockLimit) && stockLimit >= 0;

    if (!hasStockLimit) {
      onUpdateOrderQuantity?.(index, rawRequestedQuantity);
      return;
    }

    const totalQuantityInCart = Number(cartQuantityByKey.get(itemKey) || 0);
    const currentItemQuantity = Math.max(0, Math.floor(Number(currentItem?.quantity) || 0));
    const otherItemsQuantity = Math.max(0, totalQuantityInCart - currentItemQuantity);
    const maxAllowedForThisRow = Math.max(0, stockLimit - otherItemsQuantity);
    const boundedQuantity = Math.min(rawRequestedQuantity, maxAllowedForThisRow);
    onUpdateOrderQuantity?.(index, boundedQuantity);
  };

  const handleNotificationToggle = () => {
    setIsNotificationOpen((previous) => {
      const next = !previous;
      if (next) {
        setLastSeenNotificationAt(Date.now());
      }
      return next;
    });
  };

  const handleNotificationItemClick = (item) => {
    if (item?.action === "track") {
      onNavigateTrack?.();
    }
    setIsNotificationOpen(false);
  };

  return (
    <div className="customer-shell overflow-x-hidden bg-background font-body text-on-surface selection:bg-error-container selection:text-white">
      {isMobileSidebarOpen ? (
        <button
          aria-label="Close sidebar"
          className="fixed inset-0 z-[45] bg-surface-container-highest/35 lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
          type="button"
        />
      ) : null}

      <aside className={`fixed left-0 top-0 z-50 h-screen w-[88vw] max-w-72 flex-col border-r border-outline-variant bg-surface py-8 shadow-[24px_0_48px_rgba(0,0,0,0.08)] ${isMobileSidebarOpen ? "flex" : "hidden"} lg:w-72 lg:flex`}>
        <div className="mb-12 px-8">
          <h1 className="font-headline text-2xl font-black tracking-tighter text-error italic uppercase">ANDREI BITES</h1>
          <p className="mt-1 font-headline text-[10px] font-bold tracking-[0.2em] text-on-surface-variant">CORNER</p>
        </div>

        <nav className="flex-1 space-y-1 px-4">
          {sideNavItems.map((item) => {
            const itemClassName = item.active
              ? "my-1 flex items-center gap-4 rounded-r-full border-l-4 border-error bg-error px-6 py-4 font-body text-on-primary"
              : "flex items-center gap-4 px-6 py-4 font-body text-on-surface-variant transition-all duration-300 hover:translate-x-1 hover:bg-surface-container-low hover:text-on-surface";
            const hasAction = Boolean(sideItemActions[item.label]);

            if (hasAction) {
              return (
                <button
                  key={item.label}
                  className={`${itemClassName} w-full text-left`}
                  onClick={() => handleSideItemClick(item.label)}
                  type="button"
                >
                  <span className="material-symbols-outlined">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            }

            return (
              <a key={item.label} className={itemClassName} href="#">
                <span className="material-symbols-outlined">{item.icon}</span>
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="mt-auto px-4">
          <button
            className="mb-6 w-full rounded-lg bg-error py-4 font-label text-sm font-bold tracking-widest text-on-primary uppercase transition-all hover:bg-error/90 active:scale-95"
            onClick={() => setIsSupportModalOpen(true)}
            type="button"
          >
            Customer Support
          </button>
          <button
            className="flex w-full items-center gap-4 px-6 py-4 font-body text-on-surface-variant transition-all duration-300 hover:text-error"
            onClick={() => onLogout?.()}
            type="button"
          >
            <span className="material-symbols-outlined">logout</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="min-h-screen bg-surface lg:ml-72">
        <header className="fixed top-0 right-0 z-30 flex h-16 w-full items-center justify-between border-b border-outline-variant/50 bg-surface/95 px-4 backdrop-blur-xl sm:h-20 sm:px-6 lg:w-[calc(100%-18rem)] lg:px-12">
          <div className="flex items-center gap-3 sm:gap-6 lg:gap-10">
            <button
              className="inline-flex items-center gap-2 rounded-full border border-outline-variant px-3 py-2 text-on-surface transition-colors hover:bg-surface-container lg:hidden"
              onClick={() => setIsMobileSidebarOpen((previous) => !previous)}
              type="button"
            >
              <span className="material-symbols-outlined text-lg">menu</span>
             
            </button>
            <span className="font-headline text-xs font-black tracking-[0.22em] text-error uppercase sm:text-sm">Menu</span>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <div className="flex items-center gap-1.5 sm:gap-4">
              <div className="relative" ref={notificationPanelRef}>
                <button
                  className="relative rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container"
                  onClick={handleNotificationToggle}
                  type="button"
                >
                  <span className="material-symbols-outlined">notifications</span>
                  {unreadNotificationCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full bg-error px-1.5 py-0.5 text-center text-[10px] font-bold leading-none text-white">
                      {unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}
                    </span>
                  )}
                </button>

                {isNotificationOpen && (
                  <div className="absolute right-0 top-12 z-50 w-[320px] max-w-[85vw] overflow-hidden rounded-xl border border-outline-variant bg-surface shadow-2xl">
                    <div className="flex items-center justify-between border-b border-outline-variant px-4 py-3">
                      <p className="text-xs font-bold uppercase tracking-widest text-on-surface">Notifications</p>
                      <button
                        className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant transition-colors hover:text-on-surface"
                        onClick={() => setLastSeenNotificationAt(Date.now())}
                        type="button"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                      {notificationItems.length === 0 ? (
                        <p className="px-4 py-6 text-center text-xs text-on-surface-variant">No notifications yet.</p>
                      ) : (
                        notificationItems.map((item) => {
                          const isUnread = item.timestamp > lastSeenNotificationAt;
                          return (
                            <button
                              key={item.id}
                              className={`flex w-full items-start gap-3 border-b border-outline-variant/40 px-4 py-3 text-left transition-colors hover:bg-surface-container-low ${
                                isUnread ? "bg-error-container/30" : ""
                              }`}
                              onClick={() => handleNotificationItemClick(item)}
                              type="button"
                            >
                              <span className="material-symbols-outlined mt-0.5 text-sm text-error">{item.icon}</span>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold text-on-surface">{item.title}</p>
                                <p className="mt-0.5 line-clamp-2 text-[11px] text-on-surface-variant">{item.body}</p>
                                <p className="mt-1 text-[10px] uppercase tracking-wide text-on-surface-variant">
                                  {formatNotificationTime(item.timestamp)}
                                </p>
                              </div>
                              {isUnread && <span className="mt-1 h-2 w-2 rounded-full bg-error" />}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                className="relative rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container"
                onClick={() => setShowCart((prev) => !prev)}
                type="button"
              >
                <span className="material-symbols-outlined">shopping_bag</span>
                {totalItems > 0 && (
                  <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-error px-1.5 py-0.5 text-center font-headline text-[10px] font-black leading-none text-white">
                    {totalItems}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        <div className="space-y-8 p-4 pb-20 pt-20 sm:space-y-12 sm:p-8 sm:pt-24">
          <section className="group relative flex h-[280px] items-end overflow-hidden rounded-xl border border-outline-variant/30 p-5 sm:h-[400px] sm:p-12">
            <img
              alt={featuredMenuItem ? `${featuredMenuItem.title} menu hero` : "Dark moody overhead shot of gourmet burgers"}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              src={featuredMenuItem?.image || heroImageFallback}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#fff8f6] via-[#fff8f6]/80 to-transparent" />
            <div className="relative z-10 max-w-3xl space-y-4">
              <div className="mb-3 inline-block rounded bg-error px-3 py-1 font-label text-[10px] font-bold tracking-[0.16em] text-on-primary sm:mb-4 sm:px-4 sm:text-xs sm:tracking-[0.2em]">
                CURATED SELECTION
              </div>
              <h2 className="font-headline text-4xl font-black leading-[0.9] tracking-tight text-on-surface italic sm:text-6xl lg:text-7xl">
                FUEL YOUR <span className="text-error">GRIND.</span>
              </h2>
              <p className="max-w-xl text-sm text-on-surface-variant sm:text-lg lg:text-xl">
                High-performance nutrition engineered for the urban navigator. Fast calories, premium taste.
              </p>
            </div>
          </section>

          <section className="space-y-8">
            <div className="sticky top-16 z-30 flex items-center justify-between bg-surface/95 py-3 backdrop-blur-md sm:top-20 sm:py-4">
              <div className="customer-no-scrollbar flex gap-2 overflow-x-auto pb-2 sm:gap-3">
                {categoryFilterOptions.map((tag) => (
                  <button
                    key={tag.key}
                    className={
                      activeCategoryFilter?.key === tag.key
                        ? "rounded-full bg-error px-4 py-2 font-label text-[10px] font-bold tracking-[0.14em] text-on-primary uppercase sm:px-8 sm:py-3 sm:text-xs sm:tracking-widest"
                        : "rounded-full border border-outline-variant/50 bg-surface-container-low px-4 py-2 font-label text-[10px] font-bold tracking-[0.14em] text-on-surface-variant uppercase transition-all hover:border-error hover:text-on-surface sm:px-8 sm:py-3 sm:text-xs sm:tracking-widest"
                    }
                    onClick={() => setActiveCategoryKey(tag.key)}
                    type="button"
                  >
                    {tag.label}
                  </button>
                ))}
              </div>
              
            </div>

            <div className="grid grid-cols-1 gap-4 pb-20 sm:gap-8 md:grid-cols-2 xl:grid-cols-3">
              {loading ? (
                <div className="col-span-full flex items-center justify-center py-20">
                  <div className="flex flex-col items-center gap-4">
                    <div className="h-12 w-12 animate-spin rounded-full border-4 border-error border-t-transparent"></div>
                    <p className="font-body text-on-surface-variant">Loading menu...</p>
                  </div>
                </div>
              ) : error ? (
                <div className="col-span-full flex items-center justify-center py-20">
                  <div className="flex flex-col items-center gap-4">
                    <span className="material-symbols-outlined text-4xl text-error">error_outline</span>
                    <p className="font-body text-error">{error}</p>
                  </div>
                </div>
              ) : menuItemsWithAvailability.length === 0 ? (
                <div className="col-span-full flex items-center justify-center py-20">
                  <div className="flex flex-col items-center gap-4">
                    <span className="material-symbols-outlined text-4xl text-on-surface-variant">restaurant_menu</span>
                    <p className="font-body text-on-surface-variant">No menu items available</p>
                  </div>
                </div>
              ) : filteredMenuItems.length === 0 ? (
                <div className="col-span-full flex items-center justify-center py-20">
                  <div className="flex flex-col items-center gap-4">
                    <span className="material-symbols-outlined text-4xl text-on-surface-variant">filter_alt_off</span>
                    <p className="font-body text-on-surface-variant">
                      No menu items found for {activeCategoryFilter?.label || "this category"}
                    </p>
                  </div>
                </div>
              ) : (
                filteredMenuItems.map((card, index) => {
                  const stockPresentation = resolveItemStockPresentation(card, cartQuantityByKey);
                  return (
                    <div
                      key={card.menuId ?? `${card.title}-${index}`}
                      className="group flex flex-col overflow-hidden rounded-xl border border-outline-variant/50 bg-surface transition-all duration-300 hover:shadow-md"
                    >
                      <div className="relative h-52 overflow-hidden sm:h-64">
                        <img alt={card.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" src={card.image} />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#fff8f6]/95 to-transparent" />
                        <div className="absolute bottom-4 left-4 flex gap-2">
                          <span className="rounded border border-outline-variant/50 bg-surface px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-on-surface">
                            {card.category || "Menu"}
                          </span>
                          {card.available === false ? (
                            <span className="rounded border border-error/40 bg-error/10 px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-error">
                              Out of Stock
                            </span>
                          ) : null}
                        </div>
                        <div className="absolute right-4 top-4 rounded-full border border-outline-variant/40 bg-surface p-2 text-on-surface">
                          <span className="material-symbols-outlined" style={card.favorite ? { fontVariationSettings: '"FILL" 1' } : undefined}>
                            favorite
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-5 sm:p-8">
                        <div>
                          <div className="mb-2 flex items-start justify-between">
                            <h3 className="font-headline text-xl font-black leading-none tracking-tight text-on-surface uppercase sm:text-2xl">{card.title}</h3>
                            <span className="font-headline text-xl font-black text-error sm:text-2xl">{formatPhpPrice(card.price)}</span>
                          </div>
                          <p className="mb-4 font-body text-sm leading-relaxed text-on-surface-variant">{card.description}</p>
                          <p className={`mb-6 text-[11px] font-black uppercase tracking-wider ${stockPresentation.stockToneClass}`}>
                            {stockPresentation.stockText}
                          </p>
                        </div>
                        <button
                          className={
                            !stockPresentation.canAddMore
                              ? "flex w-full items-center justify-center gap-2 rounded-lg border border-outline-variant/50 bg-surface-container-low py-3 font-label text-[11px] font-bold tracking-[0.14em] text-on-surface-variant uppercase sm:py-4 sm:text-xs sm:tracking-widest"
                              : "flex w-full items-center justify-center gap-2 rounded-lg border border-outline-variant/50 bg-surface-container-low py-3 font-label text-[11px] font-bold tracking-[0.14em] text-on-surface uppercase transition-colors hover:bg-error hover:text-on-primary sm:py-4 sm:text-xs sm:tracking-widest"
                          }
                          type="button"
                          disabled={!stockPresentation.canAddMore}
                          onClick={() => handleAddToOrder(card)}
                        >
                          <span className="material-symbols-outlined text-sm">add</span>
                          {stockPresentation.buttonText}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </main>

      {showCart && (
        <div
          className="fixed inset-0 z-[70] bg-black/45 backdrop-blur-[2px]"
          onClick={() => setShowCart(false)}
          role="presentation"
        >
          <div className="absolute inset-0 overflow-y-auto">
            <div className="flex min-h-full items-start justify-center px-2 pb-4 pt-16 sm:px-6 sm:pb-8 sm:pt-24">
              <aside
                className="relative flex h-[calc(100dvh-5rem)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface shadow-2xl sm:h-[calc(100dvh-8rem)]"
                onClick={(event) => event.stopPropagation()}
              >
                <button
                  aria-label="Close order summary"
                  className="absolute right-3 top-3 z-10 rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
                  onClick={() => setShowCart(false)}
                  type="button"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>

                <div className="min-h-0 flex-1 p-3 pt-5 sm:p-4 sm:pt-6">
                  <CustomerOrderSummary
                    variant="compact"
                    orderItems={safeOrderItems}
                    onRemoveItem={(index) => onRemoveOrderItem?.(index)}
                    onUpdateQuantity={(index, quantity) => handleStockBoundOrderQuantityUpdate(index, quantity)}
                    onProceedOrder={() => {
                      onViewOrder?.();
                      setShowCart(false);
                    }}
                    onClearOrder={() => onClearOrder?.()}
                  />
                </div>
              </aside>
            </div>
          </div>
        </div>
      )}

      <CustomerSupportModal
        errorMessage={supportError}
        isOpen={isSupportModalOpen}
        loading={supportLoading}
        onClose={() => setIsSupportModalOpen(false)}
        supportContact={supportContact}
      />

      <div className="fixed bottom-6 right-4 z-50 hidden max-w-sm items-center gap-4 rounded-xl border border-outline-variant/50 bg-surface px-4 py-3 shadow-xl sm:bottom-10 sm:right-10 sm:gap-6 sm:px-6 sm:py-5 lg:flex">
        <div className="relative">
          <div className="h-12 w-12 animate-spin rounded-full border-2 border-error border-t-transparent duration-[3s]" />
          <span className="material-symbols-outlined absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-error">delivery_dining</span>
        </div>
      
        <button className="rounded-lg bg-error p-2 text-on-primary transition-all hover:opacity-90" type="button">
          <span className="material-symbols-outlined text-sm">chevron_right</span>
        </button>
      </div>
    </div>
  );
}

export default CustomerDeskMenu;
