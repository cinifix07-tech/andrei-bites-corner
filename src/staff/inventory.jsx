import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchInventoryItems, fetchSupplierOptions, updateInventoryStockItem } from "../createClient.js";
import "../staff/staff.css";
import CashierSidebar from "../staff/Sidebar.jsx";
import InventoryAdd from "../staff/add-item.jsx";

const footerCards = [
  {
    title: "Automated Restock",
    description:
      "Smart replenishment is currently managing high-velocity items based on projected demand.",
    button: "Configure Rules",
    buttonClass: "bg-white text-black",
    glowClass: "bg-primary-container/10 group-hover:bg-primary-container/20",
  },
  {
    title: "Supplier Network",
    description:
      "Keep supplier lead times aligned with your stock thresholds to prevent low-stock events.",
    button: "View Suppliers",
    buttonClass: "bg-tertiary-container text-white",
    glowClass: "bg-tertiary-container/10 group-hover:bg-tertiary-container/20",
  },
];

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

function readFirstDisplayText(...values) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }

    if (typeof value === "number" && Number.isFinite(value)) {
      return String(value);
    }
  }

  return "";
}

const LOW_STOCK_ALERT_MAX = 10;
const INVENTORY_PAGE_SIZE = 5;

function resolveStatus(stockValue, minStockValue) {
  if (stockValue <= 0) {
    return {
      key: "out",
      label: "Out of Stock",
      statusClass: "bg-error-container/20 text-error",
      statusDotClass: "bg-error",
      stockClass: "text-error",
    };
  }

  if (stockValue <= LOW_STOCK_ALERT_MAX || (minStockValue > 0 && stockValue <= minStockValue)) {
    return {
      key: "low",
      label: "Low Stock",
      statusClass: "bg-primary-container/20 text-primary",
      statusDotClass: "bg-primary",
      stockClass: "text-primary",
    };
  }

  return {
    key: "in",
    label: "In Stock",
    statusClass: "bg-tertiary-container/20 text-tertiary",
    statusDotClass: "bg-tertiary",
    stockClass: "text-on-surface",
  };
}

function resolveIconByCategory(categoryName, statusKey) {
  if (statusKey === "out") {
    return "inventory_2";
  }

  const category = String(categoryName ?? "").toLowerCase();

  if (/(drink|beverage|juice|soda|coffee|tea)/.test(category)) {
    return "local_drink";
  }

  if (/(dessert|ice|sweet|cake)/.test(category)) {
    return "icecream";
  }

  if (/(vegetable|produce|fruit)/.test(category)) {
    return "nutrition";
  }

  if (/(protein|meat|beef|chicken|pork|seafood)/.test(category)) {
    return "lunch_dining";
  }

  if (/(bread|bakery|bun)/.test(category)) {
    return "bakery_dining";
  }

  return "inventory_2";
}

function resolveIconClass(statusKey) {
  if (statusKey === "out") {
    return "text-error";
  }

  if (statusKey === "low") {
    return "text-primary";
  }

  return "text-tertiary";
}

function formatInventoryDate(value) {
  const parsed = new Date(String(value ?? ""));
  if (Number.isNaN(parsed.getTime())) {
    return "--";
  }

  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
}

function resolveStockTrackWidth(stockValue, minStockValue) {
  const safeStock = Math.max(0, Number(stockValue) || 0);
  const baseline = Math.max(1, Number(minStockValue) || 20);
  const ratio = safeStock / baseline;
  const widthPercent = Math.max(8, Math.min(100, Math.round(ratio * 42)));
  return `${widthPercent}%`;
}

function resolveStatusPillClass(statusKey) {
  if (statusKey === "low") {
    return "bg-[#d7cfe6] text-[#4d3a96]";
  }

  if (statusKey === "out") {
    return "bg-[#f8d7da] text-[#b42318]";
  }

  return "bg-[#ded1ad] text-[#6d5710]";
}

function resolveStockBarClass(statusKey) {
  if (statusKey === "low") {
    return "bg-[#6a57a5]";
  }

  if (statusKey === "out") {
    return "bg-[#d92d20]";
  }

  return "bg-[#8d6e00]";
}

function normalizeSupplierStatus(rawSupplier) {
  const normalizedStatus = readFirstText(rawSupplier?.status, rawSupplier?.supplier_status).toLowerCase();

  if (/(active|enabled|available|approved)/.test(normalizedStatus)) {
    return {
      label: "Active",
      className: "bg-tertiary-container/20 text-tertiary",
    };
  }

  if (/(inactive|disabled|blocked|paused)/.test(normalizedStatus)) {
    return {
      label: "Inactive",
      className: "bg-error-container/20 text-error",
    };
  }

  if (typeof rawSupplier?.active === "boolean") {
    return rawSupplier.active
      ? {
          label: "Active",
          className: "bg-tertiary-container/20 text-tertiary",
        }
      : {
          label: "Inactive",
          className: "bg-error-container/20 text-error",
        };
  }

  return {
    label: "Unspecified",
    className: "bg-surface-container-highest text-on-surface-variant",
  };
}

