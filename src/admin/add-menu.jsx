import { useEffect, useRef, useState } from "react";
import "./index.css";

const FALLBACK_CATEGORY_OPTIONS = [];

function normalizeSubmitErrorMessage(rawMessage, isEditing) {
  const fallbackMessage = isEditing ? "Unable to update menu item." : "Unable to save menu item.";
  const message = typeof rawMessage === "string" && rawMessage.trim() ? rawMessage.trim() : fallbackMessage;
  const normalized = message.toLowerCase();

  if (normalized.includes("row level security") || normalized.includes("supabase_service_role_key")) {
    return (
      "Update is blocked by Supabase permissions. " +
      'Start backend with "npm run server", then run SQL file "sql/enable-menu-update-delete-policy.sql" in Supabase SQL Editor.'
    );
  }

  if (
    normalized.includes("api fallback is unavailable") ||
    normalized.includes("menu api update request failed") ||
    normalized.includes("menu api fallback")
  ) {
    return 'Update API is not reachable. Start backend with "npm run server" and try again.';
  }

  return message;
}

function getEditItemName(item) {
  const value = item?.name ?? item?.productName ?? item?.product_name ?? item?.item_name ?? item?.title ?? item?.menu_name;
  return typeof value === "string" ? value.trim() : "";
}

function getEditItemDescription(item) {
  const value = item?.description;
  return typeof value === "string" ? value.trim() : "";
}

function getEditItemCategoryId(item) {
  const value = Number(item?.category_id);
  return Number.isFinite(value) && value > 0 ? String(value) : "";
}

function getEditItemPrice(item) {
  const value = Number(item?.price);
  return Number.isFinite(value) ? String(value) : "";
}

function getEditItemImageUrl(item) {
  const value = item?.image_url;
  return typeof value === "string" ? value.trim() : "";
}

function buildInitialFormValues(item = null) {
  return {
    item_name: item ? getEditItemName(item) : "",
    category_id: item ? getEditItemCategoryId(item) : "",
    price: item ? getEditItemPrice(item) : "",
    description: item ? getEditItemDescription(item) : "",
  };
}

