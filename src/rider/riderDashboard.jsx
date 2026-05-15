import { useState, useEffect, useMemo, useRef } from "react";
import "./rider.css";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import officialLogo from "../assets/OFFICAL-LOGO.png";
import { fetchRiderAssignedOrders, fetchRiderCommissionEarnings } from "../createClient.js";
import RiderLiveOrderNotifications from "./rider-live-order-notifications.jsx";
import { resolveRiderProfileImageUrl } from "./rider-profile.js";

const normalizeOrderAmount = (rawAmount) => {
  const parsedAmount = Number(rawAmount);
  if (!Number.isFinite(parsedAmount)) return 0;
  return parsedAmount;
};

const formatCurrency = (value) => {
  const amount = Number(value);
  return Number.isFinite(amount) ? `PHP ${amount.toFixed(2)}` : "PHP 0.00";
};

const INVALID_LIVE_PIN_TEXT = /^(?:undefined|null|nan|n\/a|na)$/i;

const normalizeLivePinAreaLabel = (rawValue) => {
  const value = String(rawValue ?? "").trim();
  if (!value || INVALID_LIVE_PIN_TEXT.test(value)) {
    return "";
  }

  const compactValue = value.replace(/\s+/g, " ").trim();
  const coordinateMatch = compactValue.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (coordinateMatch) {
    const latitude = Number(coordinateMatch[1]);
    const longitude = Number(coordinateMatch[2]);
    if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
      return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
    }
  }

  const segments = compactValue
    .split(",")
    .map((segment) => segment.trim())
    .filter(Boolean);
  if (segments.length >= 2) {
    return `${segments[0]}, ${segments[1]}`;
  }
  if (segments.length === 1) {
    return segments[0];
  }

  return compactValue;
};

const buildHighDemandSnapshot = (orders = []) => {
  const demandCounter = new Map();

  for (const order of orders) {
    const areaLabel = normalizeLivePinAreaLabel(order?.live_pin);
    if (!areaLabel) {
      continue;
    }

    demandCounter.set(areaLabel, (demandCounter.get(areaLabel) ?? 0) + 1);
  }

  const sortedDemandAreas = Array.from(demandCounter.entries()).sort((a, b) => b[1] - a[1]);
  if (sortedDemandAreas.length === 0) {
    return {
      label: "No live pin data yet",
      count: 0,
    };
  }

  const [label, count] = sortedDemandAreas[0];
  return {
    label,
    count,
  };
};

const parseLivePinCoordinates = (rawValue) => {
  const value = String(rawValue ?? "").trim();
  if (!value || INVALID_LIVE_PIN_TEXT.test(value)) {
    return null;
  }

  const coordinateMatch = value.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
  if (!coordinateMatch) {
    return null;
  }

  const latitude = Number(coordinateMatch[1]);
  const longitude = Number(coordinateMatch[2]);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return null;
  }

  return { latitude, longitude };
};

const buildLivePinMapData = (orders = []) => {
  const points = [];
  const demandCounter = new Map();

  for (const order of orders) {
    const coordinates = parseLivePinCoordinates(order?.live_pin);
    if (!coordinates) {
      continue;
    }

    const areaLabel = normalizeLivePinAreaLabel(order?.live_pin);
    const demandKey = `${coordinates.latitude.toFixed(4)},${coordinates.longitude.toFixed(4)}`;
    demandCounter.set(demandKey, (demandCounter.get(demandKey) ?? 0) + 1);

    points.push({
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
      areaLabel: areaLabel || demandKey,
      orderId: String(order?.order_id_custom ?? order?.reference ?? order?.order_id ?? order?.id ?? "").trim(),
    });
  }

  let hotspot = null;
  for (const point of points) {
    const key = `${point.latitude.toFixed(4)},${point.longitude.toFixed(4)}`;
    const count = demandCounter.get(key) ?? 0;
    if (!hotspot || count > hotspot.count) {
      hotspot = {
        latitude: point.latitude,
        longitude: point.longitude,
        areaLabel: point.areaLabel,
        count,
      };
    }
  }

  return {
    points,
    hotspot,
  };
};

