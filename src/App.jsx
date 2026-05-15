import { lazy, useEffect, useRef, useState } from "react";
const Login = lazy(() => import("./admin/AdminLogin.jsx"));
const Dashboard = lazy(() => import("./admin/Admindashboard.jsx"));
const Menu = lazy(() => import("./admin/Adminmenu.jsx"));
const Eventory = lazy(() => import("./admin/Admininventory.jsx"));
const Users = lazy(() => import("./admin/AdminUsers.jsx"));
const Supplier = lazy(() => import("./admin/supplier.jsx"));
const Reports = lazy(() => import("./admin/reports.jsx"));
const Orders = lazy(() => import("./admin/orders.jsx"));
const AssignRider = lazy(() => import("./admin/Adminassign-rider.jsx"));
const LandingPage = lazy(() => import("./landingpage/landingpage.jsx"));
const LandingPageSectionView = lazy(() => import("./landingpage/landingpagesectionview.jsx"));
const AllIn = lazy(() => import("./landingpage/allin.jsx"));
const Registration = lazy(() => import("./landingpage/registration.jsx"));
const SelectionModal = lazy(() => import("./landingpage/selectionModal.jsx"));
const CustomerLogin = lazy(() => import("./customer/customerLogin.jsx"));
const CustomerDashboard = lazy(() => import("./customer/customer-desk-dash.jsx"));
const CustomerDeskMenu = lazy(() => import("./customer/customer-desk-menu.jsx"));
const CustomerOrderSummary = lazy(() => import("./customer/customer-order-summary.jsx"));
const CustomerDeskTrack = lazy(() => import("./customer/customer-desk-track.jsx"));
const CustomerDeskProfile = lazy(() => import("./customer/customer-desk-prof.jsx"));
const CustomerSettings = lazy(() => import("./customer/customerSettings.jsx"));
const CustomerSupportModal = lazy(() => import("./customer/customer-support-modal.jsx"));
const RiderLogin = lazy(() => import("./rider/rider-login.jsx"));
const RiderDashboard = lazy(() => import("./rider/rider-desk-dash.jsx"));
const RiderDeskEarnings = lazy(() => import("./rider/rider-desk-earnings.jsx"));
const RiderDeskDeliveries = lazy(() => import("./rider/rider-desk-deliveries.jsx"));
const RiderDeskHistory = lazy(() => import("./rider/rider-desk-history.jsx"));
const CashoutModal = lazy(() => import("./rider/cashout-modal.jsx"));
const RiderSettingsModal = lazy(() => import("./rider/RiderSettingsModal.jsx"));
const CashiersLog = lazy(() => import("./staff/log.jsx"));
const CashiersPosDash = lazy(() => import("./cashier/cashiers-pos-dash.jsx"));
const CashiersOrders = lazy(() => import("./staff/orders.jsx"));
const CashiersKit = lazy(() => import("./staff/kit.jsx"));
const CashiersInventory = lazy(() => import("./staff/inventory.jsx"));
const AddItem = lazy(() => import("./staff/add-item.jsx"));
const CashierNotificationsModal = lazy(() => import("./staff/NotificationsModal.jsx"));
const CashierSettingsModal = lazy(() => import("./cashier/CashierSettingsModal.jsx"));
const InventoryAdd = lazy(() => import("./admin/inventory-add.jsx"));
const InventoryUpdate = lazy(() => import("./admin/inventory-update.jsx"));
const AddProductModal = lazy(() => import("./admin/add-product-modal.jsx"));
const UserLogs = lazy(() => import("./admin/UserLogs.jsx"));
const ReturnRequest = lazy(() => import("./admin/ReturnRequest.jsx"));
const RiderCashoutCommissions = lazy(() => import("./admin/RiderCashoutCommissions.jsx"));
import {
  fetchCustomerSupportContact,
  placeCustomerOrder,
  logUserActivity,
  updateAdminUser,
  uploadRiderProfileImage,
} from "./createClient.js";

const configuredCustomerRoleIds = Array.from(
  new Set(
    String(import.meta.env.VITE_CUSTOMER_ROLE_IDS ?? import.meta.env.VITE_CUSTOMER_ROLE_ID ?? "2,4")
      .split(",")
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isFinite(value) && value > 0),
  ),
);
const configuredRiderRoleIds = Array.from(
  new Set(
    String(import.meta.env.VITE_RIDER_ROLE_IDS ?? import.meta.env.VITE_RIDER_ROLE_ID ?? "3")
      .split(",")
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isFinite(value) && value > 0),
  ),
);
const configuredCashierRoleIds = Array.from(
  new Set(
    String(import.meta.env.VITE_CASHIER_ROLE_IDS ?? import.meta.env.VITE_CASHIER_ROLE_ID ?? "5")
      .split(",")
      .map((value) => Number(value.trim()))
      .filter((value) => Number.isFinite(value) && value > 0),
  ),
);

const ENTRY_PAGE_STORAGE_KEY = "abc_entry_page";
const ADMIN_PAGE_STORAGE_KEY = "abc_admin_page";

const VALID_ENTRY_PAGES = new Set([
  "landing",
  "allin",
  "landingMenu",
  "registration",
  "landingSectionView",
  "selectionModal",
  "login",
  "customerLogin",
  "customerDashboard",
  "customerDeskMenu",
  "customerOrderSummary",
  "customerDeskTrack",
  "customerDeskProfile",
  "customerSettings",
  "riderLogin",
  "riderDashboard",
  "riderEarnings",
  "riderCashout",
  "riderDeliveries",
  "riderHistory",
  "cashierLog",
  "cashierPosDash",
  "cashierOrders",
  "cashierKitchen",
  "cashierInventory",
  "cashierAddItem",
]);

const VALID_ADMIN_PAGES = new Set([
  "dashboard",
  "orders",
  "menu",
  "inventory",
  "riderDispatch",
  "users",
  "suppliers",
  "riderCashouts",
  "reports",
  "userLogs",
  "returnRequest",
  "inventoryAdd",
  "inventoryUpdate",
  "inventoryProducts",
]);

const CUSTOMER_DELIVERY_FEE = 20;
const CUSTOMER_SERVICE_FEE = 0;
const INVALID_ADDRESS_TEXT_PATTERN = /^(?:undefined|null|nan|n\/a|na)(?:\s*,\s*(?:undefined|null|nan|n\/a|na))?$/i;
const GEOLOCATION_ERROR_MESSAGES = {
  1: "Location access denied. Please allow location permission and try again.",
  2: "Unable to detect your location right now. Please try again.",
  3: "Location request timed out. Please try again.",
};

function normalizeAddressText(value) {
  const text = String(value ?? "").trim();

  if (!text) {
    return "";
  }

  if (INVALID_ADDRESS_TEXT_PATTERN.test(text)) {
    return "";
  }

  return text;
}

function parseCoordinate(value, min, max) {
  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    return null;
  }

  if (parsed < min || parsed > max) {
    return null;
  }

  return parsed;
}

function readStoredViewState(key, validValues, fallback = "") {
  try {
    const rawValue = localStorage.getItem(key);
    const normalizedValue = String(rawValue ?? "").trim();

    if (!normalizedValue) {
      return fallback;
    }

    if (validValues.has(normalizedValue)) {
      return normalizedValue;
    }
  } catch {
    return fallback;
  }

  return fallback;
}

function writeStoredViewState(key, validValues, nextValue) {
  try {
    const normalizedValue = String(nextValue ?? "").trim();
    if (!normalizedValue || !validValues.has(normalizedValue)) {
      return;
    }

    localStorage.setItem(key, normalizedValue);
  } catch {
    // Ignore storage write errors.
  }
}

function hasStoredSession(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) {
      return false;
    }

    const parsed = JSON.parse(raw);
    return Boolean(parsed && typeof parsed === "object");
  } catch {
    return false;
  }
}

