import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./customer.css";
import officialLogo from "../assets/OFFICAL-LOGO.png";

const DELIVERY_FEE = 20;
const SERVICE_FEE = 0;

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const phpCurrencyFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatMoney = (value) => phpCurrencyFormatter.format(toNumber(value));

const buildSelectionOrderNotes = (orderItems = []) =>
  (Array.isArray(orderItems) ? orderItems : [])
    .map((item) => {
      const title = String(item?.title ?? item?.name ?? "").trim();
      if (!title) {
        return "";
      }

      const quantity = Math.max(1, Math.floor(toNumber(item?.quantity)));
      return `${title} x${quantity}`;
    })
    .filter(Boolean)
    .join(", ");

const PAYMENT_METHOD_OPTIONS = [
  {
    value: "card",
    label: "Card ending 4829",
    caption: "Visa Platinum",
    icon: "credit_card",
  },
  {
    value: "apple_pay",
    label: "Apple Pay",
    caption: "Apple Wallet",
    icon: "smartphone",
  },
  {
    value: "cash_on_delivery",
    label: "Cash on delivery",
    caption: "Pay when your order arrives",
    icon: "payments",
  },
];

const normalizePaymentMethod = (value) => {
  const normalizedValue = String(value ?? "").trim().toLowerCase().replace(/\s+/g, "_");
  return PAYMENT_METHOD_OPTIONS.some((option) => option.value === normalizedValue)
    ? normalizedValue
    : "cash_on_delivery";
};

const DEFAULT_MAP_CENTER = { latitude: 7.945463, longitude: 125.247645 };
const RECEIPT_STORE_NAME = "ANDREI BITES CORNER";
const RECEIPT_STORE_TAGLINE = "OFFICIAL ORDER RECEIPT";
const RECEIPT_STORE_ADDRESS = "Malaybalay City, Bukidnon, Philippines";
const RECEIPT_STORE_CONTACT = "support@andreibitescorner.com";
const RECEIPT_PAGE_WIDTH = 595.28;
const RECEIPT_PAGE_HEIGHT = 841.89;

const parseCoordinate = (value, min, max) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  if (parsed < min || parsed > max) {
    return null;
  }
  return parsed;
};

function escapePdfText(value) {
  return String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/\r?\n/g, " ");
}

function toPdfNumber(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return "0";
  }

  return numeric
    .toFixed(2)
    .replace(/\.00$/, "")
    .replace(/(\.\d)0$/, "$1");
}

function formatReceiptDateTime(dateValue) {
  const parsedDate = new Date(dateValue ?? Date.now());
  return new Intl.DateTimeFormat("en-PH", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsedDate);
}

function formatReceiptFileStamp(dateValue) {
  const parsedDate = new Date(dateValue ?? Date.now());
  if (Number.isNaN(parsedDate.getTime())) {
    return "receipt";
  }

  const yyyy = parsedDate.getFullYear();
  const mm = String(parsedDate.getMonth() + 1).padStart(2, "0");
  const dd = String(parsedDate.getDate()).padStart(2, "0");
  const hh = String(parsedDate.getHours()).padStart(2, "0");
  const min = String(parsedDate.getMinutes()).padStart(2, "0");
  return `${yyyy}${mm}${dd}-${hh}${min}`;
}

function sanitizeReceiptText(value, fallback = "-") {
  const normalized = String(value ?? "").trim();
  return normalized || fallback;
}

function sanitizeFileToken(value, fallback = "order") {
  const normalized = String(value ?? "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return normalized || fallback;
}

function formatPaymentMethodLabel(paymentMethod) {
  const normalized = normalizePaymentMethod(paymentMethod);
  const option = PAYMENT_METHOD_OPTIONS.find((item) => item.value === normalized);
  return option?.label ?? "Cash on delivery";
}

function resolveOrderReference(order) {
  const candidates = [
    order?.order_reference,
    order?.orderReference,
    order?.reference,
    order?.order_no,
    order?.orderNumber,
    order?.order_id,
    order?.id,
  ];

  const firstMatch = candidates.find((value) => String(value ?? "").trim());
  if (firstMatch) {
    return String(firstMatch).trim();
  }

  return `ABC-${Date.now()}`;
}

function getOrderIdentifier(order) {
  const candidates = [order?.id, order?.order_id, order?.orderId];
  const firstMatch = candidates.find((value) => String(value ?? "").trim());
  return firstMatch ? String(firstMatch).trim() : "-";
}

function wrapReceiptText(text, maxChars = 80) {
  const normalized = String(text ?? "").trim();
  if (!normalized) {
    return [""];
  }

  const limit = Math.max(8, Math.floor(toNumber(maxChars)));
  const words = normalized.split(/\s+/);
  const lines = [];
  let currentLine = "";

  words.forEach((word) => {
    if (!word) {
      return;
    }

    const nextLine = currentLine ? `${currentLine} ${word}` : word;
    if (nextLine.length <= limit) {
      currentLine = nextLine;
      return;
    }

    if (currentLine) {
      lines.push(currentLine);
      currentLine = "";
    }

    if (word.length <= limit) {
      currentLine = word;
      return;
    }

    let startIndex = 0;
    while (startIndex < word.length) {
      lines.push(word.slice(startIndex, startIndex + limit));
      startIndex += limit;
    }
  });

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines.length > 0 ? lines : [""];
}

function normalizeReceiptItems(items = []) {
  return (Array.isArray(items) ? items : [])
    .map((item, index) => {
      const quantity = Math.max(1, Math.floor(toNumber(item?.quantity)));
      const unitPrice = toNumber(item?.price);
      const lineTotal = unitPrice * quantity;
      const itemName = sanitizeReceiptText(item?.title ?? item?.name ?? `Item ${index + 1}`, `Item ${index + 1}`);

      return {
        itemName,
        quantity,
        unitPrice,
        lineTotal,
      };
    })
    .filter((item) => item.itemName);
}

function decimalToHex(value) {
  const safeValue = Math.max(0, Math.min(255, Math.floor(toNumber(value))));
  return safeValue.toString(16).padStart(2, "0");
}

async function loadLogoAsJpegHex(imageSource) {
  if (!imageSource) {
    return null;
  }

  const image = await new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Unable to load official receipt logo."));
    img.src = imageSource;
  });

  const maxLogoWidth = 220;
  const scale = image.naturalWidth > 0 ? Math.min(1, maxLogoWidth / image.naturalWidth) : 1;
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Unable to prepare official receipt logo.");
  }

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);

  const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
  const base64Payload = String(dataUrl).split(",")[1] ?? "";
  if (!base64Payload) {
    throw new Error("Unable to encode official receipt logo.");
  }

  const binaryData = window.atob(base64Payload);
  let hexPayload = "";
  for (let index = 0; index < binaryData.length; index += 1) {
    hexPayload += decimalToHex(binaryData.charCodeAt(index));
  }

  return {
    width,
    height,
    hexPayload,
  };
}