function normalizeSupplierRow(supplier, index) {
  const rawSupplier = supplier?.raw ?? supplier ?? {};
  const normalizedStatus = normalizeSupplierStatus(rawSupplier);

  return {
    id:
      readFirstText(
        String(supplier?.id ?? ""),
        String(rawSupplier?.supplier_id ?? ""),
        String(rawSupplier?.suppliers_id ?? ""),
        String(rawSupplier?.id ?? ""),
        String(rawSupplier?.vendor_id ?? ""),
      ) || `supplier-${index + 1}`,
    name:
      readFirstText(
        supplier?.name,
        rawSupplier?.supplier_name,
        rawSupplier?.suppliers_name,
        rawSupplier?.name,
        rawSupplier?.company_name,
        rawSupplier?.business_name,
        rawSupplier?.vendor_name,
      ) || `Supplier ${index + 1}`,
    contactPerson:
      readFirstText(
        rawSupplier?.liaison_name,
        rawSupplier?.contact_person,
        rawSupplier?.liaison,
        rawSupplier?.full_name,
        rawSupplier?.representative_name,
      ) || "Unassigned",
    email:
      readFirstText(
        rawSupplier?.email,
        rawSupplier?.contact_email,
        rawSupplier?.supplier_email,
      ) || "No email",
    phone:
      readFirstDisplayText(
        rawSupplier?.phone,
        rawSupplier?.phone_number,
        rawSupplier?.phone_no,
        rawSupplier?.contact_number,
        rawSupplier?.contact_no,
        rawSupplier?.contact_phone,
        rawSupplier?.contactphone,
        rawSupplier?.supplier_phone,
        rawSupplier?.supplier_contact,
        rawSupplier?.telephone,
        rawSupplier?.tel,
        rawSupplier?.mobile,
        rawSupplier?.mobile_number,
        rawSupplier?.number,
        rawSupplier?.contact,
      ) || "No phone",
    category:
      readFirstText(
        rawSupplier?.category,
        rawSupplier?.category_name,
        rawSupplier?.product_category,
        rawSupplier?.item_category,
        rawSupplier?.type,
      ) || "General",
    status: normalizedStatus,
  };
}

function normalizeInventoryItem(row, index) {
  const stockValue = Math.max(
    0,
    parseNumber(
      row?.current_stock ??
        row?.stock ??
        row?.quantity ??
        row?.qty ??
        row?.stock_in ??
        row?.available_stock ??
        row?.on_hand,
    ),
  );

  const minStockValue = Math.max(
    0,
    parseNumber(
      row?.min_stock ??
        row?.minimum_stock ??
        row?.minimum_quantity ??
        row?.min_quantity ??
        row?.reorder_level ??
        row?.threshold ??
        0,
    ),
  );

  const priceValue = Math.max(
    0,
    parseNumber(
      row?.item_price ??
        row?.price ??
        row?.unit_price ??
        row?.selling_price ??
        row?.cost_price ??
        row?.amount ??
        0,
    ),
  );

  const name =
    readFirstText(
      row?.item_name,
      row?.name,
      row?.product_name,
      row?.menu_name,
      row?.title,
      row?.label,
    ) || `Item ${index + 1}`;

  const sku =
    readFirstText(
      row?.sku,
      row?.item_code,
      row?.product_code,
      row?.code,
      row?.barcode,
      String(row?.item_id ?? ""),
      String(row?.id ?? ""),
    ) || `SKU-${index + 1}`;

  const category =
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
    ) || "Uncategorized";

  const supplier =
    readFirstText(
      row?.supplier_name,
      row?.vendor_name,
      row?.supplier?.supplier_name,
      row?.supplier?.name,
      row?.suppliers?.supplier_name,
      row?.suppliers?.name,
      row?.Supplier?.supplier_name,
      row?.Supplier?.name,
      row?.vendor?.vendor_name,
      row?.vendor?.name,
      row?.vendors?.vendor_name,
      row?.vendors?.name,
      row?.Vendors?.vendor_name,
      row?.Vendors?.name,
    ) || "Unassigned";

  const unitLabel =
    readFirstText(
      row?.unit,
      row?.units,
      row?.uom,
      row?.measure_unit,
      row?.measurement_unit,
    ) || "Units";

  const expirationDate =
    readFirstText(
      row?.expiration_date,
      row?.expiry_date,
      row?.expires_at,
      row?.expirationDate,
      row?.expiryDate,
      row?.best_before,
      row?.arrival_date,
      row?.arrivalDate,
    ) || "";

  const status = resolveStatus(stockValue, minStockValue);
  const icon = resolveIconByCategory(category, status.key);

  return {
    rowId: row?.id ?? row?.inventory_id ?? row?.inventoryId ?? null,
    itemIdentifier:
      row?.item_id ??
      row?.product_id ??
      row?.menu_id ??
      row?.sku ??
      row?.code ??
      row?.id ??
      row?.inventory_id ??
      null,
    id:
      readFirstText(
        String(row?.item_id ?? ""),
        String(row?.id ?? ""),
        String(row?.product_id ?? ""),
        String(row?.menu_id ?? ""),
        sku,
      ) || `item-${index + 1}`,
    icon,
    iconClass: resolveIconClass(status.key),
    name,
    sku,
    category,
    supplier,
    unitLabel,
    expirationDate,
    stockValue,
    minStockValue,
    priceValue,
    status,
  };
}

