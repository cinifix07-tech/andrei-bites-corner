import { useEffect, useState } from "react";
import "./index.css";
import AdminSidebar from "./AdminSidebar.jsx";
import {
  deleteItemCategory,
  deleteInventoryProductItem,
  fetchInventoryProductItems,
  fetchItemCategories,
  fetchSupplierOptions,
  insertItemCategory,
  insertInventoryProductItem,
  updateInventoryProductItem,
  updateItemCategory,
} from "../createClient.js";

const PESO_SYMBOL = "\u20B1";


const unitChoices = ["KL", "PCS", "BOX"];
const PRODUCTS_PAGE_SIZE = 10;

const productIdCandidates = ["item_id", "id", "product_id", "menu_id", "inventory_id", "sku"];
const productNameCandidates = ["item_name", "name", "product_name", "productName", "title", "item"];
const productPriceCandidates = ["item_price", "price", "unit_price", "selling_price", "amount", "cost"];
const productCategoryCandidates = ["category", "category_name", "item_category", "group_name", "type"];
const productStatusCandidates = ["status", "stock_status", "availability_status", "supplier_status"];
const productStockCandidates = [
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
const productDescriptionCandidates = ["description", "item_description", "details", "notes"];
const productUnitCandidates = ["unit", "unit_name", "uom", "measurement", "measure_unit"];
const productSupplierCandidates = [
  "supplier_name",
  "suppliers_name",
  "supplier",
  "suppliers",
  "vendor_name",
  "vendor",
  "company_name",
];
const productImageCandidates = ["image_url", "image", "photo_url", "picture"];
const relatedSupplierCandidates = ["supplier", "suppliers", "Supplier", "vendor", "vendors", "Vendors"];
const relatedSupplierNameCandidates = ["name", "supplier_name", "vendor_name", "company_name", "full_name"];
const supplierActivityStatusCandidates = ["status", "supplier_status", "active", "is_active", "enabled"];
const relatedCategoryCandidates = ["category", "categories", "Category", "product_category"];
const relatedCategoryNameCandidates = ["name", "category_name", "title", "label"];

function _formatPrice(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) {
    return `${PESO_SYMBOL}0.00`;
  }
  return `${PESO_SYMBOL}${amount.toFixed(2)}`;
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

function normalizeText(value) {
  return String(value ?? "").trim();
}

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

function resolveSupplierName(record) {
  const directSupplierName = normalizeText(readField(record, productSupplierCandidates));
  if (directSupplierName) {
    return directSupplierName;
  }

  for (const relationKey of relatedSupplierCandidates) {
    const relationValue = record?.[relationKey];
    const relationRows = Array.isArray(relationValue) ? relationValue : relationValue ? [relationValue] : [];

    for (const relationRow of relationRows) {
      const relationName = normalizeText(readField(relationRow, relatedSupplierNameCandidates));
      if (relationName) {
        return relationName;
      }
    }
  }

  return "Unknown Supplier";
}

function resolveCategoryName(record) {
  const directCategoryName = normalizeText(readField(record, productCategoryCandidates));
  if (directCategoryName) {
    return directCategoryName;
  }

  for (const relationKey of relatedCategoryCandidates) {
    const relationValue = record?.[relationKey];
    const relationRows = Array.isArray(relationValue) ? relationValue : relationValue ? [relationValue] : [];

    for (const relationRow of relationRows) {
      const relationName = normalizeText(readField(relationRow, relatedCategoryNameCandidates));
      if (relationName) {
        return relationName;
      }
    }
  }

  return "Uncategorized";
}

function resolveProductStatus(record) {
  const parseSupplierStatus = (rawStatusValue) => {
    if (typeof rawStatusValue === "boolean") {
      return rawStatusValue ? "Active" : "Not Active";
    }

    if (typeof rawStatusValue === "number" && Number.isFinite(rawStatusValue)) {
      return rawStatusValue > 0 ? "Active" : "Not Active";
    }

    const normalizedStatus = normalizeText(rawStatusValue).toLowerCase();
    if (!normalizedStatus) {
      return "";
    }

    if (
      normalizedStatus === "0" ||
      normalizedStatus === "false" ||
      normalizedStatus.includes("inactive") ||
      normalizedStatus.includes("disabled") ||
      normalizedStatus.includes("pending") ||
      normalizedStatus.includes("review") ||
      normalizedStatus.includes("suspend") ||
      normalizedStatus.includes("not active")
    ) {
      return "Not Active";
    }

    if (
      normalizedStatus === "1" ||
      normalizedStatus === "true" ||
      normalizedStatus.includes("active") ||
      normalizedStatus.includes("enabled") ||
      normalizedStatus.includes("approved")
    ) {
      return "Active";
    }

    return "";
  };

  const directStatus = parseSupplierStatus(readField(record, productStatusCandidates));
  if (directStatus) {
    return directStatus;
  }

  for (const relationKey of relatedSupplierCandidates) {
    const relationValue = record?.[relationKey];
    const relationRows = Array.isArray(relationValue) ? relationValue : relationValue ? [relationValue] : [];

    for (const relationRow of relationRows) {
      const relationStatus = parseSupplierStatus(readField(relationRow, supplierActivityStatusCandidates));
      if (relationStatus) {
        return relationStatus;
      }
    }
  }

  return "Active";
}

function normalizeProductRows(rows = []) {
  const normalizedRows = (Array.isArray(rows) ? rows : []).map((row, index) => {
    const id = normalizeText(readField(row, productIdCandidates)) || `ITEM-${index + 1}`;
    const name = normalizeText(readField(row, productNameCandidates)) || `Item ${index + 1}`;
    const price = parseNumber(readField(row, productPriceCandidates));
    const stock = Math.max(0, parseNumber(readField(row, productStockCandidates)));
    const category = resolveCategoryName(row);
    const suppliers = resolveSupplierName(row);
    const unit = normalizeText(readField(row, productUnitCandidates)).toUpperCase();
    const descriptionText = normalizeText(readField(row, productDescriptionCandidates));
    const description = descriptionText || `${unit ? `${unit} ` : ""}item supplied by ${suppliers}.`;
    const image = normalizeText(readField(row, productImageCandidates));
    const status = resolveProductStatus(row);

    return {
      id,
      name: name.toUpperCase(),
      description,
      price,
      stock,
      category,
      unit: unit || "N/A",
      suppliers,
      status,
      image,
      inventoryRowId: normalizeText(readField(row, ["id", "inventory_id", "inventoryId"])) || null,
      inventoryItemId: normalizeText(readField(row, ["item_id", "product_id", "menu_id", "inventory_item_id"])) || id,
      productId: normalizeText(readField(row, ["product_id", "menu_id", "item_id"])) || null,
      categoryId: normalizeText(readField(row, ["category_id", "item_category_id", "categoryId"])) || null,
    };
  });

  return Array.from(
    new Map(normalizedRows.map((row) => [`${row.id}|${row.name.toLowerCase()}`, row])).values(),
  );
}

function AddProductModal({ onNavigate, onLogout }) {
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");
  const [supplierOptions, setSupplierOptions] = useState([]);
  const [suppliersLoading, setSuppliersLoading] = useState(true);
  const [suppliersError, setSuppliersError] = useState("");
  const [isNewProductOpen, setIsNewProductOpen] = useState(false);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [formValues, setFormValues] = useState({
    itemName: "",
    price: "",
    unit: unitChoices[0],
    supplierId: "",
  });
  const [formError, setFormError] = useState("");
  const [isEditProductOpen, setIsEditProductOpen] = useState(false);
  const [isUpdatingProduct, setIsUpdatingProduct] = useState(false);
  const [editingProductId, setEditingProductId] = useState("");
  const [editValues, setEditValues] = useState({
    itemName: "",
    price: "",
    unit: unitChoices[0],
    supplierId: "",
  });
  const [editError, setEditError] = useState("");
  const [deletingProductId, setDeletingProductId] = useState("");
  const [rowActionError, setRowActionError] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [categoryCatalog, setCategoryCatalog] = useState([]);
  const [isManageCategoryOpen, setIsManageCategoryOpen] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState("");
  const [categoryDraftName, setCategoryDraftName] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [isCategoryActionLoading, setIsCategoryActionLoading] = useState(false);
  const [categoryActionError, setCategoryActionError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const loadProducts = async () => {
    setProductsLoading(true);
    setProductsError("");

    try {
      const { items, error } = await fetchInventoryProductItems();

      if (error) {
        setProducts([]);
        setProductsError(error.message || 'Unable to load records from the Supabase "items" table.');
        return;
      }

      setProducts(normalizeProductRows(items));
    } catch (error) {
      setProducts([]);
      setProductsError(error?.message || 'Unable to load records from the Supabase "items" table.');
    } finally {
      setProductsLoading(false);
    }
  };

  const loadSuppliers = async () => {
    setSuppliersLoading(true);
    setSuppliersError("");

    try {
      const { suppliers, error } = await fetchSupplierOptions();

      if (error) {
        setSupplierOptions([]);
        setSuppliersError(error.message || "Unable to load suppliers.");
        return;
      }

      const normalizedSuppliers = (Array.isArray(suppliers) ? suppliers : [])
        .map((supplier) => ({
          id: String(supplier?.id ?? "").trim(),
          name: String(supplier?.name ?? "").trim(),
        }))
        .filter((supplier) => supplier.id && supplier.name)
        .sort((a, b) => a.name.localeCompare(b.name));

      setSupplierOptions(normalizedSuppliers);
    } catch (error) {
      setSupplierOptions([]);
      setSuppliersError(error?.message || "Unable to load suppliers.");
    } finally {
      setSuppliersLoading(false);
    }
  };

  const loadCategoryCatalog = async () => {
    try {
      const { categories, error } = await fetchItemCategories();

      if (error) {
        return;
      }

      const normalizedCatalog = (Array.isArray(categories) ? categories : [])
        .map((categoryRow) => ({
          id: String(categoryRow?.id ?? "").trim(),
          label: String(categoryRow?.label ?? categoryRow?.name ?? "").trim(),
          tableName: String(categoryRow?.tableName ?? "").trim(),
          raw: categoryRow?.raw && typeof categoryRow.raw === "object" ? categoryRow.raw : categoryRow,
          hasPersistentId:
            typeof categoryRow?.hasPersistentId === "boolean"
              ? categoryRow.hasPersistentId
              : !/^item-category-\d+$/i.test(String(categoryRow?.id ?? "").trim()),
        }))
        .filter((categoryRow) => categoryRow.id && categoryRow.label);

      setCategoryCatalog(
        Array.from(
          new Map(
            normalizedCatalog.map((categoryRow) => [
              `${categoryRow.id}|${categoryRow.label.toLowerCase()}`,
              categoryRow,
            ]),
          ).values(),
        ).sort((a, b) => a.label.localeCompare(b.label)),
      );
    } catch {
      // Keep UI usable even if category table is unavailable.
    }
  };

  useEffect(() => {
    void loadProducts();
    void loadSuppliers();
    void loadCategoryCatalog();
  }, []);

  useEffect(() => {
    if (supplierOptions.length === 0) {
      return;
    }

    setFormValues((currentValues) => {
      if (currentValues.supplierId) {
        return currentValues;
      }

      return {
        ...currentValues,
        supplierId: supplierOptions[0].id,
      };
    });
  }, [supplierOptions]);

  useEffect(() => {
    if (!isEditProductOpen || supplierOptions.length === 0) {
      return;
    }

    setEditValues((currentValues) => {
      if (currentValues.supplierId) {
        return currentValues;
      }

      return {
        ...currentValues,
        supplierId: supplierOptions[0].id,
      };
    });
  }, [supplierOptions, isEditProductOpen]);

  const openNewProductModal = () => {
    setFormValues({
      itemName: "",
      price: "",
      unit: unitChoices[0],
      supplierId: supplierOptions[0]?.id ?? "",
    });
    setFormError("");
    setIsNewProductOpen(true);
  };

  const closeNewProductModal = (force = false) => {
    if (isSavingProduct && !force) {
      return;
    }
    setFormError("");
    setIsNewProductOpen(false);
  };

  const handleFieldChange = (event) => {
    const { name, value } = event.target;
    setFormValues((currentValues) => ({ ...currentValues, [name]: value }));
    if (formError) {
      setFormError("");
    }
  };

  const resolveSupplierIdFromProduct = (supplierName) => {
    const normalizedName = String(supplierName ?? "").trim().toLowerCase();

    if (!normalizedName) {
      return supplierOptions[0]?.id ?? "";
    }

    const matchedSupplier = supplierOptions.find(
      (supplier) => supplier.name.trim().toLowerCase() === normalizedName,
    );

    return matchedSupplier?.id ?? supplierOptions[0]?.id ?? "";
  };

  const openEditProductModal = (product) => {
    setEditingProductId(String(product?.id ?? "").trim());
    setEditValues({
      itemName: String(product?.name ?? "").trim(),
      price: String(Number(product?.price ?? 0)),
      unit: unitChoices.includes(String(product?.unit ?? "").toUpperCase())
        ? String(product?.unit ?? "").toUpperCase()
        : unitChoices[0],
      supplierId: resolveSupplierIdFromProduct(product?.suppliers),
    });
    setRowActionError("");
    setEditError("");
    setIsEditProductOpen(true);
  };

  const closeEditProductModal = (force = false) => {
    if (isUpdatingProduct && !force) {
      return;
    }

    setEditError("");
    setIsEditProductOpen(false);
  };

  const handleEditFieldChange = (event) => {
    const { name, value } = event.target;
    setEditValues((currentValues) => ({ ...currentValues, [name]: value }));
    if (editError) {
      setEditError("");
    }
  };

  const handleUpdateProduct = async () => {
    if (isUpdatingProduct) {
      return;
    }

    const normalizedItemId = String(editingProductId ?? "").trim();
    const normalizedName = editValues.itemName.trim();
    const numericPrice = Number(editValues.price);
    const selectedSupplier = supplierOptions.find(
      (supplier) => String(supplier.id) === String(editValues.supplierId),
    );

    if (!normalizedItemId) {
      setEditError("Invalid product ID.");
      return;
    }

    if (!normalizedName) {
      setEditError("Item name is required.");
      return;
    }

    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setEditError("Price must be greater than zero.");
      return;
    }

    if (!selectedSupplier) {
      setEditError("Please select a supplier.");
      return;
    }

    setIsUpdatingProduct(true);
    setEditError("");
    setRowActionError("");

    try {
      const { error } = await updateInventoryProductItem(normalizedItemId, {
        itemName: normalizedName,
        itemPrice: numericPrice,
        unit: editValues.unit,
        supplierId: selectedSupplier.id,
        supplierName: selectedSupplier.name,
      });

      if (error) {
        setEditError(error.message || "Unable to update product.");
        return;
      }

      await loadProducts();
      closeEditProductModal(true);
    } catch (error) {
      setEditError(error?.message || "Unable to update product.");
    } finally {
      setIsUpdatingProduct(false);
    }
  };

  const handleDeleteProduct = async (productId) => {
    const normalizedItemId = String(productId ?? "").trim();

    if (!normalizedItemId || deletingProductId) {
      return;
    }

    const shouldDelete = window.confirm("Delete this item from Supabase items table?");
    if (!shouldDelete) {
      return;
    }

    setDeletingProductId(normalizedItemId);
    setRowActionError("");

    try {
      const { error } = await deleteInventoryProductItem(normalizedItemId);

      if (error) {
        setRowActionError(error.message || "Unable to delete product.");
        return;
      }

      if (normalizedItemId === String(editingProductId)) {
        closeEditProductModal(true);
      }

      await loadProducts();
    } catch (error) {
      setRowActionError(error?.message || "Unable to delete product.");
    } finally {
      setDeletingProductId("");
    }
  };

  const handleCreateProduct = async () => {
    if (isSavingProduct) {
      return;
    }

    const normalizedName = formValues.itemName.trim();
    const numericPrice = Number(formValues.price);
    const selectedSupplier = supplierOptions.find(
      (supplier) => String(supplier.id) === String(formValues.supplierId),
    );

    if (!normalizedName) {
      setFormError("Item name is required.");
      return;
    }

    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setFormError("Price must be greater than zero.");
      return;
    }

    if (!selectedSupplier) {
      setFormError("Please select a supplier.");
      return;
    }

    setIsSavingProduct(true);
    setFormError("");

    try {
      const { error } = await insertInventoryProductItem({
        itemName: normalizedName,
        itemPrice: numericPrice,
        unit: formValues.unit,
        supplierId: selectedSupplier.id,
        supplierName: selectedSupplier.name,
      });

      if (error) {
        setFormError(error.message || "Unable to save product.");
        return;
      }

      await loadProducts();
      closeNewProductModal(true);
    } catch (error) {
      setFormError(error?.message || "Unable to save product.");
    } finally {
      setIsSavingProduct(false);
    }
  };

  const openManageCategoryModal = () => {
    setCategoryActionError("");
    setEditingCategoryId("");
    setCategoryDraftName("");
    setNewCategoryName("");
    void loadCategoryCatalog();
    setIsManageCategoryOpen(true);
  };

  const closeManageCategoryModal = () => {
    if (isCategoryActionLoading || isAddingCategory) {
      return;
    }

    setCategoryActionError("");
    setEditingCategoryId("");
    setCategoryDraftName("");
    setNewCategoryName("");
    setIsManageCategoryOpen(false);
  };

  const handleStartCategoryEdit = (categoryRow) => {
    setCategoryActionError("");
    setEditingCategoryId(String(categoryRow?.id ?? "").trim());
    setCategoryDraftName(String(categoryRow?.label ?? "").trim());
  };

  const handleCancelCategoryEdit = () => {
    if (isCategoryActionLoading || isAddingCategory) {
      return;
    }

    setEditingCategoryId("");
    setCategoryDraftName("");
    setCategoryActionError("");
  };

  const handleAddCategory = async () => {
    if (isAddingCategory) {
      return;
    }

    const normalizedCategoryName = String(newCategoryName ?? "").trim();

    if (!normalizedCategoryName) {
      setCategoryActionError("Category name is required.");
      return;
    }

    const hasDuplicate = categoryCatalog.some(
      (categoryRow) => String(categoryRow?.label ?? "").trim().toLowerCase() === normalizedCategoryName.toLowerCase(),
    );

    if (hasDuplicate) {
      setCategoryActionError("Category name already exists.");
      return;
    }

    setIsAddingCategory(true);
    setCategoryActionError("");

    try {
      const { error } = await insertItemCategory(normalizedCategoryName);

      if (error) {
        setCategoryActionError(error.message || "Unable to add category.");
        return;
      }

      await loadCategoryCatalog();
      setNewCategoryName("");
    } catch (error) {
      setCategoryActionError(error?.message || "Unable to add category.");
    } finally {
      setIsAddingCategory(false);
    }
  };

  const handleUpdateCategory = async () => {
    if (isCategoryActionLoading) {
      return;
    }

    const targetCategoryId = String(editingCategoryId ?? "").trim();
    const nextCategory = String(categoryDraftName ?? "").trim();
    const editingCategory = categoryCatalog.find(
      (categoryRow) => String(categoryRow.id) === targetCategoryId,
    );
    const sourceCategory = String(editingCategory?.label ?? "").trim();

    if (!targetCategoryId || !sourceCategory) {
      setCategoryActionError("Select a category to update.");
      return;
    }

    if (!nextCategory) {
      setCategoryActionError("Category name is required.");
      return;
    }

    const hasDuplicate = categoryCatalog.some((categoryRow) => {
      const categoryName = String(categoryRow?.label ?? "").trim();
      return (
        String(categoryRow?.id ?? "").trim() !== targetCategoryId &&
        categoryName.toLowerCase() === nextCategory.toLowerCase() &&
        categoryName.toLowerCase() !== sourceCategory.toLowerCase()
      );
    });

    if (hasDuplicate) {
      setCategoryActionError("Category name already exists.");
      return;
    }

    setIsCategoryActionLoading(true);
    setCategoryActionError("");

    try {
      const { error } = await updateItemCategory(targetCategoryId, nextCategory, {
        currentName: sourceCategory,
        rawCategory: editingCategory?.raw,
        tableName: editingCategory?.tableName,
      });

      if (error) {
        setCategoryActionError(error.message || "Unable to update category.");
        return;
      }

      await loadCategoryCatalog();
      if (selectedCategory === sourceCategory) {
        setSelectedCategory(nextCategory);
      }
      setEditingCategoryId("");
      setCategoryDraftName("");
    } catch (error) {
      setCategoryActionError(error?.message || "Unable to update category.");
    } finally {
      setIsCategoryActionLoading(false);
    }
  };

  const handleDeleteCategory = async (categoryRow) => {
    if (isCategoryActionLoading) {
      return;
    }

    const targetCategoryId = String(categoryRow?.id ?? "").trim();
    const sourceCategory = String(categoryRow?.label ?? "").trim();

    if (!targetCategoryId || !sourceCategory) {
      return;
    }

    const shouldDelete = window.confirm(`Delete category "${sourceCategory}" from item_categories table?`);

    if (!shouldDelete) {
      return;
    }

    setIsCategoryActionLoading(true);
    setCategoryActionError("");

    try {
      const { error } = await deleteItemCategory(targetCategoryId, {
        currentName: sourceCategory,
        rawCategory: categoryRow?.raw,
        tableName: categoryRow?.tableName,
      });

      if (error) {
        setCategoryActionError(error.message || "Unable to delete category.");
        return;
      }

      await loadCategoryCatalog();
      if (selectedCategory === sourceCategory) {
        setSelectedCategory("All Categories");
      }

      if (editingCategoryId === targetCategoryId) {
        setEditingCategoryId("");
        setCategoryDraftName("");
      }
    } catch (error) {
      setCategoryActionError(error?.message || "Unable to delete category.");
    } finally {
      setIsCategoryActionLoading(false);
    }
  };

  const categoryOptions = Array.from(
    new Set(categoryCatalog.map((categoryRow) => String(categoryRow?.label ?? "").trim()).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b));

  const filteredProducts = products.filter((product) => {
    if (selectedCategory === "All Categories") {
      return true;
    }

    return String(product?.category ?? "").trim() === selectedCategory;
  });
  const totalFilteredProducts = filteredProducts.length;
  const totalPages = Math.max(1, Math.ceil(totalFilteredProducts / PRODUCTS_PAGE_SIZE));
  const safeCurrentPage = Math.min(Math.max(currentPage, 1), totalPages);
  const pageStartIndex = (safeCurrentPage - 1) * PRODUCTS_PAGE_SIZE;
  const paginatedProducts = filteredProducts.slice(pageStartIndex, pageStartIndex + PRODUCTS_PAGE_SIZE);
  const showingStart = totalFilteredProducts > 0 ? pageStartIndex + 1 : 0;
  const showingEnd = totalFilteredProducts > 0 ? pageStartIndex + paginatedProducts.length : 0;

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (selectedCategory === "All Categories") {
      return;
    }

    if (!categoryOptions.includes(selectedCategory)) {
      setSelectedCategory("All Categories");
    }
  }, [categoryOptions, selectedCategory]);

  return (
    <div className="admin-shell bg-surface text-on-surface flex min-h-screen flex-col overflow-hidden lg:h-screen lg:flex-row">
      <AdminSidebar activePage="inventory" onLogout={onLogout} onNavigate={onNavigate} />

      <main className="flex-1 overflow-y-auto custom-scrollbar bg-surface p-4 sm:p-6 md:p-8 lg:p-10">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
           
            <div>
              <h1 className="font-headline text-3xl font-black tracking-tight uppercase sm:text-4xl">
                Product <span className="text-on-surface">Inventory</span>
              </h1>
              <p className="text-sm text-on-surface-variant mt-1">
                Live records from the Supabase `items` table.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              className="flex h-11 items-center gap-2 rounded-lg border border-outline-variant bg-surface-container px-4 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high"
              onClick={() => {
                void loadProducts();
              }}
              type="button"
            >
              <span className="material-symbols-outlined text-base">refresh</span>
              Refresh
            </button>

            <button
              className="flex h-11 items-center gap-2 rounded-lg bg-error px-4 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:opacity-90"
              onClick={openNewProductModal}
              type="button"
            >
              <span className="material-symbols-outlined text-base">add_box</span>
              New Product
            </button>

            <button
              className="flex h-11 items-center gap-2 rounded-lg border border-outline-variant bg-surface-container px-4 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high"
              onClick={openManageCategoryModal}
              type="button"
            >
              <span className="material-symbols-outlined text-base">category</span>
              Manage Category
            </button>

          
          </div>
        </header>

        {isNewProductOpen ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-container-highest/30 p-4">
            <div className="w-full max-w-2xl rounded-lg border border-outline-variant bg-surface-container-lowest shadow-xl">
              <div className="flex items-start justify-between border-b border-outline-variant px-6 py-5 sm:px-7">
                <div>
                  <h2 className="font-headline text-2xl font-black uppercase tracking-tight text-on-surface">
                    New Product
                  </h2>
                  <p className="mt-1 text-sm text-on-surface-variant">Add a new product before saving it to the Supabase items table.</p>
                </div>
                <button
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-container text-on-surface-variant transition-colors hover:text-on-surface"
                  disabled={isSavingProduct}
                  onClick={closeNewProductModal}
                  type="button"
                >
                  <span className="material-symbols-outlined text-lg">close</span>
                </button>
              </div>

              <div className="border-b border-outline-variant px-6 py-5 sm:px-7">
                <label className="mb-3 block text-[10px] font-bold uppercase tracking-[0.22em] text-on-surface-variant">
                  Product Details
                </label>

                <div className="space-y-4">
                  <div>
                    <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                      Item Name
                    </label>
                    <input
                      className="h-11 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 text-sm text-on-surface outline-none ring-primary focus:ring-1"
                      disabled={isSavingProduct}
                      name="itemName"
                      onChange={handleFieldChange}
                      placeholder="Enter product name"
                      type="text"
                      value={formValues.itemName}
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                        Price
                      </label>
                      <input
                        className="h-11 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 text-sm text-on-surface outline-none ring-primary focus:ring-1"
                        disabled={isSavingProduct}
                        min="0"
                        name="price"
                        onChange={handleFieldChange}
                        placeholder="0.00"
                        step="0.01"
                        type="number"
                        value={formValues.price}
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                        Unit
                      </label>
                      <select
                        className="h-11 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 text-sm text-on-surface outline-none ring-primary focus:ring-1"
                        disabled={isSavingProduct}
                        name="unit"
                        onChange={handleFieldChange}
                        value={formValues.unit}
                      >
                        {unitChoices.map((choice) => (
                          <option key={choice} value={choice}>
                            {choice}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-b border-outline-variant px-6 py-5 sm:px-7">
                <label className="mb-3 block text-[10px] font-bold uppercase tracking-[0.22em] text-on-surface-variant">
                  Supplier
                </label>
                <div>
                  <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                    Supplier Name
                  </label>
                  <select
                    className="h-11 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 text-sm text-on-surface outline-none ring-primary focus:ring-1"
                    disabled={isSavingProduct || suppliersLoading || supplierOptions.length === 0}
                    name="supplierId"
                    onChange={handleFieldChange}
                    value={formValues.supplierId}
                  >
                    <option value="">
                      {suppliersLoading ? "Loading suppliers..." : "Select supplier"}
                    </option>
                    {supplierOptions.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                  {!suppliersLoading && supplierOptions.length === 0 ? (
                    <p className="mt-2 text-xs text-error">
                      {suppliersError || "No suppliers found in suppliers table."}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="px-6 py-4 sm:px-7">
                {formError ? <p className="text-xs font-semibold text-error">{formError}</p> : null}
              </div>

              <div className="flex items-center justify-between border-t border-outline-variant px-6 py-5 sm:px-7">
                <button
                  className="text-xs font-bold uppercase tracking-[0.2em] text-on-surface-variant transition-colors hover:text-on-surface"
                  disabled={isSavingProduct}
                  onClick={closeNewProductModal}
                  type="button"
                >
                  Close
                </button>
                <button
                  className="h-10 rounded-lg bg-error px-5 text-[10px] font-bold uppercase tracking-[0.18em] text-white transition-colors hover:opacity-90 disabled:opacity-60"
                  disabled={isSavingProduct}
                  onClick={handleCreateProduct}
                  type="button"
                >
                  {isSavingProduct ? "Saving..." : "Add Product"}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {isEditProductOpen ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-container-highest/30 p-4">
            <div className="w-full max-w-xl rounded-lg border border-outline-variant bg-surface-container-lowest shadow-xl">
              <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4 sm:px-6">
                <div>
                  <h2 className="font-headline text-xl font-black uppercase tracking-tight">
                    Edit Product
                  </h2>
                  <p className="text-xs text-on-surface-variant">Update item details and save changes.</p>
                </div>
                <button
                  className="h-9 w-9 rounded-full bg-surface-container text-on-surface-variant hover:text-on-surface"
                  disabled={isUpdatingProduct}
                  onClick={closeEditProductModal}
                  type="button"
                >
                  <span className="material-symbols-outlined text-lg">close</span>
                </button>
              </div>

              <div className="space-y-4 px-5 py-5 sm:px-6">
                <div>
                  <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                    Item Name
                  </label>
                  <input
                    className="h-12 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 text-sm outline-none ring-primary focus:ring-1"
                    disabled={isUpdatingProduct}
                    name="itemName"
                    onChange={handleEditFieldChange}
                    placeholder="Enter product name"
                    type="text"
                    value={editValues.itemName}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                      Price
                    </label>
                    <input
                      className="h-12 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 text-sm outline-none ring-primary focus:ring-1"
                      disabled={isUpdatingProduct}
                      min="0"
                      name="price"
                      onChange={handleEditFieldChange}
                      placeholder="0.00"
                      step="0.01"
                      type="number"
                      value={editValues.price}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                      Unit
                    </label>
                    <select
                      className="h-12 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 text-sm outline-none ring-primary focus:ring-1"
                      disabled={isUpdatingProduct}
                      name="unit"
                      onChange={handleEditFieldChange}
                      value={editValues.unit}
                    >
                      {unitChoices.map((choice) => (
                        <option key={choice} value={choice}>
                          {choice}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                    Supplier Name
                  </label>
                  <select
                    className="h-12 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-4 text-sm outline-none ring-primary focus:ring-1"
                    disabled={isUpdatingProduct || suppliersLoading || supplierOptions.length === 0}
                    name="supplierId"
                    onChange={handleEditFieldChange}
                    value={editValues.supplierId}
                  >
                    <option value="">
                      {suppliersLoading ? "Loading suppliers..." : "Select supplier"}
                    </option>
                    {supplierOptions.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </div>

                {editError ? <p className="text-xs font-semibold text-error">{editError}</p> : null}
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-outline-variant px-5 py-4 sm:px-6">
                <button
                  className="h-10 rounded-xl px-4 text-xs font-bold uppercase tracking-widest text-on-surface-variant hover:bg-surface-container-high"
                  disabled={isUpdatingProduct}
                  onClick={closeEditProductModal}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="h-10 rounded-lg bg-error px-5 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:opacity-90"
                  disabled={isUpdatingProduct}
                  onClick={handleUpdateProduct}
                  type="button"
                >
                  {isUpdatingProduct ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {isManageCategoryOpen ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-container-highest/30 p-4">
            <div className="w-full max-w-2xl rounded-lg border border-outline-variant bg-surface-container-lowest shadow-xl">
              <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4 sm:px-6">
                <div>
                  <h2 className="font-headline text-xl font-black uppercase tracking-tight">
                    Manage Category
                  </h2>
                  <p className="text-xs text-on-surface-variant">Add, update, or delete categories from item_categories table.</p>
                </div>
                <button
                  className="h-9 w-9 rounded-full bg-surface-container text-on-surface-variant hover:text-on-surface"
                  disabled={isCategoryActionLoading}
                  onClick={closeManageCategoryModal}
                  type="button"
                >
                  <span className="material-symbols-outlined text-lg">close</span>
                </button>
              </div>

              <div className="border-b border-outline-variant px-5 py-4 sm:px-6">
                <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                  Add Category
                </label>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    className="h-10 flex-1 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface outline-none ring-primary focus:ring-1"
                    disabled={isAddingCategory || isCategoryActionLoading}
                    onChange={(event) => setNewCategoryName(event.target.value)}
                    placeholder="Enter category name"
                    type="text"
                    value={newCategoryName}
                  />
                  <button
                    className="h-10 rounded-lg bg-error px-4 text-[10px] font-bold uppercase tracking-wider text-white transition-colors hover:opacity-90 disabled:opacity-50"
                    disabled={isAddingCategory || isCategoryActionLoading}
                    onClick={() => {
                      void handleAddCategory();
                    }}
                    type="button"
                  >
                    {isAddingCategory ? "Adding..." : "Add Category"}
                  </button>
                </div>
              </div>

              <div className="border-b border-outline-variant px-5 py-3 sm:px-6">
                <div className="grid grid-cols-12 gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                  <span className="col-span-7">Category Name</span>
                  <span className="col-span-5 text-right">Actions</span>
                </div>
              </div>

              <div className="max-h-[50vh] overflow-auto px-5 py-3 sm:px-6">
                {categoryCatalog.length === 0 ? (
                  <p className="py-6 text-sm text-on-surface-variant">No categories available.</p>
                ) : (
                  <div className="space-y-2">
                    {categoryCatalog.map((categoryRow) => {
                      const categoryId = String(categoryRow?.id ?? "").trim();
                      const categoryName = String(categoryRow?.label ?? "").trim();
                      const isEditing = editingCategoryId === categoryId;

                      return (
                        <div
                          className="grid grid-cols-12 items-center gap-3 rounded-lg border border-outline-variant bg-surface px-3 py-3"
                          key={`${categoryId}|${categoryName.toLowerCase()}`}
                        >
                          {isEditing ? (
                          <>
                            <div className="col-span-7">
                              <input
                                className="h-10 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-sm text-on-surface outline-none ring-primary focus:ring-1"
                                disabled={isCategoryActionLoading}
                                onChange={(event) => setCategoryDraftName(event.target.value)}
                                type="text"
                                value={categoryDraftName}
                              />
                            </div>
                            <div className="col-span-5 flex items-center justify-end gap-2">
                              <button
                                className="h-9 rounded-lg bg-error px-3 text-[10px] font-bold uppercase tracking-wider text-white transition-colors hover:opacity-90 disabled:opacity-50"
                                disabled={isCategoryActionLoading}
                                onClick={() => {
                                  void handleUpdateCategory();
                                }}
                                type="button"
                              >
                                {isCategoryActionLoading ? "Updating..." : "Update"}
                              </button>
                              <button
                                className="h-9 rounded-lg border border-outline-variant bg-surface-container px-3 text-[10px] font-bold uppercase tracking-wider text-on-surface"
                                disabled={isCategoryActionLoading}
                                onClick={handleCancelCategoryEdit}
                                type="button"
                              >
                                Cancel
                              </button>
                            </div>
                          </>
                        ) : (
                          <>
                            <p className="col-span-7 text-sm font-semibold text-on-surface">{categoryName}</p>
                            <div className="col-span-5 flex items-center justify-end gap-2">
                              <button
                                className="h-9 rounded-lg border border-outline-variant bg-surface-container px-3 text-[10px] font-bold uppercase tracking-wider text-on-surface"
                                disabled={isCategoryActionLoading}
                                onClick={() => handleStartCategoryEdit(categoryRow)}
                                type="button"
                              >
                                Edit
                              </button>
                              <button
                                className="h-9 rounded-lg bg-error px-3 text-[10px] font-bold uppercase tracking-wider text-white transition-colors hover:opacity-90 disabled:opacity-50"
                                disabled={isCategoryActionLoading}
                                onClick={() => {
                                  void handleDeleteCategory(categoryRow);
                                }}
                                type="button"
                              >
                                Delete
                              </button>
                            </div>
                          </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {categoryActionError ? (
                  <p className="mt-3 text-xs font-semibold text-error">{categoryActionError}</p>
                ) : null}
              </div>

              <div className="flex items-center justify-end border-t border-outline-variant px-5 py-4 sm:px-6">
                <button
                  className="h-10 rounded-xl px-4 text-xs font-bold uppercase tracking-widest text-on-surface-variant hover:bg-surface-container-high"
                  disabled={isCategoryActionLoading}
                  onClick={closeManageCategoryModal}
                  type="button"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <section className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest">
          {rowActionError ? (
            <p className="px-6 pt-4 text-xs font-semibold text-error">{rowActionError}</p>
          ) : null}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[980px]">
              <thead>
                <tr className="bg-inverse-surface text-on-tertiary">
                  <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Product Name</th>
                  <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Item Price</th>
                  <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Supplier</th>
                  <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Unit</th>
                  <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Status</th>
                  <th className="px-6 py-5 text-right text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/5">
                {productsLoading ? (
                  <tr>
                    <td className="px-6 py-8 text-sm text-on-surface-variant" colSpan={6}>
                      Loading items table records...
                    </td>
                  </tr>
                ) : productsError ? (
                  <tr>
                    <td className="px-6 py-8 text-sm text-error" colSpan={6}>
                      {productsError}
                    </td>
                  </tr>
                ) : filteredProducts.length === 0 ? (
                  <tr>
                    <td className="px-6 py-8 text-sm text-on-surface-variant" colSpan={6}>
                      {products.length === 0
                        ? 'No records found in Supabase "items" table.'
                        : `No products found for category: ${selectedCategory}.`}
                    </td>
                  </tr>
                ) : (
                  paginatedProducts.map((product) => {
                    const isSupplierInactive = product.status.toLowerCase().includes("not active");
                    const isDeletingThisRow = deletingProductId === String(product.id);

                    return (
                      <tr className="group bg-surface-container-lowest transition-colors hover:bg-surface" key={product.id}>
                        <td className="px-6 py-5">
                          <div>
                            <p className="font-headline font-bold tracking-tight text-on-surface">{product.name}</p>
                            <p className="text-[10px] text-on-surface-variant font-mono">ID: {product.id}</p>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <p className="font-headline text-sm font-black text-on-surface">{_formatPrice(product.price)}</p>
                        </td>
                        <td className="px-6 py-5">
                          <p className="text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                            {product.suppliers}
                          </p>
                        </td>
                        <td className="px-6 py-5">
                          <p className="text-xs font-headline font-bold uppercase tracking-wide">{product.unit}</p>
                        </td>
                        <td className="px-6 py-5">
                          <span
                            className={`inline-flex items-center rounded-full px-3 py-1 text-[10px] font-headline font-bold tracking-widest uppercase ${
                              isSupplierInactive ? "bg-error/15 text-error" : "bg-tertiary-container/35 text-tertiary"
                            }`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                            {product.status}
                          </span>
                        </td>
                        <td className="px-6 py-5 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-on-surface transition-colors hover:bg-surface-container-high"
                              onClick={() => openEditProductModal(product)}
                              type="button"
                            >
                              Edit
                            </button>
                            <button
                              className="rounded-lg bg-error px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-white transition-colors hover:opacity-90 disabled:opacity-60"
                              disabled={Boolean(deletingProductId)}
                              onClick={() => {
                                void handleDeleteProduct(product.id);
                              }}
                              type="button"
                            >
                              {isDeletingThisRow ? "Deleting..." : "Delete"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-outline-variant bg-surface px-6 py-4">
            <p className="text-xs text-on-surface-variant">
              SHOWING{" "}
              <span className="font-bold text-on-surface">
                {showingStart} - {showingEnd}
              </span>{" "}
              OF <span className="font-bold text-on-surface">{totalFilteredProducts}</span> PRODUCTS
            </p>
            <div className="flex items-center gap-2">
              <button
                className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-40"
                disabled={safeCurrentPage <= 1}
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                type="button"
              >
                <span className="material-symbols-outlined text-lg">chevron_left</span>
              </button>
              <button className="flex h-8 w-8 items-center justify-center rounded-lg bg-error font-headline text-xs font-bold text-white" type="button">
                {safeCurrentPage}
              </button>
              <button
                className="flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-40"
                disabled={safeCurrentPage >= totalPages}
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                type="button"
              >
                <span className="material-symbols-outlined text-lg">chevron_right</span>
              </button>
              <p className="ml-2 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                Page {safeCurrentPage} of {totalPages}
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default AddProductModal;
