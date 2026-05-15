import { useEffect, useMemo, useState } from "react";
import "./index.css";
import AdminSidebar from "./AdminSidebar.jsx";
import {
  fetchAdminUsers,
  fetchDailySalesAuditRows,
  fetchRiderLogisticsRows,
  fetchTerminalAuditRows,
  fetchTopSellingOrderItems,
} from "../createClient.js";

const dailySalesPageSize = 4;
const topSalesWindowDays = 30;
const inventoryAuditExportLimit = 5000;
const terminalAuditLimit = 200;
const terminalAuditPageSize = 5;
const riderLogisticsLimit = 50;

const auditCurrencyFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatAuditDate(dayKey) {
  const parsedDate = new Date(`${String(dayKey ?? "").trim()}T00:00:00`);
  if (Number.isNaN(parsedDate.getTime())) {
    return String(dayKey ?? "").toUpperCase();
  }

  return parsedDate.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).toUpperCase();
}

function formatAuditCurrency(value) {
  return auditCurrencyFormatter.format(Number.isFinite(Number(value)) ? Number(value) : 0);
}

function toAuditNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

const REPORT_PDF_PAGE_WIDTH = 841.89;
const REPORT_PDF_PAGE_HEIGHT = 595.28;
const REPORT_PDF_MARGIN_X = 40;
const REPORT_PDF_ROW_HEIGHT = 20;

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

function estimatePdfTextWidth(text, fontSize) {
  return String(text ?? "").length * fontSize * 0.52;
}

function truncatePdfText(value, maxChars = 26) {
  const normalized = String(value ?? "").trim();
  if (!normalized) {
    return "-";
  }
  if (normalized.length <= maxChars) {
    return normalized;
  }
  return `${normalized.slice(0, Math.max(1, maxChars - 1))}…`;
}

function drawCenteredPdfText(commands, textValue, fontSize, yValue) {
  const normalized = String(textValue ?? "");
  const textWidth = estimatePdfTextWidth(normalized, fontSize);
  const xValue = REPORT_PDF_PAGE_WIDTH / 2 - textWidth / 2;
  commands.push(
    `BT /F1 ${toPdfNumber(fontSize)} Tf ${toPdfNumber(xValue)} ${toPdfNumber(yValue)} Td (${escapePdfText(normalized)}) Tj ET`,
  );
}

function buildProfessionalPdfPage({
  reportTitle,
  metadataEntries = [],
  headers = [],
  rows = [],
  summaryEntries = [],
  pageNumber = 1,
  totalPages = 1,
}) {
  const commands = [];
  const columnsCount = Math.max(1, headers.length);
  const tableWidth = REPORT_PDF_PAGE_WIDTH - REPORT_PDF_MARGIN_X * 2;
  const colWidth = tableWidth / columnsCount;
  const tableX = REPORT_PDF_MARGIN_X;
  const metaBaseY = 520;
  const metaLineHeight = 14;
  const tableTop = metaBaseY - metaLineHeight * Math.max(1, metadataEntries.length) - 20;
  const tableBottom = tableTop - REPORT_PDF_ROW_HEIGHT * (rows.length + 1);

  commands.push("0 g");
  drawCenteredPdfText(commands, "ANDREI BITES CORNER", 20, 560);
  drawCenteredPdfText(commands, reportTitle, 12, 540);

  metadataEntries.forEach((entry, index) => {
    const label = String(entry?.[0] ?? "").trim();
    const value = String(entry?.[1] ?? "").trim();
    const lineText = label ? `${label}: ${value}` : value;
    drawCenteredPdfText(commands, lineText, 9, metaBaseY - index * metaLineHeight);
  });

  commands.push("0.94 0.94 0.94 rg");
  commands.push(
    `${toPdfNumber(tableX)} ${toPdfNumber(tableTop - REPORT_PDF_ROW_HEIGHT)} ${toPdfNumber(tableWidth)} ${toPdfNumber(REPORT_PDF_ROW_HEIGHT)} re f`,
  );
  commands.push("0 G");
  commands.push("0.7 w");

  for (let rowIndex = 0; rowIndex <= rows.length + 1; rowIndex += 1) {
    const y = tableTop - rowIndex * REPORT_PDF_ROW_HEIGHT;
    commands.push(`${toPdfNumber(tableX)} ${toPdfNumber(y)} m ${toPdfNumber(tableX + tableWidth)} ${toPdfNumber(y)} l S`);
  }

  for (let colIndex = 0; colIndex <= columnsCount; colIndex += 1) {
    const x = tableX + colWidth * colIndex;
    commands.push(`${toPdfNumber(x)} ${toPdfNumber(tableTop)} m ${toPdfNumber(x)} ${toPdfNumber(tableBottom)} l S`);
  }

  // Force all table/header/body text to black.
  commands.push("0 g");

  const drawCenteredCell = (textValue, x, y, width, fontSize, maxChars) => {
    const truncated = truncatePdfText(textValue, maxChars);
    const textWidth = estimatePdfTextWidth(truncated, fontSize);
    const textX = x + (width - textWidth) / 2;
    commands.push(
      `BT /F1 ${toPdfNumber(fontSize)} Tf ${toPdfNumber(textX)} ${toPdfNumber(y)} Td (${escapePdfText(truncated)}) Tj ET`,
    );
  };

  headers.forEach((header, index) => {
    const x = tableX + colWidth * index;
    drawCenteredCell(header, x, tableTop - 14, colWidth, 8.5, 24);
  });

  rows.forEach((row, rowIndex) => {
    row.forEach((cellValue, colIndex) => {
      const x = tableX + colWidth * colIndex;
      const y = tableTop - REPORT_PDF_ROW_HEIGHT * (rowIndex + 1) - 14;
      drawCenteredCell(cellValue, x, y, colWidth, 8.5, colWidth > 120 ? 32 : 18);
    });
  });

  if (summaryEntries.length > 0 && pageNumber === totalPages) {
    const summaryStartY = tableBottom - 18;
    summaryEntries.forEach((entry, index) => {
      const label = String(entry?.[0] ?? "").trim();
      const value = String(entry?.[1] ?? "").trim();
      drawCenteredPdfText(commands, `${label}: ${value}`, 9, summaryStartY - index * 13);
    });
  }

  drawCenteredPdfText(commands, `Page ${pageNumber} of ${totalPages}`, 9, 28);
  return commands.join("\n");
}

