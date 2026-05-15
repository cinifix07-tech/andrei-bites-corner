import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-routing-machine";
import "leaflet-routing-machine/dist/leaflet-routing-machine.css";
import {
  cancelCustomerPendingOrder,
  fetchCustomerOrders,
  fetchCustomerSupportContact,
} from "../createClient.js";
import CustomerSupportModal from "./customer-support-modal.jsx";
import "./customer.css";

const sideNavItems = [
  { icon: "dashboard", label: "Dashboard" },
  { icon: "restaurant_menu", label: "Menu" },
  { icon: "local_shipping", label: "Active Orders", active: true },
  { icon: "person", label: "Profile" },
 
];

const STATUS_STEPS = [
  { key: "preparing", title: "Preparing", detail: "Your order is being prepared." },
  { key: "out_for_delivery", title: "Out for Delivery", detail: "Rider is heading to your location." },
  { key: "arrived", title: "Arrived", detail: "Your order has arrived at your destination." },
];

const HUB_COORDINATES = {
  latitude: 7.945463,
  longitude: 125.247645,
};
const HUB_NAME = "Andrei Bites Corner";
const WAITING_RIDER_LABEL = "Waiting for rider assignment";

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeOrderAmount(rawAmount) {
  const parsedAmount = toNumber(rawAmount);
  return parsedAmount;
}

const phpCurrencyFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatMoney(value) {
  return phpCurrencyFormatter.format(normalizeOrderAmount(value));
}

function resolveOrderReference(order, index) {
  return (
    String(order?.order_id_custom ?? "").trim() ||
    String(order?.reference_number ?? "").trim() ||
    (order?.order_id || order?.id ? `ORD-${order.order_id ?? order.id}` : `ORD-${index + 1}`)
  );
}

function resolveOrderStatus(order) {
  const rawStatus = String(order?.order_status ?? order?.status ?? order?.rider_status ?? "pending").trim();
  return rawStatus || "pending";
}

function resolvePaymentStatus(order) {
  const rawStatus = String(order?.payment_status ?? order?.paymentStatus ?? "").trim();
  if (rawStatus) {
    return rawStatus;
  }

  const normalizedIsPaid = String(order?.is_paid ?? "").trim().toLowerCase();
  if (order?.is_paid === true || normalizedIsPaid === "true" || order?.paid_at) {
    return "paid";
  }

  return "pending";
}

function normalizeTextCandidate(value) {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed || trimmed === "[object Object]") {
      return "";
    }
    return trimmed;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return "";
}

function pickFirstNonEmptyText(candidates = []) {
  for (const candidate of candidates) {
    const normalized = normalizeTextCandidate(candidate);
    if (normalized) {
      return normalized;
    }
  }

  return "";
}

function resolveRiderName(order) {
  const riderFromOrder = pickFirstNonEmptyText([
    order?.rider_name,
    order?.assigned_rider_name,
    order?.riderName,
    order?.assignedRiderName,
  ]);
  if (riderFromOrder) {
    return riderFromOrder;
  }

  const riderFromLinkedUser = pickFirstNonEmptyText([
    order?.assigned_rider_user?.full_name,
    order?.assigned_rider_user?.name,
    order?.assigned_rider_user?.display_name,
    order?.assigned_rider_user?.username,
    order?.assigned_rider_user?.email,
  ]);
  if (riderFromLinkedUser) {
    return riderFromLinkedUser;
  }

  const riderFromLinkedProfile = pickFirstNonEmptyText([
    order?.assigned_rider?.rider_name,
    order?.assigned_rider?.name,
    order?.assigned_rider?.full_name,
    Array.isArray(order?.riders) ? order.riders[0]?.rider_name : "",
    Array.isArray(order?.riders) ? order.riders[0]?.name : "",
  ]);
  if (riderFromLinkedProfile) {
    return riderFromLinkedProfile;
  }

  return WAITING_RIDER_LABEL;
}

function resolveRiderPhone(order) {
  return pickFirstNonEmptyText([
    order?.rider_phone,
    order?.assigned_rider_phone,
    order?.rider_contact,
    order?.assigned_rider_contact,
    order?.assigned_rider_user?.phone,
    order?.assigned_rider_user?.phone_number,
    order?.assigned_rider_user?.mobile,
    order?.assigned_rider_user?.contact_number,
    order?.assigned_rider?.phone,
    order?.assigned_rider?.phone_number,
    order?.assigned_rider?.mobile,
    order?.assigned_rider?.contact_number,
    Array.isArray(order?.riders) ? order.riders[0]?.phone : "",
    Array.isArray(order?.riders) ? order.riders[0]?.phone_number : "",
  ]);
}

function toDialablePhone(phoneValue) {
  const normalized = normalizeTextCandidate(phoneValue);
  if (!normalized) {
    return "";
  }

  const cleaned = normalized.replace(/[^\d+]/g, "");
  if (!cleaned) {
    return "";
  }

  if (cleaned.startsWith("+")) {
    return `+${cleaned.slice(1).replace(/\+/g, "")}`;
  }

  return cleaned;
}

function hasUsableIdentifier(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) && value > 0;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (!normalized) {
      return false;
    }
    if (["null", "undefined", "nan", "n/a", "na", "none", "false", "0"].includes(normalized)) {
      return false;
    }
    return true;
  }

  return false;
}

const TRACKING_STATUS_KEYWORDS = [
  "in_transit",
  "in transit",
  "navigation_started",
  "delivery",
  "delivering",
];

const TRACKING_RELATIONSHIP_CANDIDATES = [
  "assigned_rider",
  "rider",
  "riders",
  "assigned_rider_user",
  "customer",
  "customers",
  "profile",
  "profiles",
  "users",
  "user",
];

const CUSTOMER_RELATIONSHIP_CANDIDATES = [
  "customer",
  "customers",
  "profile",
  "profiles",
  "user",
  "users",
];

const RIDER_LIVE_PIN_FIELD_CANDIDATES = [
  "rider_live_pin",
  "rider_current_location",
  "rider_live_location",
  "rider_pin_location",
];

const RIDER_LIVE_LATITUDE_FIELDS = [
  "rider_live_latitude",
  "rider_latitude",
  "rider_lat",
];

const RIDER_LIVE_LONGITUDE_FIELDS = [
  "rider_live_longitude",
  "rider_longitude",
  "rider_lng",
];

const RIDER_ASSIGNMENT_ID_FIELDS = [
  "assigned_rider_id",
  "assignedRiderId",
  "rider_id",
  "riderId",
  "rider_user_id",
  "riderUserId",
  "assigned_rider_user_id",
  "assignedRiderUserId",
  "rider",
  "assigned_rider",
];

const RIDER_ASSIGNMENT_STATUS_KEYWORDS = [
  "assigned",
  "accepted",
  "pickup",
  "navigation",
  "delivery",
  "in_transit",
  "in transit",
  "out_for_delivery",
  "out for delivery",
  "arrived",
  "completed",
];

const CUSTOMER_LIVE_PIN_FIELD_CANDIDATES = [
  "live_pin",
  "livePin",
  "customer_live_pin",
  "customer_live_location",
  "customer_current_location",
  "customer_location",
  "current_location",
  "pin_location",
];

const CUSTOMER_LATITUDE_FIELDS = [
  "delivery_lat",
  "deliveryLat",
  "delivery_latitude",
  "deliveryLatitude",
  "customer_lat",
  "customerLat",
  "customer_latitude",
  "customerLatitude",
  "dropoff_lat",
  "dropoffLat",
  "dropoff_latitude",
  "dropoffLatitude",
];

const CUSTOMER_LONGITUDE_FIELDS = [
  "delivery_lng",
  "deliveryLng",
  "delivery_longitude",
  "deliveryLongitude",
  "customer_lng",
  "customerLng",
  "customer_longitude",
  "customerLongitude",
  "dropoff_lng",
  "dropoffLng",
  "dropoff_longitude",
  "dropoffLongitude",
];

