import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchMenuItemsFromSupabaseTable, fetchRecentOrders, markCashierOrderPreparing } from "../createClient.js";
import { startLoadingCap } from "../utils/loadingCap.js";
import "../staff/staff.css";
import CashierSidebar from "../staff/Sidebar.jsx";

const ORDERS_PAGE_SIZE = 10;

function parseNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  const parsed = Number(String(value ?? "").replace(/[^\d.-]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatCurrency(value) {
  const normalized = parseNumber(value);
  return `₱${normalized.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function readFirstText(...values) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return "";
}

function resolveStatus(rawOrder) {
  const normalizedStatus = readFirstText(
    rawOrder?.status,
    rawOrder?.order_status,
    rawOrder?.rider_status,
    rawOrder?.payment_status,
  )
    .toLowerCase()
    .replace(/[_-]+/g, " ");

  if (/(re order|reordered|re order request|replacement)/.test(normalizedStatus)) {
    return { key: "new", label: "Re-order" };
  }

  if (/(completed|delivered|served|paid|done|closed)/.test(normalizedStatus)) {
    return { key: "completed", label: "Completed" };
  }

  if (/(delivery|dispatch|transit|on the way|out for)/.test(normalizedStatus)) {
    return { key: "on_delivery", label: "On Delivery" };
  }

  if (/(preparing|processing|accepted|cooking|in progress|ready)/.test(normalizedStatus)) {
    return { key: "preparing", label: "Preparing" };
  }

  if (/(new|pending|waiting|queue|queued|created)/.test(normalizedStatus)) {
    return { key: "new", label: "New Order" };
  }

  return { key: "new", label: "New Order" };
}

function resolveOrderType(rawOrder) {
  const normalizedType = readFirstText(
    rawOrder?.order_type,
    rawOrder?.service_type,
    rawOrder?.fulfillment_type,
    rawOrder?.channel,
  )
    .toLowerCase()
    .replace(/[_-]+/g, " ");

  if (/(delivery|ship|rider)/.test(normalizedType)) {
    return { key: "delivery", label: "Delivery" };
  }

  if (/(dine in|dinein|table)/.test(normalizedType)) {
    return { key: "dine_in", label: "Dine In" };
  }

  if (/(takeaway|take away|pickup|pick up)/.test(normalizedType)) {
    return { key: "takeaway", label: "Takeaway" };
  }

  return { key: "delivery", label: "Delivery" };
}

function resolveTimestamp(rawOrder) {
  const dateValue = rawOrder?.created_at ?? rawOrder?.order_date ?? rawOrder?.updated_at ?? "";
  const timestamp = new Date(dateValue).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function formatTimeLabel(timestamp) {
  if (!timestamp) {
    return "No timestamp";
  }

  return new Date(timestamp).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatCurrencyForPdf(value) {
  const normalized = parseNumber(value);
  return `PHP ${normalized.toFixed(2)}`;
}

function escapePdfText(value) {
  return String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapPdfText(value, maxLength = 64) {
  const source = String(value ?? "").trim();

  if (!source) {
    return [];
  }

  const words = source.split(/\s+/);
  const lines = [];
  let currentLine = "";

  for (const word of words) {
    const nextLine = currentLine ? `${currentLine} ${word}` : word;

    if (nextLine.length <= maxLength) {
      currentLine = nextLine;
      continue;
    }

    if (currentLine) {
      lines.push(currentLine);
      currentLine = word;
      continue;
    }

    lines.push(word.slice(0, maxLength));
    currentLine = word.slice(maxLength);
  }

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines;
}

function buildOrderReceiptPdfBytes(order) {
  const receiptId = String(order?.displayId ?? "ORDER").replace(/[^\w-]+/g, "");
  const receiptDate = String(order?.timeLabel ?? "No timestamp");
  const customerName = String(order?.customerName ?? "Customer");
  const channelLabel = String(order?.channelLabel ?? "Online Delivery");
  const statusLabel = String(order?.statusLabel ?? "New Order");
  const totalAmount = formatCurrencyForPdf(order?.totalAmount ?? 0);
  const itemLines = Array.isArray(order?.items) && order.items.length > 0
    ? order.items
        .slice(0, 12)
        .map((item) => `${Math.max(1, Math.floor(parseNumber(item?.quantity)))}x ${String(item?.name ?? "Item").trim()}`)
    : wrapPdfText(order?.itemsSummary ?? "No item details", 64);
  const noteLines = wrapPdfText(order?.orderNotes ?? "", 64).slice(0, 4);
  const commands = [];
  const pushText = (fontName, fontSize, x, y, textValue) => {
    commands.push(`BT /${fontName} ${fontSize} Tf ${x} ${y} Td (${escapePdfText(textValue)}) Tj ET`);
  };

  commands.push("1 w");
  commands.push("0.10 0.10 0.10 RG");
  commands.push("36 40 540 712 re S");
  commands.push("1 1 1 rg");
  commands.push("48 52 516 688 re f");
  commands.push("0.10 0.10 0.10 RG");
  commands.push("48 52 516 688 re S");

  commands.push("0.12 0.12 0.16 rg");
  commands.push("48 678 516 62 re f");
  commands.push("0.12 0.12 0.16 RG");
  commands.push("48 678 516 62 re S");

  commands.push("1 1 1 rg");
  pushText("F2", 18, 64, 713, "ANDREI BITES CORNER");
  pushText("F1", 10, 64, 696, "Online Delivery Receipt");
  pushText("F1", 10, 420, 713, `Order: ${receiptId}`);
  pushText("F1", 10, 420, 696, `Date: ${receiptDate}`);

  commands.push("0.12 0.12 0.16 rg");
  commands.push("64 642 484 18 re f");
  commands.push("1 1 1 rg");
  pushText("F2", 10, 74, 647, "CUSTOMER DETAILS");

  commands.push("0 0 0 rg");
  pushText("F1", 10, 64, 624, `Customer: ${customerName}`);
  pushText("F1", 10, 64, 607, `Channel: ${channelLabel}`);
  pushText("F1", 10, 64, 590, `Status: ${statusLabel}`);

  commands.push("0.12 0.12 0.16 rg");
  commands.push("64 560 484 18 re f");
  commands.push("1 1 1 rg");
  pushText("F2", 10, 74, 565, "ITEM SUMMARY");

  commands.push("0.98 0.98 0.98 rg");
  commands.push("64 356 484 196 re f");
  commands.push("0.35 0.35 0.35 RG");
  commands.push("64 356 484 196 re S");

  commands.push("0 0 0 rg");
  let itemsY = 538;
  for (const line of itemLines) {
    pushText("F1", 10, 76, itemsY, `- ${line}`);
    itemsY -= 14;
    if (itemsY < 372) {
      break;
    }
  }

  if (noteLines.length > 0) {
    pushText("F2", 10, 64, 336, "NOTES");
    let noteY = 322;
    for (const line of noteLines) {
      pushText("F1", 9, 64, noteY, line);
      noteY -= 12;
      if (noteY < 286) {
        break;
      }
    }
  }

  commands.push("0.94 0.94 0.94 rg");
  commands.push("64 236 484 58 re f");
  commands.push("0.35 0.35 0.35 RG");
  commands.push("64 236 484 58 re S");
  commands.push("0 0 0 rg");
  pushText("F1", 10, 76, 270, "Total Amount");
  pushText("F2", 20, 76, 246, totalAmount);

  pushText("F1", 9, 64, 214, "Generated from Supabase online delivery orders.");
  pushText("F1", 9, 64, 200, "System-generated cashier copy.");

  const contentStream = commands.join("\n");
  const header = "%PDF-1.4\n";
  const objects = [];
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
  objects.push(
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n",
  );
  objects.push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
  objects.push("5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n");
  objects.push(`6 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`);

  const parts = [header];
  const offsets = [0];
  let offset = header.length;

  for (const objectText of objects) {
    offsets.push(offset);
    parts.push(objectText);
    offset += objectText.length;
  }

  const xrefStart = offset;
  const xrefRows = [`xref\n0 ${objects.length + 1}\n`, "0000000000 65535 f \n"];

  for (let index = 1; index <= objects.length; index += 1) {
    xrefRows.push(`${String(offsets[index]).padStart(10, "0")} 00000 n \n`);
  }

  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  parts.push(xrefRows.join(""));
  parts.push(trailer);

  return new TextEncoder().encode(parts.join(""));
}

function buildInitials(name) {
  const parts = String(name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return "CU";
  }

  const letters = parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "");
  return letters.join("") || "CU";
}

function parseItemTextEntry(entry, index) {
  const normalizedEntry = String(entry ?? "").trim();

  if (!normalizedEntry) {
    return null;
  }

  const trailingQuantityMatch = normalizedEntry.match(/^(.+?)\s*x\s*(\d+)$/i);
  if (trailingQuantityMatch) {
    return {
      name: trailingQuantityMatch[1].trim() || `Item ${index + 1}`,
      quantity: Math.max(1, Math.floor(parseNumber(trailingQuantityMatch[2]))),
    };
  }

  const leadingQuantityMatch = normalizedEntry.match(/^(\d+)\s*x\s*(.+)$/i);
  if (leadingQuantityMatch) {
    return {
      name: leadingQuantityMatch[2].trim() || `Item ${index + 1}`,
      quantity: Math.max(1, Math.floor(parseNumber(leadingQuantityMatch[1]))),
    };
  }

  const prefixedQuantityMatch = normalizedEntry.match(/^x\s*(\d+)\s*(.+)$/i);
  if (prefixedQuantityMatch) {
    return {
      name: prefixedQuantityMatch[2].trim() || `Item ${index + 1}`,
      quantity: Math.max(1, Math.floor(parseNumber(prefixedQuantityMatch[1]))),
    };
  }

  return {
    name: normalizedEntry || `Item ${index + 1}`,
    quantity: 1,
  };
}

function toParsedItemsArray(value) {
  if (Array.isArray(value)) {
    return value;
  }

  if (value && typeof value === "object") {
    return [value];
  }

  if (typeof value !== "string") {
    return null;
  }

  const trimmedValue = value.trim();

  if (!trimmedValue) {
    return null;
  }

  try {
    const firstPass = JSON.parse(trimmedValue);

    if (Array.isArray(firstPass)) {
      return firstPass;
    }

    if (firstPass && typeof firstPass === "object") {
      return [firstPass];
    }

    if (typeof firstPass === "string") {
      const secondPass = JSON.parse(firstPass);

      if (Array.isArray(secondPass)) {
        return secondPass;
      }

      if (secondPass && typeof secondPass === "object") {
        return [secondPass];
      }
    }
  } catch {
    return null;
  }

  return null;
}

function normalizeResolvedItems(items) {
  return (Array.isArray(items) ? items : [])
    .map((item, index) => ({
      name: readFirstText(item?.title, item?.name, item?.menu_name, item?.item_name, item?.product_name) || `Item ${index + 1}`,
      quantity: Math.max(1, Math.floor(parseNumber(item?.quantity ?? item?.qty ?? item?.item_qty ?? item?.count ?? 1))),
    }))
    .filter((item) => item.name);
}

function resolveMenuItemNameFromRow(menuRow) {
  return readFirstText(
    menuRow?.item_name,
    menuRow?.menu_name,
    menuRow?.product_name,
    menuRow?.title,
    menuRow?.name,
  );
}

function resolveMenuItemIdFromRow(menuRow) {
  const idCandidates = [menuRow?.menu_id, menuRow?.id, menuRow?.menuId, menuRow?.product_id, menuRow?.item_id];
  for (const candidate of idCandidates) {
    const parsed = Number(candidate);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return null;
}

function toMenuIdList(value) {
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
      const parsed = JSON.parse(trimmed);
      return toMenuIdList(parsed);
    } catch {
      return [];
    }
  }

  return trimmed
    .split(",")
    .map((entry) => Number(entry.trim()))
    .filter((entry) => Number.isFinite(entry) && entry > 0)
    .map((entry) => Math.floor(entry));
}

function resolveItemsFromMenuIds(rawOrder, menuNameById) {
  const idCandidates = [rawOrder?.menu_ids, rawOrder?.menu_id, rawOrder?.menuIds, rawOrder?.menuId];
  const menuIdList = idCandidates.flatMap((candidate) => toMenuIdList(candidate));

  if (menuIdList.length === 0) {
    return [];
  }

  const quantityById = new Map();
  menuIdList.forEach((menuId) => {
    quantityById.set(menuId, (quantityById.get(menuId) ?? 0) + 1);
  });

  return Array.from(quantityById.entries()).map(([menuId, quantity]) => ({
    name: menuNameById.get(menuId) || `Menu #${menuId}`,
    quantity,
  }));
}

