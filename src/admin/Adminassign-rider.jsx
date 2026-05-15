import "./index.css";
import { useEffect, useRef, useState } from "react";
import AdminSidebar from "./AdminSidebar.jsx";
import { fetchAvailableRiders, fetchRecentOrders, fetchRiderAdminMessages, saveRiderAssignment } from "../createClient.js";

function mapSupabaseRiderToAvailableRider(user) {
  // Extract user data (from users table with role='rider')
  let riderId = null; // Will be set from riders table
  let riderName = user.name || user.first_name || user.full_name || "Unknown Rider";
  let riderImage = user.image_url || user.avatar_url || user.profile_image || user.photo_url || "https://via.placeholder.com/56";
  let riderCity = user.current_location || user.location || user.city || "Not specified";
  let riderVehicle = "Bike"; // default
  let riderRating = "4.5"; // default
  let riderOnline = user.is_online !== false && user.online !== false;
  let riderBusy = user.is_busy === true || user.busy === true || user.status === "busy";

  // Extract from riders relationship array if it exists
  // IMPORTANT: Use rider_id from the riders table, not user_id from users table
  if (Array.isArray(user.riders) && user.riders.length > 0) {
    const riderData = user.riders[0]; // Get first associated rider record
    riderId = riderData.rider_id; // Get the rider_id from riders table (for FK constraint)
    riderVehicle = riderData.vehicle_type || riderData.vehicle || riderVehicle;
    riderRating = String(riderData.rating || riderData.score || riderRating);
    riderCity = riderData.current_location || riderData.location || riderCity;
    riderImage = riderData.image_url || riderData.avatar_url || riderImage;
  } else {
    // Fallback: use user_id if no riders record
    riderId = user.user_id;
  }

  const vehicleIconMap = {
    "electric moped": "electric_moped",
    "moped": "electric_moped",
    "bicycle": "pedal_bike",
    "bike": "motorcycle",
    "motorbike": "motorcycle",
    "car": "directions_car",
    "default": "two_wheeler",
  };

  const vehicleIcon = vehicleIconMap[riderVehicle.toLowerCase()] || vehicleIconMap.default;

  return {
    id: riderId,
    name: riderName,
    rating: String(riderRating),
    vehicle: riderVehicle,
    distanceOrStatus: riderOnline ? (riderBusy ? "Busy - Delivering" : `${Math.random() > 0.5 ? "0.5" : "1.2"} mi away`) : "Last active 5m ago",
    location: riderCity,
    imageUrl: riderImage,
    vehicleIcon: vehicleIcon,
    online: riderOnline,
    busy: riderBusy,
  };
}

const defaultAvailableRiders = [
  {
    id: 1,
    name: "Marco Rossi",
    rating: "4.9",
    vehicle: "Electric Moped",
    distanceOrStatus: "0.8 mi away",
    location: "Current: Oxford Circus Area",
    imageUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDR9DNmvgQQoBiR_x-esZodZXsFXUxuo6cxEbeugb1fYWbSF0Cv5n-4Ly8I2WEctl4XmLRnVfc5t1IxHOuMJRRFk1kurSp8DbaepLglVHsEyDIsKD3_N17oKDplFUnzzhHIaZ8YpojwVeWmRqSrGo7lL5UaZ863m7gDC1FsbBCbdaCg5SUShefIvZPiOG4YiUx2Wfnpts5uJe_xHwbSrlEbG41k4kLTaIs-_yBFEixRjSfNnvsLIMiatw0kljJ4QOEi_0LEWO_vu-U",
    vehicleIcon: "electric_moped",
    online: true,
    busy: false,
  },
  {
    id: 2,
    name: "Sarah Jenkins",
    rating: "4.7",
    vehicle: "Bicycle",
    distanceOrStatus: "1.5 mi away",
    location: "Current: Soho District",
    imageUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDZEPyMK7lx5Qa9dDinaWH6SuNqCSkXiHYqBluy4s3pII8ul1BNKW9ndwX_nndcXhbPf4eyByqrTAsc95klmFLb4_7xBoHv2Wvj4GkYdC2yTJYGatMAnuhj7rUpaKSJyv3K96dXRcikjWRds3ljuLC7ue7ItbiOZoj9lHuG_ge6LVe0qZ50vLCJGz52iMdC9v7hHp7dbyIbcC7SjOSpbkQAW2kZ0BqT0Zo1U96AZA4TsedNlQFGWGaYgUPe0qLhBwp_gw4JE-Irh3c",
    vehicleIcon: "pedal_bike",
    online: true,
    busy: false,
  },
  {
    id: 3,
    name: "David Chen",
    rating: "4.8",
    vehicle: "Petrol Bike",
    distanceOrStatus: "Last active 5m ago",
    location: "Busy - Delivering #ABC-8810",
    imageUrl:
      "https://lh3.googleusercontent.com/aida-public/AB6AXuCAVqPV-gK7MZCiikVlgMOj6PJhl8aI3Gc8lws0UWkjVeMneAgW57mod-vxl9-ic0rgWvHmVvITHyis__jsZKBx3AU19KXEDRJkZR0rNn3Q5SITVuF84TaG8gNqDcN2r4kMu25pDVt7HlmVvWnF0eie_5ktF5yr2L5qlcXLn9KOjbr-ki13AcUOnMLnbpXSjWH8zPqbjbzeAlrJ6TaUqrY4VYyvlhkRTuOXDyr2wPTp30qjLo-g0IQTRBfNJ6zcvUtqGTY5YopkJHU",
    vehicleIcon: "motorcycle",
    online: false,
    busy: true,
  },
];

