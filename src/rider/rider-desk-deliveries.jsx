import { useState, useEffect, useRef, useCallback } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-routing-machine";
import "leaflet-routing-machine/dist/leaflet-routing-machine.css";
import "./rider.css";
import officialLogo from "../assets/OFFICAL-LOGO.png";
import RiderLiveOrderNotifications from "./rider-live-order-notifications.jsx";
import { resolveRiderProfileImageUrl } from "./rider-profile.js";
import {
  fetchMenuItemsFromSupabaseTable,
  fetchRiderAssignedOrders,
  markRiderDeliveryCompleted,
  markRiderNavigationStarted,
  markRiderOrderReadyForPickup,
  markRiderOrderDeclined,
  updateRiderLiveLocation,
  saveDeliverySubtotalToOrder,
  saveDeliveryProofToOrderItems,
  submitRiderDelayNote,
} from "../createClient.js";

const normalizeOrderAmount = (rawAmount) => {
  const parsedAmount = Number(rawAmount);

  if (!Number.isFinite(parsedAmount)) {
    return 0;
  }

  return parsedAmount;
};

const parseCurrencyInput = (rawValue) => {
  const normalized = String(rawValue ?? "").replace(/[^\d.]/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
};

const formatCurrencyAmount = (rawAmount) => `PHP ${normalizeOrderAmount(rawAmount).toFixed(2)}`;
const PROOF_IMAGE_MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const PROOF_IMAGE_MAX_DIMENSION = 1400;
const PROOF_IMAGE_JPEG_QUALITY = 0.82;
const PROOF_IMAGE_OUTPUT_MIME = "image/jpeg";
const DELIVERY_COMPLETE_MODAL_DELAY_MS = 2000;

const loadImageElementFromDataUrl = (dataUrl) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Unable to read image."));
    image.src = dataUrl;
  });

const normalizeProofImageDataUrl = async (rawDataUrl) => {
  const trimmedDataUrl = String(rawDataUrl ?? "").trim();
  if (!trimmedDataUrl.startsWith("data:image/")) {
    throw new Error("Invalid proof image format.");
  }

  const image = await loadImageElementFromDataUrl(trimmedDataUrl);
  const maxSourceDimension = Math.max(image.width, image.height);
  const resizeRatio =
    maxSourceDimension > PROOF_IMAGE_MAX_DIMENSION
      ? PROOF_IMAGE_MAX_DIMENSION / maxSourceDimension
      : 1;
  const targetWidth = Math.max(1, Math.round(image.width * resizeRatio));
  const targetHeight = Math.max(1, Math.round(image.height * resizeRatio));
  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Unable to process proof image.");
  }

  context.drawImage(image, 0, 0, targetWidth, targetHeight);
  return canvas.toDataURL(PROOF_IMAGE_OUTPUT_MIME, PROOF_IMAGE_JPEG_QUALITY);
};

const readFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(new Error("Unable to read selected image."));
    reader.readAsDataURL(file);
  });

const waitForDuration = (durationMs) =>
  new Promise((resolve) => {
    setTimeout(resolve, Math.max(0, durationMs));
  });

const readFirstText = (...candidates) => {
  for (const candidate of candidates) {
    if (typeof candidate === "string") {
      const trimmed = candidate.trim();
      if (trimmed) {
        return trimmed;
      }
      continue;
    }

    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      return String(candidate);
    }
  }

  return "";
};

const SHOP_LAT = 7.945463;
const SHOP_LNG = 125.247645;
const SHOP_NAME = "Andrei Bites Corner";
const SHOP_DESTINATION = `${SHOP_LAT},${SHOP_LNG}`;
const MISSING_DESTINATION_MESSAGE = "Customer address missing. Please contact admin logistics.";
const INVALID_LOCATION_TEXT_PATTERN = /^(?:undefined|null|nan|n\/a|na)(?:\s*,\s*(?:undefined|null|nan|n\/a|na))?$/i;