function resolveItemsSummary(rawOrder, menuNameById = new Map()) {
  const rawSummary = readFirstText(
    rawOrder?.order_notes,
    rawOrder?.customer_notes,
    rawOrder?.notes,
    rawOrder?.items,
    rawOrder?.order_items,
  );
  const parsedJsonFields = [
    rawOrder?.order_notes,
    rawOrder?.customer_notes,
    rawOrder?.notes,
    rawOrder?.items,
    rawOrder?.order_items,
    rawOrder?.line_items,
    rawOrder?.cart_items,
    rawOrder?.menu_items,
    rawOrder?.items_json,
    rawOrder?.order_items_json,
    rawOrder?.line_items_json,
    rawOrder?.menu_items_json,
  ];

  for (const rawJsonField of parsedJsonFields) {
    const parsedItems = toParsedItemsArray(rawJsonField);
    const normalizedItems = normalizeResolvedItems(parsedItems);

    if (normalizedItems.length > 0) {
      return {
        summary: normalizedItems.map((item) => `${item.name} x${item.quantity}`).join(", "),
        count: normalizedItems.reduce((sum, item) => sum + item.quantity, 0),
        items: normalizedItems,
      };
    }
  }

  const parsedSummaryJson = toParsedItemsArray(rawSummary);
  const normalizedSummaryItems = normalizeResolvedItems(parsedSummaryJson);
  if (normalizedSummaryItems.length > 0) {
    return {
      summary: normalizedSummaryItems.map((item) => `${item.name} x${item.quantity}`).join(", "),
      count: normalizedSummaryItems.reduce((sum, item) => sum + item.quantity, 0),
      items: normalizedSummaryItems,
    };
  }

  const menuNamesFromColumns = readFirstText(
    rawOrder?.menu_names,
    rawOrder?.item_names,
    rawOrder?.menu_name,
    rawOrder?.item_name,
  );

  if (menuNamesFromColumns) {
    const parsedItems = menuNamesFromColumns
      .split(",")
      .map((entry, index) => parseItemTextEntry(entry, index))
      .filter(Boolean);

    if (parsedItems.length > 0) {
      return {
        summary: parsedItems.map((item) => `${item.name} x${item.quantity}`).join(", "),
        count: parsedItems.reduce((sum, item) => sum + item.quantity, 0),
        items: parsedItems,
      };
    }
  }

  const itemsFromMenuIds = resolveItemsFromMenuIds(rawOrder, menuNameById);
  if (itemsFromMenuIds.length > 0) {
    return {
      summary: itemsFromMenuIds.map((item) => `${item.name} x${item.quantity}`).join(", "),
      count: itemsFromMenuIds.reduce((sum, item) => sum + item.quantity, 0),
      items: itemsFromMenuIds,
    };
  }

  if (!rawSummary) {
    return {
      summary: "No items listed",
      count: 0,
      items: [],
    };
  }

  const parsedItems = rawSummary
    .split(",")
    .map((segment, index) => parseItemTextEntry(segment, index))
    .filter(Boolean).length;
  const normalizedTextItems = rawSummary
    .split(",")
    .map((segment, index) => parseItemTextEntry(segment, index))
    .filter(Boolean);

  return {
    summary: normalizedTextItems.map((item) => `${item.name} x${item.quantity}`).join(", ") || rawSummary,
    count:
      normalizedTextItems.reduce((sum, item) => sum + item.quantity, 0) ||
      parsedItems,
    items: normalizedTextItems,
  };
}

