import { useEffect, useMemo, useRef, useState } from "react";
import {
  fetchCustomerSupportContact,
  fetchCustomerOrders,
  fetchCustomerRefundRequests,
  fetchInventoryItems,
  fetchMenuCategoriesFromSupabaseTable,
  fetchMenuItems,
} from "../createClient.js";
import CustomerOrderSummary from "./customer-order-summary.jsx";
import CustomerSupportModal from "./customer-support-modal.jsx";
import "./customer.css";

const sideNavItems = [
  { icon: "dashboard", label: "Dashboard", active: true },
  { icon: "restaurant_menu", label: "Menu" },
  { icon: "local_shipping", label: "Active Orders" },
  { icon: "person", label: "Profile" },
];

const arsenalCategories = [
  { icon: "lunch_dining", label: "Burgers" },
  { icon: "local_pizza", label: "Pizza" },
  { icon: "set_meal", label: "Snakcs" },
 
  { icon: "icecream", label: "Desserts" },
  { icon: "local_bar", label: "Beverages" },
];

const trendingCards = [
  {
    title: "Verde Inferno",
    price: "\u20B118.00",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAPjtk0s8Tarm69RWkhuLzgBZVCOJaNA4eliKvoSuD_fT5CFbxIDdE-m_pkJmewiYaH8M2dhYlkkR5Sb_WFJY2OAu9O9fZl7uzWcHj4xH_oA8lHQjjc5PcOjtMN7Aa3pA4KsfoDycfbXOj7QUB1ds4PloIBdFSk2vLARD8ZVLd6F3X50To7SGC5wXogf1miZuyj3w_REnrnFQfZI8ow3r3LtjtdkotqIROr44uJcIPyDD-OOA726suPAGiOEoNLQtEC317qJ5DJ2os",
    eta: "15-20 MIN",
    etaIcon: "timer",
    tag: "HIGH HEAT",
    tagIcon: "local_fire_department",
  },
  {
    title: "Neon Shokunin",
    price: "\u20B132.00",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuC7_z9s5kf0pPMFhIngYzs_c2UldPbOPaeRA4NV1JhW_teK-gdmd3ZGn9m5JN0LYjBPL_B2NLqGS12z_pewBVus53V1zjsmhl1rP9mxJbkm8rD9BYYJ0ZYzAtSYfjWmYCe6C3G8Wg3zdzVMyXR-fU1W5kbS5NV3NneMYvnEMaxIB4w47VKHKdaxp6mIo_NN0pFFbHJ0Fn1ZZ7X3NIl82a1zE57QAXtIhpILJq1ZSq4snZn5uNRX6gj2ApUpLRZ-2lP-Dc_0rGDR5rY",
    eta: "25-30 MIN",
    etaIcon: "timer",
    tag: "ELITE",
    tagIcon: "workspace_premium",
  },
  {
    title: "Velvet Core",
    price: "\u20B114.00",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAdPLRmJ_Rkx5JGbVhWAPEaMgwtGjkgDSn1FKQa9kMN2Qgy71EhrBRupWDnlQdlx7-lsyhgmPjAEEnqdGcunzpWWR6oVD2uvqDreR2tJFAjLmPWtlCrLWLmljcJmpNsTwMaaGJ-KEPBNJNoFMd6enXSVgBlaLL5GOn8bS7g6ueIcnKhfJnv5acr6TU2vobB5IHxRHdfFbn7bC0gZdiUoTmCVHSqupiis_mJmIh1FYAjDyJckqv4mLdbsjpHn88Wfypj2nzHOUkAMlw",
    eta: "10-15 MIN",
    etaIcon: "timer",
    tag: "ORGANIC",
    tagIcon: "eco",
  },
  {
    title: "Carbon Fondant",
    price: "\u20B112.50",
    image:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuBWECAEEbvkvbSZU8nWsVdntkOmWe7pFvhVWncgGGoKlPs-iVHmvtrX8tnGaAJQVNlxtdd9Gsr7rR6Oq1wYeKwqmpPlxh_guonS-GMM-l7Uob7F2YH-a9XLpkK8ZjAT2-BCmlDGNiaLfFZCKtC3Yn5Ld5_YTC7ThmRLGlHPRnzC58C2-zz9ElAiNGfKHwPu4fuebKSosMJu4MZ9WKiWN91djzoyZ4QjxU9TVtHncXvFrjQCHCi4VkplFOtUAxPftJraLFcOjCi1t6U",
    eta: "20-25 MIN",
    etaIcon: "timer",
    tag: "NEW",
    tagIcon: "new_releases",
  },
];

