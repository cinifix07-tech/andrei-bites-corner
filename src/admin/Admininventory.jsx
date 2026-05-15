import { useEffect, useMemo, useState } from "react";
import "./index.css";
import AdminSidebar from "./AdminSidebar.jsx";
import InventoryAdd from "./inventory-add.jsx";
import InventoryUpdate from "./inventory-update.jsx";
import {
  deleteInventoryStockItem,
  fetchItemCategories,
  fetchInventoryItems,
} from "../createClient.js";
import { startLoadingCap } from "../utils/loadingCap.js";

const inventorySkuCandidates = ["sku", "item_id", "inventory_id", "id", "product_id", "code"];
const inventoryProductIdCandidates = ["product_id", "productId", "menu_id", "menuId", "item_id"];
const inventoryRowIdCandidates = ["id", "inventory_id", "inventoryId", "stock_id", "stockId"];
const inventoryItemIdCandidates = ["item_id", "product_id", "menu_id", "inventory_item_id", "inventoryItemId", "sku"];
const inventoryCategoryIdCandidates = ["category_id", "item_category_id", "categoryId", "itemCategoryId"];
const inventoryNameCandidates = ["item_name", "name", "product_name", "title", "item"];
const inventoryCategoryCandidates = ["category", "category_name", "type", "group_name"];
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
const inventoryUnitCandidates = ["unit", "unit_name", "uom", "measurement", "measure_unit"];
const inventoryExpirationDateCandidates = [
  "expiration_date",
  "expiry_date",
  "exp_date",
  "expirationDate",
  "expiryDate",
  "expires_at",
  "expiration",
];
const inventoryStatusCandidates = ["status", "stock_status", "availability_status"];

function parseNumber(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.replace(/,/g, "").replace(/[^\d.-]/g, "");
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function readField(record, candidates) {
  if (!record || typeof record !== "object") {
    return null;
  }

  const keys = Object.keys(record);

  for (const candidate of candidates) {
    if (Object.prototype.hasOwnProperty.call(record, candidate)) {
      return record[candidate];
    }

    const matchingKey = keys.find((key) => key.toLowerCase() === candidate.toLowerCase());

    if (matchingKey) {
      return record[matchingKey];
    }
  }

  return null;
}

function normalizeLookupKey(value) {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value).trim();
}

function normalizeFilterText(value) {
  return String(value ?? "").trim().toLowerCase();
}

function buildFilterText(parts = []) {
  return parts.map((part) => normalizeFilterText(part)).filter(Boolean).join(" ");
}

function normalizeStatus(statusValue, stockValue) {
  const normalizedStatus = typeof statusValue === "string" ? statusValue.toLowerCase() : "";

  if (normalizedStatus.includes("out")) {
    return "Out of Stock";
  }

  if (normalizedStatus.includes("low") || normalizedStatus.includes("critical")) {
    return "Low Stock";
  }

  if (normalizedStatus.includes("in") || normalizedStatus.includes("available")) {
    return "In Stock";
  }

  if (stockValue <= 0) {
    return "Out of Stock";
  }

  if (stockValue <= 20) {
    return "Low Stock";
  }

  return "In Stock";
}

function normalizeInventoryDateInputValue(value) {
  const rawValue = normalizeLookupKey(value);

  if (!rawValue) {
    return "";
  }

  const isoDateMatch = rawValue.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoDateMatch) {
    return isoDateMatch[1];
  }

  const parsedDate = new Date(rawValue);
  if (Number.isNaN(parsedDate.getTime())) {
    return rawValue;
  }

  const year = parsedDate.getFullYear();
  const month = String(parsedDate.getMonth() + 1).padStart(2, "0");
  const day = String(parsedDate.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatInventoryDateLabel(value) {
  const normalizedDate = normalizeInventoryDateInputValue(value);

  if (!normalizedDate) {
    return "--";
  }

  const dateParts = normalizedDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!dateParts) {
    return normalizedDate;
  }

  return `${dateParts[2]}/${dateParts[3]}/${dateParts[1]}`;
}

function mapInventoryRecords(records) {
  const mappedBaseRows = Array.isArray(records)
    ? records.map((record, index) => {
        const productIdValue = readField(record, inventoryProductIdCandidates);
        const productId = normalizeLookupKey(productIdValue);

        const relationshipCandidates = [
          record.Product,
          record.product,
          record.products,
          record.Products,
          record.item,
          record.Item,
          record.menu,
          record.Menu,
        ];

        let productNameFromRelation = "";
        let categoryFromProduct = "";

        for (const relObj of relationshipCandidates) {
          if (relObj && typeof relObj === "object") {
            const name = normalizeLookupKey(readField(relObj, ["name", "item_name", "product_name", "title"]));
            if (name) {
              productNameFromRelation = name;

              const categoryObj = relObj.categories || relObj.category || relObj.Category || relObj.product_category;
              if (categoryObj && typeof categoryObj === "object") {
                const catData = Array.isArray(categoryObj) ? categoryObj[0] : categoryObj;
                if (catData) {
                  const catName = normalizeLookupKey(readField(catData, ["name", "category_name", "title", "label"]));
                  if (catName) {
                    categoryFromProduct = catName;
                  }
                }
              }
              break;
            }
          }
        }

        const skuValue = readField(record, inventorySkuCandidates);
        const rowIdValue = readField(record, inventoryRowIdCandidates);
        const itemIdValue = readField(record, inventoryItemIdCandidates);
        const categoryIdValue = readField(record, inventoryCategoryIdCandidates);
        const nameValue = readField(record, inventoryNameCandidates);
        const categoryValue = readField(record, inventoryCategoryCandidates);
        const stockValue = parseNumber(readField(record, inventoryStockCandidates)) ?? 0;
        const unitValue = readField(record, inventoryUnitCandidates);
        const expirationDateValue = readField(record, inventoryExpirationDateCandidates);
        const statusValue = readField(record, inventoryStatusCandidates);
        const status = normalizeStatus(statusValue, stockValue);
        const itemName = productNameFromRelation || normalizeLookupKey(nameValue) || "Unnamed Item";
        const category = categoryFromProduct || normalizeLookupKey(categoryValue) || "Uncategorized";
        const sku = productId || (String(skuValue ?? `INV-${index + 1}`).trim() || `INV-${index + 1}`);

        return {
          inventoryRowId: normalizeLookupKey(rowIdValue) || null,
          inventoryItemId: normalizeLookupKey(itemIdValue) || productId || null,
          productId: productId || null,
          categoryId: normalizeLookupKey(categoryIdValue) || null,
          sku,
          itemName,
          category,
          stock: Math.max(0, stockValue),
          expirationDateRaw: normalizeInventoryDateInputValue(expirationDateValue),
          expirationDateLabel: formatInventoryDateLabel(expirationDateValue),
          unit: String(unitValue ?? "Units").trim() || "Units",
          status,
        };
      })
    : [];

  const maxStock = Math.max(1, ...mappedBaseRows.map((row) => row.stock));

  return mappedBaseRows.map((row) => {
    const stockBarPercent = Math.max(0, Math.min(100, Math.round((row.stock / maxStock) * 100)));

    if (row.status === "Out of Stock") {
      return {
        ...row,
        stockBarPercent,
        statusClass: "bg-error/15 text-error",
        rowClass: "",
        skuClass: "text-on-surface-variant",
        nameClass: "text-on-surface-variant",
        stockTextClass: "text-error",
        stockBarClass: "bg-error",
      };
    }

    if (row.status === "Low Stock") {
      return {
        ...row,
        stockBarPercent,
        statusClass: "bg-primary-container/20 text-primary",
        rowClass: "",
        stockTextClass: "text-primary",
        stockBarClass: "bg-primary",
      };
    }

    return {
      ...row,
      stockBarPercent,
      statusClass: "bg-tertiary-container/30 text-tertiary",
      stockBarClass: "bg-tertiary",
    };
  });
}

