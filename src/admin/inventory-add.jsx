import { useEffect, useMemo, useState } from "react";
import {
  fetchInventoryProductItems,
  fetchItemCategories,
  insertInventoryStockItem,
} from "../createClient.js";
import "./index.css";

const itemIdCandidates = ["item_id", "id", "product_id", "menu_id", "inventory_id", "sku"];
const itemNameCandidates = ["item_name", "name", "product_name", "productName", "title", "item"];
const itemPriceCandidates = ["item_price", "price", "unit_price", "selling_price", "amount"];

function readField(record, candidates = []) {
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

function normalizeText(value) {
  return String(value ?? "").trim();
}

function parseNumber(value) {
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

function buildItemOptions(rows = []) {
  const options = (Array.isArray(rows) ? rows : []).map((row, index) => {
    const idValue = readField(row, itemIdCandidates);
    const nameValue = readField(row, itemNameCandidates);
    const priceValue = readField(row, itemPriceCandidates);

    const id = normalizeText(idValue) || `item-${index + 1}`;
    const name = normalizeText(nameValue) || `Item ${index + 1}`;
    const price = parseNumber(priceValue);

    return { id, name, price, raw: row };
  });

  return Array.from(
    new Map(options.map((option) => [`${option.id}|${option.name.toLowerCase()}`, option])).values(),
  );
}

function InventoryAdd({ onClose, onAddToStock }) {
  const [itemOptions, setItemOptions] = useState([]);
  const [itemsLoading, setItemsLoading] = useState(true);
  const [itemsError, setItemsError] = useState("");
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState("");
  const [selectedItemId, setSelectedItemId] = useState("");
  const [stockInput, setStockInput] = useState("");
  const [unit, setUnit] = useState("kg");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [arrivalDate, setArrivalDate] = useState("");
  const [expirationDate, setExpirationDate] = useState("");
  const [notes, setNotes] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isSubmittingStock, setIsSubmittingStock] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadItems = async () => {
      setItemsLoading(true);
      setItemsError("");

      try {
        const { items, error } = await fetchInventoryProductItems();

        if (!isMounted) {
          return;
        }

        if (error) {
          setItemOptions([]);
          setSelectedItemId("");
          setItemsError(error.message || "Unable to load items.");
          return;
        }

        const normalizedOptions = buildItemOptions(items);
        setItemOptions(normalizedOptions);
        setSelectedItemId(normalizedOptions[0]?.id ?? "");
      } catch (error) {
        if (!isMounted) {
          return;
        }
        setItemOptions([]);
        setSelectedItemId("");
        setItemsError(error?.message || "Unable to load items.");
      } finally {
        if (isMounted) {
          setItemsLoading(false);
        }
      }
    };

    void loadItems();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadCategories = async () => {
      setCategoriesLoading(true);
      setCategoriesError("");

      try {
        const { categories, error } = await fetchItemCategories();

        if (!isMounted) {
          return;
        }

        if (error) {
          setCategoryOptions([]);
          setSelectedCategoryId("");
          setCategoriesError(error.message || "Unable to load categories.");
          return;
        }

        const normalizedCategories = (Array.isArray(categories) ? categories : [])
          .map((categoryRow) => ({
            id: normalizeText(categoryRow?.id),
            name: normalizeText(categoryRow?.label ?? categoryRow?.name ?? categoryRow?.category_name),
          }))
          .filter((categoryRow) => categoryRow.id && categoryRow.name);

        const uniqueCategories = Array.from(
          new Map(
            normalizedCategories.map((categoryRow) => [
              `${categoryRow.id}|${categoryRow.name.toLowerCase()}`,
              categoryRow,
            ]),
          ).values(),
        ).sort((a, b) => a.name.localeCompare(b.name));

        setCategoryOptions(uniqueCategories);
        setSelectedCategoryId((currentValue) => {
          if (currentValue && uniqueCategories.some((categoryRow) => categoryRow.id === currentValue)) {
            return currentValue;
          }
          return uniqueCategories[0]?.id ?? "";
        });
      } catch (error) {
        if (!isMounted) {
          return;
        }
        setCategoryOptions([]);
        setSelectedCategoryId("");
        setCategoriesError(error?.message || "Unable to load categories.");
      } finally {
        if (isMounted) {
          setCategoriesLoading(false);
        }
      }
    };

    void loadCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  const selectedItem = useMemo(
    () => itemOptions.find((option) => option.id === selectedItemId) ?? null,
    [itemOptions, selectedItemId],
  );
  const selectedCategory = useMemo(
    () => categoryOptions.find((categoryOption) => categoryOption.id === selectedCategoryId) ?? null,
    [categoryOptions, selectedCategoryId],
  );

  const handleAddToStock = async () => {
    if (isSubmittingStock) {
      return;
    }

    if (!selectedItem) {
      setSubmitError("Please select an item first.");
      return;
    }

    const stockNumber = parseNumber(stockInput);

    if (!Number.isFinite(stockNumber) || stockNumber <= 0) {
      setSubmitError("Stock must be greater than zero.");
      return;
    }

    if (!selectedCategory) {
      setSubmitError("Please select a category.");
      return;
    }

    const payload = {
      itemId: selectedItem.id,
      itemName: selectedItem.name,
      itemPrice: selectedItem.price,
      stock: stockNumber,
      unit,
      categoryId: selectedCategory.id,
      CatigoryName: selectedCategory.name,
      categoryName: selectedCategory.name,
      arrivalDate: normalizeText(arrivalDate),
      expirationDate: normalizeText(expirationDate),
      notes: normalizeText(notes),
    };

    setIsSubmittingStock(true);
    setSubmitError("");

    try {
      console.log("[inventory-add] Sending expirationDate:", payload.expirationDate);
      const { stockEntry, error } = await insertInventoryStockItem({
        itemId: payload.itemId,
        itemName: payload.itemName,
        stock: payload.stock,
        quantity: payload.stock,
        unit: payload.unit,
        categoryId: payload.categoryId,
        categoryName: payload.categoryName,
        arrivalDate: payload.arrivalDate,
        expirationDate: payload.expirationDate,
        notes: payload.notes,
        targetTable: "inventory_items",
      });

      console.log("[inventory-add] stockEntry:", stockEntry);

      if (error) {
        setSubmitError(error.message || "Unable to add stock.");
        return;
      }

      onAddToStock?.({
        ...payload,
        stockEntry,
      });
    } catch (error) {
      setSubmitError(error?.message || "Unable to add stock.");
    } finally {
      setIsSubmittingStock(false);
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
              Add Inventory Stock
            </h2>
            <p className="mt-1 text-xs font-bold uppercase tracking-widest text-on-surface-variant">
              Inventory Log / Session Admin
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
            <div>
              <label className="mb-3 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                Item Name/ID
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-primary">search</span>
                <select
                  className="h-14 w-full appearance-none rounded-lg border border-outline-variant bg-surface-container-lowest pl-12 pr-12 text-sm font-semibold text-on-surface focus:ring-1 focus:ring-primary"
                  disabled={itemsLoading || itemOptions.length === 0}
                  onChange={(event) => {
                    setSelectedItemId(event.target.value);
                    setSubmitError("");
                  }}
                  value={selectedItemId}
                >
                  {itemsLoading ? (
                    <option value="">Loading items...</option>
                  ) : itemOptions.length === 0 ? (
                    <option value="">{itemsError ? "Unable to load item list" : "No item records found"}</option>
                  ) : (
                    itemOptions.map((item) => (
                      <option key={`${item.id}`} value={item.id}>
                        {item.id}: {item.name}
                      </option>
                    ))
                  )}
                </select>
                <span className="material-symbols-outlined pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant">
                  expand_more
                </span>
              </div>
              {itemsError ? <p className="mt-2 text-xs font-semibold text-error">{itemsError}</p> : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_8rem]">
              <div>
                <label className="mb-3 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                  Stock
                </label>
                <input
                  className="h-14 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 text-xl font-bold text-on-surface placeholder:text-on-surface-variant focus:ring-1 focus:ring-primary"
                  min="0"
                  onChange={(event) => {
                    setStockInput(event.target.value);
                    setSubmitError("");
                  }}
                  placeholder="0"
                  type="number"
                  value={stockInput}
                />
              </div>
              <div>
                <label className="mb-3 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                  Unit
                </label>
                <select
                  className="h-14 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 text-sm font-semibold text-on-surface focus:ring-1 focus:ring-primary"
                  onChange={(event) => setUnit(event.target.value)}
                  value={unit}
                >
                  <option>kg</option>
                  <option>pcs</option>
                  <option>liters</option>
                  <option>units</option>
                  <option>packs</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-3 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                Expiration Date
              </label>
              <input
                className="h-14 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 text-sm font-semibold text-on-surface focus:ring-1 focus:ring-primary"
                onChange={(event) => setExpirationDate(event.target.value)}
                type="date"
                value={expirationDate}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-3 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                  Category
                </label>
                <select
                  className="h-14 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 text-sm font-semibold text-on-surface focus:ring-1 focus:ring-primary"
                  disabled={categoriesLoading || categoryOptions.length === 0}
                  onChange={(event) => {
                    setSelectedCategoryId(event.target.value);
                    setSubmitError("");
                  }}
                  value={selectedCategoryId}
                >
                  {categoriesLoading ? (
                    <option value="">Loading categories...</option>
                  ) : categoryOptions.length === 0 ? (
                    <option value="">{categoriesError ? "Unable to load categories" : "No categories found"}</option>
                  ) : (
                    categoryOptions.map((categoryOption) => (
                      <option key={categoryOption.id} value={categoryOption.id}>
                        {categoryOption.name}
                      </option>
                    ))
                  )}
                </select>
                {categoriesError ? <p className="mt-2 text-xs font-semibold text-error">{categoriesError}</p> : null}
              </div>
              <div>
                <label className="mb-3 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                  Date of Arrival
                </label>
                <input
                  className="h-14 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 text-sm font-semibold text-on-surface focus:ring-1 focus:ring-primary"
                  onChange={(event) => setArrivalDate(event.target.value)}
                  type="date"
                  value={arrivalDate}
                />
              </div>
            </div>

            <div>
              <label className="mb-3 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                Notes
              </label>
              <textarea
                className="min-h-24 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant focus:ring-1 focus:ring-primary"
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Optional stock note"
                value={notes}
              />
            </div>
          </div>

          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-lg border border-outline-variant bg-surface-container-low p-6">
              <h3 className="mb-8 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                <span className="h-2 w-2 rounded-full bg-primary"></span>
                Current Price
              </h3>
              <div className="space-y-1">
                <span className="block font-headline text-5xl font-black text-on-surface">
                  {selectedItem ? `${selectedItem.price.toFixed(2)}` : "0.00"}
                  <span className="ml-2 text-xl font-medium text-on-surface-variant">PHP</span>
                </span>
                <span className="block text-xs font-bold uppercase tracking-widest text-primary">
                  {selectedItem ? selectedItem.name : "Select item from Supabase"}
                </span>
              </div>
              <div className="mt-8 h-2 overflow-hidden rounded-full bg-surface-container-lowest">
                <div className="h-full bg-primary" style={{ width: "25%" }}></div>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-on-surface-variant">
                Stock entries are saved to inventory_items and appear in the dashboard inventory monitor after sync.
              </p>
            </div>

            <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-6">
              <span className="material-symbols-outlined mb-4 text-4xl text-tertiary">verified_user</span>
              <h4 className="mb-2 font-headline text-sm font-bold text-on-surface">Inventory Integrity</h4>
              <p className="text-xs leading-relaxed text-on-surface-variant">
                All stock adjustments are logged and timestamped. Please ensure quantities match the physical invoice before finalizing.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-outline-variant bg-surface-container-low p-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <button
            className="inline-flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest px-6 py-3 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high"
            onClick={onClose}
            type="button"
          >
            <span className="material-symbols-outlined text-lg">cancel</span>
            Cancel
          </button>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {submitError ? <p className="text-xs font-semibold text-error">{submitError}</p> : null}
            <button
              className="inline-flex h-12 items-center justify-center gap-3 rounded-lg bg-error px-8 text-xs font-extrabold uppercase tracking-widest text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSubmittingStock}
              onClick={handleAddToStock}
              type="button"
            >
              {isSubmittingStock ? "Saving..." : "Add to Stock"}
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
                add_circle
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default InventoryAdd;
