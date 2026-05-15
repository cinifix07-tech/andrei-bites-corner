import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  fetchInventoryProductItems,
  fetchItemCategories,
  insertInventoryStockItem,
} from "../createClient.js";
import "../staff/staff.css";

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
      categoryName: selectedCategory.name,
      arrivalDate: normalizeText(arrivalDate),
      notes: normalizeText(notes),
    };

    setIsSubmittingStock(true);
    setSubmitError("");

    try {
      const { stockEntry, error } = await insertInventoryStockItem({
        itemId: payload.itemId,
        itemName: payload.itemName,
        stock: payload.stock,
        quantity: payload.stock,
        unit: payload.unit,
        categoryId: payload.categoryId,
        categoryName: payload.categoryName,
        arrivalDate: payload.arrivalDate,
        notes: payload.notes,
        targetTable: "inventory_items",
      });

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

  const modalView = (
    <div className="admin-shell dark bg-background text-on-surface font-body selection:bg-primary-container selection:text-on-primary-container">
      <div
        className="fixed inset-0 z-[110] flex items-end justify-center bg-black/50 backdrop-blur-md sm:items-center sm:p-6"
        onClick={onClose}
        role="presentation"
      >
        <section
          className="inventory-add-modal relative flex h-[100dvh] w-full flex-col overflow-hidden bg-surface shadow-[0px_20px_40px_rgba(0,0,0,0.28)] sm:h-auto sm:max-h-[92vh] sm:max-w-4xl sm:rounded-2xl sm:border sm:border-outline-variant/20"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-primary-container via-on-secondary-fixed-variant to-primary-container" />

          <header className="inventory-add-header relative border-b border-outline-variant/10 px-4 pb-4 pt-5 sm:px-6 sm:py-5">
            <span className="absolute left-4 top-7 h-2 w-2 rounded-full bg-outline-variant/60 sm:left-6" />
            <div className="pl-6 pr-12 sm:pl-8">
              <h2 className="font-headline text-2xl font-extrabold uppercase tracking-tight text-on-surface sm:text-3xl">
                Update Item Stock
              </h2>
              <p className="mt-1 font-label text-[11px] font-semibold uppercase tracking-[0.16em] text-on-surface-variant">
                Inventory Log #4122 / Session Admin
              </p>
            </div>
            <button
              className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-highest hover:text-on-surface"
              onClick={onClose}
              type="button"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </header>

          <div className="inventory-add-body flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
            <div className="mb-4 rounded-xl border border-outline-variant/10 bg-surface-container-high p-4 lg:hidden">
              <p className="text-[10px] font-headline font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                Current Price
              </p>
              <p className="mt-2 font-headline text-3xl font-black text-on-surface">
                {selectedItem ? `${selectedItem.price.toFixed(2)}` : "0.00"}{" "}
                <span className="text-lg font-medium text-on-surface-variant">PHP</span>
              </p>
              <p className="mt-1 text-xs font-bold uppercase tracking-widest text-primary">
                {selectedItem ? selectedItem.name : "Select item from Supabase"}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.45fr_1fr]">
              <div className="inventory-add-form space-y-5">
                <div className="group">
                  <label className="mb-2 block font-headline text-xs font-bold uppercase tracking-widest text-on-surface-variant">
                    Item Name/ID
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-primary">
                      search
                    </span>
                    <select
                      className="inventory-add-field h-14 w-full appearance-none rounded-xl border border-[#312f36] bg-surface-container-lowest pl-12 pr-4 font-body text-on-surface focus:border-primary/50 focus:ring-2 focus:ring-primary-container"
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
                  {itemsError ? <p className="mt-2 text-xs text-error">{itemsError}</p> : null}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_120px]">
                  <div>
                    <label className="mb-2 block font-headline text-xs font-bold uppercase tracking-widest text-on-surface-variant">
                      Stock
                    </label>
                    <input
                      className="inventory-add-field h-14 w-full rounded-xl border border-[#312f36] bg-surface-container-lowest px-4 font-body text-xl font-semibold text-on-surface focus:border-primary/50 focus:ring-2 focus:ring-primary-container"
                      placeholder="0"
                      onChange={(event) => {
                        setStockInput(event.target.value);
                        setSubmitError("");
                      }}
                      type="number"
                      value={stockInput}
                    />
                  </div>
                  <div>
                    <label className="mb-2 block font-headline text-xs font-bold uppercase tracking-widest text-on-surface-variant">
                      Unit
                    </label>
                    <select
                      className="inventory-add-field h-14 w-full appearance-none rounded-xl border border-[#312f36] bg-surface-container-lowest px-4 font-body font-medium text-on-surface focus:border-primary/50 focus:ring-2 focus:ring-primary-container"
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
                  <label className="mb-2 block font-headline text-xs font-bold uppercase tracking-widest text-on-surface-variant">
                    Expiration Date
                  </label>
                  <input
                    className="inventory-add-field h-14 w-full rounded-xl border border-[#312f36] bg-surface-container-lowest px-4 font-body text-on-surface focus:border-primary/50 focus:ring-2 focus:ring-primary-container"
                    type="date"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block font-headline text-xs font-bold uppercase tracking-widest text-on-surface-variant">
                      Category
                    </label>
                    <select
                      className="inventory-add-field h-14 w-full appearance-none rounded-xl border border-[#312f36] bg-surface-container-lowest px-4 font-body text-on-surface focus:border-primary/50 focus:ring-2 focus:ring-primary-container"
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
                    {categoriesError ? <p className="mt-2 text-xs text-error">{categoriesError}</p> : null}
                  </div>
                  <div>
                    <label className="mb-2 block font-headline text-xs font-bold uppercase tracking-widest text-on-surface-variant">
                      Date of Arrival
                    </label>
                    <input
                      className="inventory-add-field h-14 w-full rounded-xl border border-[#312f36] bg-surface-container-lowest px-4 font-body text-on-surface focus:border-primary/50 focus:ring-2 focus:ring-primary-container"
                      onChange={(event) => setArrivalDate(event.target.value)}
                      type="date"
                      value={arrivalDate}
                    />
                  </div>
                </div>
              </div>

              <aside className="inventory-add-sidebar hidden space-y-4 lg:block">
                <div className="relative overflow-hidden rounded-xl bg-surface-container-high p-6">
                  <div className="absolute -mr-16 -mt-16 h-32 w-32 rounded-full bg-primary/5 blur-3xl" />
                  <h3 className="mb-8 flex items-center gap-2 font-headline text-xs font-bold uppercase tracking-widest text-on-surface-variant">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                    Current Price
                  </h3>
                  <div className="space-y-1">
                    <span className="block font-headline text-5xl font-black text-on-surface">
                      {selectedItem ? `${selectedItem.price.toFixed(2)}` : "0.00"}
                      <span className="ml-2 text-xl font-medium text-on-surface-variant">PHP</span>
                    </span>
                    <span className="block font-label text-xs font-bold uppercase tracking-widest text-primary">
                      {selectedItem ? selectedItem.name : "Select item from Supabase"}
                    </span>
                  </div>
                  <div className="mt-8 h-2 w-full overflow-hidden rounded-full bg-surface-container-lowest">
                    <div className="h-full w-1/4 bg-primary" />
                  </div>
                  <p className="mt-4 font-label text-[10px] leading-relaxed text-on-surface-variant">
                    Last update: 2 hours ago by Warehouse-A.
                    <br />
                    Consumption rate: +4.2kg/week.
                  </p>
                </div>

                <div className="rounded-xl border border-outline-variant/10 bg-gradient-to-br from-surface-container to-surface-container-low p-6">
                  <span className="material-symbols-outlined mb-4 text-4xl text-on-tertiary-container">verified_user</span>
                  <h4 className="mb-2 font-headline text-sm font-bold text-on-surface">Inventory Integrity</h4>
                  <p className="font-body text-xs leading-relaxed text-on-surface-variant">
                    All stock adjustments are logged and timestamped. Please ensure quantities match the physical invoice
                    before finalizing.
                  </p>
                </div>
              </aside>
            </div>
          </div>

          <footer className="inventory-add-footer border-t border-outline-variant/10 bg-surface-container-low px-4 py-4 sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                className="order-2 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 font-headline text-xs font-bold uppercase tracking-widest text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface sm:order-1 sm:w-auto"
                onClick={onClose}
                type="button"
              >
                <span className="material-symbols-outlined text-lg">cancel</span>
                Cancel
              </button>
              <div className="order-1 flex w-full flex-col gap-2 sm:order-2 sm:w-auto sm:items-end">
                {submitError ? <p className="text-center text-xs text-error sm:text-right">{submitError}</p> : null}
                <button
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[#e5dfe9] bg-[#f5f1f7] px-6 font-headline text-xs font-extrabold uppercase tracking-widest text-[#12121a] shadow-[0px_10px_22px_rgba(191,24,31,0.12)] transition-all hover:shadow-[0px_12px_28px_rgba(191,24,31,0.18)] sm:w-auto"
                  disabled={isSubmittingStock}
                  onClick={handleAddToStock}
                  type="button"
                >
                  {isSubmittingStock ? "Saving..." : "Add to Stock"}
                  <span className="material-symbols-outlined rounded-full bg-[#111111] p-[2px] text-[18px] text-white" style={{ fontVariationSettings: "'FILL' 1" }}>
                    add
                  </span>
                </button>
              </div>
            </div>
          </footer>
        </section>
      </div>
    </div>
  );

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(modalView, document.body);
}

export default InventoryAdd;