function normalizeOrderAmount(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === "string") {
    const parsedFromText = Number(value.replace(/[^\d.-]/g, ""));
    return Number.isFinite(parsedFromText) ? parsedFromText : 0;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    return 0;
  }

  // Use the exact numeric value from orders.total_amount (no cent-scaling heuristic).
  return parsed;
}

function formatOrderAmount(value) {
  const normalizedAmount = normalizeOrderAmount(value);
  return `₱${normalizedAmount.toFixed(2)}`;
}

function extractRiderNote(order) {
  const directTypedNoteCandidates = [
    order.rider_note,
    order.logistics_note,
    order.delay_reason,
    order.note,
  ];
  const typedNote =
    directTypedNoteCandidates.find((candidate) => typeof candidate === "string" && candidate.trim().length > 0)?.trim() || "";

  if (typedNote) {
    return typedNote;
  }

  const adminNote = String(order.admin_note ?? "").trim();
  if (!adminNote) {
    return "";
  }

  // Backward compatibility for older records where rider input was copied to admin_note.
  return adminNote
    .replace(/^rider note:\s*/i, "")
    .replace(/^rider\s+[a-z0-9._\-\s]+:\s*/i, "")
    .trim();
}

function classifyRiderMessageType(riderStatus, riderNoteText) {
  const normalizedStatus = String(riderStatus || "").toLowerCase();
  const normalizedNote = String(riderNoteText || "").toLowerCase();

  if (
    normalizedStatus.includes("pickup_delay_reported") ||
    normalizedNote.includes("delay") ||
    normalizedNote.includes("problem") ||
    normalizedNote.includes("issue")
  ) {
    return "issue";
  }

  if (normalizedStatus.includes("accepted_ready_pickup")) {
    return "ready";
  }

  if (normalizedNote) {
    return "note";
  }

  return "update";
}

function mapSupabaseOrderToPendingOrder(order) {
  const orderIdField = order.id || order.order_id || order.order_number || "#" + order.id?.toString().slice(-4);
  const normalizedStatus = String(order.status || order.order_status || "pending").toLowerCase();
  const normalizedRiderStatus = String(order.rider_status || "").toLowerCase();
  const normalizedOrderType = String(
    order.order_type || order.service_type || order.fulfillment_type || "",
  ).toLowerCase();
  const normalizedChannel = String(order.channel || "").toLowerCase();
  const normalizedSource = String(order.source || "").toLowerCase();
  const normalizedCustomerName = String(order.customer_name || "").toLowerCase();
  const riderUpdateNote = extractRiderNote(order);
  const riderName =
    String(order.rider_name || order.assigned_rider_name || order.rider || "").trim() || "Rider";
  const riderMessageType = classifyRiderMessageType(normalizedRiderStatus, riderUpdateNote);
  const hasDeliveryAddress = Boolean(order.delivery_address || order.order_address || order.location);
  const isDeliveryOrder =
    /(delivery|ship|rider)/.test(normalizedOrderType) ||
    normalizedChannel.includes("online") ||
    (normalizedSource.includes("customer") && hasDeliveryAddress);
  const isCashierPosOrder =
    normalizedSource.includes("cashier") ||
    normalizedChannel.includes("pos") ||
    /(dine in|dinein|takeaway|take away|pickup|walk-?in)/.test(normalizedOrderType) ||
    normalizedCustomerName.includes("walk-in");
  const isOnlineCustomerOrder = isDeliveryOrder && !isCashierPosOrder;
  
  // Extract customer address from customer/user relationships
  let customerAddress = order.delivery_address || order.location || "Address not provided";
  
  // Try to get address from customer relationship data
  const customerRelationships = [order.customer, order.customers, order.user, order.users, order.profile, order.profiles];
  for (const custData of customerRelationships) {
    if (custData && typeof custData === "object") {
      const addr = custData.address || custData.delivery_address || custData.street_address || custData.location;
      if (addr) {
        customerAddress = addr;
        break;
      }
    }
  }
  
  // Log first few records for debugging
  if (Math.random() < 0.1) {
    console.log(`ðŸ“ Order ${orderIdField} - Customer Address:`, customerAddress);
  }
  
  return {
    rawOrderId: order.order_id || order.id || orderIdField,
    id: String(orderIdField).startsWith("#") ? orderIdField : "#" + orderIdField,
    priorityLabel: order.priority_label || order.priority || "Standard Delivery",
    priorityStyle: order.priority?.toLowerCase().includes("urgent") ? "text-primary" : "text-on-surface-variant",
    timeAgo: order.time_ago || "Recently",
    items: order.items || order.order_items || "Items not specified",
    location: customerAddress,
    amount: formatOrderAmount(order.total_amount ?? 0),
    status: normalizedStatus,
    riderStatus: normalizedRiderStatus,
    riderName,
    isPending:
      isOnlineCustomerOrder &&
      (
        normalizedStatus.includes("pending") ||
        normalizedStatus.includes("new") ||
        normalizedStatus.includes("processing") ||
        normalizedStatus.includes("preparing")
      ),
    adminNote: riderUpdateNote,
    riderUpdateNote,
    riderMessageType,
    riderMessageText:
      riderUpdateNote ? `${riderName}: ${riderUpdateNote}` : "",
    adminNeedsAttention: normalizedRiderStatus.includes("pickup_delay_reported") || Boolean(riderUpdateNote),
    cardClass: order.priority?.toLowerCase().includes("urgent") 
      ? "bg-surface-container border-l-4 border-primary hover:bg-surface-container-high"
      : "bg-surface-container-low border-l-4 border-outline-variant/30 hover:bg-surface-container-high",
  };
}