function CashiersInventory({
  onNavigateDashboard,
  onNavigateOrders,
  onNavigateKitchen,
  onNavigateInventory,
  onOpenAddItem,
  onOpenSettings,
  onLogout,
  onClockOut,
}) {
  const [rawItems, setRawItems] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [inventoryError, setInventoryError] = useState("");
  const [lastSyncLabel, setLastSyncLabel] = useState("Never");
  const [activeStockFilter, setActiveStockFilter] = useState("all");
  const [inventoryPage, setInventoryPage] = useState(1);
  const [selectedAdjustRow, setSelectedAdjustRow] = useState(null);
  const [adjustStockValue, setAdjustStockValue] = useState("0");
  const [isSavingAdjust, setIsSavingAdjust] = useState(false);
  const [adjustError, setAdjustError] = useState("");
  const [isSuppliersModalOpen, setIsSuppliersModalOpen] = useState(false);
  const [supplierRows, setSupplierRows] = useState([]);
  const [suppliersSearchTerm, setSuppliersSearchTerm] = useState("");
  const [suppliersError, setSuppliersError] = useState("");
  const [isLoadingSuppliers, setIsLoadingSuppliers] = useState(false);
  const [suppliersSyncLabel, setSuppliersSyncLabel] = useState("Never");
  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState(false);

  const loadInventory = useCallback(async () => {
    setIsLoading(true);
    setInventoryError("");

    try {
      const { items, error } = await fetchInventoryItems({
        preferredTableName: "inventory_items",
        strictTable: true,
        fallbackToMenu: false,
      });

      if (error) {
        setRawItems([]);
        setInventoryError(error.message || "Unable to load items from Supabase.");
        return;
      }

      setRawItems(Array.isArray(items) ? items : []);
      setLastSyncLabel(
        new Date().toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        }),
      );
    } catch (error) {
      setRawItems([]);
      setInventoryError(error?.message || "Unable to load items from Supabase.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  const inventoryRows = useMemo(
    () => (Array.isArray(rawItems) ? rawItems : []).map((row, index) => normalizeInventoryItem(row, index)),
    [rawItems],
  );

  const filteredInventoryRows = useMemo(() => {
    const normalizedSearchTerm = searchTerm.trim().toLowerCase();

    return inventoryRows.filter((row) => {
      if (activeStockFilter !== "all" && row.status.key !== activeStockFilter) {
        return false;
      }

      if (!normalizedSearchTerm) {
        return true;
      }

      const searchableText = [row.name, row.sku, row.category, row.supplier, row.status.label]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(normalizedSearchTerm);
    });
  }, [activeStockFilter, inventoryRows, searchTerm]);
  const totalFilteredInventoryRows = filteredInventoryRows.length;
  const totalInventoryPages = Math.max(1, Math.ceil(totalFilteredInventoryRows / INVENTORY_PAGE_SIZE));
  const safeInventoryPage = Math.min(inventoryPage, totalInventoryPages);
  const pageStartIndex = totalFilteredInventoryRows > 0 ? (safeInventoryPage - 1) * INVENTORY_PAGE_SIZE : 0;
  const pageEndIndex = Math.min(totalFilteredInventoryRows, pageStartIndex + INVENTORY_PAGE_SIZE);
  const paginatedInventoryRows = filteredInventoryRows.slice(pageStartIndex, pageEndIndex);
  const hasPreviousInventoryPage = safeInventoryPage > 1;
  const hasNextInventoryPage = safeInventoryPage < totalInventoryPages;

  useEffect(() => {
    setInventoryPage(1);
  }, [activeStockFilter, searchTerm]);

  useEffect(() => {
    if (inventoryPage > totalInventoryPages) {
      setInventoryPage(totalInventoryPages);
    }
  }, [inventoryPage, totalInventoryPages]);

  const summaryCards = useMemo(() => {
    const totalItems = inventoryRows.length;
    const lowStockCount = inventoryRows.filter((row) => row.status.key === "low").length;
    const outOfStockCount = inventoryRows.filter((row) => row.status.key === "out").length;
    const inStockCount = inventoryRows.filter((row) => row.status.key === "in").length;

    return [
      {
        key: "all",
        label: "Total Items",
        value: String(totalItems),
        border: "border-tertiary",
        valueClass: "text-on-surface",
      },
      {
        key: "low",
        label: "Low Stock",
        value: String(lowStockCount).padStart(2, "0"),
        border: "border-primary",
        valueClass: "text-primary",
      },
      {
        key: "out",
        label: "Out of Stock",
        value: String(outOfStockCount).padStart(2, "0"),
        border: "border-error",
        valueClass: "text-error",
      },
      {
        key: "in",
        label: "In Stock",
        value: String(inStockCount).padStart(2, "0"),
        border: "border-tertiary",
        valueClass: "text-tertiary",
      },
    
    ];
  }, [inventoryRows]);

  const isAdjustModalOpen = Boolean(selectedAdjustRow);
  const parsedAdjustStockValue = Math.max(0, parseNumber(adjustStockValue));
  const adjustPreviewStatus = useMemo(
    () =>
      resolveStatus(
        parsedAdjustStockValue,
        Number(selectedAdjustRow?.minStockValue) || 0,
      ),
    [parsedAdjustStockValue, selectedAdjustRow?.minStockValue],
  );

  const handleOpenAdjustModal = (row) => {
    setSelectedAdjustRow(row);
    setAdjustStockValue(String(Math.max(0, Number(row?.stockValue) || 0)));
    setAdjustError("");
  };

  const handleCloseAdjustModal = () => {
    if (isSavingAdjust) {
      return;
    }

    setSelectedAdjustRow(null);
    setAdjustStockValue("0");
    setAdjustError("");
  };

  const incrementAdjustStock = () => {
    setAdjustStockValue((current) => String(Math.max(0, parseNumber(current)) + 1));
  };

  const decrementAdjustStock = () => {
    setAdjustStockValue((current) => String(Math.max(0, Math.max(0, parseNumber(current)) - 1)));
  };

  const handleSubmitAdjustStock = async (event) => {
    event.preventDefault();

    if (!selectedAdjustRow) {
      return;
    }

    const normalizedStockValue = Math.max(0, parseNumber(adjustStockValue));
    setIsSavingAdjust(true);
    setAdjustError("");

    try {
      const { error } = await updateInventoryStockItem(
        selectedAdjustRow.itemIdentifier ?? selectedAdjustRow.id,
        {
          rowId: selectedAdjustRow.rowId ?? null,
          itemName: selectedAdjustRow.name,
          quantity: normalizedStockValue,
          categoryName: selectedAdjustRow.category,
          status: resolveStatus(normalizedStockValue, selectedAdjustRow.minStockValue).label,
          targetTable: "inventory_items",
        },
      );

      if (error) {
        setAdjustError(error.message || "Unable to update inventory stock.");
        return;
      }

      handleCloseAdjustModal();
      await loadInventory();
    } catch (error) {
      setAdjustError(error?.message || "Unable to update inventory stock.");
    } finally {
      setIsSavingAdjust(false);
    }
  };

  const loadSuppliers = useCallback(async () => {
    setIsLoadingSuppliers(true);
    setSuppliersError("");

    try {
      const { suppliers, error } = await fetchSupplierOptions();

      if (error) {
        setSupplierRows([]);
        setSuppliersError(error.message || "Unable to load suppliers from Supabase.");
        return;
      }

      const normalizedSuppliers = (Array.isArray(suppliers) ? suppliers : []).map((supplier, index) =>
        normalizeSupplierRow(supplier, index),
      );

      setSupplierRows(normalizedSuppliers);
      setSuppliersSyncLabel(
        new Date().toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        }),
      );
    } catch (error) {
      setSupplierRows([]);
      setSuppliersError(error?.message || "Unable to load suppliers from Supabase.");
    } finally {
      setIsLoadingSuppliers(false);
    }
  }, []);

  const handleOpenSuppliersModal = useCallback(() => {
    setIsSuppliersModalOpen(true);
    setSuppliersSearchTerm("");
    void loadSuppliers();
  }, [loadSuppliers]);

  const handleCloseSuppliersModal = useCallback(() => {
    if (isLoadingSuppliers) {
      return;
    }

    setIsSuppliersModalOpen(false);
    setSuppliersSearchTerm("");
  }, [isLoadingSuppliers]);

  const filteredSupplierRows = useMemo(() => {
    const normalizedSearch = suppliersSearchTerm.trim().toLowerCase();

    if (!normalizedSearch) {
      return supplierRows;
    }

    return supplierRows.filter((supplier) => {
      const searchableText = [
        supplier.name,
        supplier.contactPerson,
        supplier.email,
        supplier.phone,
        supplier.category,
        supplier.status.label,
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(normalizedSearch);
    });
  }, [supplierRows, suppliersSearchTerm]);

  const handleOpenAddItemModal = useCallback(() => {
    setIsAddItemModalOpen(true);
  }, []);

  const handleCloseAddItemModal = useCallback(() => {
    setIsAddItemModalOpen(false);
  }, []);

  const handleAddItemSuccess = useCallback(async () => {
    setIsAddItemModalOpen(false);
    await loadInventory();
  }, [loadInventory]);

  return (
    <div className="cashier-shell flex min-h-screen overflow-hidden bg-background text-on-surface">
      <CashierSidebar
        active="inventory"
        onClockOut={() => (onClockOut ?? onLogout)?.()}
        onNavigateDashboard={onNavigateDashboard}
        onNavigateInventory={onNavigateInventory}
        onNavigateKitchen={onNavigateKitchen}
        onNavigateOrders={onNavigateOrders}
        onOpenSettings={onOpenSettings}
      />

      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden pb-24 lg:ml-72 lg:pb-0">
        <header className="z-10 flex h-auto flex-col gap-3 border-b border-outline-variant/10 bg-surface/50 px-4 py-3 backdrop-blur-md sm:px-6 sm:py-4 lg:h-20 lg:flex-row lg:items-center lg:justify-between lg:px-8 lg:py-0">
          <div className="flex w-full items-center rounded-full border border-outline-variant/10 bg-surface-container-lowest px-4 py-2 transition-all focus-within:border-primary/50 sm:w-96">
            <span className="material-symbols-outlined mr-3 text-on-surface-variant">search</span>
            <input
              className="w-full border-none bg-transparent text-sm placeholder:text-on-surface-variant/50 focus:ring-0"
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search item name, SKU, category, supplier..."
              type="text"
              value={searchTerm}
            />
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <p className="hidden text-xs uppercase tracking-wide text-on-surface-variant sm:block">
              Last sync: {lastSyncLabel}
            </p>
            <button
              className="flex items-center gap-2 rounded-xl bg-surface-container-high px-4 py-2 text-xs font-bold uppercase tracking-wide text-on-surface transition-colors hover:bg-surface-container-highest"
              onClick={() => void loadInventory()}
              type="button"
            >
              <span className="material-symbols-outlined text-base">refresh</span>
              Refresh
            </button>
            <button
              className="hidden items-center justify-center gap-2 rounded-xl bg-primary-container px-4 py-2 text-xs font-bold uppercase tracking-wide text-white sm:flex"
              onClick={handleOpenAddItemModal}
              type="button"
            >
              <span className="material-symbols-outlined text-base">add</span>
              Add Item
            </button>
          </div>
        </header>

        <div className="custom-scrollbar flex-1 space-y-8 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-6 xl:grid-cols-4">
            {summaryCards.map((card) => (
              <button
                className={`col-span-1 rounded-xl border-l-4 p-6 text-left transition-all ${
                  activeStockFilter === card.key
                    ? `bg-surface-container-highest ring-1 ring-primary/40 ${card.border}`
                    : `bg-surface-container hover:bg-surface-container-high ${card.border}`
                }`}
                key={card.key}
                onClick={() => setActiveStockFilter((current) => (current === card.key ? "all" : card.key))}
                type="button"
              >
                <p className="mb-1 font-label text-sm uppercase tracking-widest text-on-surface-variant">
                  {card.label}
                </p>
                <h2 className={`font-headline text-4xl font-black ${card.valueClass}`}>{card.value}</h2>
              </button>
            ))}
          </div>

          <div className="overflow-hidden rounded-2xl border border-outline-variant/10 bg-surface-container">
            <div className="flex flex-col items-start justify-between gap-3 border-b border-outline-variant/10 bg-surface-container-high/30 p-4 sm:p-6 lg:flex-row lg:items-center">
              <h3 className="font-headline text-xl font-bold uppercase tracking-tight">Current Inventory</h3>
            </div>

            <div className="hidden overflow-x-auto overflow-y-hidden touch-pan-x [scrollbar-width:thin] md:block">
              <table className="w-full min-w-[1040px] border-collapse text-left md:table-fixed">
                <thead>
                  <tr className="bg-[#312f36] font-label text-xs uppercase tracking-[0.14em] text-white">
                    <th className="w-[9%] px-6 py-5 font-bold">Item ID</th>
                    <th className="w-[15%] px-6 py-5 font-bold">Name</th>
                    <th className="w-[15%] px-6 py-5 font-bold">Category</th>
                    <th className="w-[15%] px-6 py-5 font-bold">Current Stock</th>
                    <th className="w-[8%] px-6 py-5 font-bold">Unit</th>
                    <th className="w-[15%] px-6 py-5 font-bold">Expiration Date</th>
                    <th className="w-[11%] px-6 py-5 font-bold">Status</th>
                    <th className="w-[12%] px-6 py-5 text-center font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/20 bg-[#ece8ef]">
                  {isLoading ? (
                    <tr>
                      <td className="px-6 py-8 text-sm text-on-surface-variant" colSpan={8}>
                        Loading items from Supabase...
                      </td>
                    </tr>
                  ) : null}

                  {!isLoading && inventoryError ? (
                    <tr>
                      <td className="px-6 py-8" colSpan={8}>
                        <div className="flex items-center justify-between gap-4">
                          <p className="text-sm text-error">{inventoryError}</p>
                          <button
                            className="rounded-lg bg-surface-container-highest px-4 py-2 text-xs font-bold uppercase tracking-widest text-on-surface"
                            onClick={() => void loadInventory()}
                            type="button"
                          >
                            Retry
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : null}

                  {!isLoading && !inventoryError && filteredInventoryRows.length === 0 ? (
                    <tr>
                      <td className="px-6 py-8 text-sm text-on-surface-variant" colSpan={8}>
                        No inventory items found for your search.
                      </td>
                    </tr>
                  ) : null}

                  {!isLoading && !inventoryError
                    ? paginatedInventoryRows.map((row) => (
                        <tr className="group align-top transition-colors hover:bg-black/[0.03]" key={row.id}>
                          <td className="px-6 py-8">
                            <p className="font-headline text-lg font-black leading-none text-[#111827] xl:text-2xl">{row.id}</p>
                          </td>
                          <td className="px-6 py-8">
                            <p className="font-headline break-words text-base font-black leading-tight text-[#0f172a] xl:text-xl">
                              {row.name}
                            </p>
                            <p className="mt-2 text-xs uppercase tracking-wider text-[#6b7280]">SKU: {row.sku}</p>
                          </td>
                          <td className="px-6 py-8">
                            <p className="break-words text-base font-extrabold leading-tight text-[#0f172a] xl:text-xl">{row.category}</p>
                          </td>
                          <td className="px-6 py-8">
                            <div className="flex items-center gap-4">
                              <p className={`font-headline text-lg font-black leading-none xl:text-2xl ${row.status.stockClass}`}>
                                {row.stockValue.toLocaleString()}
                              </p>
                              <div className="h-2 w-24 rounded-full bg-[#d9d4df]">
                                <div
                                  className={`h-2 rounded-full ${resolveStockBarClass(row.status.key)}`}
                                  style={{ width: resolveStockTrackWidth(row.stockValue, row.minStockValue) }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-8">
                            <p className="text-base font-semibold italic text-[#334155] xl:text-lg">{row.unitLabel}</p>
                          </td>
                          <td className="px-6 py-8">
                            <p className="text-base font-semibold leading-tight text-[#1f2f46] xl:text-lg">
                              {formatInventoryDate(row.expirationDate)}
                            </p>
                          </td>
                          <td className="px-6 py-8">
                            <span
                              className={`inline-flex rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wider xl:text-xs ${resolveStatusPillClass(row.status.key)}`}
                            >
                              {row.status.label}
                            </span>
                          </td>
                          <td className="px-6 py-8">
                            <div className="flex flex-wrap items-center justify-center gap-2">
                              <button
                                className="whitespace-nowrap rounded-2xl bg-[#5c43a1] px-4 py-2 text-xs font-black uppercase tracking-wider text-white shadow-sm transition-colors hover:bg-[#51398f] xl:px-5 xl:py-2.5 xl:text-sm"
                                onClick={() => handleOpenAdjustModal(row)}
                                type="button"
                              >
                                Adjust
                              </button>
                              <button
                                className="whitespace-nowrap rounded-2xl border border-[#d92d20] px-4 py-2 text-xs font-black uppercase tracking-wider text-[#d92d20] transition-colors hover:bg-[#fff1f1] xl:px-5 xl:py-2.5 xl:text-sm"
                                type="button"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    : null}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 p-4 md:hidden">
              {isLoading ? (
                <div className="rounded-xl border border-outline-variant/10 bg-surface-container p-4 text-sm text-on-surface-variant">
                  Loading items from Supabase...
                </div>
              ) : null}

              {!isLoading && inventoryError ? (
                <div className="rounded-xl border border-outline-variant/10 bg-surface-container p-4">
                  <p className="mb-3 text-sm text-error">{inventoryError}</p>
                  <button
                    className="rounded-lg bg-surface-container-highest px-4 py-2 text-xs font-bold uppercase tracking-widest text-on-surface"
                    onClick={() => void loadInventory()}
                    type="button"
                  >
                    Retry
                  </button>
                </div>
              ) : null}

              {!isLoading && !inventoryError && filteredInventoryRows.length === 0 ? (
                <div className="rounded-xl border border-outline-variant/10 bg-surface-container p-4 text-sm text-on-surface-variant">
                  No inventory items found for your search.
                </div>
              ) : null}

              {!isLoading && !inventoryError
                ? paginatedInventoryRows.map((row) => (
                    <article className="rounded-xl border border-outline-variant/10 bg-surface-container p-4" key={`mobile-${row.id}`}>
                      <div className="mb-3 flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-container-highest">
                            <span className={`material-symbols-outlined ${row.iconClass}`}>{row.icon}</span>
                          </div>
                          <div>
                            <p className="font-headline text-base font-bold text-on-surface">{row.name}</p>
                            <p className="text-[10px] text-on-surface-variant">SKU: {row.sku}</p>
                          </div>
                        </div>
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase ${resolveStatusPillClass(row.status.key)}`}
                        >
                          {row.status.label}
                        </span>
                      </div>

                      <div className="rounded-lg bg-surface-container-high/50 p-3">
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <span className="inline-block max-w-full truncate rounded-full bg-surface-container-highest px-3 py-1 text-xs font-medium">
                            {row.category}
                          </span>
                          <div className="flex items-center gap-2">
                            <p className={`font-headline text-lg font-bold ${row.status.stockClass}`}>
                              {row.stockValue.toLocaleString()}
                            </p>
                            <div className="h-1.5 w-14 rounded-full bg-[#d9d4df]">
                              <div
                                className={`h-1.5 rounded-full ${resolveStockBarClass(row.status.key)}`}
                                style={{ width: resolveStockTrackWidth(row.stockValue, row.minStockValue) }}
                              />
                            </div>
                          </div>
                        </div>
                        <p className="text-[10px] uppercase tracking-widest text-on-surface-variant">
                          Min: {row.minStockValue.toLocaleString()} units
                        </p>
                        <p className="mt-1 text-[10px] uppercase tracking-widest text-on-surface-variant">
                          {row.unitLabel} - {formatInventoryDate(row.expirationDate)}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <button
                          className="w-full rounded-lg bg-[#5c43a1] px-4 py-2.5 text-xs font-black uppercase tracking-widest text-white transition-colors hover:bg-[#51398f]"
                          onClick={() => handleOpenAdjustModal(row)}
                          type="button"
                        >
                          Adjust
                        </button>
                        <button
                          className="w-full rounded-lg border border-[#d92d20] px-4 py-2.5 text-xs font-black uppercase tracking-widest text-[#d92d20] transition-colors hover:bg-[#fff1f1]"
                          type="button"
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))
                : null}
            </div>

            <div className="flex flex-col gap-3 bg-surface-container-lowest/50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <p className="text-center font-label text-sm text-on-surface-variant sm:text-left">
                Showing <span className="font-semibold text-on-surface">{totalFilteredInventoryRows === 0 ? 0 : pageStartIndex + 1}</span>
                -<span className="font-semibold text-on-surface">{pageEndIndex}</span> of{" "}
                <span className="font-semibold text-on-surface">{totalFilteredInventoryRows}</span> items
              </p>
              <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-4">
                <p className="text-xs uppercase tracking-widest text-on-surface-variant">
                  Page {safeInventoryPage} of {totalInventoryPages}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    className="rounded-lg border border-outline-variant/20 bg-surface-container px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={!hasPreviousInventoryPage || isLoading}
                    onClick={() => setInventoryPage((current) => Math.max(1, current - 1))}
                    type="button"
                  >
                    Previous
                  </button>
                  <button
                    className="rounded-lg border border-outline-variant/20 bg-surface-container px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={!hasNextInventoryPage || isLoading}
                    onClick={() => setInventoryPage((current) => Math.min(totalInventoryPages, current + 1))}
                    type="button"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
            {footerCards.map((card) => (
              <div className="group relative overflow-hidden rounded-3xl bg-surface-container-low p-8" key={card.title}>
                <div
                  className={`absolute -bottom-12 -right-12 h-48 w-48 rounded-full blur-3xl transition-all duration-700 ${card.glowClass}`}
                />
                <div className="relative z-10">
                  <h4 className="font-headline mb-2 text-2xl font-bold">{card.title}</h4>
                  <p className="mb-6 max-w-sm text-sm text-on-surface-variant">{card.description}</p>
                  <button
                    className={`rounded-full px-8 py-3 text-sm font-bold uppercase tracking-wider transition-transform hover:scale-105 ${card.buttonClass}`}
                    onClick={() => {
                      if (card.title === "Supplier Network") {
                        handleOpenSuppliersModal();
                      }
                    }}
                    type="button"
                  >
                    {card.button}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-tertiary to-secondary opacity-50" />
      </main>

      <button
        className="fixed bottom-20 right-4 z-50 inline-flex items-center gap-2 rounded-full bg-primary-container px-4 py-3 text-xs font-bold uppercase tracking-widest text-white shadow-[0px_12px_24px_rgba(79,55,138,0.35)] transition-transform active:scale-95 sm:hidden"
        onClick={handleOpenAddItemModal}
        type="button"
      >
        <span className="material-symbols-outlined text-base">add</span>
        Add Item
      </button>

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
            className="flex flex-col items-center justify-center rounded-lg px-1 py-2 text-[10px] font-bold uppercase tracking-wide text-on-surface-variant"
            onClick={() => onNavigateKitchen?.()}
            type="button"
          >
            <span className="material-symbols-outlined text-base">restaurant</span>
            Kitchen
          </button>
          <button
            className="flex flex-col items-center justify-center rounded-lg bg-primary-container/20 px-1 py-2 text-[10px] font-bold uppercase tracking-wide text-primary"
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

      {isAdjustModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm sm:p-6 md:p-10"
          onClick={handleCloseAdjustModal}
          role="presentation"
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-[2rem] border border-outline-variant/20 bg-surface-container shadow-[0px_24px_48px_rgba(0,0,0,0.4)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="grid grid-cols-1 md:grid-cols-[1fr_280px]">
              <div className="p-8 md:p-10">
                <header className="mb-8">
                  <h2 className="mb-2 font-headline text-4xl font-extrabold uppercase italic tracking-tight text-on-surface">
                    Adjust Stock
                  </h2>
                  <p className="text-sm text-on-surface-variant">
                    Update the current stock level for this inventory item.
                  </p>
                </header>

                <form className="space-y-8" onSubmit={handleSubmitAdjustStock}>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <label className="ml-1 text-[10px] font-headline font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                        Item Name
                      </label>
                      <input
                        className="w-full rounded-xl border-none bg-surface-container-lowest px-4 py-3.5 text-on-surface shadow-inner focus:ring-1 focus:ring-primary-container"
                        readOnly
                        type="text"
                        value={selectedAdjustRow?.name ?? ""}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="ml-1 text-[10px] font-headline font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                        SKU
                      </label>
                      <input
                        className="w-full rounded-xl border-none bg-surface-container-lowest px-4 py-3.5 text-on-surface shadow-inner focus:ring-1 focus:ring-primary-container"
                        readOnly
                        type="text"
                        value={selectedAdjustRow?.sku ?? ""}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="ml-1 text-[10px] font-headline font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                      Current Stock Level
                    </label>
                    <div className="flex items-center overflow-hidden rounded-xl bg-surface-container-lowest shadow-inner">
                      <button
                        className="px-4 py-3.5 text-on-surface-variant transition-colors hover:text-primary"
                        onClick={decrementAdjustStock}
                        type="button"
                      >
                        <span className="material-symbols-outlined text-lg">remove</span>
                      </button>
                      <input
                        className="flex-1 border-none bg-transparent text-center text-on-surface focus:ring-0"
                        min="0"
                        onChange={(event) => setAdjustStockValue(event.target.value)}
                        step="1"
                        type="number"
                        value={adjustStockValue}
                      />
                      <button
                        className="px-4 py-3.5 text-on-surface-variant transition-colors hover:text-primary"
                        onClick={incrementAdjustStock}
                        type="button"
                      >
                        <span className="material-symbols-outlined text-lg">add</span>
                      </button>
                    </div>
                    <p className="text-[10px] uppercase tracking-widest text-on-surface-variant">
                      Minimum threshold: {selectedAdjustRow?.minStockValue ?? 0} units
                    </p>
                  </div>

                  {adjustError ? (
                    <p className="rounded-lg border border-error/30 bg-error-container/20 px-3 py-2 text-xs text-error">
                      {adjustError}
                    </p>
                  ) : null}

                  <div className="flex flex-col gap-4 pt-2 sm:flex-row">
                    <button
                      className="flex-1 rounded-xl bg-surface-container-highest py-4 font-headline font-bold uppercase tracking-widest text-on-surface-variant transition-all hover:bg-surface-variant"
                      onClick={handleCloseAdjustModal}
                      type="button"
                    >
                      Cancel
                    </button>
                    <button
                      className="kinetic-gradient flex-1 rounded-xl py-4 font-headline font-bold uppercase tracking-[0.15em] text-white shadow-lg shadow-primary-container/20 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                      disabled={isSavingAdjust}
                      type="submit"
                    >
                      {isSavingAdjust ? "Updating..." : "Update Stock"}
                    </button>
                  </div>
                </form>
              </div>

              <aside className="border-t border-outline-variant/10 bg-surface-container-high p-8 md:border-l md:border-t-0">
                <h3 className="mb-4 text-[10px] font-headline font-bold uppercase tracking-[0.2em] text-primary">
                  Status Preview
                </h3>
                <div className="mb-4 rounded-xl bg-surface-container-lowest p-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                    New Status
                  </p>
                  <span
                    className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase ${adjustPreviewStatus.statusClass}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${adjustPreviewStatus.statusDotClass}`} />
                    {adjustPreviewStatus.label}
                  </span>
                </div>
                <div className="rounded-xl bg-surface-container-lowest p-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                    Updated Stock
                  </p>
                  <p className={`mt-2 font-headline text-3xl font-black ${adjustPreviewStatus.stockClass}`}>
                    {parsedAdjustStockValue.toLocaleString()}
                  </p>
                  <p className="text-[10px] uppercase tracking-widest text-on-surface-variant">Units</p>
                </div>
              </aside>
            </div>

            <button
              aria-label="Close adjust stock modal"
              className="absolute right-6 top-6 flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant/20 bg-surface-container-highest/50 text-on-surface-variant backdrop-blur-md transition-colors hover:text-white"
              onClick={handleCloseAdjustModal}
              type="button"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </div>
      ) : null}

      {isSuppliersModalOpen ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm sm:p-6"
          onClick={handleCloseSuppliersModal}
          role="presentation"
        >
          <section
            className="w-full max-w-6xl overflow-hidden rounded-3xl border border-outline-variant/20 bg-surface-container shadow-[0px_24px_48px_rgba(0,0,0,0.4)]"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="flex flex-col gap-4 border-b border-outline-variant/10 bg-surface-container-high/60 px-6 py-5 sm:px-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-headline font-bold uppercase tracking-[0.2em] text-primary">
                    Supplier Directory
                  </p>
                  <h2 className="mt-1 font-headline text-3xl font-black tracking-tight text-on-surface">
                    Supabase Suppliers
                  </h2>
                  <p className="mt-1 text-sm text-on-surface-variant">
                    Read-only view of registered suppliers from your Supabase data.
                  </p>
                </div>
                <button
                  aria-label="Close suppliers modal"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant/20 bg-surface-container-highest/40 text-on-surface-variant transition-colors hover:text-on-surface"
                  onClick={handleCloseSuppliersModal}
                  type="button"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex w-full items-center rounded-full border border-outline-variant/10 bg-surface-container-lowest px-4 py-2 sm:max-w-sm">
                  <span className="material-symbols-outlined mr-3 text-on-surface-variant">search</span>
                  <input
                    className="w-full border-none bg-transparent text-sm placeholder:text-on-surface-variant/50 focus:ring-0"
                    onChange={(event) => setSuppliersSearchTerm(event.target.value)}
                    placeholder="Search supplier, contact, category..."
                    type="text"
                    value={suppliersSearchTerm}
                  />
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-xs uppercase tracking-widest text-on-surface-variant">
                    Last sync: {suppliersSyncLabel}
                  </p>
                  <button
                    className="rounded-lg bg-surface-container-highest px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-primary-container hover:text-white disabled:opacity-50"
                    disabled={isLoadingSuppliers}
                    onClick={() => void loadSuppliers()}
                    type="button"
                  >
                    Refresh
                  </button>
                </div>
              </div>
            </header>

            <div className="max-h-[60vh] overflow-auto">
              <table className="w-full min-w-[920px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-outline-variant/10 bg-surface-container-low text-xs uppercase tracking-widest text-on-surface-variant">
                    <th className="px-6 py-4 font-semibold">Supplier</th>
                    <th className="px-6 py-4 font-semibold">Contact Person</th>
                    <th className="px-6 py-4 font-semibold">Email</th>
                    <th className="px-6 py-4 font-semibold">Phone</th>
                    <th className="px-6 py-4 font-semibold">Category</th>
                    <th className="px-6 py-4 text-center font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/5">
                  {isLoadingSuppliers ? (
                    <tr>
                      <td className="px-6 py-8 text-sm text-on-surface-variant" colSpan={6}>
                        Loading suppliers from Supabase...
                      </td>
                    </tr>
                  ) : null}

                  {!isLoadingSuppliers && suppliersError ? (
                    <tr>
                      <td className="px-6 py-8" colSpan={6}>
                        <div className="flex items-center justify-between gap-4">
                          <p className="text-sm text-error">{suppliersError}</p>
                          <button
                            className="rounded-lg bg-surface-container-highest px-4 py-2 text-xs font-bold uppercase tracking-widest text-on-surface"
                            onClick={() => void loadSuppliers()}
                            type="button"
                          >
                            Retry
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : null}

                  {!isLoadingSuppliers && !suppliersError && filteredSupplierRows.length === 0 ? (
                    <tr>
                      <td className="px-6 py-8 text-sm text-on-surface-variant" colSpan={6}>
                        No suppliers found.
                      </td>
                    </tr>
                  ) : null}

                  {!isLoadingSuppliers && !suppliersError
                    ? filteredSupplierRows.map((supplier) => (
                        <tr className="transition-colors hover:bg-surface-container-high/40" key={supplier.id}>
                          <td className="px-6 py-5">
                            <p className="font-semibold text-on-surface">{supplier.name}</p>
                            <p className="text-[11px] uppercase tracking-wider text-on-surface-variant">
                              ID: {supplier.id}
                            </p>
                          </td>
                          <td className="px-6 py-5 text-sm text-on-surface">{supplier.contactPerson}</td>
                          <td className="px-6 py-5 text-sm text-on-surface">{supplier.email}</td>
                          <td className="px-6 py-5 text-sm text-on-surface">{supplier.phone}</td>
                          <td className="px-6 py-5 text-sm text-on-surface">{supplier.category}</td>
                          <td className="px-6 py-5 text-center">
                            <span
                              className={`inline-flex rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${supplier.status.className}`}
                            >
                              {supplier.status.label}
                            </span>
                          </td>
                        </tr>
                      ))
                    : null}
                </tbody>
              </table>
            </div>

            <footer className="flex items-center justify-between gap-4 border-t border-outline-variant/10 bg-surface-container-high/40 px-6 py-4 sm:px-8">
              <p className="text-sm text-on-surface-variant">
                Showing <span className="font-semibold text-on-surface">{filteredSupplierRows.length}</span> of{" "}
                <span className="font-semibold text-on-surface">{supplierRows.length}</span> suppliers
              </p>
              <button
                className="rounded-lg bg-surface-container-highest px-5 py-2.5 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-variant"
                onClick={handleCloseSuppliersModal}
                type="button"
              >
                Close
              </button>
            </footer>
          </section>
        </div>
      ) : null}

      {isAddItemModalOpen ? (
        <InventoryAdd onAddToStock={handleAddItemSuccess} onClose={handleCloseAddItemModal} />
      ) : null}
    </div>
  );
}

export default CashiersInventory;


