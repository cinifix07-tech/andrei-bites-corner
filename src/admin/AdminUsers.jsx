import { useEffect, useMemo, useState } from "react";
import "./index.css";
import AdminSidebar from "./AdminSidebar.jsx";
import {
  deleteAdminUser,
  fetchAdminUsers,
  fetchRiderDetailsForUser,
  insertAdminUser,
  upsertRiderMotorcycleInfo,
  updateAdminUser,
  updateUserApprovalStatus,
} from "../createClient.js";
import { startLoadingCap } from "../utils/loadingCap.js";

const MAX_TABLE_ROWS = 5;
const ROLE_FILTER_OPTIONS = [
  { value: "All", label: "All Access Levels" },
  { value: "Admin", label: "ADMIN" },
  { value: "Cashier", label: "CASHIER" },
  { value: "Rider", label: "RIDER" },
  { value: "Staff", label: "STAFF" },
  { value: "Customer", label: "CUSTOMER" },
];
const ADD_USER_ROLE_OPTIONS = [
  { value: "1", label: "Admin" },
  { value: "2", label: "Cashier" },
  { value: "3", label: "Rider" },
  { value: "5", label: "Staff" },
];
const GENDER_OPTIONS = [
  { value: "Male", label: "Male" },
  { value: "Female", label: "Female" },
  { value: "Other", label: "Other" },
];
const NEW_USER_INITIAL_STATE = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  phoneNumber: "",
  role: "",
  birthDate: "",
  gender: "",
  address: "",
};
const RIDER_MOTORCYCLE_INITIAL_STATE = {
  licenseNumber: "",
  vehicleType: "",
  vehicleColor: "",
  plateNumber: "",
};

const RIDER_MODAL_FIELDS = [
  { label: "Rider ID", keys: ["rider_id", "id"] },
  { label: "Linked User ID", keys: ["user_id", "users_id", "id_user", "userId"] },
  { label: "Vehicle", keys: ["vehicle_type", "vehicle", "vehicle_name", "vehicle_model"] },
  { label: "Plate Number", keys: ["plate_number", "plate_no", "license_plate", "plate"] },
  { label: "License Number", keys: ["license_number", "license_no", "driver_license_number", "driver_license", "license"] },
  { label: "Phone", keys: ["phone", "phone_number", "mobile", "contact_number", "telephone", "tel"] },
  { label: "Rating", keys: ["rating", "score", "stars"] },
  { label: "Availability", keys: ["availability_status", "availability", "status"] },
  { label: "Online", keys: ["is_online", "online"], booleanLike: true },
  { label: "Busy", keys: ["is_busy", "busy"], booleanLike: true },
  { label: "Current Location", keys: ["current_location", "location", "local_area", "address", "barangay", "city", "municipality"] },
  { label: "Created At", keys: ["created_at"] },
  { label: "Updated At", keys: ["updated_at"] },
];

function pickFirstValueFromKeys(record, keys = []) {
  const source = record && typeof record === "object" ? record : {};

  for (const key of keys) {
    const value = source?.[key];
    if (value === null || value === undefined) {
      continue;
    }

    if (typeof value === "string" && !value.trim()) {
      continue;
    }

    return value;
  }

  return "";
}

function formatRiderModalValue(value, treatAsBoolean = false) {
  if (value === null || value === undefined) {
    return "-";
  }

  if (treatAsBoolean) {
    const parsedBoolean = parseBooleanFlag(value);
    if (parsedBoolean !== null) {
      return parsedBoolean ? "Yes" : "No";
    }
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) {
      return "-";
    }

    const parsedDate = new Date(trimmed);
    if (!Number.isNaN(parsedDate.getTime()) && /^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
      return parsedDate.toLocaleString();
    }

    return trimmed;
  }

  if (Array.isArray(value)) {
    if (!value.length) {
      return "-";
    }

    return value
      .map((item) => {
        if (item === null || item === undefined) {
          return "";
        }

        if (typeof item === "object") {
          return JSON.stringify(item);
        }

        return String(item);
      })
      .filter(Boolean)
      .join(", ");
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
}

function normalizeUserRoleOption(roleValue) {
  const normalizedRole = String(roleValue ?? "").trim().toLowerCase();

  if (normalizedRole === "1" || normalizedRole.includes("admin")) {
    return "1";
  }

  if (normalizedRole === "2" || normalizedRole.includes("cashier")) {
    return "2";
  }

  if (normalizedRole === "3" || normalizedRole.includes("rider")) {
    return "3";
  }

  if (normalizedRole === "4" || normalizedRole.includes("customer")) {
    return "4";
  }

  if (normalizedRole === "5" || normalizedRole.includes("staff")) {
    return "5";
  }

  return "";
}

function toDateInputValue(value) {
  const normalizedValue = String(value ?? "").trim();

  if (!normalizedValue) {
    return "";
  }

  const dateMatch = normalizedValue.match(/^\d{4}-\d{2}-\d{2}/);
  if (dateMatch?.[0]) {
    return dateMatch[0];
  }

  const parsed = new Date(normalizedValue);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return parsed.toISOString().slice(0, 10);
}

function parseBooleanFlag(value) {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    if (value === 1) {
      return true;
    }

    if (value === 0) {
      return false;
    }
  }

  if (typeof value === "string") {
    const normalizedValue = value.trim().toLowerCase();

    if (["true", "1", "yes", "active", "enabled", "approved"].includes(normalizedValue)) {
      return true;
    }

    if (["false", "0", "no", "inactive", "disabled", "rejected", "pending"].includes(normalizedValue)) {
      return false;
    }
  }

  return null;
}

function resolveRiderApprovalState(userRow) {
  const normalizedStatus = String(
    userRow?.status ??
      userRow?.account_status ??
      userRow?.activity_status ??
      userRow?.availability_status ??
      "",
  )
    .trim()
    .toLowerCase();
  const activeFlag = parseBooleanFlag(userRow?.is_active ?? userRow?.active ?? userRow?.enabled);

  if (
    normalizedStatus.includes("inactive") ||
    normalizedStatus.includes("disabled") ||
    normalizedStatus.includes("rejected")
  ) {
    return "rejected";
  }

  if (
    normalizedStatus.includes("pending") ||
    normalizedStatus.includes("review") ||
    normalizedStatus.includes("under")
  ) {
    return "pending";
  }

  if (activeFlag === false) {
    return "pending";
  }

  return "approved";
}