function resolveCashierScope() {
  if (typeof window === "undefined") {
    return {
      idSet: new Set(),
      normalizedName: "",
      displayName: "Cashier",
    };
  }

  try {
    const rawUser = localStorage.getItem("abc_cashier_user");
    const parsedUser = rawUser ? JSON.parse(rawUser) : null;
    const idCandidates = [
      parsedUser?.user_id,
      parsedUser?.id,
      parsedUser?.cashier_id,
      parsedUser?.cashierId,
    ]
      .map((value) => String(value ?? "").trim())
      .filter(Boolean);

    const displayName =
      [parsedUser?.first_name, parsedUser?.last_name].filter(Boolean).join(" ").trim() ||
      parsedUser?.name ||
      parsedUser?.full_name ||
      parsedUser?.employee_code ||
      parsedUser?.email ||
      "Cashier";

    return {
      idSet: new Set(idCandidates),
      normalizedName: String(displayName).trim().toLowerCase(),
      displayName,
    };
  } catch {
    return {
      idSet: new Set(),
      normalizedName: "",
      displayName: "Cashier",
    };
  }
}

function belongsToCashier(rawOrder, orderTypeKey, cashierScope) {
  if (orderTypeKey === "delivery") {
    return true;
  }

  const rowCashierIds = [
    rawOrder?.cashier_id,
    rawOrder?.cashier_user_id,
    rawOrder?.processed_by_id,
    rawOrder?.created_by,
    rawOrder?.staff_id,
  ]
    .map((value) => String(value ?? "").trim())
    .filter(Boolean);
  const rowCashierName = readFirstText(
    rawOrder?.cashier_name,
    rawOrder?.processed_by,
    rawOrder?.staff_name,
  ).toLowerCase();
  const hasCashierIdentity = rowCashierIds.length > 0 || Boolean(rowCashierName);

  if (cashierScope.idSet.size === 0 && !cashierScope.normalizedName) {
    return true;
  }

  if (rowCashierIds.some((id) => cashierScope.idSet.has(id))) {
    return true;
  }

  if (rowCashierName && cashierScope.normalizedName && rowCashierName === cashierScope.normalizedName) {
    return true;
  }

  return !hasCashierIdentity;
}

function resolvePersistedOrderId(rawOrder) {
  const candidates = [rawOrder?.order_id, rawOrder?.id];

  for (const candidate of candidates) {
    if (candidate === null || candidate === undefined || candidate === "") {
      continue;
    }

    const numericCandidate = Number(candidate);

    if (Number.isFinite(numericCandidate) && numericCandidate > 0) {
      return numericCandidate;
    }

    const textCandidate = String(candidate).trim();

    if (textCandidate) {
      return textCandidate;
    }
  }

  return null;
}

function resolveOrderSource(rawOrder, orderTypeKey) {
  const normalizedSource = readFirstText(
    rawOrder?.source,
    rawOrder?.channel,
    rawOrder?.order_origin,
    rawOrder?.origin,
    rawOrder?.platform,
    rawOrder?.app_source,
  )
    .toLowerCase()
    .replace(/[_-]+/g, " ");

  if (/(cashier|pos|counter|walk in|walkin|desk)/.test(normalizedSource)) {
    return {
      key: "cashier",
      label: "Cashier POS",
    };
  }

  if (
    orderTypeKey === "delivery" ||
    /(online|mobile|website|web|app|delivery|rider|grab|foodpanda)/.test(normalizedSource)
  ) {
    return {
      key: "online",
      label: "Online",
    };
  }

  if (/(customer|guest|member|client|user)/.test(normalizedSource)) {
    return {
      key: "customer",
      label: "Customer",
    };
  }

  return {
    key: "customer",
    label: "Customer",
  };
}

function resolveOrderIdentity(order) {
  return String(order?.persistedOrderId ?? order?.displayId ?? order?.id ?? "");
}

function isIncomingOnlineOrCustomerOrder(order) {
  if (!order) {
    return false;
  }

  return order.statusKey === "new";
}

function shouldDisplayInOnlineDeliveryTable(order) {
  if (!order) {
    return false;
  }

  return order.orderTypeKey === "delivery" && order.sourceKey === "online";
}

function normalizeRelationRows(value) {
  if (Array.isArray(value)) {
    return value.filter((entry) => entry && typeof entry === "object");
  }

  if (value && typeof value === "object") {
    return [value];
  }

  return [];
}

function resolveCustomerMobileNumber(rawOrder) {
  const normalizePhoneValue = (value) => {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }

    if (typeof value === "number" && Number.isFinite(value)) {
      return String(value);
    }

    return "";
  };

  const directCandidates = [
    rawOrder?.users_phone,
    rawOrder?.users?.phone,
    rawOrder?.user?.phone,
    rawOrder?.customer_mobile,
    rawOrder?.customer_phone,
    rawOrder?.mobile_number,
    rawOrder?.phone_number,
    rawOrder?.contact_number,
    rawOrder?.contact_no,
    rawOrder?.mobile,
    rawOrder?.phone,
  ];

  for (const candidate of directCandidates) {
    const normalizedPhone = normalizePhoneValue(candidate);
    if (normalizedPhone) {
      return normalizedPhone;
    }
  }

  const relationCandidates = [
    rawOrder?.customer,
    rawOrder?.customers,
    rawOrder?.user,
    rawOrder?.users,
    rawOrder?.profile,
    rawOrder?.profiles,
  ];

  for (const relationValue of relationCandidates) {
    const rows = normalizeRelationRows(relationValue);
    for (const row of rows) {
      const relationCandidates = [
        row?.phone,
        row?.mobile_number,
        row?.phone_number,
        row?.contact_number,
        row?.contact_no,
        row?.mobile,
      ];

      for (const candidate of relationCandidates) {
        const normalizedPhone = normalizePhoneValue(candidate);
        if (normalizedPhone) {
          return normalizedPhone;
        }
      }
    }
  }

  return "";
}

function resolveCustomerLocation(rawOrder) {
  const directLocation = readFirstText(
    rawOrder?.delivery_address,
    rawOrder?.order_address,
    rawOrder?.address,
    rawOrder?.customer_address,
    rawOrder?.full_address,
    rawOrder?.shipping_address,
    rawOrder?.dropoff_address,
    rawOrder?.location,
    rawOrder?.live_pin,
  );
  if (directLocation) {
    return directLocation;
  }

  const relationCandidates = [
    rawOrder?.customer,
    rawOrder?.customers,
    rawOrder?.user,
    rawOrder?.users,
    rawOrder?.profile,
    rawOrder?.profiles,
  ];

  for (const relationValue of relationCandidates) {
    const rows = normalizeRelationRows(relationValue);
    for (const row of rows) {
      const relationLocation = readFirstText(
        row?.delivery_address,
        row?.address,
        row?.customer_address,
        row?.full_address,
        row?.shipping_address,
        row?.location,
        row?.live_pin,
      );
      if (relationLocation) {
        return relationLocation;
      }
    }
  }

  return "";
}

