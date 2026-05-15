import { useCallback, useEffect, useMemo, useState } from "react";
import "./index.css";
import AdminSidebar from "./AdminSidebar.jsx";
import AddMenuModal from "./add-menu.jsx";
import AddCategoryModal from "./add-cate.jsx";
import {
  deleteMenuItem,
  fetchMenuCategoriesFromSupabaseTable,
  fetchMenuItemsFromSpecificSupabaseTable,
  insertMenuItem,
  updateMenuItem,
} from "../createClient.js";
import { startLoadingCap } from "../utils/loadingCap.js";

const currencyFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const pageSize = 5;

function getItemName(item) {
  const value = item?.name ?? item?.productName ?? item?.product_name ?? item?.item_name ?? item?.title ?? item?.menu_name;
  return typeof value === "string" && value.trim() ? value.trim() : "Untitled Item";
}

function getItemDescription(item) {
  const value = item?.description;
  return typeof value === "string" && value.trim() ? value.trim() : "No description available.";
}

function getCategoryLabel(item, categoryNameById = null) {
  const namedCategory = item?.category_name ?? item?.category?.name ?? item?.category;
  if (typeof namedCategory === "string" && namedCategory.trim()) {
    return namedCategory.trim();
  }

  const categoryId = Number(item?.category_id);
  if (categoryNameById instanceof Map && Number.isFinite(categoryId) && categoryId > 0 && categoryNameById.has(categoryId)) {
    return categoryNameById.get(categoryId);
  }

  if (item?.category_id !== null && item?.category_id !== undefined && item?.category_id !== "") {
    return `Category ${item.category_id}`;
  }

  return "Uncategorized";
}

function parsePriceValue(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatPrice(value) {
  return currencyFormatter.format(parsePriceValue(value));
}

function isItemAvailable(item) {
  const value = item?.available;

  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    return value.toLowerCase() === "true";
  }

  if (typeof value === "number") {
    return value === 1;
  }

  return Boolean(value);
}

function getMenuItemId(item) {
  const numericId = Number(item?.menu_id ?? item?.id ?? item?.menuId ?? item?.item_id ?? item?.product_id);

  if (Number.isFinite(numericId) && numericId > 0) {
    return numericId;
  }

  const stringId = String(item?.menu_id ?? item?.id ?? item?.menuId ?? item?.item_id ?? item?.product_id ?? "").trim();
  return stringId || null;
}

function normalizeFilterText(value) {
  return String(value ?? "").trim().toLowerCase();
}

function buildFilterText(parts = []) {
  return parts.map((part) => normalizeFilterText(part)).filter(Boolean).join(" ");
}