const INVENTORY_LOADING_CAP_MS = 2000;
const INVENTORY_CACHE_KEY = "andrei-bites-corner:admin-inventory-cache:v1";
const STOCK_REPORT_STORE_TITLE = "ANDREI BITES CORNER";
const STOCK_REPORT_FILE_PREFIX = "andrei-bites-weekly-stock-report";
const PDF_PAGE_WIDTH = 595.28;
const PDF_PAGE_HEIGHT = 841.89;
const PDF_TABLE_ROW_HEIGHT = 24;
const PDF_TABLE_COLUMNS = [
  { key: "sku", label: "ITEM ID", width: 70, maxChars: 16 },
  { key: "itemName", label: "ITEM NAME", width: 115, maxChars: 24 },
  { key: "category", label: "CATEGORY", width: 90, maxChars: 18 },
  { key: "stock", label: "STOCK", width: 60, maxChars: 10 },
  { key: "expirationDateLabel", label: "EXPIRATION", width: 80, maxChars: 12 },
  { key: "unit", label: "UNIT", width: 45, maxChars: 10 },
  { key: "status", label: "STATUS", width: 80, maxChars: 16 },
];

function escapePdfText(value) {
  return String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/\r?\n/g, " ");
}

function toPdfNumber(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return "0";
  }
  return numeric
    .toFixed(2)
    .replace(/\.00$/, "")
    .replace(/(\.\d)0$/, "$1");
}

function estimatePdfTextWidth(text, fontSize) {
  return String(text ?? "").length * fontSize * 0.52;
}

function truncatePdfCellText(value, maxChars) {
  const normalized = String(value ?? "").trim();
  if (!normalized) {
    return "-";
  }
  if (!Number.isFinite(maxChars) || maxChars <= 0 || normalized.length <= maxChars) {
    return normalized;
  }
  return `${normalized.slice(0, Math.max(1, maxChars - 1))}…`;
}

