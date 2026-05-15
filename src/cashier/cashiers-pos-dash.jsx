import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  createPaymongoPaymentIntent,
  fetchItemCategories,
  fetchInventoryItems,
  fetchMenuCategories,
  fetchMenuCategoriesFromSupabaseTable,
  fetchMenuItems,
  fetchMenuItemsFromSupabaseTable,
  fetchRecentOrders,
  placeCashierPosOrder,
  updateInventoryStockItem,
} from "../createClient.js";
import { startLoadingCap } from "../utils/loadingCap.js";
import "./cashiers.css";
import CashierSidebar from "./CashierSidebar";

const currencyFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const TAX_RATE = 0;
const fallbackItemImage = "https://via.placeholder.com/640x480?text=Menu+Item";
const CASHIER_POS_MENU_CACHE_KEY = "abc_cashier_pos_menu_cache_v1";
const RECEIPT_STORE_NAME = "Andrei Bites Corner";
const RECEIPT_STORE_SUBTITLE = "Official Cashier Receipt";
const SALES_TABLE_PAGE_SIZE = 5;

function readCachedCashierPosMenu() {
  if (typeof window === "undefined") {
    return {
      items: [],
      categories: [],
    };
  }

  try {
    const rawValue = localStorage.getItem(CASHIER_POS_MENU_CACHE_KEY);
    const parsedValue = rawValue ? JSON.parse(rawValue) : null;

    return {
      items: Array.isArray(parsedValue?.items) ? parsedValue.items : [],
      categories: Array.isArray(parsedValue?.categories) ? parsedValue.categories : [],
    };
  } catch {
    return {
      items: [],
      categories: [],
    };
  }
}

function persistCachedCashierPosMenu(items, categories) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    localStorage.setItem(
      CASHIER_POS_MENU_CACHE_KEY,
      JSON.stringify({
        items: Array.isArray(items) ? items : [],
        categories: Array.isArray(categories) ? categories : [],
      }),
    );
  } catch {
    // Ignore cache write errors.
  }
}

const initialCachedCashierPosMenu = readCachedCashierPosMenu();

function parsePriceValue(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  const parsed = Number(String(value ?? "").replace(/[^\d.-]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatCurrency(value) {
  return currencyFormatter.format(parsePriceValue(value));
}

function formatCurrencyForPdf(value) {
  const amount = parsePriceValue(value);
  return `PHP ${amount.toFixed(2)}`;
}

function readFirstText(...values) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return "";
}

function isItemAvailable(item) {
  const value = item?.available;

  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "true" || normalized === "available" || normalized === "in_stock";
  }

  if (typeof value === "number") {
    return value > 0;
  }

  return true;
}

function normalizeMenuId(item) {
  const rawValue =
    item?.menu_id ??
    item?.menuId ??
    item?.id ??
    item?.item_id ??
    item?.itemId ??
    item?.product_id ??
    item?.productId ??
    null;

  if (rawValue === null || rawValue === undefined || rawValue === "") {
    return null;
  }

  const numericValue = Number(rawValue);

  if (Number.isFinite(numericValue) && numericValue > 0) {
    return numericValue;
  }

  const textValue = String(rawValue).trim();
  return textValue || null;
}

function resolveMenuItemName(item) {
  const directName = readFirstText(
    item?.productname,
    item?.product_name,
    item?.productName,
    item?.menu_name,
    item?.menuName,
    item?.item_name,
    item?.itemName,
    item?.name,
    item?.title,
    item?.label,
    item?.Product?.productname,
    item?.Product?.product_name,
    item?.Product?.productName,
    item?.Product?.menu_name,
    item?.Product?.item_name,
    item?.Product?.name,
    item?.product?.productname,
    item?.product?.product_name,
    item?.product?.productName,
    item?.product?.menu_name,
    item?.product?.item_name,
    item?.product?.name,
    item?.products?.productname,
    item?.products?.product_name,
    item?.products?.productName,
    item?.products?.menu_name,
    item?.products?.item_name,
    item?.products?.name,
    item?.Menu?.name,
    item?.Menu?.item_name,
    item?.menu?.name,
    item?.menu?.item_name,
    item?.Item?.name,
    item?.Item?.item_name,
    item?.item?.name,
    item?.item?.item_name,
  );

  if (directName) {
    return directName;
  }

  const objectValues = Object.values(item ?? {});
  const stringCandidate = objectValues.find((value) => typeof value === "string" && value.trim().length > 0);
  return typeof stringCandidate === "string" ? stringCandidate.trim() : "";
}

function resolveCategoryLabel(item, categoryLabelById) {
  const namedCategory = readFirstText(
    item?.category_name,
    item?.category,
    item?.category?.name,
    item?.Category?.name,
    item?.categories?.name,
    item?.product_category?.name,
  );

  if (namedCategory) {
    return namedCategory;
  }

  const categoryId = resolveMenuCategoryId(item);

  if (Number.isFinite(categoryId) && categoryId > 0 && categoryLabelById.has(categoryId)) {
    return categoryLabelById.get(categoryId);
  }

  if (Number.isFinite(categoryId) && categoryId > 0) {
    return `Category ${categoryId}`;
  }

  return "Uncategorized";
}

function resolveMenuCategoryId(item) {
  const categoryIdCandidates = [
    item?.category_id,
    item?.categoryId,
    item?.categories_id,
    item?.categoriesId,
    item?.category?.category_id,
    item?.Category?.category_id,
    item?.categories?.category_id,
    item?.category?.id,
    item?.Category?.id,
    item?.categories?.id,
  ];

  for (const candidate of categoryIdCandidates) {
    const parsed = Number(candidate);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.floor(parsed);
    }
  }

  return null;
}

function resolveMenuItemCategoryId(item) {
  const categoryIdCandidates = [
    item?.item_category_id,
    item?.itemCategoryId,
    item?.item_category?.category_id,
    item?.itemCategory?.category_id,
    item?.item_categories?.category_id,
    item?.item_category?.id,
    item?.itemCategory?.id,
    item?.item_categories?.id,
  ];

  for (const candidate of categoryIdCandidates) {
    const parsed = Number(candidate);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.floor(parsed);
    }
  }

  return null;
}

function normalizeCategoryIdNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : null;
}

function normalizeMenuItems(items, categoryLabelById) {
  return (Array.isArray(items) ? items : [])
    .map((item, index) => {
      const title = resolveMenuItemName(item) || `Menu Item ${index + 1}`;

      const menuId = normalizeMenuId(item);
      const keyId = menuId === null ? `menu-row-${index + 1}` : `menu-${menuId}`;
      const menuCategoryId = resolveMenuCategoryId(item);
      const itemCategoryId = resolveMenuItemCategoryId(item);

      return {
        id: keyId,
        menuId,
        menuCategoryId,
        itemCategoryId,
        categoryId: itemCategoryId ?? menuCategoryId,
        title,
        description:
          readFirstText(
            item?.description,
            item?.details,
            item?.menu_description,
            item?.item_description,
            item?.Product?.description,
            item?.product?.description,
            item?.products?.description,
            item?.Menu?.description,
            item?.menu?.description,
            item?.Item?.description,
            item?.item?.description,
          ) ||
          "No description available.",
        price: parsePriceValue(
          item?.price ??
            item?.item_price ??
            item?.selling_price ??
            item?.amount ??
            item?.unit_price ??
            item?.Product?.price ??
            item?.product?.price ??
            item?.products?.price ??
            0,
        ),
        image:
          readFirstText(
            item?.image_url,
            item?.image,
            item?.imageUrl,
            item?.photo_url,
            item?.photo,
            item?.Product?.image_url,
            item?.product?.image_url,
            item?.products?.image_url,
            item?.Menu?.image_url,
            item?.menu?.image_url,
          ) ||
          fallbackItemImage,
        category: resolveCategoryLabel(item, categoryLabelById),
        available: isItemAvailable(item),
      };
    })
    .filter(Boolean);
}

function normalizeInventoryIdentifier(value) {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  const numericValue = Number(value);
  if (Number.isFinite(numericValue) && numericValue > 0) {
    return String(numericValue);
  }

  return String(value).trim().toLowerCase();
}

function resolveInventoryRowId(row) {
  const candidate = row?.id ?? row?.inventory_id ?? row?.inventoryId ?? null;
  const normalized = Number(candidate);

  if (Number.isFinite(normalized) && normalized > 0) {
    return normalized;
  }

  const textCandidate = String(candidate ?? "").trim();
  return textCandidate || null;
}

function resolveInventoryItemIdentifier(row) {
  const candidates = [
    row?.item_id,
    row?.product_id,
    row?.menu_id,
    row?.sku,
    row?.code,
    row?.id,
    row?.inventory_id,
  ];

  for (const candidate of candidates) {
    const normalized = normalizeInventoryIdentifier(candidate);
    if (normalized) {
      return candidate;
    }
  }

  return null;
}

function resolveInventoryName(row) {
  return (
    readFirstText(row?.item_name, row?.name, row?.product_name, row?.menu_name, row?.title, row?.label) || ""
  );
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

function resolveInventoryCategoryId(row) {
  const categoryIdCandidates = [
    row?.item_category_id,
    row?.itemCategoryId,
    row?.category_id,
    row?.categoryId,
    row?.category?.id,
    row?.Category?.id,
    row?.categories?.id,
    row?.category?.category_id,
    row?.Category?.category_id,
    row?.categories?.category_id,
  ];

  for (const candidate of categoryIdCandidates) {
    const parsed = Number(candidate);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.floor(parsed);
    }
  }

  return null;
}

function resolveInventoryStock(row) {
  const stock = parsePriceValue(row?.current_stock ?? 0);
  return Math.max(0, Math.floor(stock));
}

function resolveStockState(currentStock) {
  const normalizedStock = Math.max(0, Math.floor(parsePriceValue(currentStock)));

  if (normalizedStock <= 0) {
    return {
      key: "out_of_stock",
      label: "Out of Stock",
      badgeClass: "bg-red-900 text-red-200",
      available: false,
    };
  }

  if (normalizedStock <= 10) {
    return {
      key: "low_stock",
      label: "Low Stock",
      badgeClass: "bg-amber-900 text-amber-200",
      available: true,
    };
  }

  return {
    key: "in_stock",
    label: "In Stock",
    badgeClass: "bg-emerald-900 text-emerald-200",
    available: true,
  };
}

