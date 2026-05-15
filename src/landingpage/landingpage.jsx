import { useEffect, useMemo, useState } from "react";
import { fetchMenuCategoriesFromSupabaseTable, fetchMenuItemsFromSupabaseTable } from "../createClient.js";

const categoryFilterPresets = [
  { icon: "lunch_dining", label: "Burgers" },
  { icon: "local_pizza", label: "Pizza" },
  { icon: "set_meal", label: "Sushi" },
  { icon: "ramen_dining", label: "Ramen" },
  { icon: "icecream", label: "Desserts" },
  { icon: "local_bar", label: "Beverages" },
];

const trendingMetaPresets = [
  { leftMetaIcon: "timer", leftMetaLabel: "15-20 MIN", rightMetaIcon: "local_fire_department", rightMetaLabel: "HIGH HEAT" },
  { leftMetaIcon: "timer", leftMetaLabel: "25-30 MIN", rightMetaIcon: "workspace_premium", rightMetaLabel: "ELITE" },
  { leftMetaIcon: "timer", leftMetaLabel: "10-15 MIN", rightMetaIcon: "eco", rightMetaLabel: "ORGANIC" },
  { leftMetaIcon: "timer", leftMetaLabel: "20-25 MIN", rightMetaIcon: "new_releases", rightMetaLabel: "NEW" },
];

function toMenuText(value, fallback = "") {
  const normalized = String(value ?? "").trim();
  return normalized || fallback;
}

