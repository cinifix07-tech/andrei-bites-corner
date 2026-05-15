import { useEffect, useMemo, useRef, useState } from "react";
import {
  fetchCustomerOrders,
  fetchCustomerRefundRequests,
  uploadCustomerProfileImage,
  updateCustomerUserProfile,
  submitReturnRequest,
} from "../createClient.js";
import "./customer.css";

const sideNavItems = [
  { icon: "dashboard", label: "Dashboard" },
  { icon: "restaurant_menu", label: "Menu" },
  { icon: "local_shipping", label: "Active Orders" },
  { icon: "person", label: "Profile", active: true },

];

const DEFAULT_PROFILE_IMAGE_URL =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuCMb7ssgwT696qNXbJUY90zbW98CD3iixSPxyxVaiuX0UDGkvyJvziL-9krWIV0vYiq_1DHvFU24PN4O6Z2PixKpJF3LzYMDHOaPVZhYzL1ND_b04-BR9-r6Mfp-Symzwu4dre7QHbKYbnKK2QwGexv_E9_IYEMFobRB5WMn2d7e_CqqpB39k3vqqNXGx2hXdJPnuvzHePEu4yUxJb3tYmed2HKWai2MUe_OQ2eCG2sJNxjU687gl3jLwu3bB878gxdXWBjye1xc9s";
const DEFAULT_ADDRESS_ICON = "location_on";
const MY_PURCHASES_PAGE_SIZE = 5;

function pickFirstText(...values) {
  for (const value of values) {
    const text = String(value ?? "").trim();
    if (text) {
      return text;
    }
  }
  return "";
}

function buildEditableProfileForm(user) {
  const firstName = pickFirstText(user?.first_name, user?.firstName);
  const lastName = pickFirstText(user?.last_name, user?.lastName);
  const fullName = pickFirstText(user?.name, user?.full_name, user?.username, user?.display_name);
  const fullNameParts = fullName.split(/\s+/).filter(Boolean);

  return {
    firstName: firstName || fullNameParts.slice(0, -1).join(" ") || fullNameParts[0] || "",
    lastName: lastName || fullNameParts.slice(-1)[0] || "",
    email: pickFirstText(user?.email),
    phone: pickFirstText(user?.phone, user?.phone_number, user?.mobile, user?.contact_number),
    city: pickFirstText(user?.city, user?.municipality, user?.province),
    address: pickFirstText(user?.address, user?.full_address, user?.home_address),
  };
}

function normalizeSavedAddress(rawAddress, index = 0) {
  const title = String(rawAddress?.title ?? "").trim();
  const address = String(rawAddress?.address ?? "").trim();
  const city = String(rawAddress?.city ?? "").trim();
  const icon = String(rawAddress?.icon ?? "").trim() || DEFAULT_ADDRESS_ICON;
  const id = String(rawAddress?.id ?? "").trim() || `addr-${Date.now()}-${index}`;

  if (!title || !address || !city) {
    return null;
  }

  return {
    id,
    title,
    address,
    city,
    icon,
  };
}

function readSavedAddressesFromStorage(storageKey) {
  if (typeof window === "undefined" || !storageKey) {
    return [];
  }

  try {
    const rawValue = window.localStorage.getItem(storageKey);
    if (!rawValue) {
      return [];
    }

    const parsed = JSON.parse(rawValue);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((entry, index) => normalizeSavedAddress(entry, index))
      .filter(Boolean);
  } catch {
    return [];
  }
}