function resolveManagedStockValue(value) {
  if (value === null || value === undefined || value === "") {
    return {
      hasStockControl: false,
      stock: null,
    };
  }

  const stock = parsePriceValue(value);

  if (!Number.isFinite(stock)) {
    return {
      hasStockControl: false,
      stock: null,
    };
  }

  return {
    hasStockControl: true,
    stock: Math.max(0, stock),
  };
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
const PRODUCTION_CATEGORY_OVERRIDES = [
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

function normalizeNameForMatch(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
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

  return Array.from(aliasSet).filter(Boolean);
}

function isCategoryBlockedByInventory(menuItem, inventoryLookup) {
  const menuAliases = resolveProductionCategoryAliasesForMenuItem(menuItem);

  if (menuAliases.length === 0) {
    return false;
  }

  return menuAliases.some((alias) => inventoryLookup.outOfStockCategoryAliases.has(alias));
}

function resolveCategoryStockLimit(menuItem, inventoryLookup) {
  const menuAliases = resolveProductionCategoryAliasesForMenuItem(menuItem);

  if (menuAliases.length === 0) {
    return null;
  }

  const matchedStockLimits = [];

  for (const alias of menuAliases) {
    if (inventoryLookup.categoryAliasMinStock.has(alias)) {
      matchedStockLimits.push(parsePriceValue(inventoryLookup.categoryAliasMinStock.get(alias)));
    }
  }

  const normalizedStockLimits = matchedStockLimits
    .filter((value) => Number.isFinite(value))
    .map((value) => Math.max(0, Math.floor(value)));

  if (normalizedStockLimits.length === 0) {
    return null;
  }

  return Math.min(...normalizedStockLimits);
}

function doCategoryAliasesMatch(firstCategory, secondCategory) {
  const firstAliases = buildCategoryAliases(firstCategory);
  const secondAliases = buildCategoryAliases(secondCategory);

  if (firstAliases.length === 0 || secondAliases.length === 0) {
    return false;
  }

  const secondAliasSet = new Set(secondAliases);
  for (const firstAlias of firstAliases) {
    if (secondAliasSet.has(firstAlias)) {
      return true;
    }
  }

  for (const firstAlias of firstAliases) {
    if (firstAlias.length < 3) {
      continue;
    }

    for (const secondAlias of secondAliases) {
      if (secondAlias.length < 3) {
        continue;
      }

      if (firstAlias.includes(secondAlias) || secondAlias.includes(firstAlias)) {
        return true;
      }
    }
  }

  return false;
}

function resolveInventoryRowKey(row) {
  const rowId = resolveInventoryRowId(row);
  if (rowId !== null && rowId !== undefined && String(rowId).trim() !== "") {
    return `row:${String(rowId)}`;
  }

  const itemIdentifier = normalizeInventoryIdentifier(resolveInventoryItemIdentifier(row));
  if (itemIdentifier) {
    return `item:${itemIdentifier}`;
  }

  const nameKey = String(resolveInventoryName(row)).trim().toLowerCase();
  if (nameKey) {
    return `name:${nameKey}`;
  }

  return "";
}

function selectPreferredInventoryRow(rows, { preferProduction = true } = {}) {
  const normalizedRows = Array.isArray(rows) ? rows.filter(Boolean) : [];
  if (normalizedRows.length === 0) {
    return null;
  }

  const isProductionRow = (row) => {
    if (!preferProduction) {
      return false;
    }

    const searchText = `${resolveInventoryName(row)} ${resolveInventoryCategory(row)}`.toLowerCase();
    return searchText.includes("production");
  };

  const sortedRows = normalizedRows
    .slice()
    .sort((first, second) => {
      const productionScore = Number(isProductionRow(second)) - Number(isProductionRow(first));
      if (productionScore !== 0) {
        return productionScore;
      }

      return parsePriceValue(second?.stock) - parsePriceValue(first?.stock);
    });

  return sortedRows[0] ?? null;
}

function resolveItemCategoryRowId(categoryRow) {
  const idCandidates = [
    categoryRow?.id,
    categoryRow?.category_id,
    categoryRow?.item_category_id,
    categoryRow?.categoryId,
    categoryRow?.itemCategoryId,
    categoryRow?.raw?.id,
    categoryRow?.raw?.category_id,
    categoryRow?.raw?.item_category_id,
    categoryRow?.raw?.categoryId,
    categoryRow?.raw?.itemCategoryId,
  ];

  for (const candidate of idCandidates) {
    const parsed = Number(candidate);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.floor(parsed);
    }
  }

  return null;
}

function resolveItemCategoryLabel(categoryRow) {
  return readFirstText(
    categoryRow?.label,
    categoryRow?.name,
    categoryRow?.category_name,
    categoryRow?.item_category,
    categoryRow?.itemCategoryName,
    categoryRow?.title,
    categoryRow?.raw?.label,
    categoryRow?.raw?.name,
    categoryRow?.raw?.category_name,
    categoryRow?.raw?.item_category,
    categoryRow?.raw?.itemCategoryName,
    categoryRow?.raw?.title,
  );
}

function buildItemCategoryLinkLookup(menuCategories, itemCategories) {
  const itemCategoryIdByAlias = new Map();
  const itemCategoryIdById = new Map();
  const menuCategoryIdToItemCategoryId = new Map();

  (Array.isArray(itemCategories) ? itemCategories : []).forEach((categoryRow) => {
    const categoryId = resolveItemCategoryRowId(categoryRow);
    const categoryLabel = resolveItemCategoryLabel(categoryRow);

    if (categoryId !== null) {
      itemCategoryIdById.set(String(categoryId), categoryId);
    }

    for (const alias of buildCategoryAliases(categoryLabel)) {
      if (!itemCategoryIdByAlias.has(alias) && categoryId !== null) {
        itemCategoryIdByAlias.set(alias, categoryId);
      }
    }
  });

  (Array.isArray(menuCategories) ? menuCategories : []).forEach((menuCategoryRow) => {
    const menuCategoryId = normalizeCategoryIdNumber(menuCategoryRow?.id ?? menuCategoryRow?.category_id);
    const menuCategoryLabel = readFirstText(
      menuCategoryRow?.label,
      menuCategoryRow?.name,
      menuCategoryRow?.category_name,
    );

    if (menuCategoryId === null) {
      return;
    }

    if (itemCategoryIdById.has(String(menuCategoryId))) {
      menuCategoryIdToItemCategoryId.set(menuCategoryId, itemCategoryIdById.get(String(menuCategoryId)));
      return;
    }

    for (const alias of buildCategoryAliases(menuCategoryLabel)) {
      if (itemCategoryIdByAlias.has(alias)) {
        menuCategoryIdToItemCategoryId.set(menuCategoryId, itemCategoryIdByAlias.get(alias));
        return;
      }
    }
  });

  return {
    itemCategoryIdByAlias,
    menuCategoryIdToItemCategoryId,
  };
}

function resolveLinkedItemCategoryIdForMenuItem(menuItem, itemCategoryLookup) {
  const directItemCategoryId = normalizeCategoryIdNumber(menuItem?.itemCategoryId);
  if (directItemCategoryId !== null) {
    return directItemCategoryId;
  }

  const menuCategoryId = normalizeCategoryIdNumber(menuItem?.menuCategoryId ?? menuItem?.categoryId);
  if (menuCategoryId !== null && itemCategoryLookup.menuCategoryIdToItemCategoryId.has(menuCategoryId)) {
    return itemCategoryLookup.menuCategoryIdToItemCategoryId.get(menuCategoryId);
  }

  for (const alias of buildCategoryAliases(menuItem?.category)) {
    if (itemCategoryLookup.itemCategoryIdByAlias.has(alias)) {
      return itemCategoryLookup.itemCategoryIdByAlias.get(alias);
    }
  }

  return null;
}

function buildInventoryLookup(rows) {
  const byIdentifier = new Map();
  const byName = new Map();
  const byCategoryId = new Map();
  const byCategoryAlias = new Map();
  const outOfStockCategoryAliases = new Set();
  const categoryAliasMinStock = new Map();

  (Array.isArray(rows) ? rows : []).forEach((row) => {
    const normalizedIdentifier = normalizeInventoryIdentifier(resolveInventoryItemIdentifier(row));
    const normalizedName = String(resolveInventoryName(row)).trim().toLowerCase();
    const stockValue = resolveInventoryStock(row);
    const normalizedRow = {
      row,
      rowId: resolveInventoryRowId(row),
      itemIdentifier: resolveInventoryItemIdentifier(row),
      stock: stockValue,
      name: resolveInventoryName(row),
      category: resolveInventoryCategory(row),
      categoryId: resolveInventoryCategoryId(row),
    };

    if (normalizedIdentifier) {
      byIdentifier.set(normalizedIdentifier, normalizedRow);
    }

    if (normalizedName) {
      byName.set(normalizedName, normalizedRow);
    }

    if (normalizedRow.categoryId !== null) {
      const categoryKey = String(normalizedRow.categoryId);
      const currentRows = byCategoryId.get(categoryKey) ?? [];
      byCategoryId.set(categoryKey, [...currentRows, normalizedRow]);
    }

    if (stockValue <= 0) {
      const categoryAliases = buildCategoryAliases(normalizedRow.category);

      categoryAliases.forEach((alias) => {
        outOfStockCategoryAliases.add(alias);
      });
    }

    const categoryAliases = buildCategoryAliases(normalizedRow.category);
    categoryAliases.forEach((alias) => {
      const currentRows = byCategoryAlias.get(alias) ?? [];
      byCategoryAlias.set(alias, [...currentRows, normalizedRow]);
    });

    categoryAliases.forEach((alias) => {
      const currentMinimum = categoryAliasMinStock.get(alias);

      if (currentMinimum === undefined || stockValue < currentMinimum) {
        categoryAliasMinStock.set(alias, stockValue);
      }
    });
  });

  return {
    byIdentifier,
    byName,
    byCategoryId,
    byCategoryAlias,
    outOfStockCategoryAliases,
    categoryAliasMinStock,
  };
}

function resolveInventoryEntryForMenuItem(menuItem, inventoryLookup) {
  const menuCategoryCandidates = [
    menuItem?.itemCategoryId,
    menuItem?.categoryId,
    menuItem?.menuCategoryId,
  ];

  for (const categoryCandidate of menuCategoryCandidates) {
    const menuCategoryId = Number(categoryCandidate);
    if (!Number.isFinite(menuCategoryId) || menuCategoryId <= 0) {
      continue;
    }

    const categoryKey = String(Math.floor(menuCategoryId));
    const linkedCategoryRows = inventoryLookup.byCategoryId.get(categoryKey) ?? [];

    if (linkedCategoryRows.length > 0) {
      const preferredRow = selectPreferredInventoryRow(linkedCategoryRows, { preferProduction: true });
      if (preferredRow) {
        return preferredRow;
      }
    }
  }

  const categoryAliasRows = [];
  const categoryAliasRowKeys = new Set();
  const productionCategoryAliases = resolveProductionCategoryAliasesForMenuItem(menuItem);
  for (const alias of productionCategoryAliases) {
    const aliasRows = inventoryLookup.byCategoryAlias?.get(alias) ?? [];
    for (const aliasRow of aliasRows) {
      const rowKey = resolveInventoryRowKey(aliasRow?.row);
      if (!rowKey || categoryAliasRowKeys.has(rowKey)) {
        continue;
      }
      categoryAliasRowKeys.add(rowKey);
      categoryAliasRows.push(aliasRow);
    }
  }

  if (categoryAliasRows.length > 0) {
    const preferredAliasRow = selectPreferredInventoryRow(categoryAliasRows, { preferProduction: true });
    if (preferredAliasRow) {
      return preferredAliasRow;
    }
  }

  const identifierCandidates = [
    menuItem?.menuId,
    menuItem?.id,
    typeof menuItem?.id === "string" && menuItem.id.startsWith("menu-")
      ? menuItem.id.slice(5)
      : "",
  ]
    .map((value) => normalizeInventoryIdentifier(value))
    .filter(Boolean);

  for (const identifierCandidate of identifierCandidates) {
    if (inventoryLookup.byIdentifier.has(identifierCandidate)) {
      return inventoryLookup.byIdentifier.get(identifierCandidate);
    }
  }

  const normalizedTitle = String(menuItem?.title ?? "").trim().toLowerCase();
  if (normalizedTitle && inventoryLookup.byName.has(normalizedTitle)) {
    return inventoryLookup.byName.get(normalizedTitle);
  }

  return null;
}

function generateOrderReference() {
  return `#POS-${Date.now().toString().slice(-6)}`;
}

function getStoredCashierUser() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = localStorage.getItem("abc_cashier_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function resolveCashierName(cashierUser) {
  return (
    [cashierUser?.first_name, cashierUser?.last_name].filter(Boolean).join(" ").trim() ||
    cashierUser?.name ||
    cashierUser?.full_name ||
    cashierUser?.username ||
    cashierUser?.employee_code ||
    cashierUser?.email ||
    "Cashier Profile"
  );
}

function formatQuantity(quantity) {
  return String(Math.max(1, Math.floor(parsePriceValue(quantity)))).padStart(2, "0");
}

function formatServiceTypeLabel(value) {
  if (value === "takeaway") {
    return "Take Away";
  }

  if (value === "dine_in") {
    return "Dine In";
  }

  return "Service";
}

function formatPaymentMethodLabel(value) {
  if (value === "cash") {
    return "Cash";
  }

  if (value === "paymongo") {
    return "PayMongo";
  }

  if (value === "card") {
    return "Card";
  }

  if (value === "digital") {
    return "Digital";
  }

  return "Payment";
}

function formatReceiptTimestamp(value) {
  const timestamp = new Date(value).getTime();

  if (!Number.isFinite(timestamp)) {
    return "N/A";
  }

  return new Date(timestamp).toLocaleString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDateInputValue(dateValue) {
  const date = dateValue instanceof Date ? dateValue : new Date(dateValue);
  const timestamp = date.getTime();

  if (!Number.isFinite(timestamp)) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function startOfLocalDay(dateValue) {
  const date = dateValue instanceof Date ? new Date(dateValue.getTime()) : new Date(dateValue);
  date.setHours(0, 0, 0, 0);
  return date;
}

function endOfLocalDay(dateValue) {
  const date = dateValue instanceof Date ? new Date(dateValue.getTime()) : new Date(dateValue);
  date.setHours(23, 59, 59, 999);
  return date;
}

function resolveWeekStart(dateValue) {
  const date = startOfLocalDay(dateValue);
  const day = date.getDay();
  const mondayOffset = (day + 6) % 7;
  date.setDate(date.getDate() - mondayOffset);
  return date;
}

function resolveMonthStart(dateValue) {
  const date = startOfLocalDay(dateValue);
  date.setDate(1);
  return date;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function escapePdfText(value) {
  return String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapPdfText(value, maxLength = 60) {
  const source = String(value ?? "").trim();

  if (!source) {
    return [];
  }

  const words = source.split(/\s+/);
  const lines = [];
  let currentLine = "";

  for (const word of words) {
    const nextLine = currentLine ? `${currentLine} ${word}` : word;
    if (nextLine.length <= maxLength) {
      currentLine = nextLine;
      continue;
    }

    if (currentLine) {
      lines.push(currentLine);
      currentLine = word;
      continue;
    }

    lines.push(word.slice(0, maxLength));
    currentLine = word.slice(maxLength);
  }

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines;
}

function buildProfessionalReceiptPdfBytes(transaction) {
  const receiptDate = transaction?.timestamp ? formatReceiptTimestamp(transaction.timestamp) : "N/A";
  const amount = formatCurrencyForPdf(transaction?.totalAmount || 0);
  const reference = String(transaction?.reference || "N/A");
  const customerName = String(transaction?.customerName || "Walk-in Customer");
  const serviceType = String(transaction?.serviceType || "N/A");
  const paymentLabel = `${transaction?.paymentMethod || "N/A"} (${transaction?.paymentStatus || "N/A"})`;
  const statusLabel = String(transaction?.orderStatus || "N/A");
  const itemsLines = wrapPdfText(transaction?.itemsSummary || "No item details", 64).slice(0, 12);
  const receiptId = `RCP-${reference.replace(/[^\w-]+/g, "").slice(-10) || "000000"}`;
  const commands = [];
  const pushText = (fontName, fontSize, x, y, textValue) => {
    commands.push(`BT /${fontName} ${fontSize} Tf ${x} ${y} Td (${escapePdfText(textValue)}) Tj ET`);
  };

  commands.push("1 w");
  commands.push("0.66 0.22 0.19 RG");
  commands.push("36 40 540 712 re S");
  commands.push("1 1 1 rg");
  commands.push("48 52 516 688 re f");
  commands.push("0.72 0.30 0.26 RG");
  commands.push("48 52 516 688 re S");

  // Solid brand header.
  commands.push("0.62 0.16 0.13 rg");
  commands.push("48 674 516 66 re f");
  commands.push("0.56 0.12 0.10 RG");
  commands.push("48 674 516 66 re S");
  commands.push("1 1 1 rg");
  pushText("F2", 20, 64, 714, "ANDREI BITES CORNER");
  pushText("F1", 10, 64, 696, "Cashier Receipt");
  pushText("F1", 10, 412, 714, `Receipt: ${receiptId}`);
  pushText("F1", 10, 412, 696, `Date: ${receiptDate}`);

  // Solid section bar for transaction details.
  commands.push("0.86 0.32 0.27 rg");
  commands.push("64 636 484 20 re f");
  commands.push("0.74 0.22 0.18 RG");
  commands.push("64 636 484 20 re S");
  commands.push("1 1 1 rg");
  pushText("F2", 11, 76, 642, "Transaction Details");

  commands.push("0.18 0.14 0.13 rg");

  pushText("F1", 10, 64, 624, `Reference: ${reference}`);
  pushText("F1", 10, 64, 606, `Customer: ${customerName}`);
  pushText("F1", 10, 64, 588, `Service: ${serviceType}`);
  pushText("F1", 10, 64, 570, `Payment: ${paymentLabel}`);
  pushText("F1", 10, 64, 552, `Status: ${statusLabel}`);

  // Solid section bar for items.
  commands.push("0.86 0.32 0.27 rg");
  commands.push("64 504 484 20 re f");
  commands.push("0.74 0.22 0.18 RG");
  commands.push("64 504 484 20 re S");
  commands.push("1 1 1 rg");
  pushText("F2", 11, 76, 510, "Items");

  commands.push("0.97 0.95 0.94 rg");
  commands.push("64 348 484 156 re f");
  commands.push("0.80 0.70 0.66 RG");
  commands.push("64 348 484 156 re S");
  commands.push("0.18 0.14 0.13 rg");

  let itemsY = 486;
  if (itemsLines.length === 0) {
    pushText("F1", 10, 76, itemsY, "- No item details");
  } else {
    for (const line of itemsLines) {
      pushText("F1", 10, 76, itemsY, `- ${line}`);
      itemsY -= 14;
      if (itemsY < 362) {
        break;
      }
    }
  }

  // Solid total box.
  commands.push("0.62 0.16 0.13 rg");
  commands.push("64 256 484 74 re f");
  commands.push("0.56 0.12 0.10 RG");
  commands.push("64 256 484 74 re S");
  commands.push("1 1 1 rg");
  pushText("F1", 10, 76, 308, "Total Amount");
  pushText("F2", 22, 76, 280, amount);

  commands.push("0.18 0.14 0.13 rg");
  pushText("F1", 9, 64, 220, "Generated from Supabase orders table.");
  pushText("F1", 9, 64, 204, "This receipt is system-generated for cashier sales records.");

  const contentStream = commands.join("\n");
  const header = "%PDF-1.4\n";
  const objects = [];
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
  objects.push(
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
  );
  objects.push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
  objects.push("5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");
  objects.push(`6 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`);

  const parts = [header];
  const offsets = [0];
  let offset = header.length;

  for (const objectText of objects) {
    offsets.push(offset);
    parts.push(objectText);
    offset += objectText.length;
  }

  const xrefStart = offset;
  const xrefRows = [`xref\n0 ${objects.length + 1}\n`, "0000000000 65535 f \n"];

  for (let index = 1; index <= objects.length; index += 1) {
    xrefRows.push(`${String(offsets[index]).padStart(10, "0")} 00000 n \n`);
  }

  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  parts.push(xrefRows.join(""));
  parts.push(trailer);

  return new TextEncoder().encode(parts.join(""));
}

function buildBasketOrderNotes(items = []) {
  return (Array.isArray(items) ? items : [])
    .map((item) => {
      const title = String(item?.title ?? item?.name ?? "").trim();
      if (!title) {
        return "";
      }

      const quantity = Math.max(1, Math.floor(Number(item?.quantity) || 0));
      return `${title} x${quantity}`;
    })
    .filter(Boolean)
    .join(", ");
}

function normalizeCompareToken(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  if (typeof value === "string" && value.trim()) {
    return value.trim().toLowerCase();
  }

  return "";
}

function resolveTransactionTimestamp(orderRow) {
  const dateValue = readFirstText(
    orderRow?.updated_at,
    orderRow?.created_at,
    orderRow?.order_date,
    orderRow?.date,
    orderRow?.timestamp,
  );
  const timestamp = new Date(dateValue).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function resolveTransactionReference(orderRow) {
  return (
    readFirstText(
      orderRow?.order_id_custom,
      orderRow?.order_reference,
      orderRow?.order_number,
      orderRow?.order_no,
      orderRow?.reference,
      orderRow?.transaction_id,
      orderRow?.invoice_no,
      orderRow?.invoice_number,
    ) ||
    (orderRow?.order_id ? `#${orderRow.order_id}` : "") ||
    (orderRow?.id ? `#${orderRow.id}` : "") ||
    "N/A"
  );
}

function resolveTransactionTotal(orderRow) {
  const total = parsePriceValue(
    orderRow?.total_amount ??
    orderRow?.amount ??
    orderRow?.grand_total ??
    orderRow?.total ??
    orderRow?.subtotal_amount ??
    orderRow?.subtotal ??
    0,
  );

  return Number.isFinite(total) ? Math.max(0, total) : 0;
}

function resolveTransactionStatus(orderRow) {
  return (
    readFirstText(
      orderRow?.order_status,
      orderRow?.status,
      orderRow?.kitchen_status,
      orderRow?.processing_status,
    ) || "pending"
  );
}

function resolveTransactionPaymentStatus(orderRow) {
  return readFirstText(orderRow?.payment_status) || "unknown";
}

function resolveTransactionServiceType(orderRow) {
  return (
    readFirstText(orderRow?.service_type, orderRow?.order_type, orderRow?.fulfillment_type) || "Dine In"
  );
}

function resolveTransactionCustomerName(orderRow) {
  return (
    readFirstText(
      orderRow?.customer_name,
      orderRow?.customer?.name,
      orderRow?.customers?.name,
      orderRow?.user?.full_name,
      orderRow?.users?.full_name,
    ) || "Walk-in Customer"
  );
}

function resolveTransactionItemsSummary(orderRow) {
  return (
    readFirstText(
      orderRow?.menu_names,
      orderRow?.item_names,
      orderRow?.order_items,
      orderRow?.items,
      orderRow?.order_notes,
      orderRow?.notes,
    ) || "No item details"
  );
}

function resolveTransactionCashierName(orderRow) {
  return readFirstText(orderRow?.cashier_name, orderRow?.processed_by, orderRow?.handled_by, orderRow?.cashier);
}

function belongsToCashierTransaction(orderRow, cashierUser, cashierDisplayName) {
  const scopeIdCandidates = [
    cashierUser?.user_id,
    cashierUser?.id,
    cashierUser?.cashier_id,
    cashierUser?.cashierId,
    cashierUser?.employee_code,
    cashierUser?.employeeCode,
  ]
    .map((candidate) => normalizeCompareToken(candidate))
    .filter(Boolean);
  const scopeIds = new Set(scopeIdCandidates);
  const normalizedCashierName = normalizeCompareToken(cashierDisplayName);

  const rowIdCandidates = [
    orderRow?.cashier_id,
    orderRow?.cashier_user_id,
    orderRow?.user_id,
    orderRow?.users_id,
    orderRow?.id_user,
  ]
    .map((candidate) => normalizeCompareToken(candidate))
    .filter(Boolean);
  const rowCashierName = normalizeCompareToken(resolveTransactionCashierName(orderRow));

  if (rowIdCandidates.some((candidate) => scopeIds.has(candidate))) {
    return true;
  }

  if (rowCashierName && normalizedCashierName && rowCashierName === normalizedCashierName) {
    return true;
  }

  const sourceText = [
    readFirstText(orderRow?.source),
    readFirstText(orderRow?.channel),
    readFirstText(orderRow?.order_source),
  ]
    .join(" ")
    .toLowerCase();
  const isCashierSource = /(cashier|(^|[\s_-])pos($|[\s_-])|counter|walk[\s_-]?in|desk)/.test(sourceText);
  const hasRowCashierIdentity = rowIdCandidates.length > 0 || Boolean(rowCashierName);

  if (!hasRowCashierIdentity && isCashierSource) {
    return true;
  }

  if (scopeIds.size === 0 && !normalizedCashierName) {
    return isCashierSource;
  }

  return false;
}

function normalizeServiceTypeToken(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

function isDineInOrTakeOutToken(value) {
  const token = normalizeServiceTypeToken(value);

  if (!token) {
    return false;
  }

  if (token === "dine_in" || token === "dinein") {
    return true;
  }

  if (token === "takeaway" || token === "take_away" || token === "takeout" || token === "take_out") {
    return true;
  }

  if (token === "pickup" || token === "pick_up") {
    return true;
  }

  if (/dine[_]?in/.test(token)) {
    return true;
  }

  if (/take[_]?(out|away)/.test(token)) {
    return true;
  }

  return false;
}

function isDineInOrTakeOutOrder(orderRow) {
  const orderTypeCandidates = [orderRow?.order_type, orderRow?.orderType].filter(
    (value) => String(value ?? "").trim().length > 0,
  );

  if (orderTypeCandidates.length > 0) {
    return orderTypeCandidates.some((value) => isDineInOrTakeOutToken(value));
  }

  const fallbackCandidates = [
    orderRow?.service_type,
    orderRow?.serviceType,
    orderRow?.fulfillment_type,
    orderRow?.fulfillmentType,
  ];

  return fallbackCandidates.some((value) => isDineInOrTakeOutToken(value));
}

function CashiersPosDash({
  onClockOut,
  onNavigateDashboard,
  onNavigateOrders,
  onNavigateKitchen,
  onNavigateInventory,
  onOpenSettings,
}) {
  const [menuItems, setMenuItems] = useState(() => initialCachedCashierPosMenu.items);
  const [menuCategories, setMenuCategories] = useState(() => initialCachedCashierPosMenu.categories);
  const [inventoryRows, setInventoryRows] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Items");
  const [basketItems, setBasketItems] = useState([]);
  const [serviceType, setServiceType] = useState("dine_in");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [isLoadingMenu, setIsLoadingMenu] = useState(() => initialCachedCashierPosMenu.items.length === 0);
  const [isMenuFetchPending, setIsMenuFetchPending] = useState(false);
  const [menuError, setMenuError] = useState("");
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [paymentSuccess, setPaymentSuccess] = useState("");
  const [activeOrderReference, setActiveOrderReference] = useState(generateOrderReference);
  const [receiptData, setReceiptData] = useState(null);
  const [isSalesModalOpen, setIsSalesModalOpen] = useState(false);
  const [isSalesLoading, setIsSalesLoading] = useState(false);
  const [salesError, setSalesError] = useState("");
  const [salesTransactions, setSalesTransactions] = useState([]);
  const [salesLastSyncedAt, setSalesLastSyncedAt] = useState(0);
  const [salesDatePreset, setSalesDatePreset] = useState("monthly");
  const [salesDateStart, setSalesDateStart] = useState(() => formatDateInputValue(resolveMonthStart(new Date())));
  const [salesDateEnd, setSalesDateEnd] = useState(() => formatDateInputValue(new Date()));
  const [salesPage, setSalesPage] = useState(1);
  const hasMenuItemsRef = useRef(menuItems.length > 0);

  useEffect(() => {
    hasMenuItemsRef.current = menuItems.length > 0;
  }, [menuItems.length]);

  const loadMenuItems = useCallback(async () => {
    if (!hasMenuItemsRef.current) {
      setIsLoadingMenu(true);
    }
    setIsMenuFetchPending(true);
    setMenuError("");
    const cancelLoadingCap = startLoadingCap(() => {
      setIsLoadingMenu(false);
    }, 120000);

    try {
      let [itemsResult, categoriesResult, itemCategoriesResult, inventoryResult] = await Promise.all([
        fetchMenuItemsFromSupabaseTable(),
        fetchMenuCategoriesFromSupabaseTable(),
        fetchItemCategories(),
        fetchInventoryItems({
          preferredTableName: "inventory_items",
          strictTable: true,
          fallbackToMenu: false,
        }),
      ]);

      const needsFallbackFetch = Boolean(itemsResult?.error) || Boolean(categoriesResult?.error);

      if (needsFallbackFetch) {
        const [fallbackItemsResult, fallbackCategoriesResult] = await Promise.all([
          fetchMenuItems(),
          fetchMenuCategories(),
        ]);

        const supabaseHasItems = Array.isArray(itemsResult?.items) && itemsResult.items.length > 0;
        const supabaseHasCategories =
          Array.isArray(categoriesResult?.categories) && categoriesResult.categories.length > 0;

        if (!supabaseHasItems) {
          itemsResult = fallbackItemsResult;
        }

        if (!supabaseHasCategories) {
          categoriesResult = fallbackCategoriesResult;
        }
      }

      const normalizedCategories = Array.isArray(categoriesResult?.categories) ? categoriesResult.categories : [];
      const normalizedItemCategories = Array.isArray(itemCategoriesResult?.categories)
        ? itemCategoriesResult.categories
        : [];
      const categoryLabelById = new Map();

      normalizedCategories.forEach((category) => {
        const id = normalizeCategoryIdNumber(category?.id ?? category?.category_id);
        const label = readFirstText(category?.label, category?.name);

        if (id !== null && label) {
          categoryLabelById.set(id, label);
        }
      });

      setMenuCategories(normalizedCategories);

      if (itemsResult?.error) {
        setMenuError(itemsResult.error.message || "Unable to load menu items.");
        return;
      }

      const rawItems = Array.isArray(itemsResult?.items)
        ? itemsResult.items
        : Array.isArray(itemsResult?.data)
          ? itemsResult.data
          : [];
      const itemCategoryLookup = buildItemCategoryLinkLookup(normalizedCategories, normalizedItemCategories);
      const normalizedMenuItems = normalizeMenuItems(rawItems, categoryLabelById).map((menuItem) => {
        const linkedItemCategoryId = resolveLinkedItemCategoryIdForMenuItem(menuItem, itemCategoryLookup);
        const fallbackCategoryId = normalizeCategoryIdNumber(menuItem?.menuCategoryId ?? menuItem?.categoryId);

        return {
          ...menuItem,
          itemCategoryId: linkedItemCategoryId,
          categoryId: linkedItemCategoryId ?? fallbackCategoryId,
        };
      });
      const normalizedInventoryRows = Array.isArray(inventoryResult?.items) ? inventoryResult.items : [];

      setMenuItems(normalizedMenuItems);
      setInventoryRows(normalizedInventoryRows);
      persistCachedCashierPosMenu(normalizedMenuItems, normalizedCategories);

      if (rawItems.length > 0 && normalizedMenuItems.length === 0) {
        setMenuError("Menu records were found, but item names are missing. Please check menu item fields.");
      }
    } catch (error) {
      setMenuError(error?.message || "Unable to load menu items.");
    } finally {
      cancelLoadingCap();
      setIsMenuFetchPending(false);
      setIsLoadingMenu(false);
    }
  }, []);

  useEffect(() => {
    loadMenuItems();
  }, [loadMenuItems]);

  const inventoryLookup = useMemo(() => buildInventoryLookup(inventoryRows), [inventoryRows]);

  const menuItemsWithStock = useMemo(
    () =>
      menuItems.map((item) => {
        const inventoryEntry = resolveInventoryEntryForMenuItem(item, inventoryLookup);
        const inventoryStock = inventoryEntry
          ? Math.max(0, Math.floor(parsePriceValue(inventoryEntry.stock)))
          : null;
        const categoryStockLimit = resolveCategoryStockLimit(item, inventoryLookup);
        const isBlockedByCategory = isCategoryBlockedByInventory(item, inventoryLookup);
        const hasCategoryStockLimit = Number.isFinite(categoryStockLimit);
        const normalizedCategoryStockLimit = hasCategoryStockLimit
          ? Math.max(0, Math.floor(parsePriceValue(categoryStockLimit)))
          : null;
        const hasDirectInventoryStock = Number.isFinite(inventoryStock);
        const effectiveStock = hasDirectInventoryStock
          ? inventoryStock
          : hasCategoryStockLimit
            ? normalizedCategoryStockLimit
            : null;
        const stockState = Number.isFinite(effectiveStock)
          ? resolveStockState(effectiveStock)
          : {
              key: "in_stock",
              label: "In Stock",
              badgeClass: "bg-emerald-900 text-emerald-200",
              available: true,
            };
        const isCategoryBlockingActive = !hasDirectInventoryStock && isBlockedByCategory;
        const appliedCategoryStockLimit = !hasDirectInventoryStock && hasCategoryStockLimit
          ? normalizedCategoryStockLimit
          : null;

        return {
          ...item,
          inventoryStock: effectiveStock,
          inventoryRowId: inventoryEntry?.rowId ?? null,
          inventoryItemIdentifier: inventoryEntry?.itemIdentifier ?? null,
          inventoryCategoryBlocked: isCategoryBlockingActive,
          inventoryCategoryStockLimit: appliedCategoryStockLimit,
          stockState: stockState.key,
          stockLabel: stockState.label,
          stockBadgeClass: stockState.badgeClass,
          available: isCategoryBlockingActive ? false : stockState.available,
        };
      }),
    [inventoryLookup, menuItems],
  );

  const categoryOptions = useMemo(() => {
    const menuCategoryLabels = menuCategories
      .map((category) => readFirstText(category?.label, category?.name))
      .filter(Boolean);
    const itemCategoryLabels = menuItemsWithStock.map((item) => item.category).filter(Boolean);

    return ["All Items", ...Array.from(new Set([...menuCategoryLabels, ...itemCategoryLabels]))];
  }, [menuCategories, menuItemsWithStock]);

  useEffect(() => {
    if (!categoryOptions.includes(activeCategory)) {
      setActiveCategory("All Items");
    }
  }, [activeCategory, categoryOptions]);

  const filteredMenuItems = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return menuItemsWithStock.filter((item) => {
      const matchesCategory = activeCategory === "All Items" || item.category === activeCategory;

      if (!matchesCategory) {
        return false;
      }

      if (!normalizedSearch) {
        return true;
      }

      const searchableText = [item.title, item.description, item.category].join(" ").toLowerCase();
      return searchableText.includes(normalizedSearch);
    });
  }, [activeCategory, menuItemsWithStock, searchTerm]);

  const subtotal = useMemo(
    () => basketItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [basketItems],
  );
  const taxAmount = useMemo(() => subtotal * TAX_RATE, [subtotal]);
  const totalPayable = useMemo(() => subtotal + taxAmount, [subtotal, taxAmount]);
  const basketItemCount = useMemo(
    () => basketItems.reduce((sum, item) => sum + item.quantity, 0),
    [basketItems],
  );

  const cashierUser = getStoredCashierUser();
  const cashierDisplayName = resolveCashierName(cashierUser);
  const loadCashierSalesData = useCallback(async () => {
    setIsSalesLoading(true);
    setSalesError("");

    try {
      const { orders, error } = await fetchRecentOrders(300, 0);

      if (error) {
        setSalesError(error.message ?? "Unable to load sales transactions.");
        setSalesTransactions([]);
        return;
      }

      const filteredOrders = (Array.isArray(orders) ? orders : [])
        .filter((orderRow) => isDineInOrTakeOutOrder(orderRow))
        .map((orderRow) => ({
          id: String(orderRow?.order_id ?? orderRow?.id ?? `${Math.random()}`),
          reference: resolveTransactionReference(orderRow),
          customerName: resolveTransactionCustomerName(orderRow),
          cashierName: resolveTransactionCashierName(orderRow) || cashierDisplayName || "Cashier",
          serviceType: resolveTransactionServiceType(orderRow),
          paymentMethod: readFirstText(orderRow?.payment_method) || "cash",
          paymentStatus: resolveTransactionPaymentStatus(orderRow),
          orderStatus: resolveTransactionStatus(orderRow),
          itemsSummary: resolveTransactionItemsSummary(orderRow),
          totalAmount: resolveTransactionTotal(orderRow),
          timestamp: resolveTransactionTimestamp(orderRow),
        }))
        .sort((second, first) => first.timestamp - second.timestamp);

      setSalesTransactions(filteredOrders);
      setSalesPage(1);
      setSalesLastSyncedAt(Date.now());
    } catch (error) {
      setSalesError(error?.message ?? "Unable to load sales transactions.");
      setSalesTransactions([]);
      setSalesPage(1);
    } finally {
      setIsSalesLoading(false);
    }
  }, [cashierDisplayName]);

  const handleOpenSalesModal = useCallback(async () => {
    setIsSalesModalOpen(true);
    await loadCashierSalesData();
  }, [loadCashierSalesData]);

  const handleCloseSalesModal = useCallback(() => {
    setIsSalesModalOpen(false);
  }, []);

  const applySalesDatePreset = useCallback((preset) => {
    const today = new Date();
    const endDateText = formatDateInputValue(today);

    if (preset === "today") {
      const todayText = formatDateInputValue(today);
      setSalesDateStart(todayText);
      setSalesDateEnd(todayText);
      setSalesDatePreset("today");
      setSalesPage(1);
      return;
    }

    if (preset === "week") {
      setSalesDateStart(formatDateInputValue(resolveWeekStart(today)));
      setSalesDateEnd(endDateText);
      setSalesDatePreset("week");
      setSalesPage(1);
      return;
    }

    setSalesDateStart(formatDateInputValue(resolveMonthStart(today)));
    setSalesDateEnd(endDateText);
    setSalesDatePreset("monthly");
    setSalesPage(1);
  }, []);

  const filteredSalesTransactions = useMemo(() => {
    const sourceRows = Array.isArray(salesTransactions) ? salesTransactions : [];
    const hasStartDate = Boolean(salesDateStart);
    const hasEndDate = Boolean(salesDateEnd);

    if (!hasStartDate && !hasEndDate) {
      return sourceRows;
    }

    const startBoundary = hasStartDate ? startOfLocalDay(new Date(`${salesDateStart}T00:00:00`)).getTime() : null;
    const endBoundary = hasEndDate ? endOfLocalDay(new Date(`${salesDateEnd}T00:00:00`)).getTime() : null;

    return sourceRows.filter((row) => {
      const timestamp = Number(row?.timestamp);
      if (!Number.isFinite(timestamp) || timestamp <= 0) {
        return false;
      }

      if (Number.isFinite(startBoundary) && timestamp < startBoundary) {
        return false;
      }

      if (Number.isFinite(endBoundary) && timestamp > endBoundary) {
        return false;
      }

      return true;
    });
  }, [salesDateEnd, salesDateStart, salesTransactions]);

  const salesTotalPages = useMemo(
    () => Math.max(1, Math.ceil(filteredSalesTransactions.length / SALES_TABLE_PAGE_SIZE)),
    [filteredSalesTransactions.length],
  );

  const paginatedSalesTransactions = useMemo(() => {
    const startIndex = (salesPage - 1) * SALES_TABLE_PAGE_SIZE;
    return filteredSalesTransactions.slice(startIndex, startIndex + SALES_TABLE_PAGE_SIZE);
  }, [filteredSalesTransactions, salesPage]);

  useEffect(() => {
    setSalesPage((currentPage) => Math.min(Math.max(1, currentPage), salesTotalPages));
  }, [salesTotalPages]);

  const salesSummary = useMemo(() => {
    const totals = filteredSalesTransactions.reduce(
      (accumulator, row) => {
        const paymentStatus = String(row?.paymentStatus ?? "").toLowerCase();
        const isPaid = paymentStatus === "paid" || paymentStatus === "completed" || paymentStatus === "success";
        const transactionDate = new Date(row.timestamp);
        const today = new Date();
        const isToday =
          Number.isFinite(transactionDate.getTime()) &&
          transactionDate.getFullYear() === today.getFullYear() &&
          transactionDate.getMonth() === today.getMonth() &&
          transactionDate.getDate() === today.getDate();

        return {
          totalAmount: accumulator.totalAmount + parsePriceValue(row.totalAmount),
          paidCount: accumulator.paidCount + (isPaid ? 1 : 0),
          pendingCount: accumulator.pendingCount + (isPaid ? 0 : 1),
          todayAmount: accumulator.todayAmount + (isToday ? parsePriceValue(row.totalAmount) : 0),
          todayCount: accumulator.todayCount + (isToday ? 1 : 0),
        };
      },
      {
        totalAmount: 0,
        paidCount: 0,
        pendingCount: 0,
        todayAmount: 0,
        todayCount: 0,
      },
    );

    const transactionCount = filteredSalesTransactions.length;
    const averageTicket = transactionCount > 0 ? totals.totalAmount / transactionCount : 0;

    return {
      transactionCount,
      grossSales: totals.totalAmount,
      paidCount: totals.paidCount,
      pendingCount: totals.pendingCount,
      averageTicket,
      todaySales: totals.todayAmount,
      todayCount: totals.todayCount,
    };
  }, [filteredSalesTransactions]);
  const menuItemById = useMemo(
    () => new Map(menuItemsWithStock.map((item) => [item.id, item])),
    [menuItemsWithStock],
  );

  const updateBasketQuantity = useCallback((itemId, quantity) => {
    const normalizedQuantity = Math.floor(parsePriceValue(quantity));
    const relatedMenuItem = menuItemById.get(itemId);
    const { hasStockControl, stock: maxAvailableQuantity } = resolveManagedStockValue(relatedMenuItem?.inventoryStock);

    setBasketItems((currentItems) => {
      if (normalizedQuantity <= 0) {
        return currentItems.filter((item) => item.id !== itemId);
      }

      if (hasStockControl && normalizedQuantity > maxAvailableQuantity) {
        return currentItems.map((item) =>
          item.id === itemId
            ? {
                ...item,
                quantity: Math.max(1, Math.floor(maxAvailableQuantity)),
              }
            : item,
        );
      }

      return currentItems.map((item) =>
        item.id === itemId
          ? {
              ...item,
              quantity: normalizedQuantity,
            }
          : item,
      );
    });
  }, [menuItemById]);

  const handleAddToOrder = useCallback((menuItem) => {
    if (!menuItem?.available) {
      if (menuItem?.inventoryCategoryBlocked) {
        setPaymentError(
          `${menuItem?.title || "This item"} is not available because ${menuItem?.category || "its category"} is out of stock.`,
        );
      } else {
        setPaymentError(`${menuItem?.title || "This item"} is not available right now.`);
      }
      return;
    }

    setBasketItems((currentItems) => {
      const existingItem = currentItems.find((item) => item.id === menuItem.id);
      const { hasStockControl, stock: maxAvailableQuantity } = resolveManagedStockValue(menuItem?.inventoryStock);

      if (existingItem) {
        const nextQuantity = existingItem.quantity + 1;

        if (hasStockControl && nextQuantity > maxAvailableQuantity) {
          setPaymentError(
            `Only ${Math.floor(maxAvailableQuantity)} unit${Math.floor(maxAvailableQuantity) === 1 ? "" : "s"} can be ordered for ${menuItem.title} based on production stock.`,
          );
          return currentItems;
        }

        return currentItems.map((item) =>
          item.id === menuItem.id
            ? {
                ...item,
                quantity: nextQuantity,
              }
            : item,
        );
      }

      if (hasStockControl && maxAvailableQuantity <= 0) {
        setPaymentError(`${menuItem.title} is out of stock.`);
        return currentItems;
      }

      return [
        ...currentItems,
        {
          id: menuItem.id,
          menuId: menuItem.menuId,
          menuCategoryId: menuItem.menuCategoryId,
          itemCategoryId: menuItem.itemCategoryId,
          categoryId: menuItem.categoryId,
          title: menuItem.title,
          price: menuItem.price,
          image: menuItem.image,
          category: menuItem.category,
          quantity: 1,
          inventoryStock: menuItem.inventoryStock,
          inventoryRowId: menuItem.inventoryRowId,
          inventoryItemIdentifier: menuItem.inventoryItemIdentifier,
        },
      ];
    });

    setPaymentError("");
    setPaymentSuccess("");
  }, []);

  const deductInventoryAfterPayment = useCallback(
    async (paidItems) => {
      const warnings = [];
      let skippedNoCategoryMatchCount = 0;
      let skippedNoInventoryLinkCount = 0;
      const appendWarning = (message) => {
        const normalizedMessage = String(message ?? "").trim();

        if (!normalizedMessage) {
          return;
        }

        if (!warnings.includes(normalizedMessage)) {
          warnings.push(normalizedMessage);
        }
      };

      const inventoryRowsList = Array.isArray(inventoryRows) ? inventoryRows : [];
      const deductionByRowKey = new Map();

      for (const paidItem of Array.isArray(paidItems) ? paidItems : []) {
        const quantitySold = Math.max(1, Math.floor(parsePriceValue(paidItem?.quantity)));

        if (quantitySold <= 0) {
          continue;
        }

        const liveMenuItem = menuItemById.get(paidItem.id);
        const paidCategoryId = Number(
          liveMenuItem?.itemCategoryId ??
          paidItem?.itemCategoryId ??
          liveMenuItem?.categoryId ??
          paidItem?.categoryId ??
          liveMenuItem?.menuCategoryId ??
          paidItem?.menuCategoryId ??
          null,
        );
        const paidCategory = readFirstText(liveMenuItem?.category, paidItem?.category);

        if ((!Number.isFinite(paidCategoryId) || paidCategoryId <= 0) && !paidCategory) {
          skippedNoCategoryMatchCount += 1;
          continue;
        }

        let matchedInventoryRows = [];

        const preferredRowId = paidItem?.inventoryRowId ?? liveMenuItem?.inventoryRowId ?? null;
        const preferredItemIdentifier =
          normalizeInventoryIdentifier(paidItem?.inventoryItemIdentifier ?? liveMenuItem?.inventoryItemIdentifier);

        if (preferredRowId !== null && preferredRowId !== undefined && preferredRowId !== "") {
          const directRowMatch = inventoryRowsList.find(
            (row) => String(resolveInventoryRowId(row) ?? "") === String(preferredRowId),
          );
          if (directRowMatch) {
            matchedInventoryRows = [directRowMatch];
          }
        }

        if (matchedInventoryRows.length === 0 && preferredItemIdentifier) {
          const directIdentifierMatch = inventoryRowsList.find(
            (row) => normalizeInventoryIdentifier(resolveInventoryItemIdentifier(row)) === preferredItemIdentifier,
          );
          if (directIdentifierMatch) {
            matchedInventoryRows = [directIdentifierMatch];
          }
        }

        if (matchedInventoryRows.length === 0 && Number.isFinite(paidCategoryId) && paidCategoryId > 0) {
          matchedInventoryRows = inventoryRowsList.filter(
            (row) => Number(resolveInventoryCategoryId(row)) === Number(Math.floor(paidCategoryId)),
          );
        }

        if (matchedInventoryRows.length === 0 && paidCategory) {
          matchedInventoryRows = inventoryRowsList.filter((row) =>
            doCategoryAliasesMatch(paidCategory, resolveInventoryCategory(row)),
          );
        }

        if (matchedInventoryRows.length === 0) {
          skippedNoCategoryMatchCount += 1;
          continue;
        }

        const selectedRow = matchedInventoryRows
          .slice()
          .sort(
            (first, second) => parsePriceValue(resolveInventoryStock(first)) - parsePriceValue(resolveInventoryStock(second)),
          )[0];

        const rowId = resolveInventoryRowId(selectedRow);
        const itemIdentifier = resolveInventoryItemIdentifier(selectedRow);
        const normalizedIdentifier = normalizeInventoryIdentifier(itemIdentifier);
        const rowKey = rowId
          ? `row:${String(rowId)}`
          : normalizedIdentifier
            ? `item:${normalizedIdentifier}`
            : "";

        if (!rowKey) {
          skippedNoInventoryLinkCount += 1;
          continue;
        }

        if (deductionByRowKey.has(rowKey)) {
          const currentEntry = deductionByRowKey.get(rowKey);
          deductionByRowKey.set(rowKey, {
            ...currentEntry,
            deductedQuantity: currentEntry.deductedQuantity + quantitySold,
          });
          continue;
        }

        deductionByRowKey.set(rowKey, {
          row: selectedRow,
          rowId,
          itemIdentifier,
          deductedQuantity: quantitySold,
          currentStock: resolveInventoryStock(selectedRow),
        });
      }

      for (const deductionEntry of deductionByRowKey.values()) {
        const currentStock = Math.max(0, parsePriceValue(deductionEntry.currentStock));
        const nextStock = Math.max(0, currentStock - deductionEntry.deductedQuantity);
        const itemName =
          resolveInventoryName(deductionEntry.row) || resolveInventoryCategory(deductionEntry.row) || "Inventory Item";
        const categoryName = resolveInventoryCategory(deductionEntry.row);
        const categoryId = resolveInventoryCategoryId(deductionEntry.row);
        const inventoryIdentifier = deductionEntry.itemIdentifier ?? deductionEntry.rowId;

        if (!inventoryIdentifier && !deductionEntry.rowId) {
          skippedNoInventoryLinkCount += 1;
          continue;
        }

        const { error } = await updateInventoryStockItem(inventoryIdentifier, {
          rowId: deductionEntry.rowId,
          itemName,
          quantity: nextStock,
          categoryId,
          categoryName,
          targetTable: "inventory_items",
          status: nextStock <= 0 ? "Out of Stock" : nextStock <= 10 ? "Low Stock" : "In Stock",
        });

        if (error) {
          const normalizedErrorMessage = String(error?.message ?? "").toLowerCase();

          if (normalizedErrorMessage.includes("no matching row found")) {
            appendWarning(
              `Stock deduction was partially applied because some inventory category rows were not found.`,
            );
          } else {
            appendWarning(error.message || "Unable to fully apply category-based stock deduction.");
          }
        }
      }

      if (skippedNoCategoryMatchCount > 0 || skippedNoInventoryLinkCount > 0) {
        const segments = [];

        if (skippedNoCategoryMatchCount > 0) {
          segments.push(
            `${skippedNoCategoryMatchCount} sold item${skippedNoCategoryMatchCount === 1 ? "" : "s"} with no matching inventory category`,
          );
        }

        if (skippedNoInventoryLinkCount > 0) {
          segments.push(
            `${skippedNoInventoryLinkCount} item${skippedNoInventoryLinkCount === 1 ? "" : "s"} missing inventory link`,
          );
        }

        appendWarning(
          `Stock deduction was partially applied: ${segments.join(", ")}.`,
        );
      }

      return warnings;
    },
    [inventoryRows, menuItemById],
  );

  const handleProcessPayment = useCallback(async () => {
    if (isProcessingPayment) {
      return;
    }

    setPaymentError("");
    setPaymentSuccess("");

    if (basketItems.length === 0) {
      setPaymentError("Active basket is empty. Add menu items before processing payment.");
      return;
    }

    for (const basketItem of basketItems) {
      const liveMenuItem = menuItemById.get(basketItem.id);
      const { hasStockControl, stock: availableStock } = resolveManagedStockValue(
        liveMenuItem?.inventoryStock ?? basketItem?.inventoryStock,
      );

      if (liveMenuItem && !liveMenuItem.available) {
        if (liveMenuItem.inventoryCategoryBlocked) {
          setPaymentError(
            `${liveMenuItem.title} is unavailable because one of ${liveMenuItem.category || "its production"} stocks is out of stock.`,
          );
        } else {
          setPaymentError(`${liveMenuItem.title} is currently out of stock. Remove it from basket to continue.`);
        }
        return;
      }

      if (hasStockControl && basketItem.quantity > availableStock) {
        setPaymentError(
          `Insufficient stock for ${basketItem.title}. Available: ${Math.floor(availableStock)}, Requested: ${basketItem.quantity}.`,
        );
        return;
      }
    }

    const basketSnapshot = basketItems.map((item) => ({ ...item }));
    const basketOrderNotes = buildBasketOrderNotes(basketSnapshot);
    const processingTimestamp = new Date().toISOString();
    const currentOrderReference = activeOrderReference;

    const cashierUserId =
      cashierUser?.user_id ??
      cashierUser?.id ??
      cashierUser?.cashier_id ??
      cashierUser?.cashierId ??
      null;

    setIsProcessingPayment(true);

    try {
      if (paymentMethod === "paymongo") {
        const { error: paymongoError } = await createPaymongoPaymentIntent({
          amount: totalPayable,
          reference: currentOrderReference,
          description: `POS order ${currentOrderReference}`,
        });

        if (paymongoError) {
          setPaymentError(paymongoError.message || "Unable to initialize PayMongo payment.");
          return;
        }
      }

      const { order, error, warning } = await placeCashierPosOrder({
        cashierUserId,
        cashierName: cashierDisplayName,
        serviceType,
        paymentMethod,
        items: basketItems,
        notes: basketOrderNotes,
        subtotal,
        taxAmount,
        totalAmount: totalPayable,
      });

      if (error) {
        setPaymentError(error.message || "Unable to process payment.");
        return;
      }

      const savedOrderReference =
        readFirstText(
          order?.order_id_custom,
          order?.order_reference,
          order?.order_number,
          order?.order_no,
          order?.reference,
        ) ||
        (order?.order_id ? `#${order.order_id}` : "") ||
        (order?.id ? `#${order.id}` : "");
      const receiptReference = savedOrderReference || currentOrderReference;
      const inventoryWarnings = await deductInventoryAfterPayment(basketSnapshot);
      const combinedWarning = [warning, ...inventoryWarnings].filter(Boolean).join(" | ");

      setReceiptData({
        storeName: RECEIPT_STORE_NAME,
        storeSubtitle: RECEIPT_STORE_SUBTITLE,
        orderReference: receiptReference,
        orderId: order?.order_id ?? order?.id ?? null,
        processedAt: processingTimestamp,
        cashierName: cashierDisplayName,
        serviceType: formatServiceTypeLabel(serviceType),
        paymentMethod: formatPaymentMethodLabel(paymentMethod),
        items: basketSnapshot,
        subtotal,
        taxAmount,
        totalAmount: totalPayable,
        warning: combinedWarning,
      });

      const selectedPaymentLabel = formatPaymentMethodLabel(paymentMethod);
      setPaymentSuccess(
        `${selectedPaymentLabel} payment processed successfully${savedOrderReference ? ` (${savedOrderReference})` : ""}.` +
          (combinedWarning ? ` ${combinedWarning}` : ""),
      );
      setBasketItems([]);
      setActiveOrderReference(generateOrderReference());
      setServiceType("dine_in");
      setPaymentMethod("cash");
      await loadMenuItems();
    } catch (error) {
      setPaymentError(error?.message || "Unable to process payment.");
    } finally {
      setIsProcessingPayment(false);
    }
  }, [
    activeOrderReference,
    basketItems,
    cashierDisplayName,
    cashierUser,
    deductInventoryAfterPayment,
    isProcessingPayment,
    loadMenuItems,
    menuItemById,
    paymentMethod,
    serviceType,
    subtotal,
    taxAmount,
    totalPayable,
  ]);

  const handleCloseReceipt = useCallback(() => {
    setReceiptData(null);
  }, []);

  const handlePrintReceipt = useCallback(() => {
    if (!receiptData) {
      return;
    }

    const receiptWindow = window.open("", "_blank", "width=720,height=920");

    if (!receiptWindow) {
      return;
    }

    const lineRows = receiptData.items
      .map((item) => {
        const quantity = Math.max(1, Math.floor(parsePriceValue(item?.quantity)));
        const lineTotal = parsePriceValue(item?.price) * quantity;

        return `
          <tr>
            <td style="padding:8px 0;border-bottom:1px dashed #d6d6d6;">${escapeHtml(item?.title)}</td>
            <td style="padding:8px 0;border-bottom:1px dashed #d6d6d6;text-align:center;">${quantity}</td>
            <td style="padding:8px 0;border-bottom:1px dashed #d6d6d6;text-align:right;">${escapeHtml(formatCurrency(lineTotal))}</td>
          </tr>
        `;
      })
      .join("");

    receiptWindow.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${escapeHtml(receiptData.orderReference || "Receipt")}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 0; padding: 24px; color: #111; }
            .receipt { max-width: 680px; margin: 0 auto; border: 1px solid #ddd; border-radius: 16px; padding: 24px; }
            .header { border-bottom: 2px solid #111; padding-bottom: 12px; margin-bottom: 16px; }
            .store { font-size: 28px; font-weight: 800; margin: 0; letter-spacing: 0.5px; }
            .sub { margin: 4px 0 0; color: #555; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; }
            .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 20px; margin: 16px 0 20px; font-size: 13px; }
            .meta strong { display: inline-block; width: 140px; color: #444; }
            table { width: 100%; border-collapse: collapse; font-size: 13px; }
            th { text-align: left; border-bottom: 2px solid #111; padding: 8px 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.7px; }
            .totals { margin-top: 14px; border-top: 2px solid #111; padding-top: 12px; }
            .row { display: flex; justify-content: space-between; margin: 6px 0; font-size: 13px; }
            .row.total { font-size: 17px; font-weight: 800; margin-top: 10px; }
            .footer { margin-top: 20px; padding-top: 12px; border-top: 1px dashed #bbb; font-size: 12px; color: #555; text-align: center; }
            @media print {
              body { padding: 0; }
              .receipt { border: none; border-radius: 0; }
            }
          </style>
        </head>
        <body>
          <article class="receipt">
            <header class="header">
              <h1 class="store">${escapeHtml(receiptData.storeName)}</h1>
              <p class="sub">${escapeHtml(receiptData.storeSubtitle)}</p>
            </header>

            <section class="meta">
              <div><strong>Receipt No:</strong> ${escapeHtml(receiptData.orderReference)}</div>
              <div><strong>Date:</strong> ${escapeHtml(formatReceiptTimestamp(receiptData.processedAt))}</div>
              <div><strong>Cashier:</strong> ${escapeHtml(receiptData.cashierName)}</div>
              <div><strong>Service:</strong> ${escapeHtml(receiptData.serviceType)}</div>
              <div><strong>Payment:</strong> ${escapeHtml(receiptData.paymentMethod)}</div>
              <div><strong>Order ID:</strong> ${escapeHtml(receiptData.orderId ?? "-")}</div>
            </section>

            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th style="text-align:center;">Qty</th>
                  <th style="text-align:right;">Amount</th>
                </tr>
              </thead>
              <tbody>
                ${lineRows}
              </tbody>
            </table>

            <section class="totals">
              <div class="row"><span>Subtotal</span><strong>${escapeHtml(formatCurrency(receiptData.subtotal))}</strong></div>
              <div class="row"><span>Tax</span><strong>${escapeHtml(formatCurrency(receiptData.taxAmount))}</strong></div>
              <div class="row total"><span>Total Paid</span><strong>${escapeHtml(formatCurrency(receiptData.totalAmount))}</strong></div>
            </section>

            ${
              receiptData.warning
                ? `<p style="margin-top:10px;font-size:12px;color:#8a5200;">Note: ${escapeHtml(receiptData.warning)}</p>`
                : ""
            }

            <footer class="footer">
              Thank you for dining with ${escapeHtml(receiptData.storeName)}.
            </footer>
          </article>
          <script>
            window.onload = () => {
              window.print();
            };
          </script>
        </body>
      </html>
    `);
    receiptWindow.document.close();
  }, [receiptData]);

  const handleDownloadTransactionReceiptPdf = useCallback((transaction) => {
    if (!transaction) {
      return;
    }

    const pdfBytes = buildProfessionalReceiptPdfBytes(transaction);
    const blob = new Blob([pdfBytes], { type: "application/pdf" });
    const downloadUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    const normalizedReference = String(transaction.reference || "receipt").replace(/[^\w.-]+/g, "_");

    anchor.href = downloadUrl;
    anchor.download = `${normalizedReference}.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(downloadUrl);
  }, []);

  return (
    <div className="cashier-shell bg-[#fdfbf9] font-body text-[#2d1e1c] select-none">
      <CashierSidebar
        active="dashboard"
        onClockOut={onClockOut}
        onNavigateDashboard={onNavigateDashboard}
        onNavigateInventory={onNavigateInventory}
        onNavigateKitchen={onNavigateKitchen}
        onNavigateOrders={onNavigateOrders}
        onOpenSettings={onOpenSettings}
        sidebarTitle="Menu Categories"
        categoryItems={categoryOptions}
        activeCategory={activeCategory}
        onCategorySelect={setActiveCategory}
        categoryActionLabel="Sales Summary"
        categoryActionIcon="receipt_long"
        categoryActionDisabled={isSalesLoading}
        onCategoryAction={handleOpenSalesModal}
        showDashboard={false}
        showOrders={false}
        showKitchen={false}
        showInventory={false}
      />

      <main className="relative flex min-h-screen flex-col lg:ml-72 lg:mr-96">
        <header className="fixed left-0 right-0 top-0 z-30 flex h-20 items-center justify-between border-b border-[#d3c3c1]/40 bg-[#fdfbf9]/95 px-4 backdrop-blur-xl sm:px-6 lg:left-72 lg:right-96 lg:px-8">
          <div className="w-full lg:w-1/2">
            <label className="relative hidden lg:block">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[#a78a87]">
                search
              </span>
              <input
                className="w-full rounded-xl border border-[#d3c3c1]/50 bg-[#faf8f5] py-2.5 pl-12 pr-4 font-label text-sm text-[#2d1e1c] placeholder-[#a78a87] focus:border-[#d92d20]/40 focus:outline-none"
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search menu items..."
                type="text"
                value={searchTerm}
              />
            </label>
          </div>

        </header>

        <section className="mt-20 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {isLoadingMenu && menuItems.length === 0 ? (
              <div className="col-span-full rounded-xl border border-[#d3c3c1]/35 bg-[#faf8f5] p-8 text-center text-[#58413f]">
                Loading menu items...
              </div>
            ) : null}

            {!isLoadingMenu && !menuError && isMenuFetchPending ? (
              <div className="col-span-full rounded-xl border border-[#d3c3c1]/35 bg-[#faf8f5] p-4 text-center text-[#58413f]">
                Syncing menu in background...
              </div>
            ) : null}

            {!isLoadingMenu && menuError ? (
              <div className="col-span-full rounded-xl border border-[#d92d20]/30 bg-[#ffdad6]/60 p-6">
                <p className="mb-4 text-sm text-[#b91c1c]">{menuError}</p>
                <button
                  className="rounded-lg bg-[#d92d20] px-4 py-2 text-xs font-bold uppercase tracking-widest text-white"
                  onClick={loadMenuItems}
                  type="button"
                >
                  Retry
                </button>
              </div>
            ) : null}

            {!isLoadingMenu && !menuError && !isMenuFetchPending && filteredMenuItems.length === 0 ? (
              <div className="col-span-full rounded-xl border border-[#d3c3c1]/35 bg-[#faf8f5] p-8 text-center text-[#58413f]">
                No menu items found for the current filter.
              </div>
            ) : null}

            {!menuError
              ? filteredMenuItems.map((item) => (
                  <div
                    className="group relative overflow-hidden rounded-2xl border border-[#d3c3c1]/35 bg-[#ffffff] transition-all hover:translate-y-[-4px] active:scale-[0.98]"
                    key={item.id}
                  >
                    <div className="relative h-48 overflow-hidden">
                      <img
                        alt={item.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                        src={item.image}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                      <div className="absolute bottom-4 left-4 flex gap-2">
                        <span className="rounded bg-black/60 px-2 py-1 text-[10px] font-black uppercase tracking-tighter text-white">
                          {item.category}
                        </span>
                        <span className={`rounded px-2 py-1 text-[10px] font-black uppercase tracking-tighter ${item.stockBadgeClass || "bg-emerald-900 text-emerald-200"}`}>
                          {item.stockLabel || "In Stock"}
                        </span>
                      </div>
                    </div>
                    <div className="p-5">
                      <div className="mb-2 flex items-start justify-between gap-3">
                        <h3 className="font-headline text-xl font-bold uppercase tracking-tighter text-[#2d1e1c]">
                          {item.title}
                        </h3>
                        <span className="font-headline font-black text-[#d92d20]">{formatCurrency(item.price)}</span>
                      </div>
                      <p className="mb-4 line-clamp-2 text-xs leading-relaxed text-[#58413f]">{item.description}</p>
                      <button
                        className={
                          item.available
                            ? "flex w-full items-center justify-center gap-2 rounded-lg bg-[linear-gradient(135deg,#d92d20_0%,#b91c1c_100%)] py-3 font-headline text-xs font-bold uppercase tracking-widest text-white"
                            : "flex w-full items-center justify-center gap-2 rounded-lg bg-[#f4efe9] py-3 font-headline text-xs font-bold uppercase tracking-widest text-[#58413f]"
                        }
                        disabled={!item.available}
                        onClick={() => handleAddToOrder(item)}
                        type="button"
                      >
                        <span className="material-symbols-outlined text-sm">add</span>
                        {item.available ? "Add to Order" : "Not Available"}
                      </button>
                    </div>
                  </div>
                ))
              : null}
          </div>
        </section>
      </main>

      <aside className="flex w-full flex-col border-t border-[#d3c3c1]/40 bg-[#fdfbf9] lg:fixed lg:right-0 lg:top-0 lg:z-40 lg:h-full lg:w-96 lg:border-l lg:border-t-0">
        <div className="border-b border-[#d3c3c1]/40 p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="font-headline text-2xl font-black tracking-tighter text-[#2d1e1c]">CURRENT ORDER</h2>
              <p className="font-label text-xs uppercase tracking-widest text-[#a78a87]">
                Active Arsenal Basket ({basketItemCount} items)
              </p>
            </div>
            <div className="flex gap-2">
              <button
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#f4efe9] text-[#a78a87] transition-colors hover:text-[#2d1e1c]"
                onClick={() => {
                  setBasketItems([]);
                  setPaymentError("");
                  setPaymentSuccess("");
                }}
                type="button"
              >
                <span className="material-symbols-outlined">delete</span>
              </button>
            </div>
          </div>

          <div className="flex gap-2 rounded-xl bg-[#f4efe9] p-1">
            <button
              className={
                serviceType === "dine_in"
                  ? "flex-1 rounded-lg border border-[#d3c3c1] bg-white py-2 font-headline text-[10px] font-bold uppercase tracking-widest text-[#2d1e1c]"
                  : "flex-1 py-2 font-headline text-[10px] font-bold uppercase tracking-widest text-[#a78a87] hover:text-[#2d1e1c]"
              }
              onClick={() => setServiceType("dine_in")}
              type="button"
            >
              Dine In
            </button>
            <button
              className={
                serviceType === "takeaway"
                  ? "flex-1 rounded-lg border border-[#d3c3c1] bg-white py-2 font-headline text-[10px] font-bold uppercase tracking-widest text-[#2d1e1c]"
                  : "flex-1 py-2 font-headline text-[10px] font-bold uppercase tracking-widest text-[#a78a87] hover:text-[#2d1e1c]"
              }
              onClick={() => setServiceType("takeaway")}
              type="button"
            >
              Take Away
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-4">
          {basketItems.length === 0 ? (
            <div className="rounded-xl border border-[#d3c3c1]/40 bg-[#faf8f5] p-6 text-center text-sm text-[#58413f]">
              Basket is empty. Add menu items to start a new order.
            </div>
          ) : (
            basketItems.map((item) => (
              <div className="flex items-center gap-4" key={item.id}>
                <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-[#f4efe9]">
                  <img
                    alt={item.title}
                    className="h-full w-full object-cover"
                    src={item.image || fallbackItemImage}
                  />
                </div>
                <div className="flex-1">
                  <h4 className="font-headline text-sm font-bold uppercase tracking-tight text-[#2d1e1c]">{item.title}</h4>
                  <p className="mb-2 font-label text-[10px] font-medium leading-tight text-tertiary">
                    Menu item
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 rounded-lg bg-[#f4efe9] px-2 py-1">
                      <button
                        className="text-[#a78a87] transition-colors hover:text-[#d92d20]"
                        onClick={() => updateBasketQuantity(item.id, item.quantity - 1)}
                        type="button"
                      >
                        <span className="material-symbols-outlined text-lg">remove</span>
                      </button>
                      <span className="font-headline text-xs font-black text-[#2d1e1c]">{formatQuantity(item.quantity)}</span>
                      <button
                        className="text-[#a78a87] transition-colors hover:text-[#d92d20]"
                        onClick={() => updateBasketQuantity(item.id, item.quantity + 1)}
                        type="button"
                      >
                        <span className="material-symbols-outlined text-lg">add</span>
                      </button>
                    </div>
                    <span className="font-headline font-bold text-[#d92d20]">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="space-y-4 border-t border-[#d3c3c1]/40 bg-[#faf8f5] p-6">
          <div className="space-y-2">
            <div className="font-label flex justify-between text-xs uppercase tracking-widest text-[#a78a87]">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="font-label flex justify-between text-xs uppercase tracking-widest text-[#a78a87]">
              <span>Tax (0%)</span>
              <span>{formatCurrency(taxAmount)}</span>
            </div>
            <div className="flex items-end justify-between border-t border-[#d3c3c1]/50 pt-2">
              <span className="font-headline text-sm font-bold uppercase tracking-tight text-[#2d1e1c]">
                Total Payable
              </span>
              <span className="font-headline text-2xl font-black text-[#d92d20]">{formatCurrency(totalPayable)}</span>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <button
              className={
                paymentMethod === "cash"
                  ? "flex flex-col items-center gap-1 rounded-xl border border-[#d92d20]/50 bg-[#ffdad6]/70 p-3 transition-all"
                  : "flex flex-col items-center gap-1 rounded-xl border border-[#d3c3c1] bg-[#ffffff] p-3 transition-all hover:border-[#d92d20]/40"
              }
              onClick={() => setPaymentMethod("cash")}
              type="button"
            >
              <span className="material-symbols-outlined text-[#a78a87]">payments</span>
              <span className="font-headline text-[8px] font-black uppercase text-[#58413f]">Cash</span>
            </button>
            <button
              className={
                paymentMethod === "paymongo"
                  ? "flex flex-col items-center gap-1 rounded-xl border border-[#d92d20]/50 bg-[#ffdad6]/70 p-3 transition-all"
                  : "flex flex-col items-center gap-1 rounded-xl border border-[#d3c3c1] bg-[#ffffff] p-3 transition-all hover:border-[#d92d20]/40"
              }
              onClick={() => setPaymentMethod("paymongo")}
              type="button"
            >
              <span className="material-symbols-outlined text-[#a78a87]">account_balance_wallet</span>
              <span className="font-headline text-[8px] font-black uppercase text-[#58413f]">PayMongo</span>
            </button>
            <button
              className={
                paymentMethod === "card"
                  ? "flex flex-col items-center gap-1 rounded-xl border border-[#d92d20]/50 bg-[#ffdad6]/70 p-3 transition-all"
                  : "flex flex-col items-center gap-1 rounded-xl border border-[#d3c3c1] bg-[#ffffff] p-3 transition-all hover:border-[#d92d20]/40"
              }
              onClick={() => setPaymentMethod("card")}
              type="button"
            >
              <span className="material-symbols-outlined text-[#a78a87]">credit_card</span>
              <span className="font-headline text-[8px] font-black uppercase text-[#58413f]">Card</span>
            </button>
            <button
              className={
                paymentMethod === "digital"
                  ? "flex flex-col items-center gap-1 rounded-xl border border-[#d92d20]/50 bg-[#ffdad6]/70 p-3 transition-all"
                  : "flex flex-col items-center gap-1 rounded-xl border border-[#d3c3c1] bg-[#ffffff] p-3 transition-all hover:border-[#d92d20]/40"
              }
              onClick={() => setPaymentMethod("digital")}
              type="button"
            >
              <span className="material-symbols-outlined text-[#a78a87]">qr_code_2</span>
              <span className="font-headline text-[8px] font-black uppercase text-[#58413f]">Digital</span>
            </button>
          </div>

          {paymentError ? (
            <div className="rounded-lg border border-[#d92d20]/30 bg-[#ffdad6]/70 px-3 py-2 text-xs text-[#b91c1c]">
              {paymentError}
            </div>
          ) : null}

          {paymentSuccess ? (
            <div className="rounded-lg border border-emerald-800/30 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-300">
              {paymentSuccess}
            </div>
          ) : null}

          <button
            className="w-full rounded-xl bg-[linear-gradient(135deg,#d92d20_0%,#b91c1c_100%)] py-6 font-headline text-lg font-black uppercase tracking-widest text-white shadow-2xl transition-transform disabled:cursor-not-allowed disabled:opacity-60 active:scale-95"
            disabled={isProcessingPayment || basketItems.length === 0}
            onClick={handleProcessPayment}
            type="button"
          >
            {isProcessingPayment ? "PROCESSING..." : "PROCESS PAYMENT"}
          </button>
        </div>
      </aside>

      {receiptData ? (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={handleCloseReceipt}
          role="presentation"
        >
          <section
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#d3c3c1]/50 bg-[#fdfbf9] text-[#2d1e1c] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="border-b border-[#d3c3c1]/50 bg-[#faf8f5] p-6">
              <p className="font-label text-[11px] uppercase tracking-[0.2em] text-[#a78a87]">
                {receiptData.storeSubtitle}
              </p>
              <h2 className="mt-2 font-headline text-3xl font-black tracking-tight text-[#2d1e1c]">
                {receiptData.storeName}
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-2 text-xs text-[#58413f] sm:grid-cols-2">
                <p>
                  <span className="text-[#a78a87]">Receipt:</span> {receiptData.orderReference}
                </p>
                <p>
                  <span className="text-[#a78a87]">Date:</span> {formatReceiptTimestamp(receiptData.processedAt)}
                </p>
                <p>
                  <span className="text-[#a78a87]">Cashier:</span> {receiptData.cashierName}
                </p>
                <p>
                  <span className="text-[#a78a87]">Service:</span> {receiptData.serviceType}
                </p>
              </div>
            </header>

            <div className="max-h-[55vh] overflow-y-auto p-6">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#d3c3c1]/50 text-[10px] uppercase tracking-widest text-[#a78a87]">
                    <th className="pb-3">Item</th>
                    <th className="pb-3 text-center">Qty</th>
                    <th className="pb-3 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d3c3c1]/40">
                  {receiptData.items.map((item) => {
                    const quantity = Math.max(1, Math.floor(parsePriceValue(item.quantity)));
                    const lineTotal = parsePriceValue(item.price) * quantity;

                    return (
                      <tr key={`${item.id}-${item.title}`}>
                        <td className="py-3 text-sm text-[#2d1e1c]">{item.title}</td>
                        <td className="py-3 text-center text-sm text-[#58413f]">{quantity}</td>
                        <td className="py-3 text-right text-sm font-semibold text-[#2d1e1c]">
                          {formatCurrency(lineTotal)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <footer className="border-t border-[#d3c3c1]/50 bg-[#faf8f5] p-6">
              <div className="mb-5 space-y-2">
                <div className="flex items-center justify-between text-xs uppercase tracking-widest text-[#a78a87]">
                  <span>Subtotal</span>
                  <span>{formatCurrency(receiptData.subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-xs uppercase tracking-widest text-[#a78a87]">
                  <span>Tax</span>
                  <span>{formatCurrency(receiptData.taxAmount)}</span>
                </div>
                <div className="flex items-end justify-between border-t border-[#d3c3c1]/50 pt-2">
                  <span className="font-headline text-sm font-bold uppercase tracking-wide text-[#2d1e1c]">Total Paid</span>
                  <span className="font-headline text-2xl font-black text-[#d92d20]">
                    {formatCurrency(receiptData.totalAmount)}
                  </span>
                </div>
              </div>

              {receiptData.warning ? (
                <p className="mb-4 rounded-md border border-amber-700/30 bg-amber-900/20 px-3 py-2 text-xs text-amber-200">
                  {receiptData.warning}
                </p>
              ) : null}

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  className="w-full rounded-xl bg-[#e8dfd8] py-3 font-headline text-xs font-bold uppercase tracking-widest text-[#2d1e1c] transition-colors hover:bg-[#d3c3c1] sm:w-auto sm:min-w-[140px]"
                  onClick={handleCloseReceipt}
                  type="button"
                >
                  Close
                </button>
                <button
                  className="w-full rounded-xl bg-[linear-gradient(135deg,#d92d20_0%,#b91c1c_100%)] py-3 font-headline text-xs font-bold uppercase tracking-widest text-white transition-transform active:scale-95 sm:w-auto sm:min-w-[180px]"
                  onClick={handlePrintReceipt}
                  type="button"
                >
                  Print Receipt
                </button>
              </div>
            </footer>
          </section>
        </div>
      ) : null}

      {isSalesModalOpen ? (
        <div
          className="fixed inset-0 z-[72] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={handleCloseSalesModal}
          role="presentation"
        >
          <section
            className="w-full max-w-5xl overflow-hidden rounded-2xl border border-[#d3c3c1]/50 bg-[#fdfbf9] text-[#2d1e1c] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="flex items-center justify-between border-b border-[#d3c3c1]/50 bg-[#faf8f5] p-5">
              <div>
                <p className="font-label text-[11px] uppercase tracking-[0.2em] text-[#a78a87]">Supabase Orders</p>
                <h2 className="mt-1 font-headline text-2xl font-black tracking-tight text-[#2d1e1c]">
                  Cashier Sales Summary
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  className="rounded-lg border border-[#d3c3c1] bg-white px-3 py-2 font-headline text-[10px] font-bold uppercase tracking-widest text-[#2d1e1c] hover:border-[#d92d20]/40"
                  onClick={loadCashierSalesData}
                  type="button"
                >
                  {isSalesLoading ? "Syncing..." : "Refresh"}
                </button>
                <button
                  className="rounded-lg border border-[#d3c3c1] bg-white px-3 py-2 font-headline text-[10px] font-bold uppercase tracking-widest text-[#2d1e1c] hover:border-[#d92d20]/40"
                  onClick={handleCloseSalesModal}
                  type="button"
                >
                  Close
                </button>
              </div>
            </header>

            <div className="grid grid-cols-1 gap-3 border-b border-[#d3c3c1]/40 p-5 md:grid-cols-3">
              <article className="rounded-xl border border-[#d3c3c1]/40 bg-white p-3">
                <p className="font-label text-[10px] uppercase tracking-widest text-[#a78a87]">Transactions</p>
                <p className="font-headline text-xl font-black text-[#2d1e1c]">{salesSummary.transactionCount}</p>
              </article>
              <article className="rounded-xl border border-[#d3c3c1]/40 bg-white p-3">
                <p className="font-label text-[10px] uppercase tracking-widest text-[#a78a87]">Gross Sales</p>
                <p className="font-headline text-xl font-black text-[#d92d20]">{formatCurrency(salesSummary.grossSales)}</p>
              </article>
              <article className="rounded-xl border border-[#d3c3c1]/40 bg-white p-3">
                <p className="font-label text-[10px] uppercase tracking-widest text-[#a78a87]">Today Sales</p>
                <p className="font-headline text-xl font-black text-[#2d1e1c]">{formatCurrency(salesSummary.todaySales)}</p>
                <p className="mt-1 text-[10px] text-[#a78a87]">{salesSummary.todayCount} txn today</p>
              </article>
            </div>

            <div className="border-b border-[#d3c3c1]/40 bg-[#faf8f5] px-5 py-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="space-y-1">
                    <span className="font-label text-[10px] uppercase tracking-widest text-[#a78a87]">Start Date</span>
                    <input
                      className="w-full rounded-lg border border-[#d3c3c1]/60 bg-white px-3 py-2 text-xs text-[#2d1e1c] focus:border-[#d92d20]/40 focus:outline-none"
                      onChange={(event) => {
                        const nextStart = event.target.value;
                        setSalesDatePreset("custom");
                        setSalesPage(1);
                        setSalesDateStart(nextStart);
                        if (salesDateEnd && nextStart && salesDateEnd < nextStart) {
                          setSalesDateEnd(nextStart);
                        }
                      }}
                      type="date"
                      value={salesDateStart}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-label text-[10px] uppercase tracking-widest text-[#a78a87]">End Date</span>
                    <input
                      className="w-full rounded-lg border border-[#d3c3c1]/60 bg-white px-3 py-2 text-xs text-[#2d1e1c] focus:border-[#d92d20]/40 focus:outline-none"
                      onChange={(event) => {
                        const nextEnd = event.target.value;
                        setSalesDatePreset("custom");
                        setSalesPage(1);
                        setSalesDateEnd(nextEnd);
                        if (salesDateStart && nextEnd && salesDateStart > nextEnd) {
                          setSalesDateStart(nextEnd);
                        }
                      }}
                      type="date"
                      value={salesDateEnd}
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    className={
                      salesDatePreset === "today"
                        ? "rounded-lg border border-[#d92d20]/40 bg-[#ffdad6]/70 px-3 py-2 font-headline text-[10px] font-black uppercase tracking-widest text-[#2d1e1c]"
                        : "rounded-lg border border-[#d3c3c1] bg-white px-3 py-2 font-headline text-[10px] font-black uppercase tracking-widest text-[#2d1e1c] hover:border-[#d92d20]/40"
                    }
                    onClick={() => applySalesDatePreset("today")}
                    type="button"
                  >
                    Today
                  </button>
                  <button
                    className={
                      salesDatePreset === "week"
                        ? "rounded-lg border border-[#d92d20]/40 bg-[#ffdad6]/70 px-3 py-2 font-headline text-[10px] font-black uppercase tracking-widest text-[#2d1e1c]"
                        : "rounded-lg border border-[#d3c3c1] bg-white px-3 py-2 font-headline text-[10px] font-black uppercase tracking-widest text-[#2d1e1c] hover:border-[#d92d20]/40"
                    }
                    onClick={() => applySalesDatePreset("week")}
                    type="button"
                  >
                    Week
                  </button>
                  <button
                    className={
                      salesDatePreset === "monthly"
                        ? "rounded-lg border border-[#d92d20]/40 bg-[#ffdad6]/70 px-3 py-2 font-headline text-[10px] font-black uppercase tracking-widest text-[#2d1e1c]"
                        : "rounded-lg border border-[#d3c3c1] bg-white px-3 py-2 font-headline text-[10px] font-black uppercase tracking-widest text-[#2d1e1c] hover:border-[#d92d20]/40"
                    }
                    onClick={() => applySalesDatePreset("monthly")}
                    type="button"
                  >
                    Monthly
                  </button>
                </div>
              </div>
            </div>

            <div className="max-h-[58vh] overflow-y-auto p-5">
              {salesLastSyncedAt ? (
                <p className="mb-3 text-[11px] text-[#a78a87]">
                  Last synced: {formatReceiptTimestamp(salesLastSyncedAt)}
                </p>
              ) : null}

              {salesError ? (
                <div className="rounded-lg border border-[#d92d20]/30 bg-[#ffdad6]/70 px-4 py-3 text-sm text-[#b91c1c]">
                  {salesError}
                </div>
              ) : null}

              {!salesError && isSalesLoading ? (
                <div className="rounded-lg border border-[#d3c3c1]/40 bg-[#faf8f5] px-4 py-8 text-center text-sm text-[#58413f]">
                  Loading transactions from Supabase orders...
                </div>
              ) : null}

              {!salesError && !isSalesLoading && filteredSalesTransactions.length === 0 ? (
                <div className="rounded-lg border border-[#d3c3c1]/40 bg-[#faf8f5] px-4 py-8 text-center text-sm text-[#58413f]">
                  No dine in or take out cashier transactions found for the selected date range.
                </div>
              ) : null}

              {!salesError && !isSalesLoading && filteredSalesTransactions.length > 0 ? (
                <div className="space-y-3">
                <div className="overflow-x-auto rounded-xl border border-[#d3c3c1]/40 bg-white">
                  <table className="min-w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#d3c3c1]/50 bg-[#faf8f5] text-[10px] uppercase tracking-widest text-[#a78a87]">
                        <th className="px-3 py-3">Reference</th>
                        <th className="px-3 py-3">Customer</th>
                        <th className="px-3 py-3">Items</th>
                        <th className="px-3 py-3">Service</th>
                        <th className="px-3 py-3">Payment</th>
                          <th className="px-3 py-3">Status</th>
                          <th className="px-3 py-3 text-right">Amount</th>
                          <th className="px-3 py-3">Date</th>
                          <th className="px-3 py-3 text-center">Receipt</th>
                        </tr>
                      </thead>
                    <tbody className="divide-y divide-[#d3c3c1]/30 text-xs text-[#2d1e1c]">
                      {paginatedSalesTransactions.map((transaction) => (
                        <tr key={`${transaction.id}-${transaction.reference}`}>
                          <td className="px-3 py-3 font-semibold">{transaction.reference}</td>
                          <td className="px-3 py-3">{transaction.customerName}</td>
                          <td className="max-w-[260px] px-3 py-3 text-[#58413f]">
                            <p className="line-clamp-2">{transaction.itemsSummary}</p>
                          </td>
                          <td className="px-3 py-3">{transaction.serviceType}</td>
                          <td className="px-3 py-3">
                            <span className="capitalize">{transaction.paymentMethod}</span>
                            <p className="mt-0.5 text-[10px] uppercase tracking-widest text-[#a78a87]">
                              {transaction.paymentStatus}
                            </p>
                          </td>
                          <td className="px-3 py-3 capitalize">{transaction.orderStatus}</td>
                          <td className="px-3 py-3 text-right font-bold text-[#d92d20]">
                            {formatCurrency(transaction.totalAmount)}
                          </td>
                            <td className="px-3 py-3 text-[#58413f]">
                              {transaction.timestamp ? formatReceiptTimestamp(transaction.timestamp) : "N/A"}
                            </td>
                            <td className="px-3 py-3 text-center">
                              <button
                                aria-label={`Download receipt ${transaction.reference}`}
                                className="inline-flex items-center justify-center rounded-lg border border-[#d3c3c1] bg-white px-2 py-2 text-[#2d1e1c] hover:border-[#d92d20]/40"
                                onClick={() => handleDownloadTransactionReceiptPdf(transaction)}
                                type="button"
                              >
                                <span className="material-symbols-outlined text-[18px]">download</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-[11px] text-[#a78a87]">
                    Page {salesPage} of {salesTotalPages} | {filteredSalesTransactions.length} transaction
                    {filteredSalesTransactions.length === 1 ? "" : "s"}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      className="rounded-lg border border-[#d3c3c1] bg-white px-3 py-2 font-headline text-[10px] font-black uppercase tracking-widest text-[#2d1e1c] hover:border-[#d92d20]/40 disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={salesPage <= 1}
                      onClick={() => setSalesPage((currentPage) => Math.max(1, currentPage - 1))}
                      type="button"
                    >
                      Previous
                    </button>
                    <button
                      className="rounded-lg border border-[#d3c3c1] bg-white px-3 py-2 font-headline text-[10px] font-black uppercase tracking-widest text-[#2d1e1c] hover:border-[#d92d20]/40 disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={salesPage >= salesTotalPages}
                      onClick={() => setSalesPage((currentPage) => Math.min(salesTotalPages, currentPage + 1))}
                      type="button"
                    >
                      Next
                    </button>
                  </div>
                </div>
                </div>
              ) : null}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

export default CashiersPosDash;