function readMenuField(record, candidates = []) {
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

function toMenuPrice(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function normalizeCategoryKey(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ");
}

function singularizeCategoryKey(value) {
  const normalized = normalizeCategoryKey(value);
  if (normalized.length > 3 && normalized.endsWith("s")) {
    return normalized.slice(0, -1);
  }
  return normalized;
}

function toPositiveCategoryId(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : null;
}

function extractCategoryId(value) {
  if (Array.isArray(value)) {
    for (const entry of value) {
      const nestedId = extractCategoryId(entry);
      if (nestedId) {
        return nestedId;
      }
    }
    return null;
  }

  if (value && typeof value === "object") {
    return (
      toPositiveCategoryId(readMenuField(value, ["category_id", "categoryId", "id"])) ??
      toPositiveCategoryId(value?.category_id) ??
      toPositiveCategoryId(value?.id)
    );
  }

  return toPositiveCategoryId(value);
}

function extractCategoryLabel(value) {
  if (typeof value === "string") {
    return value.trim();
  }

  if (Array.isArray(value)) {
    for (const entry of value) {
      const nestedLabel = extractCategoryLabel(entry);
      if (nestedLabel) {
        return nestedLabel;
      }
    }
    return "";
  }

  if (value && typeof value === "object") {
    return toMenuText(readMenuField(value, ["name", "label", "category_name", "item_category", "product_category", "title"]));
  }

  return "";
}

function resolveMenuCategory(record) {
  const directCategory = extractCategoryLabel(
    readMenuField(record, ["category_name", "category", "item_category", "product_category", "menu_category"]),
  );
  if (directCategory) {
    return directCategory;
  }

  const relationKeys = ["category", "categories", "Category", "product_category"];
  for (const relationKey of relationKeys) {
    const relationCategory = extractCategoryLabel(record?.[relationKey]);
    if (relationCategory) {
      return relationCategory;
    }
  }

  return "Uncategorized";
}

function resolveMenuCategoryId(record) {
  const directCategoryId = toPositiveCategoryId(
    readMenuField(record, ["category_id", "categoryId", "categories_id", "categoryid"]),
  );
  if (directCategoryId) {
    return directCategoryId;
  }

  const directCategoryFieldId = extractCategoryId(readMenuField(record, ["category", "categories", "Category", "product_category"]));
  if (directCategoryFieldId) {
    return directCategoryFieldId;
  }

  const relationKeys = ["category", "categories", "Category", "product_category"];
  for (const relationKey of relationKeys) {
    const relationCategoryId = extractCategoryId(record?.[relationKey]);
    if (relationCategoryId) {
      return relationCategoryId;
    }
  }

  return null;
}

function resolveCategoryIcon(label) {
  const normalized = singularizeCategoryKey(label);
  const presetMatch = categoryFilterPresets.find(
    (categoryItem) => singularizeCategoryKey(categoryItem.label) === normalized,
  );

  return presetMatch?.icon ?? "restaurant";
}

function doesMenuItemMatchFilter(menuItem, activeFilter) {
  if (!activeFilter || activeFilter.key === "all") {
    return true;
  }

  if (activeFilter.categoryId && menuItem.categoryId) {
    return menuItem.categoryId === activeFilter.categoryId;
  }

  const normalizedSelected = normalizeCategoryKey(activeFilter.label);
  const normalizedMenuCategory = normalizeCategoryKey(menuItem.category);
  if (!normalizedMenuCategory) {
    return false;
  }

  if (normalizedMenuCategory === normalizedSelected) {
    return true;
  }

  return singularizeCategoryKey(normalizedMenuCategory) === singularizeCategoryKey(normalizedSelected);
}

function formatPhpPrice(value) {
  return `\u20B1${toMenuPrice(value).toFixed(2)}`;
}

function toMenuTimestamp(value) {
  const rawValue = String(value ?? "").trim();

  if (!rawValue) {
    return null;
  }

  const parsedTimestamp = new Date(rawValue).getTime();
  return Number.isFinite(parsedTimestamp) ? parsedTimestamp : null;
}

function resolveMenuTitle(record, index = 0) {
  const directTitle = toMenuText(
    readMenuField(record, ["productname", "product_name", "productName", "name", "item_name", "menu_name", "title"]),
  );

  if (directTitle) {
    return directTitle;
  }

  const relationKeys = ["Product", "product", "products", "Products", "item", "Item", "menu", "Menu"];

  for (const relationKey of relationKeys) {
    const relationValue = record?.[relationKey];
    const relationRows = Array.isArray(relationValue) ? relationValue : relationValue ? [relationValue] : [];

    for (const relationRow of relationRows) {
      const relationTitle = toMenuText(
        readMenuField(relationRow, ["productname", "product_name", "productName", "name", "item_name", "title"]),
      );

      if (relationTitle) {
        return relationTitle;
      }
    }
  }

  return `Menu Item ${index + 1}`;
}

function normalizeMenuItem(record, index = 0) {
  const id = toMenuText(readMenuField(record, ["menu_id", "id", "item_id"]), `menu-item-${index + 1}`);
  const title = resolveMenuTitle(record, index);
  const categoryId = resolveMenuCategoryId(record);
  const category = resolveMenuCategory(record);
  const description = toMenuText(
    readMenuField(record, ["description", "item_description", "details"]),
    "Signature menu item from Andrei Bites.",
  );
  const image = toMenuText(readMenuField(record, ["image_url", "image", "photo_url"]), "");
  const price = toMenuPrice(readMenuField(record, ["price", "item_price", "unit_price"]), 0);
  const createdAtTimestamp = toMenuTimestamp(
    readMenuField(record, ["created_at", "createdAt", "date_created", "inserted_at", "updated_at"]),
  );
  const numericId = Number(id);

  return {
    id,
    title,
    categoryId,
    category,
    description,
    image,
    price,
    createdAtTimestamp,
    numericId: Number.isFinite(numericId) && numericId > 0 ? numericId : null,
    sourceIndex: index,
  };
}

function LandingPage({
  onGetStarted,
  onDeployOrder,
  onCartClick,
  onBrowseAllAssets,
  onAddToOrder,
}) {
  const [menuTableItems, setMenuTableItems] = useState([]);
  const [menuCategories, setMenuCategories] = useState([]);
  const [menuTableLoading, setMenuTableLoading] = useState(true);
  const [menuTableError, setMenuTableError] = useState("");
  const [activeCategoryKey, setActiveCategoryKey] = useState("all");

  useEffect(() => {
    let isMounted = true;
    let intervalId = null;

    const loadMenuItems = async (silent = false) => {
      if (!silent) {
        setMenuTableLoading(true);
      }
      setMenuTableError("");

      try {
        const [menuItemsResult, menuCategoriesResult] = await Promise.all([
          fetchMenuItemsFromSupabaseTable(),
          fetchMenuCategoriesFromSupabaseTable(),
        ]);
        const { items, error } = menuItemsResult;

        if (!isMounted) {
          return;
        }

        if (error) {
          setMenuTableItems([]);
          setMenuTableError(error.message || "Unable to load menu table.");
          return;
        }

        setMenuTableItems(Array.isArray(items) ? items : []);
        setMenuCategories(Array.isArray(menuCategoriesResult?.categories) ? menuCategoriesResult.categories : []);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setMenuTableItems([]);
        setMenuCategories([]);
        setMenuTableError(error?.message || "Unable to load menu table.");
      } finally {
        if (isMounted && !silent) {
          setMenuTableLoading(false);
        }
      }
    };

    void loadMenuItems(false);
    intervalId = window.setInterval(() => {
      void loadMenuItems(true);
    }, 30000);

    return () => {
      isMounted = false;
      if (intervalId) {
        window.clearInterval(intervalId);
      }
    };
  }, []);

  const sortedMenuItems = useMemo(() => {
    const normalizedItems = (Array.isArray(menuTableItems) ? menuTableItems : []).map((item, index) => normalizeMenuItem(item, index));

    return [...normalizedItems].sort((firstItem, secondItem) => {
      const firstTimestamp = firstItem.createdAtTimestamp ?? -1;
      const secondTimestamp = secondItem.createdAtTimestamp ?? -1;

      if (firstTimestamp !== secondTimestamp) {
        return secondTimestamp - firstTimestamp;
      }

      const firstNumericId = firstItem.numericId ?? -1;
      const secondNumericId = secondItem.numericId ?? -1;

      if (firstNumericId !== secondNumericId) {
        return secondNumericId - firstNumericId;
      }

      return secondItem.sourceIndex - firstItem.sourceIndex;
    });
  }, [menuTableItems]);

  const categoryLabelById = useMemo(() => {
    return new Map(
      (Array.isArray(menuCategories) ? menuCategories : [])
        .map((categoryRow) => ({
          id: toPositiveCategoryId(categoryRow?.id),
          label: toMenuText(categoryRow?.label),
        }))
        .filter((categoryRow) => categoryRow.id && categoryRow.label)
        .map((categoryRow) => [categoryRow.id, categoryRow.label]),
    );
  }, [menuCategories]);

  const resolvedMenuItems = useMemo(() => {
    return sortedMenuItems.map((menuItem) => {
      const tableCategoryLabel = menuItem.categoryId ? categoryLabelById.get(menuItem.categoryId) : "";
      return {
        ...menuItem,
        category: tableCategoryLabel || menuItem.category,
      };
    });
  }, [categoryLabelById, sortedMenuItems]);

  const filterCategoryItems = useMemo(() => {
    const tableCategoryItems = (Array.isArray(menuCategories) ? menuCategories : [])
      .map((categoryRow) => ({
        categoryId: toPositiveCategoryId(categoryRow?.id),
        label: toMenuText(categoryRow?.label),
      }))
      .filter((categoryRow) => categoryRow.categoryId && categoryRow.label)
      .map((categoryRow) => ({
        key: `id-${categoryRow.categoryId}`,
        categoryId: categoryRow.categoryId,
        label: categoryRow.label,
        icon: resolveCategoryIcon(categoryRow.label),
      }));

    if (tableCategoryItems.length > 0) {
      return [{ key: "all", categoryId: null, label: "All", icon: "apps" }, ...tableCategoryItems];
    }

    const fallbackCategoryItems = [];
    const seenKeys = new Set();

    for (const menuItem of resolvedMenuItems) {
      const categoryLabel = toMenuText(menuItem.category);
      const categoryKey = singularizeCategoryKey(categoryLabel);

      if (!categoryKey || seenKeys.has(categoryKey)) {
        continue;
      }

      seenKeys.add(categoryKey);
      fallbackCategoryItems.push({
        key: `label-${categoryKey}`,
        categoryId: null,
        label: categoryLabel,
        icon: resolveCategoryIcon(categoryLabel),
      });
    }

    return [{ key: "all", categoryId: null, label: "All", icon: "apps" }, ...fallbackCategoryItems];
  }, [menuCategories, resolvedMenuItems]);

  const activeCategoryFilter = useMemo(() => {
    return filterCategoryItems.find((categoryItem) => categoryItem.key === activeCategoryKey) ?? filterCategoryItems[0] ?? {
      key: "all",
      categoryId: null,
      label: "All",
      icon: "apps",
    };
  }, [activeCategoryKey, filterCategoryItems]);

  useEffect(() => {
    const activeCategoryExists = filterCategoryItems.some((categoryItem) => categoryItem.key === activeCategoryKey);

    if (!activeCategoryExists) {
      setActiveCategoryKey("all");
    }
  }, [activeCategoryKey, filterCategoryItems]);

  const filteredMenuItems = useMemo(
    () => resolvedMenuItems.filter((menuItem) => doesMenuItemMatchFilter(menuItem, activeCategoryFilter)),
    [activeCategoryFilter, resolvedMenuItems],
  );

  const featuredMenuItem = filteredMenuItems[0] ?? null;
  const trendingMenuItems = useMemo(() => {
    return filteredMenuItems.slice(1, 5).map((item, index) => ({
      ...item,
      leftMetaIcon: trendingMetaPresets[index]?.leftMetaIcon ?? "timer",
      leftMetaLabel: trendingMetaPresets[index]?.leftMetaLabel ?? "MENU ITEM",
      rightMetaIcon: trendingMetaPresets[index]?.rightMetaIcon ?? "workspace_premium",
      rightMetaLabel: trendingMetaPresets[index]?.rightMetaLabel ?? "AVAILABLE",
    }));
  }, [filteredMenuItems]);
  const hasMenuDisplayItems = Boolean(featuredMenuItem) || trendingMenuItems.length > 0;

  return (
    <div className="bg-background text-on-surface font-body selection:bg-error-container selection:text-white">
      {/* Top Navigation Bar */}
      <nav className="fixed top-0 z-50 flex h-16 w-full max-w-none items-center justify-between border-b border-outline-variant/50 bg-surface px-4 sm:h-20 sm:px-6 lg:px-12">
        <div className="flex items-center gap-4 sm:gap-8 lg:gap-12">
          <div className="font-headline text-base font-black italic tracking-tight uppercase text-error sm:text-2xl sm:tracking-tighter">
            ANDREI BITES
          </div>
        
        </div>

        <div className="flex items-center gap-2 sm:gap-4 lg:gap-6">
          <div className="group relative hidden md:block">
          
       
          </div>
          <button
            className="rounded-full p-2 transition-all duration-200 hover:bg-surface-container active:scale-95"
            onClick={() => onCartClick?.()}
            type="button"
          >
            <span className="material-symbols-outlined text-on-surface">shopping_cart</span>
          </button>
          <button
            className="rounded-full p-2 transition-all duration-200 hover:bg-surface-container active:scale-95"
            onClick={() => onGetStarted?.()}
            type="button"
          >
            <span className="material-symbols-outlined text-on-surface">account_circle</span>
          </button>
        </div>
      </nav>

      {/* Main Content Canvas */}
      <main className="min-h-screen pb-12 pt-16 lg:pt-20">
        <div className="mx-auto max-w-[1600px] space-y-10 px-4 py-6 sm:space-y-12 sm:px-6 sm:py-8 lg:space-y-16 lg:px-12 lg:py-10">
          {/* Hero Section */}
          <section className="group relative h-[460px] overflow-hidden rounded-xl border border-outline-variant/30 sm:h-[550px]">
            <div
              className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
              data-alt={featuredMenuItem ? `${featuredMenuItem.title} menu hero` : "Menu hero background"}
              style={{
                backgroundImage: featuredMenuItem?.image ? `url('${featuredMenuItem.image}')` : "none",
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#fff8f6] via-[#fff8f6]/80 to-transparent" />
            <div className="relative flex h-full max-w-2xl flex-col justify-center px-5 py-10 sm:px-8 lg:px-16">
              <span className="mb-3 font-label text-xs font-bold uppercase tracking-[0.2em] text-on-surface-variant sm:mb-4 sm:text-sm">
                NEW DEPLOYMENT
              </span>
              <h1 className="mb-4 font-headline text-4xl font-black uppercase leading-none tracking-tight text-on-surface sm:mb-6 sm:text-6xl sm:tracking-tighter lg:text-7xl">
                {featuredMenuItem ? featuredMenuItem.title : "MENU"} <br />{" "}
                <span className="text-error">{featuredMenuItem ? "LATEST ITEM" : "SYNCING..."}</span>
              </h1>
              <p className="mb-6 max-w-md text-sm leading-relaxed text-on-surface-variant sm:mb-10 sm:text-base lg:text-lg">
                {featuredMenuItem
                  ? featuredMenuItem.description
                  : menuTableLoading
                    ? "Loading newest product from Menu table..."
                    : "No menu items found yet. Add a product to show it here automatically."}
              </p>
              <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-6">
                <button
                  className="flex items-center gap-2 rounded-lg bg-error px-6 py-3 font-label text-xs font-bold uppercase tracking-widest text-on-primary transition-all hover:bg-error/90 sm:gap-3 sm:px-10 sm:py-5 sm:text-sm"
                  onClick={() => onDeployOrder?.()}
                  type="button"
                >
                  DEPLOY ORDER <span className="material-symbols-outlined text-lg">bolt</span>
                </button>
                <div className="font-headline text-2xl font-black text-on-surface sm:text-3xl">
                  {featuredMenuItem ? formatPhpPrice(featuredMenuItem.price) : "--"}
                </div>
              </div>
            </div>
          </section>

          {/* Promo Banners Grid */}
          <section className="grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="group relative h-56 overflow-hidden rounded-xl border border-outline-variant/50 bg-surface-container-low sm:h-64">
              <div
                className="absolute inset-0 bg-cover bg-center opacity-60 transition-transform duration-500 group-hover:scale-105"
                data-alt="High-end pepperoni pizza with glowing edge highlights"
                style={{
                  backgroundImage:
                    "url('https://lh3.googleusercontent.com/aida-public/AB6AXuCjt6VLbROMS6K9brmZctQTWZBJxEDK22wZ1ZzRdt69HBQcZTnJNjOdglkGBaCSXVtuo9kH-YnUzqYJFRQdTyNjUT9hqwP4aFBvPL8-5nkITIweQbERsuSX87Tb8sB4DYcvHpGEbL3jmtchsWMPmdCXmg9dWIj3ZZfC4SllFfTGtHX-mVnO7PTKNXFn9WwOFVTZPiZlb8ZEjZP33zoZL0pv8OwHgOjJHW-qKUezSDvxqWFSVOMlYZJzEieFJdkUFkWLgjTEspHKvr4')",
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#fff8f6]/90 to-transparent" />
              <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8">
                <h2 className="font-headline text-2xl font-black uppercase tracking-tight text-on-surface sm:text-3xl">
                  2-FOR-1 TUESDAYS
                </h2>
                <p className="mt-2 font-label text-sm font-bold uppercase tracking-widest text-on-surface-variant">
                  Double the velocity. Half the cost.
                </p>
              </div>
            </div>

            <div className="group relative h-56 overflow-hidden rounded-xl border border-outline-variant/50 bg-surface-container-low sm:h-64">
              <div
                className="absolute inset-0 bg-cover bg-center opacity-60 transition-transform duration-500 group-hover:scale-105"
                data-alt="Aesthetic sushi platter with dark lighting"
                style={{
                  backgroundImage:
                    "url('https://lh3.googleusercontent.com/aida-public/AB6AXuDmuCvRl0MiNWt4wAlNfxK0MTI3f3aSPYhWrem5mUb3mtT5TGvwEsG9GQecthkv9Q29VAtdXSpYbw2rsrbBpToBCa2CUi2u3VQJSRaw5K1cpPo4AWT_-8UpewgePwmADRld-prjF0kiSEXImGYrSHqpf6DQvFlkLhlXVjLY1Po-p05ROSrjGiSSpJz3WMGQcBOZFuQsMmcQU_78kpQVhrVquUq81AleO4gNUcVDiLUmpvsMQI6h5M8vLJA0LG-2JdBMZiabOHn49Fs')",
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#fff8f6]/90 to-transparent" />
              <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8">
                <h2 className="font-headline text-2xl font-black uppercase tracking-tight text-on-surface sm:text-3xl">
                  MIDNIGHT SUSHI RUN
                </h2>
                <p className="mt-2 font-label text-sm font-bold uppercase tracking-widest text-on-surface-variant">
                  Active 22:00 - 04:00. Elite delivery only.
                </p>
              </div>
            </div>
          </section>

          {/* The Arsenal Categories */}
          <section>
            <div className="mb-8 flex items-end justify-between border-l-4 border-error pl-4 sm:mb-10 sm:pl-6">
              <div>
                <h2 className="font-headline text-2xl font-black uppercase tracking-tight text-on-surface sm:text-3xl">
                  THE ARSENAL
                </h2>
                <p className="mt-1 font-body text-sm text-on-surface-variant">
                  Select your operational preference
                  {activeCategoryFilter.key !== "all" ? ` - ${activeCategoryFilter.label}` : ""}
                </p>
              </div>
              <button
                className="text-xs font-label uppercase tracking-widest text-on-surface-variant underline decoration-[#e4beba] decoration-2 underline-offset-8 transition-colors hover:text-on-surface"
                onClick={() => onBrowseAllAssets?.()}
                type="button"
              >
                Browse All Assets
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-6">
              {filterCategoryItems.map((categoryItem) => (
                <button
                  className={`group relative flex cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-xl border p-4 transition-colors duration-300 sm:gap-4 sm:p-8 ${
                    activeCategoryKey === categoryItem.key
                      ? "border-error bg-error text-on-primary"
                      : "border-outline-variant/50 bg-surface-container-low text-on-surface hover:border-error hover:text-on-primary"
                  }`}
                  key={categoryItem.key}
                  onClick={() => setActiveCategoryKey(categoryItem.key)}
                  type="button"
                >
                  {/* Back layer: red fills from bottom on hover */}
                  <div className="absolute inset-x-0 bottom-0 h-0 bg-error transition-all duration-500 ease-out group-hover:h-full" />
                  {/* Front: icon pops out, transparent so red shows through */}
                  <div
                    className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-full border shadow-sm transition-all duration-300 sm:h-16 sm:w-16 ${
                      activeCategoryKey === categoryItem.key
                        ? "-translate-y-3 scale-[1.4] border-white/30 text-on-primary shadow-2xl"
                        : "bg-surface text-error border-outline-variant/30 group-hover:-translate-y-3 group-hover:scale-[1.4] group-hover:border-error/30 group-hover:text-on-primary group-hover:shadow-2xl"
                    }`}
                  >
                    <span className="material-symbols-outlined text-2xl sm:text-4xl">{categoryItem.icon}</span>
                  </div>
                  {/* Label: front layer */}
                  <span
                    className={`relative z-10 font-label text-[10px] font-bold uppercase tracking-wide transition-all duration-300 sm:text-xs sm:tracking-widest ${
                      activeCategoryKey === categoryItem.key ? "-translate-y-1" : "group-hover:-translate-y-1"
                    }`}
                  >
                    {categoryItem.label}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Trending Now Section */}
          <section>
            <div className="mb-8 flex items-end justify-between border-l-4 border-error pl-4 sm:mb-10 sm:pl-6">
              <div>
                <h2 className="font-headline text-2xl font-black uppercase tracking-tight text-on-surface sm:text-3xl">
                  TRENDING NOW
                </h2>
                <p className="mt-1 font-body text-sm text-on-surface-variant">High-demand items currently in flight</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
              {featuredMenuItem ? (
                <div className="flex flex-col overflow-hidden rounded-xl border border-outline-variant/50 bg-surface transition-all duration-500 hover:border-error/50 shadow-sm md:row-span-2">
                  <div className="relative h-64 overflow-hidden sm:h-80">
                    {featuredMenuItem.image ? (
                      <img
                        alt={featuredMenuItem.title}
                        className="h-full w-full object-cover"
                        src={featuredMenuItem.image}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-surface-container-high">
                        <span className="material-symbols-outlined text-6xl text-on-surface-variant">restaurant</span>
                      </div>
                    )}
                    <div className="absolute left-4 top-4 rounded-full border border-outline-variant/50 bg-surface px-3 py-1.5 shadow-sm sm:left-6 sm:top-6 sm:px-4 sm:py-2">
                      <span className="font-label text-xs font-bold uppercase tracking-widest text-error">HOT UNIT</span>
                    </div>
                  </div>
                  <div className="flex flex-grow flex-col p-5 sm:p-8 lg:p-10">
                    <div className="mb-4 flex items-start justify-between">
                      <h3 className="font-headline text-xl font-black uppercase tracking-tight text-on-surface sm:text-2xl sm:tracking-tighter">
                        {featuredMenuItem.title}
                      </h3>
                      <div className="flex items-center gap-1 rounded-full border border-outline-variant/50 bg-surface-container-low px-3 py-1 text-xs font-bold text-on-surface">
                        <span className="material-symbols-outlined text-xs text-error" style={{ fontVariationSettings: '"FILL" 1' }}>
                          star
                        </span>{" "}
                        4.9
                      </div>
                    </div>
                    <p className="mb-6 text-sm leading-relaxed text-on-surface-variant sm:mb-8">{featuredMenuItem.description}</p>
                    <div className="mt-auto flex items-center justify-between">
                      <span className="font-headline text-2xl font-black text-on-surface sm:text-3xl">
                        {formatPhpPrice(featuredMenuItem.price)}
                      </span>
                      <button
                        className="flex items-center justify-center rounded-full border border-outline-variant/50 bg-surface-container-low p-3 text-on-surface transition-all hover:bg-error hover:text-on-primary sm:p-4"
                        onClick={() => onAddToOrder?.()}
                        type="button"
                      >
                        <span className="material-symbols-outlined">add_shopping_cart</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}

              {trendingMenuItems.map((menuItem) => (
                <div
                  className="group flex flex-col overflow-hidden rounded-xl border border-outline-variant/50 bg-surface transition-all hover:shadow-md"
                  key={menuItem.id}
                >
                  <div className="relative h-44 overflow-hidden sm:h-48">
                    {menuItem.image ? (
                      <img
                        alt={menuItem.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        src={menuItem.image}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-surface-container-high">
                        <span className="material-symbols-outlined text-5xl text-on-surface-variant">fastfood</span>
                      </div>
                    )}
                  </div>
                  <div className="p-5 sm:p-8">
                    <div className="mb-4 flex items-center justify-between">
                      <h4 className="font-headline text-lg font-black uppercase tracking-tight text-on-surface sm:text-xl sm:tracking-tighter">
                        {menuItem.title}
                      </h4>
                      <span className="font-headline text-lg font-bold text-error">{formatPhpPrice(menuItem.price)}</span>
                    </div>
                    <p className="mb-4 line-clamp-2 text-sm text-on-surface-variant">{menuItem.description}</p>
                    <div className="mb-6 flex flex-wrap items-center gap-3 sm:gap-4">
                      <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-outline font-label">
                        <span className="material-symbols-outlined text-xs">{menuItem.leftMetaIcon}</span> {menuItem.leftMetaLabel}
                      </div>
                      <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-outline font-label">
                        <span className="material-symbols-outlined text-xs">{menuItem.rightMetaIcon}</span> {menuItem.rightMetaLabel}
                      </div>
                    </div>
                    <button
                      className="group relative w-full overflow-hidden rounded-lg border border-outline-variant/50 bg-surface-container-low py-4 font-label text-xs font-bold uppercase tracking-widest text-on-surface transition-colors duration-300 hover:text-on-primary"
                      onClick={() => onAddToOrder?.()}
                      type="button"
                    >
                      {/* Back: red fills from bottom on hover */}
                      <div className="absolute inset-x-0 bottom-0 h-0 bg-error transition-all duration-500 ease-out group-hover:h-full" />
                      {/* Front: text stays on top */}
                      <span className="relative z-10">ADD TO ORDER</span>
                    </button>
                  </div>
                </div>
              ))}

              {!menuTableLoading && !hasMenuDisplayItems ? (
                <div className="col-span-full rounded-2xl border border-outline-variant/20 bg-surface-container-low px-6 py-10 text-center text-sm text-on-surface-variant">
                  {activeCategoryFilter.key === "all"
                    ? "No menu items found in the Menu table."
                    : `No menu items found for ${activeCategoryFilter.label}.`}
                </div>
              ) : null}
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="flex w-full flex-col items-center justify-center gap-4 border-t border-outline-variant/50 bg-surface px-4 py-10 sm:px-6 sm:py-12 lg:pl-64">
        <div className="mb-3 text-center font-label text-xs font-bold uppercase tracking-[0.2em] text-outline sm:mb-4 sm:text-sm sm:tracking-[0.3em]">
          ANDREI BITES CORNER
        </div>
       
        <div className="px-2 text-center font-label text-[10px] uppercase tracking-wider text-outline sm:px-6 sm:tracking-widest">
          &copy; 2024 VELOCITY EDITORIAL LOGISTICS. ALL RIGHTS RESERVED.
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
