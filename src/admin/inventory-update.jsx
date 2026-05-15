import { useEffect, useMemo, useState } from "react";
import { fetchItemCategories, updateInventoryStockItem } from "../createClient.js";
import "./index.css";

const fallbackCategoryOptions = ["Premium Meats", "Dry Goods", "Dairy & Chilled", "Oils & Condiments", "Bakery"];
const fallbackUnitOptions = ["kg", "pcs", "liters", "units", "packs"];

function normalizeText(value, fallback = "") {
  const normalizedValue = String(value ?? "").trim();
  return normalizedValue || fallback;
}

function normalizeStockValue(value) {
  const parsedValue = Number(value);
  return Number.isFinite(parsedValue) ? Math.max(0, parsedValue) : 0;
}

function buildUniqueOptions(primaryValue, fallbackOptions) {
  const options = [primaryValue, ...fallbackOptions].map((value) => normalizeText(value)).filter(Boolean);
  return [...new Set(options)];
}

function mapCategoryRowsToOptions(rows = []) {
  const normalizedRows = Array.isArray(rows) ? rows : [];

  return Array.from(
    new Map(
      normalizedRows
        .map((row) => ({
          id: normalizeText(row?.id),
          label: normalizeText(row?.label ?? row?.name ?? row?.category_name),
        }))
        .filter((row) => row.label)
        .map((row) => [`${row.id}|${row.label.toLowerCase()}`, row]),
    ).values(),
  ).sort((left, right) => left.label.localeCompare(right.label));
}

function deriveInventoryStatus(stockValue, isActive) {
  if (!isActive || stockValue <= 0) {
    return "Out of Stock";
  }

  if (stockValue <= 20) {
    return "Low Stock";
  }

  return "In Stock";
}

