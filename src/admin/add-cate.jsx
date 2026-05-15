import { useCallback, useEffect, useMemo, useState } from "react";
import "./index.css";
import { deleteCategory, fetchMenuCategories, fetchMenuItems, insertCategory, updateCategory } from "../createClient.js";
import { startLoadingCap } from "../utils/loadingCap.js";

const ICON_OPTIONS = [
  "local_bar",
  "restaurant",
  "bakery_dining",
  "icecream",
  "lunch_dining",
  "local_pizza",
  "fastfood",
  "coffee",
  "cake",
];

function AddCategoryModal({ isOpen, onClose, onSave }) {
  const [categoryName, setCategoryName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedIcon, setSelectedIcon] = useState("restaurant");
  const [searchTerm, setSearchTerm] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [categories, setCategories] = useState([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(false);
  const [syncError, setSyncError] = useState("");

  const isEditing = editingId !== null;
  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filteredCategories = useMemo(() => {
    if (!normalizedSearch) {
      return categories;
    }

    return categories.filter((category) => {
      const text = `${category.name} ${category.description}`.toLowerCase();
      return text.includes(normalizedSearch);
    });
  }, [categories, normalizedSearch]);

  const totalItems = categories.reduce((sum, category) => sum + category.itemCount, 0);

  const loadCategories = useCallback(async () => {
    setIsLoadingCategories(true);
    setSyncError("");
    const cancelLoadingCap = startLoadingCap(() => {
      setIsLoadingCategories(false);
    });

    try {
      const [categoryResult, menuItemsResult] = await Promise.all([fetchMenuCategories(), fetchMenuItems()]);

      if (categoryResult.error) {
        setCategories([]);
        setSyncError(categoryResult.error.message || "Unable to load categories.");
        return;
      }

      const menuItems = Array.isArray(menuItemsResult.items) ? menuItemsResult.items : [];
      const itemCountByCategory = menuItems.reduce((accumulator, item) => {
        const categoryId = Number(item?.category_id);
        if (!Number.isFinite(categoryId) || categoryId <= 0) {
          return accumulator;
        }
        accumulator[categoryId] = (accumulator[categoryId] ?? 0) + 1;
        return accumulator;
      }, {});

      const nextCategories = (Array.isArray(categoryResult.categories) ? categoryResult.categories : [])
        .map((category) => ({
          id: category.id,
          name: category.label,
          description: `Category ID: ${category.id}`,
          icon: "category",
          itemCount: itemCountByCategory[category.id] ?? 0,
        }))
        .sort((first, second) => first.id - second.id);

      setCategories(nextCategories);
      onSave?.(nextCategories);
    } catch (error) {
      setCategories([]);
      setSyncError(error?.message || "Unable to load categories.");
    } finally {
      cancelLoadingCap();
      setIsLoadingCategories(false);
    }
  }, [onSave]);

  const resetForm = () => {
    setCategoryName("");
    setDescription("");
    setSelectedIcon("restaurant");
    setEditingId(null);
  };

  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadCategories();
    }
  }, [isOpen, loadCategories]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSyncError("");

    const trimmedName = categoryName.trim();

    if (!trimmedName) {
      return;
    }

    if (isEditing) {
      const result = await updateCategory(editingId, trimmedName);

      if (result.error) {
        setSyncError(result.error.message || "Unable to update category.");
        return;
      }
    } else {
      const result = await insertCategory(trimmedName);

      if (result.error) {
        setSyncError(result.error.message || "Unable to add category.");
        return;
      }
    }

    await loadCategories();
    resetForm();
  };

  const handleEdit = (category) => {
    setCategoryName(category.name);
    setDescription(category.description);
    setSelectedIcon(category.icon);
    setEditingId(category.id);
  };

  const handleDelete = async (category) => {
    const linkedItems = Number(category?.itemCount) || 0;
    const categoryLabel = category?.name ?? "this category";
    const confirmationMessage =
      linkedItems > 0
        ? `Delete "${categoryLabel}"? This will also delete ${linkedItems} menu item${linkedItems === 1 ? "" : "s"} in this category.`
        : `Delete "${categoryLabel}"?`;

    const isConfirmed = typeof window === "undefined" ? true : window.confirm(confirmationMessage);

    if (!isConfirmed) {
      return;
    }

    setSyncError("");

    const result = await deleteCategory(category.id);

    if (result.error) {
      setSyncError(result.error.message || "Unable to delete category.");
      return;
    }

    await loadCategories();

    if (editingId === category.id) {
      resetForm();
    }
  };

  const handleClose = () => {
    resetForm();
    setSearchTerm("");
    onClose?.();
  };

  const handleOverlayClick = () => {
    handleClose();
  };

  const handleDialogClick = (event) => {
    event.stopPropagation();
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-surface-container-highest/30 p-4 sm:p-6" onClick={handleOverlayClick}>
      <div
        className="relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest shadow-xl lg:flex-row"
        onClick={handleDialogClick}
      >
        <div className="custom-scrollbar w-full overflow-y-auto border-b border-outline-variant bg-surface-container-lowest p-6 lg:w-2/5 lg:border-b-0 lg:border-r lg:p-8">
          <header className="mb-8">
            <h1 className="font-headline text-3xl font-black uppercase tracking-tight text-on-surface">
              {isEditing ? "Update Category" : "Manage Category"}
            </h1>
            <p className="mt-1 text-xs font-bold uppercase tracking-widest text-on-surface-variant">
              Menu categories / session admin
            </p>
          </header>

          <form className="space-y-8" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <label className="font-headline text-xs font-bold uppercase tracking-widest text-on-surface-variant" htmlFor="category_name">
                Category Name
              </label>
              <input
                className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest p-4 text-on-surface placeholder:text-on-surface-variant transition-all focus:outline-none focus:ring-1 focus:ring-primary"
                id="category_name"
                onChange={(event) => setCategoryName(event.target.value)}
                placeholder="e.g. Burger Production"
                required
                type="text"
                value={categoryName}
              />
            </div>

            <div className="space-y-2">
              <label className="font-headline text-xs font-bold uppercase tracking-widest text-on-surface-variant" htmlFor="category_description">
                Description
              </label>
              <textarea
                className="w-full resize-none rounded-lg border border-outline-variant bg-surface-container-lowest p-4 text-on-surface placeholder:text-on-surface-variant transition-all focus:outline-none focus:ring-1 focus:ring-primary"
                id="category_description"
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Short category notes..."
                rows="3"
                value={description}
              ></textarea>
            </div>

            <div className="space-y-4">
              <label className="font-headline text-xs font-bold uppercase tracking-widest text-on-surface-variant">Icon Picker</label>
              <div className="grid grid-cols-5 gap-3">
                {ICON_OPTIONS.map((icon) => {
                  const selected = icon === selectedIcon;

                  return (
                    <button
                      className={[
                        "group flex aspect-square items-center justify-center rounded-lg border transition-all",
                        selected
                          ? "border-error bg-error text-white"
                          : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-high",
                      ].join(" ")}
                      key={icon}
                      onClick={() => setSelectedIcon(icon)}
                      type="button"
                    >
                      <span className="material-symbols-outlined">{icon}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                className="w-full rounded-lg bg-error py-5 font-headline text-sm font-extrabold uppercase tracking-[0.2em] text-white transition-colors hover:opacity-90 active:scale-95"
                type="submit"
              >
                {isEditing ? "Update Category" : "Save Category"}
              </button>
              {isEditing ? (
                <button
                  className="rounded-lg border border-outline-variant bg-surface-container px-5 py-5 text-xs font-bold uppercase tracking-wider text-on-surface-variant transition-colors hover:bg-surface-container-high"
                  onClick={resetForm}
                  type="button"
                >
                  Cancel
                </button>
              ) : null}
            </div>
          </form>
        </div>

        <div className="custom-scrollbar flex-1 overflow-y-auto bg-surface-container-low p-6 lg:p-8">
          <div className="mb-8 flex items-start justify-between">
            <div className="flex-1">
              <h2 className="mb-1 font-headline text-2xl font-bold uppercase text-on-surface">Manage Categories</h2>
              <div className="flex items-center gap-2 text-sm font-light text-on-surface-variant">
                <span className="material-symbols-outlined text-[16px]">info</span>
                Existing categories in the system
              </div>
            </div>
            <button
              aria-label="Close manage categories modal"
              className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
              onClick={handleClose}
              type="button"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          <div className="group relative mb-10">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
            <input
              className="w-full rounded-full border border-outline-variant bg-surface-container-lowest py-4 pl-12 pr-6 text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search categories..."
              type="text"
              value={searchTerm}
            />
          </div>

          <div className="space-y-4">
            {filteredCategories.map((category, index) => (
              <div
                className={[
                  "group flex items-center justify-between rounded-lg border border-outline-variant p-5 transition-colors",
                  "bg-surface-container-lowest hover:bg-surface",
                ].join(" ")}
                key={category.id}
              >
                <div className="flex items-center gap-6">
                  <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-surface-container-highest">
                    <span className="material-symbols-outlined text-3xl text-on-surface-variant">{category.icon}</span>
                  </div>
                  <div>
                    <h3 className="font-headline text-lg font-bold uppercase text-on-surface">{category.name}</h3>
                    <p className="font-body text-xs font-medium text-on-surface-variant">{category.itemCount} ACTIVE ITEMS</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                  <button
                    className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
                    onClick={() => handleEdit(category)}
                    type="button"
                  >
                    <span className="material-symbols-outlined">edit</span>
                  </button>
                  <button
                    className="rounded-lg bg-error px-3 py-2 text-white transition-colors hover:opacity-90"
                    onClick={() => handleDelete(category)}
                    type="button"
                  >
                    <span className="material-symbols-outlined">delete</span>
                  </button>
                </div>
              </div>
            ))}

            {!filteredCategories.length ? (
              <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-6 text-sm text-on-surface-variant">
                No categories found for "{searchTerm}".
              </div>
            ) : null}
            {isLoadingCategories ? (
              <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-6 text-sm text-on-surface-variant">
                Loading categories from Supabase...
              </div>
            ) : null}
            {syncError ? (
              <div className="rounded-lg border border-error/30 bg-error/10 p-6 text-sm text-error">{syncError}</div>
            ) : null}
          </div>

          <div className="sticky bottom-0 left-0 right-0 mt-8 flex items-center justify-between rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
            <div className="flex items-center gap-8">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Total Categories</p>
                <p className="font-headline text-2xl font-extrabold text-on-surface">{String(categories.length).padStart(2, "0")}</p>
              </div>
              <div className="h-8 w-px bg-outline-variant/30"></div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Total Items</p>
                <p className="font-headline text-2xl font-extrabold text-on-surface">{totalItems}</p>
              </div>
            </div>
            <button
              className="rounded-lg border border-outline-variant bg-surface-container px-6 py-2 text-xs font-bold uppercase tracking-wider text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
              type="button"
            >
              Export CSV
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AddCategoryModal;