function createPdfDocumentFromPageStreams(pageStreams) {
  const safeStreams = Array.isArray(pageStreams) && pageStreams.length > 0 ? pageStreams : [""];
  const textEncoder = new TextEncoder();
  const objectBodies = new Map();
  const pageObjectIds = [];
  let nextObjectId = 4;

  safeStreams.forEach((streamContent) => {
    const pageObjectId = nextObjectId;
    const contentObjectId = nextObjectId + 1;
    nextObjectId += 2;
    pageObjectIds.push(pageObjectId);

    const streamLength = textEncoder.encode(streamContent).length;
    objectBodies.set(contentObjectId, `<< /Length ${streamLength} >>\nstream\n${streamContent}\nendstream`);
    objectBodies.set(
      pageObjectId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${toPdfNumber(REPORT_PDF_PAGE_WIDTH)} ${toPdfNumber(REPORT_PDF_PAGE_HEIGHT)}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjectId} 0 R >>`,
    );
  });

  objectBodies.set(1, "<< /Type /Catalog /Pages 2 0 R >>");
  objectBodies.set(2, `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjectIds.length} >>`);
  objectBodies.set(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");

  const maxObjectId = nextObjectId - 1;
  const offsets = new Array(maxObjectId + 1).fill(0);
  let pdf = "%PDF-1.4\n";

  for (let objectId = 1; objectId <= maxObjectId; objectId += 1) {
    const body = objectBodies.get(objectId) ?? "";
    offsets[objectId] = textEncoder.encode(pdf).length;
    pdf += `${objectId} 0 obj\n${body}\nendobj\n`;
  }

  const xrefOffset = textEncoder.encode(pdf).length;
  pdf += `xref\n0 ${maxObjectId + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let objectId = 1; objectId <= maxObjectId; objectId += 1) {
    pdf += `${String(offsets[objectId]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${maxObjectId + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return textEncoder.encode(pdf);
}

function downloadPdfReport({
  filename,
  reportTitle,
  metadataEntries = [],
  headers = [],
  rows = [],
  summaryEntries = [],
}) {
  if (typeof window === "undefined") {
    return;
  }

  const rowsPerPage = 14;
  const safeRows = Array.isArray(rows) ? rows : [];
  const totalPages = Math.max(1, Math.ceil(safeRows.length / rowsPerPage));
  const pageStreams = [];

  for (let pageIndex = 0; pageIndex < totalPages; pageIndex += 1) {
    const pageRows = safeRows.slice(pageIndex * rowsPerPage, pageIndex * rowsPerPage + rowsPerPage);
    pageStreams.push(
      buildProfessionalPdfPage({
        reportTitle,
        metadataEntries,
        headers,
        rows: pageRows,
        summaryEntries,
        pageNumber: pageIndex + 1,
        totalPages,
      }),
    );
  }

  const pdfBytes = createPdfDocumentFromPageStreams(pageStreams);
  const pdfBlob = new Blob([pdfBytes], { type: "application/pdf" });
  const blobUrl = window.URL.createObjectURL(pdfBlob);
  const anchor = document.createElement("a");
  anchor.href = blobUrl;
  anchor.download = filename;
  anchor.click();
  window.URL.revokeObjectURL(blobUrl);
}

function formatLocalDateInputValue(dateValue = new Date()) {
  const year = String(dateValue.getFullYear());
  const month = String(dateValue.getMonth() + 1).padStart(2, "0");
  const day = String(dateValue.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function shiftDateInputValue(dateInput, daysDelta) {
  const [yearText, monthText, dayText] = String(dateInput ?? "").split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);

  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return formatLocalDateInputValue(new Date());
  }

  const shiftedDate = new Date(year, month - 1, day + Number(daysDelta ?? 0), 0, 0, 0, 0);
  return formatLocalDateInputValue(shiftedDate);
}

function getAuditRangeLabel(range) {
  if (range === "custom") {
    return "Custom Range";
  }

  if (range === "year" || range === "yearly") {
    return "Last 365 Days";
  }

  if (range === "month" || range === "monthly") {
    return "Last 30 Days";
  }

  if (range === "week" || range === "weekly") {
    return "Last 7 Days";
  }

  if (range === "today" || range === "daily") {
    return "Today";
  }

  return "Today";
}

function Reports({ onNavigate, onLogout }) {
  const [salesRange, setSalesRange] = useState("today");
  const [dailySalesDateFrom, setDailySalesDateFrom] = useState(() => formatLocalDateInputValue(new Date()));
  const [dailySalesDateTo, setDailySalesDateTo] = useState(() => formatLocalDateInputValue(new Date()));
  const [dailySalesModalDateFrom, setDailySalesModalDateFrom] = useState(() => formatLocalDateInputValue(new Date()));
  const [dailySalesModalDateTo, setDailySalesModalDateTo] = useState(() => formatLocalDateInputValue(new Date()));
  const [isDailySalesCalendarModalOpen, setIsDailySalesCalendarModalOpen] = useState(false);
  const [dailySalesRows, setDailySalesRows] = useState([]);
  const [dailySalesLoading, setDailySalesLoading] = useState(true);
  const [dailySalesError, setDailySalesError] = useState("");
  const [dailySalesPage, setDailySalesPage] = useState(1);
  const [topSalesItems, setTopSalesItems] = useState([]);
  const [topSalesLoading, setTopSalesLoading] = useState(true);
  const [topSalesError, setTopSalesError] = useState("");
  const [terminalAuditRows, setTerminalAuditRows] = useState([]);
  const [terminalAuditLoading, setTerminalAuditLoading] = useState(true);
  const [terminalAuditError, setTerminalAuditError] = useState("");
  const [riderLogisticsRows, setRiderLogisticsRows] = useState([]);
  const [riderLogisticsLoading, setRiderLogisticsLoading] = useState(true);
  const [riderLogisticsError, setRiderLogisticsError] = useState("");
  const [riderCommissionPerDelivery, setRiderCommissionPerDelivery] = useState(0);
  const [terminalAuditPage, setTerminalAuditPage] = useState(1);
  const [terminalRange, setTerminalRange] = useState("daily");
  const [terminalDateFrom, setTerminalDateFrom] = useState(() => formatLocalDateInputValue(new Date()));
  const [terminalDateTo, setTerminalDateTo] = useState(() => formatLocalDateInputValue(new Date()));
  const [terminalModalDateFrom, setTerminalModalDateFrom] = useState(() => formatLocalDateInputValue(new Date()));
  const [terminalModalDateTo, setTerminalModalDateTo] = useState(() => formatLocalDateInputValue(new Date()));
  const [isTerminalRangeModalOpen, setIsTerminalRangeModalOpen] = useState(false);
  const [isTerminalAuditExporting, setIsTerminalAuditExporting] = useState(false);
  const [isRiderPayrollExporting, setIsRiderPayrollExporting] = useState(false);
  const [isInventoryAuditExporting, setIsInventoryAuditExporting] = useState(false);
  const salesDays = salesRange === "year" ? 365 : salesRange === "month" ? 30 : salesRange === "week" ? 7 : 1;
  const dailySalesRangeLabel =
    salesRange === "custom"
      ? "Custom Range"
      : salesRange === "year"
      ? "Yearly Range"
      : salesRange === "month"
        ? "Monthly Range"
        : salesRange === "week"
          ? "Weekly Range"
          : "Today";
  const dailySalesCoverageLabel =
    salesRange === "custom" ? `Custom (${dailySalesDateFrom} to ${dailySalesDateTo})` : getAuditRangeLabel(salesRange);
  const terminalAuditDays = terminalRange === "yearly" ? 365 : terminalRange === "monthly" ? 30 : terminalRange === "weekly" ? 7 : 1;
  const terminalRangeLabel =
    terminalRange === "custom"
      ? "Custom Range"
      : terminalRange === "yearly"
      ? "Yearly Range"
      : terminalRange === "monthly"
        ? "Monthly Range"
        : terminalRange === "weekly"
          ? "Weekly Range"
          : "Daily Range";
  const terminalCoverageLabel =
    terminalRange === "custom" ? `Custom (${terminalDateFrom} to ${terminalDateTo})` : getAuditRangeLabel(terminalRange);
  const dailySalesRowsDescending = useMemo(() => [...dailySalesRows].reverse(), [dailySalesRows]);
  const dailySalesTotalPages = useMemo(
    () => Math.max(1, Math.ceil(dailySalesRowsDescending.length / dailySalesPageSize)),
    [dailySalesRowsDescending.length],
  );
  const paginatedDailySalesRows = useMemo(() => {
    const startIndex = (dailySalesPage - 1) * dailySalesPageSize;
    return dailySalesRowsDescending.slice(startIndex, startIndex + dailySalesPageSize);
  }, [dailySalesPage, dailySalesRowsDescending]);
  const terminalAuditTotalPages = useMemo(
    () => Math.max(1, Math.ceil(terminalAuditRows.length / terminalAuditPageSize)),
    [terminalAuditRows.length],
  );
  const paginatedTerminalAuditRows = useMemo(() => {
    const startIndex = (terminalAuditPage - 1) * terminalAuditPageSize;
    return terminalAuditRows.slice(startIndex, startIndex + terminalAuditPageSize);
  }, [terminalAuditPage, terminalAuditRows]);

  useEffect(() => {
    setDailySalesPage(1);
  }, [dailySalesDateFrom, dailySalesDateTo, salesRange]);

  useEffect(() => {
    if (dailySalesPage > dailySalesTotalPages) {
      setDailySalesPage(dailySalesTotalPages);
    }
  }, [dailySalesPage, dailySalesTotalPages]);

  useEffect(() => {
    setTerminalAuditPage(1);
  }, [terminalRange]);

  useEffect(() => {
    if (terminalAuditPage > terminalAuditTotalPages) {
      setTerminalAuditPage(terminalAuditTotalPages);
    }
  }, [terminalAuditPage, terminalAuditTotalPages]);

  useEffect(() => {
    let isMounted = true;

    const loadDailySalesRows = async () => {
      setDailySalesLoading(true);
      setDailySalesError("");

      try {
        const { rows, error } = await fetchDailySalesAuditRows(salesDays, {
          tableName: "order_items",
          startDate: salesRange === "custom" ? dailySalesDateFrom : undefined,
          endDate: salesRange === "custom" ? dailySalesDateTo : undefined,
        });

        if (!isMounted) {
          return;
        }

        if (error) {
          setDailySalesRows([]);
          setDailySalesError(error.message || "Unable to load daily sales from order_items.");
          return;
        }

        setDailySalesRows(Array.isArray(rows) ? rows : []);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setDailySalesRows([]);
        setDailySalesError(error?.message || "Unable to load daily sales from order_items.");
      } finally {
        if (isMounted) {
          setDailySalesLoading(false);
        }
      }
    };

    void loadDailySalesRows();

    return () => {
      isMounted = false;
    };
  }, [dailySalesDateFrom, dailySalesDateTo, salesDays, salesRange]);

  useEffect(() => {
    let isMounted = true;

    const loadTerminalAuditRows = async () => {
      setTerminalAuditLoading(true);
      setTerminalAuditError("");

      try {
        const [{ rows, error }, { users: allUsers }] = await Promise.all([
          fetchTerminalAuditRows(terminalAuditDays, terminalAuditLimit, {
            tableName: "orders",
            startDate: terminalRange === "custom" ? terminalDateFrom : undefined,
            endDate: terminalRange === "custom" ? terminalDateTo : undefined,
          }),
          fetchAdminUsers(1000),
        ]);

        const normalizedTerminalRows = Array.isArray(rows) ? rows : [];
        const terminalRowsByKey = new Map(
          normalizedTerminalRows.map((row) => [String(row?.cashierKey ?? "").trim().toLowerCase(), row]),
        );
        const terminalRowsByName = new Map(
          normalizedTerminalRows.map((row) => [String(row?.cashierName ?? "").trim().toLowerCase(), row]),
        );
        const cashierUsers = (Array.isArray(allUsers) ? allUsers : []).filter((userRow) =>
          String(userRow?.role ?? "").trim().toLowerCase().includes("cashier"),
        );
        const missingCashierRows = cashierUsers
          .map((cashierUser) => {
            const rawCashier = cashierUser?.raw && typeof cashierUser.raw === "object" ? cashierUser.raw : {};
            const cashierIdCandidate = rawCashier?.user_id ?? rawCashier?.id ?? null;
            const normalizedCashierId = String(cashierIdCandidate ?? "").trim();
            const cashierName = String(cashierUser?.name ?? "").trim() || "Cashier";
            const lookupKeys = [
              normalizedCashierId ? `id:${normalizedCashierId.toLowerCase()}` : "",
              `name:${cashierName.toLowerCase()}`,
            ].filter(Boolean);
            const hasExistingAuditRow = lookupKeys.some((key) => terminalRowsByKey.has(key)) || terminalRowsByName.has(cashierName.toLowerCase());

            if (hasExistingAuditRow) {
              return null;
            }

            return {
              cashierKey: lookupKeys[0] || `name:${cashierName.toLowerCase()}`,
              cashierName,
              cashierId: normalizedCashierId || null,
              transactions: 0,
              voidTransactions: 0,
              voidRate: 0,
              dineInSales: 0,
              takeoutSales: 0,
              totalSales: 0,
            };
          })
          .filter(Boolean);
        const mergedTerminalRows = [...normalizedTerminalRows, ...missingCashierRows].sort((first, second) => {
          if (toAuditNumber(second.transactions) !== toAuditNumber(first.transactions)) {
            return toAuditNumber(second.transactions) - toAuditNumber(first.transactions);
          }

          if (toAuditNumber(second.totalSales) !== toAuditNumber(first.totalSales)) {
            return toAuditNumber(second.totalSales) - toAuditNumber(first.totalSales);
          }

          if (toAuditNumber(first.voidRate) !== toAuditNumber(second.voidRate)) {
            return toAuditNumber(first.voidRate) - toAuditNumber(second.voidRate);
          }

          return String(first.cashierName ?? "").localeCompare(String(second.cashierName ?? ""));
        });

        if (!isMounted) {
          return;
        }

        if (error) {
          setTerminalAuditRows([]);
          setTerminalAuditError(error.message || "Unable to load POS cashier terminal audit rows from orders.");
          return;
        }

        setTerminalAuditRows(mergedTerminalRows);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setTerminalAuditRows([]);
        setTerminalAuditError(error?.message || "Unable to load POS cashier terminal audit rows from orders.");
      } finally {
        if (isMounted) {
          setTerminalAuditLoading(false);
        }
      }
    };

    void loadTerminalAuditRows();

    return () => {
      isMounted = false;
    };
  }, [terminalAuditDays, terminalDateFrom, terminalDateTo, terminalRange]);

  const handleOpenDailySalesCalendarModal = () => {
    setDailySalesModalDateFrom(dailySalesDateFrom);
    setDailySalesModalDateTo(dailySalesDateTo);
    setIsDailySalesCalendarModalOpen(true);
  };

  const handleSelectDailySalesPreset = (presetValue) => {
    const todayValue = formatLocalDateInputValue(new Date());
    const daysBack = presetValue === "year" ? 364 : presetValue === "month" ? 29 : presetValue === "week" ? 6 : 0;
    const fromValue = shiftDateInputValue(todayValue, -daysBack);

    setDailySalesDateFrom(fromValue);
    setDailySalesDateTo(todayValue);
    setSalesRange(presetValue);
    setIsDailySalesCalendarModalOpen(false);
  };

  const handleApplyDailySalesCalendarRange = () => {
    const fromInput = String(dailySalesModalDateFrom ?? "").trim();
    const toInput = String(dailySalesModalDateTo ?? "").trim();

    if (!fromInput && !toInput) {
      setIsDailySalesCalendarModalOpen(false);
      return;
    }

    const normalizedFrom = fromInput || toInput;
    const normalizedTo = toInput || fromInput;
    const [fromValue, toValue] =
      normalizedFrom <= normalizedTo ? [normalizedFrom, normalizedTo] : [normalizedTo, normalizedFrom];

    setDailySalesDateFrom(fromValue);
    setDailySalesDateTo(toValue);
    setSalesRange("custom");
    setIsDailySalesCalendarModalOpen(false);
  };

  const handleOpenTerminalRangeModal = () => {
    setTerminalModalDateFrom(terminalDateFrom);
    setTerminalModalDateTo(terminalDateTo);
    setIsTerminalRangeModalOpen(true);
  };

  const handleSelectTerminalPreset = (presetValue) => {
    const todayValue = formatLocalDateInputValue(new Date());
    const daysBack =
      presetValue === "yearly" ? 364 : presetValue === "monthly" ? 29 : presetValue === "weekly" ? 6 : 0;
    const fromValue = shiftDateInputValue(todayValue, -daysBack);

    setTerminalDateFrom(fromValue);
    setTerminalDateTo(todayValue);
    setTerminalRange(presetValue);
    setIsTerminalRangeModalOpen(false);
  };

  const handleApplyTerminalCalendarRange = () => {
    const fromInput = String(terminalModalDateFrom ?? "").trim();
    const toInput = String(terminalModalDateTo ?? "").trim();

    if (!fromInput && !toInput) {
      setIsTerminalRangeModalOpen(false);
      return;
    }

    const normalizedFrom = fromInput || toInput;
    const normalizedTo = toInput || fromInput;
    const [fromValue, toValue] =
      normalizedFrom <= normalizedTo ? [normalizedFrom, normalizedTo] : [normalizedTo, normalizedFrom];

    setTerminalDateFrom(fromValue);
    setTerminalDateTo(toValue);
    setTerminalRange("custom");
    setIsTerminalRangeModalOpen(false);
  };

  useEffect(() => {
    let isMounted = true;

    const loadTopSellingItems = async () => {
      setTopSalesLoading(true);
      setTopSalesError("");

      try {
        const { items, error } = await fetchTopSellingOrderItems(topSalesWindowDays, 3, { tableName: "orders" });

        if (!isMounted) {
          return;
        }

        if (error) {
          setTopSalesItems([]);
          setTopSalesError(error.message || "Unable to load top sales items from orders.order_notes.");
          return;
        }

        setTopSalesItems(Array.isArray(items) ? items : []);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setTopSalesItems([]);
        setTopSalesError(error?.message || "Unable to load top sales items from orders.order_notes.");
      } finally {
        if (isMounted) {
          setTopSalesLoading(false);
        }
      }
    };

    void loadTopSellingItems();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadRiderLogisticsRows = async () => {
      setRiderLogisticsLoading(true);
      setRiderLogisticsError("");

      try {
        const { rows, commissionPerDelivery, error } = await fetchRiderLogisticsRows(terminalAuditDays, riderLogisticsLimit, {
          tableName: "orders",
          startDate: terminalRange === "custom" ? terminalDateFrom : undefined,
          endDate: terminalRange === "custom" ? terminalDateTo : undefined,
        });

        if (!isMounted) {
          return;
        }

        setRiderCommissionPerDelivery(toAuditNumber(commissionPerDelivery));

        if (error) {
          setRiderLogisticsRows([]);
          setRiderLogisticsError(error.message || "Unable to load rider logistics from orders.");
          return;
        }

        setRiderLogisticsRows(Array.isArray(rows) ? rows : []);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setRiderLogisticsRows([]);
        setRiderLogisticsError(error?.message || "Unable to load rider logistics from orders.");
      } finally {
        if (isMounted) {
          setRiderLogisticsLoading(false);
        }
      }
    };

    void loadRiderLogisticsRows();

    return () => {
      isMounted = false;
    };
  }, [terminalAuditDays, terminalDateFrom, terminalDateTo, terminalRange]);

  const handleExportDailySalesPdf = () => {
    if (typeof window === "undefined" || dailySalesRowsDescending.length === 0) {
      return;
    }

    const now = new Date();
    const rangeLabel = dailySalesCoverageLabel;
    const totalOrders = dailySalesRowsDescending.reduce((sum, row) => sum + toAuditNumber(row.orders), 0);
    const totalRevenue = dailySalesRowsDescending.reduce((sum, row) => sum + toAuditNumber(row.revenue), 0);
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    const exportDateLabel = now.toLocaleDateString("en-CA");
    const exportTimestamp = now.toLocaleString("en-PH", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });

    downloadPdfReport({
      filename: `daily-sales-audit-${salesRange}-${exportDateLabel}.pdf`,
      reportTitle: "DAILY SALES AUDIT REPORT",
      metadataEntries: [
        ["Coverage", rangeLabel],
        ["Generated At", exportTimestamp],
        ["Source Table", "order_items"],
        ["Currency", "PHP"],
      ],
      headers: ["No.", "Date", "Orders", "Average Order Value (PHP)", "Revenue (PHP)"],
      rows: dailySalesRowsDescending.map((row, index) => [
        index + 1,
        formatAuditDate(row.dayKey),
        toAuditNumber(row.orders),
        toAuditNumber(row.avgValue).toFixed(2),
        toAuditNumber(row.revenue).toFixed(2),
      ]),
      summaryEntries: [
        ["Total Orders", totalOrders],
        ["Average Order Value", averageOrderValue.toFixed(2)],
        ["Total Revenue (PHP)", totalRevenue.toFixed(2)],
      ],
    });
  };

  const handleExportCompleteInventoryAuditPdf = async () => {
    if (typeof window === "undefined" || isInventoryAuditExporting) {
      return;
    }

    setIsInventoryAuditExporting(true);

    try {
      const { items, error } = await fetchTopSellingOrderItems(topSalesWindowDays, inventoryAuditExportLimit, {
        tableName: "orders",
      });

      if (error) {
        setTopSalesError(error.message || "Unable to export complete inventory audit.");
        return;
      }

      const auditItems = Array.isArray(items) ? items : [];

      if (auditItems.length === 0) {
        setTopSalesError("No top sales data found to export for complete inventory audit.");
        return;
      }

      const now = new Date();
      const exportDateLabel = now.toLocaleDateString("en-CA");
      const exportTimestamp = now.toLocaleString("en-PH", {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
      const totalOrders = auditItems.reduce((sum, item) => sum + toAuditNumber(item.orders), 0);
      const totalUnits = auditItems.reduce((sum, item) => sum + toAuditNumber(item.unitsSold), 0);
      const totalRevenue = auditItems.reduce((sum, item) => sum + toAuditNumber(item.revenue), 0);
      const averageRevenuePerOrder = totalOrders > 0 ? totalRevenue / totalOrders : 0;
      const averageRevenuePerUnit = totalUnits > 0 ? totalRevenue / totalUnits : 0;
      const coverageLabel = getAuditRangeLabel("month");

      downloadPdfReport({
        filename: `complete-inventory-audit-${topSalesWindowDays}d-${exportDateLabel}.pdf`,
        reportTitle: "COMPLETE INVENTORY AUDIT REPORT",
        metadataEntries: [
          ["Coverage", coverageLabel],
          ["Generated At", exportTimestamp],
          ["Source Table", "orders.order_notes"],
          ["Ranking Basis", "Most Orders"],
          ["Currency", "PHP"],
        ],
        headers: [
          "Rank",
          "Item Name",
          "Orders",
          "Units Sold",
          "Order Share (%)",
          "Unit Share (%)",
          "Revenue (PHP)",
        ],
        rows: auditItems.map((item, index) => {
          const itemOrders = toAuditNumber(item.orders);
          const itemUnits = toAuditNumber(item.unitsSold);
          const orderSharePercent = totalOrders > 0 ? (itemOrders / totalOrders) * 100 : 0;

          return [
            index + 1,
            String(item.itemName ?? "").trim() || "Unnamed Item",
            itemOrders,
            itemUnits,
            orderSharePercent.toFixed(2),
            toAuditNumber(item.sharePercent).toFixed(2),
            toAuditNumber(item.revenue).toFixed(2),
          ];
        }),
        summaryEntries: [
          ["Total Orders", totalOrders],
          ["Total Units Sold", totalUnits],
          ["Total Revenue (PHP)", totalRevenue.toFixed(2)],
          ["Average Revenue Per Order (PHP)", averageRevenuePerOrder.toFixed(2)],
          ["Average Revenue Per Unit (PHP)", averageRevenuePerUnit.toFixed(2)],
        ],
      });
    } catch (error) {
      setTopSalesError(error?.message || "Unable to export complete inventory audit.");
    } finally {
      setIsInventoryAuditExporting(false);
    }
  };

  const handleExportTerminalReconciliationPdf = () => {
    if (typeof window === "undefined" || isTerminalAuditExporting || terminalAuditRows.length === 0) {
      return;
    }

    setIsTerminalAuditExporting(true);
    setTerminalAuditError("");

    try {
      const now = new Date();
      const exportDateLabel = now.toLocaleDateString("en-CA");
      const exportTimestamp = now.toLocaleString("en-PH", {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
      const totalTransactions = terminalAuditRows.reduce((sum, row) => sum + toAuditNumber(row.transactions), 0);
      const totalVoidTransactions = terminalAuditRows.reduce((sum, row) => sum + toAuditNumber(row.voidTransactions), 0);
      const totalDineInSales = terminalAuditRows.reduce((sum, row) => sum + toAuditNumber(row.dineInSales), 0);
      const totalTakeoutSales = terminalAuditRows.reduce((sum, row) => sum + toAuditNumber(row.takeoutSales), 0);
      const totalSales = terminalAuditRows.reduce((sum, row) => sum + toAuditNumber(row.totalSales), 0);
      const overallVoidRate = totalTransactions > 0 ? (totalVoidTransactions / totalTransactions) * 100 : 0;
      const rangeLabel = terminalCoverageLabel;

      downloadPdfReport({
        filename: `terminal-reconciliation-audit-${terminalRange}-${exportDateLabel}.pdf`,
        reportTitle: "TERMINAL RECONCILIATION AUDIT REPORT",
        metadataEntries: [
          ["Coverage", rangeLabel],
          ["Generated At", exportTimestamp],
          ["Source Table", "orders"],
          ["Filter", "POS cashier role"],
          ["Currency", "PHP"],
        ],
        headers: [
          "Rank",
          "Cashier",
          "Transactions",
          "Void Transactions",
          "Void Rate (%)",
          "Dine In Sales (PHP)",
          "Takeout Sales (PHP)",
          "Total Sales (PHP)",
        ],
        rows: terminalAuditRows.map((row, index) => [
          index + 1,
          String(row.cashierName ?? "").trim() || "Cashier",
          toAuditNumber(row.transactions),
          toAuditNumber(row.voidTransactions),
          toAuditNumber(row.voidRate).toFixed(2),
          toAuditNumber(row.dineInSales).toFixed(2),
          toAuditNumber(row.takeoutSales).toFixed(2),
          toAuditNumber(row.totalSales).toFixed(2),
        ]),
        summaryEntries: [
          ["Total Transactions", totalTransactions],
          ["Total Void Transactions", totalVoidTransactions],
          ["Overall Void Rate (%)", overallVoidRate.toFixed(2)],
          ["Total Dine In Sales (PHP)", totalDineInSales.toFixed(2)],
          ["Total Takeout Sales (PHP)", totalTakeoutSales.toFixed(2)],
          ["Total Sales (PHP)", totalSales.toFixed(2)],
        ],
      });
    } catch (error) {
      setTerminalAuditError(error?.message || "Unable to export terminal reconciliation report.");
    } finally {
      setIsTerminalAuditExporting(false);
    }
  };

  const handleExportRiderPayrollPdf = async () => {
    if (typeof window === "undefined" || isRiderPayrollExporting) {
      return;
    }

    setIsRiderPayrollExporting(true);

    try {
      const { rows, commissionPerDelivery, error } = await fetchRiderLogisticsRows(terminalAuditDays, 1000, {
        tableName: "orders",
        commissionPerDelivery: riderCommissionPerDelivery,
        startDate: terminalRange === "custom" ? terminalDateFrom : undefined,
        endDate: terminalRange === "custom" ? terminalDateTo : undefined,
      });

      if (error) {
        setRiderLogisticsError(error.message || "Unable to export rider payroll PDF.");
        return;
      }

      const payrollRows = Array.isArray(rows) ? rows : [];

      if (payrollRows.length === 0) {
        setRiderLogisticsError("No rider logistics data found to export payroll.");
        return;
      }

      const now = new Date();
      const exportDateLabel = now.toLocaleDateString("en-CA");
      const exportTimestamp = now.toLocaleString("en-PH", {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
      const rangeLabel = terminalCoverageLabel;
      const payoutPerDelivery = toAuditNumber(commissionPerDelivery);
      const totalAssignedOrders = payrollRows.reduce((sum, row) => sum + toAuditNumber(row.assignedOrders), 0);
      const totalDeliveries = payrollRows.reduce((sum, row) => sum + toAuditNumber(row.deliveries), 0);
      const totalCommission = payrollRows.reduce((sum, row) => sum + toAuditNumber(row.commission), 0);
      const weightedCompletionRate = totalAssignedOrders > 0 ? (totalDeliveries / totalAssignedOrders) * 100 : 0;

      downloadPdfReport({
        filename: `rider-payroll-audit-${terminalRange}-${exportDateLabel}.pdf`,
        reportTitle: "RIDER PAYROLL AUDIT REPORT",
        metadataEntries: [
          ["Coverage", rangeLabel],
          ["Generated At", exportTimestamp],
          ["Source Table", "orders"],
          ["Payout Rule", `${payoutPerDelivery.toFixed(2)} PHP per completed delivery`],
          ["Count Rule", "Only status complete_delivery/completed_delivery is payable"],
          ["Currency", "PHP"],
        ],
        headers: [
          "Rank",
          "Rider",
          "Assigned Orders",
          "Completed Deliveries",
          "Completion Rate (%)",
          "Commission Per Delivery (PHP)",
          "Commission (PHP)",
        ],
        rows: payrollRows.map((row, index) => [
          index + 1,
          String(row.riderName ?? "").trim() || "Rider",
          toAuditNumber(row.assignedOrders),
          toAuditNumber(row.deliveries),
          toAuditNumber(row.completionRate).toFixed(2),
          payoutPerDelivery.toFixed(2),
          toAuditNumber(row.commission).toFixed(2),
        ]),
        summaryEntries: [
          ["Total Riders", payrollRows.length],
          ["Total Assigned Orders", totalAssignedOrders],
          ["Total Completed Deliveries", totalDeliveries],
          ["Overall Completion Rate (%)", weightedCompletionRate.toFixed(2)],
          ["Total Payroll Commission (PHP)", totalCommission.toFixed(2)],
        ],
      });
    } catch (error) {
      setRiderLogisticsError(error?.message || "Unable to export rider payroll PDF.");
    } finally {
      setIsRiderPayrollExporting(false);
    }
  };

  return (
    <div className="admin-shell dashboard-shell flex min-h-screen bg-surface text-on-surface">
      <AdminSidebar
        activePage="reports"
        onLogout={onLogout}
        onNavigate={onNavigate}
      />
      <div className="flex-1">


<header className="sticky top-0 right-0 z-40 flex w-full items-center justify-between border-b border-outline-variant bg-surface px-8 py-4">
<div className="flex items-center gap-4">

<div className="flex items-center gap-6">
<div className="relative">


</div>
<div className="flex gap-4">


</div>
</div>
</div>
</header>

<main className="p-8">
<div className="max-w-[1600px] mx-auto space-y-12">

<div className="grid grid-cols-12 gap-8">

<div className="col-span-12 lg:col-span-7 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest">
<div className="p-6 flex justify-between items-center bg-surface-container-low">
<div>
<h2 className="text-lg font-black text-on-surface uppercase tracking-tight">Daily Sales Audit</h2>
<p className="text-xs text-on-surface-variant font-medium">Real-time revenue monitoring</p>
</div>
<div className="flex gap-3">
<button
className="bg-surface-container-high text-on-surface px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-2 hover:bg-surface-container-highest transition-colors"
onClick={handleOpenDailySalesCalendarModal}
type="button"
>
<span className="material-symbols-outlined text-sm" data-icon="calendar_month">calendar_month</span>
{dailySalesRangeLabel}
</button>
<button
className="bg-error text-white px-4 py-2 rounded-lg text-xs font-black uppercase flex items-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
disabled={dailySalesLoading || dailySalesRowsDescending.length === 0}
                                onClick={handleExportDailySalesPdf}
type="button"
>
<span className="material-symbols-outlined text-sm" data-icon="file_download">file_download</span>
                                EXPORT PDF
</button>
</div>
</div>
<div className="overflow-x-auto">
<table className="w-full text-left">
<thead className="bg-inverse-surface text-on-tertiary">
<tr>
<th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-tertiary">Date</th>
<th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-tertiary">Orders</th>
<th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-on-tertiary">Avg Value</th>
<th className="px-6 py-4 text-right text-[10px] font-black uppercase tracking-widest text-on-tertiary">Revenue</th>
</tr>
</thead>
<tbody className="divide-y divide-outline-variant/5">
{dailySalesLoading ? (
<tr>
<td className="px-6 py-5 text-sm text-on-surface-variant" colSpan={4}>Loading daily sales from order_items...</td>
</tr>
) : dailySalesError ? (
<tr>
<td className="px-6 py-5 text-sm text-error" colSpan={4}>{dailySalesError}</td>
</tr>
) : dailySalesRowsDescending.length === 0 ? (
<tr>
<td className="px-6 py-5 text-sm text-on-surface-variant" colSpan={4}>No daily sales found for this range.</td>
</tr>
) : (
paginatedDailySalesRows.map((row) => (
<tr className="hover:bg-surface transition-colors" key={row.dayKey}>
<td className="px-6 py-4 text-sm font-medium">{formatAuditDate(row.dayKey)}</td>
<td className="px-6 py-4 text-sm font-headline">{Number(row.orders ?? 0).toLocaleString()}</td>
<td className="px-6 py-4 text-sm text-on-surface-variant">{formatAuditCurrency(row.avgValue)}</td>
<td className="px-6 py-4 text-right text-sm font-black text-on-surface">{formatAuditCurrency(row.revenue)}</td>
</tr>
))
)}
</tbody>
</table>
</div>
<div className="px-6 py-4 border-t border-outline-variant flex items-center justify-between gap-3">
<p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
{dailySalesRowsDescending.length === 0
? "Showing 0 of 0 items"
: `Showing ${(dailySalesPage - 1) * dailySalesPageSize + 1}-${Math.min(dailySalesPage * dailySalesPageSize, dailySalesRowsDescending.length)} of ${dailySalesRowsDescending.length} items`}
</p>
<div className="flex items-center gap-2">
<button
className="px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest bg-surface-container-highest text-on-surface disabled:opacity-40 disabled:cursor-not-allowed"
disabled={dailySalesRowsDescending.length === 0 || dailySalesPage <= 1}
onClick={() => setDailySalesPage((page) => Math.max(1, page - 1))}
type="button"
>
Back View Items
</button>
<button
className="px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest bg-error text-white disabled:opacity-40 disabled:cursor-not-allowed"
disabled={dailySalesRowsDescending.length === 0 || dailySalesPage >= dailySalesTotalPages}
onClick={() => setDailySalesPage((page) => Math.min(dailySalesTotalPages, page + 1))}
type="button"
>
Next View Items
</button>
</div>
</div>
</div>

<div className="col-span-12 lg:col-span-5 bg-surface-container-lowest rounded-lg overflow-hidden border border-outline-variant">
<div className="p-6 bg-surface-container-low">
<div className="flex justify-between items-start mb-4">
<div>
<h2 className="text-lg font-black text-on-surface uppercase tracking-tight">Top sales Items</h2>
<p className="text-[10px] text-on-surface-variant uppercase">Last 30 days ranked by order count</p>
</div>
<button className="text-on-surface-variant hover:text-on-surface transition-colors">
<span className="material-symbols-outlined" data-icon="more_vert">more_vert</span>
</button>
</div>
<div className="space-y-4">
{topSalesLoading ? (
<p className="px-4 py-6 text-sm text-on-surface-variant">Loading top sales items from orders.order_notes...</p>
) : topSalesError ? (
<p className="px-4 py-6 text-sm text-error">{topSalesError}</p>
) : topSalesItems.length === 0 ? (
<p className="px-4 py-6 text-sm text-on-surface-variant">No top sales data found for this range.</p>
) : (
topSalesItems.map((item, index) => (
<div className="flex items-center justify-between p-4 bg-surface-container-high rounded-xl group hover:bg-surface transition-all cursor-pointer" key={item.itemKey || `${item.itemName}-${index}`}>
<div className="flex items-center gap-4">
<div className={`w-8 h-8 rounded flex items-center justify-center font-black text-sm italic ${index === 0 ? "bg-error text-white" : "bg-surface-container-highest"}`}>{String(index + 1).padStart(2, "0")}</div>
<div>
<p className="text-sm font-bold uppercase tracking-tight">{item.itemName}</p>
<p className="text-[10px] text-on-surface-variant uppercase">{Number(item.orders ?? 0).toLocaleString()} Orders | {Number(item.sharePercent ?? 0).toFixed(1)}% Share</p>
</div>
</div>
<div className="text-right">
<p className="text-sm font-black text-on-surface">{Number(item.unitsSold ?? 0).toLocaleString()} Units</p>
<p className="text-[10px] text-tertiary font-bold">{formatAuditCurrency(item.revenue)} Revenue</p>
</div>
</div>
))
)}
</div>
<button
className="mt-6 w-full rounded-xl border border-outline-variant bg-surface-container py-3 text-[10px] font-black uppercase tracking-widest transition-colors hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-50"
disabled={isInventoryAuditExporting}
onClick={handleExportCompleteInventoryAuditPdf}
type="button"
>
{isInventoryAuditExporting ? "EXPORTING INVENTORY AUDIT PDF..." : "DOWNLOAD COMPLETE INVENTORY AUDIT PDF"}
</button>
</div>
</div>
</div>

<div className="grid grid-cols-1 md:grid-cols-2 gap-8">

<div className="bg-surface-container-lowest rounded-lg border border-outline-variant overflow-hidden">
<div className="p-6 border-b border-outline-variant flex items-center justify-between">
<div className="flex items-center gap-3">
<span className="material-symbols-outlined text-on-surface-variant" data-icon="point_of_sale">point_of_sale</span>
<h2 className="text-lg font-black uppercase tracking-tight">Terminal Audit</h2>
</div>
<button
className="text-xs font-bold text-on-surface-variant hover:text-on-surface uppercase tracking-tighter flex items-center gap-1"
onClick={handleOpenTerminalRangeModal}
type="button"
>
{terminalRangeLabel} <span className="material-symbols-outlined text-sm" data-icon="tune">tune</span>
</button>
</div>
<div className="overflow-x-auto">
<table className="w-full text-left">
<thead>
<tr className="bg-inverse-surface text-[10px] uppercase tracking-[0.2em] text-on-tertiary">
<th className="px-6 py-4 font-black">Cashier</th>
<th className="px-6 py-4 font-black">Transactions</th>
<th className="px-6 py-4 font-black">Void Rate</th>
<th className="px-6 py-4 font-black text-right">Dine In Sales</th>
<th className="px-6 py-4 font-black text-right">Takeout Sales</th>
<th className="px-6 py-4 font-black text-right">Sales</th>
</tr>
</thead>
<tbody className="divide-y divide-outline-variant/5 text-sm">
{terminalAuditLoading ? (
<tr>
<td className="px-6 py-5 text-on-surface-variant" colSpan={6}>Loading POS cashier terminal audit from orders...</td>
</tr>
) : terminalAuditError ? (
<tr>
<td className="px-6 py-5 text-error" colSpan={6}>{terminalAuditError}</td>
</tr>
) : terminalAuditRows.length === 0 ? (
<tr>
<td className="px-6 py-5 text-on-surface-variant" colSpan={6}>No POS cashier terminal activity found for this range.</td>
</tr>
) : (
paginatedTerminalAuditRows.map((row) => {
const safeVoidRate = Math.min(100, Math.max(0, toAuditNumber(row.voidRate)));
const isHealthyVoidRate = safeVoidRate <= 2;

return (
<tr className="bg-surface-container-lowest hover:bg-surface" key={row.cashierKey}>
<td className="px-6 py-5">
<div className="flex items-center gap-3">
<div className="w-8 h-8 rounded-full bg-surface-container-highest"></div>
<span className="font-bold uppercase tracking-tight">{row.cashierName}</span>
</div>
</td>
<td className="px-6 py-5 font-headline">{toAuditNumber(row.transactions).toLocaleString()}</td>
<td className="px-6 py-5">
<div className="flex items-center gap-2">
<div className="w-16 h-1 bg-surface-container-highest rounded-full overflow-hidden">
<div className={isHealthyVoidRate ? "h-full bg-tertiary" : "h-full bg-error"} style={{ width: `${safeVoidRate}%` }}></div>
</div>
<span className={`text-[10px] font-bold ${isHealthyVoidRate ? "text-tertiary" : "text-error"}`}>{safeVoidRate.toFixed(1)}%</span>
</div>
</td>
<td className="px-6 py-5 text-right font-black text-on-surface">{formatAuditCurrency(row.dineInSales)}</td>
<td className="px-6 py-5 text-right font-black text-on-surface">{formatAuditCurrency(row.takeoutSales)}</td>
<td className="px-6 py-5 text-right font-black text-on-surface">{formatAuditCurrency(row.totalSales)}</td>
</tr>
);
})
)}
</tbody>
</table>
</div>
<div className="px-6 py-4 border-t border-outline-variant flex items-center justify-between gap-3">
<p className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
{terminalAuditRows.length === 0
? "Showing 0 of 0 cashiers"
: `Showing ${(terminalAuditPage - 1) * terminalAuditPageSize + 1}-${Math.min(terminalAuditPage * terminalAuditPageSize, terminalAuditRows.length)} of ${terminalAuditRows.length} cashiers`}
</p>
<div className="flex items-center gap-2">
<button
className="px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest bg-surface-container-highest text-on-surface disabled:opacity-40 disabled:cursor-not-allowed"
disabled={terminalAuditRows.length === 0 || terminalAuditPage <= 1}
onClick={() => setTerminalAuditPage((page) => Math.max(1, page - 1))}
type="button"
>
Back View Data
</button>
<button
className="px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest bg-error text-white disabled:opacity-40 disabled:cursor-not-allowed"
disabled={terminalAuditRows.length === 0 || terminalAuditPage >= terminalAuditTotalPages}
onClick={() => setTerminalAuditPage((page) => Math.min(terminalAuditTotalPages, page + 1))}
type="button"
>
Next View Data
</button>
</div>
</div>
<div className="border-t border-outline-variant bg-surface p-4">
<button
className="w-full rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-[10px] font-black uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-50"
disabled={terminalAuditLoading || terminalAuditRows.length === 0 || isTerminalAuditExporting}
onClick={handleExportTerminalReconciliationPdf}
type="button"
>
{isTerminalAuditExporting ? "EXPORTING RECONCILIATION PDF..." : "DOWNLOAD RECONCILIATION PDF"}
</button>
</div>
</div>

<div className="bg-surface-container-lowest rounded-lg border border-outline-variant overflow-hidden relative">


<div className="p-6 border-b border-outline-variant flex items-center justify-between">
<div className="flex items-center gap-3">
<span className="material-symbols-outlined text-on-surface-variant" data-icon="motorcycle">motorcycle</span>
<h2 className="text-lg font-black uppercase tracking-tight">Rider Logistics</h2>
</div>
<button className="bg-surface-container-high text-secondary border border-secondary/20 px-3 py-1 rounded-lg text-[10px] font-black uppercase" type="button">
{`${formatAuditCurrency(riderCommissionPerDelivery)} per Delivery`}
</button>
</div>
<div className="overflow-x-auto">
<table className="w-full text-left">
<thead>
<tr className="bg-inverse-surface text-[10px] uppercase tracking-[0.2em] text-on-tertiary">
<th className="px-6 py-4 font-black">Rider</th>
<th className="px-6 py-4 font-black">Deliveries</th>
<th className="px-6 py-4 font-black">Completion</th>
<th className="px-6 py-4 font-black text-right">Commission</th>
</tr>
</thead>
<tbody className="divide-y divide-outline-variant/5 text-sm">
{riderLogisticsLoading ? (
<tr>
<td className="px-6 py-5 text-on-surface-variant" colSpan={4}>Loading rider logistics from orders...</td>
</tr>
) : riderLogisticsError ? (
<tr>
<td className="px-6 py-5 text-error" colSpan={4}>{riderLogisticsError}</td>
</tr>
) : riderLogisticsRows.length === 0 ? (
<tr>
<td className="px-6 py-5 text-on-surface-variant" colSpan={4}>No assigned rider deliveries found for this range.</td>
</tr>
) : (
riderLogisticsRows.map((row) => {
const completionRate = Math.min(100, Math.max(0, toAuditNumber(row.completionRate)));
const completionTone = completionRate >= 80 ? "text-tertiary" : completionRate >= 50 ? "text-secondary" : "text-error";
const riderInitial = String(row.riderName ?? "R").trim().slice(0, 1).toUpperCase() || "R";

return (
<tr className="bg-surface-container-lowest hover:bg-surface" key={row.riderKey}>
<td className="px-6 py-5">
<div className="flex items-center gap-3">
<div className="w-8 h-8 rounded-lg bg-surface-container-highest flex items-center justify-center text-[10px] font-black text-on-surface-variant">{riderInitial}</div>
<span className="font-bold uppercase tracking-tight">{row.riderName}</span>
</div>
</td>
<td className="px-6 py-5 font-headline">{toAuditNumber(row.deliveries).toLocaleString()}</td>
<td className={`px-6 py-5 font-black italic ${completionTone}`}>{`${completionRate.toFixed(1)}%`}</td>
<td className="px-6 py-5 text-right font-black text-on-surface">{formatAuditCurrency(row.commission)}</td>
</tr>
);
})
)}
</tbody>
</table>
</div>
<div className="border-t border-outline-variant bg-surface p-4">
<button
className="w-full rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-[10px] font-black uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-50"
disabled={riderLogisticsLoading || riderLogisticsRows.length === 0 || isRiderPayrollExporting}
onClick={handleExportRiderPayrollPdf}
type="button"
>
{isRiderPayrollExporting ? "EXPORTING PAYROLL PDF..." : "EXPORT PAYROLL PDF"}
</button>
</div>
</div>
</div>

</div>
</main>

{isDailySalesCalendarModalOpen ? (
<>
<button
aria-label="Close daily sales calendar modal"
className="fixed inset-0 z-[81] bg-surface-container-highest/30"
onClick={() => setIsDailySalesCalendarModalOpen(false)}
type="button"
/>
<div className="fixed inset-0 z-[82] flex items-center justify-center px-4">
<div className="w-full max-w-xs rounded-2xl border border-outline-variant/20 bg-surface-container-low shadow-2xl">
<div className="flex items-center justify-between border-b border-outline-variant/10 px-5 py-4">
<h3 className="text-sm font-black uppercase tracking-widest text-on-surface">Daily Sales Calendar</h3>
<button
className="rounded-full p-1 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
onClick={() => setIsDailySalesCalendarModalOpen(false)}
type="button"
>
<span className="material-symbols-outlined text-base">close</span>
</button>
</div>
<div className="space-y-4 p-4">
<div className="space-y-2">
<p className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Quick Range</p>
{[
{ value: "today", label: "Today" },
{ value: "week", label: "Weekly" },
{ value: "month", label: "Monthly" },
{ value: "year", label: "Yearly" },
].map((option) => (
<button
className={
salesRange === option.value
? "w-full rounded-xl bg-error px-4 py-2.5 text-left text-xs font-black uppercase tracking-widest text-white"
: "w-full rounded-xl bg-surface-container-high px-4 py-2.5 text-left text-xs font-black uppercase tracking-widest text-on-surface-variant transition-colors hover:text-on-surface"
}
key={option.value}
onClick={() => handleSelectDailySalesPreset(option.value)}
type="button"
>
{option.label}
</button>
))}
</div>
<div className="h-px w-full bg-outline-variant/15"></div>
<div className="space-y-3">
<p className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Calendar Pick</p>
<div className="grid grid-cols-1 gap-3">
<label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant">
From
<input
className="mt-1 w-full rounded-xl border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-xs font-semibold text-on-surface outline-none focus:border-primary"
max={dailySalesModalDateTo || undefined}
onChange={(event) => setDailySalesModalDateFrom(event.target.value)}
type="date"
value={dailySalesModalDateFrom}
/>
</label>
<label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant">
To
<input
className="mt-1 w-full rounded-xl border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-xs font-semibold text-on-surface outline-none focus:border-primary"
min={dailySalesModalDateFrom || undefined}
onChange={(event) => setDailySalesModalDateTo(event.target.value)}
type="date"
value={dailySalesModalDateTo}
/>
</label>
</div>
<button
className="w-full rounded-xl bg-error px-4 py-2.5 text-xs font-black uppercase tracking-widest text-white transition-opacity hover:opacity-90"
onClick={handleApplyDailySalesCalendarRange}
type="button"
>
Apply Calendar Range
</button>
</div>
</div>
</div>
</div>
</>
) : null}

{isTerminalRangeModalOpen ? (
<>
<button
aria-label="Close terminal range modal"
className="fixed inset-0 z-[85] bg-surface-container-highest/30"
onClick={() => setIsTerminalRangeModalOpen(false)}
type="button"
/>
<div className="fixed inset-0 z-[86] flex items-center justify-center px-4">
<div className="w-full max-w-xs rounded-2xl border border-outline-variant/20 bg-surface-container-low shadow-2xl">
<div className="flex items-center justify-between border-b border-outline-variant/10 px-5 py-4">
<h3 className="text-sm font-black uppercase tracking-widest text-on-surface">Audit Calendar Range</h3>
<button
className="rounded-full p-1 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
onClick={() => setIsTerminalRangeModalOpen(false)}
type="button"
>
<span className="material-symbols-outlined text-base">close</span>
</button>
</div>
<div className="space-y-4 p-4">
<div className="space-y-2">
<p className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Quick Range</p>
{[
{ value: "daily", label: "Daily" },
{ value: "weekly", label: "Weekly" },
{ value: "monthly", label: "Monthly" },
{ value: "yearly", label: "Yearly" },
].map((option) => (
<button
className={
terminalRange === option.value
? "w-full rounded-xl bg-error px-4 py-2.5 text-left text-xs font-black uppercase tracking-widest text-white"
: "w-full rounded-xl bg-surface-container-high px-4 py-2.5 text-left text-xs font-black uppercase tracking-widest text-on-surface-variant transition-colors hover:text-on-surface"
}
key={option.value}
onClick={() => handleSelectTerminalPreset(option.value)}
type="button"
>
{option.label}
</button>
))}
</div>
<div className="h-px w-full bg-outline-variant/15"></div>
<div className="space-y-3">
<p className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant">Calendar Pick</p>
<div className="grid grid-cols-1 gap-3">
<label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant">
From
<input
className="mt-1 w-full rounded-xl border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-xs font-semibold text-on-surface outline-none focus:border-primary"
max={terminalModalDateTo || undefined}
onChange={(event) => setTerminalModalDateFrom(event.target.value)}
type="date"
value={terminalModalDateFrom}
/>
</label>
<label className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant">
To
<input
className="mt-1 w-full rounded-xl border border-outline-variant/20 bg-surface-container-high px-3 py-2 text-xs font-semibold text-on-surface outline-none focus:border-primary"
min={terminalModalDateFrom || undefined}
onChange={(event) => setTerminalModalDateTo(event.target.value)}
type="date"
value={terminalModalDateTo}
/>
</label>
</div>
<button
className="w-full rounded-xl bg-error px-4 py-2.5 text-xs font-black uppercase tracking-widest text-white transition-opacity hover:opacity-90"
onClick={handleApplyTerminalCalendarRange}
type="button"
>
Apply Calendar Range
</button>
</div>
</div>
</div>
</div>
</>
) : null}

<button className="fixed bottom-8 right-8 bg-error text-white w-14 h-14 rounded-full flex items-center justify-center shadow-2xl hover:scale-110 active:scale-95 transition-all z-50">
<span className="material-symbols-outlined text-2xl" data-icon="add_chart">add_chart</span>
</button>
      </div>

    </div>
  );
}

export default Reports;