function InventoryUpdate({ item, onClose, onDiscard, onSave }) {
  const sku = normalizeText(item?.sku ?? item?.productId, "N/A");
  const defaultCategory = normalizeText(item?.category, fallbackCategoryOptions[0]);
  const defaultProductName = normalizeText(item?.itemName, "Unnamed Item");
  const defaultStock = normalizeStockValue(item?.stock);
  const defaultUnit = normalizeText(item?.unit, fallbackUnitOptions[3]);
  const defaultStatus = normalizeText(item?.status, defaultStock <= 0 ? "Out of Stock" : "In Stock");
  const [selectedCategory, setSelectedCategory] = useState(defaultCategory);
  const [supabaseCategoryOptions, setSupabaseCategoryOptions] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState("");
  const [editedProductName, setEditedProductName] = useState(defaultProductName);
  const [editedUnit, setEditedUnit] = useState(defaultUnit);
  const [editedStock, setEditedStock] = useState(String(defaultStock));
  const [expirationDate, setExpirationDate] = useState(item?.expirationDateRaw || "");
  const [isActive, setIsActive] = useState(defaultStatus.toLowerCase() !== "out of stock");
  const [isSavingChanges, setIsSavingChanges] = useState(false);
  const [saveError, setSaveError] = useState("");
  const categoryOptions = useMemo(() => {
    const sourceOptions =
      supabaseCategoryOptions.length > 0
        ? supabaseCategoryOptions.map((option) => option.label)
        : fallbackCategoryOptions;
    return buildUniqueOptions(selectedCategory || defaultCategory, sourceOptions);
  }, [defaultCategory, selectedCategory, supabaseCategoryOptions]);
  const unitOptions = buildUniqueOptions(editedUnit || defaultUnit, fallbackUnitOptions);
  const currentStockValue = normalizeStockValue(editedStock);
  const currentStatus = deriveInventoryStatus(currentStockValue, isActive);
  const selectedCategoryId = useMemo(() => {
    const selectedLabel = normalizeText(selectedCategory).toLowerCase();
    const matchedCategory = supabaseCategoryOptions.find(
      (categoryRow) => normalizeText(categoryRow?.label).toLowerCase() === selectedLabel,
    );

    if (matchedCategory?.id) {
      return matchedCategory.id;
    }

    return normalizeText(item?.categoryId) || null;
  }, [item?.categoryId, selectedCategory, supabaseCategoryOptions]);

  useEffect(() => {
    setSelectedCategory(defaultCategory);
  }, [defaultCategory]);

  useEffect(() => {
    setEditedProductName(defaultProductName);
    setEditedUnit(defaultUnit);
    setEditedStock(String(defaultStock));
    setExpirationDate(item?.expirationDateRaw || "");
    setIsActive(defaultStatus.toLowerCase() !== "out of stock");
    setSaveError("");
  }, [defaultProductName, defaultStatus, defaultStock, defaultUnit, defaultCategory, sku, item?.expirationDateRaw]);

  useEffect(() => {
    let isMounted = true;

    const loadItemCategories = async () => {
      setCategoriesLoading(true);
      setCategoriesError("");

      try {
        const { categories, error } = await fetchItemCategories();

        if (!isMounted) {
          return;
        }

        if (error) {
          setSupabaseCategoryOptions([]);
          setCategoriesError(error.message || "Unable to load categories.");
          return;
        }

        const loadedCategories = mapCategoryRowsToOptions(categories);
        setSupabaseCategoryOptions(loadedCategories);
      } catch (error) {
        if (!isMounted) {
          return;
        }
        setSupabaseCategoryOptions([]);
        setCategoriesError(error?.message || "Unable to load categories.");
      } finally {
        if (isMounted) {
          setCategoriesLoading(false);
        }
      }
    };

    void loadItemCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSaveChanges = async () => {
    if (isSavingChanges) {
      return;
    }

    const normalizedProductName = normalizeText(editedProductName);
    const normalizedUnit = normalizeText(editedUnit);
    const normalizedCategoryName = normalizeText(selectedCategory, defaultCategory);
    const parsedStock = Number(editedStock);
    const resolvedIdentifier = normalizeText(item?.inventoryItemId ?? item?.productId ?? item?.sku ?? item?.inventoryRowId);
    const resolvedRowId = normalizeText(item?.inventoryRowId);

    if (!normalizedProductName) {
      setSaveError("Product name is required.");
      return;
    }

    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      setSaveError("Current stock must be zero or greater.");
      return;
    }

    if (!resolvedIdentifier && !resolvedRowId) {
      setSaveError("Unable to update this row because the inventory identifier is missing.");
      return;
    }

    setIsSavingChanges(true);
    setSaveError("");

    try {
      const { error } = await updateInventoryStockItem(resolvedIdentifier || resolvedRowId, {
        rowId: resolvedRowId || null,
        itemName: normalizedProductName,
        stock: parsedStock,
        unit: normalizedUnit,
        categoryId: selectedCategoryId,
        categoryName: normalizedCategoryName,
        expirationDate: expirationDate,
        status: deriveInventoryStatus(parsedStock, isActive),
        targetTable: "inventory_items",
      });

      if (error) {
        setSaveError(error.message || 'Unable to update inventory row in "inventory_items".');
        return;
      }

      onSave?.({
        ...item,
        itemName: normalizedProductName,
        category: normalizedCategoryName,
        categoryId: selectedCategoryId ?? item?.categoryId ?? null,
        stock: parsedStock,
        unit: normalizedUnit,
        status: deriveInventoryStatus(parsedStock, isActive),
        expirationDateRaw: expirationDate,
      });
    } catch (error) {
      setSaveError(error?.message || 'Unable to update inventory row in "inventory_items".');
    } finally {
      setIsSavingChanges(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-surface-container-highest/30 p-4 text-on-surface"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-outline-variant px-6 py-5 sm:px-8">
          <div>
            <h2 className="font-headline text-2xl font-black uppercase tracking-tight text-on-surface sm:text-3xl">
              Update Item Stock
            </h2>
            <p className="mt-1 text-xs font-bold uppercase tracking-widest text-on-surface-variant">
              Inventory Management / {sku}
            </p>
          </div>
          <button
            className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
            onClick={onClose}
            type="button"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-6 sm:p-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-3 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                  Category
                </label>
                <div className="relative">
                  <select
                    className="h-12 w-full appearance-none rounded-lg border border-outline-variant bg-surface-container-lowest px-4 pr-10 text-sm font-semibold text-on-surface focus:ring-1 focus:ring-primary"
                    onChange={(event) => {
                      setSelectedCategory(normalizeText(event.target.value, defaultCategory));
                      setSaveError("");
                    }}
                    value={selectedCategory}
                  >
                    {categoryOptions.map((optionValue) => (
                      <option key={optionValue} value={optionValue}>
                        {optionValue}
                      </option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-sm">
                    expand_more
                  </span>
                </div>
                {categoriesLoading ? (
                  <p className="mt-2 text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant">
                    Loading categories...
                  </p>
                ) : categoriesError ? (
                  <p className="mt-2 text-[10px] font-semibold uppercase tracking-widest text-error">{categoriesError}</p>
                ) : null}
              </div>

              <div>
                <label className="mb-3 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                  Product Name
                </label>
                <input
                  className="h-12 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 text-sm font-semibold text-on-surface focus:ring-1 focus:ring-primary"
                  onChange={(event) => {
                    setEditedProductName(event.target.value);
                    setSaveError("");
                  }}
                  placeholder="Item name"
                  type="text"
                  value={editedProductName}
                />
              </div>
            </div>

            <div>
              <label className="mb-3 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                Expiration Date
              </label>
              <input
                className="h-12 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 text-sm font-semibold text-on-surface focus:ring-1 focus:ring-primary"
                onChange={(event) => {
                  setExpirationDate(event.target.value);
                  setSaveError("");
                }}
                type="date"
                value={expirationDate}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-3 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                  Unit
                </label>
                <select
                  className="h-12 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 text-sm font-semibold text-on-surface focus:ring-1 focus:ring-primary"
                  onChange={(event) => {
                    setEditedUnit(normalizeText(event.target.value, defaultUnit));
                    setSaveError("");
                  }}
                  value={editedUnit}
                >
                  {unitOptions.map((optionValue) => (
                    <option key={optionValue} value={optionValue}>
                      {optionValue}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-3 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                  Current Stock
                </label>
                <input
                  className="h-12 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 text-sm font-bold text-on-surface focus:ring-1 focus:ring-primary"
                  min="0"
                  onChange={(event) => {
                    setEditedStock(event.target.value);
                    setSaveError("");
                  }}
                  type="number"
                  value={editedStock}
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-outline-variant bg-surface-container-low p-4">
              <div>
                <h4 className="font-headline text-sm font-bold text-on-surface">Product Status</h4>
                <p className="text-xs text-on-surface-variant">Current status: {currentStatus}</p>
              </div>
              <label className="inline-flex cursor-pointer items-center">
                <input
                  checked={isActive}
                  className="sr-only peer"
                  onChange={(event) => {
                    setIsActive(Boolean(event.target.checked));
                    setSaveError("");
                  }}
                  type="checkbox"
                />
                <div className={`relative h-6 w-12 rounded-full transition-colors ${isActive ? "bg-tertiary" : "bg-error"}`}>
                  <div className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-transform ${isActive ? "translate-x-7" : "translate-x-1"}`}></div>
                </div>
                <span className={`ml-3 text-xs font-bold uppercase tracking-widest ${isActive ? "text-tertiary" : "text-error"}`}>
                  {isActive ? "Active" : "Inactive"}
                </span>
              </label>
            </div>
          </div>

          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-lg border border-outline-variant bg-surface-container-low p-6">
              <h3 className="mb-8 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                <span className="h-2 w-2 rounded-full bg-primary"></span>
                Stock Snapshot
              </h3>
              <span className="block font-headline text-5xl font-black text-on-surface">{currentStockValue}</span>
              <span className="mt-1 block text-xs font-bold uppercase tracking-widest text-primary">{editedUnit}</span>
              <div className="mt-8 h-2 overflow-hidden rounded-full bg-surface-container-lowest">
                <div className={`h-full ${currentStatus === "Out of Stock" ? "bg-error" : currentStatus === "Low Stock" ? "bg-primary" : "bg-tertiary"}`} style={{ width: `${Math.max(6, Math.min(100, currentStockValue))}%` }}></div>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-on-surface-variant">
                Updates are saved to inventory_items and reflected in the dashboard inventory monitor.
              </p>
            </div>

            <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-6">
              <span className="material-symbols-outlined mb-4 text-4xl text-tertiary">verified_user</span>
              <h4 className="mb-2 font-headline text-sm font-bold text-on-surface">Inventory Integrity</h4>
              <p className="text-xs leading-relaxed text-on-surface-variant">
                Changes to stock levels are tracked for auditing. Confirm the physical count before saving.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-outline-variant bg-surface-container-low p-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <button
            className="inline-flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest px-6 py-3 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high"
            onClick={onDiscard}
            type="button"
          >
            <span className="material-symbols-outlined text-lg">close</span>
            Discard Changes
          </button>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {saveError ? <p className="text-xs font-semibold text-error">{saveError}</p> : null}
            <button
              className="inline-flex h-12 items-center justify-center gap-3 rounded-lg bg-error px-8 text-xs font-extrabold uppercase tracking-widest text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSavingChanges}
              onClick={() => {
                void handleSaveChanges();
              }}
              type="button"
            >
              {isSavingChanges ? "Saving..." : "Save Changes"}
              <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                check_circle
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default InventoryUpdate;