const CUSTOMER_ADDRESS_FIELD_CANDIDATES = [
  "delivery_address",
  "order_address",
  "customer_address",
  "address",
  "shipping_address",
  "dropoff_address",
  "destination_address",
  "full_address",
  "current_location",
  "live_pin",
];

function parseCoordinateValue(value, min, max) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  if (parsed < min || parsed > max) {
    return null;
  }
  return parsed;
}

function extractCoordinatesFromText(value) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const latitude =
      parseCoordinateValue(value?.latitude, -90, 90) ??
      parseCoordinateValue(value?.lat, -90, 90);
    const longitude =
      parseCoordinateValue(value?.longitude, -180, 180) ??
      parseCoordinateValue(value?.lng, -180, 180) ??
      parseCoordinateValue(value?.lon, -180, 180);
    if (latitude !== null && longitude !== null) {
      return { latitude, longitude };
    }
  }

  const normalized = normalizeTextCandidate(value);
  if (!normalized) {
    return null;
  }

  const plainCoordinatesMatch = normalized.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
  if (plainCoordinatesMatch) {
    const latitude = parseCoordinateValue(plainCoordinatesMatch[1], -90, 90);
    const longitude = parseCoordinateValue(plainCoordinatesMatch[2], -180, 180);
    if (latitude !== null && longitude !== null) {
      return { latitude, longitude };
    }
  }

  if (normalized.startsWith("{") && normalized.endsWith("}")) {
    try {
      const parsed = JSON.parse(normalized);
      const latitude =
        parseCoordinateValue(parsed?.latitude, -90, 90) ??
        parseCoordinateValue(parsed?.lat, -90, 90);
      const longitude =
        parseCoordinateValue(parsed?.longitude, -180, 180) ??
        parseCoordinateValue(parsed?.lng, -180, 180) ??
        parseCoordinateValue(parsed?.lon, -180, 180);
      if (latitude !== null && longitude !== null) {
        return { latitude, longitude };
      }
    } catch {
      return null;
    }
  }

  return null;
}

function collectTrackingRelationshipRecords(order) {
  return TRACKING_RELATIONSHIP_CANDIDATES.flatMap((relationshipField) => {
    const value = order?.[relationshipField];
    if (Array.isArray(value)) {
      return value.filter((entry) => entry && typeof entry === "object");
    }
    return value && typeof value === "object" ? [value] : [];
  });
}

function collectCustomerRelationshipRecords(order) {
  return CUSTOMER_RELATIONSHIP_CANDIDATES.flatMap((relationshipField) => {
    const value = order?.[relationshipField];
    if (Array.isArray(value)) {
      return value.filter((entry) => entry && typeof entry === "object");
    }
    return value && typeof value === "object" ? [value] : [];
  });
}

function resolveCoordinatesFromCandidates(candidates = []) {
  return candidates
    .map((value) => extractCoordinatesFromText(value))
    .find((value) => value !== null) ?? null;
}

function isOrderInTrackingPhase(order) {
  const statusText = String(order?.status ?? order?.order_status ?? "").toLowerCase();
  const riderStatusText = String(order?.rider_status ?? "").toLowerCase();
  return TRACKING_STATUS_KEYWORDS.some((keyword) =>
    statusText.includes(keyword) || riderStatusText.includes(keyword),
  );
}

function resolveRiderLiveCoordinates(order) {
  const relationshipRecords = collectTrackingRelationshipRecords(order);
  const latitudeCandidates = [
    ...RIDER_LIVE_LATITUDE_FIELDS.map((fieldName) => order?.[fieldName]),
    ...relationshipRecords.flatMap((record) =>
      RIDER_LIVE_LATITUDE_FIELDS.map((fieldName) => record?.[fieldName]),
    ),
  ];
  const longitudeCandidates = [
    ...RIDER_LIVE_LONGITUDE_FIELDS.map((fieldName) => order?.[fieldName]),
    ...relationshipRecords.flatMap((record) =>
      RIDER_LIVE_LONGITUDE_FIELDS.map((fieldName) => record?.[fieldName]),
    ),
  ];

  const latitude = latitudeCandidates
    .map((value) => parseCoordinateValue(value, -90, 90))
    .find((value) => value !== null);
  const longitude = longitudeCandidates
    .map((value) => parseCoordinateValue(value, -180, 180))
    .find((value) => value !== null);

  if (latitude !== null && longitude !== null) {
    return { latitude, longitude };
  }

  const pinCandidates = [
    ...RIDER_LIVE_PIN_FIELD_CANDIDATES.map((fieldName) => order?.[fieldName]),
    ...relationshipRecords.flatMap((record) =>
      RIDER_LIVE_PIN_FIELD_CANDIDATES.map((fieldName) => record?.[fieldName]),
    ),
  ];
  const resolvedFromPin = pinCandidates
    .map((value) => extractCoordinatesFromText(value))
    .find((value) => value !== null);

  if (resolvedFromPin) {
    return resolvedFromPin;
  }

  if (!isOrderInTrackingPhase(order)) {
    return null;
  }

  const fallbackFromCurrentLocation = extractCoordinatesFromText(order?.current_location);
  return fallbackFromCurrentLocation ?? null;
}

function hasAssignedRider(order) {
  if (!order || typeof order !== "object") {
    return false;
  }

  const relationshipRecords = collectTrackingRelationshipRecords(order);
  const assignmentIdCandidates = [
    ...RIDER_ASSIGNMENT_ID_FIELDS.map((fieldName) => order?.[fieldName]),
    ...relationshipRecords.flatMap((record) =>
      RIDER_ASSIGNMENT_ID_FIELDS.map((fieldName) => record?.[fieldName]),
    ),
  ];

  const hasAssignmentId = assignmentIdCandidates.some((value) => {
    if (value && typeof value === "object") {
      return hasUsableIdentifier(value?.id ?? value?.user_id ?? value?.rider_id);
    }
    return hasUsableIdentifier(value);
  });
  if (hasAssignmentId) {
    return true;
  }

  const riderName = resolveRiderName(order);
  if (riderName && riderName !== WAITING_RIDER_LABEL) {
    return true;
  }

  const statusTexts = [
    String(order?.rider_status ?? "").toLowerCase(),
    String(order?.order_status ?? "").toLowerCase(),
    String(order?.status ?? "").toLowerCase(),
  ];
  return RIDER_ASSIGNMENT_STATUS_KEYWORDS.some((keyword) =>
    statusTexts.some((statusText) => statusText.includes(keyword)),
  );
}

function resolveCustomerDestinationCoordinates(order) {
  if (!order || typeof order !== "object") {
    return null;
  }

  const customerRelationshipRecords = collectCustomerRelationshipRecords(order);

  // Primary source: orders.live_pin from Supabase.
  const directLivePinCandidates = [
    order?.live_pin,
    order?.livePin,
    order?.customer_live_pin,
    order?.customer_live_location,
    order?.customer_current_location,
  ];
  const resolvedFromDirectLivePin = resolveCoordinatesFromCandidates(directLivePinCandidates);
  if (resolvedFromDirectLivePin) {
    return resolvedFromDirectLivePin;
  }

  const relatedLivePinCandidates = customerRelationshipRecords.flatMap((record) =>
    CUSTOMER_LIVE_PIN_FIELD_CANDIDATES.map((fieldName) => record?.[fieldName]),
  );
  const resolvedFromRelatedLivePin = resolveCoordinatesFromCandidates(relatedLivePinCandidates);
  if (resolvedFromRelatedLivePin) {
    return resolvedFromRelatedLivePin;
  }

  const directLatitude = CUSTOMER_LATITUDE_FIELDS
    .map((fieldName) => parseCoordinateValue(order?.[fieldName], -90, 90))
    .find((value) => value !== null);
  const directLongitude = CUSTOMER_LONGITUDE_FIELDS
    .map((fieldName) => parseCoordinateValue(order?.[fieldName], -180, 180))
    .find((value) => value !== null);
  if (directLatitude !== null && directLongitude !== null) {
    return { latitude: directLatitude, longitude: directLongitude };
  }

  const relatedLatitude = customerRelationshipRecords
    .flatMap((record) =>
      CUSTOMER_LATITUDE_FIELDS.map((fieldName) => parseCoordinateValue(record?.[fieldName], -90, 90)),
    )
    .find((value) => value !== null);
  const relatedLongitude = customerRelationshipRecords
    .flatMap((record) =>
      CUSTOMER_LONGITUDE_FIELDS.map((fieldName) => parseCoordinateValue(record?.[fieldName], -180, 180)),
    )
    .find((value) => value !== null);
  if (relatedLatitude !== null && relatedLongitude !== null) {
    return { latitude: relatedLatitude, longitude: relatedLongitude };
  }

  const directAddressCandidates = CUSTOMER_ADDRESS_FIELD_CANDIDATES.map((fieldName) => order?.[fieldName]);
  const relatedAddressCandidates = customerRelationshipRecords.flatMap((record) =>
    CUSTOMER_ADDRESS_FIELD_CANDIDATES.map((fieldName) => record?.[fieldName]),
  );
  return resolveCoordinatesFromCandidates([...directAddressCandidates, ...relatedAddressCandidates]);
}