function AddMenuModal({ isOpen, onClose, onAdd, categoryOptions = FALLBACK_CATEGORY_OPTIONS, editingItem = null }) {
  const [isSaving, setIsSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [heroImagePreview, setHeroImagePreview] = useState("");
  const [formValues, setFormValues] = useState(buildInitialFormValues());
  const fileInputRef = useRef(null);

  const maxImageSizeBytes = 10 * 1024 * 1024;
  const normalizedCategoryOptions = Array.isArray(categoryOptions) ? categoryOptions : FALLBACK_CATEGORY_OPTIONS;
  const isEditing = Boolean(editingItem);

  useEffect(() => {
    if (isOpen) {
      /* eslint-disable react-hooks/set-state-in-effect */
      setIsSaving(false);
      setSubmitError("");
      setFormValues(buildInitialFormValues(editingItem));
      setHeroImagePreview(editingItem ? getEditItemImageUrl(editingItem) : "");
      /* eslint-enable react-hooks/set-state-in-effect */
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }, [editingItem, isOpen]);

  if (!isOpen) {
    return null;
  }

  const onOverlayClick = () => {
    onClose?.();
  };

  const onModalClick = (event) => {
    event.stopPropagation();
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setSubmitError("");

    const payload = {
      item_name: formValues.item_name.trim(),
      category_id: formValues.category_id,
      price: formValues.price,
      description: formValues.description.trim(),
      image_url: heroImagePreview || "",
    };

    setIsSaving(true);

    try {
      const result = await onAdd?.(payload);

      if (result?.error) {
        setSubmitError(normalizeSubmitErrorMessage(result.error.message, isEditing));
        setIsSaving(false);
        return;
      }

      setFormValues(buildInitialFormValues());
      setHeroImagePreview("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setIsSaving(false);
      onClose?.();
    } catch (error) {
      setSubmitError(normalizeSubmitErrorMessage(error?.message, isEditing));
      setIsSaving(false);
    }
  };

  const onPickHeroImage = () => {
    fileInputRef.current?.click();
  };

  const onHeroImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setSubmitError("Please select a valid image file.");
      event.target.value = "";
      return;
    }

    if (file.size > maxImageSizeBytes) {
      setSubmitError("Image must be 10MB or smaller.");
      event.target.value = "";
      return;
    }

    setSubmitError("");

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      setHeroImagePreview(result);
    };
    reader.onerror = () => {
      setSubmitError("Failed to read image file.");
    };
    reader.readAsDataURL(file);
  };

  const previewPrice = Number(formValues.price);
  const priceDisplay = Number.isFinite(previewPrice) ? previewPrice.toFixed(2) : "0.00";
  const itemPreviewName = formValues.item_name.trim() || (isEditing ? getEditItemName(editingItem) : "New menu item");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-container-highest/30 p-4" onClick={onOverlayClick}>
      <div
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest shadow-xl md:flex-row"
        onClick={onModalClick}
      >
        <div className="order-last flex w-full flex-col justify-between gap-6 border-t border-outline-variant bg-surface-container-low p-6 md:order-last md:w-80 md:border-l md:border-t-0">
          <div className="space-y-8">
            <div className="rounded-lg border border-outline-variant bg-surface-container-low p-6">
              <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                <span className="h-1.5 w-1.5 rounded-full bg-primary"></span>
                Current Price
              </p>
              <div className="mt-8 flex items-end gap-3">
                <span className="font-headline text-5xl font-black text-on-surface">{priceDisplay}</span>
                <span className="mb-2 text-sm font-bold uppercase tracking-widest text-on-surface-variant">PHP</span>
              </div>
              <p className="mt-3 text-xs font-bold uppercase tracking-widest text-primary">{itemPreviewName}</p>
              <div className="mt-8 h-2 overflow-hidden rounded-full bg-surface-container-lowest">
                <div className="h-full w-1/3 rounded-full bg-primary"></div>
              </div>
              <p className="mt-5 text-xs leading-relaxed text-on-surface-variant">
                Price and catalog details update after saving. Confirm category and description before publishing.
              </p>
            </div>
          </div>
          <div className="space-y-6">
            <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-6">
              <span className="material-symbols-outlined text-tertiary">verified_user</span>
              <h3 className="mt-6 font-headline text-base font-black text-on-surface">Menu Integrity</h3>
              <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">
                All menu changes are saved to the menu catalog and reflected in the admin menu table.
              </p>
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-6 md:p-8">
          <button
            aria-label="Close add menu modal"
            className="absolute right-6 top-6 flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
            onClick={onClose}
            type="button"
          >
            <span className="material-symbols-outlined">close</span>
          </button>

          <form className="space-y-8" onSubmit={onSubmit}>
            <div className="border-b border-outline-variant pb-6 pr-12">
              <h2 className="font-headline text-2xl font-black uppercase tracking-tight text-on-surface">
                {isEditing ? "Update Menu Item" : "Add Menu Item"}
              </h2>
              <p className="mt-1 text-xs font-bold uppercase tracking-widest text-on-surface-variant">
                Menu catalog / session admin
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-[0.2em] font-bold text-on-surface-variant" htmlFor="item_name">
                  Item Name
                </label>
                <input
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest p-4 font-headline text-lg font-semibold text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-1 focus:ring-primary"
                  id="item_name"
                  name="item_name"
                  onChange={(event) =>
                    setFormValues((current) => ({
                      ...current,
                      item_name: event.target.value,
                    }))
                  }
                  placeholder="e.g. Monay Bread"
                  required
                  type="text"
                  value={formValues.item_name}
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-[0.2em] font-bold text-on-surface-variant" htmlFor="category_id">
                  Category
                </label>
                <div className="relative">
                  <select
                    className="w-full appearance-none rounded-lg border border-outline-variant bg-surface-container-lowest p-4 pr-10 font-label text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                    id="category_id"
                    name="category_id"
                    disabled={!normalizedCategoryOptions.length}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        category_id: event.target.value,
                      }))
                    }
                    required
                    value={formValues.category_id}
                  >
                    <option value="">
                      {normalizedCategoryOptions.length ? "Select category" : "No categories available"}
                    </option>
                    {normalizedCategoryOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant">expand_more</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-[0.2em] font-bold text-on-surface-variant" htmlFor="price">
                  Price (₱)
                </label>
                <input
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest p-4 font-headline text-2xl font-bold text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-1 focus:ring-primary"
                  id="price"
                  name="price"
                  min="0"
                  onChange={(event) =>
                    setFormValues((current) => ({
                      ...current,
                      price: event.target.value,
                    }))
                  }
                  placeholder="0.00"
                  required
                  step="0.01"
                  type="number"
                  value={formValues.price}
                />
                <div className="flex items-center gap-2 mt-2 px-1">
                  <span className="material-symbols-outlined text-sm text-tertiary">info</span>
                  <p className="text-[10px] text-on-surface-variant">
                    ABC Commission: <span className="text-tertiary">12% (₱0.00)</span>
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-[0.2em] font-bold text-on-surface-variant" htmlFor="description">
                  Item Description
                </label>
                <textarea
                  className="w-full resize-none rounded-lg border border-outline-variant bg-surface-container-lowest p-4 font-label text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-1 focus:ring-primary"
                  id="description"
                  name="description"
                  onChange={(event) =>
                    setFormValues((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  placeholder="Describe the menu item..."
                  rows="3"
                  value={formValues.description}
                ></textarea>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-[0.2em] font-bold text-on-surface-variant">Hero Image</label>
              <input
                accept="image/png,image/jpeg,image/jpg,image/webp"
                className="hidden"
                onChange={onHeroImageChange}
                ref={fileInputRef}
                type="file"
              />
              <button
                className="group relative flex aspect-video w-full cursor-pointer flex-col items-center justify-center gap-4 overflow-hidden rounded-lg border border-dashed border-outline-variant bg-surface-container-lowest transition-colors hover:border-primary md:aspect-[21/9]"
                onClick={onPickHeroImage}
                type="button"
              >
                {heroImagePreview ? (
                  <img alt="Hero preview" className="h-full w-full rounded-xl object-cover" src={heroImagePreview} />
                ) : null}
                {!heroImagePreview ? (
                  <>
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-container-highest transition-all group-hover:bg-surface-container-high">
                      <span className="material-symbols-outlined text-on-surface-variant">cloud_upload</span>
                    </div>
                    <div className="text-center">
                      <p className="font-headline font-bold text-on-surface">CLICK TO UPLOAD MEDIA</p>
                      <p className="text-[10px] text-on-surface-variant uppercase tracking-widest mt-1">PNG, JPG, WEBP up to 10MB</p>
                    </div>
                  </>
                ) : (
                  <p className="absolute bottom-3 rounded-full bg-surface/80 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-on-surface">
                    Click to change image
                  </p>
                )}
              </button>
              {heroImagePreview ? (
                <div className="flex justify-end">
                  <button
                    className="text-xs font-bold uppercase tracking-wider text-on-surface-variant hover:text-error"
                    onClick={() => {
                      setHeroImagePreview("");
                      if (fileInputRef.current) {
                        fileInputRef.current.value = "";
                      }
                    }}
                    type="button"
                  >
                    Remove Image
                  </button>
                </div>
              ) : null}
            </div>

            {submitError ? (
              <p className="rounded-lg border border-error/30 bg-error/10 px-4 py-3 text-sm font-semibold text-error">{submitError}</p>
            ) : null}

            <div className="flex flex-col gap-4 border-t border-outline-variant bg-surface pt-6 md:flex-row">
              <button
                className="flex-1 rounded-lg bg-error py-5 font-headline text-sm font-black uppercase tracking-[0.15em] text-white transition-colors hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isSaving}
                type="submit"
              >
                {isSaving ? (isEditing ? "UPDATING..." : "SAVING...") : isEditing ? "SAVE CHANGES" : "ADD ITEM"}
              </button>
              <button
                className="rounded-lg border border-outline-variant bg-surface-container px-10 py-5 font-headline text-sm font-bold uppercase tracking-[0.15em] text-on-surface-variant transition-colors hover:bg-surface-container-high"
                disabled={isSaving}
                onClick={onClose}
                type="button"
              >
                {isEditing ? "CANCEL" : "DISCARD"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default AddMenuModal;