const buildShopMapEmbedUrl = (latitude, longitude) => {
  const mapLatitude = Number(latitude);
  const mapLongitude = Number(longitude);
  if (!Number.isFinite(mapLatitude) || !Number.isFinite(mapLongitude)) {
    return "";
  }

  const delta = 0.006;
  const left = (mapLongitude - delta).toFixed(6);
  const right = (mapLongitude + delta).toFixed(6);
  const top = (mapLatitude + delta).toFixed(6);
  const bottom = (mapLatitude - delta).toFixed(6);
  const marker = `${mapLatitude.toFixed(6)}%2C${mapLongitude.toFixed(6)}`;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${left}%2C${bottom}%2C${right}%2C${top}&layer=mapnik&marker=${marker}`;
};

const ADDRESS_FIELD_CANDIDATES = [
  "live_pin",
  "delivery_address",
  "order_address",
  "location",
  "customer_address",
  "address",
  "street_address",
  "shipping_address",
  "dropoff_address",
  "destination_address",
  "full_address",
  "current_location",
  "city",
];
const RELATIONSHIP_CANDIDATES = [
  "customer",
  "customers",
  "user",
  "users",
  "profile",
  "profiles",
  "Customer",
  "Users",
  "Profile",
];
const DELIVERY_ADDRESS_FIELD_CANDIDATES = [
  "delivery_address",
  "order_address",
  "customer_address",
  "address",
  "shipping_address",
  "dropoff_address",
  "destination_address",
  "full_address",
];
const LIVE_PIN_FIELD_CANDIDATES = [
  "live_pin",
  "livePin",
  "customer_live_pin",
  "customer_live_location",
  "customer_current_location",
  "customer_location",
  "current_location",
  "pin_location",
];

const COORDINATE_LATITUDE_FIELDS = [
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
  "lat",
  "latitude",
];
const COORDINATE_LONGITUDE_FIELDS = [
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
  "lng",
  "lon",
  "longitude",
  "long",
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

const normalizeLocationText = (value) => {
  const text = String(value ?? "").trim();
  if (!text) {
    return "";
  }

  if (INVALID_LOCATION_TEXT_PATTERN.test(text)) {
    return "";
  }

  return text;
};

const collectRelatedRecords = (order) =>
  RELATIONSHIP_CANDIDATES.flatMap((relationshipKey) => {
    const value = order?.[relationshipKey];
    if (Array.isArray(value)) {
      return value.filter((record) => record && typeof record === "object");
    }

    return value && typeof value === "object" ? [value] : [];
  });

const resolveOrderAddressText = (order, fallback = "Customer Destination") => {
  const primaryOrderAddress = normalizeLocationText(order?.address);
  if (primaryOrderAddress) {
    return primaryOrderAddress;
  }

  const relatedRecords = collectRelatedRecords(order);
  const directCandidates = ADDRESS_FIELD_CANDIDATES.map((fieldName) => order?.[fieldName]);
  const relatedCandidates = relatedRecords.flatMap((record) =>
    ADDRESS_FIELD_CANDIDATES.map((fieldName) => record?.[fieldName]),
  );
  const candidates = [...directCandidates, ...relatedCandidates];

  const resolved = candidates
    .map((value) => normalizeLocationText(value))
    .find((value) => value.length > 0);

  return resolved || fallback;
};

const parseCoordinateValue = (value, min, max) => {
  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    return null;
  }

  if (parsed < min || parsed > max) {
    return null;
  }

  return parsed;
};

const extractCoordinatesFromText = (value) => {
  const text = normalizeLocationText(value);
  if (!text) {
    return null;
  }
  const match = text.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);

  if (!match) {
    return null;
  }

  const latitude = parseCoordinateValue(match[1], -90, 90);
  const longitude = parseCoordinateValue(match[2], -180, 180);

  if (latitude === null || longitude === null) {
    return null;
  }

  return { latitude, longitude };
};

const resolvePreferredFieldText = (order, fieldCandidates) => {
  const relatedRecords = collectRelatedRecords(order);
  const directCandidates = fieldCandidates.map((fieldName) => order?.[fieldName]);
  const relatedCandidates = relatedRecords.flatMap((record) =>
    fieldCandidates.map((fieldName) => record?.[fieldName]),
  );
  const candidates = [...directCandidates, ...relatedCandidates];

  return (
    candidates
      .map((value) => normalizeLocationText(value))
      .find((value) => value.length > 0) || ""
  );
};

const parseCoordinatesFromLivePin = (value) => {
  const livePinText = normalizeLocationText(value);
  if (!livePinText) {
    return null;
  }

  const fromPlainText = extractCoordinatesFromText(livePinText);
  if (fromPlainText) {
    return fromPlainText;
  }

  if (livePinText.startsWith("{") && livePinText.endsWith("}")) {
    try {
      const parsedValue = JSON.parse(livePinText);
      const latitude =
        parseCoordinateValue(parsedValue?.latitude, -90, 90) ??
        parseCoordinateValue(parsedValue?.lat, -90, 90);
      const longitude =
        parseCoordinateValue(parsedValue?.longitude, -180, 180) ??
        parseCoordinateValue(parsedValue?.lng, -180, 180) ??
        parseCoordinateValue(parsedValue?.lon, -180, 180);

      if (latitude !== null && longitude !== null) {
        return { latitude, longitude };
      }
    } catch {
      // Ignore malformed JSON and continue with other parsers.
    }
  }

  return null;
};

const resolveRiderLiveCoordinates = (order) => {
  const relatedRecords = collectRelatedRecords(order);
  const latitudeCandidates = [
    ...RIDER_LIVE_LATITUDE_FIELDS.map((fieldName) => order?.[fieldName]),
    ...relatedRecords.flatMap((record) =>
      RIDER_LIVE_LATITUDE_FIELDS.map((fieldName) => record?.[fieldName]),
    ),
  ];
  const longitudeCandidates = [
    ...RIDER_LIVE_LONGITUDE_FIELDS.map((fieldName) => order?.[fieldName]),
    ...relatedRecords.flatMap((record) =>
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
    return {
      latitude,
      longitude,
    };
  }

  const livePinCandidates = [
    ...RIDER_LIVE_PIN_FIELD_CANDIDATES.map((fieldName) => order?.[fieldName]),
    ...relatedRecords.flatMap((record) =>
      RIDER_LIVE_PIN_FIELD_CANDIDATES.map((fieldName) => record?.[fieldName]),
    ),
  ];

  return livePinCandidates
    .map((value) => parseCoordinatesFromLivePin(value))
    .find((value) => value !== null) ?? null;
};

const resolveCustomerDestination = (order) => {
  const preferredDeliveryAddress = resolvePreferredFieldText(order, DELIVERY_ADDRESS_FIELD_CANDIDATES);
  const preferredLivePin = resolvePreferredFieldText(order, LIVE_PIN_FIELD_CANDIDATES);
  const livePinCoordinates = parseCoordinatesFromLivePin(preferredLivePin);
  const destinationLabel = preferredDeliveryAddress || preferredLivePin || "Customer Destination";

  if (livePinCoordinates) {
    return {
      destination: `${livePinCoordinates.latitude},${livePinCoordinates.longitude}`,
      label: destinationLabel,
    };
  }

  const relatedRecords = collectRelatedRecords(order);
  const latitudeCandidates = [
    ...COORDINATE_LATITUDE_FIELDS.map((fieldName) => order?.[fieldName]),
    ...relatedRecords.flatMap((record) =>
      COORDINATE_LATITUDE_FIELDS.map((fieldName) => record?.[fieldName]),
    ),
  ];
  const longitudeCandidates = [
    ...COORDINATE_LONGITUDE_FIELDS.map((fieldName) => order?.[fieldName]),
    ...relatedRecords.flatMap((record) =>
      COORDINATE_LONGITUDE_FIELDS.map((fieldName) => record?.[fieldName]),
    ),
  ];

  const latitude = latitudeCandidates
    .map((value) => parseCoordinateValue(value, -90, 90))
    .find((value) => value !== null);
  const longitude = longitudeCandidates
    .map((value) => parseCoordinateValue(value, -180, 180))
    .find((value) => value !== null);

  const address = preferredDeliveryAddress || resolveOrderAddressText(order, "");

  if (latitude !== null && longitude !== null) {
    return {
      destination: `${latitude},${longitude}`,
      label: destinationLabel,
    };
  }

  const textCoordinates = extractCoordinatesFromText(address);
  if (textCoordinates) {
    return {
      destination: `${textCoordinates.latitude},${textCoordinates.longitude}`,
      label: destinationLabel,
    };
  }

  return {
    destination: normalizeLocationText(address || preferredLivePin),
    label: destinationLabel,
  };
};

const resolveCustomerDestinationCoordinates = (order) => {
  const resolvedDestination = resolveCustomerDestination(order);
  const fromResolvedDestination = extractCoordinatesFromText(resolvedDestination.destination);
  if (fromResolvedDestination) {
    return fromResolvedDestination;
  }

  const relatedRecords = collectRelatedRecords(order);
  const livePinCandidates = [
    ...LIVE_PIN_FIELD_CANDIDATES.map((fieldName) => order?.[fieldName]),
    ...relatedRecords.flatMap((record) =>
      LIVE_PIN_FIELD_CANDIDATES.map((fieldName) => record?.[fieldName]),
    ),
  ];
  const livePinCoordinates = livePinCandidates
    .map((value) => parseCoordinatesFromLivePin(value))
    .find((value) => value !== null);

  if (livePinCoordinates) {
    return livePinCoordinates;
  }

  const latitudeCandidates = [
    ...COORDINATE_LATITUDE_FIELDS.map((fieldName) => order?.[fieldName]),
    ...relatedRecords.flatMap((record) =>
      COORDINATE_LATITUDE_FIELDS.map((fieldName) => record?.[fieldName]),
    ),
  ];
  const longitudeCandidates = [
    ...COORDINATE_LONGITUDE_FIELDS.map((fieldName) => order?.[fieldName]),
    ...relatedRecords.flatMap((record) =>
      COORDINATE_LONGITUDE_FIELDS.map((fieldName) => record?.[fieldName]),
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

  return null;
};

const formatMiles = (rawMiles) => {
  if (!Number.isFinite(rawMiles) || rawMiles <= 0) {
    return "--";
  }
  if (rawMiles < 10) {
    return rawMiles.toFixed(2);
  }
  return rawMiles.toFixed(1);
};

const formatMinutes = (rawMinutes) => {
  if (!Number.isFinite(rawMinutes) || rawMinutes <= 0) {
    return "--";
  }
  if (rawMinutes < 60) {
    return `${Math.round(rawMinutes)}`;
  }

  const hours = Math.floor(rawMinutes / 60);
  const minutes = Math.round(rawMinutes % 60);
  return `${hours}h ${minutes}m`;
};

const formatMph = (rawMph) => {
  if (!Number.isFinite(rawMph) || rawMph <= 0) {
    return "--";
  }
  return `${Math.round(rawMph)}`;
};

const safeCompute = (compute, fallbackValue) => {
  try {
    return compute();
  } catch (error) {
    console.error("Rider safeCompute fallback:", error);
    return fallbackValue;
  }
};

const hasResolvableDestination = (order) =>
  Boolean(normalizeLocationText(resolveCustomerDestination(order)?.destination).length);

const normalizeStatusText = (value) => String(value ?? "").trim().toLowerCase();

const isOrderInDeliveryPhase = (order) => {
  const riderStatus = normalizeStatusText(order?.rider_status);
  const orderStatus = normalizeStatusText(order?.status ?? order?.order_status);

  return (
    riderStatus.includes("navigation_started") ||
    orderStatus.includes("in_transit") ||
    orderStatus.includes("in transit") ||
    orderStatus.includes("delivering")
  );
};

const resolveNavigationStepForOrder = (order) =>
  isOrderInDeliveryPhase(order) ? "delivery" : "pickup";

const resolveOrderAddressForDisplay = (order, fallback = "Address not specified") => {
  const destinationDetails = resolveCustomerDestination(order);
  const destinationLabel = normalizeLocationText(destinationDetails.label);

  if (destinationLabel) {
    return destinationLabel;
  }

  const destinationText = normalizeLocationText(destinationDetails.destination);
  return destinationText || fallback;
};

const buildGoogleMapsDirectionsUrl = ({ destination, origin = "" }) => {
  const params = new URLSearchParams({
    api: "1",
    destination,
    travelmode: "driving",
  });

  if (normalizeLocationText(origin)) {
    params.set("origin", origin);
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
};

const resolveMenuItemNameFromRow = (menuRow) =>
  readFirstText(
    menuRow?.item_name,
    menuRow?.itemName,
    menuRow?.menu_name,
    menuRow?.menuName,
    menuRow?.product_name,
    menuRow?.productName,
    menuRow?.title,
    menuRow?.name,
    menuRow?.label,
    menuRow?.Product?.name,
    menuRow?.product?.name,
    menuRow?.products?.name,
    menuRow?.Products?.name,
    menuRow?.item?.name,
    menuRow?.Item?.name,
    menuRow?.menu?.name,
    menuRow?.Menu?.name,
  );

const resolveMenuItemIdFromRow = (menuRow) => {
  const idCandidates = [
    menuRow?.menu_id,
    menuRow?.id,
    menuRow?.menuId,
    menuRow?.product_id,
    menuRow?.item_id,
    menuRow?.productId,
    menuRow?.itemId,
    menuRow?.Product?.menu_id,
    menuRow?.Product?.id,
    menuRow?.product?.menu_id,
    menuRow?.product?.id,
    menuRow?.products?.menu_id,
    menuRow?.products?.id,
    menuRow?.Products?.menu_id,
    menuRow?.Products?.id,
    menuRow?.item?.id,
    menuRow?.Item?.id,
    menuRow?.menu?.id,
    menuRow?.Menu?.id,
  ];
  for (const candidate of idCandidates) {
    const parsed = Number(candidate);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return null;
};

const toMenuIdList = (value) => {
  if (Array.isArray(value)) {
    return value.flatMap((entry) => toMenuIdList(entry));
  }
  if (typeof value === "number") {
    return Number.isFinite(value) && value > 0 ? [Math.floor(value)] : [];
  }
  if (typeof value !== "string") {
    return [];
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return [];
  }
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    try {
      return toMenuIdList(JSON.parse(trimmed));
    } catch {
      return [];
    }
  }
  return trimmed
    .split(",")
    .map((entry) => Number(entry.trim()))
    .filter((entry) => Number.isFinite(entry) && entry > 0)
    .map((entry) => Math.floor(entry));
};

const parseItemsJsonText = (value) => {
  if (typeof value !== "string" || !value.trim()) {
    return [];
  }

  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    if (parsed && typeof parsed === "object") {
      return [parsed];
    }
    return [];
  } catch {
    return [];
  }
};

const resolveItemsTextForRiderCard = (order, menuNameById = new Map()) => {
  const directItemsText = readFirstText(
    order?.items,
    order?.order_items,
    order?.menu_names,
    order?.menu_name,
    order?.item_names,
    order?.item_name,
    order?.product_name,
  );
  if (directItemsText) {
    return directItemsText;
  }

  if (Array.isArray(order?.items) && order.items.length > 0) {
    return order.items.map((entry) => entry?.title || entry?.name || entry?.menu_name || "Item").join(", ");
  }

  const parsedJsonItems = [
    ...parseItemsJsonText(String(order?.order_items_json ?? "")),
    ...parseItemsJsonText(String(order?.items_json ?? "")),
    ...parseItemsJsonText(String(order?.line_items_json ?? "")),
    ...parseItemsJsonText(String(order?.menu_items_json ?? "")),
  ];

  if (parsedJsonItems.length > 0) {
    const named = parsedJsonItems
      .map((entry, index) => {
        const name = readFirstText(
          entry?.title,
          entry?.name,
          entry?.menu_name,
          entry?.item_name,
          entry?.product_name,
        );
        const quantity = Number(entry?.quantity ?? entry?.qty ?? entry?.item_qty ?? entry?.count ?? 1);
        if (name) {
          return `${name} x${Number.isFinite(quantity) && quantity > 0 ? Math.floor(quantity) : 1}`;
        }
        const menuId = Number(entry?.menuId ?? entry?.menu_id ?? entry?.id ?? 0);
        if (Number.isFinite(menuId) && menuId > 0) {
          return `${menuNameById.get(menuId) || `Menu #${menuId}`} x${Number.isFinite(quantity) && quantity > 0 ? Math.floor(quantity) : 1}`;
        }
        return `Item ${index + 1}`;
      })
      .filter(Boolean);

    if (named.length > 0) {
      return named.join(", ");
    }
  }

  const menuIds = [order?.menu_ids, order?.menu_id, order?.menuIds, order?.menuId].flatMap((candidate) =>
    toMenuIdList(candidate),
  );
  if (menuIds.length > 0) {
    const quantityById = new Map();
    menuIds.forEach((menuId) => {
      quantityById.set(menuId, (quantityById.get(menuId) ?? 0) + 1);
    });
    return Array.from(quantityById.entries())
      .map(([menuId, quantity]) => `${menuNameById.get(menuId) || `Menu #${menuId}`} x${quantity}`)
      .join(", ");
  }

  return "Items not specified";
};

const resolveAssignedDeliveryItemsText = (order, menuNameById = new Map()) => {
  const fromOrderNotes = readFirstText(
    order?.order_notes,
    order?.customer_notes,
    order?.notes,
  );

  if (fromOrderNotes) {
    return fromOrderNotes;
  }

  return resolveItemsTextForRiderCard(order, menuNameById);
};

function RiderDeskDeliveries({
  onNavigateDashboard,
  onNavigateEarnings,
  onNavigateDeliveries,
  onNavigateHistory,
  onOpenSettings,
  onOpenSupport,
  onToggleOnline,
  riderUser,
  initialActiveOrder,
}) {
  const [isOnline, setIsOnline] = useState(false);
  const [assignedOrders, setAssignedOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [acceptingOrderId, setAcceptingOrderId] = useState(null);
  const [decliningOrderId, setDecliningOrderId] = useState(null);
  const [riderResponseMessage, setRiderResponseMessage] = useState("");
  const [activeNavigation, setActiveNavigation] = useState(null);
  const [proofOrderContext, setProofOrderContext] = useState(null);
  const [deliveryStep, setDeliveryStep] = useState("pickup"); // "pickup" or "delivery"
  const [isViewOnlyAddressMode, setIsViewOnlyAddressMode] = useState(false);
  const [startingNavigationOrderId, setStartingNavigationOrderId] = useState(null);
  const [pickupCompletingOrderId, setPickupCompletingOrderId] = useState(null);
  const [completingStep, setCompletingStep] = useState(false);
  const [pickupReadyNotes, setPickupReadyNotes] = useState({});
  const [delayNote, setDelayNote] = useState("");
  const [delayNoteSubmitting, setDelayNoteSubmitting] = useState(false);
  const [delayNoteStatus, setDelayNoteStatus] = useState("");
  const [isProofCameraOpen, setIsProofCameraOpen] = useState(false);
  const [capturedProofImage, setCapturedProofImage] = useState("");
  const [deliveredTotalInput, setDeliveredTotalInput] = useState("");
  const [proofCaptureError, setProofCaptureError] = useState("");
  const [proofCaptureStatus, setProofCaptureStatus] = useState("");
  const [proofSaving, setProofSaving] = useState(false);
  const [isDeliveryCompleteModalOpen, setIsDeliveryCompleteModalOpen] = useState(false);
  const [deliveryCompleteDetails, setDeliveryCompleteDetails] = useState(null);
  const [mapReady, setMapReady] = useState(false);
  const [riderCurrentCoordinates, setRiderCurrentCoordinates] = useState(null);
  const [routeMetrics, setRouteMetrics] = useState({
    distanceMiles: null,
    etaMinutes: null,
    speedMph: null,
    hasRoute: false,
    statusText: "Waiting for GPS lock...",
  });
  const [customerHubMetrics, setCustomerHubMetrics] = useState({
    distanceMiles: null,
    etaMinutes: null,
    hasData: false,
    statusText: "Waiting for customer live/current location...",
  });
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [menuNameById, setMenuNameById] = useState(() => new Map());
  const safeAssignedOrders = Array.isArray(assignedOrders) ? assignedOrders : [];
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const riderMarkerRef = useRef(null);
  const destinationMarkerRef = useRef(null);
  const shopMarkerRef = useRef(null);
  const routeControlRef = useRef(null);
  const tileLayerRef = useRef(null);
  const routeViewportKeyRef = useRef("");
  const proofVideoRef = useRef(null);
  const proofCanvasRef = useRef(null);
  const proofCameraFileInputRef = useRef(null);
  const proofUploadFileInputRef = useRef(null);
  const proofStreamRef = useRef(null);
  const initialNavigationAppliedRef = useRef(false);
  const riderLocationWatchIdRef = useRef(null);
  const riderLocationLastSentRef = useRef({
    timestamp: 0,
    latitude: null,
    longitude: null,
  });
  const riderLocationSendingRef = useRef(false);

  const riderDisplayName =
    [riderUser?.first_name, riderUser?.last_name].filter(Boolean).join(" ").trim() ||
    riderUser?.name ||
    riderUser?.full_name ||
    riderUser?.username ||
    riderUser?.email ||
    "Kinetic Rider";
  const riderId =
    riderUser?.user_id ??
    riderUser?.id ??
    riderUser?.rider_id ??
    riderUser?.employee_id ??
    riderUser?.uuid ??
    "N/A";
  const riderProfileImageUrl = resolveRiderProfileImageUrl(riderUser);
  const fallbackTrackingOrder =
    safeAssignedOrders.find((order) => isOrderInDeliveryPhase(order)) ?? null;
  const trackedDeliveryOrder =
    activeNavigation && isOrderInDeliveryPhase(activeNavigation)
      ? activeNavigation
      : fallbackTrackingOrder;
  const trackedDeliveryOrderId =
    trackedDeliveryOrder?.order_id ??
    trackedDeliveryOrder?.id ??
    null;
  const activeNavigationOrderId =
    activeNavigation?.order_id ??
    activeNavigation?.id ??
    null;
  const locationTrackingOrderId = activeNavigationOrderId ?? trackedDeliveryOrderId;

  const stopRiderLocationWatch = useCallback(() => {
    const activeWatchId = riderLocationWatchIdRef.current;
    if (
      activeWatchId !== null &&
      navigator?.geolocation?.clearWatch
    ) {
      navigator.geolocation.clearWatch(activeWatchId);
    }
    riderLocationWatchIdRef.current = null;
    riderLocationSendingRef.current = false;
  }, []);

  const persistRiderLocationUpdate = useCallback(async (
    orderId,
    { latitude, longitude, accuracy, capturedAt },
  ) => {
    if (!orderId) {
      return;
    }

    const now = Date.now();
    const lastSent = riderLocationLastSentRef.current;
    const normalizedLatitude = parseCoordinateValue(latitude, -90, 90);
    const normalizedLongitude = parseCoordinateValue(longitude, -180, 180);

    if (normalizedLatitude === null || normalizedLongitude === null) {
      return;
    }

    const latDelta = Math.abs((lastSent?.latitude ?? normalizedLatitude) - normalizedLatitude);
    const lngDelta = Math.abs((lastSent?.longitude ?? normalizedLongitude) - normalizedLongitude);
    const elapsedMs = now - Number(lastSent?.timestamp ?? 0);
    const isTooSoon = elapsedMs < 5000;
    const isTinyMovement = latDelta < 0.00005 && lngDelta < 0.00005;

    if ((isTooSoon && isTinyMovement) || riderLocationSendingRef.current) {
      return;
    }

    riderLocationSendingRef.current = true;
    try {
      await updateRiderLiveLocation(orderId, {
        latitude: normalizedLatitude,
        longitude: normalizedLongitude,
        accuracy,
        capturedAt,
        riderName: riderDisplayName,
      });

      riderLocationLastSentRef.current = {
        timestamp: now,
        latitude: normalizedLatitude,
        longitude: normalizedLongitude,
      };
    } finally {
      riderLocationSendingRef.current = false;
    }
  }, [riderDisplayName]);

  useEffect(() => {
    let isMounted = true;

    const loadMenuLookup = async () => {
      const { items, error } = await fetchMenuItemsFromSupabaseTable();
      if (!isMounted || error) {
        return;
      }

      const nextMap = new Map();
      (Array.isArray(items) ? items : []).forEach((menuRow) => {
        const menuId = resolveMenuItemIdFromRow(menuRow);
        const menuName = resolveMenuItemNameFromRow(menuRow);
        if (menuId && menuName) {
          nextMap.set(menuId, menuName);
        }
      });

      if (nextMap.size > 0) {
        setMenuNameById(nextMap);
      }
    };

    void loadMenuLookup();

    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch assigned orders from Supabase
  useEffect(() => {
    let isMounted = true;

    const loadAssignedOrders = async () => {
      if (!riderId || riderId === "N/A") {
        setAssignedOrders([]);
        setOrdersLoading(false);
        return;
      }

      try {
        const { orders, error } = await fetchRiderAssignedOrders(riderId);

        if (!isMounted) return;

        if (error) {
          console.error("Error loading assigned orders:", error);
          setAssignedOrders([]);
        } else {
          setAssignedOrders(orders || []);
        }
      } catch (err) {
        if (!isMounted) return;
        console.error("Exception loading orders:", err);
        setAssignedOrders([]);
      } finally {
        if (isMounted) {
          setOrdersLoading(false);
        }
      }
    };

    loadAssignedOrders();
    const refreshTimer = setInterval(loadAssignedOrders, 8000);

    return () => {
      isMounted = false;
      clearInterval(refreshTimer);
    };
  }, [riderId]);

  // Calculate total earnings
  const totalEarnings = safeAssignedOrders.reduce((sum, order) => {
    return sum + normalizeOrderAmount(order?.total_amount ?? 0);
  }, 0);

  const handleStatusToggle = () => {
    if (isOnline) {
      setIsOnline(false);
      onToggleOnline?.();
      return;
    }

    setIsOnline(true);
  };

  const handleSidebarNavigation = (navigate) => {
    setIsMobileSidebarOpen(false);
    navigate?.();
  };

  const openGoogleMapsWindow = useCallback((mapsUrl) => {
    const openedWindow = window.open(mapsUrl, "_blank", "noopener,noreferrer");
    return Boolean(openedWindow);
  }, []);

  const handleAcceptOrderReadyForPickup = async (order) => {
    const orderId = order?.order_id ?? order?.id;
    if (!orderId || acceptingOrderId || decliningOrderId) {
      return;
    }

    const pickupNote = String(pickupReadyNotes[orderId] ?? "").trim();
    const riderAssignmentId =
      Number.isFinite(Number(order?.rider_id)) && Number(order.rider_id) > 0
        ? Number(order.rider_id)
        : Number.isFinite(Number(order?.assigned_rider_id)) && Number(order.assigned_rider_id) > 0
          ? Number(order.assigned_rider_id)
          : Number.isFinite(Number(order?._viewer_rider_id)) && Number(order._viewer_rider_id) > 0
            ? Number(order._viewer_rider_id)
            : null;
    setAcceptingOrderId(orderId);
    setRiderResponseMessage("");

    const { success, error, data } = await markRiderOrderReadyForPickup(
      orderId,
      pickupNote,
      riderDisplayName,
      riderAssignmentId,
    );

    if (success) {
      setAssignedOrders((previous) =>
        previous.map((existingOrder) =>
              (existingOrder.order_id ?? existingOrder.id) === orderId
            ? {
                ...existingOrder,
                rider_id: data?.rider_id ?? data?.assigned_rider_id ?? existingOrder.rider_id ?? null,
                assigned_rider_id:
                  data?.assigned_rider_id ?? data?.rider_id ?? existingOrder.assigned_rider_id ?? null,
                rider_name: data?.rider_name ?? data?.assigned_rider_name ?? riderDisplayName,
                assigned_rider_name: data?.assigned_rider_name ?? data?.rider_name ?? riderDisplayName,
                rider_status: data?.rider_status ?? "accepted_ready_pickup",
                status: data?.status ?? existingOrder.status ?? "assigned",
                order_status: data?.order_status ?? existingOrder.order_status ?? "assigned",
                rider_note: pickupNote || data?.rider_note || existingOrder.rider_note,
                logistics_note: pickupNote || data?.logistics_note || existingOrder.logistics_note,
              }
            : existingOrder,
        ),
      );
      setPickupReadyNotes((previous) => {
        const next = { ...previous };
        delete next[orderId];
        return next;
      });
      setRiderResponseMessage(
        pickupNote
          ? "Accepted. Your note was sent to admin."
          : "Accepted. Admin notified: rider is coming and ready to pick up.",
      );
    } else {
      setRiderResponseMessage(error?.message ?? "Unable to confirm pickup readiness.");
    }

    setAcceptingOrderId(null);
  };

  const handleDeclineAssignedOrder = async (order) => {
    const orderId = order?.order_id ?? order?.id;
    if (!orderId || decliningOrderId || acceptingOrderId) {
      return;
    }
    const riderDeclineId =
      Number.isFinite(Number(order?.rider_id)) && Number(order.rider_id) > 0
        ? Number(order.rider_id)
        : Number.isFinite(Number(order?.assigned_rider_id)) && Number(order.assigned_rider_id) > 0
          ? Number(order.assigned_rider_id)
          : Number.isFinite(Number(order?._viewer_rider_id)) && Number(order._viewer_rider_id) > 0
            ? Number(order._viewer_rider_id)
            : null;

    setDecliningOrderId(orderId);
    setRiderResponseMessage("");

    const { success, error } = await markRiderOrderDeclined(orderId, riderDisplayName, riderDeclineId);

    if (success) {
      setAssignedOrders((previous) =>
        previous.map((existingOrder) =>
          (existingOrder.order_id ?? existingOrder.id) === orderId
            ? {
                ...existingOrder,
                rider_id: null,
                assigned_rider_id: null,
                rider_name: null,
                assigned_rider_name: null,
                rider_status: "waiting_assignment",
                status: "pending",
                order_status: "pending",
              }
            : existingOrder,
        ),
      );
      setPickupReadyNotes((previous) => {
        const next = { ...previous };
        delete next[orderId];
        return next;
      });

      const activeNavigationOrderId = activeNavigation?.order_id ?? activeNavigation?.id;
      if (activeNavigationOrderId === orderId) {
        closeProofCamera();
        setActiveNavigation(null);
        setIsViewOnlyAddressMode(false);
        setDeliveryStep("pickup");
        setDelayNote("");
        setDelayNoteStatus("");
      }

      setRiderResponseMessage("Order declined. It remains visible in the open rider queue.");
    } else {
      setRiderResponseMessage(error?.message ?? "Unable to decline this order assignment.");
    }

    setDecliningOrderId(null);
  };

  const handleOpenGoogleMapsToCustomer = useCallback((
    order,
    stepOverride = deliveryStep,
    { silent = false } = {},
  ) => {
    const normalizedStep = stepOverride === "delivery" ? "delivery" : "pickup";

    if (normalizedStep === "pickup") {
      const pickupMapsUrl = buildGoogleMapsDirectionsUrl({
        destination: SHOP_DESTINATION,
      });
      const opened = openGoogleMapsWindow(pickupMapsUrl);

      if (!silent) {
        setRiderResponseMessage(
          opened
            ? `Google Maps opened for pickup at ${SHOP_NAME}.`
            : "Unable to open Google Maps automatically. Please allow popups and try again.",
        );
      }

      return opened;
    }

    const destinationDetails = resolveCustomerDestination(order);
    const destination = normalizeLocationText(destinationDetails.destination);

    if (!destination) {
      if (!silent) {
        setRiderResponseMessage(MISSING_DESTINATION_MESSAGE);
      }
      return false;
    }

    const mapsUrl = buildGoogleMapsDirectionsUrl({
      origin: SHOP_DESTINATION,
      destination,
    });
    const opened = openGoogleMapsWindow(mapsUrl);

    if (!silent) {
      setRiderResponseMessage(
        opened
          ? `Google Maps opened: ${SHOP_NAME} to ${destinationDetails.label}.`
          : "Unable to open Google Maps automatically. Please allow popups and try again.",
      );
    }

    return opened;
  }, [deliveryStep, openGoogleMapsWindow]);

  // View-only customer address check (no status update)
  const handleViewCustomerAddress = async (order) => {
    if (!order) {
      return;
    }

    const orderId = order.order_id ?? order.id;
    const customerAddressLabel = resolveOrderAddressForDisplay(order, "Customer Location");
    const destinationAvailable = hasResolvableDestination(order);
    setStartingNavigationOrderId(orderId ?? null);
    setIsViewOnlyAddressMode(false);

    try {
      if (destinationAvailable) {
        const destinationDetails = resolveCustomerDestination(order);
        const destination = normalizeLocationText(destinationDetails.destination);
        const mapsUrl = buildGoogleMapsDirectionsUrl({ destination });
        const opened = openGoogleMapsWindow(mapsUrl);

        setRiderResponseMessage(
          opened
            ? `Google Maps opened for customer delivery address: ${customerAddressLabel}.`
            : "Unable to open Google Maps automatically. Please allow popups and try again.",
        );
      } else {
        setRiderResponseMessage(
          `View only mode: customer delivery address is not available yet. ${MISSING_DESTINATION_MESSAGE}`,
        );
      }
    } finally {
      setStartingNavigationOrderId(null);
    }
  };

  const handlePickupCompleteFromAssigned = async (order) => {
    if (!order) {
      return;
    }

    const orderId = order.order_id ?? order.id;
    if (!orderId || pickupCompletingOrderId || completingStep) {
      return;
    }

    setPickupCompletingOrderId(orderId);
    setIsViewOnlyAddressMode(false);

    try {
      const { success, error } = await markRiderNavigationStarted(orderId);

      if (!success) {
        setRiderResponseMessage(error?.message ?? "Unable to update order to in transit.");
        return;
      }

      const updatedOrder = {
        ...order,
        rider_status: "navigation_started",
        status: "in_transit",
        order_status: "in_transit",
      };

      setAssignedOrders((previous) =>
        previous.map((existingOrder) =>
          (existingOrder.order_id ?? existingOrder.id) === orderId
            ? {
                ...existingOrder,
                rider_status: "navigation_started",
                status: "in_transit",
                order_status: "in_transit",
              }
            : existingOrder,
        ),
      );

      const activeNavigationOrderId = activeNavigation?.order_id ?? activeNavigation?.id;
      if (activeNavigationOrderId === orderId) {
        setActiveNavigation((previous) =>
          previous
            ? {
                ...previous,
                rider_status: "navigation_started",
                status: "in_transit",
                order_status: "in_transit",
              }
            : previous,
        );
        setDeliveryStep("delivery");
      }

      const deliveryRouteOpened = handleOpenGoogleMapsToCustomer(updatedOrder, "delivery", { silent: true });

      if (deliveryRouteOpened) {
        setRiderResponseMessage(
          `Pickup complete. Google Maps is now routed from ${SHOP_NAME} to the customer address.`,
        );
      } else if (hasResolvableDestination(updatedOrder)) {
        setRiderResponseMessage(
          "Pickup complete. Customer notified that order status is now in transit. Open Google Maps to continue delivery.",
        );
      } else {
        setRiderResponseMessage(
          `Pickup complete. Customer notified that order status is now in transit. ${MISSING_DESTINATION_MESSAGE}`,
        );
      }
    } finally {
      setPickupCompletingOrderId(null);
    }
  };

  const handleSubmitDelayNote = async () => {
    if (!activeNavigation || delayNoteSubmitting) {
      return;
    }

    const normalizedNote = String(delayNote ?? "").trim();
    if (!normalizedNote) {
      setDelayNoteStatus("Please add a short note before sending.");
      return;
    }

    const orderId = activeNavigation.order_id ?? activeNavigation.id;
    if (!orderId) {
      setDelayNoteStatus("Unable to send note because this order has no ID.");
      return;
    }

    setDelayNoteSubmitting(true);
    setDelayNoteStatus("");

    const { success, error } = await submitRiderDelayNote(orderId, normalizedNote, riderDisplayName);

    if (success) {
      setDelayNoteStatus("Update sent to admin logistics.");
      setRiderResponseMessage("Admin notified: rider delay note was submitted.");
      setAssignedOrders((previous) =>
        previous.map((existingOrder) =>
          (existingOrder.order_id ?? existingOrder.id) === orderId
            ? {
                ...existingOrder,
                rider_status: "pickup_delay_reported",
                admin_note: `${riderDisplayName}: ${normalizedNote}`,
              }
            : existingOrder,
        ),
      );
    } else {
      setDelayNoteStatus(error?.message ?? "Unable to send delay note.");
    }

    setDelayNoteSubmitting(false);
  };

  const stopProofCameraStream = () => {
    if (proofStreamRef.current) {
      proofStreamRef.current.getTracks().forEach((track) => track.stop());
      proofStreamRef.current = null;
    }
  };

  const closeProofCamera = () => {
    stopProofCameraStream();
    setIsProofCameraOpen(false);
    setProofOrderContext(null);
    setCapturedProofImage("");
    setDeliveredTotalInput("");
    setProofCaptureError("");
    setProofCaptureStatus("");
  };

  const closeDeliveryCompleteModal = () => {
    setIsDeliveryCompleteModalOpen(false);
    setDeliveryCompleteDetails(null);
  };

  const openProofCamera = (orderOverride = null) => {
    const contextOrder = orderOverride ?? activeNavigation;
    const subtotalAmount = normalizeOrderAmount(
      contextOrder?.total_amount ?? 0,
    );
    setProofOrderContext(contextOrder);
    setProofCaptureError("");
    setProofCaptureStatus("");
    setCapturedProofImage("");
    setDeliveredTotalInput(subtotalAmount > 0 ? subtotalAmount.toFixed(2) : "");
    setIsProofCameraOpen(true);
  };

  const handleOpenDeliveryProofForOrder = (order) => {
    if (!order) {
      return;
    }

    const orderId = order.order_id ?? order.id;
    if (!orderId) {
      setRiderResponseMessage("Unable to open delivery proof because order ID is missing.");
      return;
    }

    openProofCamera(order);
    setRiderResponseMessage(
      "Delivery proof modal opened. Capture live camera image and enter delivered total to complete order.",
    );
  };

  const handleOpenProofCameraPicker = () => {
    if (proofSaving) {
      return;
    }

    const fileInput = proofCameraFileInputRef.current;
    if (!fileInput) {
      setProofCaptureError("Phone camera capture is unavailable on this device.");
      return;
    }

    fileInput.click();
  };

  const handleOpenProofUploadPicker = () => {
    if (proofSaving) {
      return;
    }

    const fileInput = proofUploadFileInputRef.current;
    if (!fileInput) {
      setProofCaptureError("Image upload is unavailable on this device.");
      return;
    }

    fileInput.click();
  };

  const handleProofFileSelected = async (event, sourceLabel = "Proof image") => {
    const selectedFile = event?.target?.files?.[0];
    if (event?.target) {
      event.target.value = "";
    }

    if (!selectedFile) {
      return;
    }

    if (!String(selectedFile.type ?? "").startsWith("image/")) {
      setProofCaptureError("Please select a valid image file.");
      return;
    }

    if (selectedFile.size > PROOF_IMAGE_MAX_UPLOAD_BYTES) {
      setProofCaptureError("Selected image is too large. Please use an image below 8MB.");
      return;
    }

    setProofCaptureStatus("Processing proof image...");
    setProofCaptureError("");

    try {
      const imageDataUrl = await readFileAsDataUrl(selectedFile);
      if (!imageDataUrl) {
        setProofCaptureError("Unable to read selected image.");
        setProofCaptureStatus("");
        return;
      }

      const normalizedDataUrl = await normalizeProofImageDataUrl(imageDataUrl);
      setCapturedProofImage(normalizedDataUrl);
      setProofCaptureError("");
      setProofCaptureStatus(`${sourceLabel} selected.`);
    } catch (error) {
      setProofCaptureError(error?.message ?? "Unable to process selected image.");
      setProofCaptureStatus("");
    }
  };

  const handleCaptureProofImage = async () => {
    const video = proofVideoRef.current;
    const canvas = proofCanvasRef.current;

    if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) {
      setProofCaptureError("Camera is not ready yet. Please try again or use phone capture/upload options.");
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");
    if (!context) {
      setProofCaptureError("Unable to capture image from camera.");
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    setProofCaptureStatus("Processing proof image...");
    setProofCaptureError("");

    try {
      const imageDataUrl = canvas.toDataURL(PROOF_IMAGE_OUTPUT_MIME, 0.9);
      const normalizedDataUrl = await normalizeProofImageDataUrl(imageDataUrl);
      setCapturedProofImage(normalizedDataUrl);
      setProofCaptureError("");
      setProofCaptureStatus("Proof image captured.");
    } catch (error) {
      setProofCaptureStatus("");
      setProofCaptureError(error?.message ?? "Unable to process captured image.");
    }
  };

  const handleConfirmDeliveryCompletion = async () => {
    const completionOrder = proofOrderContext ?? activeNavigation;
    if (!completionOrder) {
      setProofCaptureError("No active navigation order found.");
      return;
    }

    const orderIdCandidates = [];
    const seenOrderIdCandidates = new Set();
    const pushOrderIdCandidate = (value) => {
      if (value === null || value === undefined) {
        return;
      }

      const rawText = String(value).trim();
      if (!rawText) {
        return;
      }

      if (!seenOrderIdCandidates.has(rawText)) {
        seenOrderIdCandidates.add(rawText);
        orderIdCandidates.push(value);
      }

      const numericValue = Number(value);
      if (Number.isFinite(numericValue) && numericValue > 0) {
        const numericKey = String(numericValue);
        if (!seenOrderIdCandidates.has(numericKey)) {
          seenOrderIdCandidates.add(numericKey);
          orderIdCandidates.push(numericValue);
        }
      }
    };

    pushOrderIdCandidate(completionOrder.order_id);
    pushOrderIdCandidate(completionOrder.id);
    pushOrderIdCandidate(completionOrder.orderId);
    pushOrderIdCandidate(completionOrder.orders_id);
    pushOrderIdCandidate(completionOrder.id_order);

    if (orderIdCandidates.length === 0) {
      setProofCaptureError("Unable to complete delivery because order ID is missing.");
      return;
    }

    if (!capturedProofImage) {
      setProofCaptureError("Please capture a delivery proof image first.");
      return;
    }

    const deliveredTotalAmount = parseCurrencyInput(deliveredTotalInput);
    if (!deliveredTotalAmount || deliveredTotalAmount <= 0) {
      setProofCaptureError("Please enter the total amount delivered.");
      return;
    }

    setProofSaving(true);
    setProofCaptureError("");
    setProofCaptureStatus("");
    const saveStartedAt = Date.now();

    const deliveredProductName = resolveItemsTextForRiderCard(completionOrder, menuNameById);

    let proofResult = {
      success: false,
      error: {
        message: "Unable to save proof image to order_items.",
      },
    };

    setProofCaptureStatus("Saving proof to order_items...");

    for (const orderIdCandidate of orderIdCandidates) {
      proofResult = await saveDeliveryProofToOrderItems(
        orderIdCandidate,
        capturedProofImage,
        deliveredTotalAmount,
        deliveredProductName,
      );
      if (proofResult.success) {
        break;
      }
    }

    if (!proofResult.success) {
      setProofCaptureError(proofResult.error?.message ?? "Unable to save proof image to order_items.");
      setProofSaving(false);
      return;
    }

    let subtotalResult = {
      success: false,
      error: {
        message: "Proof saved, but failed to save subtotal to orders.",
      },
    };

    setProofCaptureStatus("Saving delivered total to orders...");

    for (const orderIdCandidate of orderIdCandidates) {
      subtotalResult = await saveDeliverySubtotalToOrder(orderIdCandidate, deliveredTotalAmount);
      if (subtotalResult.success) {
        break;
      }
    }

    if (!subtotalResult.success) {
      setProofCaptureError(subtotalResult.error?.message ?? "Proof saved, but failed to save subtotal to orders.");
      setProofSaving(false);
      return;
    }

    let completionResult = {
      success: false,
      error: {
        message: "Proof saved, but failed to mark delivery completed.",
      },
    };

    setProofCaptureStatus("Finalizing delivery completion...");

    for (const orderIdCandidate of orderIdCandidates) {
      completionResult = await markRiderDeliveryCompleted(orderIdCandidate);
      if (completionResult.success) {
        break;
      }
    }

    if (!completionResult.success) {
      setProofCaptureError(completionResult.error?.message ?? "Proof saved, but failed to mark delivery completed.");
      setProofSaving(false);
      return;
    }

    const elapsedMs = Date.now() - saveStartedAt;
    const remainingDelayMs = DELIVERY_COMPLETE_MODAL_DELAY_MS - elapsedMs;
    if (remainingDelayMs > 0) {
      setProofCaptureStatus("Preparing completion confirmation...");
      await waitForDuration(remainingDelayMs);
    }

    setProofSaving(false);
    setRiderResponseMessage("Customer notified: delivery is completed with photo proof.");
    const completedOrderIdKeys = new Set(orderIdCandidates.map((value) => String(value).trim()).filter(Boolean));
    setAssignedOrders((previous) =>
      previous.filter((existingOrder) => {
        const existingCandidates = [
          existingOrder?.order_id,
          existingOrder?.id,
          existingOrder?.orderId,
          existingOrder?.orders_id,
          existingOrder?.id_order,
        ]
          .map((value) => String(value ?? "").trim())
          .filter(Boolean);
        return !existingCandidates.some((value) => completedOrderIdKeys.has(value));
      }),
    );
    stopRiderLocationWatch();
    closeProofCamera();
    const activeNavigationCandidates = [
      activeNavigation?.order_id,
      activeNavigation?.id,
      activeNavigation?.orderId,
      activeNavigation?.orders_id,
      activeNavigation?.id_order,
    ]
      .map((value) => String(value ?? "").trim())
      .filter(Boolean);
    const shouldClearActiveNavigation = activeNavigationCandidates.some((value) =>
      completedOrderIdKeys.has(value),
    );

    if (shouldClearActiveNavigation) {
      setActiveNavigation(null);
      setIsViewOnlyAddressMode(false);
      setDeliveryStep("pickup");
      setDelayNote("");
      setDelayNoteStatus("");
    }

    const completionReference = String(orderIdCandidates[0] ?? "").trim();
    setDeliveryCompleteDetails({
      orderId: completionReference || "N/A",
      deliveredAmountLabel: formatCurrencyAmount(deliveredTotalAmount),
      deliveredItemsLabel: deliveredProductName || "Delivered items",
    });
    setIsDeliveryCompleteModalOpen(true);
  };

  // Handle completing current step and moving to next
  const handleCompleteStep = async () => {
    if (!activeNavigation || completingStep) {
      return;
    }

    if (isViewOnlyAddressMode) {
      setRiderResponseMessage("View only mode is active. This screen is for checking customer location only.");
      return;
    }

    const orderId = activeNavigation.order_id ?? activeNavigation.id;

    if (deliveryStep === "pickup") {
      if (!orderId) {
        setRiderResponseMessage("Unable to mark pickup complete because order ID is missing.");
        return;
      }

      setCompletingStep(true);
      const { success, error } = await markRiderNavigationStarted(orderId);

      if (success) {
        setAssignedOrders((previous) =>
          previous.map((existingOrder) =>
            (existingOrder.order_id ?? existingOrder.id) === orderId
              ? {
                  ...existingOrder,
                  rider_status: "navigation_started",
                  status: "in_transit",
                  order_status: "in_transit",
                }
              : existingOrder,
          ),
        );
        setActiveNavigation((previous) =>
          previous
            ? {
                ...previous,
                rider_status: "navigation_started",
                status: "in_transit",
                order_status: "in_transit",
              }
            : previous,
        );
        setDeliveryStep("delivery");

        const deliveryRouteOpened = handleOpenGoogleMapsToCustomer(activeNavigation, "delivery", {
          silent: true,
        });

        if (deliveryRouteOpened) {
          setRiderResponseMessage(
            `Pickup complete. Google Maps is now routed from ${SHOP_NAME} to the customer address.`,
          );
        } else if (hasResolvableDestination(activeNavigation)) {
          setRiderResponseMessage(
            "Pickup complete. Customer notified that order status is now in transit. Open Google Maps to continue delivery.",
          );
        } else {
          setRiderResponseMessage(
            `Pickup complete. Customer notified that order status is now in transit. ${MISSING_DESTINATION_MESSAGE}`,
          );
        }
      } else {
        setRiderResponseMessage(error?.message ?? "Unable to update order to in transit.");
      }

      setCompletingStep(false);
      return;
    }

    openProofCamera();
  };

  // Exit navigation mode
  const handleExitNavigation = () => {
    closeProofCamera();
    stopRiderLocationWatch();
    setActiveNavigation(null);
    setDeliveryStep("pickup");
    setIsViewOnlyAddressMode(false);
    setDelayNote("");
    setDelayNoteStatus("");
  };

  // Auto-start navigation when initialActiveOrder is provided from dashboard
  useEffect(() => {
    if (initialNavigationAppliedRef.current || !initialActiveOrder || ordersLoading) {
      return;
    }

    const initialOrderId = initialActiveOrder.order_id ?? initialActiveOrder.id;
    const orderToUse = safeAssignedOrders.find(
      (order) => (order.order_id ?? order.id) === initialOrderId,
    );

    if (!orderToUse) {
      return;
    }

    const stepForOrder = resolveNavigationStepForOrder(orderToUse);
    const destinationAvailable = hasResolvableDestination(orderToUse);
    setIsViewOnlyAddressMode(false);
    setActiveNavigation(orderToUse);
    setDeliveryStep(stepForOrder);
    const routeOpened = handleOpenGoogleMapsToCustomer(orderToUse, stepForOrder, { silent: true });
    if (routeOpened) {
      setRiderResponseMessage(
        stepForOrder === "pickup"
          ? `Navigation resumed. Continue to ${SHOP_NAME} for pickup, then complete pickup to proceed to customer.`
          : `Navigation resumed. Continue delivery from ${SHOP_NAME} to the customer address.`,
      );
    } else if (stepForOrder === "delivery" && !destinationAvailable) {
      setRiderResponseMessage(`Navigation resumed. ${MISSING_DESTINATION_MESSAGE}`);
    }
    initialNavigationAppliedRef.current = true;
  }, [initialActiveOrder, ordersLoading, safeAssignedOrders, handleOpenGoogleMapsToCustomer]);

  useEffect(() => {
    if (!isProofCameraOpen) {
      stopProofCameraStream();
      return undefined;
    }

    let isMounted = true;

    const startCamera = async () => {
      try {
        if (!navigator?.mediaDevices?.getUserMedia) {
          setProofCaptureError("Camera is not supported on this device/browser.");
          return;
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (!isMounted) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        proofStreamRef.current = stream;
        if (proofVideoRef.current) {
          proofVideoRef.current.srcObject = stream;
          await proofVideoRef.current.play().catch(() => {});
        }
      } catch (error) {
        const isSecureContextAvailable =
          typeof window !== "undefined" ? window.isSecureContext : false;
        const isPermissionDenied = error?.name === "NotAllowedError";
        const fallbackMessage = isPermissionDenied && !isSecureContextAvailable
          ? "Camera requires HTTPS or localhost. Use 'Capture via Phone Camera' or 'Upload from Gallery' below."
          : "Unable to access camera. You can still use 'Capture via Phone Camera' or 'Upload from Gallery' below.";
        setProofCaptureError(error?.message ? `${error.message}. ${fallbackMessage}` : fallbackMessage);
      }
    };

    startCamera();

    return () => {
      isMounted = false;
      stopProofCameraStream();
    };
  }, [isProofCameraOpen]);

  useEffect(() => {
    if (!locationTrackingOrderId) {
      stopRiderLocationWatch();
      setRiderCurrentCoordinates(null);
      return undefined;
    }

    if (!navigator?.geolocation?.watchPosition) {
      return undefined;
    }

    riderLocationLastSentRef.current = {
      timestamp: 0,
      latitude: null,
      longitude: null,
    };

    const handlePositionUpdate = (position) => {
      const latitude = parseCoordinateValue(position?.coords?.latitude, -90, 90);
      const longitude = parseCoordinateValue(position?.coords?.longitude, -180, 180);

      if (latitude === null || longitude === null) {
        return;
      }

      const accuracy = Number(position?.coords?.accuracy);
      const normalizedAccuracy =
        Number.isFinite(accuracy) && accuracy > 0 ? Number(accuracy.toFixed(1)) : null;
      const capturedAt = new Date().toISOString();

      setRiderCurrentCoordinates({ latitude, longitude });

      if (riderMarkerRef.current) {
        riderMarkerRef.current.setLatLng([latitude, longitude]);
      }

      persistRiderLocationUpdate(locationTrackingOrderId, {
        latitude,
        longitude,
        accuracy: normalizedAccuracy,
        capturedAt,
      });
    };

    const handlePositionError = (error) => {
      const message = String(error?.message ?? "").trim();
      if (!message) {
        return;
      }
      console.warn("Rider live GPS error:", message);
    };

    navigator.geolocation.getCurrentPosition(
      handlePositionUpdate,
      () => {},
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      },
    );

    const watchId = navigator.geolocation.watchPosition(
      handlePositionUpdate,
      handlePositionError,
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 3000,
      },
    );

    riderLocationWatchIdRef.current = watchId;

    return () => {
      stopRiderLocationWatch();
    };
  }, [locationTrackingOrderId, persistRiderLocationUpdate, stopRiderLocationWatch]);

  // Cleanup map and routing controls when navigation modal closes.
  useEffect(() => {
    if (activeNavigation) {
      return;
    }

    if (routeControlRef.current) {
      routeControlRef.current.remove();
      routeControlRef.current = null;
    }
    if (riderMarkerRef.current) {
      riderMarkerRef.current.remove();
      riderMarkerRef.current = null;
    }
    if (destinationMarkerRef.current) {
      destinationMarkerRef.current.remove();
      destinationMarkerRef.current = null;
    }
    if (shopMarkerRef.current) {
      shopMarkerRef.current.remove();
      shopMarkerRef.current = null;
    }
    tileLayerRef.current = null;
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    routeViewportKeyRef.current = "";
    setMapReady(false);
    setRouteMetrics({
      distanceMiles: null,
      etaMinutes: null,
      speedMph: null,
      hasRoute: false,
      statusText: "Waiting for GPS lock...",
    });
  }, [activeNavigation]);

  // Initialize and update professional Leaflet routing.
  useEffect(() => {
    if (!activeNavigation || !mapRef.current) {
      return;
    }

    let map = mapInstanceRef.current;
    if (!map) {
      map = L.map(mapRef.current, {
        zoomControl: false,
        preferCanvas: true,
      });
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
          // Ignore if primary layer already removed.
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
      setMapReady(true);
    }

    // Fixes modal rendering issues where Leaflet shows a black map until resized.
    requestAnimationFrame(() => {
      map.invalidateSize(true);
    });
    const invalidateTimer = window.setTimeout(() => {
      map.invalidateSize(true);
    }, 180);

    const resolvedDestination = resolveCustomerDestination(activeNavigation);
    const resolvedRiderCoordinates = resolveRiderLiveCoordinates(activeNavigation);
    const riderStartCoordinates = riderCurrentCoordinates ?? resolvedRiderCoordinates ?? {
      latitude: SHOP_LAT,
      longitude: SHOP_LNG,
    };
    const routeTargetCoordinates =
      deliveryStep === "pickup"
        ? { latitude: SHOP_LAT, longitude: SHOP_LNG }
        : resolveCustomerDestinationCoordinates(activeNavigation);
    const hasRouteTarget = Boolean(routeTargetCoordinates);

    if (!shopMarkerRef.current) {
      shopMarkerRef.current = L.circleMarker([SHOP_LAT, SHOP_LNG], {
        radius: 6,
        color: "#765b00",
        weight: 2,
        fillColor: "#765b00",
        fillOpacity: 0.9,
      }).addTo(map);
      shopMarkerRef.current.bindPopup(`<strong>${SHOP_NAME}</strong><br/>Pickup location`);
    } else {
      shopMarkerRef.current.setLatLng([SHOP_LAT, SHOP_LNG]);
    }

    if (!riderMarkerRef.current) {
      riderMarkerRef.current = L.circleMarker(
        [riderStartCoordinates.latitude, riderStartCoordinates.longitude],
        {
          radius: 7,
          color: "#6750a4",
          weight: 2,
          fillColor: "#6750a4",
          fillOpacity: 0.95,
        },
      ).addTo(map);
      riderMarkerRef.current.bindPopup("Rider current location");
    } else {
      riderMarkerRef.current.setLatLng([riderStartCoordinates.latitude, riderStartCoordinates.longitude]);
    }

    if (deliveryStep === "delivery" && hasRouteTarget) {
      if (!destinationMarkerRef.current) {
        destinationMarkerRef.current = L.circleMarker(
          [routeTargetCoordinates.latitude, routeTargetCoordinates.longitude],
          {
            radius: 7,
            color: "#ba1a1a",
            weight: 2,
            fillColor: "#ba1a1a",
            fillOpacity: 0.95,
          },
        ).addTo(map);
      } else {
        destinationMarkerRef.current.setLatLng([
          routeTargetCoordinates.latitude,
          routeTargetCoordinates.longitude,
        ]);
      }

      destinationMarkerRef.current.bindPopup(
        `<strong>${resolvedDestination.label || "Customer"}</strong><br/>Delivery destination`,
      );
    } else if (destinationMarkerRef.current) {
      destinationMarkerRef.current.remove();
      destinationMarkerRef.current = null;
    }

    if (!hasRouteTarget) {
      if (routeControlRef.current) {
        routeControlRef.current.remove();
        routeControlRef.current = null;
      }
      map.setView([riderStartCoordinates.latitude, riderStartCoordinates.longitude], 16);
      setRouteMetrics({
        distanceMiles: null,
        etaMinutes: null,
        speedMph: null,
        hasRoute: false,
        statusText: "Waiting for customer live/current location...",
      });
      window.clearTimeout(invalidateTimer);
      return;
    }

    const fromWaypoint = L.latLng(riderStartCoordinates.latitude, riderStartCoordinates.longitude);
    const toWaypoint = L.latLng(routeTargetCoordinates.latitude, routeTargetCoordinates.longitude);
    const currentViewportKey = `${activeNavigationOrderId ?? "order"}-${deliveryStep}`;
    const shouldFitViewport = routeViewportKeyRef.current !== currentViewportKey || !mapReady;
    routeViewportKeyRef.current = currentViewportKey;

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
            { color: "#ba1a1a", opacity: 0.95, weight: 6 },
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
            speedMph: null,
            hasRoute: false,
            statusText: "Route data unavailable.",
          });
          return;
        }

        const distanceMiles = totalDistanceMeters * 0.000621371;
        const etaMinutes = totalDurationSeconds / 60;
        const speedMph =
          totalDurationSeconds > 0
            ? distanceMiles / (totalDurationSeconds / 3600)
            : null;

        setRouteMetrics({
          distanceMiles,
          etaMinutes,
          speedMph,
          hasRoute: true,
          statusText: "Route locked and optimized.",
        });
      });

      routeControlRef.current.on("routingerror", () => {
        setRouteMetrics({
          distanceMiles: null,
          etaMinutes: null,
          speedMph: null,
          hasRoute: false,
          statusText: "Routing failed. Check destination coordinates.",
        });
      });
    } else {
      routeControlRef.current.setWaypoints([fromWaypoint, toWaypoint]);
    }

    if (shouldFitViewport) {
      if (isViewOnlyAddressMode) {
        map.flyTo([toWaypoint.lat, toWaypoint.lng], 16, {
          animate: true,
          duration: 0.7,
        });
      } else {
        map.fitBounds(L.latLngBounds([fromWaypoint, toWaypoint]).pad(0.25), {
          animate: true,
          duration: 0.7,
        });
      }
    }

    window.clearTimeout(invalidateTimer);
  }, [activeNavigation, activeNavigationOrderId, deliveryStep, riderCurrentCoordinates, mapReady, isViewOnlyAddressMode]);

  // Compute customer-to-hub ETA from live/current customer coordinates during pickup phase.
  useEffect(() => {
    if (!activeNavigation || deliveryStep !== "pickup") {
      setCustomerHubMetrics({
        distanceMiles: null,
        etaMinutes: null,
        hasData: false,
        statusText: "Waiting for customer live/current location...",
      });
      return;
    }

    const customerCoordinates = resolveCustomerDestinationCoordinates(activeNavigation);
    if (!customerCoordinates) {
      setCustomerHubMetrics({
        distanceMiles: null,
        etaMinutes: null,
        hasData: false,
        statusText: "Customer live/current location not available yet.",
      });
      return;
    }

    const latitude = Number(customerCoordinates.latitude);
    const longitude = Number(customerCoordinates.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      setCustomerHubMetrics({
        distanceMiles: null,
        etaMinutes: null,
        hasData: false,
        statusText: "Customer coordinates are invalid.",
      });
      return;
    }

    const controller = new AbortController();
    const url =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${longitude},${latitude};${SHOP_LNG},${SHOP_LAT}` +
      `?overview=false&alternatives=false&steps=false`;

    const fetchCustomerHubEta = async () => {
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) {
          throw new Error("ETA service unavailable");
        }

        const payload = await response.json();
        const route = payload?.routes?.[0];
        const distanceMeters = Number(route?.distance);
        const durationSeconds = Number(route?.duration);

        if (!Number.isFinite(distanceMeters) || !Number.isFinite(durationSeconds)) {
          throw new Error("Invalid route summary");
        }

        setCustomerHubMetrics({
          distanceMiles: distanceMeters * 0.000621371,
          etaMinutes: durationSeconds / 60,
          hasData: true,
          statusText: "ETA to hub is based on customer live/current location.",
        });
      } catch (error) {
        if (error?.name === "AbortError") {
          return;
        }

        setCustomerHubMetrics({
          distanceMiles: null,
          etaMinutes: null,
          hasData: false,
          statusText: "Unable to calculate customer-to-hub ETA right now.",
        });
      }
    };

    fetchCustomerHubEta();
    return () => {
      controller.abort();
    };
  }, [activeNavigation, deliveryStep]);

  const handleMapZoomIn = () => {
    mapInstanceRef.current?.zoomIn();
  };

  const handleMapZoomOut = () => {
    mapInstanceRef.current?.zoomOut();
  };

  const handleMapRecenter = () => {
    const map = mapInstanceRef.current;
    if (!map) {
      return;
    }

    const fallbackCoordinates = activeNavigation
      ? resolveRiderLiveCoordinates(activeNavigation)
      : null;
    const currentCoordinates = riderCurrentCoordinates ?? fallbackCoordinates;

    if (!currentCoordinates) {
      return;
    }

    map.flyTo([currentCoordinates.latitude, currentCoordinates.longitude], Math.max(map.getZoom(), 16), {
      duration: 0.6,
    });
  };


  // Format order data for display
  const formatOrderForDisplay = (order, index) => {
    try {
      const safeOrder = order && typeof order === "object" ? order : {};
      const isFirst = index === 0;
      const orderId = safeOrder.order_id ?? safeOrder.id ?? `ROW-${index + 1}`;
      const amount = normalizeOrderAmount(safeOrder.total_amount ?? 0).toFixed(2);
      const refNumber = safeOrder.order_id_custom || "Order #" + orderId;
      const riderStatus = String(safeOrder.rider_status || "").toLowerCase();
      const status = String(safeOrder.status ?? safeOrder.order_status ?? "assigned");
      const acceptedReadyForPickup = riderStatus.includes("accepted_ready_pickup");
      const navigationStarted = isOrderInDeliveryPhase(safeOrder);
      const itemsText = resolveAssignedDeliveryItemsText(safeOrder, menuNameById);

      return {
        id: orderId,
        refNumber,
        customerName: safeOrder.customer_name || "Customer",
        address: resolveOrderAddressForDisplay(safeOrder, "Address not specified"),
        amount,
        status,
        riderStatus,
        acceptedReadyForPickup,
        navigationStarted,
        isFirst,
        items: itemsText,
      };
    } catch (error) {
      console.error("Failed to format rider order row:", error, order);
      const fallbackId =
        String(order?.order_id ?? order?.id ?? "").trim() || `ROW-${index + 1}`;
      return {
        id: fallbackId,
        refNumber: fallbackId.startsWith("#") ? fallbackId : `#${fallbackId}`,
        customerName: "Customer",
        address: "Address not specified",
        amount: "0.00",
        status: "assigned",
        riderStatus: "",
        acceptedReadyForPickup: false,
        navigationStarted: false,
        isFirst: index === 0,
        items: "Items not specified",
      };
    }
  };

  const proofContextOrder = proofOrderContext ?? activeNavigation;
  const proofSubtotalAmount = normalizeOrderAmount(
    proofContextOrder?.total_amount ?? 0,
  );
  const activeNavigationAddress = safeCompute(
    () => resolveOrderAddressForDisplay(activeNavigation, "Customer Location"),
    "Customer Location",
  );
  const activeNavigationHasDestination = safeCompute(
    () => hasResolvableDestination(activeNavigation),
    false,
  );
  const isDeliveryPhaseActive = deliveryStep === "delivery";
  const hasValidDeliveredTotal = parseCurrencyInput(deliveredTotalInput) > 0;
  const routeDistanceLabel = formatMiles(routeMetrics.distanceMiles);
  const routeEtaLabel = formatMinutes(routeMetrics.etaMinutes);
  const routeSpeedLabel = formatMph(routeMetrics.speedMph);
  const customerHubDistanceLabel = formatMiles(customerHubMetrics.distanceMiles);
  const customerHubEtaLabel = formatMinutes(customerHubMetrics.etaMinutes);
  const hubBasedMetricsReady = deliveryStep === "pickup" && customerHubMetrics.hasData;
  const effectiveDistanceLabel = hubBasedMetricsReady ? customerHubDistanceLabel : routeDistanceLabel;
  const effectiveEtaLabel = hubBasedMetricsReady ? customerHubEtaLabel : routeEtaLabel;
  const effectiveStatusText =
    deliveryStep === "pickup" && customerHubMetrics.statusText
      ? customerHubMetrics.statusText
      : routeMetrics.statusText;
  const effectiveRouteReady = hubBasedMetricsReady || routeMetrics.hasRoute;
  const shopMapEmbedUrl = buildShopMapEmbedUrl(SHOP_LAT, SHOP_LNG);
  const hasRiderGpsCoordinates = Boolean(
    riderCurrentCoordinates || (activeNavigation ? resolveRiderLiveCoordinates(activeNavigation) : null),
  );

  return (
    <div className="rider-shell rider-customer-theme rider-deliveries-page overflow-hidden bg-surface font-body text-on-surface selection:bg-primary-container selection:text-white">
      {/* Top Navigation Bar */}
      <header className="rider-topbar fixed top-0 z-50 flex w-full items-center justify-between border-b border-white/10 bg-[#322f35] px-4 sm:px-6 md:px-8">
        <div className="flex items-center gap-3 sm:gap-8">
          <button
            className="rider-mobile-menu-btn flex items-center gap-3 rounded-full border border-white/10 bg-white/5 px-5 py-3.5 font-headline text-xs font-black tracking-widest text-white uppercase shadow-sm shadow-black/30 transition hover:bg-white/10 md:hidden"
            onClick={() => setIsMobileSidebarOpen((prev) => !prev)}
            type="button"
          >
            <span className="material-symbols-outlined text-2xl">{isMobileSidebarOpen ? "close" : "menu"}</span>
            <img
              alt="Andrei Bites Corner logo"
              className="rider-mobile-logo object-cover drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
              src={officialLogo}
            />
          </button>
          <h1 className="hidden font-['Work_Sans'] truncate text-base font-black uppercase italic tracking-widest text-[#ba1a1a] md:block sm:text-xl lg:text-2xl">
            ANDREI BITES
          </h1>
          <div className="hidden items-center rounded-full border border-white/5 bg-surface-container-lowest px-4 py-2 md:flex">
            <span className="material-symbols-outlined mr-2 text-zinc-500">search</span>
            <input
              className="w-64 border-none bg-transparent text-sm text-on-surface-variant focus:ring-0"
              placeholder="Search orders..."
              type="text"
            />
          </div>
        </div>
        <div className="flex items-center gap-3 sm:gap-6">
          <RiderLiveOrderNotifications
            buttonClassName="text-zinc-400 transition-colors hover:text-white"
            iconClassName="material-symbols-outlined text-[22px]"
            onViewOrders={() => handleSidebarNavigation(onNavigateDeliveries)}
            riderId={riderId}
          />
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-bold uppercase tracking-tighter text-white">
                {riderDisplayName}
              </p>
              <p className="text-[10px] text-[#f5eff7]">ID: {String(riderId)}</p>
            </div>
          </div>
        </div>
      </header>

      {isMobileSidebarOpen ? (
        <button
          aria-label="Close sidebar"
          className="fixed inset-0 z-30 bg-black/70 md:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
          type="button"
        />
      ) : null}

      <div className="flex h-screen pt-20">
        {/* Side Navigation Bar */}
        <aside className={`rider-sidebar fixed left-0 top-0 z-40 mt-20 flex h-screen flex-col border-r border-white/5 bg-[#322f35] py-8 shadow-2xl shadow-black/50 transition-transform duration-300 dark:bg-[#322f35] ${isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0`}>
          <div className="mb-10 flex items-center gap-4 px-8">
            <div className="h-12 w-12 overflow-hidden rounded-full bg-surface-container-highest">
              <img
                alt="Rider Profile Picture"
                className="h-full w-full object-cover"
                src={riderProfileImageUrl}
              />
            </div>
            <div>
              <h3 className="font-headline text-sm font-bold uppercase tracking-tight text-[#000000]">
                {riderDisplayName}
              </h3>
              <p className="font-body text-xs text-[#000000]">ID: {String(riderId)}</p>
            </div>
          </div>

          <nav className="flex-grow">
            <button
              className="tap-highlight-none my-1 flex w-full items-center gap-4 rounded-r-full px-8 py-4 text-zinc-500 transition-all duration-300 hover:translate-x-1 hover:bg-white/5 active:scale-[0.98]"
              onClick={() => handleSidebarNavigation(onNavigateDashboard)}
              type="button"
            >
              <span className="material-symbols-outlined">dashboard</span>
              <span className="font-['Lexend'] text-sm font-medium tracking-normal">Dashboard</span>
            </button>
            <button
              className="tap-highlight-none my-1 flex w-full items-center gap-4 rounded-r-full px-8 py-4 text-zinc-500 transition-all duration-300 hover:translate-x-1 hover:bg-white/5 active:scale-[0.98]"
              onClick={() => handleSidebarNavigation(onNavigateEarnings)}
              type="button"
            >
              <span className="material-symbols-outlined">payments</span>
              <span className="font-['Lexend'] text-sm font-medium tracking-normal">Earnings</span>
            </button>
            <button
              className="tap-highlight-none my-1 flex w-full items-center gap-4 rounded-r-full border-l-4 border-white bg-gradient-to-r from-[#ba1a1a] to-[#765b00] px-8 py-4 text-white active:scale-[0.98]"
              onClick={() => handleSidebarNavigation(onNavigateDeliveries)}
              type="button"
            >
              <span className="material-symbols-outlined">local_shipping</span>
              <span className="font-['Lexend'] text-sm font-medium tracking-normal">Deliveries</span>
            </button>
            <button
              className="tap-highlight-none my-1 flex w-full items-center gap-4 rounded-r-full px-8 py-4 text-zinc-500 transition-all duration-300 hover:translate-x-1 hover:bg-white/5 active:scale-[0.98]"
              onClick={() => handleSidebarNavigation(onNavigateHistory)}
              type="button"
            >
              <span className="material-symbols-outlined">history</span>
              <span className="font-['Lexend'] text-sm font-medium tracking-normal">History</span>
            </button>
          </nav>

          <div className="mt-auto px-8 pb-12">
            <button
              aria-pressed={isOnline}
              className={`mb-8 w-full rounded-xl py-4 font-headline text-xs font-bold uppercase tracking-widest text-white transition-all active:scale-95 ${
                isOnline
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-emerald-600 hover:bg-emerald-700"
              }`}
              onClick={handleStatusToggle}
              type="button"
            >
              {isOnline ? "GO OFFLINE" : "GO ONLINE"}
            </button>
            <div className="space-y-2">
              <button
                className="flex items-center gap-4 py-2 text-sm text-zinc-500 transition-colors hover:text-white"
                onClick={() => handleSidebarNavigation(onOpenSettings)}
                type="button"
              >
                <span className="material-symbols-outlined">settings</span>
                <span>Settings</span>
              </button>
              <button
                className="flex items-center gap-4 py-2 text-sm text-zinc-500 transition-colors hover:text-white"
                onClick={() => handleSidebarNavigation(onOpenSupport)}
                type="button"
              >
                <span className="material-symbols-outlined">help_outline</span>
                <span>Support</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Canvas */}
        <main className="rider-main-content flex-1 overflow-y-auto md:ml-72">
          <div className="mx-auto max-w-7xl">
            <header className="mb-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h2 className="font-headline text-3xl font-extrabold uppercase tracking-tighter text-[#000000] sm:text-4xl">
                  Assigned Deliveries
                </h2>
                {ordersLoading ? (
                  <p className="mt-2 font-body text-zinc-500">Loading orders...</p>
                ) : (
                  <p className="mt-2 font-body text-zinc-500">
                    You have <span className="font-bold text-primary">{safeAssignedOrders.length} active order{safeAssignedOrders.length !== 1 ? "s" : ""}</span> on your route today.
                  </p>
                )}
                {riderResponseMessage && (
                  <p className="mt-3 inline-block rounded-lg border border-tertiary/30 bg-tertiary/10 px-3 py-2 text-xs text-tertiary">
                    {riderResponseMessage}
                  </p>
                )}
              </div>
              <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:w-auto lg:gap-4">
                <div className="rounded-xl border border-white/5 bg-surface-container px-6 py-3 text-center">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-[#494551]">
                    Total Est.
                  </p>
                  <p className="font-headline text-xl font-bold text-[#1d1b20]">{formatCurrencyAmount(totalEarnings)}</p>
                </div>
                <div className="rounded-xl border border-white/5 bg-surface-container px-6 py-3 text-center">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-[#494551]">
                    Time to Hub
                  </p>
                  <p className="font-headline text-xl font-bold text-[#1d1b20]">12 MIN</p>
                </div>
              </div>
            </header>

            <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
              {/* Orders List (Bento-style layout) */}
              <div className="space-y-6 xl:col-span-5">
                {ordersLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full"></div>
                  </div>
                ) : safeAssignedOrders.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <span className="material-symbols-outlined text-6xl text-zinc-600 mb-4">local_shipping</span>
                    <p className="text-zinc-500 text-lg">No orders assigned yet.</p>
                    <p className="text-sm text-zinc-600">Waiting for admin to assign deliveries...</p>
                  </div>
                ) : (
                  safeAssignedOrders.map((order, index) => {
                    try {
                      const safeOrder = order && typeof order === "object" ? order : {};
                      const orderData = formatOrderForDisplay(safeOrder, index);
                      const orderIdKey = safeOrder.order_id ?? safeOrder.id ?? orderData.id;
                      const isAcceptingThisOrder = acceptingOrderId === orderIdKey;
                      const isDecliningThisOrder = decliningOrderId === orderIdKey;
                      const isStartingThisOrder = startingNavigationOrderId === orderIdKey;
                      const isCompletingPickupThisOrder = pickupCompletingOrderId === orderIdKey;
                      const hasDestination = safeCompute(
                        () => hasResolvableDestination(safeOrder),
                        false,
                      );
                      const orderNavigationStep = safeCompute(
                        () => resolveNavigationStepForOrder(safeOrder),
                        "pickup",
                      );
                      const orderMapsDisabled =
                        isDecliningThisOrder || (orderNavigationStep === "delivery" && !hasDestination);
                      const proofOrderId = proofOrderContext?.order_id ?? proofOrderContext?.id;
                      const isProofOrderActive = isProofCameraOpen && proofOrderId === orderIdKey;
                      const canOpenDeliveryProof = orderData.navigationStarted;
                      const canCompletePickup =
                        orderData.acceptedReadyForPickup &&
                        !orderData.navigationStarted;
                      return (
                        <div
                          key={orderData.id}
                          className={`group relative ${orderData.isFirst ? "" : "rounded-xl border border-white/5 bg-surface-container p-6"}`}
                        >
                        {orderData.isFirst && (
                          <div className="absolute -inset-0.5 rounded-2xl bg-gradient-to-r from-primary-container to-secondary-container opacity-20 blur transition duration-500 group-hover:opacity-40" />
                        )}
                        <div className={`relative rounded-xl ${orderData.isFirst ? "border-l-4 border-primary bg-surface-container-high p-6" : ""}`}>
                          <div className="mb-6 flex items-start justify-between">
                            <div className="flex items-center gap-3">
                              <div className={`flex h-10 w-10 items-center justify-center rounded-full ${orderData.isFirst ? "bg-surface-container-highest" : "bg-surface-container-highest"}`}>
                                <span className={`material-symbols-outlined ${orderData.isFirst ? "text-primary" : "text-zinc-400"}`}>person</span>
                              </div>
                              <div>
                                <h4 className={`font-headline text-lg font-bold ${orderData.isFirst ? "text-[#1d1b20]" : "text-[#1d1b20]"}`}>
                                  {orderData.customerName}
                                </h4>
                                <p className="text-[10px] uppercase tracking-widest text-zinc-500">
                                  {orderData.refNumber}
                                </p>
                              </div>
                            </div>
                            <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${orderData.isFirst ? "border border-primary/40 bg-primary/15 text-primary" : "border border-zinc-400 bg-zinc-200 text-[#1d1b20]"}`}>
                              {orderData.acceptedReadyForPickup ? "ready for pickup" : orderData.status}
                            </span>
                          </div>

                          {orderData.isFirst ? (
                            <div className="mb-8 space-y-6">
                              <div className="relative flex gap-4">
                                <div className="flex flex-col items-center">
                                  <span className="material-symbols-outlined text-lg text-zinc-600">
                                    radio_button_checked
                                  </span>
                                  <div className="my-1 h-full w-0.5 bg-zinc-800" />
                                </div>
                                <div className="pb-2">
                                  <p className="text-[10px] font-bold uppercase text-zinc-500">Pickup</p>
                                  <p className="font-body font-semibold text-[#1d1b20]">Andrei Bites Corner</p>
                                  <p className="text-xs text-[#494551]">Andrei Location</p>
                                </div>
                              </div>
                              <div className="relative flex gap-4">
                                <div className="flex flex-col items-center">
                                  <span className="material-symbols-outlined text-lg text-zinc-600">
                                    restaurant_menu
                                  </span>
                                  <div className="my-1 h-full w-0.5 bg-zinc-800" />
                                </div>
                                <div className="pb-2">
                                  <p className="text-[10px] font-bold uppercase text-zinc-500">Order Items</p>
                                  <p className="font-body font-semibold text-[#1d1b20]">{orderData.items}</p>
                                </div>
                              </div>
                              <div className="flex gap-4">
                                <div className="flex flex-col items-center">
                                  <span className="material-symbols-outlined text-lg text-primary">location_on</span>
                                </div>
                                <div>
                                  <p className="text-[10px] font-bold uppercase text-zinc-500">
                                    Delivery Address
                                  </p>
                                  <p className="font-body font-semibold text-[#1d1b20]">
                                    {orderData.address}
                                  </p>
                                  <p className="text-xs text-[#1d1b20]">Order Amount: PHP {orderData.amount}</p>
                                </div>
                              </div>
                              
                            </div>
                          ) : (
                            <div className="mb-6 space-y-4">
                              <div className="flex items-center gap-3">
                                <span className="material-symbols-outlined text-sm text-zinc-600">storefront</span>
                                <p className="text-sm text-zinc-400">
                                  Andrei Bites Corner
                                </p>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="material-symbols-outlined text-sm text-zinc-600">restaurant_menu</span>
                                <p className="text-sm text-zinc-400">
                                  {orderData.items}
                                </p>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="material-symbols-outlined text-sm text-zinc-600">home</span>
                                <p className="text-sm text-zinc-400">
                                  {orderData.address}
                                </p>
                              </div>
                            </div>
                          )}

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <button
                              onClick={() => handleAcceptOrderReadyForPickup(safeOrder)}
                              className={`rounded-xl py-4 font-headline text-xs font-bold uppercase tracking-widest text-white shadow-lg shadow-black/20 transition-all active:scale-95 disabled:cursor-not-allowed ${
                                orderData.acceptedReadyForPickup || orderData.navigationStarted
                                  ? "bg-emerald-700"
                                  : "bg-gradient-to-br from-tertiary-container to-tertiary"
                              }`}
                              type="button"
                              disabled={
                                Boolean(acceptingOrderId) ||
                                Boolean(decliningOrderId) ||
                                orderData.acceptedReadyForPickup ||
                                orderData.navigationStarted
                              }
                            >
                              {orderData.navigationStarted
                                ? "Accepted"
                                : orderData.acceptedReadyForPickup
                                  ? "Admin Notified"
                                  : isAcceptingThisOrder
                                    ? "Notifying Admin..."
                                    : "Accept / Ready To Pickup"}
                            </button>
                            <button
                              onClick={() => handleViewCustomerAddress(safeOrder)}
                              className="rounded-xl bg-gradient-to-br from-primary-container to-secondary-container py-4 font-headline text-xs font-bold uppercase tracking-widest text-[#111111] shadow-lg shadow-black/20 transition-all active:scale-95 disabled:cursor-not-allowed"
                              type="button"
                              disabled={
                                orderData.navigationStarted ||
                                isStartingThisOrder ||
                                Boolean(decliningOrderId) ||
                                Boolean(acceptingOrderId)
                              }
                            >
                              {orderData.navigationStarted
                                ? "Navigation Started"
                                : isStartingThisOrder
                                  ? "Opening..."
                                  : "VIEW CUSTOMER ADDRESS"}
                            </button>
                            <button
                              onClick={() => handleOpenGoogleMapsToCustomer(safeOrder, orderNavigationStep)}
                              className="rounded-xl bg-surface-container-highest px-5 py-4 font-headline text-xs font-bold uppercase tracking-widest text-[#1d1b20] transition-all active:scale-95 disabled:cursor-not-allowed sm:col-span-2"
                              type="button"
                              disabled={orderMapsDisabled}
                            >
                              {orderNavigationStep === "pickup" ? "MAPS TO PICKUP" : "MAPS TO CUSTOMER"}
                            </button>
                          </div>
                          <button
                            onClick={() => handlePickupCompleteFromAssigned(safeOrder)}
                            className="mt-3 w-full rounded-xl border border-tertiary/50 bg-tertiary/15 px-5 py-4 font-headline text-xs font-bold uppercase tracking-widest text-tertiary transition-all active:scale-95 disabled:cursor-not-allowed"
                            type="button"
                            disabled={
                              !canCompletePickup ||
                              Boolean(acceptingOrderId) ||
                              Boolean(decliningOrderId) ||
                              isStartingThisOrder ||
                              proofSaving ||
                              isCompletingPickupThisOrder
                            }
                          >
                            {isCompletingPickupThisOrder ? "Updating..." : "Pickup Complete"}
                          </button>
                          {orderData.navigationStarted ? (
                            <p className="mt-2 text-[10px] font-bold uppercase tracking-widest text-[#1d1b20]">
                              Pickup already completed.
                            </p>
                          ) : !orderData.acceptedReadyForPickup ? (
                            <p className="mt-2 text-[10px] font-bold uppercase tracking-widest text-[#1d1b20]">
                              Accept order first before pickup completion.
                            </p>
                          ) : null}
                          <button
                            onClick={() => handleOpenDeliveryProofForOrder(safeOrder)}
                            className="mt-3 w-full rounded-xl bg-gradient-to-br from-primary-container to-secondary-container px-5 py-4 font-headline text-xs font-bold uppercase tracking-widest text-[#111111] shadow-lg shadow-black/20 transition-all active:scale-95 disabled:cursor-not-allowed"
                            type="button"
                            disabled={
                              !canOpenDeliveryProof ||
                              Boolean(acceptingOrderId) ||
                              Boolean(decliningOrderId) ||
                              isStartingThisOrder ||
                              proofSaving
                            }
                          >
                            {isProofOrderActive ? "Proof Modal Open" : "Delivery Complete"}
                          </button>
                          {!canOpenDeliveryProof ? (
                            <p className="mt-2 text-[10px] font-bold uppercase tracking-widest text-[#1d1b20]">
                              Complete pickup first before delivery completion.
                            </p>
                          ) : null}
                          {!hasDestination ? (
                            <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-amber-200">
                              Delivery route unavailable: customer address is missing. Pickup route still works.
                            </p>
                          ) : null}
                        </div>
                        </div>
                      );
                    } catch (orderRenderError) {
                      console.error("Failed to render rider order card:", orderRenderError, order);
                      const fallbackId = String(order?.order_id ?? order?.id ?? `ROW-${index + 1}`);
                      return (
                        <div
                          key={fallbackId}
                          className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-200"
                        >
                          Failed to render order <span className="font-bold">{fallbackId}</span>. Check order data format.
                        </div>
                      );
                    }
                  })
                )}
              </div>

              {/* Live Traffic Map & Overlay */}
              <div className="relative h-[420px] overflow-hidden rounded-2xl border border-white/5 shadow-inner sm:h-[520px] xl:col-span-7 xl:h-[calc(100vh-280px)]">
                <div className="absolute inset-0 bg-zinc-900">
                  {shopMapEmbedUrl ? (
                    <iframe
                      aria-label={`${SHOP_NAME} live map`}
                      className="h-full w-full border-0 opacity-90"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      src={shopMapEmbedUrl}
                      title={`${SHOP_NAME} Map`}
                    />
                  ) : null}
                </div>

        
                

              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Live Navigation Modal */}
      {activeNavigation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm md:inset-auto md:right-0 md:top-20 md:bottom-0 md:left-72 md:z-30 md:rounded-0 md:bg-black">
          {/* Full Screen Navigation View */}
          <div className="relative h-full w-full overflow-hidden rounded-2xl md:rounded-none">
            {/* Live Leaflet Map */}
            <div
              ref={mapRef}
              className="absolute inset-0 h-full w-full"
              style={{ zIndex: 1 }}
            />

            {/* Loading Overlay */}
            {!mapReady && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-black">
                <div className="text-center">
                  <div className="animate-spin w-12 h-12 border-2 border-primary/30 border-t-primary rounded-full mx-auto mb-4"></div>
                  <p className="text-zinc-400 text-sm">Loading map...</p>
                </div>
              </div>
            )}

            {/* Top Navigation Bar (In Modal) */}
            <div className="absolute left-0 right-0 top-0 z-20 flex items-center justify-between border-b border-white/10 bg-black/40 px-4 py-3 backdrop-blur sm:px-6 sm:py-4">
              <div className="flex items-center gap-4">
                <button
                  onClick={handleExitNavigation}
                  className="flex h-10 w-10 items-center justify-center rounded-full transition-all hover:bg-white/10 active:scale-95"
                  type="button"
                >
                  <span className="material-symbols-outlined text-white">arrow_back</span>
                </button>
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">
                    {isViewOnlyAddressMode
                      ? "View Customer Address"
                      : deliveryStep === "pickup"
                        ? "Pickup Phase"
                        : "Delivery Phase"}
                  </p>
                  <p className="font-headline text-lg text-white">
                    {activeNavigation?.customer_name || "Delivery"}
                  </p>
                  <p className="max-w-sm truncate text-[10px] font-medium uppercase tracking-wide text-zinc-400">
                    Customer Address: {activeNavigationAddress}
                  </p>
                </div>
              </div>
              <div className="hidden md:flex items-center gap-3">
                <div className="flex max-w-[120px] items-end gap-2">
                  <div>
                    <p className="text-[9px] font-bold uppercase text-zinc-500">
                      {deliveryStep === "pickup" ? "Customer-Hub" : "Distance"}
                    </p>
                    <p className="font-headline text-lg text-white">{effectiveDistanceLabel} mi</p>
                  </div>
                </div>
                <div className="h-10 w-px bg-white/10" />
                <div>
                  <p className="text-[9px] font-bold uppercase text-zinc-500">
                    {deliveryStep === "pickup" ? "ETA to Hub" : "ETA"}
                  </p>
                  <p className="font-headline text-lg text-primary">{effectiveEtaLabel}</p>
                </div>
              </div>
            </div>

            {/* Step Indicator */}
            <div className="absolute left-3 right-3 top-20 z-20 rounded-xl border border-white/10 bg-black/50 p-4 backdrop-blur sm:left-6 sm:right-6 sm:top-24 md:left-auto md:right-6 md:w-80">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-full ${deliveryStep === "pickup" ? "bg-primary-container" : "bg-surface-container-highest"}`}>
                    <span className="material-symbols-outlined text-lg">
                      {deliveryStep === "pickup" ? "storefront" : "home"}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-zinc-400">
                      {deliveryStep === "pickup" ? "Pickup" : "Delivery"}
                    </p>
                    <p className="font-headline text-sm text-white">
                      {deliveryStep === "pickup"
                        ? SHOP_NAME
                        : activeNavigationAddress}
                    </p>
                    {deliveryStep === "pickup" ? (
                      <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-zinc-400">
                        Customer: {activeNavigationAddress}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Route Steps */}
              <div className="space-y-3 border-t border-white/5 pt-4">
                <div className="flex items-start gap-3">
                  <div className="mt-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary/20">
                    <div className="h-2 w-2 rounded-full bg-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-zinc-300">
                      {hasRiderGpsCoordinates ? "Current location acquired" : "Acquiring rider location..."}
                    </p>
                    <p className="text-[10px] text-zinc-500">
                      {hasRiderGpsCoordinates ? "GPS Lock: Strong" : "GPS Lock: Searching"}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="mt-1 flex h-5 w-5 items-center justify-center rounded-full border border-white/20 bg-white/5">
                    <span className="material-symbols-outlined text-xs text-zinc-400">
                      {effectiveRouteReady ? "check" : "schedule"}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-400">{effectiveStatusText}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Mobile Step Indicator */}
            <div className="absolute bottom-28 left-3 right-3 z-20 rounded-xl border border-white/10 bg-black/50 p-4 backdrop-blur md:hidden sm:bottom-32 sm:left-6 sm:right-6">
              <p className="mb-2 text-xs font-bold uppercase tracking-widest text-zinc-400">
                {deliveryStep === "pickup" ? "Pickup Address" : "Delivery Address"}
              </p>
              <p className="font-headline text-base text-white">
                {deliveryStep === "pickup"
                  ? SHOP_NAME
                  : activeNavigationAddress}
              </p>
              {deliveryStep === "pickup" ? (
                <p className="mt-2 text-[10px] font-medium uppercase tracking-wide text-zinc-400">
                  Customer: {activeNavigationAddress}
                </p>
              ) : null}
            </div>

            {/* Map Controls (Right side) */}
            <div className="absolute right-6 top-32 z-20 hidden flex-col gap-2 md:flex">
              <button
                className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-black/40 text-white transition-colors hover:bg-white/10 backdrop-blur"
                onClick={handleMapZoomIn}
                type="button"
              >
                <span className="material-symbols-outlined">add</span>
              </button>
              <button
                className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-black/40 text-white transition-colors hover:bg-white/10 backdrop-blur"
                onClick={handleMapZoomOut}
                type="button"
              >
                <span className="material-symbols-outlined">remove</span>
              </button>
              <button
                className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-on-secondary shadow-2xl shadow-primary/20 transition-all hover:scale-105 active:scale-95"
                onClick={handleMapRecenter}
                type="button"
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontVariationSettings: '"FILL" 1' }}
                >
                  my_location
                </span>
              </button>
            </div>

            {/* Bottom Action Panel */}
            <div className="absolute bottom-0 left-0 right-0 z-20 border-t border-white/10 bg-gradient-to-t from-black via-black/80 to-transparent p-4 pt-10 sm:p-6 sm:pt-12">
              <div className="mx-auto max-w-md space-y-4">
                {/* Route Details */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="rounded-lg bg-white/5 p-3 text-center">
                    <p className="text-[10px] font-bold uppercase text-zinc-400">
                      {deliveryStep === "pickup" ? "Customer-Hub" : "Distance"}
                    </p>
                    <p className="mt-1 font-headline text-lg text-white">{effectiveDistanceLabel} mi</p>
                  </div>
                  <div className="rounded-lg bg-white/5 p-3 text-center">
                    <p className="text-[10px] font-bold uppercase text-zinc-400">
                      {deliveryStep === "pickup" ? "ETA to Hub" : "Time"}
                    </p>
                    <p className="mt-1 font-headline text-lg text-primary">{effectiveEtaLabel}</p>
                  </div>
                  <div className="rounded-lg bg-white/5 p-3 text-center">
                    <p className="text-[10px] font-bold uppercase text-zinc-400">Speed</p>
                    <p className="mt-1 font-headline text-lg text-white">{routeSpeedLabel} mph</p>
                  </div>
                </div>

                <div className="space-y-3 rounded-xl border border-white/10 bg-black/35 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                    Rider Logistics Note
                  </p>
                  <textarea
                    className="w-full resize-none rounded-lg border border-white/10 bg-black/40 p-3 text-xs text-white placeholder:text-zinc-500 focus:border-primary focus:ring-1 focus:ring-primary"
                    onChange={(event) => setDelayNote(event.target.value)}
                    placeholder="Example: Pickup delay. Motorcycle had a temporary issue. Estimated delay: 10 minutes."
                    rows={2}
                    value={delayNote}
                  />
                  <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                    <button
                      className="rounded-lg border border-white/20 bg-white/5 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-zinc-200 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                      disabled={delayNoteSubmitting}
                      onClick={handleSubmitDelayNote}
                      type="button"
                    >
                      {delayNoteSubmitting ? "Sending..." : "Send Note to Admin"}
                    </button>
                    <p className="text-right text-[10px] text-tertiary">{delayNoteStatus}</p>
                  </div>
                </div>

                <button
                  onClick={() => handleOpenGoogleMapsToCustomer(activeNavigation, deliveryStep)}
                  className="w-full rounded-xl border border-white/20 bg-white/10 py-3 font-headline text-xs font-bold uppercase tracking-widest text-zinc-100 transition-all hover:bg-white/20 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                  type="button"
                  disabled={isDeliveryPhaseActive && !activeNavigationHasDestination}
                >
                  OPEN IN GOOGLE MAPS
                </button>
                {isDeliveryPhaseActive && !activeNavigationHasDestination ? (
                  <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-amber-200">
                    {MISSING_DESTINATION_MESSAGE}
                  </p>
                ) : null}

                {/* Action Buttons */}
                <div className="flex flex-col gap-3 pt-4 sm:flex-row">
                  <button
                    onClick={handleCompleteStep}
                    className="flex-1 rounded-xl bg-gradient-to-br from-primary-container to-secondary-container py-4 font-headline text-xs font-bold uppercase tracking-widest text-[#111111] shadow-lg shadow-black/20 transition-all hover:scale-105 active:scale-95"
                    type="button"
                    disabled={completingStep || proofSaving || isViewOnlyAddressMode}
                  >
                    {isViewOnlyAddressMode
                      ? "View Only Mode"
                      : completingStep
                      ? "Updating Status..."
                      : deliveryStep === "pickup"
                        ? "Pickup Complete"
                        : "Delivery Complete"}
                  </button>
                  <button
                    onClick={handleExitNavigation}
                    className="rounded-xl border border-white/20 bg-white/5 px-6 py-4 font-headline text-xs font-bold uppercase tracking-widest text-zinc-300 transition-all hover:bg-white/10 active:scale-95 backdrop-blur"
                    type="button"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {isProofCameraOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#17131b]/90 p-3 sm:p-4">
          <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-[#c4becc] bg-[#f2eef5] p-4 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h3 className="font-headline text-xl font-black uppercase tracking-tight text-[#1f1b24] sm:text-2xl">
                  Capture Delivery Proof
                </h3>
                <p className="mt-1 text-[11px] uppercase tracking-widest text-[#4f4958] sm:text-xs">
                  Capture the delivered product before confirming completion
                </p>
              </div>
              <button
                className="rounded-full p-2 text-[#4f4958] transition-colors hover:bg-[#e2dce8] hover:text-[#1f1b24]"
                onClick={closeProofCamera}
                type="button"
                disabled={proofSaving}
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-3">
              <div className="overflow-hidden rounded-xl border border-[#bcb5c7] bg-black">
                {capturedProofImage ? (
                  <img
                    alt="Captured delivery proof"
                    src={capturedProofImage}
                    className="h-56 w-full object-cover sm:h-72"
                  />
                ) : (
                  <video
                    ref={proofVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="h-56 w-full object-cover sm:h-72"
                  />
                )}
              </div>
              <p className="text-xs text-[#4f4958]">
                {capturedProofImage
                  ? "Proof image ready. You can confirm delivery now."
                  : "Live camera preview. Capture a snapshot or upload an image."}
              </p>
            </div>
            <canvas ref={proofCanvasRef} className="hidden" />
            <input
              ref={proofCameraFileInputRef}
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(event) => handleProofFileSelected(event, "Camera photo")}
              type="file"
            />
            <input
              ref={proofUploadFileInputRef}
              accept="image/*"
              className="hidden"
              onChange={(event) => handleProofFileSelected(event, "Uploaded image")}
              type="file"
            />

            <div className="mt-4 rounded-xl border border-[#bcb5c7] bg-[#a29da7] p-4">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#3d3746]">Subtotal</p>
                <p className="font-headline text-lg text-white">{formatCurrencyAmount(proofSubtotalAmount)}</p>
              </div>
              <div className="mt-3">
                <label className="mb-2 block text-[10px] font-bold uppercase tracking-widest text-[#3d3746]">
                  Total Amount Delivered (Saved to orders.subtotal)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#d9d6de]">
                    PHP
                  </span>
                  <input
                    className="w-full rounded-lg border border-[#8a8492] bg-[#66626b] py-2 pl-7 pr-3 text-sm text-white placeholder:text-[#d9d6de] focus:border-[#8b1f26] focus:ring-1 focus:ring-[#8b1f26]"
                    inputMode="decimal"
                    onChange={(event) => setDeliveredTotalInput(event.target.value)}
                    placeholder="Enter final total amount"
                    type="text"
                    value={deliveredTotalInput}
                  />
                </div>
              </div>
            </div>

            {proofCaptureError ? (
              <p className="mt-4 rounded-lg border border-[#ba1a1a] bg-[#ffe5e5] px-3 py-2 text-xs text-[#8c1212]">
                {proofCaptureError}
              </p>
            ) : null}
            {proofCaptureStatus ? (
              <p className="mt-4 rounded-lg border border-[#4a5f2a] bg-[#e8f4dd] px-3 py-2 text-xs text-[#2f4a14]">
                {proofCaptureStatus}
              </p>
            ) : null}

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <button
                className="w-full rounded-xl border border-[#bcb5c7] bg-[#ebe6f1] px-5 py-3 text-xs font-bold uppercase tracking-widest text-[#4f4958] transition-colors hover:bg-[#e0dae8]"
                onClick={() => {
                  if (capturedProofImage) {
                    setCapturedProofImage("");
                    setProofCaptureStatus("");
                    setProofCaptureError("");
                    return;
                  }

                  handleCaptureProofImage();
                }}
                type="button"
                disabled={proofSaving}
              >
                {capturedProofImage ? "Retake from Camera" : "Take Snapshot"}
              </button>
              <button
                className="w-full rounded-xl border border-[#ba1a1a] bg-[#c51a22] px-5 py-3 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#a0161c]"
                onClick={handleOpenProofCameraPicker}
                type="button"
                disabled={proofSaving}
              >
                Capture via Phone Camera
              </button>
              <button
                className="w-full rounded-xl border border-[#bcb5c7] bg-[#ebe6f1] px-5 py-3 text-xs font-bold uppercase tracking-widest text-[#4f4958] transition-colors hover:bg-[#e0dae8]"
                onClick={handleOpenProofUploadPicker}
                type="button"
                disabled={proofSaving}
              >
                Upload from Gallery
              </button>
              <button
                className="w-full rounded-xl bg-[#d38c94] px-6 py-3 text-xs font-bold uppercase tracking-widest text-white shadow-lg shadow-black/20 transition-all hover:bg-[#c57d86] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                onClick={handleConfirmDeliveryCompletion}
                type="button"
                disabled={!capturedProofImage || !hasValidDeliveredTotal || proofSaving}
              >
                {proofSaving ? "Saving..." : "Confirm Delivery Complete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {isDeliveryCompleteModalOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#17131b]/90 p-3 sm:p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#c4becc] bg-[#f2eef5] p-4 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#5a6f39]">
                  Delivery Completed
                </p>
                <h3 className="mt-1 font-headline text-xl font-black uppercase tracking-tight text-[#1f1b24] sm:text-2xl">
                  Order Successfully Delivered
                </h3>
                <p className="mt-2 text-xs text-[#4f4958]">
                  Proof image was saved in Supabase `order_items` and delivery status was finalized.
                </p>
              </div>
              <button
                className="rounded-full p-2 text-[#4f4958] transition-colors hover:bg-[#e2dce8] hover:text-[#1f1b24]"
                onClick={closeDeliveryCompleteModal}
                type="button"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-[#bcb5c7] bg-[#a29da7] p-4 sm:grid-cols-3">
              <div className="rounded-lg bg-[#66626b] p-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#d9d6de]">Order ID</p>
                <p className="mt-1 font-headline text-sm text-white">{deliveryCompleteDetails?.orderId ?? "N/A"}</p>
              </div>
              <div className="rounded-lg bg-[#66626b] p-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#d9d6de]">Delivered Total</p>
                <p className="mt-1 font-headline text-sm text-white">
                  {deliveryCompleteDetails?.deliveredAmountLabel ?? "PHP 0.00"}
                </p>
              </div>
              <div className="rounded-lg bg-[#66626b] p-3 sm:col-span-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#d9d6de]">Proof Status</p>
                <p className="mt-1 text-xs font-bold uppercase tracking-wider text-[#d6ffab]">Captured & Saved</p>
              </div>
            </div>

            <div className="mt-3 rounded-lg border border-[#bcb5c7] bg-[#ebe6f1] px-3 py-2">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#4f4958]">Delivered Items</p>
              <p className="mt-1 text-xs text-[#4f4958]">{deliveryCompleteDetails?.deliveredItemsLabel ?? "Delivered items"}</p>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                className="w-full rounded-xl bg-[#c51a22] px-6 py-3 text-xs font-bold uppercase tracking-widest text-white shadow-lg shadow-black/20 transition-colors hover:bg-[#a0161c] sm:w-auto"
                onClick={closeDeliveryCompleteModal}
                type="button"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default RiderDeskDeliveries;