function getProfessionalRoleBadge(roleValue, rawUser = {}) {
  // Priority: use numeric role_id from users table first.
  const roleId = Number(rawUser?.role_id ?? rawUser?.roleId ?? 0);
  const normalizedRole = String(roleValue ?? "").trim().toLowerCase();

  if (Number.isFinite(roleId) && roleId > 0) {
    if (roleId === 1) {
      return {
        label: "Admin",
        badgeClass: "border-transparent bg-[#2f2c34] text-white",
      };
    }

    if (roleId === 2) {
      return {
        label: "Cashier",
        badgeClass: "border-transparent bg-[#d0a43b] text-[#2f2405]",
      };
    }

    if (roleId === 3) {
      return {
        label: "Rider",
        badgeClass: "border-transparent bg-[#2fa36f] text-white",
      };
    }

    if (roleId === 4) {
      return {
        label: "Customer",
        badgeClass: "border-transparent bg-[#2f8ec7] text-white",
      };
    }

    if (roleId === 5) {
      return {
        label: "Staff",
        badgeClass: "border-transparent bg-[#8f6d12] text-white",
      };
    }
  }

  if (normalizedRole.includes("admin")) {
    return {
      label: "Admin",
      badgeClass: "border-transparent bg-[#2f2c34] text-white",
    };
  }

  if (normalizedRole.includes("cashier")) {
    return {
      label: "Cashier",
      badgeClass: "border-transparent bg-[#d0a43b] text-[#2f2405]",
    };
  }

  if (normalizedRole.includes("rider")) {
    return {
      label: "Rider",
      badgeClass: "border-transparent bg-[#2fa36f] text-white",
    };
  }

  if (normalizedRole.includes("customer")) {
    return {
      label: "Customer",
      badgeClass: "border-transparent bg-[#2f8ec7] text-white",
    };
  }

  if (normalizedRole === "5" || normalizedRole.includes("staff")) {
    return {
      label: "Staff",
      badgeClass: "border-transparent bg-[#8f6d12] text-white",
    };
  }

  return {
    label: "User",
    badgeClass: "border-transparent bg-[#5d5866] text-white",
  };
}

function buildSearchText(parts = []) {
  return parts
    .map((value) => String(value ?? "").trim().toLowerCase())
    .filter(Boolean)
    .join(" ");
}

function isRiderRoleValue(roleValue) {
  return normalizeUserRoleOption(roleValue) === "3";
}

function isCustomerUserEntry(entry) {
  const rawUser = entry?.raw && typeof entry.raw === "object" ? entry.raw : {};
  const roleBadge = getProfessionalRoleBadge(entry?.role, rawUser);
  return String(roleBadge?.label ?? "").trim().toLowerCase() === "customer";
}

function buildRiderMotorcycleForm(details = null) {
  const source = details && typeof details === "object" ? details : {};

  return {
    licenseNumber: String(
      pickFirstValueFromKeys(source, ["license_number", "license_no", "driver_license_number", "driver_license", "license"]) ?? "",
    ).trim(),
    vehicleType: String(
      pickFirstValueFromKeys(source, ["vehicle_type", "vehicle", "vehicle_name", "vehicle_model"]) ?? "",
    ).trim(),
    vehicleColor: String(
      pickFirstValueFromKeys(source, ["vehicle_color", "color", "vehicle_paint"]) ?? "",
    ).trim(),
    plateNumber: String(
      pickFirstValueFromKeys(source, ["plate_number", "plate_no", "license_plate", "plate"]) ?? "",
    ).trim(),
  };
}