function resolveInitialEntryPage() {
  const storedEntryPage = readStoredViewState(ENTRY_PAGE_STORAGE_KEY, VALID_ENTRY_PAGES, "");
  if (storedEntryPage) {
    return storedEntryPage;
  }

  if (hasStoredSession("abc_customer_user")) {
    return "customerDashboard";
  }

  if (hasStoredSession("abc_rider_user")) {
    return "riderDashboard";
  }

  if (hasStoredSession("abc_cashier_user")) {
    return "cashierPosDash";
  }

  if (hasStoredSession("abc_admin_user")) {
    return "login";
  }

  return "landing";
}

function isAdminUser(user) {
  if (!user) return false;
  const roleId = Number(user.role_id);
  const roleName = String(user.role_name || user.role || "").toLowerCase();
  return roleId === 1 || roleName === "admin";
}

function isCashierUser(user) {
  if (!user) return false;
  const roleId = Number(user.role_id);
  const roleName = String(user.role_name || user.role || "").toLowerCase();
  return roleId === 2 || roleName === "cashier" || isStaffUser(user);
}

function isStaffUser(user) {
  if (!user) return false;
  const roleId = Number(user.role_id);
  const roleName = String(user.role_name || user.role || "").toLowerCase();
  return roleId === 5 || roleName === "staff";
}

function isRiderUser(user) {
  if (!user) return false;
  const roleId = Number(user.role_id);
  const roleName = String(user.role_name || user.role || "").toLowerCase();
  return roleId === 3 || roleName === "rider";
}

function isCustomerUser(user) {
  if (!user) return false;
  const roleId = Number(user.role_id);
  const roleName = String(user.role_name || user.role || "").toLowerCase();
  return roleId === 4 || roleName === "customer";
}

function resolvePreferredCustomerAddress(user) {
  const candidates = [
    user?.delivery_address,
    user?.address,
    user?.street_address,
    user?.location,
    user?.city,
  ];

  return candidates
    .map((candidate) => normalizeAddressText(candidate))
    .find((candidate) => candidate.length > 0) || "";
}

function resolveCustomerDisplayName(user) {
  return (
    [user?.first_name, user?.last_name].filter(Boolean).join(" ").trim() ||
    user?.name ||
    user?.full_name ||
    user?.username ||
    user?.email ||
    "Customer"
  );
}

function normalizeSupportContact(contact) {
  return {
    fullName: String(contact?.fullName ?? "Admin Support").trim() || "Admin Support",
    mobileNumber: String(contact?.mobileNumber ?? "").trim(),
    email: String(contact?.email ?? "").trim(),
  };
}

