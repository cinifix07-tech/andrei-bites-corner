import { useMemo } from "react";

function buildDialLink(rawPhone) {
  const normalizedDigits = String(rawPhone ?? "").replace(/[^\d+]/g, "").trim();
  if (!normalizedDigits) {
    return "";
  }

  if (normalizedDigits.startsWith("+")) {
    return normalizedDigits;
  }

  return normalizedDigits.replace(/[^\d]/g, "");
}

function formatSupportField(value, fallbackText) {
  const normalizedText = String(value ?? "").trim();
  return normalizedText || fallbackText;
}

function CustomerSupportModal({
  isOpen,
  onClose,
  supportContact,
  loading = false,
  errorMessage = "",
  title = "Customer Support",
}) {
  const dialLink = useMemo(
    () => buildDialLink(supportContact?.mobileNumber),
    [supportContact?.mobileNumber],
  );

  if (!isOpen) {
    return null;
  }

  const fullName = formatSupportField(supportContact?.fullName, "Admin Support");
  const mobileNumber = formatSupportField(supportContact?.mobileNumber, "No mobile number available");
  const emailAddress = formatSupportField(supportContact?.email, "No email available");

  return (
    <div
      className="fixed inset-0 z-[1450] flex items-center justify-center bg-surface-container-highest/35 p-4 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-outline-variant bg-surface p-6 shadow-2xl md:max-w-lg"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          aria-label="Close support modal"
          className="absolute right-4 top-4 rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
          onClick={onClose}
          type="button"
        >
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>

        <div className="mb-4">
          <h3 className="font-headline text-xl font-black tracking-tight text-on-surface uppercase">{title}</h3>
          <p className="mt-1 text-xs tracking-widest text-on-surface-variant uppercase">Admin Contact Information</p>
        </div>

        {loading ? (
          <div className="rounded-xl border border-outline-variant/40 bg-surface-container-low px-4 py-3 text-sm text-on-surface-variant">
            Loading support contact...
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-xl border border-outline-variant/40 bg-surface-container-low p-4">
              <p className="text-[10px] tracking-[0.2em] text-on-surface-variant uppercase">Full Name</p>
              <p className="mt-1 text-sm font-bold text-on-surface">{fullName}</p>
            </div>

            <div className="rounded-xl border border-outline-variant/40 bg-surface-container-low p-4">
              <p className="text-[10px] tracking-[0.2em] text-on-surface-variant uppercase">Mobile Number</p>
              <p className="mt-1 text-sm font-bold text-on-surface">{mobileNumber}</p>
            </div>

            <div className="rounded-xl border border-outline-variant/40 bg-surface-container-low p-4">
              <p className="text-[10px] tracking-[0.2em] text-on-surface-variant uppercase">Gmail Account</p>
              <p className="mt-1 break-all text-sm font-bold text-on-surface">{emailAddress}</p>
            </div>
          </div>
        )}

        {errorMessage ? (
          <p className="mt-4 rounded-lg border border-error/40 bg-error/10 px-3 py-2 text-xs text-error">{errorMessage}</p>
        ) : null}

        <div className="mt-5 flex justify-end gap-3">
          <button
            className="rounded-lg border border-outline-variant/50 px-4 py-2 text-sm font-semibold text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-on-surface"
            onClick={onClose}
            type="button"
          >
            Close
          </button>
          {dialLink ? (
            <a
              className="rounded-lg bg-error px-5 py-2 text-sm font-black tracking-widest text-on-primary uppercase transition-colors hover:bg-error/90"
              href={`tel:${dialLink}`}
            >
              Call Mobile
            </a>
          ) : (
            <button
              className="rounded-lg bg-surface-container-low px-5 py-2 text-sm font-black tracking-widest text-on-surface-variant uppercase opacity-70"
              disabled
              type="button"
            >
              No Number
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default CustomerSupportModal;