function Users({ onNavigate, onLogout }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [isRiderApprovalModalOpen, setIsRiderApprovalModalOpen] = useState(false);
  const [isRiderDetailsModalOpen, setIsRiderDetailsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [selectedRiderUser, setSelectedRiderUser] = useState(null);
  const [selectedRiderDetails, setSelectedRiderDetails] = useState(null);
  const [riderDetailsLoading, setRiderDetailsLoading] = useState(false);
  const [riderDetailsError, setRiderDetailsError] = useState("");
  const [newUserForm, setNewUserForm] = useState(NEW_USER_INITIAL_STATE);
  const [riderMotorcycleForm, setRiderMotorcycleForm] = useState(RIDER_MOTORCYCLE_INITIAL_STATE);
  const [isRiderMotorcycleSectionOpen, setIsRiderMotorcycleSectionOpen] = useState(false);
  const [isRiderMotorcycleLoading, setIsRiderMotorcycleLoading] = useState(false);
  const [riderMotorcycleError, setRiderMotorcycleError] = useState("");
  const [loadedRiderMotorcycleDetails, setLoadedRiderMotorcycleDetails] = useState(null);
  const [addUserError, setAddUserError] = useState("");
  const [addUserSuccess, setAddUserSuccess] = useState("");
  const [riderApprovalMessage, setRiderApprovalMessage] = useState("");
  const [riderApprovalStatusById, setRiderApprovalStatusById] = useState({});
  const [riderApprovalSubmittingId, setRiderApprovalSubmittingId] = useState("");
  const [deletingUserId, setDeletingUserId] = useState("");
  const [isSubmittingNewUser, setIsSubmittingNewUser] = useState(false);
  const isEditMode = Boolean(editingUser);
  const query = searchTerm.trim().toLowerCase();

  useEffect(() => {
    let isMounted = true;

    const loadUsers = async () => {
      setUsersLoading(true);
      setUsersError("");
      const cancelLoadingCap = startLoadingCap(() => {
        if (isMounted) {
          setUsersLoading(false);
        }
      });

      try {
        const { users: fetchedUsers, error } = await fetchAdminUsers(150);

        if (!isMounted) {
          return;
        }

        if (error) {
          setUsers([]);
          setUsersError(error.message ?? "Unable to load users.");
          return;
        }

        setUsers(Array.isArray(fetchedUsers) ? fetchedUsers : []);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setUsers([]);
        setUsersError(error?.message ?? "Unable to load users.");
      } finally {
        cancelLoadingCap();

        if (isMounted) {
          setUsersLoading(false);
        }
      }
    };

    loadUsers();

    return () => {
      isMounted = false;
    };
  }, [refreshTick]);

  const effectiveRoleFilter = useMemo(() => {
    if (roleFilter === "All") {
      return "All";
    }

    const hasSelectedRole = ROLE_FILTER_OPTIONS.some(
      (roleOption) => roleOption.value.toLowerCase() === String(roleFilter).trim().toLowerCase(),
    );

    return hasSelectedRole ? roleFilter : "All";
  }, [roleFilter]);

  const filteredUsers = useMemo(() => {
    const normalizedRoleFilter = String(effectiveRoleFilter ?? "").trim().toLowerCase();

    return users.filter((entry) => {
      const rawUser = entry?.raw && typeof entry.raw === "object" ? entry.raw : {};
      const entryRole = String(getProfessionalRoleBadge(entry?.role, rawUser).label ?? "User")
        .trim()
        .toLowerCase();

      if (normalizedRoleFilter && normalizedRoleFilter !== "all" && !entryRole.includes(normalizedRoleFilter)) {
        return false;
      }

      if (!query) {
        return true;
      }

      const searchableText = buildSearchText([
        entry?.name,
        entry?.email,
        entry?.id,
        getProfessionalRoleBadge(entry?.role, rawUser).label,
        entry?.role,
        entry?.status,
        entry?.lastPulse,
        rawUser?.role_id,
        rawUser?.roleId,
        rawUser?.first_name,
        rawUser?.last_name,
        rawUser?.full_name,
        rawUser?.name,
        rawUser?.display_name,
        rawUser?.email,
        rawUser?.phone,
        rawUser?.phone_number,
        rawUser?.mobile,
        rawUser?.contact_number,
        rawUser?.employee_code,
        rawUser?.employeeCode,
        rawUser?.user_id,
        rawUser?.id,
        rawUser?.status,
        rawUser?.account_status,
        rawUser?.activity_status,
      ]);

      return searchableText.includes(query);
    });
  }, [users, effectiveRoleFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / MAX_TABLE_ROWS));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * MAX_TABLE_ROWS;
  const endIndex = startIndex + MAX_TABLE_ROWS;
  const displayedUsers = filteredUsers.slice(startIndex, endIndex);
  const visibleStart = filteredUsers.length > 0 ? startIndex + 1 : 0;
  const visibleEnd = filteredUsers.length > 0 ? Math.min(endIndex, filteredUsers.length) : 0;
  const onlineUsers = users.filter((entry) => {
    const rawIsActive = entry?.raw?.is_active ?? entry?.raw?.active;

    if (rawIsActive === true || rawIsActive === 1) {
      return true;
    }

    if (typeof rawIsActive === "string" && ["true", "1", "yes", "active"].includes(rawIsActive.trim().toLowerCase())) {
      return true;
    }

    return false;
  }).length;

  const riderRegistrationRows = useMemo(
    () =>
      users
        .filter((entry) => String(entry?.role ?? "").trim().toLowerCase().includes("rider"))
        .map((entry, index) => {
          const rawUser = entry?.raw && typeof entry.raw === "object" ? entry.raw : {};
          const displayName = String(entry?.name ?? "").trim();
          const nameParts = displayName ? displayName.split(/\s+/) : [];
          const fallbackFirstName = nameParts.length > 1 ? nameParts.slice(0, -1).join(" ") : nameParts[0] ?? "";
          const fallbackLastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : "";

          const firstName = String(
            rawUser?.first_name ??
              rawUser?.firstname ??
              rawUser?.given_name ??
              fallbackFirstName ??
              "",
          ).trim();
          const lastName = String(rawUser?.last_name ?? rawUser?.lastname ?? rawUser?.surname ?? fallbackLastName ?? "").trim();
          const phoneNumber = String(
            rawUser?.phone ??
              rawUser?.phone_number ??
              rawUser?.mobile ??
              rawUser?.contact_number ??
              rawUser?.telephone ??
              "",
          ).trim();

          return {
            id: String(entry?.id ?? `rider-${index + 1}`),
            firstName: firstName || "-",
            lastName: lastName || "-",
            phoneNumber: phoneNumber || "-",
            riderLabel: String(entry?.role ?? "Rider").trim() || "Rider",
            rawUser,
            approvalState: resolveRiderApprovalState(rawUser),
          };
        }),
    [users],
  );
  const filteredRiderRegistrationRows = useMemo(
    () =>
      riderRegistrationRows.filter((row) => {
        if (!query) {
          return true;
        }

        const riderSearchText = buildSearchText([
          row.firstName,
          row.lastName,
          row.phoneNumber,
          row.riderLabel,
          row.id,
        ]);

        return riderSearchText.includes(query);
      }),
    [riderRegistrationRows, query],
  );

  const refreshUsers = () => {
    setCurrentPage(1);
    setRefreshTick((current) => current + 1);
  };

  const openAddUserModal = () => {
    setEditingUser(null);
    resetAddUserForm();
    setAddUserError("");
    setAddUserSuccess("");
    setIsAddUserModalOpen(true);
  };

  const openRiderApprovalModal = () => {
    setRiderApprovalMessage("");
    setIsRiderApprovalModalOpen(true);
  };

  const closeAddUserModal = () => {
    if (isSubmittingNewUser) {
      return;
    }

    setIsAddUserModalOpen(false);
    setEditingUser(null);
    resetAddUserForm();
    setRiderMotorcycleForm(RIDER_MOTORCYCLE_INITIAL_STATE);
    setLoadedRiderMotorcycleDetails(null);
    setIsRiderMotorcycleSectionOpen(false);
    setIsRiderMotorcycleLoading(false);
    setRiderMotorcycleError("");
    setAddUserError("");
  };

  const closeRiderApprovalModal = () => {
    setRiderApprovalMessage("");
    setIsRiderApprovalModalOpen(false);
  };

  const closeRiderDetailsModal = () => {
    setIsRiderDetailsModalOpen(false);
    setSelectedRiderUser(null);
    setSelectedRiderDetails(null);
    setRiderDetailsLoading(false);
    setRiderDetailsError("");
  };

  const openRiderDetailsModal = async (entry) => {
    const safeEntry = entry && typeof entry === "object" ? entry : null;
    if (!safeEntry) {
      return;
    }

    setSelectedRiderUser(safeEntry);
    setSelectedRiderDetails(null);
    setRiderDetailsError("");
    setRiderDetailsLoading(true);
    setIsRiderDetailsModalOpen(true);

    try {
      const { rider, error } = await fetchRiderDetailsForUser({
        userRow: safeEntry?.raw ?? null,
        email: safeEntry?.email ?? "",
      });

      if (error) {
        setSelectedRiderDetails(null);
        setRiderDetailsError(error.message ?? "Unable to load rider details.");
        return;
      }

      setSelectedRiderDetails(rider ?? null);

      if (!rider) {
        setRiderDetailsError("No rider details found in the riders table for this account.");
      }
    } catch (error) {
      setSelectedRiderDetails(null);
      setRiderDetailsError(error?.message ?? "Unable to load rider details.");
    } finally {
      setRiderDetailsLoading(false);
    }
  };

  const handleRiderRegistrationAction = async (row, action) => {
    const normalizedAction = action === "approved" ? "approved" : "rejected";
    const isApproving = normalizedAction === "approved";

    setRiderApprovalSubmittingId(row.id);
    setRiderApprovalMessage("");

    try {
      const { error } = await updateUserApprovalStatus({
        userRow: row.rawUser,
        status: isApproving ? "active" : "inactive",
        isActive: isApproving,
      });

      if (error) {
        setRiderApprovalMessage(error.message ?? "Unable to update rider registration status.");
        return;
      }

      setRiderApprovalStatusById((current) => ({
        ...current,
        [row.id]: normalizedAction,
      }));
      setRiderApprovalMessage(
        `${row.firstName} ${row.lastName} has been ${normalizedAction}.`,
      );
      refreshUsers();
    } finally {
      setRiderApprovalSubmittingId("");
    }
  };

  const openEditUserModal = (entry) => {
    if (isCustomerUserEntry(entry)) {
      setUsersError("Customer profiles are protected and cannot be edited from Admin Users.");
      return;
    }

    const rawUser = entry?.raw && typeof entry.raw === "object" ? entry.raw : {};
    const displayName = String(entry?.name ?? "").trim();
    const nameParts = displayName ? displayName.split(/\s+/) : [];
    const fallbackFirstName = nameParts.length > 1 ? nameParts.slice(0, -1).join(" ") : nameParts[0] ?? "";
    const fallbackLastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : "";

    const resolvedFirstName = String(
      rawUser?.first_name ??
        rawUser?.firstname ??
        rawUser?.given_name ??
        rawUser?.name ??
        fallbackFirstName ??
        "",
    ).trim();
    const resolvedLastName = String(
      rawUser?.last_name ??
        rawUser?.lastname ??
        rawUser?.surname ??
        fallbackLastName ??
        "",
    ).trim();
    const resolvedEmail = String(rawUser?.email ?? entry?.email ?? "").trim();
    const resolvedPhone = String(
      rawUser?.phone ??
        rawUser?.phone_number ??
        rawUser?.mobile ??
        rawUser?.contact_number ??
        rawUser?.telephone ??
        "",
    ).trim();
    const resolvedRole = normalizeUserRoleOption(entry?.role ?? rawUser?.role_name ?? rawUser?.role) || "customer";
    const resolvedBirthDate = toDateInputValue(rawUser?.birth_date ?? rawUser?.date_of_birth ?? rawUser?.dob ?? "");
    
    let resolvedGender = String(rawUser?.gender ?? rawUser?.sex ?? "").trim();
    if (resolvedGender) {
      const normalizedGender = resolvedGender.toLowerCase();
      if (normalizedGender.startsWith("m")) resolvedGender = "Male";
      else if (normalizedGender.startsWith("f")) resolvedGender = "Female";
      else resolvedGender = "Other";
    }

    const resolvedAddress = String(
      rawUser?.address ??
        rawUser?.full_address ??
        rawUser?.home_address ??
        rawUser?.residential_address ??
        "",
    ).trim();

    setEditingUser(entry ?? null);
    setNewUserForm({
      firstName: resolvedFirstName || fallbackFirstName || "",
      lastName: resolvedLastName || fallbackLastName || "",
      email: resolvedEmail === "No email" ? "" : resolvedEmail,
      password: "",
      phoneNumber: resolvedPhone,
      role: resolvedRole,
      birthDate: resolvedBirthDate,
      gender: resolvedGender,
      address: resolvedAddress,
    });
    setRiderMotorcycleForm(RIDER_MOTORCYCLE_INITIAL_STATE);
    setLoadedRiderMotorcycleDetails(null);
    setIsRiderMotorcycleSectionOpen(false);
    setIsRiderMotorcycleLoading(false);
    setRiderMotorcycleError("");
    setAddUserError("");
    setAddUserSuccess("");
    setIsAddUserModalOpen(true);
  };

  const openActionModal = (entry) => {
    const rawUser = entry?.raw && typeof entry.raw === "object" ? entry.raw : {};
    const normalizedRole =
      normalizeUserRoleOption(entry?.role ?? rawUser?.role_name ?? rawUser?.role ?? rawUser?.user_role ?? rawUser?.role_id) || "";

    if (isCustomerUserEntry(entry)) {
      setUsersError("Customer profiles are protected and cannot be edited from Admin Users.");
      return;
    }

    if (normalizedRole === "3") {
      openRiderDetailsModal(entry);
      return;
    }

    openEditUserModal(entry);
  };

  const openUserEditFromRiderModal = () => {
    const selectedEntry = selectedRiderUser;
    closeRiderDetailsModal();

    if (selectedEntry) {
      openEditUserModal(selectedEntry);
    }
  };

  const handleSearchTermChange = (event) => {
    setSearchTerm(event.target.value);
    setCurrentPage(1);
  };

  const handleRoleFilterChange = (event) => {
    setRoleFilter(event.target.value);
    setCurrentPage(1);
  };

  const goToPreviousPage = () => {
    setCurrentPage(Math.max(1, safeCurrentPage - 1));
  };

  const goToNextPage = () => {
    setCurrentPage(Math.min(totalPages, safeCurrentPage + 1));
  };

  const handleNewUserFormChange = (event) => {
    const { name, value } = event.target;
    const normalizedValue = name === "role" ? normalizeUserRoleOption(value) || value : value;
    setNewUserForm((current) => ({
      ...current,
      [name]: normalizedValue,
    }));
  };

  const handleRiderMotorcycleFormChange = (event) => {
    const { name, value } = event.target;
    setRiderMotorcycleForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const resetAddUserForm = () => {
    setNewUserForm(NEW_USER_INITIAL_STATE);
  };

  const openRiderMotorcycleSection = async () => {
    if (!isRiderRoleValue(newUserForm.role)) {
      return;
    }

    setIsRiderMotorcycleSectionOpen(true);
    setRiderMotorcycleError("");

    if (loadedRiderMotorcycleDetails || isRiderMotorcycleLoading || !editingUser) {
      return;
    }

    setIsRiderMotorcycleLoading(true);

    try {
      const { rider, error } = await fetchRiderDetailsForUser({
        userRow: editingUser?.raw ?? null,
        email: editingUser?.email ?? "",
      });

      if (error) {
        setLoadedRiderMotorcycleDetails(null);
        setRiderMotorcycleError(error.message ?? "Unable to load motorcycle information.");
        return;
      }

      setLoadedRiderMotorcycleDetails(rider ?? null);
      setRiderMotorcycleForm(buildRiderMotorcycleForm(rider));
    } catch (error) {
      setLoadedRiderMotorcycleDetails(null);
      setRiderMotorcycleError(error?.message ?? "Unable to load motorcycle information.");
    } finally {
      setIsRiderMotorcycleLoading(false);
    }
  };

  const handleAddUserSubmit = async (event) => {
    event.preventDefault();
    setAddUserError("");
    setAddUserSuccess("");

    if (isEditMode && isCustomerUserEntry(editingUser)) {
      setAddUserError("Customer profiles are protected and cannot be edited from Admin Users.");
      return;
    }

    const normalizedFirstName = String(newUserForm.firstName ?? "").trim();
    const normalizedLastName = String(newUserForm.lastName ?? "").trim();
    const normalizedEmail = String(newUserForm.email ?? "").trim();
    const normalizedPassword = String(newUserForm.password ?? "").trim();
    const normalizedPhoneNumber = String(newUserForm.phoneNumber ?? "").trim();
    const normalizedRole = normalizeUserRoleOption(newUserForm.role);
    const normalizedBirthDate = String(newUserForm.birthDate ?? "").trim();
    const normalizedGender = String(newUserForm.gender ?? "").trim();
    const normalizedAddress = String(newUserForm.address ?? "").trim();
    const normalizedLicenseNumber = String(riderMotorcycleForm.licenseNumber ?? "").trim();
    const normalizedVehicleType = String(riderMotorcycleForm.vehicleType ?? "").trim();
    const normalizedVehicleColor = String(riderMotorcycleForm.vehicleColor ?? "").trim();
    const normalizedPlateNumber = String(riderMotorcycleForm.plateNumber ?? "").trim();
    const shouldSaveRiderMotorcycleInfo =
      isRiderRoleValue(newUserForm.role) &&
      isRiderMotorcycleSectionOpen;

    if (
      !normalizedFirstName ||
      !normalizedLastName ||
      !normalizedEmail ||
      !normalizedPhoneNumber ||
      !normalizedRole ||
      !normalizedBirthDate ||
      !normalizedGender ||
      !normalizedAddress
    ) {
      setAddUserError("Please complete all required fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setAddUserError("Please provide a valid email address.");
      return;
    }

    if (!isEditMode && !normalizedPassword) {
      setAddUserError("Password is required for new users.");
      return;
    }

    if (normalizedPassword && normalizedPassword.length < 6) {
      setAddUserError("Password must be at least 6 characters.");
      return;
    }

    const normalizedPhoneDigits = normalizedPhoneNumber.replace(/[^\d]/g, "");
    if (normalizedPhoneDigits.length < 7) {
      setAddUserError("Please provide a valid phone number.");
      return;
    }

    if (
      shouldSaveRiderMotorcycleInfo &&
      (!normalizedLicenseNumber || !normalizedVehicleType || !normalizedVehicleColor || !normalizedPlateNumber)
    ) {
      setAddUserError("Please complete the motorcycle information fields for this rider.");
      return;
    }

    setIsSubmittingNewUser(true);

    try {
      const saveResult = isEditMode
        ? await updateAdminUser({
            userRow: editingUser?.raw ?? null,
            firstName: normalizedFirstName,
            lastName: normalizedLastName,
            email: normalizedEmail,
            password: normalizedPassword,
            phoneNumber: normalizedPhoneNumber,
            role: normalizedRole,
            birthDate: normalizedBirthDate,
            gender: normalizedGender,
            address: normalizedAddress,
          })
        : await insertAdminUser({
            firstName: normalizedFirstName,
            lastName: normalizedLastName,
            email: normalizedEmail,
            password: normalizedPassword,
            phoneNumber: normalizedPhoneNumber,
            role: normalizedRole,
            birthDate: normalizedBirthDate,
            gender: normalizedGender,
            address: normalizedAddress,
          });
      const { error } = saveResult;

      if (error) {
        setAddUserError(error.message ?? (isEditMode ? "Unable to update user." : "Unable to add new user."));
        return;
      }

      if (shouldSaveRiderMotorcycleInfo) {
        const riderSaveResult = await upsertRiderMotorcycleInfo({
          userRow: saveResult?.user ?? editingUser?.raw ?? null,
          riderRow: loadedRiderMotorcycleDetails,
          email: normalizedEmail,
          licenseNumber: normalizedLicenseNumber,
          vehicleType: normalizedVehicleType,
          vehicleColor: normalizedVehicleColor,
          plateNumber: normalizedPlateNumber,
        });

        if (riderSaveResult.error) {
          setAddUserError(riderSaveResult.error.message ?? "User was saved, but motorcycle information could not be saved.");
          return;
        }
      }

      setAddUserSuccess(
        isEditMode
          ? `${normalizedFirstName} ${normalizedLastName} was updated successfully.`
          : `${normalizedFirstName} ${normalizedLastName} was added successfully.`,
      );
      resetAddUserForm();
      setRiderMotorcycleForm(RIDER_MOTORCYCLE_INITIAL_STATE);
      setLoadedRiderMotorcycleDetails(null);
      setIsRiderMotorcycleSectionOpen(false);
      setIsRiderMotorcycleLoading(false);
      setRiderMotorcycleError("");
      setIsAddUserModalOpen(false);
      setEditingUser(null);
      refreshUsers();
    } catch (error) {
      setAddUserError(error?.message ?? (isEditMode ? "Unable to update user." : "Unable to add new user."));
    } finally {
      setIsSubmittingNewUser(false);
    }
  };

  const handleDeleteUser = async (entry) => {
    if (isCustomerUserEntry(entry)) {
      setUsersError("Customer profiles are protected and cannot be deleted from Admin Users.");
      return;
    }

    const userName = String(entry?.name ?? "").trim() || "This user";
    const shouldDelete = window.confirm(`Delete ${userName}? This action cannot be undone.`);

    if (!shouldDelete) {
      return;
    }

    setUsersError("");
    setAddUserSuccess("");
    setDeletingUserId(String(entry?.id ?? ""));

    try {
      const { error } = await deleteAdminUser({
        userRow: entry?.raw ?? null,
        userId: entry?.id ?? null,
        email: entry?.email ?? "",
      });

      if (error) {
        setUsersError(error.message ?? "Unable to delete user.");
        return;
      }

      setAddUserSuccess(`${userName} was deleted successfully.`);
      refreshUsers();
    } catch (error) {
      setUsersError(error?.message ?? "Unable to delete user.");
    } finally {
      setDeletingUserId("");
    }
  };

  const riderDetailRows = useMemo(
    () =>
      RIDER_MODAL_FIELDS.map((field) => ({
        label: field.label,
        value: formatRiderModalValue(
          pickFirstValueFromKeys(selectedRiderDetails, field.keys),
          Boolean(field.booleanLike),
        ),
      })),
    [selectedRiderDetails],
  );
  const selectedRiderRoleBadge = getProfessionalRoleBadge(selectedRiderUser?.role, selectedRiderUser?.raw);

  return (
    <div className="admin-shell flex min-h-screen flex-col bg-surface text-on-surface xl:h-screen xl:flex-row xl:overflow-hidden">
      <AdminSidebar
        activePage="users"
        onLogout={onLogout}
        onNavigate={onNavigate}
      />

      <main className="flex flex-1 flex-col overflow-hidden bg-surface">
        <header className="border-b border-outline-variant bg-surface px-6 py-5 xl:px-10">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-1 items-center gap-6">
             
              <div className="relative w-full max-w-2xl">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
                <input
                  className="w-full rounded-full border border-outline-variant bg-surface-container-lowest py-2.5 pl-12 pr-4 text-sm text-on-surface placeholder:text-on-surface-variant focus:ring-1 focus:ring-primary"
                  onChange={handleSearchTermChange}
                  placeholder="Search users, emails, or IDs..."
                  type="text"
                  value={searchTerm}
                />
              </div>
            </div>
            <button className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-high" onClick={() => onNavigate?.("reports")} type="button">
              <span className="material-symbols-outlined">bar_chart</span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 xl:p-10">
          <section className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2">
              
           
            </div>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="flex flex-col gap-2">
                <label className="ml-2 text-[10px] font-headline uppercase tracking-widest text-on-surface-variant/50">Filter by role</label>
                <div className="relative">
                  <select
                    className="min-w-[200px] appearance-none rounded-lg border border-outline-variant bg-surface-container-lowest py-3 pl-5 pr-12 text-sm text-on-surface focus:ring-1 focus:ring-primary"
                    onChange={handleRoleFilterChange}
                    value={effectiveRoleFilter}
                  >
                    {ROLE_FILTER_OPTIONS
                      .map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                  </select>
                  <span className="material-symbols-outlined pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant">expand_more</span>
                </div>
              </div>
              <button
                className="flex h-[52px] items-center gap-3 rounded-lg bg-error px-8 text-sm font-bold uppercase tracking-wider text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={usersLoading}
                onClick={refreshUsers}
                type="button"
              >
                {usersLoading ? "Loading..." : "Refresh Users"}
              </button>
               <button
                className="flex h-[52px] items-center gap-3 rounded-lg bg-error px-8 text-sm font-bold uppercase tracking-wider text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                onClick={openRiderApprovalModal}
                type="button"
              >
               Approve Riders Registration
              </button>
               <button
                className="flex h-[52px] items-center gap-3 rounded-lg bg-error px-8 text-sm font-bold uppercase tracking-wider text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                onClick={openAddUserModal}
                type="button"
              >
               Add New User
              </button>
            </div>
          </section>
          {addUserSuccess ? (
            <div className="mb-6 rounded-2xl border border-tertiary/30 bg-tertiary/10 px-5 py-4 text-sm font-semibold text-tertiary">
              {addUserSuccess}
            </div>
          ) : null}

          <section className="mb-8 grid gap-6 md:grid-cols-3">
            <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-6">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-on-surface-variant">Total Users</p>
              <h2 className="mt-4 font-headline text-4xl font-extrabold">{users.length}</h2>
            </div>
            <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-6">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-on-surface-variant">Online Now</p>
              <h2 className="mt-4 font-headline text-4xl font-extrabold text-tertiary">{onlineUsers}</h2>
            </div>
            <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-6">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-on-surface-variant">Filtered Results</p>
              <h2 className="mt-4 font-headline text-4xl font-extrabold text-on-surface">{filteredUsers.length}</h2>
            </div>
          </section>

          <div className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest">
            <div className="border-b border-outline-variant px-6 py-3 text-xs text-on-surface-variant xl:px-8">
              Showing {visibleStart}-{visibleEnd} of {filteredUsers.length} user{filteredUsers.length === 1 ? "" : "s"} (max {MAX_TABLE_ROWS} rows per page)
            </div>
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-inverse-surface text-on-tertiary">
                  <th className="px-6 py-5 text-xs font-bold uppercase tracking-[0.2em] text-on-tertiary xl:px-8">Entity Identity</th>
                  <th className="px-6 py-5 text-center text-xs font-bold uppercase tracking-[0.2em] text-on-tertiary xl:px-8">Role</th>
                  <th className="px-6 py-5 text-xs font-bold uppercase tracking-[0.2em] text-on-tertiary xl:px-8">Activity Status</th>
                  <th className="px-6 py-5 text-xs font-bold uppercase tracking-[0.2em] text-on-tertiary xl:px-8">Last Pulse</th>
                  <th className="px-6 py-5 text-xs font-bold uppercase tracking-[0.2em] text-on-tertiary xl:px-8">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/5">
                {usersLoading ? (
                  <tr>
                    <td className="px-6 py-8 text-sm text-on-surface-variant xl:px-8" colSpan="5">
                      Loading users from Supabase...
                    </td>
                  </tr>
                ) : usersError ? (
                  <tr>
                    <td className="px-6 py-8 text-sm text-error xl:px-8" colSpan="5">
                      {usersError}
                    </td>
                  </tr>
                ) : displayedUsers.length ? (
                  displayedUsers.map((entry) => {
                    const roleBadge = getProfessionalRoleBadge(entry.role, entry.raw);
                    const isCustomerProtected = isCustomerUserEntry(entry);

                    return (
                      <tr className="group bg-surface-container-lowest transition-colors hover:bg-surface" key={entry.id}>
                        <td className="px-6 py-5 xl:px-8">
                          <div className="flex items-center gap-4">
                            <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-surface-container-high text-sm font-black text-white">
                              {entry.initials}
                            </div>
                            <div>
                              <p className="font-headline text-base font-bold text-on-surface">{entry.name}</p>
                              <p className="text-xs text-on-surface-variant">{entry.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-5 text-center xl:px-8">
                          <span
                            className={`inline-flex items-center rounded-full border px-4 py-1.5 text-[10px] font-headline font-bold uppercase tracking-widest ${roleBadge.badgeClass}`}
                          >
                            {roleBadge.label}
                          </span>
                        </td>
                        <td className="px-6 py-5 text-sm xl:px-8">{entry.status}</td>
                        <td className="px-6 py-5 text-xs text-on-surface-variant xl:px-8">{entry.lastPulse}</td>
                        <td className="px-6 py-5 xl:px-8">
                          {isCustomerProtected ? (
                            <span
                              className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant"
                              title="Customer data is privacy protected"
                            >
                              <span className="material-symbols-outlined text-sm">lock</span>
                              Protected (Customer)
                            </span>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                className="rounded-full border border-outline-variant bg-surface-container px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-60"
                                disabled={deletingUserId === entry.id}
                                onClick={() => openActionModal(entry)}
                                type="button"
                              >
                                View / Edit
                              </button>
                              <button
                                className="rounded-full bg-error px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                                disabled={deletingUserId === entry.id}
                                onClick={() => handleDeleteUser(entry)}
                                type="button"
                              >
                                {deletingUserId === entry.id ? "Deleting..." : "Delete"}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td className="px-6 py-8 text-sm text-on-surface-variant xl:px-8" colSpan="5">
                      No users matched your current search and role filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            <div className="flex items-center justify-between border-t border-outline-variant px-6 py-4 xl:px-8">
              <button
                className={`rounded-full px-5 py-2 text-xs font-bold uppercase tracking-widest transition-colors ${
                  safeCurrentPage <= 1
                    ? "cursor-not-allowed bg-surface-container-high text-on-surface-variant/50"
                    : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                }`}
                disabled={safeCurrentPage <= 1}
                onClick={goToPreviousPage}
                type="button"
              >
                Back
              </button>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-on-surface-variant">
                {visibleStart}-{visibleEnd} of {filteredUsers.length}
              </p>
              <button
                className={`rounded-full px-5 py-2 text-xs font-bold uppercase tracking-widest transition-colors ${
                  safeCurrentPage >= totalPages
                    ? "cursor-not-allowed bg-surface-container-high text-on-surface-variant/50"
                    : "bg-error text-white hover:opacity-90"
                }`}
                disabled={safeCurrentPage >= totalPages}
                onClick={goToNextPage}
                type="button"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </main>
      {isAddUserModalOpen ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-surface-container-highest/30 px-4 py-6">
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest shadow-xl">
            <div className="flex items-center justify-between border-b border-outline-variant px-6 py-5 xl:px-8">
              <div>
                <h2 className="font-headline text-2xl font-black uppercase tracking-tight text-on-surface">{isEditMode ? "Edit User" : "Add New User"}</h2>
                <p className="mt-1 text-xs font-bold uppercase tracking-widest text-on-surface-variant">
                  {isEditMode ? "Update the selected user information" : "Fill in the required user information"}
                </p>
              </div>
              <button
                className="rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
                onClick={closeAddUserModal}
                type="button"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form className="flex-1 space-y-5 overflow-y-auto px-6 py-6 xl:px-8 xl:py-8" onSubmit={handleAddUserSubmit}>
              <div className="grid gap-4 md:grid-cols-2">
                <label className="flex flex-col gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">First Name</span>
                  <input
                    className="rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                    name="firstName"
                    onChange={handleNewUserFormChange}
                    placeholder="Enter first name"
                    type="text"
                    value={newUserForm.firstName}
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Last Name</span>
                  <input
                    className="rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                    name="lastName"
                    onChange={handleNewUserFormChange}
                    placeholder="Enter last name"
                    type="text"
                    value={newUserForm.lastName}
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Email</span>
                  <input
                    className="rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                    name="email"
                    onChange={handleNewUserFormChange}
                    placeholder="name@example.com"
                    type="email"
                    value={newUserForm.email}
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">
                    {isEditMode ? "Password (Optional)" : "Password"}
                  </span>
                  <input
                    className="rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                    name="password"
                    onChange={handleNewUserFormChange}
                    placeholder={isEditMode ? "Leave blank to keep current password" : "Enter password"}
                    type="password"
                    value={newUserForm.password}
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Phone Number</span>
                  <input
                    className="rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                    name="phoneNumber"
                    onChange={handleNewUserFormChange}
                    placeholder="+63 9XX XXX XXXX"
                    type="text"
                    value={newUserForm.phoneNumber}
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Role</span>
                  <select
                    className="rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                    name="role"
                    onChange={handleNewUserFormChange}
                    value={newUserForm.role}
                  >
                    <option value="" disabled>Select Role</option>
                    {(isEditMode && normalizeUserRoleOption(newUserForm.role) === "4"
                      ? [...ADD_USER_ROLE_OPTIONS, { value: "4", label: "Customer" }]
                      : ADD_USER_ROLE_OPTIONS
                    ).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Birth Date</span>
                  <input
                    className="rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                    name="birthDate"
                    onChange={handleNewUserFormChange}
                    type="date"
                    value={newUserForm.birthDate}
                  />
                </label>
                <label className="flex flex-col gap-2 md:col-span-2">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Gender</span>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {GENDER_OPTIONS.map((genderOption) => (
                      <label
                        className={`flex cursor-pointer items-center justify-between rounded-xl border px-4 py-3 text-sm transition-colors ${
                          newUserForm.gender === genderOption.value
                            ? "border-outline-variant bg-surface text-on-surface"
                            : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface"
                        }`}
                        key={genderOption.value}
                      >
                        <span>{genderOption.label}</span>
                        <input
                          checked={newUserForm.gender === genderOption.value}
                          className="h-4 w-4 accent-primary"
                          name="gender"
                          onChange={handleNewUserFormChange}
                          type="radio"
                          value={genderOption.value}
                        />
                      </label>
                    ))}
                  </div>
                </label>
                <label className="flex flex-col gap-2 md:col-span-2">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">ADDRESS</span>
                  <textarea
                    className="min-h-[96px] rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                    name="address"
                    onChange={handleNewUserFormChange}
                    placeholder="Enter complete address"
                    value={newUserForm.address}
                  />
                </label>
              </div>

              {isRiderRoleValue(newUserForm.role) ? (
                <div className="space-y-4 rounded-lg border border-outline-variant bg-surface-container-low p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">
                        Motorcycle Information
                      </p>
                      <p className="mt-1 text-xs text-on-surface-variant">
                        Add the assigned motorcycle details for this rider account.
                      </p>
                    </div>
                    <button
                      className="rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high"
                      onClick={openRiderMotorcycleSection}
                      type="button"
                    >
                      {isRiderMotorcycleSectionOpen ? "Edit Motorcycle Information" : "Add Motorcycle Information"}
                    </button>
                  </div>

                  {riderMotorcycleError ? (
                    <div className="rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm font-semibold text-error">
                      {riderMotorcycleError}
                    </div>
                  ) : null}

                  {isRiderMotorcycleSectionOpen ? (
                    isRiderMotorcycleLoading ? (
                      <div className="rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-4 text-sm text-on-surface-variant">
                        Loading motorcycle information...
                      </div>
                    ) : (
                      <div className="grid gap-4 md:grid-cols-2">
                        <label className="flex flex-col gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">License Number</span>
                          <input
                            className="rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                            name="licenseNumber"
                            onChange={handleRiderMotorcycleFormChange}
                            placeholder="Enter license number"
                            type="text"
                            value={riderMotorcycleForm.licenseNumber}
                          />
                        </label>
                        <label className="flex flex-col gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Vehicle Type</span>
                          <input
                            className="rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                            name="vehicleType"
                            onChange={handleRiderMotorcycleFormChange}
                            placeholder="Motorcycle model or type"
                            type="text"
                            value={riderMotorcycleForm.vehicleType}
                          />
                        </label>
                        <label className="flex flex-col gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Vehicle Color</span>
                          <input
                            className="rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                            name="vehicleColor"
                            onChange={handleRiderMotorcycleFormChange}
                            placeholder="Enter vehicle color"
                            type="text"
                            value={riderMotorcycleForm.vehicleColor}
                          />
                        </label>
                        <label className="flex flex-col gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Plate Number</span>
                          <input
                            className="rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
                            name="plateNumber"
                            onChange={handleRiderMotorcycleFormChange}
                            placeholder="Enter plate number"
                            type="text"
                            value={riderMotorcycleForm.plateNumber}
                          />
                        </label>
                      </div>
                    )
                  ) : null}
                </div>
              ) : null}

              {addUserError ? (
                <div className="rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm font-semibold text-error">
                  {addUserError}
                </div>
              ) : null}

              <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                <button
                  className="rounded-lg border border-outline-variant bg-surface-container-lowest px-6 py-3 text-sm font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high"
                  onClick={closeAddUserModal}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="rounded-lg bg-error px-6 py-3 text-sm font-bold uppercase tracking-widest text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={isSubmittingNewUser}
                  type="submit"
                >
                  {isSubmittingNewUser ? (isEditMode ? "Updating..." : "Saving...") : isEditMode ? "Update User" : "Save User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
      {isRiderDetailsModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-surface-container-highest/40 p-3 sm:items-center sm:p-4">
          <div className="w-full max-w-4xl overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest shadow-xl">
            <div className="flex items-center justify-between border-b border-outline-variant px-4 py-4 sm:px-6 sm:py-5 xl:px-8">
              <div>
                <h2 className="font-headline text-xl font-black uppercase tracking-tight text-on-surface sm:text-2xl">
                  Rider Details
                </h2>
                <p className="mt-1 text-[11px] uppercase tracking-widest text-on-surface-variant sm:text-xs">
                  Additional rider information from Supabase riders table.
                </p>
              </div>
              <button
                className="rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
                onClick={closeRiderDetailsModal}
                type="button"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="max-h-[78vh] space-y-5 overflow-y-auto p-4 sm:max-h-[70vh] sm:p-6 xl:px-8 xl:py-7">
              <div className="grid gap-3 rounded-lg border border-outline-variant bg-surface-container-low p-4 sm:grid-cols-2 sm:gap-4 sm:p-5">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Name</p>
                  <p className="mt-1 text-sm font-semibold text-on-surface">
                    {String(selectedRiderUser?.name ?? "").trim() || "Unknown Rider"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Email</p>
                  <p className="mt-1 text-sm font-semibold text-on-surface">
                    {String(selectedRiderUser?.email ?? "").trim() || "-"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Role</p>
                  <span
                    className={`mt-2 inline-flex items-center rounded-full border px-3 py-1 text-[10px] font-headline font-bold uppercase tracking-widest ${selectedRiderRoleBadge.badgeClass}`}
                  >
                    {selectedRiderRoleBadge.label}
                  </span>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-on-surface-variant">Activity Status</p>
                  <p className="mt-1 text-sm font-semibold text-on-surface">
                    {String(selectedRiderUser?.status ?? "").trim() || "-"}
                  </p>
                </div>
              </div>

              {riderDetailsError ? (
                <div className="rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm font-semibold text-error">
                  {riderDetailsError}
                </div>
              ) : null}

              {riderDetailsLoading ? (
                <div className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-6 text-sm text-on-surface-variant">
                  Loading rider details...
                </div>
              ) : selectedRiderDetails ? (
                <div className="overflow-x-auto rounded-lg border border-outline-variant bg-surface-container-lowest">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="bg-inverse-surface text-on-tertiary">
                        <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.2em] text-on-tertiary sm:px-5">
                          Field
                        </th>
                        <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.2em] text-on-tertiary sm:px-5">
                          Value
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {riderDetailRows.map((row) => (
                        <tr className="bg-surface-container-lowest transition-colors hover:bg-surface" key={row.label}>
                          <td className="px-4 py-3 text-xs font-bold uppercase tracking-widest text-on-surface-variant sm:px-5">
                            {row.label}
                          </td>
                          <td className="px-4 py-3 text-sm font-semibold text-on-surface break-words sm:px-5">
                            {row.value}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="rounded-lg border border-outline-variant bg-surface-container-low px-4 py-6 text-sm text-on-surface-variant">
                  No rider details available.
                </div>
              )}

              <div className="flex flex-col gap-3 border-t border-outline-variant pt-5 sm:flex-row sm:justify-end">
                <button
                  className="rounded border border-outline-variant bg-surface-container px-6 py-3 text-xs font-label font-semibold text-on-surface transition-colors hover:bg-surface-container-high sm:w-auto"
                  onClick={closeRiderDetailsModal}
                  type="button"
                >
                  Close
                </button>
                <button
                  className="rounded-xl bg-primary px-6 py-3 text-xs font-bold uppercase tracking-widest text-on-primary transition-all hover:bg-primary/90 sm:w-auto"
                  onClick={openUserEditFromRiderModal}
                  type="button"
                >
                  Edit User
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
      {isRiderApprovalModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-container-highest/30 px-4 py-6">
          <div className="w-full max-w-6xl rounded-lg border border-outline-variant bg-surface-container-lowest shadow-xl">
            <div className="flex items-center justify-between border-b border-outline-variant px-6 py-5 xl:px-8">
              <div>
                <h2 className="font-headline text-2xl font-extrabold uppercase tracking-wide">Approve Riders Registration</h2>
                <p className="mt-1 text-xs uppercase tracking-widest text-on-surface-variant">
                  Review rider entries and apply actions.
                </p>
              </div>
              <button
                className="rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
                onClick={closeRiderApprovalModal}
                type="button"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="px-6 py-6 xl:px-8 xl:py-8">
              {riderApprovalMessage ? (
                <div className="mb-5 rounded-xl border border-tertiary/30 bg-tertiary/10 px-4 py-3 text-sm font-semibold text-tertiary">
                  {riderApprovalMessage}
                </div>
              ) : null}

              <div className="overflow-hidden rounded-lg border border-outline-variant">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-inverse-surface text-on-tertiary">
                      <th className="px-5 py-4 text-xs font-bold uppercase tracking-[0.2em] text-on-tertiary">First Name</th>
                      <th className="px-5 py-4 text-xs font-bold uppercase tracking-[0.2em] text-on-tertiary">Last Name</th>
                      <th className="px-5 py-4 text-xs font-bold uppercase tracking-[0.2em] text-on-tertiary">Phone Number</th>
                      <th className="px-5 py-4 text-xs font-bold uppercase tracking-[0.2em] text-on-tertiary">Rider</th>
                      <th className="px-5 py-4 text-xs font-bold uppercase tracking-[0.2em] text-on-tertiary">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/5">
                    {usersLoading ? (
                      <tr>
                        <td className="px-5 py-6 text-sm text-on-surface-variant" colSpan="5">
                          Loading riders...
                        </td>
                      </tr>
                    ) : usersError ? (
                      <tr>
                        <td className="px-5 py-6 text-sm text-error" colSpan="5">
                          {usersError}
                        </td>
                      </tr>
                    ) : filteredRiderRegistrationRows.length ? (
                      filteredRiderRegistrationRows.map((row) => {
                        const approvalStatus = riderApprovalStatusById[row.id] ?? row.approvalState;
                        const isApproved = approvalStatus === "approved";
                        const isRejected = approvalStatus === "rejected";
                        const isSubmittingRow = riderApprovalSubmittingId === row.id;

                        return (
                          <tr className="bg-surface-container-lowest hover:bg-surface" key={row.id}>
                            <td className="px-5 py-4 text-sm text-on-surface">{row.firstName}</td>
                            <td className="px-5 py-4 text-sm text-on-surface">{row.lastName}</td>
                            <td className="px-5 py-4 text-sm text-on-surface">{row.phoneNumber}</td>
                            <td className="px-5 py-4 text-sm">
                              <span className="inline-block rounded-full border border-tertiary-container/20 bg-tertiary-container/10 px-3 py-1 text-[10px] font-headline font-bold uppercase tracking-widest text-tertiary">
                                {row.riderLabel}
                              </span>
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  className={`rounded-full px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-white ${
                                    isApproved ? "bg-tertiary" : "bg-error hover:opacity-90"
                                  }`}
                                  disabled={isSubmittingRow}
                                  onClick={() => handleRiderRegistrationAction(row, "approved")}
                                  type="button"
                                >
                                  {isSubmittingRow ? "Saving..." : isApproved ? "Approved" : "Approve"}
                                </button>
                                <button
                                  className={`rounded-full px-4 py-1.5 text-[10px] font-bold uppercase tracking-widest text-white ${
                                    isRejected ? "bg-error" : "bg-error hover:opacity-90"
                                  }`}
                                  disabled={isSubmittingRow}
                                  onClick={() => handleRiderRegistrationAction(row, "rejected")}
                                  type="button"
                                >
                                  {isSubmittingRow ? "Saving..." : isRejected ? "Rejected" : "Reject"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td className="px-5 py-6 text-sm text-on-surface-variant" colSpan="5">
                          No rider registrations found for the current search/filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  className="rounded-xl border border-outline-variant bg-surface-container px-6 py-3 text-sm font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high"
                  onClick={closeRiderApprovalModal}
                  type="button"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default Users;