function Menu({ user, onNavigate, onLogout }) {
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [isLoadingMenu, setIsLoadingMenu] = useState(true);
  const [isMenuSyncing, setIsMenuSyncing] = useState(false);
  const [menuError, setMenuError] = useState("");
  const [menuActionError, setMenuActionError] = useState("");
  const [menuItems, setMenuItems] = useState([]);
  const [menuCategories, setMenuCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Items");
  const [lastSyncLabel, setLastSyncLabel] = useState("Never");
  const [currentPage, setCurrentPage] = useState(1);
  const [editingMenuItem, setEditingMenuItem] = useState(null);
  const [isDeletingMenuId, setIsDeletingMenuId] = useState(null);

  const displayName = [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.email || "Admin User";
  const roleLabel = (user?.role_name ? String(user.role_name) : "Super Admin").toUpperCase();

  const loadMenuItems = useCallback(async () => {
    setIsLoadingMenu(true);
    setIsMenuSyncing(true);
    setMenuError("");
    setMenuActionError("");
    const cancelLoadingCap = startLoadingCap(() => {
      setIsLoadingMenu(false);
    });

    try {
      const [itemsResult, categoriesResult] = await Promise.all([
        fetchMenuItemsFromSpecificSupabaseTable("menu"),
        fetchMenuCategoriesFromSupabaseTable(),
      ]);
      const { items, error } = itemsResult;

      if (categoriesResult.error) {
        setMenuCategories([]);
      } else {
        setMenuCategories(Array.isArray(categoriesResult.categories) ? categoriesResult.categories : []);
      }

      if (error) {
        setMenuError(error.message || "Unable to load menu items.");
        setMenuItems([]);
      } else {
        setMenuItems(Array.isArray(items) ? items : []);
        setLastSyncLabel(
          new Date().toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
          }),
        );
      }
    } catch (error) {
      setMenuItems([]);
      setMenuError(error?.message || "Unable to load menu items.");
    } finally {
      cancelLoadingCap();
      setIsMenuSyncing(false);
      setIsLoadingMenu(false);
    }
  }, []);

  useEffect(() => {
    loadMenuItems();
  }, [loadMenuItems]);

  const closeAddMenuModal = useCallback(() => {
    setIsAddMenuOpen(false);
    setEditingMenuItem(null);
  }, []);

  const openAddMenuModal = useCallback(() => {
    setMenuActionError("");
    setEditingMenuItem(null);
    setIsAddMenuOpen(true);
  }, []);

  const onSaveMenuItem = useCallback(
    async (payload) => {
      const editingId = getMenuItemId(editingMenuItem);
      const isEditing = editingMenuItem !== null;

      if (isEditing && editingId === null) {
        return {
          error: {
            message: "Unable to edit this item because menu_id is missing.",
          },
        };
      }

      const result = isEditing ? await updateMenuItem(editingId, payload) : await insertMenuItem(payload);
      const { item, error } = result;

      if (error) {
        return { error };
      }

      if (item) {
        if (isEditing) {
          setMenuItems((currentItems) =>
            currentItems.map((currentItem) => {
              const currentId = getMenuItemId(currentItem);
              return String(currentId) === String(editingId) ? item : currentItem;
            }),
          );
        } else {
          setMenuItems((currentItems) => [item, ...currentItems]);
          setActiveCategory("All Items");
          setCurrentPage(1);
        }
      } else {
        await loadMenuItems();
      }

      setMenuActionError("");
      setEditingMenuItem(null);
      setLastSyncLabel(
        new Date().toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        }),
      );

      return { error: null };
    },
    [editingMenuItem, loadMenuItems],
  );

  const onEditMenuItem = useCallback((item) => {
    setMenuActionError("");
    setEditingMenuItem(item);
    setIsAddMenuOpen(true);
  }, []);

  const onDeleteMenuItem = useCallback(async (item) => {
    const menuId = getMenuItemId(item);
    const itemName = getItemName(item);

    if (menuId === null) {
      setMenuActionError("Unable to delete this item because menu_id is missing.");
      return;
    }

    const isConfirmed =
      typeof window === "undefined" ? true : window.confirm(`Delete "${itemName}" from the menu? This action cannot be undone.`);

    if (!isConfirmed) {
      return;
    }

    setMenuActionError("");
    setIsDeletingMenuId(menuId);

    try {
      const { error } = await deleteMenuItem(menuId);

      if (error) {
        setMenuActionError(error.message || "Unable to delete menu item.");
        return;
      }

      await loadMenuItems();
    } catch (error) {
      setMenuActionError(error?.message || "Unable to delete menu item.");
    } finally {
      setIsDeletingMenuId(null);
    }
  }, [loadMenuItems]);

  const categoryNameById = useMemo(() => {
    const next = new Map();

    menuCategories.forEach((category) => {
      const id = Number(category?.id);
      const label = typeof category?.label === "string" ? category.label.trim() : "";

      if (Number.isFinite(id) && id > 0 && label) {
        next.set(id, label);
      }
    });

    return next;
  }, [menuCategories]);

  const categoryOptions = useMemo(() => {
    const categories = Array.from(new Set(menuItems.map((item) => getCategoryLabel(item, categoryNameById)).filter(Boolean)));
    return ["All Items", ...categories];
  }, [categoryNameById, menuItems]);

  const addMenuCategoryOptions = useMemo(() => {
    if (menuCategories.length) {
      return [...menuCategories].sort((first, second) => Number(first.id) - Number(second.id));
    }

    const byId = new Map();

    menuItems.forEach((item) => {
      const categoryId = Number(item?.category_id);

      if (!Number.isFinite(categoryId) || categoryId <= 0 || byId.has(categoryId)) {
        return;
      }

      byId.set(categoryId, getCategoryLabel(item, categoryNameById));
    });

    return Array.from(byId.entries())
      .map(([id, label]) => ({ id, label }))
      .sort((first, second) => first.id - second.id);
  }, [categoryNameById, menuCategories, menuItems]);

  useEffect(() => {
    if (!categoryOptions.includes(activeCategory)) {
      setActiveCategory("All Items");
    }
  }, [activeCategory, categoryOptions]);

  const filteredItems = useMemo(() => {
    const normalizedSearchTerm = normalizeFilterText(searchTerm);
    const searchTokens = normalizedSearchTerm ? normalizedSearchTerm.split(/\s+/).filter(Boolean) : [];

    return menuItems.filter((item) => {
      const categoryLabel = getCategoryLabel(item, categoryNameById);
      const matchesCategory =
        activeCategory === "All Items" ||
        normalizeFilterText(categoryLabel) === normalizeFilterText(activeCategory);

      if (!matchesCategory) {
        return false;
      }

      if (searchTokens.length === 0) {
        return true;
      }

      const isAvailable = isItemAvailable(item);
      const searchableText = buildFilterText([
        getItemName(item),
        getItemDescription(item),
        categoryLabel,
        String(item?.menu_id ?? ""),
        String(item?.id ?? ""),
        String(item?.sku ?? item?.code ?? ""),
        String(item?.category_id ?? ""),
        String(item?.category_name ?? item?.category ?? ""),
        String(item?.price ?? ""),
        formatPrice(item?.price),
        isAvailable ? "available in stock enabled active true" : "unavailable out of stock disabled inactive false",
      ]);

      return searchTokens.every((token) => searchableText.includes(token));
    });
  }, [activeCategory, categoryNameById, menuItems, searchTerm]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(filteredItems.length / pageSize)), [filteredItems.length]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeCategory, searchTerm]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredItems.slice(startIndex, startIndex + pageSize);
  }, [currentPage, filteredItems]);

  const activeItemsCount = useMemo(() => menuItems.filter((item) => isItemAvailable(item)).length, [menuItems]);

  const averagePrice = useMemo(() => {
    if (!menuItems.length) {
      return 0;
    }

    const totalPrice = menuItems.reduce((sum, item) => sum + parsePriceValue(item?.price), 0);
    return totalPrice / menuItems.length;
  }, [menuItems]);

  const topCategory = useMemo(() => {
    if (!menuItems.length) {
      return "loading...";
    }

    const categoryCounts = menuItems.reduce((counts, item) => {
      const key = getCategoryLabel(item, categoryNameById);
      counts[key] = (counts[key] ?? 0) + 1;
      return counts;
    }, {});

    const [label] = Object.entries(categoryCounts).sort((first, second) => second[1] - first[1])[0] ?? ["loading..."];
    return label;
  }, [categoryNameById, menuItems]);

  return (
    <div className="admin-shell menu-shell flex min-h-screen flex-col overflow-hidden bg-surface text-on-surface font-body lg:h-screen lg:flex-row">
      <AdminSidebar activePage="menu" onLogout={onLogout} onNavigate={onNavigate} />

      <main className="flex-1 flex flex-col relative overflow-hidden">
        <header className="sticky top-0 z-40 flex min-h-20 flex-col gap-4 border-b border-outline-variant bg-surface px-4 py-4 sm:px-6 lg:h-20 lg:flex-row lg:items-center lg:justify-between lg:px-10 lg:py-0">
          <div className="flex w-full flex-1 items-center gap-4 lg:gap-8">

            <div className="relative w-full lg:max-w-md">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-xl">
                search
              </span>
              <input
                className="w-full bg-surface-container-lowest border border-outline-variant rounded-full py-2.5 pl-12 pr-4 text-sm font-label focus:ring-1 focus:ring-primary text-on-surface placeholder:text-on-surface-variant/50"
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search menu items, descriptions, SKUs..."
                type="text"
                value={searchTerm}
              />
            </div>
          </div>
          <div className="hidden items-center gap-6 lg:flex">
            <div className="flex items-center gap-4">
            
              
            </div>
            <div className="h-8 w-px bg-outline-variant/30"></div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-xs font-headline font-bold uppercase tracking-tight text-on-surface leading-none">{displayName}</p>
                <p className="text-[10px] font-label text-on-surface-variant opacity-70 uppercase tracking-widest">{roleLabel}</p>
              </div>
              <img
                alt="Admin User Profile"
                className="w-10 h-10 rounded-full border-2 border-outline-variant/20 object-cover"
                data-alt="Professional admin user profile headshot"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDOa1Y4BcUQ3RdwkznZhMIgo3CF0U-7-933jIqpEB0sGsH_DoopHs610fRrcUd1CxEP0I-OFNuzfxKgEslQiUgjAbRqbfoAS6xgvvW57bC_RDSOTDKMXXYpzezGu4cxfmBnoEJsJ5IDVePONXirWlSj_RL_MgaS1DCDPybtZ0kCvdZE2I3vt5SvGDAAvOMBc41vG-us-YWcEi2QG-kFe5fhMIwBaH0vgaFWDDyLq6yUCaDJK2FRQx7c6LUEJSM9WZtWQaHVXBm5EbA"
              />
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto bg-surface p-4 space-y-8 sm:p-6 lg:p-10 lg:space-y-10">
          <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="space-y-2">
              
            </div>
            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
              <button
                className="px-6 py-4 rounded-xl bg-surface-container-high text-on-surface font-headline font-bold uppercase tracking-wide flex items-center gap-3 hover:bg-surface-container-highest transition-all"
                onClick={() => setIsAddCategoryOpen(true)}
                type="button"
              >
                <span className="material-symbols-outlined" data-icon="category">
                  category
                </span>
                Manage Categories
              </button>
              <button
                className="px-8 py-4 rounded-xl bg-error text-white font-headline font-bold uppercase tracking-widest flex items-center gap-3 shadow-xl hover:opacity-90 active:scale-[0.98] transition-all"
                onClick={openAddMenuModal}
                type="button"
              >
                <span className="material-symbols-outlined" data-icon="add">
                  add
                </span>
                Add Item
              </button>
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="col-span-1 rounded-lg border border-outline-variant bg-surface-container-lowest p-6 space-y-4">
              <p className="text-[10px] font-headline font-bold uppercase tracking-widest text-on-surface-variant">Active Items</p>
              <h3 className="text-5xl font-headline font-extrabold text-on-surface">{activeItemsCount}</h3>
            </div>
            <div className="col-span-1 rounded-lg border border-outline-variant bg-surface-container-lowest p-6 space-y-4">
              <p className="text-[10px] font-headline font-bold uppercase tracking-widest text-on-surface-variant">Average Price</p>
              <h3 className="text-5xl font-headline font-extrabold text-on-surface">{formatPrice(averagePrice)}</h3>
            </div>
            <div className="col-span-1 md:col-span-2 rounded-lg border border-outline-variant bg-surface-container-lowest p-6">
              <div className="space-y-4 relative z-10">
                <p className="text-[10px] font-headline font-bold uppercase tracking-widest text-on-surface-variant">Top Category</p>
                <h3 className="text-5xl font-headline font-extrabold text-on-surface uppercase">{topCategory}</h3>
              </div>
            </div>
          </section>

          <section className="flex flex-wrap items-center gap-3 bg-surface-container-low p-2 rounded-2xl">
            {categoryOptions.map((category) => (
              <button
                className={
                  activeCategory === category
                    ? "px-6 py-2.5 rounded-xl bg-surface-container-highest text-primary font-label font-bold text-sm tracking-wide"
                    : "px-6 py-2.5 rounded-xl text-on-surface-variant hover:bg-surface-container-high font-label font-medium text-sm tracking-wide transition-colors"
                }
                key={category}
                onClick={() => setActiveCategory(category)}
                type="button"
              >
                {category}
              </button>
            ))}
          </section>

          {menuActionError ? (
            <section className="rounded-2xl border border-error/20 bg-error-container/20 px-5 py-4">
              <p className="text-sm text-error">{menuActionError}</p>
            </section>
          ) : null}

          <section className="bg-surface-container-lowest rounded-lg border border-outline-variant overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-inverse-surface text-on-tertiary">
                    <th className="px-8 py-6 text-[10px] font-headline font-bold uppercase tracking-[0.2em]">
                      Item Details
                    </th>
                    <th className="px-8 py-6 text-[10px] font-headline font-bold uppercase tracking-[0.2em]">Category</th>
                    <th className="px-8 py-6 text-[10px] font-headline font-bold uppercase tracking-[0.2em]">Price</th>
                    <th className="px-8 py-6 text-[10px] font-headline font-bold uppercase tracking-[0.2em]">
                      Availability
                    </th>
                    <th className="px-8 py-6 text-[10px] font-headline font-bold uppercase tracking-[0.2em] text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {menuError ? (
                    <tr>
                      <td className="px-8 py-10" colSpan={5}>
                        <div className="flex items-center justify-between gap-4">
                          <p className="text-sm text-error">{menuError}</p>
                          <button
                            className="px-4 py-2 rounded-lg bg-surface-container-high text-on-surface text-xs font-bold uppercase tracking-wide"
                            onClick={loadMenuItems}
                            type="button"
                          >
                            Retry
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : null}

                  {!menuError && (isLoadingMenu || isMenuSyncing) ? (
                    <tr>
                      <td className="px-8 py-10 text-sm text-on-surface-variant" colSpan={5}>
                        Loading menu items...
                      </td>
                    </tr>
                  ) : null}

                  {!isLoadingMenu && !isMenuSyncing && !menuError && filteredItems.length === 0 ? (
                    <tr>
                      <td className="px-8 py-10 text-sm text-on-surface-variant" colSpan={5}>
                        No items found for the current filters.
                      </td>
                    </tr>
                  ) : null}

                  {!menuError
                    ? paginatedItems.map((item, index) => {
                        const itemName = getItemName(item);
                        const itemDescription = getItemDescription(item);
                        const categoryLabel = getCategoryLabel(item, categoryNameById);
                        const available = isItemAvailable(item);
                        const imageUrl = typeof item?.image_url === "string" ? item.image_url.trim() : "";
                        const absoluteIndex = (currentPage - 1) * pageSize + index;
                        const menuId = getMenuItemId(item);
                        const isDeletingRow = String(isDeletingMenuId) === String(menuId);
                        const keyValue = item?.menu_id ?? item?.created_at ?? `${itemName}-${absoluteIndex}`;

                        return (
                          <tr className="hover:bg-surface transition-colors group" key={keyValue}>
                            <td className="px-8 py-6">
                              <div className="flex items-center gap-4">
                                <div className="w-14 h-14 rounded-xl bg-surface-container-highest overflow-hidden flex items-center justify-center">
                                  {imageUrl ? (
                                    <img alt={itemName} className="w-full h-full object-cover" src={imageUrl} />
                                  ) : (
                                    <span className="font-headline font-bold text-on-surface-variant">
                                      {itemName.slice(0, 1).toUpperCase()}
                                    </span>
                                  )}
                                </div>
                                <div>
                                  <p className="font-headline font-bold text-on-surface tracking-tight">{itemName}</p>
                                  <p className="text-xs text-on-surface-variant/60 font-label">{itemDescription}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-8 py-6">
                              <span className="px-3 py-1 rounded-full bg-surface-container-highest text-[10px] font-headline font-bold uppercase text-on-surface-variant">
                                {categoryLabel}
                              </span>
                            </td>
                            <td className="px-8 py-6">
                              <p className="font-headline font-bold text-xl text-on-surface">{formatPrice(item?.price)}</p>
                            </td>
                            <td className="px-8 py-6">
                              <span
                                className={
                                  available
                                    ? "px-3 py-1 rounded-full bg-tertiary-container text-[10px] font-headline font-bold uppercase text-on-tertiary-container"
                                    : "px-3 py-1 rounded-full bg-error-container text-[10px] font-headline font-bold uppercase text-on-error-container"
                                }
                              >
                                {available ? "Available" : "Unavailable"}
                              </span>
                            </td>
                            <td className="px-8 py-6 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  className="p-2 rounded-lg bg-surface-container-highest text-on-surface hover:text-primary disabled:opacity-50"
                                  disabled={isDeletingRow}
                                  onClick={() => onEditMenuItem(item)}
                                  title={`Edit ${itemName}`}
                                  type="button"
                                >
                                  <span className="material-symbols-outlined" data-icon="edit">
                                    edit
                                  </span>
                                </button>
                                <button
                                  className="p-2 rounded-lg bg-surface-container-highest text-on-surface hover:text-error disabled:opacity-50"
                                  disabled={isDeletingRow}
                                  onClick={() => onDeleteMenuItem(item)}
                                  title={isDeletingRow ? "Deleting item..." : `Delete ${itemName}`}
                                  type="button"
                                >
                                  <span className="material-symbols-outlined" data-icon="delete">
                                    {isDeletingRow ? "hourglass_top" : "delete"}
                                  </span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    : null}
                </tbody>
              </table>
            </div>
          </section>

          <footer className="flex items-center justify-between pb-10">
            <p className="text-on-surface-variant/50 text-xs font-label uppercase tracking-widest">
              Showing {filteredItems.length ? (currentPage - 1) * pageSize + 1 : 0}-
              {Math.min(currentPage * pageSize, filteredItems.length)} of {filteredItems.length} Items
            </p>
            <div className="flex items-center gap-2">
              <button
                className="w-10 h-10 flex items-center justify-center rounded-lg bg-surface-container-high text-on-surface-variant disabled:opacity-30"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                type="button"
              >
                <span className="material-symbols-outlined">chevron_left</span>
              </button>
              <button className="w-10 h-10 flex items-center justify-center rounded-lg bg-primary text-on-primary font-headline font-bold">
                {currentPage}
              </button>
              <button className="h-10 rounded-lg px-3 text-xs font-bold uppercase tracking-wider text-on-surface-variant" type="button">
                of {totalPages}
              </button>
              <button
                className="w-10 h-10 flex items-center justify-center rounded-lg bg-surface-container-high text-on-surface-variant disabled:opacity-30"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                type="button"
              >
                <span className="material-symbols-outlined text-error">chevron_right</span>
              </button>
            </div>
          </footer>
        </div>

       
      </main>

      <AddCategoryModal isOpen={isAddCategoryOpen} onClose={() => setIsAddCategoryOpen(false)} onSave={loadMenuItems} />
      <AddMenuModal
        categoryOptions={addMenuCategoryOptions}
        editingItem={editingMenuItem}
        isOpen={isAddMenuOpen}
        onAdd={onSaveMenuItem}
        onClose={closeAddMenuModal}
      />
    </div>
  );
}

export default Menu;