function toPositiveCategoryId(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : null;
}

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

function normalizeMenuId(item) {
  const rawValue = item?.menuId ?? item?.menu_id ?? item?.id ?? item?.item_id ?? item?.product_id;
  const numericValue = Number(rawValue);
  return Number.isFinite(numericValue) && numericValue > 0 ? numericValue : null;
}

function resolveMenuItemCategoryId(item) {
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

function normalizeCategoryToken(token) {
  return String(token ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .replace(/ies$/, "y")
    .replace(/ses$/, "s")
    .replace(/s$/, "");
}

const CATEGORY_ALIAS_IGNORED_WORDS = new Set(["and", "or", "the", "a", "an", "of", "for", "with", "item", "items"]);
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

function buildCategoryAliases(categoryLabel) {
  const normalizedLabel = String(categoryLabel ?? "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ");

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

function resolveInventoryCategory(row) {
  return readFirstText(
    row?.item_category,
    row?.product_category,
    row?.category_name,
    row?.category,
    row?.category?.name,
    row?.Category?.category_name,
    row?.category?.category_name,
    row?.categories?.category_name,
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

  // Use the highest available stock value to avoid false "low stock" or "out of stock"
  // when one mirrored column is stale but another column has the correct quantity.
  return Math.max(...stockCandidates);
}

function normalizeInventoryIdentifier(value) {
  const textCandidate = String(value ?? "").trim();
  return textCandidate || null;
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
  const normalizedAliasSet = new Set(aliases.map((alias) => normalizeNameForMatch(alias)));
  return DRINKS_CATEGORY_ALIASES.some((candidateAlias) =>
    normalizedAliasSet.has(normalizeNameForMatch(candidateAlias)),
  );
}

function isCokeProductionMenuItem(menuItem) {
  const aliases = resolveProductionCategoryAliasesForMenuItem(menuItem);
  const normalizedAliasSet = new Set(aliases.map((alias) => normalizeNameForMatch(alias)));
  return COKE_CATEGORY_ALIASES.some((candidateAlias) =>
    normalizedAliasSet.has(normalizeNameForMatch(candidateAlias)),
  );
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

    // If category metadata is missing on all rows, allow fallback to these entries.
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

function resolveCategoryIcon(categoryLabel) {
  const normalizedTarget = normalizeCategoryToken(categoryLabel);
  const presetMatch = arsenalCategories.find(
    (category) => normalizeCategoryToken(category.label) === normalizedTarget,
  );
  return presetMatch?.icon ?? "restaurant";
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
      buttonText: "UNAVAILABLE",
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

function CustomerDeskDash({
  customerUser,
  onNavigateDashboard,
  onNavigateMenu,
  onNavigateTrack,
  onNavigateProfile,
  onNavigateSettings,
  onNavigateSupport,
  onOpenSettings,
  onGoOffline,
  onLogout,
  onNewDelivery,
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

  const [menuItems, setMenuItems] = useState([]);
  const [menuCategories, setMenuCategories] = useState([]);
  const [inventoryRows, setInventoryRows] = useState([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState("");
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
  const safeOrderItems = orderItems || [];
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

  useEffect(() => {
    let isMounted = true;

    const loadMenuItems = async () => {
      setMenuLoading(true);
      setMenuError("");
      const [menuResult, categoriesResult, inventoryResult] = await Promise.all([
        fetchMenuItems(),
        fetchMenuCategoriesFromSupabaseTable(),
        fetchInventoryItems({ preferredTableName: "inventory_items" }),
      ]);

      if (!isMounted) {
        return;
      }

      if (menuResult.error) {
        setMenuItems([]);
        setMenuError(menuResult.error.message ?? "Unable to load menu items.");
        setMenuLoading(false);
        return;
      }

      const mappedItems = (Array.isArray(menuResult.items) ? menuResult.items : [])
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

          const category = readFirstText(
            item?.category_name,
            item?.category,
            item?.category?.name,
            item?.categories?.name,
            item?.Category?.category_name,
            item?.category?.category_name,
            item?.categories?.category_name,
            item?.product_category?.name,
          );

          return {
            menuId: normalizeMenuId(item),
            categoryId: resolveMenuItemCategoryId(item),
            title,
            price: item.price ? `${item.price}` : "0",
            description: item.description || "",
            image: item.image_url || item.image || "https://via.placeholder.com/400x300?text=No+Image",
            category,
            createdAt: Date.parse(item.created_at || item.createdAt || item.updated_at || item.updatedAt || ""),
          };
        })
        .filter(Boolean);

      const normalizedCategories = (Array.isArray(categoriesResult?.categories) ? categoriesResult.categories : [])
        .map((categoryRow) => ({
          id: toPositiveCategoryId(categoryRow?.id ?? categoryRow?.category_id),
          label: readFirstText(categoryRow?.label, categoryRow?.name, categoryRow?.category_name),
        }))
        .filter((categoryRow) => categoryRow.id && categoryRow.label);

      setInventoryRows(Array.isArray(inventoryResult?.items) ? inventoryResult.items : []);
      setMenuCategories(normalizedCategories);
      setMenuItems(mappedItems);
      setMenuLoading(false);
    };

    loadMenuItems();

    return () => {
      isMounted = false;
    };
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

      const { orders: fetchedOrders, error } = await fetchCustomerOrders({
        customerUserId,
        customerEmail,
        limit: 50,
      });

      if (!isMounted || error) {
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
      const { requests: fetchedRefundRequests, error } = await fetchCustomerRefundRequests({
        customerEmail,
        limit: 25,
      });

      if (!isMounted || error) {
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
      const { contact, error } = await fetchCustomerSupportContact();
      if (!isMounted) {
        return;
      }

      setSupportContact({
        fullName: String(contact?.fullName ?? "Admin Support").trim() || "Admin Support",
        mobileNumber: String(contact?.mobileNumber ?? "").trim(),
        email: String(contact?.email ?? "").trim(),
      });
      setSupportError(error?.message ? String(error.message) : "");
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
  const categoryLabelById = useMemo(() => {
    return new Map(menuCategories.map((categoryRow) => [categoryRow.id, categoryRow.label]));
  }, [menuCategories]);

  const menuItemsResolved = useMemo(() => {
    return menuItems.map((item) => ({
      ...item,
      category: (item.categoryId ? categoryLabelById.get(item.categoryId) : "") || item.category || "Uncategorized",
    }));
  }, [categoryLabelById, menuItems]);

  const menuItemsWithAvailability = useMemo(() => {
    return menuItemsResolved.map((item) => {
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
    });
  }, [inventoryLookup, menuItemsResolved]);

  const categoryFilterCards = useMemo(() => {
    if (menuCategories.length > 0) {
      return [
        { key: "all", categoryId: null, label: "All", icon: "apps" },
        ...menuCategories.map((categoryRow) => ({
          key: `id-${categoryRow.id}`,
          categoryId: categoryRow.id,
          label: categoryRow.label,
          icon: resolveCategoryIcon(categoryRow.label),
        })),
      ];
    }

    return [
      { key: "all", categoryId: null, label: "All", icon: "apps" },
      ...arsenalCategories.map((categoryRow) => ({
        key: `label-${normalizeCategoryToken(categoryRow.label)}`,
        categoryId: null,
        label: categoryRow.label,
        icon: categoryRow.icon,
      })),
    ];
  }, [menuCategories]);

  const activeCategoryFilter = useMemo(() => {
    return categoryFilterCards.find((categoryRow) => categoryRow.key === activeCategoryKey) ?? categoryFilterCards[0] ?? null;
  }, [activeCategoryKey, categoryFilterCards]);

  useEffect(() => {
    if (!categoryFilterCards.some((categoryRow) => categoryRow.key === activeCategoryKey)) {
      setActiveCategoryKey("all");
    }
  }, [activeCategoryKey, categoryFilterCards]);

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

  const hotUnitItem = useMemo(() => {
    if (!Array.isArray(menuItemsWithAvailability) || menuItemsWithAvailability.length === 0) {
      return null;
    }

    return [...menuItemsWithAvailability].sort((firstItem, secondItem) => {
      const firstCreatedAt = Number.isFinite(firstItem?.createdAt) ? firstItem.createdAt : 0;
      const secondCreatedAt = Number.isFinite(secondItem?.createdAt) ? secondItem.createdAt : 0;
      if (secondCreatedAt !== firstCreatedAt) {
        return secondCreatedAt - firstCreatedAt;
      }

      const firstMenuId = Number(firstItem?.menuId) || 0;
      const secondMenuId = Number(secondItem?.menuId) || 0;
      return secondMenuId - firstMenuId;
    })[0];
  }, [menuItemsWithAvailability]);
  const hotUnitStockPresentation = useMemo(
    () => resolveItemStockPresentation(hotUnitItem, cartQuantityByKey),
    [cartQuantityByKey, hotUnitItem],
  );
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
    <div className="customer-shell bg-background text-on-surface font-body selection:bg-error-container selection:text-white">
      {isMobileSidebarOpen ? (
        <button
          aria-label="Close sidebar"
          className="fixed inset-0 z-[45] bg-surface-container-highest/30 lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
          type="button"
        />
      ) : null}

      <aside className={`fixed left-0 top-0 z-50 h-screen w-[88vw] max-w-72 flex-col border-r border-outline-variant bg-surface py-8 shadow-[24px_0_48px_rgba(0,0,0,0.08)] ${isMobileSidebarOpen ? "flex" : "hidden"} lg:w-72 lg:flex`}>
        <div className="mb-12 px-8">
          <h1 className="font-headline text-2xl font-black italic tracking-tighter text-error">ANDREI BITES</h1>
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

      <header className="fixed top-0 right-0 z-30 flex h-16 w-full items-center justify-between border-b border-outline-variant/50 bg-surface/95 px-4 backdrop-blur-xl sm:h-20 sm:px-6 lg:w-[calc(100%-18rem)] lg:px-12">
        <div className="flex items-center gap-3 sm:gap-6 lg:gap-10">
          <button
            className="inline-flex items-center gap-2 rounded-full border border-outline-variant px-3 py-2 text-on-surface transition-colors hover:bg-surface-container lg:hidden"
            onClick={() => setIsMobileSidebarOpen((previous) => !previous)}
            type="button"
          >
            <span className="material-symbols-outlined text-lg">menu</span>
          
          </button>
         
          <span className="font-headline text-xs font-black tracking-[0.22em] text-error uppercase sm:text-sm">Dashboard</span>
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
              onClick={() => setShowCart((previous) => !previous)}
              type="button"
            >
              <span className="material-symbols-outlined">shopping_bag</span>
              {totalItems > 0 ? (
                <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-error px-1.5 py-0.5 text-center font-headline text-[10px] font-black leading-none text-white">
                  {totalItems}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </header>

      <main className="min-h-screen pb-10 pt-24 sm:pb-12 sm:pt-28 lg:ml-72 lg:pt-32">
        <div className="mx-auto max-w-[1600px] space-y-10 px-4 sm:space-y-16 sm:px-6 lg:px-12">
          <section className="group relative h-[340px] overflow-hidden rounded-xl border border-outline-variant/30 sm:h-[550px]">
            <div
              className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
              style={{
                backgroundImage:
                  hotUnitItem?.image
                    ? `url('${hotUnitItem.image}')`
                    : "url('https://lh3.googleusercontent.com/aida-public/AB6AXuAZ5I_Ahb-VhqDU25JvAGfIityLk6fGg-2elBxGnh0_euaIfb6psJ8KY6leDqUWsgKRKvOLcmbiTELzzPLSbHxjS09AzTxgLef_EntHAcqjxKTkAv0VkNBTzluKTN5tK8nPb_B3VkC-f0wSis5igagYrbne400dGO73ZUeJEq4ne-XH3j1FnqygKYAQNecJ03A623ZeU7f89Oc9tLleDYqo5SiQ2MzZ13OkysbAmYhnfibF0-xCUqQHvDD1Go2lhXWOUUzz0Dqowtg')",
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#fff8f6] via-[#fff8f6]/80 to-transparent" />
            <div className="relative flex h-full max-w-2xl flex-col justify-end px-4 pb-6 sm:justify-center sm:px-12 sm:pb-0 lg:px-16">
              <span className="mb-3 font-label text-[11px] font-bold tracking-[0.32em] text-on-surface-variant uppercase sm:mb-4 sm:text-sm sm:tracking-[0.4em]">
                NEW DEPLOYMENT
              </span>
              <h1 className="mb-4 font-headline text-4xl leading-[0.92] font-black tracking-tight text-on-surface uppercase italic sm:mb-6 sm:text-6xl lg:text-7xl">
                {hotUnitItem?.title || "NO NEW ITEM"} <br /> <span className="text-error">HOT UNIT</span>
              </h1>
              <p className="mb-6 max-w-md text-sm leading-relaxed text-on-surface-variant sm:mb-10 sm:text-lg">
                {hotUnitItem?.description || "Upload a new menu item and it will appear here automatically."}
              </p>
              <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
                <button
                  className="flex w-full items-center justify-center gap-3 rounded-lg bg-error px-6 py-3 font-label text-xs font-bold tracking-widest text-on-primary uppercase transition-all hover:bg-error/90 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:px-10 sm:py-5 sm:text-sm"
                  onClick={() => {
                    if (hotUnitItem) {
                      handleAddToOrder(hotUnitItem);
                    }
                  }}
                  type="button"
                  disabled={!hotUnitItem || !hotUnitStockPresentation.canAddMore}
                >
                  DEPLOY ORDER <span className="material-symbols-outlined text-lg">bolt</span>
                </button>
                <div className="font-headline text-2xl font-black text-on-surface sm:text-3xl">
                  {hotUnitItem ? formatPhpPrice(hotUnitItem.price) : "\u20B10.00"}
                </div>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 sm:gap-8 md:grid-cols-2">
            <div className="group relative h-56 overflow-hidden rounded-xl border border-outline-variant/50 bg-surface-container-low sm:h-64">
              <div
                className="absolute inset-0 bg-cover bg-center opacity-60 transition-transform duration-500 group-hover:scale-110"
                style={{
                  backgroundImage:
                    "url('https://lh3.googleusercontent.com/aida-public/AB6AXuCjt6VLbROMS6K9brmZctQTWZBJxEDK22wZ1ZzRdt69HBQcZTnJNjOdglkGBaCSXVtuo9kH-YnUzqYJFRQdTyNjUT9hqwP4aFBvPL8-5nkITIweQbERsuSX87Tb8sB4DYcvHpGEbL3jmtchsWMPmdCXmg9dWIj3ZZfC4SllFfTGtHX-mVnO7PTKNXFn9WwOFVTZPiZlb8ZEjZP33zoZL0pv8OwHgOjJHW-qKUezSDvxqWFSVOMlYZJzEieFJdkUFkWLgjTEspHKvr4')",
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#fff8f6]/90 to-transparent" />
              <div className="absolute inset-0 flex flex-col justify-center px-6 sm:px-12">
                <h2 className="font-headline text-3xl font-black tracking-tighter text-on-surface uppercase italic sm:text-4xl">
                  2-FOR-1 <br /> TUESDAYS
                </h2>
                <p className="mt-2 font-label text-xs font-bold tracking-widest text-on-surface-variant uppercase sm:text-sm">Double the velocity. Half the cost.</p>
              </div>
            </div>

            <div className="group relative h-56 overflow-hidden rounded-xl border border-outline-variant/50 bg-surface-container-low sm:h-64">
              <div
                className="absolute inset-0 bg-cover bg-center opacity-60 transition-transform duration-500 group-hover:scale-110"
                style={{
                  backgroundImage:
                    "url('https://lh3.googleusercontent.com/aida-public/AB6AXuDmuCvRl0MiNWt4wAlNfxK0MTI3f3aSPYhWrem5mUb3mtT5TGvwEsG9GQecthkv9Q29VAtdXSpYbw2rsrbBpToBCa2CUi2u3VQJSRaw5K1cpPo4AWT_-8UpewgePwmADRld-prjF0kiSEXImGYrSHqpf6DQvFlkLhlXVjLY1Po-p05ROSrjGiSSpJz3WMGQcBOZFuQsMmcQU_78kpQVhrVquUq81AleO4gNUcVDiLUmpvsMQI6h5M8vLJA0LG-2JdBMZiabOHn49Fs')",
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#fff8f6]/90 to-transparent" />
              <div className="absolute inset-0 flex flex-col justify-center px-6 sm:px-12">
                <h2 className="font-headline text-3xl font-black tracking-tighter text-on-surface uppercase italic sm:text-4xl">
                  MIDNIGHT <br /> BURGER
                </h2>
                <p className="mt-2 font-label text-xs font-bold tracking-widest text-on-surface-variant uppercase sm:text-sm">Active 6:00 PM - 08:00 PM. Elite delivery only.</p>
              </div>
            </div>  
          </section>

          <section>
            <div className="mb-6 flex items-end justify-between border-l-4 border-error pl-4 sm:mb-10 sm:pl-6">
              <div>
                <h2 className="font-headline text-2xl font-black tracking-tighter uppercase italic sm:text-4xl">THE ARSENAL</h2>
                <p className="mt-1 font-body text-sm text-on-surface-variant">
                  Select your operational preference
                  {activeCategoryFilter && activeCategoryFilter.key !== "all" ? ` - ${activeCategoryFilter.label}` : ""}
                </p>
              </div>
           
            </div>
            <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4 lg:grid-cols-6">
              {categoryFilterCards.map((category) => (
                <button
                  key={category.key}
                  className={`group relative flex cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border p-4 transition-colors duration-300 sm:gap-4 sm:p-8 ${
                    activeCategoryFilter?.key === category.key
                      ? "border-error bg-error text-on-primary"
                      : "border-outline-variant/50 bg-surface-container-low text-on-surface hover:border-error hover:text-on-primary"
                  }`}
                  onClick={() => setActiveCategoryKey(category.key)}
                  type="button"
                >
                  <div className="absolute inset-x-0 bottom-0 h-0 bg-error transition-all duration-500 ease-out group-hover:h-full" />
                  <div
                    className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-full border shadow-sm transition-all duration-300 sm:h-16 sm:w-16 ${
                      activeCategoryFilter?.key === category.key
                        ? "-translate-y-3 scale-[1.4] border-white/30 text-on-primary shadow-2xl"
                        : "border-outline-variant/30 bg-surface text-error group-hover:-translate-y-3 group-hover:scale-[1.4] group-hover:border-error/30 group-hover:text-on-primary group-hover:shadow-2xl"
                    }`}
                  >
                    <span className="material-symbols-outlined text-3xl sm:text-4xl">{category.icon}</span>
                  </div>
                  <span
                    className={`relative z-10 text-center font-label text-[11px] font-bold tracking-widest uppercase transition-all duration-300 sm:text-xs ${
                      activeCategoryFilter?.key === category.key ? "-translate-y-1" : "group-hover:-translate-y-1"
                    }`}
                  >
                    {category.label}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section>
            <div className="mb-6 flex items-end justify-between border-l-4 border-error pl-4 sm:mb-10 sm:pl-6">
              <div>
                <h2 className="font-headline text-2xl font-black tracking-tighter uppercase italic sm:text-4xl">TRENDING NOW</h2>
                <p className="mt-1 font-body text-sm text-on-surface-variant">High-demand items currently in flight</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:gap-8 md:grid-cols-2 lg:grid-cols-3">
              <div className="flex flex-col overflow-hidden rounded-xl border border-outline-variant/50 bg-surface transition-all duration-500 hover:border-error/50 shadow-sm lg:row-span-2">
                <div className="relative h-64 overflow-hidden sm:h-80">
                  <img
                    alt={hotUnitItem ? `${hotUnitItem.title} hot unit` : "Hot unit featured menu item"}
                    className="h-full w-full object-cover"
                    src={hotUnitItem?.image || "https://via.placeholder.com/400x300?text=No+Image"}
                  />
                  <div className="absolute left-6 top-6 rounded-full border border-outline-variant/50 bg-surface px-4 py-2 shadow-sm">
                    <span className="text-xs font-bold tracking-widest text-error uppercase">HOT UNIT</span>
                  </div>
                </div>
                <div className="flex flex-grow flex-col p-6 sm:p-10">
                  <div className="mb-4 flex items-start justify-between">
                    <h3 className="font-headline text-2xl font-black tracking-tight text-on-surface uppercase sm:text-3xl">
                      {hotUnitItem?.title || "No Featured Item"}
                    </h3>
                    <div className="flex items-center gap-1 rounded-full border border-outline-variant/50 bg-surface-container-low px-3 py-1 text-xs font-bold text-on-surface">
                      <span className="material-symbols-outlined text-xs text-error" style={{ fontVariationSettings: '"FILL" 1' }}>
                        star
                      </span>
                      4.9
                    </div>
                  </div>
                  <p className="mb-8 text-sm leading-relaxed text-on-surface-variant">
                    {hotUnitItem?.description || "Upload a menu item to feature it here as the latest HOT UNIT."}
                  </p>
                  <div className="mt-auto flex items-center justify-between">
                    <span className="font-headline text-2xl font-black text-on-surface sm:text-3xl">
                      {hotUnitItem ? formatPhpPrice(hotUnitItem.price) : "\u20B10.00"}
                    </span>
                    <button
                      className="rounded-full border border-outline-variant/50 bg-surface-container-low p-4 text-on-surface transition-all hover:bg-error hover:text-on-primary disabled:cursor-not-allowed disabled:opacity-50"
                      onClick={() => {
                        if (hotUnitItem) {
                          handleAddToOrder(hotUnitItem);
                        }
                      }}
                      type="button"
                      disabled={!hotUnitItem || !hotUnitStockPresentation.canAddMore}
                    >
                      <span className="material-symbols-outlined">add_shopping_cart</span>
                    </button>
                  </div>
                </div>
              </div>

              {menuLoading ? (
                <div className="md:col-span-2 flex items-center justify-center rounded-xl border border-outline-variant/50 bg-surface-container-low p-6 sm:p-10">
                  <p className="font-body text-sm text-on-surface-variant">Loading menu ...</p>
                </div>
              ) : menuError ? (
                <div className="md:col-span-2 flex items-center justify-center rounded-xl border border-error/30 bg-error/10 p-6 sm:p-10">
                  <p className="font-body text-sm text-error">{menuError}</p>
                </div>
              ) : menuItemsWithAvailability.length > 0 && filteredMenuItems.length === 0 ? (
                <div className="md:col-span-2 flex items-center justify-center rounded-xl border border-outline-variant/50 bg-surface-container-low p-6 sm:p-10">
                  <p className="font-body text-sm text-on-surface-variant">
                    No menu items found for {activeCategoryFilter?.label || "this category"}.
                  </p>
                </div>
              ) : (menuItemsWithAvailability.length > 0 ? filteredMenuItems : trendingCards).map((item, index) => {
                const stockPresentation = resolveItemStockPresentation(item, cartQuantityByKey);
                return (
                  <div
                    key={item.menuId ?? `${item.title}-${index}`}
                    className="group flex flex-col overflow-hidden rounded-xl border border-outline-variant/50 bg-surface transition-all hover:shadow-md"
                  >
                    <div className="relative h-48 overflow-hidden">
                      <img alt={item.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" src={item.image} />
                    </div>
                    <div className="p-5 sm:p-8">
                      <div className="mb-4 flex items-center justify-between">
                        <h4 className="font-headline text-lg font-black tracking-tight text-on-surface uppercase sm:text-xl">{item.title}</h4>
                        <span className="font-headline text-base font-bold text-error sm:text-lg">{formatPhpPrice(item.price)}</span>
                      </div>
                      <p className="mb-6 line-clamp-2 text-sm text-on-surface-variant">
                        {item.description || "Freshly prepared and ready for delivery."}
                      </p>
                      <p className={`mb-4 text-xs font-bold tracking-widest uppercase ${stockPresentation.stockToneClass}`}>
                        {stockPresentation.stockText}
                      </p>
                      <button
                        className="w-full rounded-lg border border-outline-variant/50 bg-surface-container-low py-4 font-label text-xs font-bold tracking-widest text-on-surface uppercase transition-colors hover:bg-error hover:text-on-primary disabled:cursor-not-allowed disabled:opacity-50"
                        disabled={!stockPresentation.canAddMore}
                        onClick={() => handleAddToOrder(item)}
                        type="button"
                      >
                        {stockPresentation.buttonText}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </main>

      {showCart ? (
        <div
          className="fixed inset-0 z-[60] bg-surface-container-highest/35 backdrop-blur-sm"
          onClick={() => setShowCart(false)}
          role="presentation"
        >
          <aside
            className="absolute inset-x-0 bottom-0 top-16 flex w-full flex-col rounded-t-2xl border border-outline-variant bg-surface p-4 shadow-2xl sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-24 sm:h-[calc(100vh-7rem)] sm:max-w-md sm:rounded-2xl sm:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="absolute right-4 top-4 rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
              onClick={() => setShowCart(false)}
              type="button"
            >
              <span className="material-symbols-outlined">close</span>
            </button>

            <div className="min-h-0 flex-1 pt-6">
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
      ) : null}

      <CustomerSupportModal
        errorMessage={supportError}
        isOpen={isSupportModalOpen}
        loading={supportLoading}
        onClose={() => setIsSupportModalOpen(false)}
        supportContact={supportContact}
      />

      <footer className="flex w-full flex-col items-center justify-center gap-4 border-t border-outline-variant/50 bg-surface px-4 py-10 text-center sm:px-6 sm:py-12 lg:ml-72">
        <div className="mb-2 font-headline text-xs font-bold tracking-[0.3em] text-outline uppercase sm:mb-4 sm:text-sm">ANDREI BITES CORNER</div>
        <div className="mb-6 flex flex-wrap justify-center gap-x-6 gap-y-3 sm:mb-8 sm:gap-12">
          <a className="Lexend text-xs tracking-widest text-on-surface-variant uppercase transition-colors hover:text-on-surface" href="#">
            Privacy Policy
          </a>
          <a className="Lexend text-xs tracking-widest text-on-surface-variant uppercase transition-colors hover:text-on-surface" href="#">
            Terms of Service
          </a>
          <a className="Lexend text-xs tracking-widest text-on-surface-variant uppercase transition-colors hover:text-on-surface" href="#">
            Support
          </a>
          <a className="Lexend text-xs tracking-widest text-on-surface-variant uppercase transition-colors hover:text-on-surface" href="#">
            Contact
          </a>
        </div>
        <div className="Lexend text-[10px] tracking-widest text-outline uppercase">(c) 2024 VELOCITY EDITORIAL LOGISTICS. ALL RIGHTS RESERVED.</div>
      </footer>
    </div>
  );
}

export default CustomerDeskDash;