function resolveCustomerDestinationLabel(order) {
  const relationshipRecords = collectCustomerRelationshipRecords(order);
  const directLivePinLabel = normalizeTextCandidate(order?.live_pin ?? order?.livePin);
  if (directLivePinLabel) {
    return directLivePinLabel;
  }
  const addressCandidates = [
    ...CUSTOMER_ADDRESS_FIELD_CANDIDATES.map((fieldName) => order?.[fieldName]),
    ...relationshipRecords.flatMap((record) =>
      CUSTOMER_ADDRESS_FIELD_CANDIDATES.map((fieldName) => record?.[fieldName]),
    ),
  ];
  const resolvedAddress = addressCandidates
    .map((value) => normalizeTextCandidate(value))
    .find((value) => value.length > 0);

  return resolvedAddress || "Waiting for customer shared live location";
}

function normalizeTimestampValue(value) {
  if (value instanceof Date) {
    const timestamp = value.getTime();
    return Number.isFinite(timestamp) && timestamp > 0 ? timestamp : 0;
  }

  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    if (value > 10_000_000_000) {
      return Math.floor(value);
    }
    if (value > 1_000_000_000) {
      return Math.floor(value * 1000);
    }
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) {
      return 0;
    }
    if (/^\d+(\.\d+)?$/.test(trimmed)) {
      return normalizeTimestampValue(Number(trimmed));
    }
    const parsed = new Date(trimmed).getTime();
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }

  return 0;
}

function extractLivePinTimestamp(value) {
  if (!value) {
    return 0;
  }

  if (value && typeof value === "object" && !Array.isArray(value)) {
    const timestampCandidates = [
      value?.capturedAt,
      value?.captured_at,
      value?.timestamp,
      value?.time,
      value?.updatedAt,
      value?.updated_at,
      value?.createdAt,
      value?.created_at,
    ];
    const resolvedTimestamp = timestampCandidates
      .map((candidate) => normalizeTimestampValue(candidate))
      .find((candidate) => candidate > 0);
    return resolvedTimestamp || 0;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) {
      return 0;
    }
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      try {
        const parsed = JSON.parse(trimmed);
        return extractLivePinTimestamp(parsed);
      } catch {
        return 0;
      }
    }
  }

  return 0;
}

function resolveCustomerLivePinUpdatedAt(order) {
  if (!order || typeof order !== "object") {
    return 0;
  }

  const customerRelationshipRecords = collectCustomerRelationshipRecords(order);
  const livePinCandidates = [
    order?.live_pin,
    order?.livePin,
    order?.customer_live_pin,
    order?.customer_live_location,
    order?.customer_current_location,
    ...customerRelationshipRecords.flatMap((record) =>
      CUSTOMER_LIVE_PIN_FIELD_CANDIDATES.map((fieldName) => record?.[fieldName]),
    ),
  ];
  const fromLivePinPayload = livePinCandidates
    .map((candidate) => extractLivePinTimestamp(candidate))
    .find((candidate) => candidate > 0);
  if (fromLivePinPayload) {
    return fromLivePinPayload;
  }

  const explicitTimestampCandidates = [
    order?.live_pin_updated_at,
    order?.live_pin_captured_at,
    order?.live_pin_timestamp,
    ...customerRelationshipRecords.flatMap((record) => [
      record?.live_pin_updated_at,
      record?.live_pin_captured_at,
      record?.live_pin_timestamp,
    ]),
    order?.updated_at,
    order?.order_date,
    order?.created_at,
  ];
  return (
    explicitTimestampCandidates
      .map((candidate) => normalizeTimestampValue(candidate))
      .find((candidate) => candidate > 0) || 0
  );
}