function buildReceiptPdfPageStreams({ receiptData, logoImage }) {
  const pageStreams = [];
  let commands = [];
  let yCursor = RECEIPT_PAGE_HEIGHT - 48;

  const addPage = () => {
    if (commands.length > 0) {
      pageStreams.push(commands.join("\n"));
    }
    commands = [];
    yCursor = RECEIPT_PAGE_HEIGHT - 48;
  };

  const ensureVerticalSpace = (spaceNeeded = 20) => {
    if (yCursor - spaceNeeded >= 52) {
      return;
    }
    addPage();
  };

  const estimateTextWidth = (text, fontSize) => String(text ?? "").length * toNumber(fontSize) * 0.52;

  const drawTextLine = (text, x, y, fontSize = 11, fontName = "F1") => {
    commands.push(
      `BT /${fontName} ${toPdfNumber(fontSize)} Tf ${toPdfNumber(x)} ${toPdfNumber(y)} Td (${escapePdfText(text)}) Tj ET`,
    );
  };

  const drawCenteredText = (text, y, fontSize = 11, fontName = "F1") => {
    const width = estimateTextWidth(text, fontSize);
    const x = RECEIPT_PAGE_WIDTH / 2 - width / 2;
    drawTextLine(text, x, y, fontSize, fontName);
  };

  const drawWrappedTextBlock = ({
    text,
    x = 48,
    fontSize = 10,
    maxChars = 84,
    lineHeight = 14,
  }) => {
    const lines = wrapReceiptText(text, maxChars);
    lines.forEach((line) => {
      ensureVerticalSpace(lineHeight);
      drawTextLine(line, x, yCursor, fontSize);
      yCursor -= lineHeight;
    });
  };

  const drawSeparator = () => {
    ensureVerticalSpace(14);
    commands.push("0.78 G");
    commands.push("0.8 w");
    commands.push(`48 ${toPdfNumber(yCursor)} m 548 ${toPdfNumber(yCursor)} l S`);
    commands.push("0 G");
    yCursor -= 12;
  };

  const headerTopY = RECEIPT_PAGE_HEIGHT - 56;
  let headerBottomY = headerTopY;

  if (logoImage?.hexPayload) {
    const maxDrawWidth = 154;
    const scale = logoImage.width > 0 ? maxDrawWidth / logoImage.width : 1;
    const drawWidth = maxDrawWidth;
    const drawHeight = Math.max(1, logoImage.height * scale);
    const imageX = (RECEIPT_PAGE_WIDTH - drawWidth) / 2;
    const imageY = headerTopY - drawHeight;
    commands.push(
      `q ${toPdfNumber(drawWidth)} 0 0 ${toPdfNumber(drawHeight)} ${toPdfNumber(imageX)} ${toPdfNumber(imageY)} cm /Im1 Do Q`,
    );
    headerBottomY = imageY - 10;
  } else {
    headerBottomY = headerTopY - 8;
  }

  drawCenteredText(RECEIPT_STORE_NAME, headerBottomY - 16, 18, "F2");
  drawCenteredText(RECEIPT_STORE_TAGLINE, headerBottomY - 34, 10, "F1");
  drawCenteredText(RECEIPT_STORE_ADDRESS, headerBottomY - 48, 9, "F1");
  drawCenteredText(RECEIPT_STORE_CONTACT, headerBottomY - 61, 9, "F1");
  yCursor = headerBottomY - 72;
  drawSeparator();

  drawTextLine("ORDER DETAILS", 48, yCursor, 11, "F2");
  yCursor -= 16;
  drawTextLine(`Receipt No: ${receiptData.orderReference}`, 48, yCursor, 10);
  yCursor -= 14;
  drawTextLine(`Order ID: ${receiptData.orderId}`, 48, yCursor, 10);
  yCursor -= 14;
  drawTextLine(`Order Date: ${receiptData.processedAtLabel}`, 48, yCursor, 10);
  yCursor -= 14;
  drawTextLine(`Payment Method: ${receiptData.paymentMethodLabel}`, 48, yCursor, 10);
  yCursor -= 16;
  drawSeparator();

  drawTextLine("CUSTOMER DETAILS", 48, yCursor, 11, "F2");
  yCursor -= 16;
  drawTextLine(`Name: ${receiptData.customerName}`, 48, yCursor, 10);
  yCursor -= 14;
  drawTextLine(`Email: ${receiptData.customerEmail}`, 48, yCursor, 10);
  yCursor -= 14;
  drawWrappedTextBlock({
    text: `Delivery Address: ${receiptData.deliveryAddress}`,
    x: 48,
    fontSize: 10,
    maxChars: 92,
    lineHeight: 14,
  });
  drawTextLine(`Live Location: ${receiptData.liveLatitudeLabel}, ${receiptData.liveLongitudeLabel}`, 48, yCursor, 10);
  yCursor -= 16;
  drawSeparator();

  drawTextLine("ITEMIZED ORDER", 48, yCursor, 11, "F2");
  yCursor -= 18;
  drawTextLine("Qty", 48, yCursor, 10, "F2");
  drawTextLine("Description", 92, yCursor, 10, "F2");
  drawTextLine("Unit", 398, yCursor, 10, "F2");
  drawTextLine("Total", 488, yCursor, 10, "F2");
  yCursor -= 12;
  drawSeparator();

  receiptData.items.forEach((item) => {
    ensureVerticalSpace(34);

    drawTextLine(String(item.quantity), 48, yCursor, 10);
    const itemNameLines = wrapReceiptText(item.itemName, 52);
    drawTextLine(itemNameLines[0], 92, yCursor, 10);
    if (itemNameLines.length > 1) {
      yCursor -= 12;
      drawTextLine(itemNameLines.slice(1).join(" "), 92, yCursor, 9);
    }
    drawTextLine(formatMoney(item.unitPrice), 398, yCursor, 10);
    drawTextLine(formatMoney(item.lineTotal), 488, yCursor, 10);
    yCursor -= 18;
  });

  drawSeparator();
  drawTextLine(`Subtotal: ${formatMoney(receiptData.subtotal)}`, 328, yCursor, 10);
  yCursor -= 14;
  drawTextLine(`Delivery Fee: ${formatMoney(receiptData.deliveryFee)}`, 328, yCursor, 10);
  yCursor -= 14;
  drawTextLine(`Service Fee: ${formatMoney(receiptData.serviceFee)}`, 328, yCursor, 10);
  yCursor -= 18;
  drawTextLine(`TOTAL: ${formatMoney(receiptData.totalAmount)}`, 328, yCursor, 13, "F2");
  yCursor -= 18;
  drawSeparator();

  if (receiptData.orderNotes && receiptData.orderNotes !== "-") {
    drawTextLine("Order Notes", 48, yCursor, 11, "F2");
    yCursor -= 16;
    drawWrappedTextBlock({
      text: receiptData.orderNotes,
      x: 48,
      fontSize: 10,
      maxChars: 90,
      lineHeight: 14,
    });
    drawSeparator();
  }

  if (receiptData.warning && receiptData.warning !== "-") {
    drawTextLine("System Note", 48, yCursor, 11, "F2");
    yCursor -= 16;
    drawWrappedTextBlock({
      text: receiptData.warning,
      x: 48,
      fontSize: 10,
      maxChars: 90,
      lineHeight: 14,
    });
    drawSeparator();
  }

  drawTextLine("Thank you for ordering from Andrei Bites Corner.", 48, Math.max(58, yCursor), 10);

  if (commands.length > 0) {
    pageStreams.push(commands.join("\n"));
  }

  return pageStreams.length > 0 ? pageStreams : [""];
}