function normalizeOrder(rawOrder, index, menuNameById = new Map()) {
  const timestamp = resolveTimestamp(rawOrder);
  const orderType = resolveOrderType(rawOrder);
  const status = resolveStatus(rawOrder);
  const sourceInfo = resolveOrderSource(rawOrder, orderType.key);
  const customerName =
    readFirstText(
      rawOrder?.customer_name,
      rawOrder?.customer?.name,
      rawOrder?.customers?.name,
      rawOrder?.user?.name,
      rawOrder?.users?.name,
      rawOrder?.customer_email,
      rawOrder?.email,
    ) || "Walk-in Customer";
  const cashierLabel =
    readFirstText(rawOrder?.cashier_name, rawOrder?.processed_by, rawOrder?.staff_name) ||
    (rawOrder?.cashier_id ? `Cashier #${rawOrder.cashier_id}` : "Unassigned");
  const orderReferenceValue = readFirstText(
    rawOrder?.order_id_custom,
    rawOrder?.order_reference,
    rawOrder?.reference,
    String(rawOrder?.order_id ?? ""),
    String(rawOrder?.id ?? ""),
  );
  const displayId = orderReferenceValue
    ? orderReferenceValue.startsWith("#")
      ? orderReferenceValue
      : `#${orderReferenceValue}`
    : `#ROW-${index + 1}`;
  const channelLabel =
    orderType.key === "delivery"
      ? "Online Delivery"
      : sourceInfo.key === "cashier"
        ? `${orderType.label} POS`
        : sourceInfo.key === "online"
          ? `Online ${orderType.label}`
          : sourceInfo.key === "customer"
            ? `Customer ${orderType.label}`
        : orderType.label;
  const itemInfo = resolveItemsSummary(rawOrder, menuNameById);
  const orderNotes = readFirstText(rawOrder?.order_notes, rawOrder?.customer_notes, rawOrder?.notes);
  const customerMobileNumber = resolveCustomerMobileNumber(rawOrder);
  const customerLocation = resolveCustomerLocation(rawOrder);
  const amountValue = parseNumber(
    rawOrder?.total_amount ?? 0,
  );

  return {
    id: `${displayId}-${timestamp || index}`,
    displayId,
    timeLabel: formatTimeLabel(timestamp),
    timestamp,
    customerName,
    customerInitials: buildInitials(customerName),
    customerMobileNumber,
    customerLocation,
    channelLabel,
    cashierLabel,
    itemsSummary: itemInfo.summary,
    itemsCount: itemInfo.count,
    items: itemInfo.items,
    orderNotes,
    totalAmount: amountValue,
    statusKey: status.key,
    statusLabel: status.label,
    orderTypeKey: orderType.key,
    orderTypeLabel: orderType.label,
    sourceKey: sourceInfo.key,
    sourceLabel: sourceInfo.label,
    persistedOrderId: resolvePersistedOrderId(rawOrder),
    rawOrder,
  };
}

function getStatusBadgeClass(statusKey) {
  if (statusKey === "completed") {
    return "bg-[#ece6ee] border border-[#cbc4d2] text-[#494551]";
  }

  if (statusKey === "on_delivery") {
    return "bg-[#f0e8c8] border border-[#b08d00] text-[#7d6e00]";
  }

  if (statusKey === "preparing") {
    return "bg-[#e8e0f0] border border-[#6750a4] text-[#6750a4]";
  }

  return "bg-[#e8e0f0] border border-[#6750a4] text-[#6750a4]";
}

function getStatusDotClass(statusKey) {
  if (statusKey === "completed") {
    return "bg-[#494551]";
  }

  if (statusKey === "on_delivery") {
    return "bg-[#b08d00]";
  }

  if (statusKey === "preparing") {
    return "bg-[#6750a4]";
  }

  return "bg-[#6750a4]";
}

function getActionPresentation(statusKey) {
  if (statusKey === "completed") {
    return {
      label: "View",
      className: "bg-secondary-container text-secondary-fixed",
    };
  }

  if (statusKey === "on_delivery") {
    return {
      label: "Track",
      className: "bg-tertiary-container text-tertiary",
    };
  }

  if (statusKey === "preparing") {
    return {
      label: "Update",
      className: "bg-surface-container-highest border border-outline-variant/30 text-on-surface",
    };
  }

  return {
    label: "Accept",
    className: "kinetic-gradient text-white shadow-lg shadow-primary-container/20",
  };
}