function formatElapsedTime(ageSeconds) {
  if (!Number.isFinite(ageSeconds) || ageSeconds < 0) {
    return "";
  }
  if (ageSeconds < 60) {
    return `${Math.floor(ageSeconds)}s ago`;
  }
  const minutes = Math.floor(ageSeconds / 60);
  if (minutes < 60) {
    return `${minutes}m ago`;
  }
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

function buildLivePinFreshnessMeta({ hasDestinationCoordinates, updatedAtMs, nowMs }) {
  if (!hasDestinationCoordinates) {
    return {
      badge: "NO PIN",
      toneClass: "text-on-surface-variant",
      detail: "Share live location so routing can lock destination.",
    };
  }

  if (!Number.isFinite(updatedAtMs) || updatedAtMs <= 0) {
    return {
      badge: "SYNCING",
      toneClass: "text-error",
      detail: "Destination detected. Waiting for live_pin timestamp.",
    };
  }

  const ageSeconds = Math.max(0, Math.floor((nowMs - updatedAtMs) / 1000));
  const ageLabel = formatElapsedTime(ageSeconds) || "just now";

  if (ageSeconds <= 60) {
    return {
      badge: "FRESH",
      toneClass: "text-tertiary",
      detail: `orders.live_pin updated ${ageLabel}.`,
    };
  }

  if (ageSeconds <= 180) {
    return {
      badge: "AGING",
      toneClass: "text-error",
      detail: `orders.live_pin updated ${ageLabel}.`,
    };
  }

  return {
    badge: "STALE",
    toneClass: "text-error",
    detail: `orders.live_pin updated ${ageLabel}. Ask customer to refresh live pin.`,
  };
}

function formatDistanceMiles(rawMiles) {
  if (!Number.isFinite(rawMiles) || rawMiles <= 0) {
    return "--";
  }
  if (rawMiles < 10) {
    return rawMiles.toFixed(2);
  }
  return rawMiles.toFixed(1);
}

function formatEtaMinutes(rawMinutes) {
  if (!Number.isFinite(rawMinutes) || rawMinutes <= 0) {
    return "--";
  }
  if (rawMinutes < 60) {
    return `${Math.round(rawMinutes)}m`;
  }
  const hours = Math.floor(rawMinutes / 60);
  const minutes = Math.round(rawMinutes % 60);
  return `${hours}h ${minutes}m`;
}

function resolveOrderTimestamp(order) {
  const candidates = [order?.created_at, order?.order_date, order?.updated_at];
  for (const candidate of candidates) {
    const parsed = new Date(candidate ?? "");
    const timestamp = parsed.getTime();
    if (Number.isFinite(timestamp) && timestamp > 0) {
      return timestamp;
    }
  }
  return 0;
}

function resolveStatusRank(statusValue) {
  const normalized = String(statusValue ?? "").toLowerCase();
  if (
    normalized.includes("delivered") ||
    normalized.includes("completed") ||
    normalized.includes("arrived")
  ) {
    return 2;
  }
  if (
    normalized.includes("assigned") ||
    normalized.includes("transit") ||
    normalized.includes("delivery") ||
    normalized.includes("navigation") ||
    normalized.includes("pickup")
  ) {
    return 1;
  }
  return 0;
}

function buildTimeline(statusValue) {
  const rank = resolveStatusRank(statusValue);
  return STATUS_STEPS.map((step, index) => {
    if (index < rank) {
      return { ...step, status: "complete" };
    }
    if (index === rank) {
      return { ...step, status: "active" };
    }
    return { ...step, status: "pending" };
  });
}

function parseOrderItems(order) {
  const parsedItems = [];

  const rawItemsJson = order?.items_json;
  if (typeof rawItemsJson === "string") {
    try {
      const jsonItems = JSON.parse(rawItemsJson);
      if (Array.isArray(jsonItems)) {
        for (const item of jsonItems) {
          const title = String(item?.title ?? item?.name ?? "").trim();
          const quantity = Math.max(1, Math.floor(toNumber(item?.quantity)));
          if (title) {
            parsedItems.push({ name: title, qty: `x${quantity}` });
          }
        }
      }
    } catch {
      // Ignore invalid json and continue to fallback parsing.
    }
  }

  if (parsedItems.length > 0) {
    return parsedItems;
  }

  const rawSummary = String(order?.order_items ?? order?.items ?? "").trim();
  if (!rawSummary) {
    return [];
  }

  return rawSummary
    .split(",")
    .map((segment) => segment.trim())
    .filter(Boolean)
    .map((segment) => {
      const match = segment.match(/^(.*)\sx(\d+)$/i);
      if (match) {
        return { name: match[1].trim(), qty: `x${match[2]}` };
      }
      return { name: segment, qty: "x1" };
    });
}

function CustomerDeskTrack({
  customerUser,
  onNavigateDashboard,
  onNavigateMenu,
  onNavigateTrack,
  onNavigateProfile,
  onNavigateSettings,
  onNavigateSupport,
  onOpenSettings,
  onGoOffline,
  onLogout,
  onCallRider,
  onNeedHelp,
}) {
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [activeOrderKey, setActiveOrderKey] = useState("");
  const [isCallModalOpen, setIsCallModalOpen] = useState(false);
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [isCancellingOrder, setIsCancellingOrder] = useState(false);
  const [cancelOrderError, setCancelOrderError] = useState("");
  const [cancelOrderNotice, setCancelOrderNotice] = useState("");
  const [supportContact, setSupportContact] = useState({
    fullName: "Admin Support",
    mobileNumber: "",
    email: "",
  });
  const [supportLoading, setSupportLoading] = useState(false);
  const [supportError, setSupportError] = useState("");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [liveClockMs, setLiveClockMs] = useState(() => Date.now());
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const tileLayerRef = useRef(null);
  const routeControlRef = useRef(null);
  const hubMarkerRef = useRef(null);
  const destinationMarkerRef = useRef(null);
  const routeDestinationKeyRef = useRef("");
  const [routeMetrics, setRouteMetrics] = useState({
    distanceMiles: null,
    etaMinutes: null,
    hasRoute: false,
    statusText: "",
    sourceKey: "",
  });

  const sideItemActions = {
    Dashboard: onNavigateDashboard,
    Menu: onNavigateMenu,
    "Active Orders": onNavigateTrack,
    Profile: onNavigateProfile,
    Settings: onNavigateSettings ?? onOpenSettings,
    Support: onNavigateSupport ?? onNeedHelp,
  };

  const customerUserId =
    customerUser?.user_id ??
    customerUser?.id ??
    customerUser?.customer_id ??
    null;
  const customerEmail = String(customerUser?.email ?? "").trim();
  const customerDisplayName =
    [customerUser?.first_name, customerUser?.last_name].filter(Boolean).join(" ").trim() ||
    customerUser?.name ||
    customerUser?.username ||
    customerEmail ||
    "Customer";

  useEffect(() => {
    const freshnessTimer = window.setInterval(() => {
      setLiveClockMs(Date.now());
    }, 10000);

    return () => {
      window.clearInterval(freshnessTimer);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadOrders = async () => {
      setOrdersLoading(true);
      setOrdersError("");

      const { orders: fetchedOrders, error } = await fetchCustomerOrders({
        customerUserId,
        customerEmail,
        limit: 25,
      });

      if (!isMounted) {
        return;
      }

      if (error) {
        setOrders([]);
        setOrdersError(error.message ?? "Unable to load your orders.");
        setOrdersLoading(false);
        return;
      }

      const normalizedOrders = (Array.isArray(fetchedOrders) ? fetchedOrders : [])
        .map((order, index) => {
          const orderId = order?.order_id ?? order?.id ?? null;
          const orderKey = String(orderId ?? order?.order_id_custom ?? `order-${index}`);
          return {
            key: orderKey,
            id: orderId,
            reference: resolveOrderReference(order, index),
            riderName: resolveRiderName(order),
            riderPhone: resolveRiderPhone(order),
            status: resolveOrderStatus(order),
            paymentStatus: resolvePaymentStatus(order),
            totalAmount: normalizeOrderAmount(
              order?.total_amount ?? 0,
            ),
            items: parseOrderItems(order),
            createdAt: resolveOrderTimestamp(order),
            raw: order,
          };
        })
        .sort((a, b) => b.createdAt - a.createdAt);

      const presentOrders = normalizedOrders.filter((order) => {
        const statusText = String(order?.status ?? "").toLowerCase();
        return !(
          statusText.includes("complete") ||
          statusText.includes("delivered") ||
          statusText.includes("cancel") ||
          statusText.includes("reject") ||
          statusText.includes("refund") ||
          statusText.includes("void") ||
          statusText.includes("fail")
        );
      });

      const latestOrderOnly = presentOrders.length > 0
        ? [presentOrders[0]]
        : normalizedOrders.length > 0
          ? [normalizedOrders[0]]
          : [];

      setOrders(latestOrderOnly);
      setActiveOrderKey((currentKey) => {
        if (latestOrderOnly.some((order) => order.key === currentKey)) {
          return currentKey;
        }
        return latestOrderOnly[0]?.key ?? "";
      });
      setOrdersLoading(false);
    };

    loadOrders();
    const refreshTimer = window.setInterval(() => {
      loadOrders();
    }, 12000);

    return () => {
      isMounted = false;
      window.clearInterval(refreshTimer);
    };
  }, [customerUserId, customerEmail]);

  useEffect(() => {
    let isMounted = true;

    const loadSupportContact = async () => {
      setSupportLoading(true);
      const { contact, error: supportContactError } = await fetchCustomerSupportContact();
      if (!isMounted) {
        return;
      }

      setSupportContact({
        fullName: String(contact?.fullName ?? "Admin Support").trim() || "Admin Support",
        mobileNumber: String(contact?.mobileNumber ?? "").trim(),
        email: String(contact?.email ?? "").trim(),
      });
      setSupportError(supportContactError?.message ? String(supportContactError.message) : "");
      setSupportLoading(false);
    };

    loadSupportContact();
    return () => {
      isMounted = false;
    };
  }, []);

  const activeOrder = useMemo(() => {
    return orders.find((order) => order.key === activeOrderKey) ?? orders[0] ?? null;
  }, [orders, activeOrderKey]);
  const activeOrderRecord = activeOrder?.raw ?? activeOrder ?? null;
  const activeRiderLiveCoordinates = useMemo(
    () => resolveRiderLiveCoordinates(activeOrderRecord),
    [activeOrderRecord],
  );
  const activeCustomerDestinationCoordinates = useMemo(
    () => resolveCustomerDestinationCoordinates(activeOrderRecord),
    [activeOrderRecord],
  );
  const activeCustomerDestinationLabel = useMemo(
    () => resolveCustomerDestinationLabel(activeOrderRecord),
    [activeOrderRecord],
  );
  const hasAssignedRiderOnActiveOrder = useMemo(
    () => hasAssignedRider(activeOrderRecord),
    [activeOrderRecord],
  );
  const riderLiveCoordinateLabel = useMemo(() => {
    if (!activeRiderLiveCoordinates) {
      return "";
    }
    const latitude = Number(activeRiderLiveCoordinates.latitude);
    const longitude = Number(activeRiderLiveCoordinates.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return "";
    }
    return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
  }, [activeRiderLiveCoordinates]);
  const customerDestinationCoordinateLabel = useMemo(() => {
    if (!activeCustomerDestinationCoordinates) {
      return "";
    }
    const latitude = Number(activeCustomerDestinationCoordinates.latitude);
    const longitude = Number(activeCustomerDestinationCoordinates.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return "";
    }
    return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
  }, [activeCustomerDestinationCoordinates]);
  const hasCustomerDestinationCoordinates = Boolean(activeCustomerDestinationCoordinates);
  const activeLivePinUpdatedAtMs = useMemo(
    () => resolveCustomerLivePinUpdatedAt(activeOrderRecord),
    [activeOrderRecord],
  );
  const livePinFreshnessMeta = useMemo(
    () =>
      buildLivePinFreshnessMeta({
        hasDestinationCoordinates: hasCustomerDestinationCoordinates,
        updatedAtMs: activeLivePinUpdatedAtMs,
        nowMs: liveClockMs,
      }),
    [hasCustomerDestinationCoordinates, activeLivePinUpdatedAtMs, liveClockMs],
  );
  const routingEnabledForActiveOrder =
    hasAssignedRiderOnActiveOrder && hasCustomerDestinationCoordinates;
  const routeDistanceLabel = useMemo(
    () => formatDistanceMiles(routeMetrics.distanceMiles),
    [routeMetrics.distanceMiles],
  );
  const routeEtaLabel = useMemo(
    () => formatEtaMinutes(routeMetrics.etaMinutes),
    [routeMetrics.etaMinutes],
  );
  const activeDestinationKey = useMemo(() => {
    const latitude = parseCoordinateValue(activeCustomerDestinationCoordinates?.latitude, -90, 90);
    const longitude = parseCoordinateValue(activeCustomerDestinationCoordinates?.longitude, -180, 180);
    if (latitude === null || longitude === null) {
      return "";
    }
    return `${latitude.toFixed(6)},${longitude.toFixed(6)}`;
  }, [activeCustomerDestinationCoordinates]);
  const hasRouteForActiveDestination =
    hasAssignedRiderOnActiveOrder &&
    Boolean(activeDestinationKey) &&
    routeMetrics.sourceKey === activeDestinationKey &&
    routeMetrics.hasRoute;
  const effectiveRouteDistanceLabel = hasRouteForActiveDestination ? routeDistanceLabel : "--";
  const effectiveRouteEtaLabel = hasRouteForActiveDestination ? routeEtaLabel : "--";
  const effectiveRouteStatusText = useMemo(() => {
    if (!activeOrder) {
      return "No active order selected.";
    }
    if (!hasAssignedRiderOnActiveOrder) {
      return "Route activates once a rider is assigned.";
    }
    if (!hasCustomerDestinationCoordinates) {
      return "Waiting for orders.live_pin from your shared live location...";
    }
    if (routeMetrics.sourceKey !== activeDestinationKey) {
      return "Calculating route from Andrei Bites Corner to orders.live_pin...";
    }
    return routeMetrics.statusText || "Calculating route...";
  }, [
    activeDestinationKey,
    activeOrder,
    hasAssignedRiderOnActiveOrder,
    hasCustomerDestinationCoordinates,
    routeMetrics.sourceKey,
    routeMetrics.statusText,
  ]);

  useEffect(() => {
    return () => {
      if (routeControlRef.current) {
        routeControlRef.current.remove();
        routeControlRef.current = null;
      }
      if (destinationMarkerRef.current) {
        destinationMarkerRef.current.remove();
        destinationMarkerRef.current = null;
      }
      if (hubMarkerRef.current) {
        hubMarkerRef.current.remove();
        hubMarkerRef.current = null;
      }
      routeDestinationKeyRef.current = "";
      tileLayerRef.current = null;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapContainerRef.current) {
      return;
    }

    let map = mapInstanceRef.current;
    if (!map) {
      map = L.map(mapContainerRef.current, {
        zoomControl: true,
        preferCanvas: true,
      }).setView([HUB_COORDINATES.latitude, HUB_COORDINATES.longitude], 15);
      mapInstanceRef.current = map;

      const primaryTileLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      });
      primaryTileLayer.on("tileerror", () => {
        if (tileLayerRef.current !== primaryTileLayer) {
          return;
        }

        try {
          map.removeLayer(primaryTileLayer);
        } catch {
          // Ignore if layer was already removed.
        }

        const fallbackTileLayer = L.tileLayer(
          "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
          {
            attribution: "&copy; OpenStreetMap contributors &copy; CARTO",
            maxZoom: 20,
          },
        );
        tileLayerRef.current = fallbackTileLayer;
        fallbackTileLayer.addTo(map);
      });

      primaryTileLayer.addTo(map);
      tileLayerRef.current = primaryTileLayer;
    }

    if (!hubMarkerRef.current) {
      hubMarkerRef.current = L.circleMarker([HUB_COORDINATES.latitude, HUB_COORDINATES.longitude], {
        radius: 7,
        color: "#a52a2a",
        weight: 2,
        fillColor: "#a52a2a",
        fillOpacity: 0.95,
      }).addTo(map);
      hubMarkerRef.current.bindPopup(`<strong>${HUB_NAME}</strong><br/>Store hub`);
    } else {
      hubMarkerRef.current.setLatLng([HUB_COORDINATES.latitude, HUB_COORDINATES.longitude]);
    }

    requestAnimationFrame(() => {
      map.invalidateSize(true);
    });
    const invalidateTimer = window.setTimeout(() => {
      map.invalidateSize(true);
    }, 180);

    const destinationLatitude = routingEnabledForActiveOrder
      ? parseCoordinateValue(activeCustomerDestinationCoordinates?.latitude, -90, 90)
      : null;
    const destinationLongitude = routingEnabledForActiveOrder
      ? parseCoordinateValue(activeCustomerDestinationCoordinates?.longitude, -180, 180)
      : null;

    if (destinationLatitude === null || destinationLongitude === null) {
      routeDestinationKeyRef.current = "";
      if (routeControlRef.current) {
        routeControlRef.current.remove();
        routeControlRef.current = null;
      }
      if (destinationMarkerRef.current) {
        destinationMarkerRef.current.remove();
        destinationMarkerRef.current = null;
      }

      map.setView([HUB_COORDINATES.latitude, HUB_COORDINATES.longitude], 15);

      return () => {
        window.clearTimeout(invalidateTimer);
      };
    }

    if (!destinationMarkerRef.current) {
      destinationMarkerRef.current = L.circleMarker([destinationLatitude, destinationLongitude], {
        radius: 7,
        color: "#16a34a",
        weight: 2,
        fillColor: "#16a34a",
        fillOpacity: 0.95,
      }).addTo(map);
    } else {
      destinationMarkerRef.current.setLatLng([destinationLatitude, destinationLongitude]);
    }

    destinationMarkerRef.current.bindPopup(
      `<strong>Customer Destination (orders.live_pin)</strong><br/>${activeCustomerDestinationLabel}`,
    );

    const fromWaypoint = L.latLng(HUB_COORDINATES.latitude, HUB_COORDINATES.longitude);
    const toWaypoint = L.latLng(destinationLatitude, destinationLongitude);
    routeDestinationKeyRef.current = `${destinationLatitude.toFixed(6)},${destinationLongitude.toFixed(6)}`;

    if (!routeControlRef.current) {
      routeControlRef.current = L.Routing.control({
        waypoints: [fromWaypoint, toWaypoint],
        router: L.Routing.osrmv1({
          serviceUrl: "https://router.project-osrm.org/route/v1",
          profile: "driving",
        }),
        addWaypoints: false,
        draggableWaypoints: false,
        routeWhileDragging: false,
        fitSelectedRoutes: false,
        show: false,
        lineOptions: {
          styles: [
            { color: "#a52a2a", opacity: 0.95, weight: 6 },
            { color: "#ffffff", opacity: 0.25, weight: 2 },
          ],
        },
        createMarker: () => null,
      }).addTo(map);

      routeControlRef.current.on("routesfound", (event) => {
        const summary = event?.routes?.[0]?.summary;
        const totalDistanceMeters = Number(summary?.totalDistance);
        const totalDurationSeconds = Number(summary?.totalTime);

        if (!Number.isFinite(totalDistanceMeters) || !Number.isFinite(totalDurationSeconds)) {
          setRouteMetrics({
            distanceMiles: null,
            etaMinutes: null,
            hasRoute: false,
            statusText: "Route summary unavailable.",
            sourceKey: routeDestinationKeyRef.current,
          });
          return;
        }

        setRouteMetrics({
          distanceMiles: totalDistanceMeters * 0.000621371,
          etaMinutes: totalDurationSeconds / 60,
          hasRoute: true,
          statusText: "Route from Andrei Bites Corner to orders.live_pin is active.",
          sourceKey: routeDestinationKeyRef.current,
        });
      });

      routeControlRef.current.on("routingerror", () => {
        setRouteMetrics({
          distanceMiles: null,
          etaMinutes: null,
          hasRoute: false,
          statusText: "Routing failed. Please refresh live location.",
          sourceKey: routeDestinationKeyRef.current,
        });
      });
    } else {
      routeControlRef.current.setWaypoints([fromWaypoint, toWaypoint]);
    }

    map.fitBounds(L.latLngBounds([fromWaypoint, toWaypoint]).pad(0.25), {
      animate: true,
      duration: 0.6,
    });

    return () => {
      window.clearTimeout(invalidateTimer);
    };
  }, [
    activeCustomerDestinationCoordinates,
    activeCustomerDestinationLabel,
    routingEnabledForActiveOrder,
  ]);

  const timelineItems = useMemo(() => buildTimeline(activeOrder?.status), [activeOrder]);

  const activeOrderStatusClass = useMemo(() => {
    const rank = resolveStatusRank(activeOrder?.status);
    if (rank >= 2) {
      return "bg-tertiary-container/30 text-tertiary";
    }
    if (rank >= 1) {
      return "bg-error-container/30 text-error";
    }
    return "bg-surface-container-highest text-on-surface-variant";
  }, [activeOrder]);

  const paymentStatusClass = useMemo(() => {
    const normalized = String(activeOrder?.paymentStatus ?? "").toLowerCase();
    if (normalized.includes("paid")) {
      return "bg-tertiary-container/30 text-tertiary";
    }
    return "bg-error-container/30 text-error";
  }, [activeOrder]);
  const canCancelActiveOrder = useMemo(() => {
    const normalizedStatus = String(activeOrder?.status ?? "").trim().toLowerCase();
    if (!normalizedStatus) {
      return false;
    }
    if (normalizedStatus.includes("assigned")) {
      return false;
    }
    return normalizedStatus.includes("pending");
  }, [activeOrder]);

  const handleSideItemClick = (label) => {
    setIsMobileSidebarOpen(false);
    sideItemActions[label]?.();
  };

  const openCallModal = () => {
    if (!activeOrder) {
      return;
    }
    setIsCallModalOpen(true);
    onCallRider?.(activeOrder.raw);
  };

  const closeCallModal = () => {
    setIsCallModalOpen(false);
  };

  const handleCancelOrder = async () => {
    if (!activeOrder?.id || isCancellingOrder) {
      return;
    }

    const shouldCancel = window.confirm(
      "Cancel this order now? This will return the ordered quantities back to inventory stock.",
    );
    if (!shouldCancel) {
      return;
    }

    setIsCancellingOrder(true);
    setCancelOrderError("");
    setCancelOrderNotice("");

    try {
      const cancelResult = await cancelCustomerPendingOrder(activeOrder.id, {
        reason: "Cancelled by customer via tracking page",
        restockInventory: true,
      });

      if (cancelResult?.error) {
        setCancelOrderError(cancelResult.error.message ?? "Unable to cancel this order right now.");
        return;
      }

      const warningMessage = String(cancelResult?.warning ?? "").trim();
      setCancelOrderNotice(
        warningMessage || "Order cancelled successfully. Inventory stock has been restocked.",
      );
      setOrders((previousOrders) => previousOrders.filter((order) => order.key !== activeOrder.key));
      setActiveOrderKey("");
      setIsCallModalOpen(false);
    } catch (error) {
      setCancelOrderError(error?.message ?? "Unable to cancel this order right now.");
    } finally {
      setIsCancellingOrder(false);
    }
  };

  const activeRiderPhone = useMemo(
    () => normalizeTextCandidate(activeOrder?.riderPhone),
    [activeOrder],
  );
  const activeRiderDialLink = useMemo(
    () => toDialablePhone(activeRiderPhone),
    [activeRiderPhone],
  );
  const hasActiveRiderCall = Boolean(activeRiderDialLink);

  return (
    <div className="customer-shell min-h-screen bg-background text-on-surface font-body selection:bg-error-container">
      {isMobileSidebarOpen ? (
        <button
          aria-label="Close sidebar"
          className="fixed inset-0 z-[1200] bg-surface-container-highest/35 lg:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
          type="button"
        />
      ) : null}

      <aside className={`fixed left-0 top-0 z-[1250] h-screen w-72 flex-col border-r border-outline-variant bg-surface py-8 shadow-[24px_0_48px_rgba(0,0,0,0.08)] ${isMobileSidebarOpen ? "flex" : "hidden"} lg:flex`}>
        <div className="mb-12 px-8">
          <h1 className="font-headline text-2xl font-black tracking-tighter text-error italic">ANDREI BITES</h1>
          <p className="font-headline mt-1 text-[10px] font-bold tracking-[0.2em] text-on-surface-variant">CORNER</p>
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

        <div className="mt-auto px-4">
          <button
            className="mb-6 w-full rounded-lg bg-error py-4 font-label text-sm font-bold tracking-widest text-on-primary uppercase transition-all hover:bg-error/90 active:scale-95"
            onClick={() => setIsSupportModalOpen(true)}
            type="button"
          >
            Customer Support
          </button>
          <button
            className="flex items-center gap-4 px-6 py-4 font-body text-on-surface-variant transition-all duration-300 hover:text-error"
            onClick={() => onLogout?.()}
            type="button"
          >
            <span className="material-symbols-outlined">logout</span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <header className="fixed right-0 top-0 z-40 flex h-20 w-full items-center justify-between border-b border-outline-variant/50 bg-surface/95 px-4 py-4 backdrop-blur-xl sm:px-6 lg:w-[calc(100%-18rem)] lg:px-10">
        <div className="flex items-center gap-8">
          <button
            className="flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-low px-4 py-2 font-headline text-xs font-black tracking-widest text-on-surface uppercase transition hover:bg-surface-container lg:hidden"
            onClick={() => setIsMobileSidebarOpen((prev) => !prev)}
            type="button"
          >
            <span className="material-symbols-outlined text-lg">menu</span>
           </button>
           <span className="font-headline text-xs font-black tracking-[0.22em] text-error uppercase sm:text-sm">Active Orders</span>
          
        </div>

      
      </header>

      <main className="flex min-h-[calc(100vh-5rem)] flex-col overflow-hidden pt-20 lg:h-screen lg:flex-row lg:pl-72">
        <section className="relative h-[42vh] min-h-[280px] flex-shrink-0 flex-grow bg-surface-container-lowest lg:h-full">
          <div className="absolute inset-0">
            <div ref={mapContainerRef} className="h-full w-full" />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-surface-container-high/30 via-transparent to-surface-container-high/40" />

          <div className="absolute right-8 top-8 hidden sm:block">
            <div className="rounded-xl border border-outline-variant/40 bg-surface/95 px-4 py-3 shadow-2xl">
              <p className="font-headline text-[10px] font-bold tracking-[0.2em] text-on-surface-variant uppercase">
                Delivery Route
              </p>
              <p
                className={`mt-1 text-xs font-bold uppercase ${
                  hasRouteForActiveDestination
                    ? "text-tertiary"
                    : hasAssignedRiderOnActiveOrder && hasCustomerDestinationCoordinates
                      ? "text-error"
                      : hasAssignedRiderOnActiveOrder
                        ? "text-on-surface"
                        : "text-on-surface-variant"
                }`}
              >
                {hasRouteForActiveDestination
                  ? "Live Route"
                  : !hasAssignedRiderOnActiveOrder
                    ? "Awaiting Rider"
                    : hasCustomerDestinationCoordinates
                      ? "Routing"
                      : "Waiting Pin"}
              </p>
              <p className="mt-1 max-w-[220px] text-[10px] text-on-surface-variant">{effectiveRouteStatusText}</p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[9px] font-bold tracking-widest text-on-surface-variant uppercase">Distance</p>
                  <p className="text-xs font-bold text-on-surface">{effectiveRouteDistanceLabel} mi</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold tracking-widest text-on-surface-variant uppercase">ETA</p>
                  <p className="text-xs font-bold text-on-surface">{effectiveRouteEtaLabel}</p>
                </div>
              </div>
              <p className="mt-2 text-[9px] font-bold tracking-widest text-on-surface-variant uppercase">
                {hasAssignedRiderOnActiveOrder ? "Rider Assigned" : "Waiting For Rider Assignment"}
              </p>
              <div className="mt-2 rounded-md border border-outline-variant/30 bg-surface-container-low px-2 py-2">
                <p className={`text-[9px] font-bold tracking-widest uppercase ${livePinFreshnessMeta.toneClass}`}>
                  Live Pin {livePinFreshnessMeta.badge}
                </p>
                <p className="mt-1 text-[10px] text-on-surface-variant">{livePinFreshnessMeta.detail}</p>
              </div>
            </div>
          </div>

          <div className="absolute left-8 top-8 hidden sm:block">
            <div className="rounded-xl border border-outline-variant/40 bg-surface/95 p-6 shadow-2xl">
              <p className="mb-2 font-headline text-xs tracking-[0.2em] text-on-surface-variant uppercase">Current Status</p>
              <h2 className="font-headline text-3xl font-black leading-none text-on-surface italic">
                {activeOrder ? String(activeOrder.status).toUpperCase() : "NO ORDER"}
              </h2>
              <p className="mt-3 hidden text-[10px] font-bold tracking-[0.2em] text-on-surface-variant uppercase sm:block">Destination</p>
              <p className="mt-1 hidden max-w-[280px] truncate text-xs text-on-surface sm:block">
                {hasCustomerDestinationCoordinates
                  ? customerDestinationCoordinateLabel
                  : activeCustomerDestinationLabel}
              </p>
              <p className="mt-2 hidden text-[10px] text-on-surface-variant sm:block">
                {hasAssignedRiderOnActiveOrder
                  ? "Route is linked to assigned rider dispatch."
                  : "Route preview is locked until rider assignment."}
              </p>
            </div>
          </div>

          {hasAssignedRiderOnActiveOrder ? (
            <div className="absolute bottom-8 left-8 hidden sm:block">
              <div className="rounded-xl border border-outline-variant/40 bg-surface/95 px-4 py-3 shadow-2xl">
                <p className="text-[10px] font-bold tracking-[0.2em] text-on-surface-variant uppercase">
                  Route Flow
                </p>
                <p className="mt-1 text-xs font-bold text-on-surface">{HUB_NAME}</p>
                <p className="text-[10px] text-on-surface">to orders.live_pin destination</p>
                <p className="mt-2 text-[10px] text-on-surface-variant">
                  Rider GPS: {riderLiveCoordinateLabel || "Waiting for rider live coordinates"}
                </p>
              </div>
            </div>
          ) : null}
        </section>

        <aside className="z-10 h-[58vh] w-full overflow-y-auto border-t border-outline-variant/30 bg-surface lg:h-full lg:w-[520px] lg:border-l lg:border-t-0">
          <div className="space-y-6 p-4 sm:p-6 lg:space-y-8 lg:p-8">
            {ordersLoading ? (
              <div className="rounded-xl border border-outline-variant/10 bg-surface-container-high p-6 text-sm text-on-surface-variant">
                Loading your orders...
              </div>
            ) : null}

            {ordersError ? (
              <div className="rounded-xl border border-error/30 bg-error-container/20 p-4 text-sm text-error">
                {ordersError}
              </div>
            ) : null}

            {!ordersLoading && !ordersError && orders.length === 0 ? (
              <div className="rounded-xl border border-outline-variant/10 bg-surface-container-high p-6 text-sm text-on-surface-variant">
                No orders found for this customer yet.
              </div>
            ) : null}

            {activeOrder ? (
              <>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="mb-1 font-headline text-xs font-bold tracking-widest text-error uppercase">Live Tracking</p>
                    <h1 className="font-headline text-3xl font-black tracking-tighter text-on-surface uppercase">
                      Order {activeOrder.reference}
                    </h1>
                    <p className="mt-1 font-light text-on-surface-variant">Customer: {customerDisplayName}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-headline text-2xl font-bold text-on-surface">{formatMoney(activeOrder.totalAmount)}</p>
                    <span className={`rounded px-2 py-1 font-headline text-[10px] tracking-widest uppercase ${paymentStatusClass}`}>
                      {activeOrder.paymentStatus}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-outline-variant/10 bg-surface-container-high p-3">
                    <p className="text-[10px] tracking-[0.2em] text-on-surface-variant uppercase">Order ID Custom</p>
                    <p className="mt-1 text-sm font-bold text-on-surface">{activeOrder.reference}</p>
                  </div>
                  <div className="rounded-xl border border-outline-variant/10 bg-surface-container-high p-3">
                    <p className="text-[10px] tracking-[0.2em] text-on-surface-variant uppercase">Rider</p>
                    <p className="mt-1 text-sm font-bold text-on-surface">{activeOrder.riderName}</p>
                  </div>
                  <div className="rounded-xl border border-outline-variant/10 bg-surface-container-high p-3">
                    <p className="text-[10px] tracking-[0.2em] text-on-surface-variant uppercase">Order Status</p>
                    <span className={`mt-1 inline-flex rounded px-2 py-1 text-[10px] font-bold tracking-widest uppercase ${activeOrderStatusClass}`}>
                      {activeOrder.status}
                    </span>
                  </div>
                  <div className="rounded-xl border border-outline-variant/10 bg-surface-container-high p-3">
                    <p className="text-[10px] tracking-[0.2em] text-on-surface-variant uppercase">Payment Status</p>
                    <span className={`mt-1 inline-flex rounded px-2 py-1 text-[10px] font-bold tracking-widest uppercase ${paymentStatusClass}`}>
                      {activeOrder.paymentStatus}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="font-headline text-xs font-bold tracking-[0.2em] text-on-surface-variant uppercase">Your Orders</h4>
                  <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
                    {orders.map((order) => (
                      <button
                        key={order.key}
                        className={`w-full rounded-xl border p-3 text-left transition-all ${
                          order.key === activeOrder.key
                            ? "border-error bg-error/10 ring-1 ring-error/30"
                            : "border-outline-variant/10 bg-surface-container-high hover:border-outline-variant/30"
                        }`}
                        onClick={() => setActiveOrderKey(order.key)}
                        type="button"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-headline text-xs font-bold tracking-widest text-on-surface uppercase">{order.reference}</p>
                          <p className="text-xs font-semibold text-error">{formatMoney(order.totalAmount)}</p>
                        </div>
                        <p className="mt-1 text-[11px] text-on-surface-variant">
                          Rider: {order.riderName} | Status: {order.status}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-6">
                  {timelineItems.map((item) => (
                    <div key={item.title} className={`flex gap-4 ${item.status === "pending" ? "opacity-35" : ""}`}>
                      <div className="flex flex-col items-center">
                        {item.status === "active" ? (
                          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-error shadow-lg">
                            <span className="material-symbols-outlined text-[14px] text-on-surface" style={{ fontVariationSettings: '"FILL" 1' }}>
                              local_shipping
                            </span>
                          </div>
                        ) : (
                          <div
                            className={
                              item.status === "complete"
                                ? "h-2 w-2 rounded-full bg-error ring-4 ring-error/20"
                                : "h-2 w-2 rounded-full bg-surface-container-highest"
                            }
                          />
                        )}
                        {item.status !== "pending" ? (
                          <div className={`h-12 w-0.5 ${item.status === "complete" ? "bg-error-fixed-dim" : "bg-surface-container-highest"}`} />
                        ) : null}
                      </div>
                      <div>
                        <p className={`font-headline text-sm font-bold tracking-tight uppercase ${item.status === "active" ? "text-error" : "text-on-surface"}`}>
                          {item.title}
                        </p>
                        <p className="text-xs text-on-surface-variant">{item.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="group relative overflow-hidden rounded-xl border border-outline-variant/40 bg-surface-container-low p-6 transition-transform duration-300 hover:translate-x-1">
                  <div className="absolute left-0 top-0 h-full w-1 bg-error" />
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="font-headline text-lg font-bold tracking-tight text-on-surface uppercase">{activeOrder.riderName}</h3>
                      <p className="mt-1 text-xs font-light tracking-widest text-on-surface-variant uppercase">Assigned Rider</p>
                    </div>
                    <div className="flex items-center gap-1 rounded bg-surface px-2 py-1 text-xs font-bold text-error">
                      <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: '"FILL" 1' }}>
                        verified
                      </span>
                      LIVE
                    </div>
                  </div>
                  <div className="mt-6 grid grid-cols-1 gap-3">
                    <button
                      className="group flex items-center justify-center gap-2 rounded-lg bg-error py-3 text-on-primary transition-colors hover:bg-error/90"
                      onClick={openCallModal}
                      type="button"
                    >
                      <span className="material-symbols-outlined text-sm">call</span>
                      <span className="font-headline text-xs font-bold tracking-widest uppercase">Call</span>
                    </button>
                    {canCancelActiveOrder ? (
                      <>
                        <button
                          className="group flex items-center justify-center gap-2 rounded-lg border border-error/50 bg-error py-3 text-on-primary shadow-lg shadow-error/20 transition-all hover:bg-error/90 disabled:cursor-not-allowed disabled:opacity-60"
                          disabled={isCancellingOrder || !activeOrder?.id}
                          onClick={handleCancelOrder}
                          type="button"
                        >
                          <span className="material-symbols-outlined text-sm">cancel</span>
                          <span className="font-headline text-xs font-bold tracking-widest uppercase">
                            {isCancellingOrder ? "Cancelling..." : "Cancel Order"}
                          </span>
                        </button>
                        {cancelOrderError ? (
                          <p className="rounded-lg border border-error/40 bg-error-container/20 px-3 py-2 text-center text-[11px] font-semibold text-error">
                            {cancelOrderError}
                          </p>
                        ) : null}
                        {cancelOrderNotice ? (
                          <p className="rounded-lg border border-tertiary/40 bg-tertiary-container/20 px-3 py-2 text-center text-[11px] font-semibold text-tertiary">
                            {cancelOrderNotice}
                          </p>
                        ) : null}
                      </>
                    ) : null}
                  </div>
                </div>

               
              </>
            ) : null}

            <div className="pt-2">
              
              <p className="mt-4 text-center text-[10px] tracking-widest text-on-surface-variant opacity-50 uppercase">Operational Excellence by CINIFIX Systems</p>
            </div>
          </div>
        </aside>
      </main>

      {activeOrder ? (
        <div className="fixed bottom-4 left-4 right-4 z-[66] lg:hidden">
          <div className="rounded-2xl border border-outline-variant/50 bg-surface/95 p-4 shadow-2xl backdrop-blur">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] font-bold tracking-[0.2em] text-on-surface-variant uppercase">
                  Assigned Rider
                </p>
                <p className="mt-1 truncate text-sm font-bold text-on-surface">
                  {activeOrder.riderName}
                </p>
                <p className="mt-1 truncate text-[11px] text-on-surface-variant">
                  {activeRiderPhone || "Phone not available yet."}
                </p>
              </div>
              {hasActiveRiderCall ? (
                <a
                  className="inline-flex items-center justify-center rounded-xl bg-error px-4 py-3 text-[11px] font-black tracking-widest text-on-primary uppercase shadow-lg"
                  href={`tel:${activeRiderDialLink}`}
                >
                  Live Call Rider
                </a>
              ) : (
                <button
                  className="inline-flex items-center justify-center rounded-xl border border-outline-variant/30 bg-surface-container-low px-4 py-3 text-[11px] font-black tracking-widest text-on-surface-variant uppercase"
                  onClick={openCallModal}
                  type="button"
                >
                  View Contact
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}

      <CustomerSupportModal
        errorMessage={supportError}
        isOpen={isSupportModalOpen}
        loading={supportLoading}
        onClose={() => setIsSupportModalOpen(false)}
        supportContact={supportContact}
      />

      {isCallModalOpen ? (
        <div
          className="fixed inset-0 z-[1400] flex items-center justify-center bg-surface-container-highest/35 p-4 backdrop-blur-[1px]"
          onClick={closeCallModal}
        >
          <div
            className="relative w-full max-w-md rounded-2xl border border-outline-variant/50 bg-surface p-6 shadow-2xl md:max-w-lg"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              aria-label="Close call modal"
              className="absolute right-4 top-4 rounded-full p-2 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
              onClick={closeCallModal}
              type="button"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
            <div className="mb-4">
              <h3 className="font-headline text-xl font-black tracking-tight text-on-surface uppercase">Call Rider</h3>
              <p className="mt-1 text-xs tracking-widest text-on-surface-variant uppercase">
                Order {activeOrder?.reference ?? "-"}
              </p>
            </div>

            <div className="space-y-3">
              <div className="rounded-xl border border-outline-variant/15 bg-surface-container-low p-4">
                <p className="text-[10px] tracking-[0.2em] text-on-surface-variant uppercase">Rider Name</p>
                <p className="mt-1 text-sm font-bold text-on-surface">{activeOrder?.riderName ?? "Waiting for rider assignment"}</p>
              </div>

              <div className="rounded-xl border border-outline-variant/15 bg-surface-container-low p-4">
                <p className="text-[10px] tracking-[0.2em] text-on-surface-variant uppercase">Phone Number</p>
                <p className="mt-1 text-sm font-bold text-on-surface">{activeRiderPhone || "Phone not available yet."}</p>
              </div>
            </div>

            {!activeRiderDialLink ? (
              <p className="mt-4 rounded-lg border border-error/40 bg-error-container/20 px-3 py-2 text-xs text-error">
                Rider phone is not available yet. Please wait for assignment details.
              </p>
            ) : null}

            <div className="mt-5 flex justify-end gap-3">
              <button
                className="rounded-lg border border-outline-variant/30 px-4 py-2 text-sm font-semibold text-on-surface-variant transition-colors hover:bg-surface-container"
                onClick={closeCallModal}
                type="button"
              >
                Close
              </button>
              {activeRiderDialLink ? (
                <a
                  className="rounded-lg bg-error px-5 py-2 text-sm font-black tracking-widest text-on-primary uppercase transition-opacity hover:opacity-90"
                  href={`tel:${activeRiderDialLink}`}
                >
                  Call Now
                </a>
              ) : (
                <button
                  className="rounded-lg bg-surface-container-lowest px-5 py-2 text-sm font-black tracking-widest text-on-surface-variant uppercase opacity-70"
                  disabled
                  type="button"
                >
                  No Phone
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}

   
    </div>
  );
}

export default CustomerDeskTrack;