function App() {
  const [entryPage, setEntryPageState] = useState(() => resolveInitialEntryPage());
  const [riderActiveOrder, setRiderActiveOrder] = useState(null);
  const [customerAuthenticatedUser, setCustomerAuthenticatedUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem("abc_customer_user");
      const parsedUser = storedUser ? JSON.parse(storedUser) : null;

      if (parsedUser && !isCustomerUser(parsedUser)) {
        localStorage.removeItem("abc_customer_user");
        return null;
      }

      return parsedUser;
    } catch {
      localStorage.removeItem("abc_customer_user");
      return null;
    }
  });
  const [customerOrderItems, setCustomerOrderItems] = useState([]);
  const [customerDeliveryAddress, setCustomerDeliveryAddress] = useState("");
  const [customerLiveLocation, setCustomerLiveLocation] = useState(null);
  const [customerLocationSharing, setCustomerLocationSharing] = useState(false);
  const [customerLocationError, setCustomerLocationError] = useState("");
  const [customerPaymentMethod, setCustomerPaymentMethod] = useState("cash_on_delivery");
  const [customerOrderPlacing, setCustomerOrderPlacing] = useState(false);
  const [customerOrderError, setCustomerOrderError] = useState("");
  const customerLocationWatchIdRef = useRef(null);
  const [riderAuthenticatedUser, setRiderAuthenticatedUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem("abc_rider_user");
      const parsedUser = storedUser ? JSON.parse(storedUser) : null;

      if (parsedUser && !isRiderUser(parsedUser)) {
        localStorage.removeItem("abc_rider_user");
        return null;
      }

      return parsedUser;
    } catch {
      localStorage.removeItem("abc_rider_user");
      return null;
    }
  });
  const [cashierAuthenticatedUser, setCashierAuthenticatedUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem("abc_cashier_user");
      const parsedUser = storedUser ? JSON.parse(storedUser) : null;

      if (parsedUser && !isCashierUser(parsedUser)) {
        localStorage.removeItem("abc_cashier_user");
        return null;
      }

      return parsedUser;
    } catch {
      localStorage.removeItem("abc_cashier_user");
      return null;
    }
  });
  const [authenticatedUser, setAuthenticatedUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem("abc_admin_user");
      const parsedUser = storedUser ? JSON.parse(storedUser) : null;

      if (parsedUser && !isAdminUser(parsedUser)) {
        localStorage.removeItem("abc_admin_user");
        return null;
      }

      return parsedUser;
    } catch {
      localStorage.removeItem("abc_admin_user");
      return null;
    }
  });
  const [activePage, setActivePageState] = useState(() =>
    readStoredViewState(ADMIN_PAGE_STORAGE_KEY, VALID_ADMIN_PAGES, "dashboard"),
  );
  const [selectedInventoryUpdateItem, setSelectedInventoryUpdateItem] = useState(null);
  const [isCashierSettingsModalOpen, setIsCashierSettingsModalOpen] = useState(false);
  const [isCashierSettingsSaving, setIsCashierSettingsSaving] = useState(false);
  const [cashierSettingsError, setCashierSettingsError] = useState("");
  const [isRiderSettingsModalOpen, setIsRiderSettingsModalOpen] = useState(false);
  const [isRiderSettingsSaving, setIsRiderSettingsSaving] = useState(false);
  const [riderSettingsError, setRiderSettingsError] = useState("");
  const [isRiderSupportModalOpen, setIsRiderSupportModalOpen] = useState(false);
  const [riderSupportLoading, setRiderSupportLoading] = useState(false);
  const [riderSupportError, setRiderSupportError] = useState("");
  const [riderSupportContact, setRiderSupportContact] = useState(() =>
    normalizeSupportContact({
      fullName: "Admin Support",
      mobileNumber: "",
      email: "",
    }),
  );

  const setEntryPage = (nextEntryPage) => {
    setEntryPageState((previousEntryPage) => {
      const resolvedEntryPage =
        typeof nextEntryPage === "function" ? nextEntryPage(previousEntryPage) : nextEntryPage;
      writeStoredViewState(ENTRY_PAGE_STORAGE_KEY, VALID_ENTRY_PAGES, resolvedEntryPage);
      return resolvedEntryPage;
    });
  };

  const setActivePage = (nextAdminPage) => {
    setActivePageState((previousAdminPage) => {
      const resolvedAdminPage =
        typeof nextAdminPage === "function" ? nextAdminPage(previousAdminPage) : nextAdminPage;
      writeStoredViewState(ADMIN_PAGE_STORAGE_KEY, VALID_ADMIN_PAGES, resolvedAdminPage);
      return resolvedAdminPage;
    });
  };

  const stopCustomerLocationWatch = () => {
    const activeWatchId = customerLocationWatchIdRef.current;

    if (activeWatchId === null) {
      return;
    }

    if (navigator?.geolocation?.clearWatch) {
      navigator.geolocation.clearWatch(activeWatchId);
    }

    customerLocationWatchIdRef.current = null;
  };

  useEffect(() => {
    if (!customerAuthenticatedUser) {
      stopCustomerLocationWatch();
      setCustomerDeliveryAddress("");
      setCustomerLiveLocation(null);
      setCustomerLocationError("");
      setCustomerLocationSharing(false);
      return;
    }

    const preferredAddress = resolvePreferredCustomerAddress(customerAuthenticatedUser);
    setCustomerDeliveryAddress((currentAddress) => currentAddress || preferredAddress);
  }, [customerAuthenticatedUser]);

  useEffect(() => {
    try {
      localStorage.setItem(ENTRY_PAGE_STORAGE_KEY, entryPage);
    } catch {
      // Ignore storage write errors.
    }
  }, [entryPage]);

  useEffect(() => {
    try {
      localStorage.setItem(ADMIN_PAGE_STORAGE_KEY, activePage);
    } catch {
      // Ignore storage write errors.
    }
  }, [activePage]);

  useEffect(() => () => {
    stopCustomerLocationWatch();
  }, []);

  const onLoginSuccess = (user) => {
    setAuthenticatedUser(user);
    setActivePage("dashboard");

    logUserActivity("LOGIN_SUCCESS", "Admin Portal", "Admin successfully logged in.");
  };

  const onLogout = () => {
    logUserActivity("LOGOUT", "Admin Portal", "Admin securely logged out.");
    localStorage.removeItem("abc_admin_user");
    setAuthenticatedUser(null);
    setSelectedInventoryUpdateItem(null);
    setActivePage("dashboard");
    setEntryPage("landing");
  };

  const handleAdminNavigation = (nextPage, payload = null) => {
    if (nextPage === "inventoryUpdate" && payload && typeof payload === "object") {
      setSelectedInventoryUpdateItem(payload);
    } else if (nextPage !== "inventoryUpdate") {
      setSelectedInventoryUpdateItem(null);
    }

    setActivePage(nextPage);
  };

  const onCustomerLoginSuccess = (user) => {
    stopCustomerLocationWatch();
    setCustomerAuthenticatedUser(user);
    localStorage.setItem("abc_customer_user", JSON.stringify(user));
    setCustomerDeliveryAddress(resolvePreferredCustomerAddress(user));
    setCustomerLiveLocation(null);
    setCustomerLocationSharing(false);
    setCustomerLocationError("");
    setCustomerPaymentMethod("cash_on_delivery");
    setCustomerOrderError("");
    setEntryPage("customerDashboard");

    logUserActivity("LOGIN_SUCCESS", "Customer App", "Customer successfully logged in.");
  };

  const onCustomerUserProfileUpdate = (nextUser) => {
    if (!nextUser || !isCustomerUser(nextUser)) {
      return;
    }

    setCustomerAuthenticatedUser(nextUser);
    localStorage.setItem("abc_customer_user", JSON.stringify(nextUser));
  };

  const onCustomerSignOut = () => {
    logUserActivity("LOGOUT", "Customer App", "Customer securely logged out.");
    stopCustomerLocationWatch();
    localStorage.removeItem("abc_customer_user");
    setCustomerAuthenticatedUser(null);
    setCustomerDeliveryAddress("");
    setCustomerLiveLocation(null);
    setCustomerLocationSharing(false);
    setCustomerLocationError("");
    setCustomerPaymentMethod("cash_on_delivery");
    setCustomerOrderError("");
    setCustomerOrderPlacing(false);
    setCustomerOrderItems([]);
    setEntryPage("customerLogin");
  };

  const onCustomerLogoutToLanding = () => {
    logUserActivity("LOGOUT", "Customer App", "Customer safely logged out to landing.");
    stopCustomerLocationWatch();
    localStorage.removeItem("abc_customer_user");
    setCustomerAuthenticatedUser(null);
    setCustomerDeliveryAddress("");
    setCustomerLiveLocation(null);
    setCustomerLocationSharing(false);
    setCustomerLocationError("");
    setCustomerPaymentMethod("cash_on_delivery");
    setCustomerOrderError("");
    setCustomerOrderPlacing(false);
    setCustomerOrderItems([]);
    setEntryPage("landing");
  };

  const handleAddToOrder = (item) => {
    setCustomerOrderItems((prev) => {
      const existingItem = prev.find((i) => i.title === item.title);
      if (existingItem) {
        return prev.map((i) =>
          i.title === item.title ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, item];
    });
  };

  const handleRemoveFromOrder = (index) => {
    setCustomerOrderItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateOrderQuantity = (index, newQuantity) => {
    if (newQuantity < 1) {
      handleRemoveFromOrder(index);
      return;
    }
    setCustomerOrderItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, quantity: newQuantity } : item))
    );
  };

  const handleClearOrder = () => {
    setCustomerOrderItems([]);
    setCustomerOrderError("");
  };

  const handleShareCustomerLiveLocation = (manualLocation = null) => {
    const manualLatitude = parseCoordinate(manualLocation?.latitude, -90, 90);
    const manualLongitude = parseCoordinate(manualLocation?.longitude, -180, 180);
    const hasManualLocation = manualLatitude !== null && manualLongitude !== null;

    if (hasManualLocation) {
      stopCustomerLocationWatch();
      setCustomerLocationSharing(false);
      setCustomerLiveLocation({
        latitude: manualLatitude,
        longitude: manualLongitude,
        accuracy: Number.isFinite(Number(manualLocation?.accuracy))
          ? Number(manualLocation.accuracy)
          : null,
        capturedAt: manualLocation?.capturedAt ?? new Date().toISOString(),
      });
      setCustomerLocationError("");
      if (customerOrderError) {
        setCustomerOrderError("");
      }
      return;
    }

    if (customerLocationWatchIdRef.current !== null) {
      return;
    }

    if (!navigator?.geolocation) {
      setCustomerLocationError("Live location is not supported on this browser/device.");
      return;
    }

    setCustomerLocationSharing(true);
    setCustomerLocationError("");
    if (customerOrderError) {
      setCustomerOrderError("");
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const latitude = parseCoordinate(position?.coords?.latitude, -90, 90);
        const longitude = parseCoordinate(position?.coords?.longitude, -180, 180);
        const accuracy = Number(position?.coords?.accuracy);

        if (latitude === null || longitude === null) {
          setCustomerLocationError("Location captured is invalid. Please try again.");
          return;
        }

        setCustomerLiveLocation({
          latitude,
          longitude,
          accuracy: Number.isFinite(accuracy) ? Number(accuracy.toFixed(1)) : null,
          capturedAt: new Date().toISOString(),
        });
        setCustomerLocationError("");
      },
      (error) => {
        const fallbackMessage = "Unable to share live location right now. Please try again.";
        const message = GEOLOCATION_ERROR_MESSAGES[error?.code] || error?.message || fallbackMessage;
        setCustomerLocationError(message);

        if (error?.code === 1) {
          if (navigator?.geolocation?.clearWatch) {
            navigator.geolocation.clearWatch(watchId);
          }

          if (customerLocationWatchIdRef.current === watchId) {
            customerLocationWatchIdRef.current = null;
          }

          setCustomerLocationSharing(false);
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 0,
      },
    );

    customerLocationWatchIdRef.current = watchId;
  };

  const handleClearCustomerLiveLocation = () => {
    stopCustomerLocationWatch();
    setCustomerLocationSharing(false);
    setCustomerLiveLocation(null);
    setCustomerLocationError("");
  };

  const handlePlaceCustomerOrder = async (proceedContext = {}) => {
    if (customerOrderPlacing) {
      return { success: false };
    }

    if (!Array.isArray(customerOrderItems) || customerOrderItems.length === 0) {
      setCustomerOrderError("Your cart is empty. Add items before placing your order.");
      return { success: false };
    }

    const normalizedDeliveryAddress = normalizeAddressText(customerDeliveryAddress);
    const liveLatitude = parseCoordinate(customerLiveLocation?.latitude, -90, 90);
    const liveLongitude = parseCoordinate(customerLiveLocation?.longitude, -180, 180);
    const hasSharedLiveLocation = liveLatitude !== null && liveLongitude !== null;

    if (!normalizedDeliveryAddress) {
      setCustomerOrderError("Please enter your destination address.");
      return { success: false };
    }

    if (!hasSharedLiveLocation) {
      setCustomerOrderError("Please tap Share Live Location so rider can navigate to your exact location.");
      return { success: false };
    }

    const subtotal = customerOrderItems.reduce(
      (sum, item) => sum + (Number(item?.price) || 0) * (Number(item?.quantity) || 0),
      0,
    );
    const selectionOrderNotes = customerOrderItems
      .map((item) => {
        const title = String(item?.title ?? item?.name ?? "").trim();
        if (!title) {
          return "";
        }

        const quantity = Math.max(1, Math.floor(Number(item?.quantity) || 0));
        return `${title} x${quantity}`;
      })
      .filter(Boolean)
      .join(", ");
    const normalizedOrderNotes = String(proceedContext?.orderNotes ?? "").trim() || selectionOrderNotes;
    const totalAmount = subtotal + CUSTOMER_DELIVERY_FEE + CUSTOMER_SERVICE_FEE;
    const customerUserId =
      customerAuthenticatedUser?.user_id ??
      customerAuthenticatedUser?.id ??
      customerAuthenticatedUser?.customer_id ??
      null;

    setCustomerOrderPlacing(true);
    setCustomerOrderError("");

    try {
      const { order, error, warning } = await placeCustomerOrder({
        customerUserId,
        customerName: resolveCustomerDisplayName(customerAuthenticatedUser),
        customerEmail: customerAuthenticatedUser?.email ?? "",
        deliveryAddress: normalizedDeliveryAddress,
        liveLocation: hasSharedLiveLocation
          ? {
              latitude: liveLatitude,
              longitude: liveLongitude,
              accuracy: Number.isFinite(Number(customerLiveLocation?.accuracy))
                ? Number(customerLiveLocation.accuracy)
                : null,
              capturedAt: customerLiveLocation?.capturedAt ?? new Date().toISOString(),
            }
          : null,
        paymentMethod: customerPaymentMethod,
        items: customerOrderItems,
        orderNotes: normalizedOrderNotes,
        subtotal,
        deliveryFee: CUSTOMER_DELIVERY_FEE,
        serviceFee: CUSTOMER_SERVICE_FEE,
        totalAmount,
      });

      if (error) {
        setCustomerOrderError(error.message ?? "Unable to place your order right now.");
        return { success: false, error: error.message ?? "Unable to place your order right now." };
      }

      setCustomerOrderItems([]);
      setCustomerPaymentMethod("cash_on_delivery");
      stopCustomerLocationWatch();
      setCustomerLocationSharing(false);
      setCustomerLiveLocation(null);
      setCustomerLocationError("");
      setEntryPage("customerDeskTrack");
      return {
        success: true,
        order: order ?? null,
        warning: warning ?? "",
        receipt: {
          customerName: resolveCustomerDisplayName(customerAuthenticatedUser),
          customerEmail: String(customerAuthenticatedUser?.email ?? "").trim(),
          deliveryAddress: normalizedDeliveryAddress,
          liveLatitude: liveLatitude,
          liveLongitude: liveLongitude,
          paymentMethod: customerPaymentMethod,
          subtotal,
          deliveryFee: CUSTOMER_DELIVERY_FEE,
          serviceFee: CUSTOMER_SERVICE_FEE,
          totalAmount,
          orderNotes: normalizedOrderNotes,
          items: customerOrderItems,
        },
      };
    } catch (error) {
      setCustomerOrderError(error?.message ?? "Unable to place your order right now.");
      return { success: false, error: error?.message ?? "Unable to place your order right now." };
    } finally {
      setCustomerOrderPlacing(false);
    }
  };

  const onRiderLoginSuccess = (user) => {
    setRiderAuthenticatedUser(user);
    localStorage.setItem("abc_rider_user", JSON.stringify(user));
    setRiderSettingsError("");
    setIsRiderSettingsModalOpen(false);
    setIsRiderSupportModalOpen(false);
    setRiderSupportError("");
    setEntryPage("riderDashboard");

    logUserActivity("LOGIN_SUCCESS", "Rider App", "Rider successfully logged in.");
  };

  const handleOpenRiderSettings = () => {
    setRiderSettingsError("");
    setIsRiderSettingsModalOpen(true);
  };

  const handleCloseRiderSettings = () => {
    if (isRiderSettingsSaving) {
      return;
    }
    setRiderSettingsError("");
    setIsRiderSettingsModalOpen(false);
  };

  const handleCloseRiderSupport = () => {
    setIsRiderSupportModalOpen(false);
  };

  const handleOpenRiderSupport = () => {
    setIsRiderSupportModalOpen(true);
    setRiderSupportLoading(true);
    setRiderSupportError("");

    fetchCustomerSupportContact()
      .then(({ contact, error }) => {
        setRiderSupportContact(normalizeSupportContact(contact));
        setRiderSupportError(error?.message ? String(error.message) : "");
      })
      .catch((error) => {
        setRiderSupportError(String(error?.message ?? "Unable to load support contact details."));
      })
      .finally(() => {
        setRiderSupportLoading(false);
      });
  };

  const handleSubmitRiderSettings = async (formValues = {}) => {
    if (!riderAuthenticatedUser || !isRiderUser(riderAuthenticatedUser)) {
      setRiderSettingsError("No active rider session found.");
      return;
    }

    setIsRiderSettingsSaving(true);
    setRiderSettingsError("");
    const toFriendlyRiderSettingsError = (rawMessage) => {
      const normalizedMessage = String(rawMessage ?? "").toLowerCase();
      if (normalizedMessage.includes("row-level security")) {
        return "You can update profile details, but current Supabase policy is blocking this profile-image/database change. Please ask admin to allow rider profile updates.";
      }
      return String(rawMessage ?? "").trim() || "Unable to update rider profile.";
    };

    try {
      let normalizedUser = { ...riderAuthenticatedUser };
      const { user: updatedUser, error } = await updateAdminUser({
        userRow: riderAuthenticatedUser,
        firstName: formValues.firstName,
        lastName: formValues.lastName,
        email: formValues.email,
        password: formValues.password,
        phoneNumber: formValues.phoneNumber,
        role:
          String(
            riderAuthenticatedUser?.role_name ??
              riderAuthenticatedUser?.role ??
              riderAuthenticatedUser?.user_role ??
              "rider",
          ).trim() || "rider",
        birthDate: formValues.birthDate,
        gender: formValues.gender,
        address: formValues.address,
      });

      if (error) {
        setRiderSettingsError(toFriendlyRiderSettingsError(error.message));
        return;
      }

      if (updatedUser && typeof updatedUser === "object") {
        normalizedUser = {
          ...normalizedUser,
          ...updatedUser,
        };
      }

      const selectedProfileFile = formValues?.profileImageFile;
      if (selectedProfileFile instanceof File) {
        const riderUserId =
          normalizedUser?.user_id ??
          normalizedUser?.id ??
          riderAuthenticatedUser?.user_id ??
          riderAuthenticatedUser?.id ??
          null;
        const riderRoleId = Number(
          normalizedUser?.role_id ??
            riderAuthenticatedUser?.role_id ??
            3,
        );

        const uploadResult = await uploadRiderProfileImage({
          userId: riderUserId,
          roleId: riderRoleId,
          file: selectedProfileFile,
        });

        if (uploadResult.error) {
          setRiderAuthenticatedUser(normalizedUser);
          localStorage.setItem("abc_rider_user", JSON.stringify(normalizedUser));
          setRiderSettingsError(toFriendlyRiderSettingsError(uploadResult.error.message));
          return;
        }

        if (uploadResult.user && typeof uploadResult.user === "object") {
          normalizedUser = {
            ...normalizedUser,
            ...uploadResult.user,
          };
        }
      }

      setRiderAuthenticatedUser(normalizedUser);
      localStorage.setItem("abc_rider_user", JSON.stringify(normalizedUser));
      setRiderSettingsError("");
      setIsRiderSettingsModalOpen(false);
    } catch (error) {
      setRiderSettingsError(toFriendlyRiderSettingsError(error?.message));
    } finally {
      setIsRiderSettingsSaving(false);
    }
  };

  const onCashierLoginSuccess = (user) => {
    setCashierAuthenticatedUser(user);
    localStorage.setItem("abc_cashier_user", JSON.stringify(user));
    setCashierSettingsError("");
    setIsCashierSettingsModalOpen(false);
    setEntryPage("cashierPosDash");

    logUserActivity("LOGIN_SUCCESS", "POS Terminal", "Cashier successfully logged in.");
  };

  const onCashierClockOutToLanding = () => {
    logUserActivity("LOGOUT", "POS Terminal", "Cashier successfully clocked out.");
    localStorage.removeItem("abc_cashier_user");
    setCashierAuthenticatedUser(null);
    setCashierSettingsError("");
    setIsCashierSettingsModalOpen(false);
    setEntryPage("landing");
  };

  const handleOpenCashierSettings = () => {
    setCashierSettingsError("");
    setIsCashierSettingsModalOpen(true);
  };

  const handleCloseCashierSettings = () => {
    if (isCashierSettingsSaving) {
      return;
    }
    setCashierSettingsError("");
    setIsCashierSettingsModalOpen(false);
  };

  const handleSubmitCashierSettings = async (formValues = {}) => {
    if (!cashierAuthenticatedUser || !isCashierUser(cashierAuthenticatedUser)) {
      setCashierSettingsError("No active cashier session found.");
      return;
    }

    setIsCashierSettingsSaving(true);
    setCashierSettingsError("");

    try {
      const { user: updatedUser, error } = await updateAdminUser({
        userRow: cashierAuthenticatedUser,
        firstName: formValues.firstName,
        lastName: formValues.lastName,
        email: formValues.email,
        password: formValues.password,
        phoneNumber: formValues.phoneNumber,
        role:
          String(
            cashierAuthenticatedUser?.role_name ??
              cashierAuthenticatedUser?.role ??
              cashierAuthenticatedUser?.user_role ??
              "cashier",
          ).trim() || "cashier",
        birthDate: formValues.birthDate,
        gender: formValues.gender,
        address: formValues.address,
      });

      if (error) {
        setCashierSettingsError(error.message ?? "Unable to update cashier profile.");
        return;
      }

      const normalizedUser = {
        ...cashierAuthenticatedUser,
        ...(updatedUser && typeof updatedUser === "object" ? updatedUser : {}),
      };

      setCashierAuthenticatedUser(normalizedUser);
      localStorage.setItem("abc_cashier_user", JSON.stringify(normalizedUser));
      setIsCashierSettingsModalOpen(false);
      setCashierSettingsError("");
    } catch (error) {
      setCashierSettingsError(error?.message ?? "Unable to update cashier profile.");
    } finally {
      setIsCashierSettingsSaving(false);
    }
  };

  const onAllInLoginSuccess = (user) => {
    if (!user || typeof user !== "object") {
      return false;
    }

    if (isAdminUser(user)) {
      localStorage.setItem("abc_admin_user", JSON.stringify(user));
      setAuthenticatedUser(user);
      setActivePage("dashboard");
      setEntryPage("login");
      return true;
    }

    if (isStaffUser(user)) {
      onCashierLoginSuccess(user);
      setEntryPage("cashierOrders");
      return true;
    }

    if (isCashierUser(user)) {
      onCashierLoginSuccess(user);
      return true;
    }

    if (isCustomerUser(user)) {
      onCustomerLoginSuccess(user);
      return true;
    }

    if (isRiderUser(user)) {
      onRiderLoginSuccess(user);
      return true;
    }

    return false;
  };

  const riderSupportModal = (
    <CustomerSupportModal
      errorMessage={riderSupportError}
      isOpen={isRiderSupportModalOpen}
      loading={riderSupportLoading}
      onClose={handleCloseRiderSupport}
      supportContact={riderSupportContact}
      title="Rider Support"
    />
  );

  if (entryPage === "landing") {
    return (
      <LandingPage
        onGetStarted={() => setEntryPage("allin")}
        onDeployOrder={() => setEntryPage("allin")}
        onBrowseAllAssets={() => setEntryPage("allin")}
        onCartClick={() => setEntryPage("allin")}
        onAddToOrder={() => setEntryPage("allin")}
      />
    );
  }

  if (entryPage === "allin" || entryPage === "landingMenu") {
    return (
      <AllIn
        onBack={() => setEntryPage("landing")}
        onLoginSuccess={onAllInLoginSuccess}
        onSignIn={() => setEntryPage("registration")}
      />
    );
  }

  if (entryPage === "registration") {
    return <Registration onSignIn={() => setEntryPage("allin")} />;
  }

  if (entryPage === "landingSectionView") {
    return (
      <LandingPageSectionView
        onClose={() => setEntryPage("landing")}
        onConfirm={() => setEntryPage("selectionModal")}
      />
    );
  }

  if (entryPage === "selectionModal") {
    const handleRoleSelection = (roleKey) => {
      if (roleKey === "customer") {
        if (customerAuthenticatedUser && isCustomerUser(customerAuthenticatedUser)) {
          setEntryPage("customerDashboard");
          return;
        }

        setEntryPage("customerLogin");
        return;
      }

      if (roleKey === "rider") {
        localStorage.removeItem("abc_rider_user");
        setRiderAuthenticatedUser(null);
        setIsRiderSupportModalOpen(false);
        setRiderSupportError("");
        setEntryPage("riderLogin");
        return;
      }

      if (roleKey === "cashier") {
        localStorage.removeItem("abc_cashier_user");
        setCashierAuthenticatedUser(null);
        setEntryPage("cashierLog");
        return;
      }

      if (roleKey === "admin") {
        setEntryPage("login");
      }
    };

    return (
      <SelectionModal
        onBackHome={() => setEntryPage("landing")}
        onConfirmSelection={handleRoleSelection}
      />
    );
  }

  if (entryPage === "cashierLog") {
    if (cashierAuthenticatedUser && isCashierUser(cashierAuthenticatedUser)) {
      return (
        <>
          <CashiersPosDash
            onClockOut={onCashierClockOutToLanding}
            onNavigateDashboard={() => setEntryPage("cashierPosDash")}
            onNavigateInventory={() => setEntryPage("cashierInventory")}
            onNavigateKitchen={() => setEntryPage("cashierKitchen")}
            onNavigateOrders={() => setEntryPage("cashierOrders")}
            onOpenSettings={handleOpenCashierSettings}
          />
          <CashierSettingsModal
            errorMessage={cashierSettingsError}
            isOpen={isCashierSettingsModalOpen}
            isSaving={isCashierSettingsSaving}
            onClose={handleCloseCashierSettings}
            onSubmit={handleSubmitCashierSettings}
            user={cashierAuthenticatedUser}
          />
        </>
      );
    }

    return (
      <CashiersLog
        onBackToLanding={() => setEntryPage("landing")}
        onLoginSuccess={onCashierLoginSuccess}
      />
    );
  }

  if (entryPage === "cashierPosDash") {
    if (!cashierAuthenticatedUser || !isCashierUser(cashierAuthenticatedUser)) {
      localStorage.removeItem("abc_cashier_user");
      return (
        <CashiersLog
          onBackToLanding={() => setEntryPage("landing")}
          onLoginSuccess={onCashierLoginSuccess}
        />
      );
    }

    return (
      <>
        <CashiersPosDash
          onClockOut={onCashierClockOutToLanding}
          onNavigateDashboard={() => setEntryPage("cashierPosDash")}
          onNavigateInventory={() => setEntryPage("cashierInventory")}
          onNavigateKitchen={() => setEntryPage("cashierKitchen")}
          onNavigateOrders={() => setEntryPage("cashierOrders")}
          onOpenSettings={handleOpenCashierSettings}
        />
        <CashierSettingsModal
          errorMessage={cashierSettingsError}
          isOpen={isCashierSettingsModalOpen}
          isSaving={isCashierSettingsSaving}
          onClose={handleCloseCashierSettings}
          onSubmit={handleSubmitCashierSettings}
          user={cashierAuthenticatedUser}
        />
      </>
    );
  }

  if (entryPage === "cashierOrders") {
    if (!cashierAuthenticatedUser || !isCashierUser(cashierAuthenticatedUser)) {
      localStorage.removeItem("abc_cashier_user");
      return (
        <CashiersLog
          onBackToLanding={() => setEntryPage("landing")}
          onLoginSuccess={onCashierLoginSuccess}
        />
      );
    }

    return (
      <>
        <CashiersOrders
          onClockOut={onCashierClockOutToLanding}
          onNavigateDashboard={() => setEntryPage("cashierPosDash")}
          onNavigateInventory={() => setEntryPage("cashierInventory")}
          onNavigateKitchen={() => setEntryPage("cashierKitchen")}
          onNavigateOrders={() => setEntryPage("cashierOrders")}
          onOpenSettings={handleOpenCashierSettings}
        />
        <CashierSettingsModal
          errorMessage={cashierSettingsError}
          isOpen={isCashierSettingsModalOpen}
          isSaving={isCashierSettingsSaving}
          onClose={handleCloseCashierSettings}
          onSubmit={handleSubmitCashierSettings}
          user={cashierAuthenticatedUser}
        />
      </>
    );
  }

  if (entryPage === "cashierKitchen") {
    if (!cashierAuthenticatedUser || !isCashierUser(cashierAuthenticatedUser)) {
      localStorage.removeItem("abc_cashier_user");
      return (
        <CashiersLog
          onBackToLanding={() => setEntryPage("landing")}
          onLoginSuccess={onCashierLoginSuccess}
        />
      );
    }

    return (
      <>
        <CashiersKit
          onClockOut={onCashierClockOutToLanding}
          onNavigateDashboard={() => setEntryPage("cashierPosDash")}
          onNavigateInventory={() => setEntryPage("cashierInventory")}
          onNavigateKitchen={() => setEntryPage("cashierKitchen")}
          onNavigateOrders={() => setEntryPage("cashierOrders")}
          onOpenSettings={handleOpenCashierSettings}
        />
        <CashierNotificationsModal onNavigateOrders={() => setEntryPage("cashierOrders")} />
        <CashierSettingsModal
          errorMessage={cashierSettingsError}
          isOpen={isCashierSettingsModalOpen}
          isSaving={isCashierSettingsSaving}
          onClose={handleCloseCashierSettings}
          onSubmit={handleSubmitCashierSettings}
          user={cashierAuthenticatedUser}
        />
      </>
    );
  }

  if (entryPage === "cashierInventory") {
    if (!cashierAuthenticatedUser || !isCashierUser(cashierAuthenticatedUser)) {
      localStorage.removeItem("abc_cashier_user");
      return (
        <CashiersLog
          onBackToLanding={() => setEntryPage("landing")}
          onLoginSuccess={onCashierLoginSuccess}
        />
      );
    }

    return (
      <>
        <CashiersInventory
          onClockOut={onCashierClockOutToLanding}
          onNavigateDashboard={() => setEntryPage("cashierPosDash")}
          onNavigateInventory={() => setEntryPage("cashierInventory")}
          onNavigateKitchen={() => setEntryPage("cashierKitchen")}
          onNavigateOrders={() => setEntryPage("cashierOrders")}
          onOpenAddItem={() => setEntryPage("cashierAddItem")}
          onOpenSettings={handleOpenCashierSettings}
        />
        <CashierNotificationsModal onNavigateOrders={() => setEntryPage("cashierOrders")} />
        <CashierSettingsModal
          errorMessage={cashierSettingsError}
          isOpen={isCashierSettingsModalOpen}
          isSaving={isCashierSettingsSaving}
          onClose={handleCloseCashierSettings}
          onSubmit={handleSubmitCashierSettings}
          user={cashierAuthenticatedUser}
        />
      </>
    );
  }

  if (entryPage === "cashierAddItem") {
    if (!cashierAuthenticatedUser || !isCashierUser(cashierAuthenticatedUser)) {
      localStorage.removeItem("abc_cashier_user");
      return (
        <CashiersLog
          onBackToLanding={() => setEntryPage("landing")}
          onLoginSuccess={onCashierLoginSuccess}
        />
      );
    }

    return (
      <>
        <AddItem
          onClose={() => setEntryPage("cashierInventory")}
          onDiscard={() => setEntryPage("cashierInventory")}
          onSubmitItem={() => setEntryPage("cashierInventory")}
        />
        <CashierNotificationsModal onNavigateOrders={() => setEntryPage("cashierOrders")} />
      </>
    );
  }

  if (entryPage === "customerLogin") {
    if (customerAuthenticatedUser && isCustomerUser(customerAuthenticatedUser)) {
      return (
        <CustomerDashboard
          customerUser={customerAuthenticatedUser}
          onNavigateDashboard={() => setEntryPage("customerDashboard")}
          onNavigateMenu={() => setEntryPage("customerDeskMenu")}
          onNavigateTrack={() => setEntryPage("customerDeskTrack")}
          onNavigateProfile={() => setEntryPage("customerDeskProfile")}
          onNavigateSettings={() => setEntryPage("customerSettings")}
          onNavigateSupport={() => setEntryPage("customerSettings")}
          onLogout={onCustomerLogoutToLanding}
          onOpenSettings={() => setEntryPage("customerSettings")}
          onAddToOrder={handleAddToOrder}
          orderItems={customerOrderItems}
          onRemoveOrderItem={handleRemoveFromOrder}
          onUpdateOrderQuantity={handleUpdateOrderQuantity}
          onClearOrder={handleClearOrder}
          onViewOrder={() => {
            setCustomerOrderError("");
            setEntryPage("customerOrderSummary");
          }}
        />
      );
    }

    return (
      <CustomerLogin
        onBack={() => setEntryPage("selectionModal")}
        onLoginSuccess={onCustomerLoginSuccess}
      />
    );
  }

  if (entryPage === "customerDashboard") {
    if (!customerAuthenticatedUser || !isCustomerUser(customerAuthenticatedUser)) {
      localStorage.removeItem("abc_customer_user");
      return (
        <CustomerLogin
          onBack={() => setEntryPage("selectionModal")}
          onLoginSuccess={onCustomerLoginSuccess}
        />
      );
    }

    return (
      <CustomerDashboard
        customerUser={customerAuthenticatedUser}
        onNavigateDashboard={() => setEntryPage("customerDashboard")}
        onNavigateMenu={() => setEntryPage("customerDeskMenu")}
        onNavigateTrack={() => setEntryPage("customerDeskTrack")}
        onNavigateProfile={() => setEntryPage("customerDeskProfile")}
        onNavigateSettings={() => setEntryPage("customerSettings")}
        onNavigateSupport={() => setEntryPage("customerSettings")}
        onLogout={onCustomerLogoutToLanding}
        onOpenSettings={() => setEntryPage("customerSettings")}
        onAddToOrder={handleAddToOrder}
        orderItems={customerOrderItems}
        onRemoveOrderItem={handleRemoveFromOrder}
        onUpdateOrderQuantity={handleUpdateOrderQuantity}
        onClearOrder={handleClearOrder}
        onViewOrder={() => {
          setCustomerOrderError("");
          setEntryPage("customerOrderSummary");
        }}
      />
    );
  }

  if (entryPage === "customerDeskMenu") {
    if (!customerAuthenticatedUser || !isCustomerUser(customerAuthenticatedUser)) {
      localStorage.removeItem("abc_customer_user");
      return (
        <CustomerLogin
          onBack={() => setEntryPage("selectionModal")}
          onLoginSuccess={onCustomerLoginSuccess}
        />
      );
    }

    return (
      <CustomerDeskMenu
        customerUser={customerAuthenticatedUser}
        onNavigateDashboard={() => setEntryPage("customerDashboard")}
        onNavigateMenu={() => setEntryPage("customerDeskMenu")}
        onNavigateTrack={() => setEntryPage("customerDeskTrack")}
        onNavigateProfile={() => setEntryPage("customerDeskProfile")}
        onNavigateSettings={() => setEntryPage("customerSettings")}
        onNavigateSupport={() => setEntryPage("customerSettings")}
        onGoOffline={onCustomerLogoutToLanding}
        onLogout={onCustomerLogoutToLanding}
        onOpenSettings={() => setEntryPage("customerSettings")}
        onAddToOrder={handleAddToOrder}
        orderItems={customerOrderItems}
        onRemoveOrderItem={handleRemoveFromOrder}
        onUpdateOrderQuantity={handleUpdateOrderQuantity}
        onClearOrder={handleClearOrder}
        onViewOrder={() => {
          setCustomerOrderError("");
          setEntryPage("customerOrderSummary");
        }}
      />
    );
  }

  if (entryPage === "customerOrderSummary") {
    if (!customerAuthenticatedUser || !isCustomerUser(customerAuthenticatedUser)) {
      localStorage.removeItem("abc_customer_user");
      return (
        <CustomerLogin
          onBack={() => setEntryPage("selectionModal")}
          onLoginSuccess={onCustomerLoginSuccess}
        />
      );
    }

    return (
      <CustomerOrderSummary
        variant="full"
        orderItems={customerOrderItems}
        deliveryAddress={customerDeliveryAddress}
        liveLocation={customerLiveLocation}
        locationSharing={customerLocationSharing}
        locationShareError={customerLocationError}
        onBackToMenu={() => {
          stopCustomerLocationWatch();
          setCustomerLocationSharing(false);
          setEntryPage("customerDeskMenu");
        }}
        onRemoveItem={handleRemoveFromOrder}
        onUpdateQuantity={handleUpdateOrderQuantity}
        onDeliveryAddressChange={(nextAddress) => {
          setCustomerDeliveryAddress(nextAddress);
          if (customerOrderError) {
            setCustomerOrderError("");
          }
        }}
        onShareLiveLocation={handleShareCustomerLiveLocation}
        onClearLiveLocation={handleClearCustomerLiveLocation}
        onProceedOrder={handlePlaceCustomerOrder}
        onClearOrder={handleClearOrder}
        placementError={customerOrderError}
        placementLoading={customerOrderPlacing}
        paymentMethod={customerPaymentMethod}
        onPaymentMethodChange={(nextMethod) => {
          setCustomerPaymentMethod(nextMethod);
          if (customerOrderError) {
            setCustomerOrderError("");
          }
        }}
      />
    );
  }

  if (entryPage === "customerDeskTrack") {
    if (!customerAuthenticatedUser || !isCustomerUser(customerAuthenticatedUser)) {
      localStorage.removeItem("abc_customer_user");
      return (
        <CustomerLogin
          onBack={() => setEntryPage("selectionModal")}
          onLoginSuccess={onCustomerLoginSuccess}
        />
      );
    }

    return (
      <CustomerDeskTrack
        customerUser={customerAuthenticatedUser}
        onNavigateDashboard={() => setEntryPage("customerDashboard")}
        onNavigateMenu={() => setEntryPage("customerDeskMenu")}
        onNavigateTrack={() => setEntryPage("customerDeskTrack")}
        onNavigateProfile={() => setEntryPage("customerDeskProfile")}
        onNavigateSettings={() => setEntryPage("customerSettings")}
        onNavigateSupport={() => setEntryPage("customerSettings")}
        onGoOffline={onCustomerLogoutToLanding}
        onLogout={onCustomerLogoutToLanding}
        onOpenSettings={() => setEntryPage("customerSettings")}
        onNeedHelp={() => setEntryPage("customerSettings")}
      />
    );
  }

  if (entryPage === "customerDeskProfile") {
    if (!customerAuthenticatedUser || !isCustomerUser(customerAuthenticatedUser)) {
      localStorage.removeItem("abc_customer_user");
      return (
        <CustomerLogin
          onBack={() => setEntryPage("selectionModal")}
          onLoginSuccess={onCustomerLoginSuccess}
        />
      );
    }

    return (
      <CustomerDeskProfile
        customerUser={customerAuthenticatedUser}
        onCustomerUserUpdate={onCustomerUserProfileUpdate}
        onNavigateDashboard={() => setEntryPage("customerDashboard")}
        onNavigateMenu={() => setEntryPage("customerDeskMenu")}
        onNavigateTrack={() => setEntryPage("customerDeskTrack")}
        onNavigateProfile={() => setEntryPage("customerDeskProfile")}
        onNavigateSettings={() => setEntryPage("customerSettings")}
        onNavigateSupport={() => setEntryPage("customerSettings")}
        onOpenSettings={() => setEntryPage("customerSettings")}
        onNeedHelp={() => setEntryPage("customerSettings")}
        onLogout={onCustomerLogoutToLanding}
      />
    );
  }

  if (entryPage === "customerSettings") {
    if (!customerAuthenticatedUser || !isCustomerUser(customerAuthenticatedUser)) {
      localStorage.removeItem("abc_customer_user");
      return (
        <CustomerLogin
          onBack={() => setEntryPage("selectionModal")}
          onLoginSuccess={onCustomerLoginSuccess}
        />
      );
    }

    return (
      <CustomerSettings
        onNavigateHome={() => setEntryPage("customerDashboard")}
        onNavigateMenu={() => setEntryPage("customerDeskMenu")}
        onNavigateTrack={() => setEntryPage("customerDeskTrack")}
        onNavigateProfile={() => setEntryPage("customerDeskProfile")}
        onNavigateSettings={() => setEntryPage("customerSettings")}
        onNavigateSupport={() => setEntryPage("customerSettings")}
        onOpenNotifications={() => setEntryPage("customerSettings")}
        onOpenHistory={() => setEntryPage("customerSettings")}
        onGoOffline={() => setEntryPage("landing")}
        onSignOut={onCustomerSignOut}
      />
    );
  }

  if (entryPage === "riderLogin") {
    if (riderAuthenticatedUser && isRiderUser(riderAuthenticatedUser)) {
      return (
        <>
          <RiderDashboard
            onNavigateDashboard={() => { setRiderActiveOrder(null); setEntryPage("riderDashboard"); }}
            onNavigateEarnings={() => setEntryPage("riderEarnings")}
            onNavigateDeliveries={() => { setRiderActiveOrder(null); setEntryPage("riderDeliveries"); }}
            onNavigateHistory={() => setEntryPage("riderHistory")}
            onOpenSettings={handleOpenRiderSettings}
            onOpenSupport={handleOpenRiderSupport}
            onGoOffline={() => setEntryPage("landing")}
            onStartDelivery={(order) => { setRiderActiveOrder(order); setEntryPage("riderDeliveries"); }}
            riderUser={riderAuthenticatedUser}
          />
          <RiderSettingsModal
            errorMessage={riderSettingsError}
            isOpen={isRiderSettingsModalOpen}
            isSaving={isRiderSettingsSaving}
            onClose={handleCloseRiderSettings}
            onSubmit={handleSubmitRiderSettings}
            user={riderAuthenticatedUser}
          />
          {riderSupportModal}
        </>
      );
    }

    return (
      <RiderLogin
        onBack={() => setEntryPage("selectionModal")}
        onLoginSuccess={onRiderLoginSuccess}
      />
    );
  }

  if (entryPage === "riderDashboard") {
    if (!riderAuthenticatedUser || !isRiderUser(riderAuthenticatedUser)) {
      localStorage.removeItem("abc_rider_user");
      return (
        <RiderLogin
          onBack={() => setEntryPage("selectionModal")}
          onLoginSuccess={onRiderLoginSuccess}
        />
      );
    }

    return (
      <>
        <RiderDashboard
          onNavigateDashboard={() => { setRiderActiveOrder(null); setEntryPage("riderDashboard"); }}
          onNavigateEarnings={() => setEntryPage("riderEarnings")}
          onNavigateDeliveries={() => { setRiderActiveOrder(null); setEntryPage("riderDeliveries"); }}
          onNavigateHistory={() => setEntryPage("riderHistory")}
          onOpenSettings={handleOpenRiderSettings}
          onOpenSupport={handleOpenRiderSupport}
          onGoOffline={() => setEntryPage("landing")}
          onStartDelivery={(order) => { setRiderActiveOrder(order); setEntryPage("riderDeliveries"); }}
          riderUser={riderAuthenticatedUser}
        />
        <RiderSettingsModal
          errorMessage={riderSettingsError}
          isOpen={isRiderSettingsModalOpen}
          isSaving={isRiderSettingsSaving}
          onClose={handleCloseRiderSettings}
          onSubmit={handleSubmitRiderSettings}
          user={riderAuthenticatedUser}
        />
        {riderSupportModal}
      </>
    );
  }

  if (entryPage === "riderEarnings") {
    if (!riderAuthenticatedUser || !isRiderUser(riderAuthenticatedUser)) {
      localStorage.removeItem("abc_rider_user");
      return (
        <RiderLogin
          onBack={() => setEntryPage("selectionModal")}
          onLoginSuccess={onRiderLoginSuccess}
        />
      );
    }

    return (
      <>
        <RiderDeskEarnings
          onNavigateDashboard={() => setEntryPage("riderDashboard")}
          onNavigateEarnings={() => setEntryPage("riderEarnings")}
          onNavigateDeliveries={() => setEntryPage("riderDeliveries")}
          onNavigateHistory={() => setEntryPage("riderHistory")}
          onOpenSettings={handleOpenRiderSettings}
          onOpenSupport={handleOpenRiderSupport}
          onToggleOnline={() => setEntryPage("landing")}
          onCashOut={() => setEntryPage("riderCashout")}
          riderUser={riderAuthenticatedUser}
        />
        <RiderSettingsModal
          errorMessage={riderSettingsError}
          isOpen={isRiderSettingsModalOpen}
          isSaving={isRiderSettingsSaving}
          onClose={handleCloseRiderSettings}
          onSubmit={handleSubmitRiderSettings}
          user={riderAuthenticatedUser}
        />
        {riderSupportModal}
      </>
    );
  }

  if (entryPage === "riderCashout") {
    if (!riderAuthenticatedUser || !isRiderUser(riderAuthenticatedUser)) {
      localStorage.removeItem("abc_rider_user");
      return (
        <RiderLogin
          onBack={() => setEntryPage("selectionModal")}
          onLoginSuccess={onRiderLoginSuccess}
        />
      );
    }

    return (
      <>
        <CashoutModal
          onNavigateDashboard={() => setEntryPage("riderDashboard")}
          onNavigateEarnings={() => setEntryPage("riderEarnings")}
          onNavigateDeliveries={() => setEntryPage("riderDeliveries")}
          onNavigateHistory={() => setEntryPage("riderHistory")}
          onOpenSettings={handleOpenRiderSettings}
          onOpenSupport={handleOpenRiderSupport}
          onCancel={() => setEntryPage("riderEarnings")}
          onConfirmTransfer={() => setEntryPage("riderEarnings")}
          riderUser={riderAuthenticatedUser}
        />
        <RiderSettingsModal
          errorMessage={riderSettingsError}
          isOpen={isRiderSettingsModalOpen}
          isSaving={isRiderSettingsSaving}
          onClose={handleCloseRiderSettings}
          onSubmit={handleSubmitRiderSettings}
          user={riderAuthenticatedUser}
        />
        {riderSupportModal}
      </>
    );
  }

  if (entryPage === "riderDeliveries") {
    if (!riderAuthenticatedUser || !isRiderUser(riderAuthenticatedUser)) {
      localStorage.removeItem("abc_rider_user");
      return (
        <RiderLogin
          onBack={() => setEntryPage("selectionModal")}
          onLoginSuccess={onRiderLoginSuccess}
        />
      );
    }

    return (
      <>
        <RiderDeskDeliveries
          onNavigateDashboard={() => { setRiderActiveOrder(null); setEntryPage("riderDashboard"); }}
          onNavigateEarnings={() => setEntryPage("riderEarnings")}
          onNavigateDeliveries={() => { setRiderActiveOrder(null); setEntryPage("riderDeliveries"); }}
          onNavigateHistory={() => setEntryPage("riderHistory")}
          onOpenSettings={handleOpenRiderSettings}
          onOpenSupport={handleOpenRiderSupport}
          onToggleOnline={() => setEntryPage("landing")}
          riderUser={riderAuthenticatedUser}
          initialActiveOrder={riderActiveOrder}
        />
        <RiderSettingsModal
          errorMessage={riderSettingsError}
          isOpen={isRiderSettingsModalOpen}
          isSaving={isRiderSettingsSaving}
          onClose={handleCloseRiderSettings}
          onSubmit={handleSubmitRiderSettings}
          user={riderAuthenticatedUser}
        />
        {riderSupportModal}
      </>
    );
  }

  if (entryPage === "riderHistory") {
    if (!riderAuthenticatedUser || !isRiderUser(riderAuthenticatedUser)) {
      localStorage.removeItem("abc_rider_user");
      return (
        <RiderLogin
          onBack={() => setEntryPage("selectionModal")}
          onLoginSuccess={onRiderLoginSuccess}
        />
      );
    }

    return (
      <>
        <RiderDeskHistory
          onNavigateDashboard={() => setEntryPage("riderDashboard")}
          onNavigateEarnings={() => setEntryPage("riderEarnings")}
          onNavigateDeliveries={() => setEntryPage("riderDeliveries")}
          onNavigateHistory={() => setEntryPage("riderHistory")}
          onOpenSettings={handleOpenRiderSettings}
          onOpenSupport={handleOpenRiderSupport}
          onToggleOnline={() => setEntryPage("landing")}
          riderUser={riderAuthenticatedUser}
        />
        <RiderSettingsModal
          errorMessage={riderSettingsError}
          isOpen={isRiderSettingsModalOpen}
          isSaving={isRiderSettingsSaving}
          onClose={handleCloseRiderSettings}
          onSubmit={handleSubmitRiderSettings}
          user={riderAuthenticatedUser}
        />
        {riderSupportModal}
      </>
    );
  }

  if (!authenticatedUser) {
    return <Login onBackToLanding={() => setEntryPage("landing")} onLoginSuccess={onLoginSuccess} />;
  }

  if (!isAdminUser(authenticatedUser)) {
    localStorage.removeItem("abc_admin_user");
    return <Login onBackToLanding={() => setEntryPage("landing")} onLoginSuccess={onLoginSuccess} />;
  }

  if (activePage === "menu") {
    return <Menu onLogout={onLogout} onNavigate={handleAdminNavigation} user={authenticatedUser} />;
  }

  if (activePage === "orders") {
    return <Orders onLogout={onLogout} onNavigate={handleAdminNavigation} user={authenticatedUser} />;
  }

  if (activePage === "inventory") {
    return <Eventory onLogout={onLogout} onNavigate={handleAdminNavigation} user={authenticatedUser} />;
  }

  if (activePage === "riderDispatch") {
    return <AssignRider onLogout={onLogout} onNavigate={handleAdminNavigation} user={authenticatedUser} />;
  }

  if (activePage === "users") {
    return <Users onLogout={onLogout} onNavigate={handleAdminNavigation} user={authenticatedUser} />;
  }

  if (activePage === "suppliers") {
    return <Supplier onLogout={onLogout} onNavigate={handleAdminNavigation} user={authenticatedUser} />;
  }

  if (activePage === "riderCashouts") {
    return (
      <RiderCashoutCommissions
        onLogout={onLogout}
        onNavigate={handleAdminNavigation}
        user={authenticatedUser}
      />
    );
  }

  if (activePage === "reports") {
    return <Reports onLogout={onLogout} onNavigate={handleAdminNavigation} user={authenticatedUser} />;
  }

  if (activePage === "userLogs") {
    return <UserLogs onLogout={onLogout} onNavigate={handleAdminNavigation} user={authenticatedUser} />;
  }

  if (activePage === "returnRequest") {
    return <ReturnRequest onLogout={onLogout} onNavigate={handleAdminNavigation} user={authenticatedUser} />;
  }

  if (activePage === "inventoryAdd") {
    return (
      <InventoryAdd
        onAddToStock={() => setActivePage("inventory")}
        onClose={() => setActivePage("inventory")}
      />
    );
  }

  if (activePage === "inventoryUpdate") {
    return (
      <InventoryUpdate
        item={selectedInventoryUpdateItem}
        onClose={() => handleAdminNavigation("inventory")}
        onDiscard={() => handleAdminNavigation("inventory")}
        onSave={() => handleAdminNavigation("inventory")}
      />
    );
  }

  if (activePage === "inventoryProducts") {
    return (
      <AddProductModal
        onBack={() => handleAdminNavigation("inventory")}
        onNavigate={handleAdminNavigation}
        onLogout={onLogout}
      />
    );
  }

  return <Dashboard onLogout={onLogout} onNavigate={handleAdminNavigation} user={authenticatedUser} />;
}

export default App;