function CashiersOrders({

  onNavigateOrders,
  onNavigateKitchen,
  onNavigateInventory,
  onOpenSettings,
  onLogout,
  onClockOut,
}) {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [activeStatusFilter, setActiveStatusFilter] = useState("all");
  const [lastSyncLabel, setLastSyncLabel] = useState("Never");
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [incomingOrders, setIncomingOrders] = useState([]);
  const [isIncomingModalOpen, setIsIncomingModalOpen] = useState(false);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState(null);
  const [isOrderDetailsModalOpen, setIsOrderDetailsModalOpen] = useState(false);
  const [menuNameById, setMenuNameById] = useState(() => new Map());
  const [currentPage, setCurrentPage] = useState(1);
  const isFetchingOrdersRef = useRef(false);
  const hasHydratedOrdersRef = useRef(false);
  const knownIncomingOrderIdsRef = useRef(new Set());

  const cashierScope = useMemo(() => resolveCashierScope(), []);

  const loadMenuLookup = useCallback(async () => {
    const { items, error } = await fetchMenuItemsFromSupabaseTable();
    if (error) {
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
  }, []);

  const loadOrders = useCallback(async (options = {}) => {
    const silent = Boolean(options?.silent);

    if (isFetchingOrdersRef.current) {
      return;
    }

    isFetchingOrdersRef.current = true;

    if (!silent) {
      setIsLoading(true);
      setOrdersError("");
    }

    const cancelLoadingCap = silent
      ? () => {}
      : startLoadingCap(() => {
          setIsLoading(false);
        });

    try {
      const { orders: fetchedOrders, error } = await fetchRecentOrders(200, 0);

      if (error) {
        if (!silent) {
          setOrders([]);
          setOrdersError(error.message || "Unable to load orders from Supabase.");
        }
        return;
      }

      const normalizedOrders = (Array.isArray(fetchedOrders) ? fetchedOrders : [])
        .map((rawOrder, index) => normalizeOrder(rawOrder, index, menuNameById))
        .filter((order) => belongsToCashier(order.rawOrder, order.orderTypeKey, cashierScope))
        .filter((order) => shouldDisplayInOnlineDeliveryTable(order))
        .sort((first, second) => second.timestamp - first.timestamp);

      const incomingCandidateOrders = normalizedOrders.filter((order) => isIncomingOnlineOrCustomerOrder(order));
      const incomingCandidateIdSet = new Set(incomingCandidateOrders.map((order) => resolveOrderIdentity(order)));

      setIncomingOrders(
        incomingCandidateOrders
          .slice()
          .sort((first, second) => second.timestamp - first.timestamp)
          .slice(0, 20),
      );

      if (hasHydratedOrdersRef.current) {
        const newlyIncomingOrders = incomingCandidateOrders.filter(
          (order) => !knownIncomingOrderIdsRef.current.has(resolveOrderIdentity(order)),
        );

        if (newlyIncomingOrders.length > 0) {
          setIsIncomingModalOpen(true);
        }
      }

      knownIncomingOrderIdsRef.current = incomingCandidateIdSet;
      hasHydratedOrdersRef.current = true;

      setOrders(normalizedOrders);
      if (silent) {
        setOrdersError("");
      }
      setLastSyncLabel(
        new Date().toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        }),
      );
    } catch (error) {
      if (!silent) {
        setOrders([]);
        setOrdersError(error?.message || "Unable to load orders from Supabase.");
      }
    } finally {
      cancelLoadingCap();
      if (!silent) {
        setIsLoading(false);
      }
      isFetchingOrdersRef.current = false;
    }
  }, [cashierScope, menuNameById]);

  useEffect(() => {
    void loadMenuLookup();
  }, [loadMenuLookup]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadOrders();
    }, 0);

    return () => {
      clearTimeout(timer);
    };
  }, [loadOrders]);

  useEffect(() => {
    const poller = setInterval(() => {
      void loadOrders({ silent: true });
    }, 12000);

    return () => {
      clearInterval(poller);
    };
  }, [loadOrders]);

  const orderCounts = useMemo(
    () =>
      orders.reduce(
        (summary, order) => {
          summary.total += 1;
          summary[order.statusKey] = (summary[order.statusKey] ?? 0) + 1;
          return summary;
        },
        {
          total: 0,
          new: 0,
          preparing: 0,
          on_delivery: 0,
          completed: 0,
        },
      ),
    [orders],
  );

  const queueLoadLabel = useMemo(() => {
    const activeQueue = orderCounts.new + orderCounts.preparing + orderCounts.on_delivery;

    if (activeQueue <= 5) {
      return "LOW";
    }

    if (activeQueue <= 15) {
      return "MEDIUM";
    }

    return "HIGH";
  }, [orderCounts.new, orderCounts.on_delivery, orderCounts.preparing]);

  const filteredOrders = useMemo(() => {
    const normalizedSearchTerm = searchTerm.trim().toLowerCase();

    return orders.filter((order) => {
      if (activeStatusFilter !== "all" && order.statusKey !== activeStatusFilter) {
        return false;
      }

      if (!normalizedSearchTerm) {
        return true;
      }

      const searchableText = [
        order.displayId,
        order.customerName,
        order.channelLabel,
        order.itemsSummary,
        order.statusLabel,
        order.orderTypeLabel,
        order.cashierLabel,
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(normalizedSearchTerm);
    });
  }, [activeStatusFilter, orders, searchTerm]);

  const totalFilteredOrders = filteredOrders.length;
  const totalPages = Math.max(1, Math.ceil(totalFilteredOrders / ORDERS_PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(1);
  }, [activeStatusFilter, searchTerm]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedOrders = useMemo(() => {
    const pageOffset = (currentPage - 1) * ORDERS_PAGE_SIZE;
    return filteredOrders.slice(pageOffset, pageOffset + ORDERS_PAGE_SIZE);
  }, [currentPage, filteredOrders]);

  const pageStartOrderNumber = totalFilteredOrders === 0 ? 0 : (currentPage - 1) * ORDERS_PAGE_SIZE + 1;
  const pageEndOrderNumber = Math.min(currentPage * ORDERS_PAGE_SIZE, totalFilteredOrders);

  const statusCards = useMemo(
    () => [
      {
        key: "new",
        label: "New",
        subtitle: "Awaiting acceptance",
        icon: "fiber_new",
        count: orderCounts.new,
        iconClass: "text-primary",
      },
      {
        key: "preparing",
        label: "Preparing",
        subtitle: "Inside the kitchen",
        icon: "soup_kitchen",
        count: orderCounts.preparing,
        iconClass: "text-secondary",
      },
      {
        key: "on_delivery",
        label: "On Delivery",
        subtitle: "Out with riders",
        icon: "delivery_dining",
        count: orderCounts.on_delivery,
        iconClass: "text-tertiary",
      },
      {
        key: "completed",
        label: "Completed",
        subtitle: "Completed today",
        icon: "check_circle",
        count: orderCounts.completed,
        iconClass: "text-on-surface-variant",
      },
    ],
    [orderCounts.completed, orderCounts.new, orderCounts.on_delivery, orderCounts.preparing],
  );

  const handleAcceptOrder = useCallback(
    async (order) => {
      if (!order?.persistedOrderId) {
        setOrdersError("This order cannot be updated because a valid order_id is missing.");
        return;
      }

      setUpdatingOrderId(order.id);
      setOrdersError("");

      try {
        const { error } = await markCashierOrderPreparing(order.persistedOrderId, cashierScope.displayName);

        if (error) {
          setOrdersError(error.message || "Unable to move order to preparing.");
          return;
        }

        setOrders((currentOrders) =>
          currentOrders.map((currentOrder) =>
            currentOrder.id === order.id
              ? {
                  ...currentOrder,
                  statusKey: "preparing",
                  statusLabel: "Preparing",
                }
              : currentOrder,
          ),
        );

        setLastSyncLabel(
          new Date().toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
          }),
        );
      } catch (error) {
        setOrdersError(error?.message || "Unable to move order to preparing.");
      } finally {
        setUpdatingOrderId(null);
      }
    },
    [cashierScope.displayName],
  );

  const handleCloseIncomingModal = useCallback(() => {
    setIsIncomingModalOpen(false);
  }, []);

  const handleOpenOrderDetails = useCallback((order) => {
    setSelectedOrderDetails(order ?? null);
    setIsOrderDetailsModalOpen(true);
  }, []);

  const handleCloseOrderDetails = useCallback(() => {
    setIsOrderDetailsModalOpen(false);
    setSelectedOrderDetails(null);
  }, []);

  const handleDownloadOrderReceipt = useCallback((order) => {
    if (!order) {
      return;
    }

    const pdfBytes = buildOrderReceiptPdfBytes(order);
    const blob = new Blob([pdfBytes], { type: "application/pdf" });
    const downloadUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    const normalizedReference = String(order.displayId || "receipt").replace(/[^\w.-]+/g, "_");

    anchor.href = downloadUrl;
    anchor.download = `${normalizedReference}.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(downloadUrl);
  }, []);

  const handleReviewIncomingOrders = useCallback(() => {
    setActiveStatusFilter("new");
    setSearchTerm("");
    setIsIncomingModalOpen(false);
  }, []);

  const hasIncomingIndicator = incomingOrders.length > 0;

  return (
    <div className="cashier-shell relative min-h-screen bg-background text-on-background">
      <CashierSidebar
        active="orders"
        onClockOut={() => (onClockOut ?? onLogout)?.()}
        
        onNavigateInventory={onNavigateInventory}
        onNavigateKitchen={onNavigateKitchen}
        onNavigateOrders={onNavigateOrders}
        onOpenSettings={onOpenSettings}
      />

      <main className="flex min-h-screen flex-col pb-24 lg:ml-72 lg:h-screen lg:overflow-hidden lg:pb-0">
        <header className="sticky top-0 z-30 border-b border-outline-variant/15 bg-surface px-4 py-3 sm:px-6 lg:h-20 lg:px-8">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center justify-between gap-4 lg:flex-1 lg:gap-8">
              <h1 className="shrink-0 font-headline text-lg font-bold tracking-tight sm:text-xl">
                Andrei Bites Corner
              </h1>

              <div className="flex items-center gap-2 lg:hidden">
                <button
                  className="rounded-lg bg-surface-container-high p-2 text-on-surface-variant transition-colors hover:text-primary disabled:opacity-50"
                  disabled={isLoading}
                  onClick={loadOrders}
                  type="button"
                >
                  <span className="material-symbols-outlined">sync</span>
                </button>
                <button
                  className="rounded-lg bg-surface-container-high p-2 text-on-surface-variant transition-colors hover:text-primary"
                  onClick={() => (onClockOut ?? onLogout)?.()}
                  type="button"
                >
                  <span className="material-symbols-outlined">logout</span>
                </button>
              </div>

              <div className="relative hidden w-full max-w-md lg:block">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">
                  search
                </span>
                <input
                  className="w-full rounded-full border-none bg-surface-container-lowest py-2.5 pl-12 pr-4 text-sm text-on-surface placeholder-on-surface-variant/50 focus:ring-1 focus:ring-primary/50"
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search orders, customer, channel..."
                  type="text"
                  value={searchTerm}
                />
              </div>
            </div>

            <div className="relative lg:hidden">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">
                search
              </span>
              <input
                className="w-full rounded-full border-none bg-surface-container-lowest py-2.5 pl-12 pr-4 text-sm text-on-surface placeholder-on-surface-variant/50 focus:ring-1 focus:ring-primary/50"
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search orders..."
                type="text"
                value={searchTerm}
              />
            </div>

            <div className="hidden items-center gap-6 lg:flex">
              <button
                className="p-2 text-on-surface-variant transition-colors hover:text-primary disabled:opacity-50"
                disabled={isLoading}
                onClick={() => {
                  void loadOrders();
                }}
                type="button"
              >
                <span className="material-symbols-outlined">sync</span>
              </button>
              <button
                className="relative p-2 text-on-surface-variant transition-colors hover:text-primary"
                onClick={() => {
                  setIsIncomingModalOpen(true);
                }}
                type="button"
              >
                <span className="material-symbols-outlined">notifications</span>
                <span className={`absolute right-2 top-2 h-2 w-2 rounded-full ${hasIncomingIndicator ? "bg-primary animate-pulse" : "bg-outline-variant"}`} />
              </button>
         
              <div className="flex items-center gap-3 border-l border-outline-variant/15 pl-4">
                <div className="text-right">
                 

                 
             
                </div>
               
              </div>
            </div>
          </div>
        </header>

        <section className="custom-scrollbar flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6 lg:p-8">
          <div className="mb-8 flex flex-col gap-4 lg:mb-10 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="mb-2 block font-headline text-xs font-extrabold uppercase tracking-widest text-primary">
                Management Center
              </span>
              <h2 className="font-headline text-3xl font-black italic tracking-tighter sm:text-4xl lg:text-5xl">
                LIVE ORDERS
              </h2>
              <p className="mt-2 text-[11px] uppercase tracking-widest text-on-surface-variant">
                Last Sync: {lastSyncLabel}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="flex min-w-0 flex-col justify-center rounded-xl bg-surface-container-high px-4 py-3 sm:px-6 sm:py-4">
                <span className="mb-1 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                  Active Now
                </span>
                <span className="font-headline text-2xl font-bold tracking-tighter text-primary sm:text-3xl">
                  {orderCounts.new + orderCounts.preparing + orderCounts.on_delivery}
                </span>
              </div>
              <div className="flex min-w-0 flex-col justify-center rounded-xl bg-surface-container-high px-4 py-3 sm:px-6 sm:py-4">
                <span className="mb-1 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                  Queue Load
                </span>
                <span className="font-headline text-2xl font-bold tracking-tighter text-tertiary sm:text-3xl">
                  {queueLoadLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              className={
                activeStatusFilter === "all"
                  ? "w-fit rounded-lg bg-primary-container px-4 py-2 text-[10px] font-black uppercase tracking-widest text-white"
                  : "w-fit rounded-lg bg-surface-container-high px-4 py-2 text-[10px] font-black uppercase tracking-widest text-on-surface-variant"
              }
              onClick={() => setActiveStatusFilter("all")}
              type="button"
            >
              All Orders ({orderCounts.total})
            </button>
            <p className="text-xs text-on-surface-variant">
              Showing {pageStartOrderNumber}-{pageEndOrderNumber} of {totalFilteredOrders} order
              {totalFilteredOrders === 1 ? "" : "s"}
            </p>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:mb-8 xl:grid-cols-4">
            {statusCards.map((card) => {
              const isActive = activeStatusFilter === card.key;

              return (
                <button
                  className={`rounded-xl p-4 text-left transition-transform active:scale-95 sm:p-5 ${
                    isActive
                      ? "border-b-4 border-primary bg-surface-container-highest"
                      : "border-b-4 border-transparent bg-surface-container hover:bg-surface-container-high"
                  }`}
                  key={card.key}
                  onClick={() => setActiveStatusFilter((current) => (current === card.key ? "all" : card.key))}
                  type="button"
                >
                  <div className="mb-3 flex items-start justify-between sm:mb-4">
                    <span className={`material-symbols-outlined ${card.iconClass}`}>{card.icon}</span>
                    <span className="rounded bg-surface-container-highest px-2 py-0.5 text-xs font-bold text-on-surface">
                      {String(card.count).padStart(2, "0")}
                    </span>
                  </div>
                  <p className="font-headline text-base font-bold uppercase sm:text-lg">{card.label}</p>
                  <p className="text-xs text-on-surface-variant">{card.subtitle}</p>
                </button>
              );
            })}
          </div>

          <div className="hidden overflow-hidden rounded-2xl border border-outline-variant/10 bg-surface-container-low shadow-sm lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] border-collapse text-left">
                <thead>
                  <tr className="bg-inverse-surface">
                    <th className="px-6 py-4 text-[11px] font-label font-bold uppercase tracking-widest text-white">
                      Order #
                    </th>
                    <th className="px-6 py-4 text-[11px] font-label font-bold uppercase tracking-widest text-white">
                      Customer
                    </th>
                    <th className="px-6 py-4 text-[11px] font-label font-bold uppercase tracking-widest text-white">
                      Items
                    </th>
                    <th className="px-6 py-4 text-[11px] font-label font-bold uppercase tracking-widest text-white">
                      Total
                    </th>
                    <th className="px-6 py-4 text-[11px] font-label font-bold uppercase tracking-widest text-white">
                      Status
                    </th>
                    <th className="px-6 py-4 text-center text-[11px] font-label font-bold uppercase tracking-widest text-white">
                      Receipt
                    </th>
                    <th className="px-6 py-4 text-right text-[11px] font-label font-bold uppercase tracking-widest text-white">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/5">
                  {isLoading ? (
                    <tr>
                      <td className="px-6 py-8 text-center text-sm text-on-surface-variant" colSpan={7}>
                        Loading orders from Supabase...
                      </td>
                    </tr>
                  ) : null}

                  {!isLoading && ordersError ? (
                    <tr>
                      <td className="px-6 py-8" colSpan={7}>
                        <div className="flex items-center justify-between gap-4">
                          <p className="text-sm text-error">{ordersError}</p>
                          <button
                            className="rounded-lg bg-surface-container-highest px-4 py-2 text-xs font-bold uppercase tracking-widest text-on-surface"
                            onClick={loadOrders}
                            type="button"
                          >
                            Retry
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : null}

                  {!isLoading && !ordersError && filteredOrders.length === 0 ? (
                    <tr>
                      <td className="px-6 py-8 text-center text-sm text-on-surface-variant" colSpan={7}>
                        No orders found for the selected filter.
                      </td>
                    </tr>
                  ) : null}

                  {!isLoading && !ordersError
                    ? paginatedOrders.map((order) => {
                        const action = getActionPresentation(order.statusKey);
                        const canAccept = order.statusKey === "new";
                        const isUpdatingCurrentOrder = updatingOrderId === order.id;

                        return (
                          <tr className="group transition-colors hover:bg-surface-container-highest/20" key={order.id}>
                            <td className="px-6 py-5">
                              <span className="font-headline text-sm font-bold text-on-surface">{order.displayId}</span>
                              <p className="mt-1 text-xs text-on-surface-variant">{order.timeLabel}</p>
                            </td>
                            <td className="px-6 py-5">
                              <div className="flex items-center gap-3">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-container/20 text-[10px] font-bold text-primary">
                                  {order.customerInitials}
                                </div>
                                <div>
                                  <p className="text-sm font-semibold text-on-surface">{order.customerName}</p>
                                  <p className="text-[10px] text-on-surface-variant">
                                    {order.channelLabel} | {order.cashierLabel}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="max-w-xs px-6 py-5">
                              <div className="space-y-1">
                                {order.items.length > 0
                                  ? order.items.slice(0, 2).map((item, index) => (
                                      <p className="text-sm text-on-surface" key={`${order.id}-item-${index}`}>
                                        <span className="mr-1 text-primary">{item.quantity}x</span>
                                        {item.name}
                                      </p>
                                    ))
                                  : (
                                      <p className="text-sm text-on-surface">{order.itemsSummary}</p>
                                    )}
                                {order.items.length > 2 ? (
                                  <p className="text-[10px] text-on-surface-variant">
                                    +{order.items.length - 2} more item{order.items.length - 2 === 1 ? "" : "s"}
                                  </p>
                                ) : null}
                                {order.orderNotes && order.orderNotes !== order.itemsSummary ? (
                                  <p className="max-w-[300px] truncate text-[10px] text-on-surface-variant" title={order.orderNotes}>
                                    Notes: {order.orderNotes}
                                  </p>
                                ) : null}
                              </div>
                              <p className="mt-1 text-[10px] font-bold text-primary">
                                {order.itemsCount} ITEM{order.itemsCount === 1 ? "" : "S"}
                              </p>
                            </td>
                            <td className="px-6 py-5">
                              <span className="font-headline text-lg font-bold text-on-surface">
                                {formatCurrency(order.totalAmount)}
                              </span>
                            </td>
                            <td className="px-6 py-5">
                              <div
                                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 ${getStatusBadgeClass(order.statusKey)}`}
                              >
                                <span className={`h-1.5 w-1.5 rounded-full ${getStatusDotClass(order.statusKey)}`} />
                                <span className="text-[10px] font-bold uppercase tracking-wider">{order.statusLabel}</span>
                              </div>
                            </td>
                            <td className="px-6 py-5 text-center">
                              <button
                                aria-label={`Download receipt ${order.displayId}`}
                                className="rounded-lg bg-surface-container-highest p-2 text-on-surface transition-colors hover:text-primary"
                                onClick={() => handleDownloadOrderReceipt(order)}
                                type="button"
                              >
                                <span className="material-symbols-outlined text-sm">download</span>
                              </button>
                            </td>
                            <td className="space-x-2 px-6 py-5 text-right">
                              <button
                                className="rounded-lg bg-surface-container-highest p-2 text-on-surface transition-colors hover:text-primary"
                                onClick={() => handleOpenOrderDetails(order)}
                                type="button"
                              >
                                <span className="material-symbols-outlined text-sm">visibility</span>
                              </button>
                              <button
                                className={`rounded-lg px-4 py-2 text-[10px] font-black uppercase tracking-widest disabled:cursor-not-allowed disabled:opacity-60 ${action.className}`}
                                disabled={!canAccept || isUpdatingCurrentOrder}
                                onClick={() => {
                                  if (canAccept) {
                                    void handleAcceptOrder(order);
                                  }
                                }}
                                type="button"
                              >
                                {isUpdatingCurrentOrder ? "Accepting..." : action.label}
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    : null}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3 lg:hidden">
            {isLoading ? (
              <div className="rounded-xl border border-outline-variant/10 bg-surface-container p-4 text-sm text-on-surface-variant">
                Loading orders from Supabase...
              </div>
            ) : null}

            {!isLoading && ordersError ? (
              <div className="rounded-xl border border-outline-variant/10 bg-surface-container p-4">
                <p className="mb-3 text-sm text-error">{ordersError}</p>
                <button
                  className="rounded-lg bg-surface-container-highest px-4 py-2 text-xs font-bold uppercase tracking-widest text-on-surface"
                  onClick={loadOrders}
                  type="button"
                >
                  Retry
                </button>
              </div>
            ) : null}

            {!isLoading && !ordersError && filteredOrders.length === 0 ? (
              <div className="rounded-xl border border-outline-variant/10 bg-surface-container p-4 text-sm text-on-surface-variant">
                No orders found for the selected filter.
              </div>
            ) : null}

            {!isLoading && !ordersError
              ? paginatedOrders.map((order) => {
                  const action = getActionPresentation(order.statusKey);
                  const canAccept = order.statusKey === "new";
                  const isUpdatingCurrentOrder = updatingOrderId === order.id;

                  return (
                    <article
                      className="rounded-xl border border-outline-variant/10 bg-surface-container p-4"
                      key={order.id}
                    >
                      <div className="mb-3 flex items-start justify-between gap-3">
                        <div>
                          <p className="font-headline text-base font-bold">{order.displayId}</p>
                          <p className="text-[10px] text-on-surface-variant">{order.timeLabel}</p>
                        </div>
                        <div
                          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 ${getStatusBadgeClass(order.statusKey)}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${getStatusDotClass(order.statusKey)}`} />
                          <span className="text-[10px] font-bold uppercase tracking-wider">{order.statusLabel}</span>
                        </div>
                      </div>

                      <div className="mb-3 flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-container/20 text-[10px] font-bold text-primary">
                          {order.customerInitials}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-on-surface">{order.customerName}</p>
                          <p className="text-[10px] text-on-surface-variant">
                            {order.channelLabel} | {order.cashierLabel}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-lg bg-surface-container-high/50 p-3">
                        {order.items.length > 0 ? (
                          <div className="space-y-1">
                            {order.items.map((item, index) => (
                              <p className="text-sm text-on-surface" key={`${order.id}-mobile-item-${index}`}>
                                <span className="mr-1 text-primary">{item.quantity}x</span>
                                {item.name}
                              </p>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-on-surface">{order.itemsSummary}</p>
                        )}
                        {order.orderNotes && order.orderNotes !== order.itemsSummary ? (
                          <p className="mt-2 text-[10px] text-on-surface-variant">Notes: {order.orderNotes}</p>
                        ) : null}
                        <p className="mt-1 text-[10px] font-bold text-primary">
                          {order.itemsCount} ITEM{order.itemsCount === 1 ? "" : "S"}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-3">
                        <span className="font-headline text-lg font-bold">{formatCurrency(order.totalAmount)}</span>
                        <div className="flex items-center gap-2">
                          <button
                            className="rounded-lg bg-surface-container-highest p-2 text-on-surface transition-colors hover:text-primary"
                            onClick={() => handleDownloadOrderReceipt(order)}
                            type="button"
                          >
                            <span className="material-symbols-outlined text-sm">download</span>
                          </button>
                          <button
                            className="rounded-lg bg-surface-container-highest p-2 text-on-surface transition-colors hover:text-primary"
                            onClick={() => handleOpenOrderDetails(order)}
                            type="button"
                          >
                            <span className="material-symbols-outlined text-sm">visibility</span>
                          </button>
                          <button
                            className={`rounded-lg px-4 py-2 text-[10px] font-black uppercase tracking-widest disabled:cursor-not-allowed disabled:opacity-60 ${action.className}`}
                            disabled={!canAccept || isUpdatingCurrentOrder}
                            onClick={() => {
                              if (canAccept) {
                                void handleAcceptOrder(order);
                              }
                            }}
                            type="button"
                          >
                            {isUpdatingCurrentOrder ? "Accepting..." : action.label}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })
              : null}
          </div>

          {!isLoading && !ordersError && totalFilteredOrders > 0 ? (
            <div className="mt-4 flex items-center justify-between rounded-xl border border-outline-variant/10 bg-surface-container px-4 py-3">
              <p className="text-xs text-on-surface-variant">
                Page {currentPage} of {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  className="rounded-lg border border-outline-variant/20 bg-surface-container-highest px-4 py-2 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((previousPage) => Math.max(1, previousPage - 1))}
                  type="button"
                >
                  Back
                </button>
                <button
                  className="rounded-lg border border-outline-variant/20 bg-surface-container-highest px-4 py-2 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((previousPage) => Math.min(totalPages, previousPage + 1))}
                  type="button"
                >
                  Next
                </button>
              </div>
            </div>
          ) : null}
        </section>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-outline-variant/15 bg-surface px-2 py-2 lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-4 gap-1">
        
          <button
            className="flex flex-col items-center justify-center rounded-lg bg-primary-container/20 px-1 py-2 text-[10px] font-bold uppercase tracking-wide text-primary"
            onClick={() => onNavigateOrders?.()}
            type="button"
          >
            <span className="material-symbols-outlined text-base">shopping_cart</span>
            Orders
          </button>
          <button
            className="flex flex-col items-center justify-center rounded-lg px-1 py-2 text-[10px] font-bold uppercase tracking-wide text-on-surface-variant"
            onClick={() => onNavigateKitchen?.()}
            type="button"
          >
            <span className="material-symbols-outlined text-base">restaurant</span>
            Kitchen
          </button>
          <button
            className="flex flex-col items-center justify-center rounded-lg px-1 py-2 text-[10px] font-bold uppercase tracking-wide text-on-surface-variant"
            onClick={() => onNavigateInventory?.()}
            type="button"
          >
            <span className="material-symbols-outlined text-base">inventory_2</span>
            Stock
          </button>
          <button
            className="flex flex-col items-center justify-center rounded-lg px-1 py-2 text-[10px] font-bold uppercase tracking-wide text-on-surface-variant"
            onClick={() => (onClockOut ?? onLogout)?.()}
            type="button"
          >
            <span className="material-symbols-outlined text-base">logout</span>
            Logout
          </button>
        </div>
      </nav>

      {isOrderDetailsModalOpen && selectedOrderDetails ? (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          onClick={handleCloseOrderDetails}
          role="presentation"
        >
          <section
            aria-labelledby="order-details-title"
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-outline-variant/20 bg-surface shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="border-b border-outline-variant/15 bg-surface-container px-5 py-4 sm:px-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Customer Information</p>
                  <h3
                    className="mt-1 font-headline text-xl font-black tracking-tight text-on-surface sm:text-2xl"
                    id="order-details-title"
                  >
                    Order {selectedOrderDetails.displayId}
                  </h3>
                </div>
                <button
                  className="rounded-lg bg-surface-container-high p-2 text-on-surface-variant transition-colors hover:text-on-surface"
                  onClick={handleCloseOrderDetails}
                  type="button"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              </div>
            </header>

            <div className="space-y-4 px-5 py-5 sm:px-6">
              <article className="rounded-xl border border-outline-variant/15 bg-surface-container-high/40 p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Customer Name</p>
                <p className="mt-1 text-sm font-semibold text-on-surface">{selectedOrderDetails.customerName}</p>
              </article>

              <article className="rounded-xl border border-outline-variant/15 bg-surface-container-high/40 p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Mobile Number</p>
                <p className="mt-1 text-sm font-semibold text-on-surface">
                  {selectedOrderDetails.customerMobileNumber || "No mobile number available"}
                </p>
              </article>

              <article className="rounded-xl border border-outline-variant/15 bg-surface-container-high/40 p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Location</p>
                <p className="mt-1 text-sm font-semibold text-on-surface">
                  {selectedOrderDetails.customerLocation || "No location available"}
                </p>
              </article>
            </div>

            <footer className="flex justify-end border-t border-outline-variant/15 bg-surface-container px-5 py-4 sm:px-6">
              <button
                className="rounded-xl bg-surface-container-high px-5 py-2.5 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-highest"
                onClick={handleCloseOrderDetails}
                type="button"
              >
                Close
              </button>
            </footer>
          </section>
        </div>
      ) : null}

      {isIncomingModalOpen ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={handleCloseIncomingModal}
          role="presentation"
        >
          <section
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-outline-variant/20 bg-surface shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="border-b border-outline-variant/20 bg-surface-container px-5 py-4 sm:px-6 sm:py-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">Incoming Orders</p>
                  <h3 className="mt-1 font-headline text-xl font-black tracking-tight text-on-surface sm:text-2xl">
                    Incoming Order Alerts
                  </h3>
                  <p className="mt-2 text-xs text-on-surface-variant">
                    {incomingOrders.length} incoming order{incomingOrders.length === 1 ? "" : "s"} need cashier attention.
                  </p>
                </div>
                <button
                  className="rounded-lg bg-surface-container-high p-2 text-on-surface-variant transition-colors hover:text-on-surface"
                  onClick={handleCloseIncomingModal}
                  type="button"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              </div>
            </header>

            <div className="max-h-[55vh] space-y-3 overflow-y-auto px-5 py-4 sm:px-6">
              {incomingOrders.length > 0 ? (
                incomingOrders.slice(0, 8).map((order) => (
                  <article
                    className="rounded-xl border border-outline-variant/15 bg-surface-container-high/40 p-4"
                    key={`incoming-modal-${order.id}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-headline text-base font-bold text-on-surface">{order.displayId}</p>
                        <p className="text-xs text-on-surface-variant">{order.timeLabel}</p>
                      </div>
                      <span className="rounded-full bg-primary-container/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                        {order.statusLabel}
                      </span>
                    </div>
                    <p className="mt-3 text-sm font-semibold text-on-surface">{order.customerName}</p>
                    <p className="mt-1 line-clamp-2 text-sm text-on-surface-variant">{order.itemsSummary}</p>
                    <div className="mt-3 flex items-center justify-between">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                        {order.itemsCount} item{order.itemsCount === 1 ? "" : "s"} | {order.channelLabel}
                      </p>
                      <p className="font-headline text-base font-bold text-on-surface">
                        {formatCurrency(order.totalAmount)}
                      </p>
                    </div>
                  </article>
                ))
              ) : (
                <div className="rounded-xl border border-outline-variant/15 bg-surface-container-high/40 p-4 text-sm text-on-surface-variant">
                  No incoming notifications right now.
                </div>
              )}
            </div>

            <footer className="flex flex-col gap-3 border-t border-outline-variant/20 bg-surface-container px-5 py-4 sm:flex-row sm:justify-end sm:px-6 sm:py-5">
              <button
                className="rounded-xl bg-surface-container-high px-5 py-3 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-highest"
                onClick={handleCloseIncomingModal}
                type="button"
              >
                Dismiss
              </button>
              <button
                className="kinetic-gradient rounded-xl px-5 py-3 text-xs font-black uppercase tracking-widest text-white disabled:cursor-not-allowed disabled:opacity-60"
                disabled={incomingOrders.length === 0}
                onClick={handleReviewIncomingOrders}
                type="button"
              >
                View New Orders
              </button>
            </footer>
          </section>
        </div>
      ) : null}
    </div>
  );
}

export default CashiersOrders;
