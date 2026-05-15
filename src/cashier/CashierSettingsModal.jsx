import { useEffect, useMemo, useState } from "react";

function pickFirstText(...values) {
  for (const value of values) {
    const text = String(value ?? "").trim();
    if (text) {
      return text;
    }
  }
  return "";
}

function splitFullName(user) {
  const firstName = pickFirstText(user?.first_name, user?.firstName);
  const lastName = pickFirstText(user?.last_name, user?.lastName);
  if (firstName || lastName) {
    return { firstName, lastName };
  }

  const fullName = pickFirstText(user?.full_name, user?.name, user?.username);
  if (!fullName) {
    return { firstName: "", lastName: "" };
  }

  const parts = fullName.split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return { firstName: parts[0] ?? "", lastName: "" };
  }

  return {
    firstName: parts.slice(0, -1).join(" "),
    lastName: parts.slice(-1).join(" "),
  };
}

function buildInitialForm(user) {
  const { firstName, lastName } = splitFullName(user);

  return {
    firstName,
    lastName,
    email: pickFirstText(user?.email),
    password: "",
    phoneNumber: pickFirstText(
      user?.phone_number,
      user?.phone,
      user?.mobile,
      user?.contact_number,
      user?.telephone,
    ),
    birthDate: pickFirstText(user?.birth_date, user?.date_of_birth, user?.dob),
    gender: pickFirstText(user?.gender, user?.sex),
    address: pickFirstText(
      user?.address,
      user?.full_address,
      user?.home_address,
      user?.residential_address,
    ),
  };
}

function CashierSettingsModal({
  isOpen = false,
  user = null,
  isSaving = false,
  errorMessage = "",
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(() => buildInitialForm(user));

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setForm(buildInitialForm(user));
  }, [isOpen, user]);

  const roleLabel = useMemo(() => {
    return pickFirstText(user?.role_name, user?.role, "Cashier");
  }, [user]);

  if (!isOpen) {
    return null;
  }

  const handleFieldChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await onSubmit?.(form);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/35 px-4 py-6 backdrop-blur-[1px]">
      <div className="w-full max-w-4xl rounded-3xl border border-[#d9d4de] bg-[#e9e5ec] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#d9d4de] px-6 py-5 xl:px-8">
          <div>
            <h2 className="font-headline text-2xl font-extrabold uppercase tracking-wide text-[#1d1b20]">Cashier Settings</h2>
            <p className="mt-1 text-xs uppercase tracking-widest text-[#494551]">
              Update your cashier profile information
            </p>
          </div>
          <button
            className="rounded-full p-2 text-[#494551] transition-colors hover:bg-[#dcd7e2] hover:text-[#1d1b20]"
            onClick={onClose}
            type="button"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form className="space-y-5 px-6 py-6 xl:px-8 xl:py-8" onSubmit={handleSubmit}>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#494551]">First Name</span>
              <input
                className="rounded-xl border border-[#d9d4de] bg-[#ddd9e1] px-4 py-3 text-sm text-[#1d1b20] placeholder:text-[#6f6877] focus:border-primary/40 focus:outline-none"
                name="firstName"
                onChange={handleFieldChange}
                placeholder="Enter first name"
                type="text"
                value={form.firstName}
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#494551]">Last Name</span>
              <input
                className="rounded-xl border border-[#d9d4de] bg-[#ddd9e1] px-4 py-3 text-sm text-[#1d1b20] placeholder:text-[#6f6877] focus:border-primary/40 focus:outline-none"
                name="lastName"
                onChange={handleFieldChange}
                placeholder="Enter last name"
                type="text"
                value={form.lastName}
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#494551]">Email</span>
              <input
                className="rounded-xl border border-[#d9d4de] bg-[#ddd9e1] px-4 py-3 text-sm text-[#1d1b20] placeholder:text-[#6f6877] focus:border-primary/40 focus:outline-none"
                name="email"
                onChange={handleFieldChange}
                placeholder="name@example.com"
                type="email"
                value={form.email}
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#494551]">
                Password (Optional)
              </span>
              <input
                className="rounded-xl border border-[#d9d4de] bg-[#ddd9e1] px-4 py-3 text-sm text-[#1d1b20] placeholder:text-[#6f6877] focus:border-primary/40 focus:outline-none"
                name="password"
                onChange={handleFieldChange}
                placeholder="Leave blank to keep current password"
                type="password"
                value={form.password}
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#494551]">Phone Number</span>
              <input
                className="rounded-xl border border-[#d9d4de] bg-[#ddd9e1] px-4 py-3 text-sm text-[#1d1b20] placeholder:text-[#6f6877] focus:border-primary/40 focus:outline-none"
                name="phoneNumber"
                onChange={handleFieldChange}
                placeholder="+63 9XX XXX XXXX"
                type="text"
                value={form.phoneNumber}
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#494551]">Role</span>
              <input
                className="rounded-xl border border-[#d9d4de] bg-[#ddd9e1] px-4 py-3 text-sm text-[#494551]"
                readOnly
                type="text"
                value={roleLabel}
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#494551]">Birth Date</span>
              <input
                className="rounded-xl border border-[#d9d4de] bg-[#ddd9e1] px-4 py-3 text-sm text-[#1d1b20] focus:border-primary/40 focus:outline-none"
                name="birthDate"
                onChange={handleFieldChange}
                type="date"
                value={form.birthDate}
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#494551]">Gender</span>
              <select
                className="rounded-xl border border-[#d9d4de] bg-[#ddd9e1] px-4 py-3 text-sm text-[#1d1b20] focus:border-primary/40 focus:outline-none"
                name="gender"
                onChange={handleFieldChange}
                value={form.gender}
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </label>
            <label className="flex flex-col gap-2 md:col-span-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#494551]">Address</span>
              <textarea
                className="min-h-[96px] rounded-xl border border-[#d9d4de] bg-[#ddd9e1] px-4 py-3 text-sm text-[#1d1b20] placeholder:text-[#6f6877] focus:border-primary/40 focus:outline-none"
                name="address"
                onChange={handleFieldChange}
                placeholder="Enter complete address"
                value={form.address}
              />
            </label>
          </div>

          {errorMessage ? (
            <div className="rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm font-semibold text-error">
              {errorMessage}
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button
              className="rounded-xl border border-[#d9d4de] bg-[#ddd9e1] px-6 py-3 text-xs font-bold uppercase tracking-widest text-[#494551] transition-colors hover:bg-[#d3ced9]"
              disabled={isSaving}
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="rounded-xl bg-primary px-6 py-3 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSaving}
              type="submit"
            >
              {isSaving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CashierSettingsModal;
