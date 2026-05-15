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

function resolveProfileImageUrl(user) {
  return pickFirstText(
    user?.profile_image_url,
    user?.profile_photo_url,
    user?.avatar_url,
    user?.image_url,
    user?.photo_url,
  );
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
    profileImageFile: null,
  };
}

function RiderSettingsModal({
  isOpen = false,
  user = null,
  isSaving = false,
  errorMessage = "",
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(() => buildInitialForm(user));
  const [localImagePreviewUrl, setLocalImagePreviewUrl] = useState("");

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setForm(buildInitialForm(user));
    setLocalImagePreviewUrl("");
  }, [isOpen, user]);

  useEffect(() => {
    return () => {
      if (localImagePreviewUrl) {
        URL.revokeObjectURL(localImagePreviewUrl);
      }
    };
  }, [localImagePreviewUrl]);

  const profileImageUrl = useMemo(() => {
    return localImagePreviewUrl || resolveProfileImageUrl(user);
  }, [localImagePreviewUrl, user]);

  const roleLabel = useMemo(() => {
    return pickFirstText(user?.role_name, user?.role, "Rider");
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

  const handleImageChange = (event) => {
    const file = event.target.files?.[0] ?? null;
    setForm((current) => ({
      ...current,
      profileImageFile: file,
    }));

    if (localImagePreviewUrl) {
      URL.revokeObjectURL(localImagePreviewUrl);
      setLocalImagePreviewUrl("");
    }

    if (file) {
      const previewUrl = URL.createObjectURL(file);
      setLocalImagePreviewUrl(previewUrl);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await onSubmit?.(form);
  };

  return (
    <div className="rider-settings-modal-overlay fixed inset-0 z-[130] flex items-start justify-center overflow-y-auto bg-black/55 px-3 py-4 sm:items-center sm:px-4 sm:py-6">
      <div className="rider-settings-modal-panel flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3 border-b border-outline-variant px-4 py-4 sm:items-center sm:px-6 sm:py-5 xl:px-8">
          <div>
            <h2 className="font-headline text-xl font-extrabold uppercase tracking-wide text-on-surface sm:text-2xl">Rider Settings</h2>
            <p className="mt-1 text-[10px] uppercase tracking-widest text-on-surface-variant sm:text-xs">
              Manage your rider profile connected to Supabase
            </p>
          </div>
          <button
            className="rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
            onClick={onClose}
            type="button"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form className="space-y-4 overflow-y-auto px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6 xl:px-8 xl:py-8" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:gap-6 md:grid-cols-[220px_1fr]">
            <div className="rounded-2xl border border-outline-variant bg-surface-container p-4 sm:p-5">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Profile Image</p>
              <div className="mx-auto flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border border-outline-variant bg-surface sm:h-36 sm:w-36">
                {profileImageUrl ? (
                  <img alt="Rider profile" className="h-full w-full object-cover" src={profileImageUrl} />
                ) : (
                  <span className="material-symbols-outlined text-5xl text-on-surface-variant">account_circle</span>
                )}
              </div>
              <label className="mt-4 block">
                <span className="mb-2 block text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Change Photo</span>
                <input
                  accept="image/*"
                  className="block w-full text-xs text-on-surface file:mr-3 file:rounded-lg file:border-0 file:bg-error file:px-3 file:py-2 file:text-xs file:font-bold file:uppercase file:tracking-wider file:text-white hover:file:bg-error/90"
                  onChange={handleImageChange}
                  type="file"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
              <label className="flex flex-col gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">First Name</span>
                <input
                  className="rounded-xl border border-outline-variant bg-surface px-4 py-3 text-sm text-on-surface focus:border-error/50 focus:outline-none"
                  name="firstName"
                  onChange={handleFieldChange}
                  placeholder="Enter first name"
                  type="text"
                  value={form.firstName}
                />
              </label>
              <label className="flex flex-col gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Last Name</span>
                <input
                  className="rounded-xl border border-outline-variant bg-surface px-4 py-3 text-sm text-on-surface focus:border-error/50 focus:outline-none"
                  name="lastName"
                  onChange={handleFieldChange}
                  placeholder="Enter last name"
                  type="text"
                  value={form.lastName}
                />
              </label>
              <label className="flex flex-col gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Email</span>
                <input
                  className="rounded-xl border border-outline-variant bg-surface px-4 py-3 text-sm text-on-surface focus:border-error/50 focus:outline-none"
                  name="email"
                  onChange={handleFieldChange}
                  placeholder="name@example.com"
                  type="email"
                  value={form.email}
                />
              </label>
              <label className="flex flex-col gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Password (Optional)</span>
                <input
                  className="rounded-xl border border-outline-variant bg-surface px-4 py-3 text-sm text-on-surface focus:border-error/50 focus:outline-none"
                  name="password"
                  onChange={handleFieldChange}
                  placeholder="Leave blank to keep current password"
                  type="password"
                  value={form.password}
                />
              </label>
              <label className="flex flex-col gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Phone Number</span>
                <input
                  className="rounded-xl border border-outline-variant bg-surface px-4 py-3 text-sm text-on-surface focus:border-error/50 focus:outline-none"
                  name="phoneNumber"
                  onChange={handleFieldChange}
                  placeholder="+63 9XX XXX XXXX"
                  type="text"
                  value={form.phoneNumber}
                />
              </label>
              <label className="flex flex-col gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Role</span>
                <input
                  className="rounded-xl border border-outline-variant bg-surface-container px-4 py-3 text-sm text-on-surface-variant"
                  readOnly
                  type="text"
                  value={roleLabel}
                />
              </label>
              <label className="flex flex-col gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Birth Date</span>
                <input
                  className="rounded-xl border border-outline-variant bg-surface px-4 py-3 text-sm text-on-surface focus:border-error/50 focus:outline-none"
                  name="birthDate"
                  onChange={handleFieldChange}
                  type="date"
                  value={form.birthDate}
                />
              </label>
              <label className="flex flex-col gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Gender</span>
                <select
                  className="rounded-xl border border-outline-variant bg-surface px-4 py-3 text-sm text-on-surface focus:border-error/50 focus:outline-none"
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
                <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Address</span>
                <textarea
                  className="min-h-[96px] rounded-xl border border-outline-variant bg-surface px-4 py-3 text-sm text-on-surface focus:border-error/50 focus:outline-none"
                  name="address"
                  onChange={handleFieldChange}
                  placeholder="Enter complete address"
                  value={form.address}
                />
              </label>
            </div>
          </div>

          {errorMessage ? (
            <div className="rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm font-semibold text-error">
              {errorMessage}
            </div>
          ) : null}

          <div className="sticky bottom-0 -mx-4 flex flex-col-reverse gap-2 border-t border-outline-variant bg-surface-container-lowest/95 px-4 pb-1 pt-3 backdrop-blur sm:static sm:mx-0 sm:flex-row sm:justify-end sm:gap-3 sm:border-0 sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-2">
            <button
              className="rounded-xl border border-outline-variant bg-surface px-6 py-3 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container"
              disabled={isSaving}
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="rider-solid-white-btn rounded-xl bg-error px-6 py-3 text-xs font-bold uppercase tracking-widest transition-colors hover:bg-error/90 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isSaving}
              type="submit"
            >
              {isSaving ? "Saving..." : "Save Rider Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default RiderSettingsModal;