function buildPdfDocumentFromPageStreams(pageStreams, logoImage = null) {
  const safeStreams = Array.isArray(pageStreams) && pageStreams.length > 0 ? pageStreams : [""];
  const textEncoder = new TextEncoder();
  const objectBodies = new Map();
  const pageObjectIds = [];
  const regularFontObjectId = 3;
  const boldFontObjectId = 4;
  let nextObjectId = 5;

  const logoObjectId = logoImage?.hexPayload ? nextObjectId++ : null;

  safeStreams.forEach((streamContent, pageIndex) => {
    const pageObjectId = nextObjectId;
    const contentObjectId = nextObjectId + 1;
    nextObjectId += 2;

    pageObjectIds.push(pageObjectId);

    const streamLength = textEncoder.encode(streamContent).length;
    objectBodies.set(
      contentObjectId,
      `<< /Length ${streamLength} >>\nstream\n${streamContent}\nendstream`,
    );

    const pageResources =
      logoObjectId && pageIndex === 0
        ? `<< /Font << /F1 ${regularFontObjectId} 0 R /F2 ${boldFontObjectId} 0 R >> /XObject << /Im1 ${logoObjectId} 0 R >> >>`
        : `<< /Font << /F1 ${regularFontObjectId} 0 R /F2 ${boldFontObjectId} 0 R >> >>`;

    objectBodies.set(
      pageObjectId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${toPdfNumber(RECEIPT_PAGE_WIDTH)} ${toPdfNumber(RECEIPT_PAGE_HEIGHT)}] /Resources ${pageResources} /Contents ${contentObjectId} 0 R >>`,
    );
  });

  if (logoObjectId && logoImage?.hexPayload) {
    const streamPayload = `${logoImage.hexPayload}>`;
    const streamLength = textEncoder.encode(streamPayload).length;
    objectBodies.set(
      logoObjectId,
      `<< /Type /XObject /Subtype /Image /Width ${Math.max(1, Math.round(logoImage.width))} /Height ${Math.max(1, Math.round(logoImage.height))} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode] /Length ${streamLength} >>\nstream\n${streamPayload}\nendstream`,
    );
  }

  objectBodies.set(1, "<< /Type /Catalog /Pages 2 0 R >>");
  objectBodies.set(2, `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjectIds.length} >>`);
  objectBodies.set(regularFontObjectId, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  objectBodies.set(boldFontObjectId, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");

  const maxObjectId = nextObjectId - 1;
  const objectOffsets = new Array(maxObjectId + 1).fill(0);
  let pdfContent = "%PDF-1.4\n";

  for (let objectId = 1; objectId <= maxObjectId; objectId += 1) {
    const objectBody = objectBodies.get(objectId) ?? "";
    objectOffsets[objectId] = textEncoder.encode(pdfContent).length;
    pdfContent += `${objectId} 0 obj\n${objectBody}\nendobj\n`;
  }

  const xrefOffset = textEncoder.encode(pdfContent).length;
  pdfContent += `xref\n0 ${maxObjectId + 1}\n`;
  pdfContent += "0000000000 65535 f \n";

  for (let objectId = 1; objectId <= maxObjectId; objectId += 1) {
    pdfContent += `${String(objectOffsets[objectId]).padStart(10, "0")} 00000 n \n`;
  }

  pdfContent += `trailer\n<< /Size ${maxObjectId + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return textEncoder.encode(pdfContent);
}

async function downloadProfessionalReceiptPdf({
  order = null,
  receipt = null,
  warning = "",
  fallbackDeliveryAddress = "",
  fallbackPaymentMethod = "cash_on_delivery",
}) {
  const normalizedReceipt = receipt ?? {};
  const receiptItems = normalizeReceiptItems(normalizedReceipt.items);
  const subtotal = toNumber(normalizedReceipt.subtotal);
  const deliveryFee = toNumber(normalizedReceipt.deliveryFee);
  const serviceFee = toNumber(normalizedReceipt.serviceFee);
  const totalAmount = toNumber(normalizedReceipt.totalAmount || subtotal + deliveryFee + serviceFee);
  const processedAt = order?.created_at ?? order?.createdAt ?? new Date().toISOString();
  const rawLatitude = Number(normalizedReceipt.liveLatitude);
  const rawLongitude = Number(normalizedReceipt.liveLongitude);

  const receiptData = {
    orderReference: resolveOrderReference(order),
    orderId: getOrderIdentifier(order),
    processedAtLabel: formatReceiptDateTime(processedAt),
    customerName: sanitizeReceiptText(normalizedReceipt.customerName, "Guest Customer"),
    customerEmail: sanitizeReceiptText(normalizedReceipt.customerEmail, "-"),
    deliveryAddress: sanitizeReceiptText(normalizedReceipt.deliveryAddress, sanitizeReceiptText(fallbackDeliveryAddress, "-")),
    liveLatitudeLabel: Number.isFinite(rawLatitude)
      ? rawLatitude.toFixed(6)
      : "-",
    liveLongitudeLabel: Number.isFinite(rawLongitude)
      ? rawLongitude.toFixed(6)
      : "-",
    paymentMethodLabel: formatPaymentMethodLabel(normalizedReceipt.paymentMethod || fallbackPaymentMethod),
    subtotal,
    deliveryFee,
    serviceFee,
    totalAmount,
    orderNotes: sanitizeReceiptText(normalizedReceipt.orderNotes, "-"),
    warning: sanitizeReceiptText(warning, "-"),
    items: receiptItems,
  };

  if (receiptData.items.length === 0) {
    throw new Error("Receipt cannot be generated because no items were found.");
  }

  const logoImage = await loadLogoAsJpegHex(officialLogo);
  const pageStreams = buildReceiptPdfPageStreams({ receiptData, logoImage });
  const pdfBytes = buildPdfDocumentFromPageStreams(pageStreams, logoImage);
  const pdfBlob = new Blob([pdfBytes], { type: "application/pdf" });
  const blobUrl = window.URL.createObjectURL(pdfBlob);
  const fileStamp = formatReceiptFileStamp(processedAt);
  const safeOrderReference = sanitizeFileToken(receiptData.orderReference, "order");
  const anchor = document.createElement("a");
  anchor.href = blobUrl;
  anchor.download = `andrei-bites-receipt-${safeOrderReference}-${fileStamp}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1500);
}

function EmptyCartState() {
  return (
    <div className="flex h-full flex-col items-center justify-center p-8 text-center">
      <span className="material-symbols-outlined mb-4 text-6xl text-on-surface-variant">shopping_cart</span>
      <h3 className="mb-2 font-headline text-xl font-black tracking-wider text-on-surface uppercase">
        Your Cart is Empty
      </h3>
      <p className="font-body text-sm text-on-surface-variant">Add items from the menu to get started</p>
    </div>
  );
}

function CompactOrderItem({ item, index, onRemoveItem, onUpdateQuantity }) {
  return (
    <div className="group flex items-center gap-4 rounded-xl border border-outline-variant/40 bg-surface p-4 transition-colors hover:bg-surface-container-low">
      <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg bg-surface-container-lowest">
        <img alt={item.title} className="h-full w-full object-cover" src={item.image} />
      </div>
      <div className="min-w-0 flex-grow">
        <div className="flex items-start justify-between">
          <h3 className="truncate pr-2 font-headline text-sm font-bold tracking-tight uppercase">{item.title}</h3>
          <p className="whitespace-nowrap font-headline text-sm font-black">
            {formatMoney(toNumber(item.price) * toNumber(item.quantity))}
          </p>
        </div>
        {item.notes && <p className="mt-1 truncate text-xs text-on-surface-variant">{item.notes}</p>}
        <div className="mt-3 flex items-center gap-3">
          <div className="flex items-center gap-2">
            <button
              className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-container-lowest transition-colors hover:bg-surface-container-high"
              onClick={() => onUpdateQuantity?.(index, toNumber(item.quantity) - 1)}
              type="button"
            >
              <span className="material-symbols-outlined text-sm">remove</span>
            </button>
            <span className="min-w-[20px] px-2 text-center text-xs font-bold tracking-widest uppercase">
              {toNumber(item.quantity)}
            </span>
            <button
              className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-container-lowest transition-colors hover:bg-surface-container-high"
              onClick={() => onUpdateQuantity?.(index, toNumber(item.quantity) + 1)}
              type="button"
            >
              <span className="material-symbols-outlined text-sm">add</span>
            </button>
          </div>
          <button
            className="ml-auto text-on-surface-variant transition-colors hover:text-error"
            onClick={() => onRemoveItem?.(index)}
            type="button"
          >
            <span className="material-symbols-outlined text-sm">delete</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function CompactSummary({
  orderItems,
  subtotal,
  onRemoveItem,
  onUpdateQuantity,
  onProceedOrder,
  onClearOrder,
}) {
  const selectionOrderNotes = buildSelectionOrderNotes(orderItems);

  if (orderItems.length === 0) {
    return <EmptyCartState />;
  }

  return (
    <div className="flex h-full flex-col">
      <div className="mb-6">
        <h2 className="font-headline text-3xl font-black tracking-tighter text-on-surface uppercase">ORDER SUMMARY</h2>
        <div className="mt-2 h-1 w-24 bg-error"></div>
      </div>

      <div className="mb-6 flex-1 space-y-4 overflow-y-auto">
        {orderItems.map((item, index) => (
          <CompactOrderItem
            key={item.id || `${item.title}-${index}`}
            index={index}
            item={item}
            onRemoveItem={onRemoveItem}
            onUpdateQuantity={onUpdateQuantity}
          />
        ))}
      </div>

      <div className="space-y-3 border-t border-outline-variant/20 pt-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium tracking-widest text-on-surface-variant uppercase">Subtotal</span>
          <span className="font-headline font-bold">{formatMoney(subtotal)}</span>
        </div>
      </div>

      <button
        className="mt-4 w-full rounded-lg bg-error py-3 font-label text-xs font-bold tracking-widest text-on-primary uppercase transition-colors hover:bg-error/90"
        onClick={() =>
          onProceedOrder?.({
            orderNotes: selectionOrderNotes,
          })
        }
        type="button"
      >
        Proceed Order
      </button>

      <button
        className="mt-3 w-full py-2 text-xs text-on-surface-variant transition-colors hover:text-error"
        onClick={() => onClearOrder?.()}
        type="button"
      >
        Clear Cart
      </button>
    </div>
  );
}

function FullSummary({
  orderItems,
  subtotal,
  total,
  deliveryAddress,
  liveLocation,
  locationSharing,
  locationShareError,
  paymentMethod,
  placementError,
  placementLoading,
  onRemoveItem,
  onUpdateQuantity,
  onProceedOrder,
  onClearOrder,
  onBackToMenu,
  onDeliveryAddressChange,
  onPaymentMethodChange,
  onShareLiveLocation,
  onClearLiveLocation,
}) {
  const hasItems = orderItems.length > 0;
  const normalizedDeliveryAddress = String(deliveryAddress ?? "");
  const normalizedPaymentMethod = normalizePaymentMethod(paymentMethod);
  const liveLatitude = Number(liveLocation?.latitude);
  const liveLongitude = Number(liveLocation?.longitude);
  const hasLiveLocation = Number.isFinite(liveLatitude) && Number.isFinite(liveLongitude);
  const capturedAtTimestamp = new Date(liveLocation?.capturedAt ?? "").getTime();
  const capturedAtLabel = Number.isFinite(capturedAtTimestamp)
    ? new Date(capturedAtTimestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : "";
  const liveAccuracy = Number(liveLocation?.accuracy);
  const hasLiveAccuracy = Number.isFinite(liveAccuracy) && liveAccuracy > 0;
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const mapMarkerRef = useRef(null);
  const [selectedPinLocation, setSelectedPinLocation] = useState(() => {
    if (!hasLiveLocation) {
      return null;
    }

    return {
      latitude: Number(liveLatitude.toFixed(6)),
      longitude: Number(liveLongitude.toFixed(6)),
      accuracy: hasLiveAccuracy ? Number(liveAccuracy.toFixed(1)) : null,
      capturedAt: liveLocation?.capturedAt ?? new Date().toISOString(),
    };
  });
  const resolvedPinLocation =
    selectedPinLocation ??
    (hasLiveLocation
      ? {
          latitude: Number(liveLatitude.toFixed(6)),
          longitude: Number(liveLongitude.toFixed(6)),
          accuracy: hasLiveAccuracy ? Number(liveAccuracy.toFixed(1)) : null,
          capturedAt: liveLocation?.capturedAt ?? new Date().toISOString(),
        }
      : null);
  const selectedLatitude = Number(resolvedPinLocation?.latitude);
  const selectedLongitude = Number(resolvedPinLocation?.longitude);
  const hasSelectedPin = Number.isFinite(selectedLatitude) && Number.isFinite(selectedLongitude);
  const selectedAccuracy = Number(resolvedPinLocation?.accuracy);
  const hasSelectedAccuracy = Number.isFinite(selectedAccuracy) && selectedAccuracy > 0;
  const selectionOrderNotes = buildSelectionOrderNotes(orderItems);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) {
      return;
    }

    const initialLatitude = hasSelectedPin ? selectedLatitude : DEFAULT_MAP_CENTER.latitude;
    const initialLongitude = hasSelectedPin ? selectedLongitude : DEFAULT_MAP_CENTER.longitude;
    const map = L.map(mapContainerRef.current, { zoomControl: true }).setView(
      [initialLatitude, initialLongitude],
      16,
    );
    mapInstanceRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const customerPinIcon = L.divIcon({
      className: "customer-location-pin",
      html: '<div style="width:20px;height:20px;border-radius:9999px;background:#a52a2a;border:3px solid #fff;box-shadow:0 0 0 6px rgba(165,42,42,0.22);"></div>',
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });

    const marker = L.marker([initialLatitude, initialLongitude], {
      draggable: true,
      icon: customerPinIcon,
    }).addTo(map);
    mapMarkerRef.current = marker;

    const applySelection = (latitudeValue, longitudeValue) => {
      const latitude = parseCoordinate(latitudeValue, -90, 90);
      const longitude = parseCoordinate(longitudeValue, -180, 180);
      if (latitude === null || longitude === null) {
        return;
      }

      setSelectedPinLocation({
        latitude: Number(latitude.toFixed(6)),
        longitude: Number(longitude.toFixed(6)),
        accuracy: null,
        capturedAt: new Date().toISOString(),
      });
    };

    const handleDragEnd = () => {
      const markerPosition = marker.getLatLng();
      applySelection(markerPosition.lat, markerPosition.lng);
    };

    const handleMapClick = (event) => {
      const latitude = parseCoordinate(event?.latlng?.lat, -90, 90);
      const longitude = parseCoordinate(event?.latlng?.lng, -180, 180);
      if (latitude === null || longitude === null) {
        return;
      }

      marker.setLatLng([latitude, longitude]);
      applySelection(latitude, longitude);
    };

    marker.on("dragend", handleDragEnd);
    map.on("click", handleMapClick);

    requestAnimationFrame(() => map.invalidateSize(true));
    const mapInvalidateTimer = window.setTimeout(() => map.invalidateSize(true), 160);

    return () => {
      window.clearTimeout(mapInvalidateTimer);
      marker.off("dragend", handleDragEnd);
      map.off("click", handleMapClick);
      map.remove();
      mapMarkerRef.current = null;
      mapInstanceRef.current = null;
    };
  }, [hasSelectedPin, selectedLatitude, selectedLongitude]);

  useEffect(() => {
    if (hasSelectedPin || hasLiveLocation || !navigator?.geolocation?.getCurrentPosition) {
      return;
    }

    let cancelled = false;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (cancelled) {
          return;
        }

        const latitude = parseCoordinate(position?.coords?.latitude, -90, 90);
        const longitude = parseCoordinate(position?.coords?.longitude, -180, 180);
        if (latitude === null || longitude === null) {
          return;
        }

        const accuracy = Number(position?.coords?.accuracy);
        setSelectedPinLocation({
          latitude: Number(latitude.toFixed(6)),
          longitude: Number(longitude.toFixed(6)),
          accuracy: Number.isFinite(accuracy) ? Number(accuracy.toFixed(1)) : null,
          capturedAt: new Date().toISOString(),
        });
      },
      () => {},
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      },
    );

    return () => {
      cancelled = true;
    };
  }, [hasSelectedPin, hasLiveLocation]);

  useEffect(() => {
    if (!hasSelectedPin || !mapMarkerRef.current || !mapInstanceRef.current) {
      return;
    }

    mapMarkerRef.current.setLatLng([selectedLatitude, selectedLongitude]);
  }, [hasSelectedPin, selectedLatitude, selectedLongitude]);

  return (
    <div className="customer-shell bg-background text-on-surface">
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 pb-16 pt-8 sm:gap-10 sm:px-6 sm:pb-20 sm:pt-10 md:flex-row md:gap-12 md:px-8 md:pt-12">
        <div className="flex-grow space-y-12">
          <header className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <h1 className="mb-4 font-headline text-4xl font-black leading-none tracking-tight uppercase sm:text-5xl md:text-6xl lg:text-8xl">
                ORDER SUMMARY
              </h1>
              <div className="h-1 w-24 bg-error"></div>
            </div>
            <button
              className="self-start rounded-full border border-outline-variant/50 bg-surface px-6 py-2 font-label text-xs font-bold tracking-widest text-on-surface uppercase transition-colors hover:bg-surface-container-low"
              onClick={() => onBackToMenu?.()}
              type="button"
            >
              Back To Menu
            </button>
          </header>

          <section className="space-y-6">
            <div className="flex items-center gap-4">
              <span
                className="material-symbols-outlined text-error"
                style={{ fontVariationSettings: '"FILL" 1' }}
              >
                location_on
              </span>
              <h2 className="font-headline text-xl font-bold tracking-wider uppercase">DELIVERY DESTINATION</h2>
            </div>
            <div className="overflow-hidden rounded-xl border border-outline-variant/50 bg-surface shadow-sm">
              <div className="space-y-4 border-b border-outline-variant/30 bg-surface-container-low p-6">
                <div className="space-y-1">
                  <p className="text-xs font-medium tracking-widest text-on-surface-variant uppercase">DROP-OFF POINT</p>
                  <p className="font-headline text-lg font-bold uppercase">Set your destination address for this order</p>
                  <p className="text-[10px] font-bold tracking-widest text-on-surface-variant uppercase">
                    Address and live location are both required
                  </p>
                </div>
                <textarea
                    className="w-full resize-none rounded-xl border border-outline-variant/40 bg-surface p-4 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-error focus:ring-1 focus:ring-error"
                  onChange={(event) => onDeliveryAddressChange?.(event.target.value)}
                  placeholder="Enter complete destination address (house/unit, street, city)"
                  rows={3}
                  value={normalizedDeliveryAddress}
                />
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    className="inline-flex items-center gap-2 rounded-lg border border-error/30 bg-error/10 px-4 py-2 text-[11px] font-bold tracking-widest text-error uppercase transition-colors hover:bg-error/20 disabled:cursor-not-allowed disabled:opacity-50"
                    onClick={() =>
                      onShareLiveLocation?.(
                        hasSelectedPin
                          ? {
                              latitude: selectedLatitude,
                              longitude: selectedLongitude,
                              accuracy: hasSelectedAccuracy ? Number(selectedAccuracy.toFixed(1)) : null,
                              capturedAt: resolvedPinLocation?.capturedAt ?? new Date().toISOString(),
                            }
                          : undefined,
                      )
                    }
                    type="button"
                    disabled={locationSharing && !hasSelectedPin}
                  >
                    <span className="material-symbols-outlined text-sm">my_location</span>
                    {locationSharing
                      ? hasLiveLocation
                        ? "Live Sharing Active"
                        : "Sharing..."
                      : hasSelectedPin
                        ? hasLiveLocation
                          ? "Update Shared Pin"
                          : "Share Live Location"
                        : "Set Pin On Map"}
                  </button>
                  {hasLiveLocation ? (
                    <button
                       className="inline-flex items-center gap-2 rounded-lg border border-outline-variant/40 bg-surface px-4 py-2 text-[11px] font-bold tracking-widest text-on-surface uppercase transition-colors hover:bg-surface-container-low"
                      onClick={() => onClearLiveLocation?.()}
                      type="button"
                    >
                      <span className="material-symbols-outlined text-sm">close</span>
                      Clear Pin
                    </button>
                  ) : null}
                </div>
                {hasLiveLocation ? (
                  <div className="rounded-lg border border-tertiary/30 bg-tertiary/10 px-3 py-3">
                    <p className="text-[10px] font-bold tracking-widest text-tertiary uppercase">
                      Live location shared for rider navigation
                    </p>
                      <p className="mt-1 font-headline text-xs text-on-surface">
                      {liveLatitude.toFixed(6)}, {liveLongitude.toFixed(6)}
                    </p>
                      <p className="mt-1 text-[10px] text-on-surface-variant">
                      {hasLiveAccuracy ? `Accuracy: +/-${liveAccuracy.toFixed(0)}m` : "Accuracy: n/a"}
                      {capturedAtLabel ? ` - Captured ${capturedAtLabel}` : ""}
                    </p>
                  </div>
                ) : null}
                {hasSelectedPin ? (
                  <div className="rounded-lg border border-outline-variant/40 bg-surface px-3 py-3">
                    <p className="text-[10px] font-bold tracking-widest text-on-surface-variant uppercase">
                      Draggable pin selected
                    </p>
                    <p className="mt-1 font-headline text-xs text-on-surface">
                      {selectedLatitude.toFixed(6)}, {selectedLongitude.toFixed(6)}
                    </p>
                    <p className="mt-1 text-[10px] text-on-surface-variant">
                      Drag pin or tap map to set exact drop-off point, then tap Share Live Location.
                    </p>
                  </div>
                ) : null}
                {locationSharing ? (
                  <p className="text-[10px] font-bold tracking-widest text-on-surface-variant uppercase">
                    Live GPS updates are active until you tap Clear Pin or place the order.
                  </p>
                ) : null}
                {locationShareError ? (
                  <p className="rounded-lg border border-error/40 bg-error-container/20 px-3 py-2 text-[11px] text-error">
                    {locationShareError}
                  </p>
                ) : null}
              </div>
              <div className="relative h-64 w-full overflow-hidden">
                <div ref={mapContainerRef} className="h-full w-full" />
                <div className="pointer-events-none absolute left-3 top-3 rounded-md border border-outline-variant/50 bg-surface/90 px-3 py-2 text-[10px] font-bold tracking-widest text-on-surface uppercase backdrop-blur">
                  Draggable live location pin
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-8">
            <div className="flex items-center gap-4">
              <span
                className="material-symbols-outlined text-error"
                style={{ fontVariationSettings: '"FILL" 1' }}
              >
                restaurant_menu
              </span>
              <h2 className="font-headline text-xl font-bold tracking-wider uppercase">YOUR SELECTION</h2>
            </div>

            {!hasItems ? (
              <div className="rounded-xl border border-outline-variant/10 bg-surface-container p-10">
                <EmptyCartState />
              </div>
            ) : (
              <div className="space-y-4">
                {orderItems.map((item, index) => (
                  <div
                    key={item.id || `${item.title}-${index}`}
                    className="group flex items-center gap-4 rounded-xl border border-outline-variant/40 bg-surface p-4 transition-colors hover:bg-surface-container-low sm:gap-6 sm:p-6"
                  >
                    <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-lg bg-surface-container-lowest">
                      <img alt={item.title} className="h-full w-full object-cover" src={item.image} />
                    </div>
                    <div className="flex-grow">
                      <div className="flex items-start justify-between">
                        <h3 className="font-headline text-xl font-bold tracking-tight uppercase">{item.title}</h3>
                        <p className="font-headline text-lg font-black">
                          {formatMoney(toNumber(item.price) * toNumber(item.quantity))}
                        </p>
                      </div>
                      {item.notes && <p className="mt-1 text-sm text-on-surface-variant">{item.notes}</p>}
                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <button
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-lowest transition-colors hover:bg-surface-container-highest"
                          onClick={() => onUpdateQuantity?.(index, toNumber(item.quantity) - 1)}
                          type="button"
                        >
                          <span className="material-symbols-outlined text-sm">remove</span>
                        </button>
                        <span className="rounded-full bg-surface-container-lowest px-3 py-1 text-xs font-bold tracking-widest uppercase">
                          QTY: {toNumber(item.quantity)}
                        </span>
                        <button
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-container-lowest transition-colors hover:bg-surface-container-highest"
                          onClick={() => onUpdateQuantity?.(index, toNumber(item.quantity) + 1)}
                          type="button"
                        >
                          <span className="material-symbols-outlined text-sm">add</span>
                        </button>
                        <button
                          className="ml-auto text-xs font-bold tracking-widest text-on-surface-variant uppercase transition-colors hover:text-error"
                          onClick={() => onRemoveItem?.(index)}
                          type="button"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="w-full flex-shrink-0 lg:w-[400px]">
          <div className="sticky top-24 space-y-6">
            <div className="space-y-6 rounded-xl border border-outline-variant/50 bg-surface p-8 shadow-sm">
              <h2 className="font-headline text-sm font-bold tracking-[0.2em] text-on-surface-variant uppercase">PAYMENT METHOD</h2>
              <div className="space-y-3">
                {PAYMENT_METHOD_OPTIONS.map((option) => {
                  const isActive = option.value === normalizedPaymentMethod;

                  return (
                    <button
                      className={`flex w-full items-center justify-between rounded-xl border p-4 text-left transition-all ${
                        isActive
                          ? "border-error bg-error/10 ring-2 ring-error/20"
                          : "border-outline-variant/40 bg-surface-container-low hover:border-outline-variant/70"
                      }`}
                      key={option.value}
                      onClick={() => onPaymentMethodChange?.(option.value)}
                      type="button"
                    >
                      <div className="flex items-center gap-4">
                        <span className={`material-symbols-outlined ${isActive ? "text-error" : "opacity-50"}`}>
                          {option.icon}
                        </span>
                        <div>
                          <p className="text-sm font-bold">{option.label}</p>
                          <p className="text-[10px] tracking-widest text-on-surface-variant uppercase">
                            {option.caption}
                          </p>
                        </div>
                      </div>
                      {isActive ? (
                        <span className="rounded bg-error px-2 py-0.5 text-[10px] font-black tracking-tighter text-on-primary">
                          ACTIVE
                        </span>
                      ) : (
                        <div className="h-4 w-4 rounded-full border border-outline-variant"></div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-8 rounded-xl border border-outline-variant/50 bg-surface p-8 shadow-sm">
              <div className="space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium tracking-widest text-on-surface-variant uppercase">Subtotal</span>
                  <span className="font-headline font-bold">{formatMoney(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium tracking-widest text-on-surface-variant uppercase">Shipping Fee</span>
                  <span className="font-headline font-bold">{formatMoney(DELIVERY_FEE)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium tracking-widest text-on-surface-variant uppercase">Service Fee</span>
                  <span className="font-headline font-bold">{formatMoney(SERVICE_FEE)}</span>
                </div>
                <div className="flex items-end justify-between border-t border-outline-variant/20 pt-6">
                  <div>
                    <p className="mb-1 text-[10px] font-black tracking-[0.3em] text-on-surface-variant uppercase">TOTAL AMOUNT</p>
                    <p className="font-headline text-5xl font-black tracking-tighter text-error">{formatMoney(total)}</p>
                  </div>
                </div>
              </div>

              <button
                className="w-full rounded-lg bg-error py-6 font-label text-xl font-bold tracking-widest text-on-primary uppercase transition-colors hover:bg-error/90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
                disabled={!hasItems || placementLoading}
                onClick={() =>
                  onProceedOrder?.({
                    orderNotes: selectionOrderNotes,
                  })
                }
                type="button"
              >
                {placementLoading ? "Placing Order..." : "Place Order"}
              </button>

              {placementError ? (
                <p className="rounded-xl border border-error/40 bg-error-container/20 px-4 py-3 text-center text-xs font-medium text-error">
                  {placementError}
                </p>
              ) : null}

              <button
                className="w-full py-2 text-xs font-bold tracking-widest text-on-surface-variant uppercase transition-colors hover:text-error"
                onClick={() => onClearOrder?.()}
                type="button"
              >
                Clear Cart
              </button>

              <p className="text-center text-[10px] leading-relaxed tracking-widest text-on-surface-variant uppercase">
                By placing your order, you agree to our
                <br />
                <button className="underline transition-colors hover:text-error" type="button">
                  Terms of Kinetic Logistics
                </button>
              </p>
            </div>

            <div className="flex items-center gap-4 rounded-xl border border-error/30 bg-error/10 p-4">
              <span
                className="material-symbols-outlined text-error"
                style={{ fontVariationSettings: '"FILL" 1' }}
              >
                stars
              </span>
              <p className="text-xs font-bold tracking-widest text-error uppercase">You're earning 450 loyalty points</p>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}

function CustomerOrderSummary({
  orderItems = [],
  deliveryAddress = "",
  liveLocation = null,
  locationSharing = false,
  locationShareError = "",
  paymentMethod = "cash_on_delivery",
  placementError = "",
  placementLoading = false,
  onDeliveryAddressChange,
  onPaymentMethodChange,
  onRemoveItem,
  onUpdateQuantity,
  onProceedOrder,
  onClearOrder,
  onBackToMenu,
  onShareLiveLocation,
  onClearLiveLocation,
  variant = "compact",
}) {
  const [receiptDownloadError, setReceiptDownloadError] = useState("");
  const subtotal = orderItems.reduce(
    (sum, item) => sum + toNumber(item.price) * toNumber(item.quantity),
    0,
  );
  const total = subtotal + DELIVERY_FEE + SERVICE_FEE;
  const orderActionError = placementError || receiptDownloadError;

  const handleProceedOrderAndDownloadReceipt = async (proceedContext = {}) => {
    setReceiptDownloadError("");

    if (!onProceedOrder) {
      return null;
    }

    const result = await onProceedOrder(proceedContext);
    if (!result?.success) {
      return result;
    }

    try {
      await downloadProfessionalReceiptPdf({
        order: result.order ?? null,
        receipt: result.receipt ?? null,
        warning: result.warning ?? "",
        fallbackDeliveryAddress: deliveryAddress,
        fallbackPaymentMethod: paymentMethod,
      });
    } catch (error) {
      setReceiptDownloadError(error?.message ?? "Order placed but receipt download failed.");
    }

    return result;
  };

  const summaryContent =
    variant === "full" ? (
      <FullSummary
        onBackToMenu={onBackToMenu}
        deliveryAddress={deliveryAddress}
        liveLocation={liveLocation}
        locationSharing={locationSharing}
        locationShareError={locationShareError}
        paymentMethod={paymentMethod}
        onClearOrder={onClearOrder}
        onDeliveryAddressChange={onDeliveryAddressChange}
        onPaymentMethodChange={onPaymentMethodChange}
        onShareLiveLocation={onShareLiveLocation}
        onClearLiveLocation={onClearLiveLocation}
        placementError={orderActionError}
        placementLoading={placementLoading}
        onProceedOrder={handleProceedOrderAndDownloadReceipt}
        onRemoveItem={onRemoveItem}
        onUpdateQuantity={onUpdateQuantity}
        orderItems={orderItems}
        subtotal={subtotal}
        total={total}
      />
    ) : (
      <CompactSummary
        onClearOrder={onClearOrder}
        onProceedOrder={handleProceedOrderAndDownloadReceipt}
        onRemoveItem={onRemoveItem}
        onUpdateQuantity={onUpdateQuantity}
        orderItems={orderItems}
        subtotal={subtotal}
      />
    );

  return summaryContent;
}

export default CustomerOrderSummary;