function parseTimestamp(rawValue) {
  const timestamp = new Date(rawValue ?? "").getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function formatNotificationTime(timestamp) {
  if (!Number.isFinite(timestamp) || timestamp <= 0) {
    return "Just now";
  }

  const diffMs = Date.now() - timestamp;
  const diffMinutes = Math.floor(diffMs / (60 * 1000));
  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Date(timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function buildOrderNotification(order) {
  if (!order) return null;

  const orderId = String(order.order_id_custom || order.reference || order.id || order.order_id || "").trim();
  if (!orderId) {
    return null;
  }

  const status = String(order.status || order.order_status || "").trim().toLowerCase();
  const timestamp = parseTimestamp(order.updated_at || order.created_at || order.order_date);
  let title = "";
  let body = "";
  let icon = "notifications";

  if (status.includes("refund") || status.includes("disputed")) {
    title = `Update on Order #${orderId}`;
    body = `Refund status changed to ${status.replace(/_/g, " ")}.`;
    icon = "rule";
  } else if (status.includes("transit") || status.includes("delivering") || status.includes("assigned")) {
    title = `Order #${orderId} is on the way`;
    body = "Your order is currently in transit.";
    icon = "local_shipping";
  } else if (status.includes("completed") || status.includes("delivered")) {
    title = `Order #${orderId} was delivered`;
    body = "Enjoy your meal. You can submit feedback any time.";
    icon = "done_all";
  } else if (status.includes("pending") || status.includes("preparing") || status.includes("processing")) {
    title = `Order #${orderId} is being prepared`;
    body = "The kitchen is working on your order.";
    icon = "hourglass_top";
  } else {
    return null;
  }

  return {
    id: `order-${orderId}-${status || "update"}`,
    title,
    body,
    icon,
    timestamp,
    action: "track",
  };
}

function buildRefundNotification(refundRequest) {
  if (!refundRequest) return null;

  const refundId = String(refundRequest.id ?? "").trim();
  const orderId = String(refundRequest.order_id ?? "").trim() || "N/A";
  if (!refundId) {
    return null;
  }

  const status = String(refundRequest.status ?? "").trim().toLowerCase();
  const amount = Number(refundRequest.amount || 0).toFixed(2);
  const timestamp = parseTimestamp(refundRequest.updated_at || refundRequest.created_at);
  let title = `Refund request for Order #${orderId}`;
  let body = `Status: ${status || "pending"}. Amount: PHP ${amount}.`;
  let icon = "receipt_long";

  if (status === "approved") {
    title = `Refund approved for Order #${orderId}`;
    body = `Your refund of PHP ${amount} has been approved.`;
    icon = "check_circle";
  } else if (status === "rejected" || status === "disputed") {
    title = `Refund update for Order #${orderId}`;
    body = `Your request is marked as ${status}.`;
    icon = "error";
  } else if (status === "pending") {
    body = `We're reviewing your request for PHP ${amount}.`;
    icon = "pending_actions";
  }

  return {
    id: `refund-${refundId}-${status || "pending"}`,
    title,
    body,
    icon,
    timestamp,
    action: "none",
  };
}



function CustomerDeskProfile({
  customerUser,
  onCustomerUserUpdate,
  onNavigateDashboard,
  onNavigateMenu,
  onNavigateTrack,
  onNavigateProfile,
  onNavigateSettings,
  onNavigateSupport,
  onOpenSettings,
  onNeedHelp,
  onLogout,
}) {
  const sideItemActions = {
    Dashboard: onNavigateDashboard,
    Menu: onNavigateMenu,
    "Active Orders": onNavigateTrack,
    Profile: onNavigateProfile,
    Settings: onNavigateSettings ?? onOpenSettings,
    Support: onNavigateSupport ?? onNeedHelp,
  };
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isUploadingProfileImage, setIsUploadingProfileImage] = useState(false);
  const [profileImageError, setProfileImageError] = useState("");
  const [profileImageSuccess, setProfileImageSuccess] = useState("");
  const profileImageInputRef = useRef(null);
  const [isEditProfileModalOpen, setIsEditProfileModalOpen] = useState(false);
  const [isSavingProfileDetails, setIsSavingProfileDetails] = useState(false);
  const [profileDetailsError, setProfileDetailsError] = useState("");
  const [profileDetailsSuccess, setProfileDetailsSuccess] = useState("");
  const [profileForm, setProfileForm] = useState(() => buildEditableProfileForm(customerUser));

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [refundRequests, setRefundRequests] = useState([]);
  const [selectedOrderStatus, setSelectedOrderStatus] = useState("all");
  const [myPurchasesPage, setMyPurchasesPage] = useState(1);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [lastSeenNotificationAt, setLastSeenNotificationAt] = useState(() => {
    if (typeof window === "undefined") {
      return 0;
    }

    const lookupKey = `abc_customer_notifications_seen_${String(
      customerUser?.user_id ?? customerUser?.id ?? customerUser?.customer_id ?? customerUser?.email ?? "guest",
    ).toLowerCase()}`;
    const storedValue = Number(window.localStorage.getItem(lookupKey) || 0);
    return Number.isFinite(storedValue) && storedValue > 0 ? storedValue : 0;
  });

  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [refundTargetOrder, setRefundTargetOrder] = useState(null);
  const [refundReason, setRefundReason] = useState("");
  const [refundOtherNotes, setRefundOtherNotes] = useState("");
  const [refundStep, setRefundStep] = useState(1);
  const [refundDescription, setRefundDescription] = useState("");
  const [refundImages, setRefundImages] = useState([]);
  const [refundVideo, setRefundVideo] = useState(null);
  const [isSubmittingRefund, setIsSubmittingRefund] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [addressTitle, setAddressTitle] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [addressCity, setAddressCity] = useState("");
  const [addressFormError, setAddressFormError] = useState("");
  const notificationPanelRef = useRef(null);

  const customerRoleId = Number(customerUser?.role_id);
  const customerUserId =
    customerUser?.user_id ??
    customerUser?.id ??
    customerUser?.customer_id ??
    null;
  const isRoleFourCustomer = customerRoleId === 4 && customerUserId !== null && customerUserId !== undefined;
  const customerDisplayName = isRoleFourCustomer
    ? (
        [customerUser?.first_name, customerUser?.last_name].filter(Boolean).join(" ").trim() ||
        customerUser?.name ||
        customerUser?.full_name ||
        customerUser?.username ||
        customerUser?.email ||
        "Customer"
      )
    : "Customer";
  const customerEmail = isRoleFourCustomer ? String(customerUser?.email ?? "").trim() || "No email provided" : "No email provided";
  const customerPhone = isRoleFourCustomer
    ? String(
        customerUser?.phone ??
          customerUser?.phone_number ??
          customerUser?.mobile ??
          customerUser?.contact_number ??
          "",
      ).trim() || "No phone provided"
    : "No phone provided";
  const customerPrimaryCity = isRoleFourCustomer
    ? String(
        customerUser?.city ??
          customerUser?.municipality ??
          customerUser?.province ??
          customerUser?.address ??
          "",
      ).trim() || "No city provided"
    : "No city provided";
  const profileImageUrl = isRoleFourCustomer ? String(customerUser?.profile_image_url ?? "").trim() : "";
  const resolvedProfileImageUrl = profileImageUrl || DEFAULT_PROFILE_IMAGE_URL;
  const notificationStorageKey = useMemo(
    () => `abc_customer_notifications_seen_${String(customerUserId ?? customerEmail ?? "guest").toLowerCase()}`,
    [customerEmail, customerUserId],
  );
  const addressStorageKey = useMemo(
    () => `abc_customer_saved_addresses_${String(customerUserId ?? customerEmail ?? "guest").toLowerCase()}`,
    [customerEmail, customerUserId],
  );

  useEffect(() => {
    setProfileForm(buildEditableProfileForm(customerUser));
  }, [customerUser]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(notificationStorageKey, String(lastSeenNotificationAt || 0));
  }, [lastSeenNotificationAt, notificationStorageKey]);

  useEffect(() => {
    const savedRows = readSavedAddressesFromStorage(addressStorageKey);

    if (savedRows.length > 0) {
      setSavedAddresses(savedRows);
      return;
    }

    const primaryAddress = String(
      customerUser?.address ??
        customerUser?.street_address ??
        customerUser?.address_line ??
        customerUser?.house_address ??
        "",
    ).trim();
    const primaryCity = String(
      customerUser?.city ??
        customerUser?.municipality ??
        customerUser?.province ??
        "",
    ).trim();

    if (!primaryAddress && !primaryCity) {
      setSavedAddresses([]);
      return;
    }

    setSavedAddresses([
      {
        id: "primary-address",
        icon: "home",
        title: "Primary",
        address: primaryAddress || "No street provided",
        city: primaryCity || "No city provided",
      },
    ]);
  }, [addressStorageKey, customerUser]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(addressStorageKey, JSON.stringify(savedAddresses));
  }, [addressStorageKey, savedAddresses]);

  useEffect(() => {
    let isMounted = true;
    const loadOrders = async () => {
      if (!customerUserId && !customerEmail) {
        setOrdersLoading(false);
        return;
      }
      setOrdersLoading(true);
      const { orders: fetchedOrders, error } = await fetchCustomerOrders({
        customerUserId,
        customerEmail,
        limit: 50,
      });
      if (!isMounted) return;
      if (error) {
        setOrdersError(error.message || "Failed to load orders");
      } else {
        setOrders(fetchedOrders || []);
      }
      setOrdersLoading(false);
    };
    loadOrders();
    return () => { isMounted = false; };
  }, [customerUserId, customerEmail]);

  useEffect(() => {
    let isMounted = true;
    const loadRefundRequests = async () => {
      const { requests: fetchedRefundRequests, error } = await fetchCustomerRefundRequests({
        customerEmail,
        limit: 25,
      });
      if (!isMounted) return;
      if (error) {
        return;
      }
      setRefundRequests(Array.isArray(fetchedRefundRequests) ? fetchedRefundRequests : []);
    };

    loadRefundRequests();
    const intervalId = setInterval(loadRefundRequests, 30000);
    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [customerEmail]);

  useEffect(() => {
    const handleDocumentClick = (event) => {
      if (!notificationPanelRef.current) {
        return;
      }

      if (!notificationPanelRef.current.contains(event.target)) {
        setIsNotificationOpen(false);
      }
    };

    if (isNotificationOpen) {
      document.addEventListener("mousedown", handleDocumentClick);
    }

    return () => {
      document.removeEventListener("mousedown", handleDocumentClick);
    };
  }, [isNotificationOpen]);

  const notificationItems = useMemo(() => {
    const rows = [];

    for (const order of orders) {
      const item = buildOrderNotification(order);
      if (item) rows.push(item);
    }

    for (const refundRequest of refundRequests) {
      const item = buildRefundNotification(refundRequest);
      if (item) rows.push(item);
    }

    return rows
      .sort((left, right) => right.timestamp - left.timestamp)
      .slice(0, 12);
  }, [orders, refundRequests]);

  const unreadNotificationCount = useMemo(
    () => notificationItems.filter((item) => item.timestamp > lastSeenNotificationAt).length,
    [lastSeenNotificationAt, notificationItems],
  );

  const filteredOrders = useMemo(() => {
    if (selectedOrderStatus === "all") return orders;
    return orders.filter(order => {
      if (!order) return false;
      const status = String(order.status || order.order_status || "").toLowerCase();
      if (selectedOrderStatus === "pending") return status.includes("pending") || status.includes("preparing") || status.includes("processing");
      if (selectedOrderStatus === "in_transit") return status.includes("transit") || status.includes("delivering") || status.includes("assigned");
      if (selectedOrderStatus === "completed") return status.includes("complete") || status.includes("delivered");
      if (selectedOrderStatus === "cancelled") return status.includes("cancel") || status.includes("fail") || status.includes("void") || status.includes("reject");
      return true;
    });
  }, [orders, selectedOrderStatus]);
  const myPurchasesTotalPages = Math.max(1, Math.ceil(filteredOrders.length / MY_PURCHASES_PAGE_SIZE));
  const paginatedPurchases = useMemo(() => {
    const startIndex = (myPurchasesPage - 1) * MY_PURCHASES_PAGE_SIZE;
    return filteredOrders.slice(startIndex, startIndex + MY_PURCHASES_PAGE_SIZE);
  }, [filteredOrders, myPurchasesPage]);
  const myPurchasesStart = filteredOrders.length === 0 ? 0 : (myPurchasesPage - 1) * MY_PURCHASES_PAGE_SIZE + 1;
  const myPurchasesEnd = filteredOrders.length === 0 ? 0 : Math.min(myPurchasesPage * MY_PURCHASES_PAGE_SIZE, filteredOrders.length);

  useEffect(() => {
    setMyPurchasesPage((currentPage) => {
      if (currentPage < 1) {
        return 1;
      }
      if (currentPage > myPurchasesTotalPages) {
        return myPurchasesTotalPages;
      }
      return currentPage;
    });
  }, [myPurchasesTotalPages]);

  const handleSideItemClick = (label) => {
    setIsMobileSidebarOpen(false);
    sideItemActions[label]?.();
  };

  const handleOpenRefundModal = (order) => {
    setRefundTargetOrder(order);
    setRefundReason("");
    setRefundOtherNotes("");
    setRefundStep(1);
    setRefundDescription("");
    setRefundImages([]);
    setRefundVideo(null);
    setIsRefundModalOpen(true);
  };

  const handleCloseRefundModal = () => {
    setIsRefundModalOpen(false);
    setRefundTargetOrder(null);
  };

  const handleRefundImageUpload = (e) => {
    const files = Array.from(e.target.files);
    if (refundImages.length + files.length > 3) {
      alert("You can only upload up to 3 pictures.");
      return;
    }
    setRefundImages((prev) => [...prev, ...files].slice(0, 3));
  };

  const handleRefundVideoUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setRefundVideo(file);
    }
  };

  const handleSubmitRefund = async () => {
    setIsSubmittingRefund(true);
    const orderId = refundTargetOrder?.order_id_custom || refundTargetOrder?.reference || refundTargetOrder?.id;
    
    // Convert images to base64 so they can be saved in the database JSON column
    const base64Images = await Promise.all(
      refundImages.map((file) => {
        return new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.readAsDataURL(file);
        });
      })
    );

    const payload = {
      order_id: String(orderId),
      customer_name: customerDisplayName,
      customer_email: customerEmail,
      amount: Number(refundTargetOrder?.total_amount || refundTargetOrder?.amount || 0),
      reason: refundReason,
      description: refundReason === 'Others' && refundOtherNotes ? `Category: Others (${refundOtherNotes})\n\nDetails: ${refundDescription}` : refundDescription,
      images: base64Images,
      status: 'pending',
    };

    const { success, error } = await submitReturnRequest(payload);
    setIsSubmittingRefund(false);

    if (success) {
      alert(`Refund request submitted successfully for order ${orderId}.`);
      handleCloseRefundModal();
    } else {
      alert(`Failed to submit refund request: ${error?.message || "Unknown error"}`);
    }
  };

  const handleNotificationToggle = () => {
    setIsNotificationOpen((previous) => {
      const next = !previous;
      if (next) {
        setLastSeenNotificationAt(Date.now());
      }
      return next;
    });
  };

  const handleNotificationItemClick = (item) => {
    if (item?.action === "track") {
      onNavigateTrack?.();
    }
    setIsNotificationOpen(false);
  };

  const handleOpenAddressModal = () => {
    setAddressFormError("");
    setAddressTitle("");
    setAddressLine("");
    setAddressCity("");
    setIsAddressModalOpen(true);
  };

  const handleCloseAddressModal = () => {
    setIsAddressModalOpen(false);
  };

  const handleSaveAddress = () => {
    const normalizedTitle = addressTitle.trim();
    const normalizedAddressLine = addressLine.trim();
    const normalizedCity = addressCity.trim();

    if (!normalizedAddressLine || !normalizedCity) {
      setAddressFormError("Address and city are required.");
      return;
    }

    const nextAddress = {
      id: `addr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      icon: DEFAULT_ADDRESS_ICON,
      title: normalizedTitle || `Address ${savedAddresses.length + 1}`,
      address: normalizedAddressLine,
      city: normalizedCity,
    };

    setSavedAddresses((previous) => [nextAddress, ...previous]);
    setIsAddressModalOpen(false);
  };

  const handleDeleteAddress = (addressId) => {
    setSavedAddresses((previous) => previous.filter((entry) => entry.id !== addressId));
  };

  const handleProfileImagePickerOpen = () => {
    if (!isRoleFourCustomer || isUploadingProfileImage) {
      return;
    }

    profileImageInputRef.current?.click();
  };

  const handleProfileImageChange = async (event) => {
    const selectedFile = event.target.files?.[0];
    event.target.value = "";

    if (!selectedFile) {
      return;
    }

    setProfileImageError("");
    setProfileImageSuccess("");
    setIsUploadingProfileImage(true);

    const { user, error } = await uploadCustomerProfileImage({
      userId: customerUserId,
      roleId: customerRoleId,
      file: selectedFile,
    });

    setIsUploadingProfileImage(false);

    if (error) {
      setProfileImageError(error.message || "Unable to update profile photo.");
      return;
    }

    if (user) {
      onCustomerUserUpdate?.({
        ...customerUser,
        ...user,
      });
    }

    setProfileImageSuccess("Profile photo updated.");
  };

  const handleOpenEditProfileModal = () => {
    setProfileDetailsError("");
    setProfileDetailsSuccess("");
    setProfileForm(buildEditableProfileForm(customerUser));
    setIsEditProfileModalOpen(true);
  };

  const handleCloseEditProfileModal = () => {
    if (isSavingProfileDetails) {
      return;
    }
    setIsEditProfileModalOpen(false);
    setProfileDetailsError("");
  };

  const handleProfileFormChange = (event) => {
    const { name, value } = event.target;
    setProfileForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSaveProfileDetails = async (event) => {
    event.preventDefault();

    if (!isRoleFourCustomer) {
      setProfileDetailsError("Only customer accounts can edit this profile.");
      return;
    }

    setIsSavingProfileDetails(true);
    setProfileDetailsError("");
    setProfileDetailsSuccess("");

    const { user, error } = await updateCustomerUserProfile({
      userRow: customerUser,
      firstName: profileForm.firstName,
      lastName: profileForm.lastName,
      email: profileForm.email,
      phoneNumber: profileForm.phone,
      city: profileForm.city,
      address: profileForm.address,
    });

    setIsSavingProfileDetails(false);

    if (error) {
      setProfileDetailsError(error.message || "Unable to update your profile details.");
      return;
    }

    if (user) {
      onCustomerUserUpdate?.({
        ...customerUser,
        ...user,
      });
      setProfileDetailsSuccess("Profile details updated.");
    }

    setIsEditProfileModalOpen(false);
  };

  const targetOrderAmount = refundTargetOrder ? Number(refundTargetOrder.total_amount || refundTargetOrder.amount || 0).toFixed(2) : "0.00";
  let targetItemsText = "Items not specified";
  if (refundTargetOrder) {
    if (typeof refundTargetOrder.items === "string") {
      targetItemsText = refundTargetOrder.items;
    } else if (typeof refundTargetOrder.order_items === "string") {
      targetItemsText = refundTargetOrder.order_items;
    } else if (Array.isArray(refundTargetOrder.items)) {
      targetItemsText = refundTargetOrder.items.map(i => i?.title || i?.name || "Item").join(", ");
    } else if (refundTargetOrder.items && typeof refundTargetOrder.items === "object") {
      targetItemsText = JSON.stringify(refundTargetOrder.items);
    }
  }

  return (
    <div className="customer-shell customer-dashboard bg-background text-on-surface font-body selection:bg-error-container selection:text-white">
      {isMobileSidebarOpen ? (
        <button
          aria-label="Close sidebar"
          className="fixed inset-0 z-40 bg-surface-container-highest/35 lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
          type="button"
        />
      ) : null}

      <aside className={`fixed left-0 top-0 z-50 h-screen w-[86vw] max-w-72 flex-col border-r border-outline-variant bg-surface py-8 shadow-[24px_0_48px_rgba(0,0,0,0.08)] ${isMobileSidebarOpen ? "flex" : "hidden"} lg:w-72 lg:flex`}>
        <div className="mb-10 px-6 sm:px-8">
          <span className="font-headline text-2xl font-black tracking-tighter text-error italic uppercase">ANDREI BITES</span>
          <p className="mt-1 font-headline text-[10px] font-black tracking-[0.3em] text-on-surface-variant">CORNER</p>
        </div>

        <nav className="flex-1 space-y-1 px-4">
          {sideNavItems.map((item) => {
            const itemClassName = item.active
              ? "my-1 flex items-center gap-4 rounded-r-full border-l-4 border-error bg-error px-6 py-4 font-body text-on-primary"
              : "flex items-center gap-4 px-6 py-4 font-body text-on-surface-variant transition-all duration-300 hover:translate-x-1 hover:bg-surface-container-low hover:text-on-surface";
            const hasAction = Boolean(sideItemActions[item.label]);

            if (hasAction) {
              return (
                <button
                  key={item.label}
                  className={`${itemClassName} w-full text-left`}
                  onClick={() => handleSideItemClick(item.label)}
                  type="button"
                >
                  <span className="material-symbols-outlined">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            }

            return (
              <a key={item.label} className={itemClassName} href="#">
                <span className="material-symbols-outlined">{item.icon}</span>
                <span>{item.label}</span>
              </a>
            );
          })}
        </nav>

        <div className="mt-auto px-4 sm:px-6">
          <button
            className="flex w-full items-center gap-4 py-4 text-sm font-medium text-on-surface-variant transition-colors hover:text-error"
            onClick={() => onLogout?.()}
            type="button"
          >
            <span className="material-symbols-outlined">logout</span>
            Logout
          </button>
        </div>
      </aside>

      <header className="fixed right-0 top-0 z-30 flex h-16 w-full items-center justify-between border-b border-outline-variant/50 bg-surface/95 px-4 backdrop-blur-xl sm:h-20 sm:px-6 lg:w-[calc(100%-18rem)] lg:px-12">
        <div className="flex items-center gap-3 sm:gap-6 lg:gap-10">
          <button
            className="flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-low px-4 py-2 font-headline text-xs font-black tracking-widest text-on-surface uppercase transition hover:bg-surface-container lg:hidden"
            onClick={() => setIsMobileSidebarOpen((prev) => !prev)}
            type="button"
          >
            <span className="material-symbols-outlined text-lg">menu</span>
              
          </button><span className="font-headline text-xs font-black tracking-[0.22em] text-error uppercase sm:text-sm">profile</span>
         
          <nav className="flex gap-8">
            
          </nav>
        </div>
        <div className="flex items-center gap-2 sm:gap-4 lg:gap-6">
          <div className="flex gap-1.5 sm:gap-3 lg:gap-4">
            <div className="relative" ref={notificationPanelRef}>
              <button
                className="relative rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container"
                onClick={handleNotificationToggle}
                type="button"
              >
                <span className="material-symbols-outlined">notifications</span>
                {unreadNotificationCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full bg-error px-1.5 py-0.5 text-center text-[10px] font-bold leading-none text-white">
                    {unreadNotificationCount > 99 ? "99+" : unreadNotificationCount}
                  </span>
                )}
              </button>

              {isNotificationOpen && (
                <div className="absolute right-0 top-12 z-50 w-[320px] max-w-[85vw] overflow-hidden rounded-xl border border-outline-variant bg-surface shadow-2xl">
                  <div className="flex items-center justify-between border-b border-outline-variant px-4 py-3">
                    <p className="text-xs font-bold uppercase tracking-widest text-on-surface">Notifications</p>
                    <button
                      className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant transition-colors hover:text-on-surface"
                      onClick={() => setLastSeenNotificationAt(Date.now())}
                      type="button"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    {notificationItems.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-on-surface-variant">No notifications yet.</p>
                    ) : (
                      notificationItems.map((item) => {
                        const isUnread = item.timestamp > lastSeenNotificationAt;
                        return (
                          <button
                            key={item.id}
                            className={`flex w-full items-start gap-3 border-b border-outline-variant/40 px-4 py-3 text-left transition-colors hover:bg-surface-container ${
                              isUnread ? "bg-error-container/30" : ""
                            }`}
                            onClick={() => handleNotificationItemClick(item)}
                            type="button"
                          >
                            <span className="material-symbols-outlined mt-0.5 text-sm text-error">{item.icon}</span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-on-surface">{item.title}</p>
                              <p className="mt-0.5 line-clamp-2 text-[11px] text-on-surface-variant">{item.body}</p>
                              <p className="mt-1 text-[10px] uppercase tracking-wide text-on-surface-variant">{formatNotificationTime(item.timestamp)}</p>
                            </div>
                            {isUnread && <span className="mt-1 h-2 w-2 rounded-full bg-error" />}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
           
          </div>
          
        </div>
      </header>

      <main className="min-h-screen px-4 pb-10 pt-20 sm:px-6 sm:pb-12 sm:pt-24 lg:ml-72 lg:px-12 lg:pt-32">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 sm:gap-10 lg:grid-cols-12">
          <div className="col-span-12 space-y-8 sm:space-y-10 lg:col-span-8">
            <section className="flex flex-col items-start gap-6 sm:flex-row sm:items-end sm:gap-8">
              <div className="group relative">
                <input
                  ref={profileImageInputRef}
                  accept="image/*"
                  className="hidden"
                  onChange={handleProfileImageChange}
                  type="file"
                />
                <div className="relative z-10 h-28 w-28 overflow-hidden rounded-xl bg-surface-container-highest sm:h-40 sm:w-40">
                  <img
                    alt={`${customerDisplayName} profile`}
                    className="h-full w-full object-cover grayscale transition-all duration-700 hover:grayscale-0"
                    src={resolvedProfileImageUrl}
                  />
                  <button
                    className="absolute inset-x-3 bottom-3 rounded-full border border-outline-variant/50 bg-surface/90 px-3 py-2 font-headline text-[10px] font-black tracking-widest text-white uppercase transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={!isRoleFourCustomer || isUploadingProfileImage}
                    onClick={handleProfileImagePickerOpen}
                    type="button"
                  >
                    {isUploadingProfileImage ? "Uploading..." : "Change Photo"}
                  </button>
                </div>
                <div className="absolute -bottom-3 -right-3 z-0 h-28 w-28 border-b-4 border-r-4 border-error sm:-bottom-4 sm:-right-4 sm:h-40 sm:w-40" />
                {profileImageError ? (
                  <p className="mt-4 max-w-40 text-xs font-medium text-error">{profileImageError}</p>
                ) : null}
                {profileImageSuccess ? (
                  <p className="mt-4 max-w-40 text-xs font-medium text-emerald-400">{profileImageSuccess}</p>
                ) : null}
              </div>

              <div className="mb-2 w-full">
                <h1 className="mb-2 break-words font-headline text-3xl font-black tracking-tight uppercase leading-none sm:text-5xl lg:text-6xl">{customerDisplayName}</h1>
                <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-4">
                  <span className="rounded-full bg-error px-4 py-1 font-headline text-[10px] font-black tracking-widest text-on-primary uppercase">
                    Platinum Member
                  </span>
                  <span className="text-sm text-on-surface-variant">Since Oct 2023</span>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
            
             
              <div className="rounded-xl border border-outline-variant/40 bg-surface p-5 sm:p-8">
                <div className="mb-5 flex items-center justify-between">
                  <button
                    className="inline-flex items-center gap-2 rounded-full border border-error/30 bg-error/10 px-4 py-2 font-headline text-[11px] font-black tracking-widest text-error uppercase transition hover:bg-error/20 disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={!isRoleFourCustomer}
                    onClick={handleOpenEditProfileModal}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-sm">edit_square</span>
                    Edit Info
                  </button>
                  {profileDetailsSuccess ? (
                    <span className="text-xs font-semibold text-emerald-400">{profileDetailsSuccess}</span>
                  ) : null}
                </div>
                <p className="mb-6 font-headline text-xs font-black tracking-widest text-on-surface-variant uppercase">Personal details</p>
                <div className="space-y-6">
                  <div className="flex flex-col items-start justify-between gap-1 sm:flex-row sm:items-center">
                    <span className="font-label text-sm tracking-tight text-on-surface-variant uppercase">Email</span>
                    <span className="cursor-default font-medium text-on-surface transition-colors hover:text-error">{customerEmail}</span>
                  </div>
                  <div className="flex flex-col items-start justify-between gap-1 sm:flex-row sm:items-center">
                    <span className="font-label text-sm tracking-tight text-on-surface-variant uppercase">Phone</span>
                    <span className="font-medium text-on-surface">{customerPhone}</span>
                  </div>
                  <div className="flex flex-col items-start justify-between gap-1 sm:flex-row sm:items-center">
                    <span className="font-label text-sm tracking-tight text-on-surface-variant uppercase">Primary City</span>
                    <span className="text-xs font-medium tracking-widest text-on-surface uppercase">{customerPrimaryCity}</span>
                  </div>
                </div>
              </div>
            </div>


            
            {isEditProfileModalOpen ? (
              <div className="fixed inset-0 z-[70] flex items-center justify-center bg-surface-container-highest/35 px-4">
                <div className="w-full max-w-2xl rounded-2xl border border-outline-variant bg-surface p-6 shadow-2xl sm:p-8">
                  <div className="mb-6 flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-headline text-xl font-black uppercase tracking-tight text-on-surface">Edit Personal Details</h3>
                      <p className="mt-1 text-sm text-on-surface-variant">Update your customer profile information.</p>
                    </div>
                    <button
                      className="rounded-full p-2 text-on-surface-variant transition hover:bg-surface-container hover:text-white"
                      onClick={handleCloseEditProfileModal}
                      type="button"
                    >
                      <span className="material-symbols-outlined">close</span>
                    </button>
                  </div>

                  <form className="space-y-4" onSubmit={handleSaveProfileDetails}>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <label className="space-y-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">First Name</span>
                        <input
                          className="w-full rounded-lg border border-outline-variant/50 bg-surface px-3 py-2 text-sm text-on-surface outline-none transition focus:border-error"
                          name="firstName"
                          onChange={handleProfileFormChange}
                          required
                          value={profileForm.firstName}
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Last Name</span>
                        <input
                          className="w-full rounded-lg border border-outline-variant/50 bg-surface px-3 py-2 text-sm text-on-surface outline-none transition focus:border-error"
                          name="lastName"
                          onChange={handleProfileFormChange}
                          required
                          value={profileForm.lastName}
                        />
                      </label>
                    </div>

                    <label className="space-y-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Email</span>
                      <input
                        className="w-full rounded-lg border border-outline-variant/50 bg-surface px-3 py-2 text-sm text-on-surface outline-none transition focus:border-error"
                        name="email"
                        onChange={handleProfileFormChange}
                        required
                        type="email"
                        value={profileForm.email}
                      />
                    </label>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <label className="space-y-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Phone</span>
                        <input
                          className="w-full rounded-lg border border-outline-variant/50 bg-surface px-3 py-2 text-sm text-on-surface outline-none transition focus:border-error"
                          name="phone"
                          onChange={handleProfileFormChange}
                          required
                          value={profileForm.phone}
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Primary City</span>
                        <input
                          className="w-full rounded-lg border border-outline-variant/50 bg-surface px-3 py-2 text-sm text-on-surface outline-none transition focus:border-error"
                          name="city"
                          onChange={handleProfileFormChange}
                          required
                          value={profileForm.city}
                        />
                      </label>
                    </div>

                    <label className="space-y-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Address</span>
                      <input
                        className="w-full rounded-lg border border-outline-variant/50 bg-surface px-3 py-2 text-sm text-on-surface outline-none transition focus:border-error"
                        name="address"
                        onChange={handleProfileFormChange}
                        required
                        value={profileForm.address}
                      />
                    </label>

                    {profileDetailsError ? (
                      <p className="rounded-lg border border-error/30 bg-error/10 px-3 py-2 text-xs font-semibold text-error">
                        {profileDetailsError}
                      </p>
                    ) : null}

                    <div className="mt-2 flex justify-end gap-2">
                      <button
                        className="rounded-lg border border-outline-variant/50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-on-surface-variant transition hover:bg-surface-container"
                        onClick={handleCloseEditProfileModal}
                        type="button"
                      >
                        Cancel
                      </button>
                      <button
                        className="rounded-lg bg-error px-4 py-2 text-xs font-black uppercase tracking-wider text-on-primary transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                        disabled={isSavingProfileDetails}
                        type="submit"
                      >
                        {isSavingProfileDetails ? "Saving..." : "Save Changes"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            ) : null}

            <section className="mt-8 sm:mt-12">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="font-headline text-lg font-black tracking-widest text-on-surface-variant uppercase">My Purchases</h2>
              </div>
              <div className="customer-no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:gap-3">
                {['all', 'pending', 'in_transit', 'completed', 'cancelled'].map(status => (
                  <button
                    key={status}
                    onClick={() => {
                      setSelectedOrderStatus(status);
                      setMyPurchasesPage(1);
                    }}
                    className={`whitespace-nowrap rounded-full px-4 py-2 text-[10px] font-black uppercase tracking-widest transition-all duration-300 sm:px-5 ${
                      selectedOrderStatus === status
                        ? "bg-error text-on-primary shadow-lg shadow-error/20"
                        : "border border-outline-variant/40 bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                    }`}
                  >
                    {status.replace('_', ' ')}
                  </button>
                ))}
              </div>
              <div className="space-y-4">
                {ordersLoading ? (
                  <div className="p-8 text-center bg-surface-container-low rounded-2xl border border-outline-variant/40">
                    <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-zinc-500 border-t-red-600 mb-4" />
                    <p className="font-headline text-xs font-bold tracking-widest text-on-surface-variant uppercase">Loading purchases...</p>
                  </div>
                ) : ordersError ? (
                  <div className="p-8 text-center bg-error-container/10 rounded-2xl border border-error/20">
                    <p className="font-headline text-xs font-bold tracking-widest text-error uppercase">{ordersError}</p>
                  </div>
                ) : filteredOrders.length === 0 ? (
                  <div className="p-8 text-center bg-surface-container-low rounded-2xl border border-outline-variant/40">
                    <span className="material-symbols-outlined text-4xl text-on-surface-variant mb-2">receipt_long</span>
                    <p className="font-headline text-xs font-bold tracking-widest text-on-surface-variant uppercase">No purchases found</p>
                  </div>
                ) : (
                  paginatedPurchases.map((order, index) => {
                    if (!order) return null;
                    const orderId = order.order_id_custom || order.reference || order.id || "N/A";
                    const amount = Number(order.total_amount || order.amount || 0).toFixed(2);
                    const statusText = String(order.status || order.order_status || "Pending").toUpperCase();
                    
                    const rawDate = order.created_at || order.order_date;
                    const parsedDate = new Date(rawDate);
                    const orderDate = isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
                    
                    let itemsText = "Items not specified";
                    if (typeof order.items === "string") {
                      itemsText = order.items;
                    } else if (typeof order.order_items === "string") {
                      itemsText = order.order_items;
                    } else if (Array.isArray(order.items)) {
                      itemsText = order.items.map(i => i?.title || i?.name || "Item").join(", ");
                    } else if (order.items && typeof order.items === "object") {
                      itemsText = JSON.stringify(order.items);
                    }
                    
                    return (
                      <div key={order.id || index} className="group flex flex-col justify-between gap-4 rounded-2xl border border-outline-variant/40 bg-surface-container-low p-4 transition-all hover:border-error/30 hover:bg-surface-container sm:gap-6 sm:p-6 md:flex-row md:items-center">
                        <div className="flex-grow">
                          <div className="mb-2 flex items-center gap-3">
                            <span className="font-headline text-sm font-black tracking-widest text-on-surface uppercase">{orderId}</span>
                            <span className="rounded bg-surface px-2 py-0.5 text-[9px] font-bold tracking-widest text-on-surface uppercase">
                              {statusText}
                            </span>
                          </div>
                          <p className="text-sm font-light text-on-surface-variant leading-relaxed max-w-xl">
                            {itemsText}
                          </p>
                          <p className="text-[10px] text-on-surface-variant mt-3 font-medium tracking-wider">
                            {orderDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })} • {orderDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        <div className="flex min-w-0 sm:min-w-[120px] sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 border-t sm:border-t-0 sm:border-l border-outline-variant/40 pt-4 sm:pt-0 sm:pl-6">
                          <p className="font-headline text-xl font-black text-error tracking-tighter">₱{amount}</p>
                          <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-2">
                            <button className="text-[10px] font-bold tracking-widest text-on-surface uppercase transition-colors hover:text-error" type="button" onClick={() => onNavigateTrack?.()}>
                              Track Order
                            </button>
                            {(statusText.includes("COMPLETE") || statusText.includes("DELIVERED")) && (
                              <button className="text-[10px] font-bold tracking-widest text-error uppercase transition-colors hover:text-error" type="button" onClick={() => handleOpenRefundModal(order)}>
                                Refund / Return
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              {filteredOrders.length > 0 && !ordersLoading ? (
                <div className="mt-2 flex flex-col gap-3 rounded-xl border border-outline-variant/40 bg-surface-container-low px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs font-medium text-on-surface-variant">
                    Showing {myPurchasesStart}-{myPurchasesEnd} of {filteredOrders.length} purchases
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      className="rounded-lg border border-outline-variant/50 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant transition hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={myPurchasesPage <= 1}
                      onClick={() => setMyPurchasesPage((page) => Math.max(1, page - 1))}
                      type="button"
                    >
                      Previous
                    </button>
                    <span className="min-w-[86px] text-center text-xs font-semibold text-on-surface-variant">
                      Page {myPurchasesPage} / {myPurchasesTotalPages}
                    </span>
                    <button
                      className="rounded-lg border border-outline-variant/50 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-on-surface-variant transition hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={myPurchasesPage >= myPurchasesTotalPages}
                      onClick={() => setMyPurchasesPage((page) => Math.min(myPurchasesTotalPages, page + 1))}
                      type="button"
                    >
                      Next
                    </button>
                  </div>
                </div>
              ) : null}
            </section>

            <div className="rounded-xl border border-outline-variant/40 bg-surface p-1">
              <div className="flex flex-col items-start justify-between gap-6 border-l-4 border-error bg-surface-container-low p-5 sm:flex-row sm:items-center sm:p-10">
                <div className="max-w-md">
                  <h3 className="mb-4 font-headline text-xl font-black tracking-tight text-error uppercase sm:text-2xl">Last Order Feedback</h3>
                  <p className="text-base font-light leading-relaxed text-on-surface-variant italic sm:text-lg">
                    &quot;The Smoky BBQ Pizza was delivered with incredible speed. Still piping hot and perfectly charred.&quot;
                  </p>
                </div>
                <div className="flex flex-col items-center">
                  <div className="font-headline text-4xl font-black text-on-surface">5.0</div>
                  <div className="mt-1 flex text-error">
                    {[...Array(5)].map((_, index) => (
                      <span key={index} className="material-symbols-outlined text-sm" style={{ fontVariationSettings: '"FILL" 1' }}>
                        star
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

         
        </div>
      </main>

      {isAddressModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface/90 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-outline-variant/50 bg-surface-container-high p-6 shadow-2xl">
            <h2 className="font-headline text-xl font-black uppercase tracking-tight text-on-surface">Add New Address</h2>
            <p className="mt-2 text-xs text-on-surface-variant">
              Save your delivery address for faster checkout.
            </p>

            <div className="mt-6 space-y-4">
              <div>
                <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant" htmlFor="saved-address-title">
                  Label
                </label>
                <input
                  className="w-full rounded-xl border border-outline-variant/50 bg-surface-container-lowest px-4 py-3 text-sm text-white placeholder:text-on-surface-variant focus:border-error focus:outline-none focus:ring-1 focus:ring-error"
                  id="saved-address-title"
                  onChange={(event) => setAddressTitle(event.target.value)}
                  placeholder="Home, Work, etc."
                  type="text"
                  value={addressTitle}
                />
              </div>
              <div>
                <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant" htmlFor="saved-address-line">
                  Address
                </label>
                <input
                  className="w-full rounded-xl border border-outline-variant/50 bg-surface-container-lowest px-4 py-3 text-sm text-white placeholder:text-on-surface-variant focus:border-error focus:outline-none focus:ring-1 focus:ring-error"
                  id="saved-address-line"
                  onChange={(event) => setAddressLine(event.target.value)}
                  placeholder="Street, house number, barangay"
                  type="text"
                  value={addressLine}
                />
              </div>
              <div>
                <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant" htmlFor="saved-address-city">
                  City
                </label>
                <input
                  className="w-full rounded-xl border border-outline-variant/50 bg-surface-container-lowest px-4 py-3 text-sm text-white placeholder:text-on-surface-variant focus:border-error focus:outline-none focus:ring-1 focus:ring-error"
                  id="saved-address-city"
                  onChange={(event) => setAddressCity(event.target.value)}
                  placeholder="City / Municipality"
                  type="text"
                  value={addressCity}
                />
              </div>
            </div>

            {addressFormError ? (
              <p className="mt-4 text-xs font-medium text-error">{addressFormError}</p>
            ) : null}

            <div className="mt-8 flex gap-3">
              <button
                className="flex-1 rounded-xl bg-surface-container-highest py-3 text-xs font-bold uppercase tracking-widest text-on-surface-variant transition-colors hover:bg-surface-container-high"
                onClick={handleCloseAddressModal}
                type="button"
              >
                Cancel
              </button>
              <button
                className="flex-1 rounded-xl bg-error py-3 text-xs font-bold uppercase tracking-widest text-on-primary transition-all hover:bg-error/90"
                onClick={handleSaveAddress}
                type="button"
              >
                Save Address
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {isRefundModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface/90 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-outline-variant/50 bg-surface-container-high p-6 shadow-2xl">
            {refundStep === 1 ? (
              <>
                <h2 className="mb-4 font-headline text-xl font-black uppercase tracking-tight text-on-surface">What happened to your order?</h2>
                <p className="mb-6 text-xs text-on-surface-variant">Please let us know why you are requesting a refund or return for order {refundTargetOrder?.order_id_custom || refundTargetOrder?.reference || refundTargetOrder?.id}.</p>

                <div className="space-y-3">
                  {["Received damaged order", "Received Incorrect order", "Others"].map((reason) => (
                    <label key={reason} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-all ${refundReason === reason ? "border-error/50 bg-error/10" : "border-outline-variant/40 bg-surface-container-lowest hover:border-outline-variant"}`}>
                      <input
                        type="radio"
                        name="refundReason"
                        value={reason}
                        checked={refundReason === reason}
                        onChange={(e) => setRefundReason(e.target.value)}
                        className="h-4 w-4 accent-primary"
                      />
                      <span className="text-sm font-medium text-white">{reason}</span>
                    </label>
                  ))}
                </div>

                {refundReason === "Others" && (
                  <div className="mt-4">
                    <textarea
                      className="w-full resize-none rounded-xl border border-outline-variant/50 bg-surface-container-lowest p-3 text-sm text-white placeholder:text-on-surface-variant focus:border-error focus:outline-none focus:ring-1 focus:ring-error"
                      placeholder="Please provide more details..."
                      rows={3}
                      value={refundOtherNotes}
                      onChange={(e) => setRefundOtherNotes(e.target.value)}
                    />
                  </div>
                )}

                <div className="mt-8 flex gap-3">
                  <button
                    className="flex-1 rounded-xl bg-surface-container-highest py-3 text-xs font-bold uppercase tracking-widest text-on-surface-variant transition-colors hover:bg-surface-container-high"
                    onClick={handleCloseRefundModal}
                    type="button"
                  >
                    Cancel
                  </button>
                  <button
                    className="flex-1 rounded-xl bg-error py-3 text-xs font-bold uppercase tracking-widest text-on-primary transition-all hover:bg-error/90 disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={!refundReason || (refundReason === "Others" && !refundOtherNotes.trim())}
                    onClick={() => setRefundStep(2)}
                    type="button"
                  >
                    Next
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 className="mb-4 font-headline text-xl font-black uppercase tracking-tight text-on-surface">Refund Details</h2>
                <p className="mb-6 text-xs text-on-surface-variant">Please provide proof and confirm the details for your refund.</p>
                
                <div className="space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar pr-2">
                  <div className="rounded-xl border border-outline-variant/40 bg-surface-container-low p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Orders Received</p>
                    <p className="mt-1 text-sm font-medium text-white">{targetItemsText}</p>
                    <p className="mt-3 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Total Price</p>
                    <p className="mt-1 text-sm font-medium text-white">₱{targetOrderAmount}</p>
                    <p className="mt-3 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Selected Reason</p>
                    <p className="mt-1 text-sm font-medium text-white">{refundReason}{refundReason === 'Others' && refundOtherNotes ? ` - ${refundOtherNotes}` : ''}</p>
                  </div>
                  
                  <div>
                    <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Description</label>
                    <textarea
                      className="w-full resize-none rounded-xl border border-outline-variant/50 bg-surface-container-lowest p-3 text-sm text-white placeholder:text-on-surface-variant focus:border-error focus:outline-none focus:ring-1 focus:ring-error"
                      placeholder="Describe the issue in detail..."
                      rows={3}
                      value={refundDescription}
                      onChange={(e) => setRefundDescription(e.target.value)}
                    />
                  </div>
                  
                  <div>
                    <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Proof of Issue (Max 3 Images)</label>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="w-full rounded-xl border border-outline-variant/50 bg-surface-container-lowest p-2 text-xs text-white file:mr-4 file:rounded-full file:border-0 file:bg-error/20 file:px-4 file:py-2 file:text-xs file:font-bold file:text-error hover:file:bg-error/30"
                      onChange={handleRefundImageUpload}
                      disabled={refundImages.length >= 3}
                    />
                    {refundImages.length > 0 && (
                      <div className="mt-3 flex gap-2">
                        {refundImages.map((file, idx) => (
                          <div key={idx} className="relative h-16 w-16 overflow-hidden rounded-lg border border-outline-variant/50">
                            <img src={URL.createObjectURL(file)} alt="proof" className="h-full w-full object-cover" />
                            <button type="button" onClick={() => setRefundImages(prev => prev.filter((_, i) => i !== idx))} className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-surface/90 text-[10px] text-white hover:bg-error">✕</button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  <div>
                    <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Video Proof (Max 1 Video)</label>
                    <input
                      type="file"
                      accept="video/*"
                      className="w-full rounded-xl border border-outline-variant/50 bg-surface-container-lowest p-2 text-xs text-white file:mr-4 file:rounded-full file:border-0 file:bg-error/20 file:px-4 file:py-2 file:text-xs file:font-bold file:text-error hover:file:bg-error/30"
                      onChange={handleRefundVideoUpload}
                      disabled={!!refundVideo}
                    />
                    {refundVideo && (
                      <div className="mt-3 flex items-center justify-between rounded-xl border border-outline-variant/50 bg-surface-container-lowest p-3">
                        <span className="max-w-[200px] truncate text-xs text-on-surface">{refundVideo.name}</span>
                        <button type="button" onClick={() => setRefundVideo(null)} className="text-xs font-bold text-error hover:text-error/80">Remove</button>
                      </div>
                    )}
                  </div>
                  
                  <div className="rounded-xl border border-tertiary/20 bg-tertiary/10 p-4">
                    <div className="flex justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-tertiary">Total Refund Price</span>
                      <span className="font-headline text-sm font-black text-tertiary">₱{targetOrderAmount}</span>
                    </div>
                    <div className="mt-2 flex justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-tertiary">Customer Email</span>
                      <span className="font-headline text-xs font-bold text-tertiary truncate ml-2">{customerEmail}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex gap-3">
                  <button
                    className="flex-1 rounded-xl bg-surface-container-highest py-3 text-xs font-bold uppercase tracking-widest text-on-surface-variant transition-colors hover:bg-surface-container-high"
                    onClick={() => setRefundStep(1)}
                    type="button"
                  >
                    Back
                  </button>
                  <button
                    className="flex-1 rounded-xl bg-error py-3 text-xs font-bold uppercase tracking-widest text-on-primary transition-all hover:bg-error/90 disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={!refundDescription.trim() || refundImages.length === 0 || isSubmittingRefund}
                    onClick={handleSubmitRefund}
                    type="button"
                  >
                    {isSubmittingRefund ? "Submitting..." : "Submit Refund"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default CustomerDeskProfile;