function RiderDashboard({
  onNavigateDashboard,
  onNavigateEarnings,
  onNavigateDeliveries,
  onNavigateHistory,
  onOpenSettings,
  onOpenSupport,
  onGoOffline,
  onStartDelivery,
  riderUser,
}) {
  const [isOnline, setIsOnline] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [assignedOrders, setAssignedOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [earningsSummary, setEarningsSummary] = useState({
    todayCommission: 0,
    thisWeekDeliveries: 0,
    completedDeliveries: 0,
    syncedAt: "",
  });
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerLayerRef = useRef(null);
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

    return () => {
      isMounted = false;
    };
  }, [riderId]);

  // Keep dashboard shift earnings in sync with rider-desk-earnings page source
  useEffect(() => {
    let isMounted = true;

    const loadEarnings = async () => {
      if (!riderId || riderId === "N/A") {
        if (!isMounted) {
          return;
        }

        setEarningsSummary({
          todayCommission: 0,
          thisWeekDeliveries: 0,
          completedDeliveries: 0,
          syncedAt: "",
        });
        return;
      }

      const { earnings, error } = await fetchRiderCommissionEarnings(riderId, {
        limit: 800,
      });

      if (!isMounted || error || !earnings) {
        return;
      }

      setEarningsSummary({
        todayCommission: Number(earnings.todayCommission ?? 0),
        thisWeekDeliveries: Number(earnings.thisWeekDeliveries ?? 0),
        completedDeliveries: Number(earnings.completedDeliveries ?? 0),
        syncedAt: String(earnings.syncedAt ?? ""),
      });
    };

    loadEarnings();
    const refreshTimer = window.setInterval(loadEarnings, 8000);

    return () => {
      isMounted = false;
      window.clearInterval(refreshTimer);
    };
  }, [riderId]);

  // Get the first active order
  const activeOrder = assignedOrders.length > 0 ? assignedOrders[0] : null;
  const shiftEarningsToday = Number(earningsSummary.todayCommission ?? 0);
  const deliveriesCompletedLabel = Number(earningsSummary.completedDeliveries ?? 0);
  const thisWeekDeliveriesLabel = Number(earningsSummary.thisWeekDeliveries ?? 0);
  const livePinMapData = useMemo(() => buildLivePinMapData(assignedOrders), [assignedOrders]);
  const highDemandArea = useMemo(() => {
    if (livePinMapData.hotspot) {
      return {
        label: livePinMapData.hotspot.areaLabel,
        count: livePinMapData.hotspot.count,
      };
    }
    return buildHighDemandSnapshot(assignedOrders);
  }, [assignedOrders, livePinMapData]);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) {
      return;
    }

    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    markerLayerRef.current = L.layerGroup().addTo(map);
    map.setView([7.945463, 125.247645], 13);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markerLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const markerLayer = markerLayerRef.current;
    if (!map || !markerLayer) {
      return;
    }

    markerLayer.clearLayers();
    const bounds = [];
    const hotspotKey = livePinMapData.hotspot
      ? `${livePinMapData.hotspot.latitude.toFixed(4)},${livePinMapData.hotspot.longitude.toFixed(4)}`
      : "";

    for (const point of livePinMapData.points) {
      const pointKey = `${point.latitude.toFixed(4)},${point.longitude.toFixed(4)}`;
      const isHotspotPoint = hotspotKey && pointKey === hotspotKey;

      const marker = L.circleMarker([point.latitude, point.longitude], {
        radius: isHotspotPoint ? 8 : 5,
        color: isHotspotPoint ? "#765b00" : "#ba1a1a",
        fillColor: isHotspotPoint ? "#765b00" : "#ba1a1a",
        fillOpacity: 0.9,
        weight: 1,
      });

      marker.bindPopup(
        `<strong>${point.areaLabel}</strong><br/>Live pin${point.orderId ? ` • Order ${point.orderId}` : ""}`,
      );
      marker.addTo(markerLayer);
      bounds.push([point.latitude, point.longitude]);
    }

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [30, 30], maxZoom: 16 });
    } else {
      map.setView([7.945463, 125.247645], 13);
    }
  }, [livePinMapData]);

  const handleStatusToggle = () => {
    if (isOnline) {
      setIsOnline(false);
      onGoOffline?.();
      return;
    }

    setIsOnline(true);
  };

  const handleSidebarNavigation = (navigate) => {
    setIsMobileSidebarOpen(false);
    navigate?.();
  };

  const handleFocusHighDemandArea = () => {
    const map = mapInstanceRef.current;
    const hotspot = livePinMapData.hotspot;
    if (!map || !hotspot) {
      return;
    }

    map.setView([hotspot.latitude, hotspot.longitude], 16, {
      animate: true,
    });
  };

  return (
    <div className="rider-shell rider-customer-theme rider-dashboard-page font-body overflow-hidden">
      {/* TopAppBar */}
      <header className="rider-topbar fixed top-0 z-50 flex w-full items-center justify-between border-b border-outline-variant bg-surface px-4 sm:px-6 md:px-8">
        <div className="flex items-center gap-3 sm:gap-8">
          <button
            className="rider-mobile-menu-btn flex items-center gap-3 rounded-full border border-outline-variant bg-surface-container-lowest px-5 py-3.5 font-headline text-xs font-black tracking-widest text-on-surface uppercase shadow-sm transition hover:bg-surface-container md:hidden"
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
          <span className="hidden font-['Work_Sans'] truncate text-base font-black uppercase italic tracking-widest text-error md:inline sm:text-xl lg:text-2xl">
            ANDREI BITES
          </span>
         
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <RiderLiveOrderNotifications
            buttonClassName="scale-95 text-on-surface-variant transition-transform hover:text-on-surface active:opacity-80"
            iconClassName="material-symbols-outlined text-[22px]"
            onViewOrders={() => handleSidebarNavigation(onNavigateDeliveries)}
            riderId={riderId}
          />
        </div>
      </header>

      {isMobileSidebarOpen ? (
        <button
          aria-label="Close sidebar"
          className="fixed inset-0 z-30 bg-surface-container-highest/30 md:hidden"
          onClick={() => setIsMobileSidebarOpen(false)}
          type="button"
        />
      ) : null}

      <div className="flex min-h-screen pt-20">
        {/* SideNavBar */}
        <aside className={`rider-sidebar fixed left-0 top-0 z-40 mt-20 flex h-screen flex-col border-r border-outline-variant bg-surface-container-lowest py-8 shadow-xl transition-transform duration-300 ${isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0`}>
          <div className="mb-10 flex items-center gap-4 px-8">
            <div className="h-12 w-12 overflow-hidden rounded-full bg-surface-container-highest">
              <img
                alt="Rider Profile Picture"
                className="h-full w-full object-cover"
                src={riderProfileImageUrl}
              />
            </div>
            <div>
              <h3 className="rider-profile-name font-headline text-sm font-bold uppercase tracking-tight text-on-surface">
                {riderDisplayName}
              </h3>
              <p className="rider-profile-id font-body text-xs text-on-surface-variant">ID: {String(riderId)}</p>
            </div>
          </div>

          <nav className="flex-grow">
            <button
              className="tap-highlight-none my-1 flex w-full items-center gap-4 rounded-r-full border-l-4 border-surface bg-error px-8 py-4 text-white active:scale-[0.98]"
              onClick={() => handleSidebarNavigation(onNavigateDashboard)}
              type="button"
            >
              <span className="material-symbols-outlined">dashboard</span>
              <span className="font-['Lexend'] text-sm font-medium tracking-normal">Dashboard</span>
            </button>
            <button
              className="tap-highlight-none my-1 flex w-full items-center gap-4 rounded-r-full px-8 py-4 text-on-surface-variant transition-all duration-300 hover:translate-x-1 hover:bg-white/5 active:scale-[0.98]"
              onClick={() => handleSidebarNavigation(onNavigateEarnings)}
              type="button"
            >
              <span className="material-symbols-outlined">payments</span>
              <span className="font-['Lexend'] text-sm font-medium tracking-normal">Earnings</span>
            </button>
            <button
              className="tap-highlight-none my-1 flex w-full items-center gap-4 rounded-r-full px-8 py-4 text-on-surface-variant transition-all duration-300 hover:translate-x-1 hover:bg-white/5 active:scale-[0.98]"
              onClick={() => handleSidebarNavigation(onNavigateDeliveries)}
              type="button"
            >
              <span className="material-symbols-outlined">local_shipping</span>
              <span className="font-['Lexend'] text-sm font-medium tracking-normal">Deliveries</span>
            </button>
            <button
              className="tap-highlight-none my-1 flex w-full items-center gap-4 rounded-r-full px-8 py-4 text-on-surface-variant transition-all duration-300 hover:translate-x-1 hover:bg-white/5 active:scale-[0.98]"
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
                className="flex items-center gap-4 py-2 text-sm text-on-surface-variant transition-colors hover:text-error"
                onClick={() => handleSidebarNavigation(onOpenSettings)}
                type="button"
              >
                <span className="material-symbols-outlined">settings</span>
                <span>Settings</span>
              </button>
              <button
                className="flex items-center gap-4 py-2 text-sm text-on-surface-variant transition-colors hover:text-error"
                onClick={() => handleSidebarNavigation(onOpenSupport)}
                type="button"
              >
                <span className="material-symbols-outlined">help_outline</span>
                <span>Support</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="rider-main-content flex-1 overflow-y-auto bg-surface md:ml-72">
          {/* Bento Grid Layout */}
          <div className="mx-auto grid max-w-7xl grid-cols-12 gap-4 sm:gap-6 lg:gap-8">
            {/* Status & Velocity Header */}
            <div className="col-span-12 mb-2 flex flex-col gap-3 sm:mb-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="font-headline text-3xl font-black uppercase tracking-tighter text-on-surface sm:text-4xl lg:text-5xl">
                  Andrei <span className="text-error italic">Bites</span>
                </h1>
                <p className="mt-2 font-label text-on-surface-variant">
                  Shift active &bull; {deliveriesCompletedLabel} deliveries completed
                </p>
              </div>
             
            </div>

            {/* Earnings Bento Card */}
            <div className="group relative col-span-12 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest p-5 sm:p-6 lg:col-span-4 lg:p-8">
              <div className="absolute right-0 top-0 p-8">
                <span className="material-symbols-outlined rotate-12 text-6xl text-primary/20 transition-transform duration-500 group-hover:rotate-0">
                  payments
                </span>
              </div>
              <p className="mb-1 font-headline text-xs font-bold uppercase tracking-widest text-on-surface-variant">
                Shift Earnings
              </p>
              <h2 className="mb-6 font-headline text-4xl font-black text-on-surface sm:text-5xl lg:text-6xl">
                {formatCurrency(shiftEarningsToday)}
              </h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-on-surface-variant">Today&apos;s Commission</span>
                  <span className="font-semibold text-on-surface">{formatCurrency(shiftEarningsToday)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-on-surface-variant">This Week Deliveries</span>
                  <span className="font-bold text-primary">{thisWeekDeliveriesLabel}</span>
                </div>
                <div className="h-[1px] bg-outline-variant" />
                <button
                  className="rider-solid-white-btn w-full rounded-full bg-error py-3 text-xs font-bold transition-all hover:bg-error/90"
                  onClick={() => handleSidebarNavigation(onNavigateEarnings)}
                  type="button"
                >
                  VIEW BREAKDOWN
                </button>
                <p className="text-[10px] text-on-surface-variant">
                  {earningsSummary.syncedAt
                    ? `Synced ${new Date(earningsSummary.syncedAt).toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}`
                    : "Waiting for sync..."}
                </p>
              </div>
            </div>

            {/* Live Traffic Map Bento Card */}
            <div className="relative col-span-12 min-h-[350px] overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest lg:col-span-8">
              <div className="absolute inset-0 z-0" ref={mapContainerRef} />
              <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-surface-container/60 via-transparent to-transparent" />
              <div className="absolute left-6 top-6 z-20 flex flex-col gap-2">
                <div className="flex items-center gap-2 rounded-full border border-outline-variant bg-surface/80 px-4 py-2 backdrop-blur-xl">
                  <div className="h-2 w-2 rounded-full bg-primary" />
                  <span className="text-xs font-bold uppercase tracking-wider">High Demand Area</span>
                </div>
                <div className="flex items-center gap-2 rounded-full border border-outline-variant bg-surface/80 px-4 py-2 backdrop-blur-xl">
                  <div className="h-2 w-2 rounded-full bg-red-500" />
                  <span className="text-[10px] font-bold uppercase tracking-wider">Bullet markers: live pins</span>
                </div>
              </div>
              <div className="absolute bottom-4 left-4 right-4 z-20 flex justify-end sm:bottom-6 sm:left-6 sm:right-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="hidden rounded-lg border border-outline-variant bg-surface/80 p-4 backdrop-blur-xl sm:block">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                    Current Zone
                  </p>
                  <p className="text-sm font-semibold">{highDemandArea.label}</p>
                  <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-on-surface-variant">
                    {highDemandArea.count > 0
                      ? `${highDemandArea.count} order${highDemandArea.count > 1 ? "s" : ""} with live pin`
                      : "Waiting for demand activity"}
                  </p>
                </div>
                <button
                  className="rider-solid-white-btn flex h-14 w-14 items-center justify-center rounded-full bg-error shadow-lg transition-all hover:scale-105 hover:bg-error/90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={!livePinMapData.hotspot}
                  onClick={handleFocusHighDemandArea}
                  type="button"
                >
                  <span className="material-symbols-outlined">my_location</span>
                </button>
              </div>
            </div>

            {/* Active Tasks Card */}
            <div className="relative col-span-12 rounded-lg border border-outline-variant bg-surface-container-lowest p-5 sm:p-6 lg:col-span-7 lg:p-8">
              <div className="mb-8 flex items-center justify-between">
                <h3 className="font-headline text-xl font-bold uppercase tracking-tight">Active Task</h3>
                {ordersLoading ? (
                  <div className="rounded-full bg-surface-container-high px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-on-surface">
                    Loading...
                  </div>
                ) : activeOrder ? (
                  <div className="rounded-full bg-secondary-container px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-on-secondary-container">
                    In Progress
                  </div>
                ) : (
                  <div className="rounded-full bg-tertiary-container px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-on-tertiary-container">
                    No Active Orders
                  </div>
                )}
              </div>

              {ordersLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full"></div>
                </div>
              ) : activeOrder ? (
                <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
                  <div className="flex flex-col items-center">
                    <div className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-primary bg-surface">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                    </div>
                    <div className="my-2 h-20 w-0.5 bg-gradient-to-b from-primary to-tertiary" />
                    <div className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-tertiary bg-surface">
                      <div className="h-1.5 w-1.5 rounded-full bg-tertiary" />
                    </div>
                  </div>
                  <div className="flex-1 space-y-12">
                    <div>
                      <p className="mb-1 font-headline text-xs font-bold uppercase tracking-widest text-primary">
                        Pickup
                      </p>
                      <h4 className="text-xl font-bold">Andrei&apos;s Pizza Corner</h4>
                      <p className="text-sm text-on-surface-variant">{activeOrder.delivery_address || "Location not specified"}</p>
                    </div>
                    <div>
                      <p className="mb-1 font-headline text-xs font-bold uppercase tracking-widest text-tertiary">
                        Drop-off
                      </p>
                      <h4 className="text-xl font-bold">{activeOrder.customer_name || activeOrder.reference_number || "Customer"}</h4>
                      <p className="text-sm text-on-surface-variant">Ref: {activeOrder.order_id_custom || "Order #" + activeOrder.order_id}</p>
                    </div>
                  </div>
                  <div className="flex w-full flex-col items-center justify-center rounded-lg border border-outline-variant bg-surface p-6 text-center lg:w-1/3">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                      Total Amount
                    </p>
                    <span className="font-headline text-4xl font-black text-error">
                      {"\u20B1"}
                      {normalizeOrderAmount(activeOrder.total_amount ?? 0).toFixed(2)}
                    </span>
                    <p className="mt-2 text-[10px] italic text-on-surface-variant">{activeOrder.status || "assigned"}</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <span className="material-symbols-outlined text-6xl text-outline-variant mb-4">local_shipping</span>
                  <p className="text-on-surface-variant">No orders assigned yet.</p>
                  <p className="text-sm text-on-surface-variant">Waiting for admin to assign an order...</p>
                </div>
              )}
              {!ordersLoading && activeOrder && (
                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:gap-4">
                  <button
                    onClick={() => activeOrder && onStartDelivery?.(activeOrder)}
                    className="rider-solid-white-btn rider-complete-delivery-btn flex-1 rounded-xl bg-error py-4 font-headline text-sm font-bold uppercase tracking-widest shadow-lg transition-all hover:bg-error/90"
                    type="button"
                  >
                    Complete Delivery
                  </button>
                  <button
                    className="flex h-14 w-full items-center justify-center rounded-xl border border-outline-variant bg-surface-container-highest transition-colors hover:bg-surface-container-high sm:h-auto sm:w-16"
                    type="button"
                  >
                    <span className="material-symbols-outlined text-on-surface-variant">call</span>
                  </button>
                </div>
              )}
            </div>

            {/* Performance Stats Card */}
            <div className="col-span-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5">
              <div className="flex flex-col justify-between rounded-lg border border-outline-variant bg-surface-container-lowest p-6">
                <span className="material-symbols-outlined text-tertiary">timer</span>
                <div>
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                    Avg Speed
                  </p>
                  <p className="font-headline text-3xl font-bold">
                    34 <span className="font-label text-sm text-on-surface-variant">mph</span>
                  </p>
                </div>
              </div>
              <div className="flex flex-col justify-between rounded-lg border border-outline-variant bg-surface-container-lowest p-6">
                <span className="material-symbols-outlined text-primary">star</span>
                <div>
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                    Rating
                  </p>
                  <p className="font-headline text-3xl font-bold">4.98</p>
                </div>
              </div>
        
            </div>
          </div>
        </main>
      </div>

      {/* Floating Action for Mobile */}
      <div className="fixed bottom-8 right-8 z-50 md:hidden">
        <button
          className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-surface bg-primary-container text-white shadow-2xl shadow-black/50"
          type="button"
        >
          <span
            className="material-symbols-outlined"
            style={{ fontVariationSettings: '"FILL" 1' }}
          >
            add
          </span>
        </button>
      </div>
    </div>
  );
}

export default RiderDashboard;