function formatReportDate(dateValue) {
  return new Intl.DateTimeFormat("en-PH", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(dateValue);
}

function formatReportDateTime(dateValue) {
  return new Intl.DateTimeFormat("en-PH", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(dateValue);
}

function buildStockStatusSummary(rows) {
  const summary = {
    inStock: 0,
    lowStock: 0,
    outOfStock: 0,
  };

  (Array.isArray(rows) ? rows : []).forEach((row) => {
    const normalizedStatus = String(row?.status ?? "").trim().toLowerCase();
    if (normalizedStatus.includes("out")) {
      summary.outOfStock += 1;
      return;
    }
    if (normalizedStatus.includes("low")) {
      summary.lowStock += 1;
      return;
    }
    summary.inStock += 1;
  });

  return summary;
}

function buildWeeklyInventoryPdfPage({
  rows,
  pageNumber,
  totalPages,
  periodLabel,
  generatedLabel,
  summaryLabel,
}) {
  const tableWidth = PDF_TABLE_COLUMNS.reduce((sum, column) => sum + column.width, 0);
  const tableX = (PDF_PAGE_WIDTH - tableWidth) / 2;
  const tableTop = 650;
  const tableBottom = tableTop - PDF_TABLE_ROW_HEIGHT * (rows.length + 1);
  const commands = [];

  const pushCenteredText = (textValue, fontSize, yValue) => {
    const normalized = String(textValue ?? "");
    const textWidth = estimatePdfTextWidth(normalized, fontSize);
    const xValue = PDF_PAGE_WIDTH / 2 - textWidth / 2;
    commands.push(
      `BT /F1 ${toPdfNumber(fontSize)} Tf ${toPdfNumber(xValue)} ${toPdfNumber(yValue)} Td (${escapePdfText(normalized)}) Tj ET`,
    );
  };

  commands.push("0 g");
  pushCenteredText(STOCK_REPORT_STORE_TITLE, 20, 795);
  pushCenteredText("WEEKLY INVENTORY STOCK REPORT", 12, 773);
  pushCenteredText(periodLabel, 10, 755);
  pushCenteredText(generatedLabel, 9, 741);
  pushCenteredText(summaryLabel, 9, 728);

  commands.push("0.94 0.94 0.94 rg");
  commands.push(
    `${toPdfNumber(tableX)} ${toPdfNumber(tableTop - PDF_TABLE_ROW_HEIGHT)} ${toPdfNumber(tableWidth)} ${toPdfNumber(PDF_TABLE_ROW_HEIGHT)} re f`,
  );
  commands.push("0 G");
  commands.push("0.9 w");

  for (let rowIndex = 0; rowIndex <= rows.length + 1; rowIndex += 1) {
    const yLine = tableTop - rowIndex * PDF_TABLE_ROW_HEIGHT;
    commands.push(
      `${toPdfNumber(tableX)} ${toPdfNumber(yLine)} m ${toPdfNumber(tableX + tableWidth)} ${toPdfNumber(yLine)} l S`,
    );
  }

  let currentX = tableX;
  commands.push(
    `${toPdfNumber(tableX)} ${toPdfNumber(tableTop)} m ${toPdfNumber(tableX)} ${toPdfNumber(tableBottom)} l S`,
  );
  PDF_TABLE_COLUMNS.forEach((column) => {
    currentX += column.width;
    commands.push(
      `${toPdfNumber(currentX)} ${toPdfNumber(tableTop)} m ${toPdfNumber(currentX)} ${toPdfNumber(tableBottom)} l S`,
    );
  });

  // Force all subsequent text content to pure black.
  commands.push("0 g");

  const pushCellTextCentered = (textValue, xValue, yValue, widthValue, fontSize) => {
    const normalized = String(textValue ?? "");
    const textWidth = estimatePdfTextWidth(normalized, fontSize);
    const textX = xValue + (widthValue - textWidth) / 2;
    commands.push(
      `BT /F1 ${toPdfNumber(fontSize)} Tf ${toPdfNumber(textX)} ${toPdfNumber(yValue)} Td (${escapePdfText(normalized)}) Tj ET`,
    );
  };

  let headerX = tableX;
  PDF_TABLE_COLUMNS.forEach((column) => {
    pushCellTextCentered(column.label, headerX, tableTop - 16, column.width, 9);
    headerX += column.width;
  });

  rows.forEach((row, rowIndex) => {
    let rowX = tableX;
    PDF_TABLE_COLUMNS.forEach((column) => {
      const cellText = truncatePdfCellText(row?.[column.key], column.maxChars);
      const rowY = tableTop - PDF_TABLE_ROW_HEIGHT * (rowIndex + 1) - 16;
      pushCellTextCentered(cellText, rowX, rowY, column.width, 9);
      rowX += column.width;
    });
  });

  commands.push("0 g");
  const pageLabel = `Page ${pageNumber} of ${totalPages}`;
  pushCenteredText(pageLabel, 9, 44);

  return commands.join("\n");
}

function createPdfDocumentFromPages(pageStreams) {
  const safeStreams = Array.isArray(pageStreams) && pageStreams.length > 0 ? pageStreams : [""];
  const textEncoder = new TextEncoder();
  const objectBodies = new Map();
  const pageObjectIds = [];
  const contentObjectIds = [];
  let nextObjectId = 4;

  safeStreams.forEach((streamContent) => {
    const pageObjectId = nextObjectId;
    const contentObjectId = nextObjectId + 1;
    nextObjectId += 2;

    pageObjectIds.push(pageObjectId);
    contentObjectIds.push(contentObjectId);

    const streamLength = textEncoder.encode(streamContent).length;
    objectBodies.set(
      contentObjectId,
      `<< /Length ${streamLength} >>\nstream\n${streamContent}\nendstream`,
    );
    objectBodies.set(
      pageObjectId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${toPdfNumber(PDF_PAGE_WIDTH)} ${toPdfNumber(PDF_PAGE_HEIGHT)}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjectId} 0 R >>`,
    );
  });

  objectBodies.set(1, "<< /Type /Catalog /Pages 2 0 R >>");
  objectBodies.set(2, `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjectIds.length} >>`);
  objectBodies.set(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");

  const maxObjectId = nextObjectId - 1;
  const objectOffsets = new Array(maxObjectId + 1).fill(0);
  let pdfContent = "%PDF-1.4\n";

  for (let objectId = 1; objectId <= maxObjectId; objectId += 1) {
    const objectBody = objectBodies.get(objectId) ?? "";
    objectOffsets[objectId] = textEncoder.encode(pdfContent).length;
    pdfContent += `${objectId} 0 obj\n${objectBody}\nendobj\n`;
  }

  const xrefOffset = textEncoder.encode(pdfContent).length;
  pdfContent += `xref\n0 ${maxObjectId + 1}\n`;
  pdfContent += "0000000000 65535 f \n";

  for (let objectId = 1; objectId <= maxObjectId; objectId += 1) {
    pdfContent += `${String(objectOffsets[objectId]).padStart(10, "0")} 00000 n \n`;
  }

  pdfContent += `trailer\n<< /Size ${maxObjectId + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return textEncoder.encode(pdfContent);
}

function readCachedInventoryRows() {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const rawValue = window.localStorage.getItem(INVENTORY_CACHE_KEY);

    if (!rawValue) {
      return [];
    }

    const parsedValue = JSON.parse(rawValue);
    return Array.isArray(parsedValue) ? parsedValue : [];
  } catch {
    return [];
  }
}

function writeCachedInventoryRows(rows) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const safeRows = Array.isArray(rows) ? rows : [];
    window.localStorage.setItem(INVENTORY_CACHE_KEY, JSON.stringify(safeRows));
  } catch {
    // Ignore cache write errors (private mode / storage full).
  }
}

function buildInventoryRowDeleteKey(row) {
  const keyCandidate = row?.inventoryRowId ?? row?.inventoryItemId ?? row?.productId ?? row?.sku;
  return String(keyCandidate ?? "").trim();
}

function Eventory({ onNavigate, onLogout }) {
  const [inventoryRows, setInventoryRows] = useState([]);
  const [inventoryLoading, setInventoryLoading] = useState(true);
  const [inventoryError, setInventoryError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [inventoryActionError, setInventoryActionError] = useState("");
  const [deletingRowKey, setDeletingRowKey] = useState("");
  const [isExportingWeeklyPdf, setIsExportingWeeklyPdf] = useState(false);
  const [inventorySyncNotice, setInventorySyncNotice] = useState("");
  const [categoryFilterOptions, setCategoryFilterOptions] = useState([]);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("all");
  const [categoriesError, setCategoriesError] = useState("");
  const [selectedStatusFilter, setSelectedStatusFilter] = useState("all");
  const [isInventoryAddOpen, setIsInventoryAddOpen] = useState(false);
  const [inventoryUpdateItem, setInventoryUpdateItem] = useState(null);
  const itemsPerPage = 5;

  useEffect(() => {
    let isMounted = true;

    const loadInventory = async () => {
      const cachedInventoryRows = readCachedInventoryRows();

      if (cachedInventoryRows.length > 0 && isMounted) {
        setInventoryRows(cachedInventoryRows);
        setInventoryError(null);
        setInventorySyncNotice("Showing saved inventory while we sync the latest records.");
      }

      const cancelLoadingCap = startLoadingCap(() => {
        if (isMounted) {
          setInventoryLoading(false);
          if (cachedInventoryRows.length > 0) {
            setInventorySyncNotice("Showing saved inventory while we sync the latest records.");
          } else {
            setInventorySyncNotice("Syncing live inventory. This is taking longer than expected.");
          }
        }
      }, INVENTORY_LOADING_CAP_MS);

      try {
        const inventoryResult = await fetchInventoryItems({
          preferredTableName: "inventory_items",
          strictTable: true,
          fallbackToMenu: false,
        });
        const inventoryItems = Array.isArray(inventoryResult?.items) ? inventoryResult.items : [];
        const resolvedError = inventoryResult?.error ?? null;

        if (!isMounted) {
          return;
        }

        if (resolvedError && inventoryItems.length === 0) {
          if (cachedInventoryRows.length === 0) {
            setInventoryRows([]);
            setInventoryError(resolvedError?.message ?? "Unable to load inventory.");
          } else {
            setInventoryError(null);
            setInventorySyncNotice("Live sync failed. Showing your most recent saved inventory.");
          }
          return;
        }

        const mappedRows = mapInventoryRecords(inventoryItems);
        setInventoryRows(mappedRows);
        setInventoryError(null);
        setInventorySyncNotice("");
        writeCachedInventoryRows(mappedRows);
        setCurrentPage(1);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        if (cachedInventoryRows.length === 0) {
          setInventoryRows([]);
          setInventoryError(error?.message ?? "Unable to load inventory.");
        } else {
          setInventoryError(null);
          setInventorySyncNotice("Live sync failed. Showing your most recent saved inventory.");
        }
      } finally {
        cancelLoadingCap();

        if (isMounted) {
          setInventoryLoading(false);
        }
      }
    };

    loadInventory();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadItemCategoryFilters = async () => {
      setCategoriesError("");

      try {
        const { categories, error } = await fetchItemCategories();

        if (!isMounted) {
          return;
        }

        if (error) {
          setCategoryFilterOptions([]);
          setCategoriesError(error.message || "Unable to load item categories.");
          return;
        }

        const normalizedCategories = Array.from(
          new Set(
            (Array.isArray(categories) ? categories : [])
              .map((row) => String(row?.label ?? row?.name ?? row?.category_name ?? "").trim())
              .filter(Boolean),
          ),
        ).sort((left, right) => left.localeCompare(right));

        setCategoryFilterOptions(normalizedCategories);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setCategoryFilterOptions([]);
        setCategoriesError(error?.message || "Unable to load item categories.");
      }
    };

    void loadItemCategoryFilters();

    return () => {
      isMounted = false;
    };
  }, []);

  const totalActiveSkusLabel = inventoryLoading ? "..." : inventoryRows.length.toLocaleString();
  const fallbackCategoryFilters = useMemo(
    () =>
      Array.from(
        new Set(
          inventoryRows
            .map((row) => String(row?.category ?? "").trim())
            .filter(Boolean),
        ),
      ).sort((left, right) => left.localeCompare(right)),
    [inventoryRows],
  );
  const visibleCategoryFilters = categoryFilterOptions.length > 0 ? categoryFilterOptions : fallbackCategoryFilters;

  useEffect(() => {
    if (selectedCategoryFilter === "all") {
      return;
    }

    const hasMatchingCategory = visibleCategoryFilters.some(
      (categoryName) => categoryName.toLowerCase() === selectedCategoryFilter,
    );

    if (!hasMatchingCategory) {
      setSelectedCategoryFilter("all");
    }
  }, [selectedCategoryFilter, visibleCategoryFilters]);

  const filteredInventoryRows = useMemo(() => {
    const normalizedSearchTerm = normalizeFilterText(searchTerm);
    const searchTokens = normalizedSearchTerm ? normalizedSearchTerm.split(/\s+/).filter(Boolean) : [];

    return inventoryRows.filter((row) => {
      const normalizedStatus = normalizeFilterText(row?.status);
      const normalizedCategory = normalizeFilterText(row?.category);
      const matchesStatus = selectedStatusFilter === "all" || normalizedStatus === selectedStatusFilter;
      const matchesCategory = selectedCategoryFilter === "all" || normalizedCategory === selectedCategoryFilter;

      if (!matchesStatus || !matchesCategory) {
        return false;
      }

      if (searchTokens.length === 0) {
        return true;
      }

      const searchableText = buildFilterText([
        row?.sku,
        row?.itemName,
        row?.category,
        row?.expirationDateRaw,
        row?.expirationDateLabel,
        row?.unit,
        row?.status,
        row?.stock,
        row?.inventoryRowId,
        row?.inventoryItemId,
        row?.productId,
        row?.categoryId,
      ]);

      return searchTokens.every((token) => searchableText.includes(token));
    });
  }, [inventoryRows, searchTerm, selectedStatusFilter, selectedCategoryFilter]);

  const stockMonitorSummary = useMemo(() => {
    const summary = {
      inStock: 0,
      lowStock: 0,
      outOfStock: 0,
      total: 0,
      healthyRate: 0,
    };

    for (const row of inventoryRows) {
      const normalizedStatus = String(row?.status ?? "").trim().toLowerCase();

      if (normalizedStatus.includes("out")) {
        summary.outOfStock += 1;
      } else if (normalizedStatus.includes("low")) {
        summary.lowStock += 1;
      } else {
        summary.inStock += 1;
      }
    }

    summary.total = inventoryRows.length;
    summary.healthyRate = summary.total > 0 ? Math.round((summary.inStock / summary.total) * 100) : 0;
    return summary;
  }, [inventoryRows]);

  const statusFilterToneClass =
    selectedStatusFilter === "out of stock"
      ? "border-error/30 bg-error/10"
      : selectedStatusFilter === "low stock"
        ? "border-primary/30 bg-primary-container/20"
        : selectedStatusFilter === "in stock"
          ? "border-tertiary/30 bg-tertiary-container/20"
          : "border-outline-variant bg-surface";

  const totalPages = Math.max(1, Math.ceil(filteredInventoryRows.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const displayedInventoryRows = filteredInventoryRows.slice(startIndex, endIndex);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedStatusFilter, selectedCategoryFilter, searchTerm]);

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handleDeleteInventoryRow = async (row) => {
    const rowDeleteKey = buildInventoryRowDeleteKey(row);
    const identifierCandidate = row?.inventoryItemId ?? row?.productId ?? row?.sku ?? row?.inventoryRowId;
    const rowName = String(row?.itemName ?? "this item").trim() || "this item";

    if (!rowDeleteKey || !identifierCandidate) {
      setInventoryActionError("Unable to delete this row because the inventory identifier is missing.");
      return;
    }

    const shouldDelete = window.confirm(`Delete "${rowName}" from inventory_items? This action cannot be undone.`);
    if (!shouldDelete) {
      return;
    }

    setDeletingRowKey(rowDeleteKey);
    setInventoryActionError("");

    try {
      const { error } = await deleteInventoryStockItem(identifierCandidate, {
        rowId: row?.inventoryRowId ?? null,
        targetTable: "inventory_items",
      });

      if (error) {
        setInventoryActionError(error.message || "Unable to delete inventory item.");
        return;
      }

      setInventoryRows((currentRows) => {
        const nextRows = [...currentRows];
        const targetIndex = nextRows.findIndex((candidateRow) => buildInventoryRowDeleteKey(candidateRow) === rowDeleteKey);

        if (targetIndex >= 0) {
          nextRows.splice(targetIndex, 1);
        }

        return nextRows;
      });
    } catch (error) {
      setInventoryActionError(error?.message || "Unable to delete inventory item.");
    } finally {
      setDeletingRowKey("");
    }
  };

  const handleInventoryStockAdded = (payload = {}) => {
    const stockNumber = parseNumber(payload.stock) ?? 0;
    const fallbackRecord = {
      id: payload.stockEntry?.id ?? payload.itemId,
      item_id: payload.itemId,
      product_id: payload.itemId,
      item_name: payload.itemName,
      category_id: payload.categoryId,
      category_name: payload.categoryName ?? payload.CatigoryName,
      current_stock: stockNumber,
      stock: stockNumber,
      quantity: stockNumber,
      expiration_date: payload.expirationDate,
      unit: payload.unit,
      status: normalizeStatus(null, stockNumber),
    };
    const mappedAddedRows = mapInventoryRecords([payload.stockEntry ?? fallbackRecord]);

    setInventoryRows((currentRows) => {
      const addedRow = mappedAddedRows[0];
      const addedKey = buildInventoryRowDeleteKey(addedRow);
      const nextRows = addedRow
        ? [addedRow, ...currentRows.filter((row) => buildInventoryRowDeleteKey(row) !== addedKey)]
        : currentRows;

      writeCachedInventoryRows(nextRows);
      return nextRows;
    });
    setInventoryActionError("");
    setInventorySyncNotice("Inventory stock added successfully.");
    setCurrentPage(1);
    setIsInventoryAddOpen(false);
  };

  const handleInventoryRowUpdated = (updatedItem = {}) => {
    const updatedKey = buildInventoryRowDeleteKey(updatedItem);

    setInventoryRows((currentRows) => {
      const nextRows = currentRows.map((row) =>
        buildInventoryRowDeleteKey(row) === updatedKey
          ? {
              ...row,
              ...updatedItem,
              stockBarPercent: row.stockBarPercent,
              statusClass:
                String(updatedItem.status ?? "").toLowerCase().includes("out")
                  ? "bg-error/15 text-error"
                  : String(updatedItem.status ?? "").toLowerCase().includes("low")
                    ? "bg-primary-container/20 text-primary"
                    : "bg-tertiary-container/30 text-tertiary",
              stockTextClass:
                String(updatedItem.status ?? "").toLowerCase().includes("out")
                  ? "text-error"
                  : String(updatedItem.status ?? "").toLowerCase().includes("low")
                    ? "text-primary"
                    : "",
              stockBarClass:
                String(updatedItem.status ?? "").toLowerCase().includes("out")
                  ? "bg-error"
                  : String(updatedItem.status ?? "").toLowerCase().includes("low")
                    ? "bg-primary"
                    : "bg-tertiary",
            }
          : row,
      );

      const normalizedRows = mapInventoryRecords(
        nextRows.map((row) => ({
          id: row.inventoryRowId ?? row.sku,
          item_id: row.inventoryItemId ?? row.productId ?? row.sku,
          product_id: row.productId ?? row.inventoryItemId ?? row.sku,
          category_id: row.categoryId,
          item_name: row.itemName,
          category_name: row.category,
          current_stock: row.stock,
          stock: row.stock,
          expiration_date: row.expirationDateRaw,
          unit: row.unit,
          status: row.status,
        })),
      );

      writeCachedInventoryRows(normalizedRows);
      return normalizedRows;
    });
    setInventoryActionError("");
    setInventorySyncNotice("Inventory row updated successfully.");
    setInventoryUpdateItem(null);
  };

  const handleExportWeeklyPdf = () => {
    if (isExportingWeeklyPdf || typeof window === "undefined") {
      return;
    }

    const sourceRows = filteredInventoryRows.length > 0 ? filteredInventoryRows : inventoryRows;
    if (!Array.isArray(sourceRows) || sourceRows.length === 0) {
      setInventoryActionError("No inventory rows available to export.");
      return;
    }

    setIsExportingWeeklyPdf(true);
    setInventoryActionError("");

    try {
      const now = new Date();
      const weekStartDate = new Date(now);
      weekStartDate.setDate(weekStartDate.getDate() - 6);

      const periodLabel = `Report Period: ${formatReportDate(weekStartDate)} to ${formatReportDate(now)}`;
      const generatedLabel = `Generated: ${formatReportDateTime(now)}`;
      const summary = buildStockStatusSummary(sourceRows);
      const summaryLabel =
        `Total SKUs: ${sourceRows.length} | In Stock: ${summary.inStock} | ` +
        `Low Stock: ${summary.lowStock} | Out of Stock: ${summary.outOfStock}`;

      const rowsForPdf = sourceRows.map((row) => ({
        sku: row?.sku ?? "-",
        itemName: row?.itemName ?? "-",
        category: row?.category ?? "-",
        stock: Number.isFinite(Number(row?.stock)) ? Math.max(0, Math.floor(Number(row.stock))) : 0,
        expirationDateLabel: row?.expirationDateLabel ?? "--",
        unit: row?.unit ?? "-",
        status: row?.status ?? "-",
      }));

      const rowsPerPage = 24;
      const pageStreams = [];
      const totalPages = Math.max(1, Math.ceil(rowsForPdf.length / rowsPerPage));

      for (let pageIndex = 0; pageIndex < totalPages; pageIndex += 1) {
        const start = pageIndex * rowsPerPage;
        const end = start + rowsPerPage;
        const pageRows = rowsForPdf.slice(start, end);
        pageStreams.push(
          buildWeeklyInventoryPdfPage({
            rows: pageRows,
            pageNumber: pageIndex + 1,
            totalPages,
            periodLabel,
            generatedLabel,
            summaryLabel,
          }),
        );
      }

      const pdfBytes = createPdfDocumentFromPages(pageStreams);
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      const downloadUrl = window.URL.createObjectURL(blob);
      const downloadLink = document.createElement("a");
      const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      downloadLink.href = downloadUrl;
      downloadLink.download = `${STOCK_REPORT_FILE_PREFIX}-${stamp}.pdf`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      setInventoryActionError(error?.message || "Unable to export weekly inventory PDF.");
    } finally {
      setIsExportingWeeklyPdf(false);
    }
  };

  return (
    <div className="admin-shell bg-surface text-on-surface flex min-h-screen flex-col overflow-hidden lg:h-screen lg:flex-row">
      <AdminSidebar activePage="inventory" onLogout={onLogout} onNavigate={onNavigate} />

      <main className="flex flex-1 flex-col overflow-hidden bg-surface">
        <header className="flex min-h-20 flex-col gap-4 border-b border-outline-variant bg-surface px-4 py-4 sm:px-6 lg:h-20 lg:flex-row lg:items-center lg:justify-between lg:px-8 lg:py-0">
          <div className="flex w-full items-center gap-6 lg:w-1/3">
            <div className="relative w-full max-w-md group">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant group-focus-within:text-primary transition-colors">
                search
              </span>
              <input
                className="w-full rounded-full border border-outline-variant bg-surface-container-lowest py-2.5 pl-12 pr-4 text-sm text-on-surface placeholder:text-on-surface-variant focus:ring-1 focus:ring-primary"
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search Inventory..."
                type="text"
                value={searchTerm}
              />
            </div>
          </div>
          <div className="flex w-full items-center justify-between gap-4 lg:w-auto lg:gap-8">
            <h1 className="font-headline font-extrabold text-base tracking-tight text-on-surface sm:text-lg lg:text-xl">Inventory Management</h1>
            <div className="flex items-center gap-4">
              <button className="relative flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-surface-container-highest" type="button">
                <span className="material-symbols-outlined">notifications</span>
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-surface bg-error"></span>
              </button>
              <button className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-surface-container-highest" type="button">
                <span className="material-symbols-outlined">settings</span>
              </button>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-6 lg:p-8">
          <div className="grid grid-cols-12 gap-6 mb-10">
            <div className="col-span-12 flex flex-col justify-between rounded-lg border border-outline-variant bg-surface-container-lowest p-6 lg:col-span-4">
              <div>
                <p className="text-on-surface-variant font-medium text-sm mb-1 uppercase tracking-widest">Inventory Hub</p>
                <h2 className="font-headline text-3xl font-bold text-on-surface">STOCK PULSE</h2>
              </div>
              <div className="mt-6 flex items-end justify-between">
                <div>
                  <span className="font-headline text-5xl font-black text-on-surface leading-none">{totalActiveSkusLabel}</span>
                  <p className="text-on-surface-variant text-xs mt-2">TOTAL ACTIVE SKUs</p>
                </div>
                <div className="text-right">
                  <span className="text-tertiary font-bold text-base">+12.4%</span>
                  <p className="text-[10px] text-on-surface-variant">vs. LAST MONTH</p>
                </div>
              </div>
            </div>

            <div className="col-span-12 flex flex-col rounded-lg border border-outline-variant bg-surface-container-lowest p-6 lg:col-span-5">
              <div>
                <p className="text-on-surface-variant font-medium text-sm mb-1 uppercase tracking-widest">Live Monitoring</p>
                <h2 className="font-headline text-2xl font-bold text-on-surface">LIVE STOCK MONITORING</h2>
                <p className="mt-2 text-xs text-on-surface-variant">
                  {inventoryLoading ? "Syncing inventory_items records..." : 'Auto-updated from Supabase "inventory_items" records.'}
                </p>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-tertiary-container/35 px-4 py-3 rounded-2xl border border-tertiary/25">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-tertiary rounded-full"></span>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">In Stock</span>
                    </div>
                    <p className="mt-2 font-headline text-2xl font-black text-tertiary">
                      {inventoryLoading ? "..." : stockMonitorSummary.inStock.toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-primary-container/25 px-4 py-3 rounded-2xl border border-primary/25">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-primary rounded-full animate-pulse"></span>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Low Stock</span>
                    </div>
                    <p className="mt-2 font-headline text-2xl font-black text-primary">
                      {inventoryLoading ? "..." : stockMonitorSummary.lowStock.toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-error/10 px-4 py-3 rounded-2xl border border-error/30">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-error rounded-full"></span>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Out of Stock</span>
                    </div>
                    <p className="mt-2 font-headline text-2xl font-black text-error">
                      {inventoryLoading ? "..." : stockMonitorSummary.outOfStock.toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="mt-6">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-widest font-bold text-on-surface-variant">
                    <span>Stock Health</span>
                    <span>{inventoryLoading ? "..." : `${stockMonitorSummary.healthyRate}%`}</span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-surface-container-lowest overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-error via-primary to-tertiary transition-all duration-500"
                      style={{ width: `${inventoryLoading ? 0 : stockMonitorSummary.healthyRate}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-span-12 lg:col-span-3 flex flex-col gap-4">
              <button
                className="flex flex-1 items-center justify-center gap-3 rounded-lg bg-error px-4 py-4 text-white transition-colors hover:opacity-90"
                onClick={() => setIsInventoryAddOpen(true)}
                type="button"
              >
                <span className="material-symbols-outlined text-3xl">add_circle</span>
                <span className="font-headline font-bold text-lg uppercase tracking-tighter">Inventory</span>
              </button>

              <div className="flex flex-col justify-center rounded-lg border border-outline-variant bg-surface-container-lowest p-6">
                <button
                  className="flex flex-1 items-center justify-center font-headline text-sm font-bold uppercase tracking-widest text-on-surface transition-colors hover:text-error"
                  onClick={() => {
                    onNavigate?.("inventoryProducts");
                  }}
                  type="button"
                >
                  <span>View All Products</span>
                </button>
              </div>
            </div>
          </div>

          <section className="rounded-lg border border-outline-variant bg-surface-container-lowest p-2">
            <div className="flex flex-wrap items-center justify-between p-6 gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  className={`px-6 py-2.5 rounded-full text-sm transition-colors ${
                    selectedCategoryFilter === "all"
                      ? "border border-outline-variant bg-surface font-semibold text-on-surface"
                      : "border border-transparent font-medium text-on-surface-variant hover:bg-surface"
                  }`}
                  onClick={() => setSelectedCategoryFilter("all")}
                  type="button"
                >
                  All Items
                </button>
                {visibleCategoryFilters.map((categoryName) => {
                  const normalizedCategoryFilter = categoryName.toLowerCase();
                  const isActiveCategory = selectedCategoryFilter === normalizedCategoryFilter;

                  return (
                    <button
                      className={`px-6 py-2.5 rounded-full text-sm transition-colors ${
                        isActiveCategory
                          ? "border border-outline-variant bg-surface font-semibold text-on-surface"
                          : "border border-transparent font-medium text-on-surface-variant hover:bg-surface"
                      }`}
                      key={categoryName}
                      onClick={() => setSelectedCategoryFilter(normalizedCategoryFilter)}
                      type="button"
                    >
                      {categoryName}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center">
                <div className={`flex items-center gap-3 rounded-lg border px-4 py-2.5 ${statusFilterToneClass}`}>
                  <span className="material-symbols-outlined text-on-surface-variant text-base">filter_list</span>
                  <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-on-surface-variant">Status</span>
                  <div className="relative min-w-[170px]">
                    <select
                      className="w-full appearance-none bg-transparent border-none pr-8 text-sm font-semibold text-on-surface focus:outline-none focus:ring-0"
                      onChange={(event) => setSelectedStatusFilter(event.target.value)}
                      value={selectedStatusFilter}
                    >
                      <option value="all">All</option>
                      <option value="in stock">In Stock</option>
                      <option value="low stock">Low Stock</option>
                      <option value="out of stock">Out of Stock</option>
                    </select>
                    <span className="material-symbols-outlined pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 text-on-surface-variant text-base">
                      expand_more
                    </span>
                  </div>
                </div>
              </div>
            </div>
            {categoriesError ? (
              <p className="px-6 pb-2 text-xs font-semibold text-error">{categoriesError}</p>
            ) : null}
            {inventoryActionError ? (
              <p className="px-6 pb-2 text-xs font-semibold text-error">{inventoryActionError}</p>
            ) : null}
            {inventorySyncNotice ? (
              <p className="px-6 pb-2 text-xs font-semibold text-on-surface-variant">{inventorySyncNotice}</p>
            ) : null}

            <div className="overflow-x-auto rounded-lg border border-outline-variant bg-surface-container-lowest">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-inverse-surface text-on-tertiary">
                    <th className="px-8 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Item ID</th>
                    <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Name</th>
                    <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Category</th>
                    <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Current Stock</th>
                    <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Expiration Date</th>
                    <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Unit</th>
                    <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Status</th>
                    <th className="px-8 py-5 text-right text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/5">
                  {inventoryLoading ? (
                    <tr>
                      <td className="px-8 py-8 text-sm text-on-surface-variant" colSpan={8}>
                        Loading inventory...
                      </td>
                    </tr>
                  ) : displayedInventoryRows.length === 0 ? (
                    <tr>
                      <td className="px-8 py-8 text-sm text-on-surface-variant" colSpan={8}>
                        <div className="space-y-3">
                          <p className={inventoryError ? "font-semibold text-error" : "font-semibold text-on-surface-variant"}>
                            {inventoryError ||
                              (selectedStatusFilter === "all" && selectedCategoryFilter === "all" && !searchTerm.trim()
                                ? "No inventory records found."
                                : "No inventory records found for the selected filters/search.")}
                          </p>
                          {inventoryError ? (
                            <div className="text-xs text-on-surface-variant/70 bg-error/5 p-3 rounded-lg">
                              <p><strong>Troubleshooting:</strong></p>
                              <ul className="list-disc list-inside mt-2 space-y-1">
                                <li>Check your Supabase dashboard for the inventory_items table</li>
                                <li>Verify the inventory_items table has readable records</li>
                                <li>Check browser console (F12) for detailed error logs</li>
                                <li>Ensure RLS policies allow SELECT on the table</li>
                                <li>Verify .env file has VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY</li>
                              </ul>
                            </div>
                          ) : (
                            <p className="text-xs text-on-surface-variant/70">
                              Add stock records in Supabase inventory_items table, then refresh this page.
                            </p>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    displayedInventoryRows.map((row, index) => (
                      <tr className={`group bg-surface-container-lowest transition-colors hover:bg-surface ${row.rowClass ?? ""}`} key={`${row.sku}-${index}`}>
                        <td className="px-8 py-6">
                          <span className={`font-headline font-bold text-on-surface ${row.skuClass ?? ""}`}>{row.sku}</span>
                        </td>
                        <td className="px-6 py-6 text-sm font-medium">
                          <span className={`${row.nameClass ?? ""}`}>{row.itemName}</span>
                        </td>
                        <td className="px-6 py-6 text-sm font-medium">{row.category}</td>
                        <td className="px-6 py-6">
                          <div className="flex items-center gap-3">
                            <span className={`font-headline font-bold text-lg ${row.stockTextClass ?? ""}`}>{row.stock}</span>
                            <div className="h-1 w-16 overflow-hidden rounded-full bg-surface-container">
                              <div
                                className={`h-full ${row.stockBarClass ?? "bg-tertiary"}`}
                                style={{ width: `${Math.max(0, Math.min(100, row.stockBarPercent))}%` }}
                              ></div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-6 text-sm font-semibold text-on-surface-variant">{row.expirationDateLabel}</td>
                        <td className="px-6 py-6 text-sm text-on-surface-variant italic">{row.unit}</td>
                        <td className="px-6 py-6">
                          <span className={`px-3 py-1 text-[10px] font-bold uppercase rounded-full ${row.statusClass}`}>{row.status}</span>
                        </td>
                        <td className="px-8 py-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              className={`rounded-lg border border-outline-variant bg-surface-container px-4 py-2 text-xs font-bold text-on-surface transition-colors hover:bg-surface-container-high ${
                                row.actionClass ?? ""
                              }`}
                              disabled={deletingRowKey === buildInventoryRowDeleteKey(row)}
                              onClick={() => setInventoryUpdateItem(row)}
                              type="button"
                            >
                              ADJUST
                            </button>
                            <button
                              className="rounded-lg bg-error px-4 py-2 text-xs font-bold text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                              disabled={deletingRowKey === buildInventoryRowDeleteKey(row)}
                              onClick={() => {
                                void handleDeleteInventoryRow(row);
                              }}
                              type="button"
                            >
                              {deletingRowKey === buildInventoryRowDeleteKey(row) ? "DELETING..." : "DELETE"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {filteredInventoryRows.length > 0 && !inventoryLoading && (
              <div className="mt-6 flex items-center justify-between px-6 py-4 bg-surface-container-low rounded-[2rem]">
                <button
                  onClick={handlePrevPage}
                  disabled={currentPage === 1}
                  className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold transition-all ${
                    currentPage === 1
                      ? "bg-surface-container text-on-surface-variant/50 cursor-not-allowed"
                      : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                  }`}
                  type="button"
                >
                  <span className="material-symbols-outlined text-lg">arrow_back</span>
                  Back
                </button>

                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-on-surface-variant">Page</span>
                  <span className="px-4 py-2 bg-primary-container/30 text-primary rounded-full text-sm font-bold min-w-fit">
                    {currentPage} of {totalPages}
                  </span>
                </div>

                <button
                  onClick={handleNextPage}
                  disabled={currentPage === totalPages}
                  className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-semibold transition-all ${
                    currentPage === totalPages
                      ? "bg-surface-container text-on-surface-variant/50 cursor-not-allowed"
                      : "bg-error text-white hover:opacity-90"
                  }`}
                  type="button"
                >
                  Next
                  <span className="material-symbols-outlined text-lg">arrow_forward</span>
                </button>
              </div>
            )}
          </section>

          <div className="grid grid-cols-12 gap-8 mt-10">
            <div className="col-span-12 lg:col-span-5 flex flex-col gap-6">
              <button
                className="group flex items-center justify-between rounded-lg border border-outline-variant bg-surface-container-lowest p-6 transition-colors duration-300 hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isExportingWeeklyPdf || inventoryRows.length === 0}
                onClick={handleExportWeeklyPdf}
                type="button"
              >
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Stock Reports</p>
                  <p className="mt-1 text-xl font-headline font-bold text-on-surface">
                    {isExportingWeeklyPdf ? "EXPORTING WEEKLY PDF..." : "DOWNLOAD WEEKLY PDF"}
                  </p>
                </div>
                <span className="material-symbols-outlined text-4xl text-error transition-transform group-hover:translate-x-1">
                  download
                </span>
              </button>
            </div>
          </div>
        </div>
      </main>

      {isInventoryAddOpen ? (
        <InventoryAdd
          onAddToStock={handleInventoryStockAdded}
          onClose={() => setIsInventoryAddOpen(false)}
        />
      ) : null}

      {inventoryUpdateItem ? (
        <InventoryUpdate
          item={inventoryUpdateItem}
          onClose={() => setInventoryUpdateItem(null)}
          onDiscard={() => setInventoryUpdateItem(null)}
          onSave={handleInventoryRowUpdated}
        />
      ) : null}
    </div>
  );
}

export default Eventory;