function AssignRider({ user, onNavigate, onLogout }) {
  const [pendingOrders, setPendingOrders] = useState([]);
  const [riderNotifications, setRiderNotifications] = useState([]);
  const [riderMessageFeed, setRiderMessageFeed] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState(null);
  const previousPendingOrderIdsRef = useRef(new Set());
  const hasLoadedOrdersRef = useRef(false);
  
  const [availableRiders, setAvailableRiders] = useState(defaultAvailableRiders);
  const [ridersLoading, setRidersLoading] = useState(true);
  const [ridersError, setRidersError] = useState(null);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [selectedRiderId, setSelectedRiderId] = useState(null);
  
  const [assignmentLoading, setAssignmentLoading] = useState(false);
  const [assignmentSuccess, setAssignmentSuccess] = useState(false);
  const [isMessageViewOpen, setIsMessageViewOpen] = useState(false);
  const [activeRiderNote, setActiveRiderNote] = useState(null);

  const displayName = [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.email || "Admin";
  
  useEffect(() => {
    let isMounted = true;

    const loadOrders = async () => {
      try {
        const { orders, error } = await fetchRecentOrders(12, 0);

        if (!isMounted) return;

        if (error) {
          setOrdersError(error?.message ?? "Unable to load orders.");
          setPendingOrders([]);
          setOrdersLoading(false);
          return;
        }

        if (Array.isArray(orders) && orders.length > 0) {
          const mappedOrders = orders.map(mapSupabaseOrderToPendingOrder);
          const pendingOnly = mappedOrders.filter((order) => order.isPending);
          const riderNotes = mappedOrders
            .filter((order) => order.adminNote)
            .map((order) => ({
              id: `note-${order.rawOrderId}`,
              message: `${order.id}: ${order.adminNote}`,
            }));
          const latestPendingIdSet = new Set(pendingOnly.map((order) => order.id));
          const newIncomingOrders =
            hasLoadedOrdersRef.current
              ? pendingOnly.filter((order) => !previousPendingOrderIdsRef.current.has(order.id))
              : [];
          const incomingNotifications = newIncomingOrders.map((order) => ({
            id: `incoming-${order.rawOrderId}-${Date.now()}`,
            message: `New incoming order ${order.id} from ${order.location}`,
          }));

          setPendingOrders(pendingOnly);
          setRiderNotifications((previous) => {
            const merged = [...incomingNotifications, ...riderNotes, ...previous];
            const deduped = [];
            const seenMessages = new Set();

            for (const notification of merged) {
              if (!notification?.message || seenMessages.has(notification.message)) {
                continue;
              }

              seenMessages.add(notification.message);
              deduped.push(notification);
            }

            return deduped.slice(0, 6);
          });
          setSelectedOrderId((previous) => {
            if (pendingOnly.some((order) => order.id === previous)) {
              return previous;
            }
            return pendingOnly[0]?.id ?? null;
          });
          previousPendingOrderIdsRef.current = latestPendingIdSet;
          hasLoadedOrdersRef.current = true;
          setOrdersError(null);
        } else {
          previousPendingOrderIdsRef.current = new Set();
          hasLoadedOrdersRef.current = true;
          setOrdersError("No pending orders found.");
          setPendingOrders([]);
          setSelectedOrderId(null);
        }
      } catch (err) {
        if (!isMounted) return;
        setOrdersError(err?.message ?? "Failed to load orders.");
        setPendingOrders([]);
        setSelectedOrderId(null);
      } finally {
        if (isMounted) {
          setOrdersLoading(false);
        }
      }
    };

    loadOrders();
    const refreshTimer = setInterval(loadOrders, 10000);

    return () => {
      isMounted = false;
      clearInterval(refreshTimer);
    };  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadRiderMessages = async () => {
      const { messages, error } = await fetchRiderAdminMessages(20);

      if (!isMounted) return;

      if (error) {
        setRiderMessageFeed([]);
        return;
      }

      const normalizedMessages = (Array.isArray(messages) ? messages : []).map((messageRow, index) => ({
        id: String(messageRow.id ?? `msg-${index}`),
        orderId: String(messageRow.orderId ?? "Unknown Order"),
        riderName: String(messageRow.riderName ?? "Rider"),
        riderStatus: String(messageRow.riderStatus ?? "update"),
        type: classifyRiderMessageType(messageRow.riderStatus, messageRow.message),
        message: String(messageRow.message ?? "").trim(),
      }));

      setRiderMessageFeed(normalizedMessages.filter((entry) => entry.message));
    };

    loadRiderMessages();
    const messageRefreshTimer = setInterval(loadRiderMessages, 5000);

    return () => {
      isMounted = false;
      clearInterval(messageRefreshTimer);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadRiders = async () => {
      try {
        const { riders, error } = await fetchAvailableRiders(20);

        if (!isMounted) return;

        if (error) {
          setRidersError(error?.message ?? "Unable to load riders.");
          setAvailableRiders(defaultAvailableRiders);
          setRidersLoading(false);
          return;
        }

        if (Array.isArray(riders) && riders.length > 0) {
          const mappedRiders = riders.map(mapSupabaseRiderToAvailableRider);
          setAvailableRiders(mappedRiders);
          setSelectedRiderId((previous) => {
            if (mappedRiders.some((rider) => rider.id === previous)) {
              return previous;
            }
            const firstOnlineRider = mappedRiders.find((rider) => rider.online && !rider.busy);
            return firstOnlineRider?.id ?? mappedRiders[0]?.id ?? null;
          });
          setRidersError(null);
        } else {
          setRidersError("No available riders found.");
          setAvailableRiders(defaultAvailableRiders);
          setSelectedRiderId(defaultAvailableRiders[0]?.id ?? null);
        }
      } catch (err) {
        if (!isMounted) return;
        setRidersError(err?.message ?? "Failed to load riders.");
        setAvailableRiders(defaultAvailableRiders);
        setSelectedRiderId(defaultAvailableRiders[0]?.id ?? null);
      } finally {
        if (isMounted) {
          setRidersLoading(false);
        }
      }
    };

    loadRiders();

    return () => {
      isMounted = false;
    };  }, []);

  const activeOrder = pendingOrders.find((order) => order.id === selectedOrderId) || null;
  const activeRider = availableRiders.find((rider) => rider.id === selectedRiderId) || null;

  const openMessageView = (messagePayload) => {
    const normalizedMessage = String(messagePayload?.message ?? "").trim();

    if (!normalizedMessage) {
      return;
    }

    setActiveRiderNote({
      orderId: messagePayload.orderId ?? messagePayload.id ?? "-",
      riderName: String(messagePayload.riderName ?? "").trim() || "Rider",
      riderStatus: String(messagePayload.riderStatus ?? "").trim() || "update",
      message: normalizedMessage,
    });
    setIsMessageViewOpen(true);
  };

  const closeMessageView = () => {
    setIsMessageViewOpen(false);
    setActiveRiderNote(null);
  };
  
  const handleConfirmAssignment = async (orderSelection = activeOrder, riderSelection = activeRider) => {
    if (!orderSelection || !riderSelection) return;
    if (!riderSelection.online || riderSelection.busy) return;

    setAssignmentLoading(true);
    setAssignmentSuccess(false);

    try {
      const parsedOrderId = Number(orderSelection.rawOrderId);
      const orderId =
        Number.isFinite(parsedOrderId) && parsedOrderId > 0
          ? parsedOrderId
          : String(orderSelection.rawOrderId).replace("#", "").replace("ABC-", "");
      const riderId = riderSelection.id;
      const riderName = riderSelection.name;

      const { success, error } = await saveRiderAssignment(orderId, riderId, riderName);

      if (success) {
        console.log(`Assignment confirmed: Order ${orderSelection.id} -> ${riderName}`);
        setAssignmentSuccess(true);

        const remainingOrders = pendingOrders.filter((order) => order.id !== orderSelection.id);
        setPendingOrders(remainingOrders);
        setSelectedOrderId(remainingOrders[0]?.id ?? null);
        setRiderNotifications((previous) => [
          {
            id: `assign-${Date.now()}`,
            message: `${orderSelection.id}: Rider ${riderName} notified for assignment.`,
          },
          ...previous,
        ].slice(0, 5));

        setTimeout(() => setAssignmentSuccess(false), 3000);
      } else {
        setOrdersError(error?.message ?? "Failed to confirm assignment");
      }
    } catch (err) {
      setOrdersError(err?.message ?? "Error confirming assignment");
    } finally {
      setAssignmentLoading(false);
    }
  };

  return (
    <div className="admin-shell flex min-h-screen flex-col overflow-hidden selection:bg-primary-container selection:text-white bg-surface text-on-surface lg:h-screen lg:flex-row">
      <AdminSidebar activePage="riderDispatch" onLogout={onLogout} onNavigate={onNavigate} />

      <div className="flex-grow flex flex-col min-w-0">
        <header className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-outline-variant/15 bg-surface-dim px-4 py-3 sm:px-6 lg:h-16 lg:flex-nowrap lg:px-8 lg:py-0">
          <div className="flex w-full items-center justify-between gap-4 lg:w-auto lg:justify-start lg:gap-8">
           
            <nav className="hidden lg:flex items-center gap-6">
              
            </nav>
          </div>
          <div className="flex w-full items-center gap-3 lg:w-auto lg:gap-4">
            <div className="relative flex items-center">
              <span className="material-symbols-outlined absolute left-3 text-on-surface-variant text-sm">search</span>
              <input
                className="bg-surface-container-lowest border-none rounded-full pl-10 pr-4 py-1.5 text-sm w-40 sm:w-56 lg:w-64 focus:ring-1 focus:ring-primary/50 text-on-surface"
                placeholder="Quick search..."
                type="text"
              />
            </div>
            <div className="flex items-center gap-2 ml-4">
              <button className="p-2 rounded-full hover:bg-surface-container-high text-on-surface-variant relative" type="button">
                <span className="material-symbols-outlined">notifications</span>
                {riderNotifications.length > 0 && (
                  <span className="absolute top-1 right-1 min-w-4 px-1 rounded-full bg-primary text-[9px] leading-4 text-white text-center font-bold">
                    {riderNotifications.length}
                  </span>
                )}
              </button>
              <button className="p-2 rounded-full hover:bg-surface-container-high text-on-surface-variant" type="button">
                <span className="material-symbols-outlined">settings</span>
              </button>
              <div className="h-8 w-px bg-outline-variant/20 mx-2"></div>
              <div className="flex items-center gap-3">
                <img
                  alt="Admin Profile"
                  className="w-8 h-8 rounded-full border border-outline-variant/30 object-cover"
                  data-alt="Admin Profile photo"
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuCH-0kBrAZPDOeZy1keQBgXwgBre6uJhVI7QY0iXcrGHHPdCnL79-q1o97RiF19zaqi2VG05hb8K-2n7N5-kUTTuAlC7WPY_eDfYeBew8UI9RdksnC4ZxCwRiostezgNXA9c0mCYUC-8R2MLo3RJwsDyhgkS2ZewdcIhgk5RKyx2VznjIwgwT28gghjoqkQEBknP1Xmu-TFy3jBP3CPL-_PpHDChgx0l9U0gIfbBHqlkvD_PQnp0jz6cxeRUaStT2fIE8P7_UB5nYM"
                />
                <span className="text-xs font-label text-on-surface-variant">{displayName}</span>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-grow flex flex-col overflow-y-auto xl:flex-row xl:overflow-hidden">
          <section className="w-full flex flex-col border-b border-outline-variant/15 bg-surface xl:w-1/2 xl:border-r xl:border-b-0">
            <div className="p-4 pb-4 sm:p-6 lg:p-8">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-headline font-extrabold text-2xl uppercase tracking-tight text-on-surface">Pending Orders</h3>
                <span className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold font-label uppercase">{pendingOrders.length} Orders {ordersLoading ? "Loading..." : "Loaded"}</span>
              </div>
              <div className="flex gap-3 mb-6">
                <div className="flex-grow relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-sm">search</span>
                  <input
                    className="w-full bg-surface-container-lowest border-none rounded-xl pl-10 pr-4 py-3 text-sm focus:ring-1 focus:ring-primary/50 text-on-surface"
                    placeholder="Search Order ID or Customer..."
                    type="text"
                  />
                </div>
                <button className="flex items-center gap-2 bg-surface-container-high px-4 py-3 rounded-xl text-on-surface-variant hover:text-on-surface transition-colors border border-outline-variant/10">
                  <span className="material-symbols-outlined text-sm">filter_list</span>
                  <span className="text-xs font-medium font-label">Priority</span>
                </button>
              </div>
            </div>

            {riderNotifications.length > 0 && (
              <div className="mx-8 mb-4 rounded-xl border border-tertiary/30 bg-tertiary/10 p-4">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-tertiary">Rider Updates</p>
                <div className="space-y-2">
                  {riderNotifications.slice(0, 3).map((notification) => (
                    <p className="text-xs text-on-surface-variant" key={notification.id}>
                      {notification.message}
                    </p>
                  ))}
                </div>
              </div>
            )}

            <div className="flex-grow overflow-y-auto custom-scrollbar px-4 space-y-4 pb-8 sm:px-6 lg:px-8">
              {ordersLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="animate-spin w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full mx-auto mb-4"></div>
                    <p className="text-sm text-on-surface-variant">Loading orders...</p>
                  </div>
                </div>
              ) : ordersError ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center space-y-3">
                    <p className="text-sm font-semibold text-error">{ordersError}</p>
                    <div className="text-xs text-on-surface-variant/70 bg-error/5 p-3 rounded-lg">
                      <p>ðŸ’¡ <strong>Troubleshooting:</strong></p>
                      <ul className="list-disc list-inside mt-2 space-y-1 text-left">
                        <li>Check your Supabase "orders" table</li>
                        <li>Verify table has: id, priority, delivery_address, items, total_amount fields</li>
                        <li>Check browser console (F12) for error details</li>
                        <li>Ensure RLS policies allow SELECT on orders table</li>
                      </ul>
                    </div>
                  </div>
                </div>
              ) : pendingOrders.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <span className="material-symbols-outlined text-5xl text-on-surface-variant/30 mb-2">inbox</span>
                    <p className="text-sm text-on-surface-variant">No pending orders</p>
                  </div>
                </div>
              ) : (
                pendingOrders.map((order) => (
                  <div
                    className={`group relative p-5 rounded-2xl transition-all cursor-pointer ${order.cardClass} ${
                      selectedOrderId === order.id ? "ring-2 ring-primary shadow-xl shadow-primary/10" : ""
                    }`}
                    key={order.id}
                    onClick={() => setSelectedOrderId(order.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        setSelectedOrderId(order.id);
                      }
                    }}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="font-headline font-bold text-on-surface text-lg">{order.id}</h4>
                        <p className={`text-[10px] font-bold font-label uppercase tracking-widest mt-1 ${order.priorityStyle}`}>{order.priorityLabel}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-on-surface-variant font-label">{order.timeAgo}</span>
                        {selectedOrderId === order.id && (
                          <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-primary">Held</p>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center gap-2 text-on-surface-variant">
                        <span className="material-symbols-outlined text-sm">restaurant</span>
                        <span className="text-xs font-medium font-label">{order.items}</span>
                      </div>
                      <div className="flex items-center gap-2 text-on-surface-variant">
                        <span className="material-symbols-outlined text-sm">location_on</span>
                        <span className="text-xs font-medium font-label">{order.location}</span>
                      </div>
                      {order.adminNeedsAttention && order.adminNote ? (
                        <div className="rounded-lg border border-tertiary/30 bg-tertiary/10 px-3 py-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-tertiary">Rider Logistics Note</p>
                            <button
                              className="rounded-md border border-tertiary/30 bg-black/20 px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-tertiary transition-colors hover:bg-tertiary/20"
                              onClick={(event) => {
                                event.stopPropagation();
                                openMessageView({
                                  orderId: order.id,
                                  riderName: order.riderName,
                                  riderStatus: order.riderStatus,
                                  message: order.riderUpdateNote,
                                });
                              }}
                              type="button"
                            >
                              Message View
                            </button>
                          </div>
                          <p className="mt-1 text-xs text-on-surface-variant">{order.adminNote}</p>
                        </div>
                      ) : null}
                    </div>
                    <div className="flex justify-between items-center pt-4 border-t border-outline-variant/10">
                      <span className="text-xl font-headline font-bold text-on-surface">{order.amount}</span>
                      <div className="w-8 h-8 rounded-full border-2 border-dashed border-outline-variant/30 flex items-center justify-center group-hover:border-primary/50 transition-colors">
                        <span className="material-symbols-outlined text-outline-variant group-hover:text-primary text-sm">drag_indicator</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="w-full flex flex-col bg-surface-container-low/30 relative xl:w-1/2">
            <div className="absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 hidden xl:flex flex-col gap-4">
              <button className="kinetic-gradient w-14 h-14 rounded-full flex items-center justify-center text-white shadow-2xl hover:scale-110 transition-transform ring-4 ring-surface-dim">
                <span className="material-symbols-outlined text-2xl">arrow_forward</span>
              </button>
            </div>

            <div className="p-4 pb-4 sm:p-6 lg:p-8">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-headline font-extrabold text-2xl uppercase tracking-tight text-on-surface">Available Riders</h3>
                <span className="bg-tertiary-container/30 text-tertiary px-3 py-1 rounded-full text-xs font-bold font-label uppercase tracking-wide">
                  {ridersLoading ? "Loading..." : `${availableRiders.length} Riders Online`}
                </span>
              </div>
              <div className="flex gap-3 mb-6">
                <div className="flex-grow relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-sm">search</span>
                  <input
                    className="w-full bg-surface-container-lowest border-none rounded-xl pl-10 pr-4 py-3 text-sm focus:ring-1 focus:ring-primary/50 text-on-surface"
                    placeholder="Search Rider Name..."
                    type="text"
                  />
                </div>
                <button className="flex items-center gap-2 bg-surface-container-high px-4 py-3 rounded-xl text-on-surface-variant hover:text-on-surface transition-colors border border-outline-variant/10">
                  <span className="material-symbols-outlined text-sm">directions_bike</span>
                  <span className="text-xs font-medium font-label">Vehicle</span>
                </button>
              </div>
            </div>

            <div className="flex-grow overflow-y-auto custom-scrollbar px-4 space-y-4 pb-8 sm:px-6 lg:px-8">
              {ridersLoading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <div className="animate-spin w-10 h-10 border-4 border-tertiary/20 border-t-tertiary rounded-full mx-auto mb-4"></div>
                    <p className="text-sm text-on-surface-variant">Loading riders...</p>
                  </div>
                </div>
              ) : ridersError ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center space-y-3">
                    <p className="text-sm font-semibold text-error">{ridersError}</p>
                    <div className="text-xs text-on-surface-variant/70 bg-error/5 p-3 rounded-lg">
                      <p>ðŸ’¡ <strong>Troubleshooting:</strong></p>
                      <ul className="list-disc list-inside mt-2 space-y-1 text-left">
                        <li>Check your Supabase "riders" or "users" table</li>
                        <li>Verify riders table has: name, rating, vehicle, online fields</li>
                        <li>Check browser console (F12) for error details</li>
                        <li>Ensure RLS policies allow SELECT on riders table</li>
                      </ul>
                    </div>
                  </div>
                </div>
              ) : availableRiders.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <span className="material-symbols-outlined text-5xl text-on-surface-variant/30 mb-2">two_wheeler</span>
                    <p className="text-sm text-on-surface-variant">No available riders</p>
                  </div>
                </div>
              ) : (
                availableRiders.map((rider) => {
                  const isSelectable = rider.online && !rider.busy;
                  const isSelected = selectedRiderId === rider.id;
                  return (
                    <div
                      className={`bg-surface-container p-6 rounded-2xl border border-outline-variant/5 hover:border-outline-variant/20 transition-all cursor-pointer ${
                        rider.busy ? "opacity-70 grayscale" : ""
                      } ${isSelected ? "ring-2 ring-tertiary shadow-xl shadow-tertiary/10" : ""}`}
                      key={rider.name}
                      onClick={() => {
                        if (!isSelectable) return;
                        setSelectedRiderId(rider.id);
                      }}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(event) => {
                        if ((event.key === "Enter" || event.key === " ") && isSelectable) {
                          setSelectedRiderId(rider.id);
                        }
                      }}
                    >
                      <div className="flex items-center gap-5 mb-5">
                        <div className="relative">
                          <img
                            alt={`${rider.name} portrait`}
                            className={`w-14 h-14 rounded-2xl object-cover border-2 ${rider.online ? "border-tertiary/20" : "border-outline-variant/30"}`}
                            data-alt={`Rider Portrait ${rider.name}`}
                            src={rider.imageUrl}
                          />
                          <div
                            className={`absolute -bottom-1 -right-1 w-4 h-4 border-2 border-surface-container rounded-full ${
                              rider.online ? "bg-tertiary" : "bg-outline-variant"
                            }`}
                          ></div>
                        </div>
                        <div className="flex-grow">
                          <div className="flex items-center justify-between">
                            <h4 className="font-headline font-bold text-on-surface text-lg leading-none">{rider.name}</h4>
                            <div className="flex items-center gap-1 bg-surface-container-highest px-2 py-0.5 rounded-lg">
                              <span className={`material-symbols-outlined text-[14px] ${rider.online ? "text-primary" : "text-on-surface-variant"}`}>star</span>
                              <span className={`text-xs font-bold ${rider.online ? "text-on-surface" : "text-on-surface-variant"}`}>{rider.rating}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 mt-2">
                            <span className="font-label text-xs text-on-surface-variant flex items-center gap-1">
                              <span className="material-symbols-outlined text-sm">{rider.vehicleIcon}</span>
                              {rider.vehicle}
                            </span>
                            <span className="w-1 h-1 rounded-full bg-outline-variant"></span>
                            <span className="font-label text-xs text-on-surface-variant">{rider.distanceOrStatus}</span>
                          </div>
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-surface-container-lowest flex items-center justify-between group">
                        <div className="flex items-center gap-2">
                          <span className={`material-symbols-outlined text-sm ${rider.busy ? "text-on-surface-variant" : "text-on-surface-variant"}`}>
                            {rider.busy ? "timer" : "near_me"}
                          </span>
                          <span className={`text-xs font-medium font-label ${rider.busy ? "text-on-surface-variant italic" : "text-on-surface-variant"}`}>
                            {rider.location}
                          </span>
                        </div>
                        {isSelectable ? (
                          <button
                            className={`font-headline text-[10px] font-extrabold uppercase tracking-widest transition-opacity ${
                              isSelected ? "text-tertiary opacity-100" : "text-primary opacity-0 group-hover:opacity-100"
                            }`}
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelectedRiderId(rider.id);
                              handleConfirmAssignment(activeOrder, rider);
                            }}
                            type="button"
                            disabled={!activeOrder || assignmentLoading}
                          >
                            {assignmentLoading && isSelected ? "Assigning..." : "Quick Assign"}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                }))}
            
              
            </div>

            <div className="mx-8 mb-8 mt-2 rounded-xl border border-outline-variant/10 bg-surface-container p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-widest text-tertiary">
                  Message View (Rider to Admin)
                </p>
                <span className="rounded-full bg-tertiary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-tertiary">
                  {riderMessageFeed.length}
                </span>
              </div>

              {riderMessageFeed.length > 0 ? (
                <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
                  {riderMessageFeed.map((messageEntry) => (
                    <button
                      className="w-full rounded-lg border border-outline-variant/10 bg-surface-container-high p-3 text-left transition-colors hover:border-tertiary/30 hover:bg-surface-container-highest"
                      key={messageEntry.id}
                      onClick={() => openMessageView(messageEntry)}
                      type="button"
                    >
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-on-surface">
                          {messageEntry.riderName} • {messageEntry.orderId}
                        </p>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
                            messageEntry.type === "issue"
                              ? "bg-error/20 text-error"
                              : messageEntry.type === "ready"
                                ? "bg-tertiary/20 text-tertiary"
                                : "bg-primary/20 text-primary"
                          }`}
                        >
                          {messageEntry.type === "issue"
                            ? "Delay / Problem"
                            : messageEntry.type === "ready"
                              ? "Ready to Pickup"
                              : "Rider Note"}
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant">{messageEntry.message}</p>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-on-surface-variant">
                  No rider messages yet. Notes from ready-to-pickup, delays, or rider problems will appear here.
                </p>
              )}
            </div>
          </section>
        </main>

        <footer className="glass-panel h-20 border-t border-outline-variant/20 px-12 flex items-center justify-between">
          {activeOrder && activeRider ? (
            <>
              <div className="flex items-center gap-6">
                <div className="flex -space-x-3">
                  <div className="w-10 h-10 rounded-full border-2 border-surface bg-surface-container flex items-center justify-center font-headline font-bold text-primary text-xs">
                    {activeOrder.id.replace("#ABC-", "")}
                  </div>
                  <div className="w-10 h-10 rounded-full border-2 border-surface bg-primary text-white flex items-center justify-center">
                    <span className="material-symbols-outlined text-lg">sync_alt</span>
                  </div>
                  <div className="w-10 h-10 rounded-full border-2 border-surface bg-surface-container overflow-hidden">
                    <img
                      alt={`${activeRider.name} small icon`}
                      className="w-full h-full object-cover"
                      data-alt={`${activeRider.name} small icon`}
                      src={activeRider.imageUrl}
                    />
                  </div>
                </div>
                <div>
                  <p className="font-label text-[10px] uppercase text-on-surface-variant tracking-wider font-bold">Assigning Delivery</p>
                  <p className="font-headline font-bold text-sm text-on-surface">
                    Order {activeOrder.id} <span className="text-primary mx-2">-&gt;</span> {activeRider.name}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <button
                  className="px-6 py-3 rounded-xl font-headline text-xs font-extrabold uppercase tracking-widest text-on-surface-variant hover:text-on-surface transition-colors"
                  disabled={assignmentLoading}
                  onClick={() => {
                    setSelectedOrderId(null);
                    setSelectedRiderId(null);
                  }}
                  type="button"
                >
                  Discard Selection
                </button>
                <button 
                  onClick={handleConfirmAssignment}
                  disabled={assignmentLoading || !activeRider.online || activeRider.busy}
                  className={`px-10 py-3 rounded-xl font-headline text-xs font-extrabold uppercase tracking-widest text-white shadow-xl shadow-primary-container/20 active:scale-95 transition-all ${
                    assignmentSuccess 
                      ? "bg-gradient-to-r from-tertiary to-tertiary" 
                      : "kinetic-gradient"
                  } ${assignmentLoading || !activeRider.online || activeRider.busy ? "opacity-70 cursor-not-allowed" : ""}`}
                  type="button"
                >
                  {assignmentLoading ? (
                    <span className="flex items-center gap-2">
                      <span className="inline-block w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                      Confirming...
                    </span>
                  ) : assignmentSuccess ? (
                    <span className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-sm">check_circle</span>
                      Rider Notified
                    </span>
                  ) : (
                    "Notify Rider & Assign"
                  )}
                  
                </button>
              </div>
            </>
          ) : (
            <div className="w-full flex items-center justify-center">
              <p className="text-sm text-on-surface-variant font-label">
                {ordersLoading ? "Loading orders..." : "Select an order and a rider to make an assignment"}
              </p>
            </div>
          )}
        </footer>
      </div>

      {isMessageViewOpen && activeRiderNote ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-outline-variant/20 bg-surface-container-high p-6 shadow-2xl">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-tertiary">Message View</p>
                <h4 className="font-headline text-xl font-extrabold text-on-surface">
                  Order {activeRiderNote.orderId}
                </h4>
                <p className="mt-1 text-[11px] text-on-surface-variant">
                  From: {activeRiderNote.riderName} • Status: {activeRiderNote.riderStatus}
                </p>
              </div>
              <button
                className="rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container-highest hover:text-on-surface"
                onClick={closeMessageView}
                type="button"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="rounded-xl border border-outline-variant/15 bg-surface-container p-4">
              <p className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">Rider Message</p>
              <p className="mt-2 text-sm leading-relaxed text-on-surface">
                {activeRiderNote.message}
              </p>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                className="kinetic-gradient rounded-xl px-5 py-2 text-xs font-extrabold uppercase tracking-widest text-white"
                onClick={closeMessageView}
                type="button"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default AssignRider;
