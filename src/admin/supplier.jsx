import { useEffect, useMemo, useState } from "react";
import "./index.css";
import AdminSidebar from "./AdminSidebar.jsx";
import { deleteSupplier, fetchSupplierOptions, insertSupplier, updateSupplier } from "../createClient.js";

const fallbackSupplierRows = [
  {
    id: "SUP-0922-A",
    initials: "PB",
    entity: "PRIME BEEF CO.",
    liaison: "Marcus Thorne",
    liaisonRole: "Chief Logistics Officer",
    category: "Premium Meat",
    email: "m.thorne@primebeef.com",
    phone: "+1 (555) 012-9932",
    statusLabel: "Active Priority",
    statusTone: "active",
    highlighted: false,
  },
  {
    id: "SUP-1143-C",
    initials: "GL",
    entity: "GREEN LEAF FARMS",
    liaison: "Sarah Jenkins",
    liaisonRole: "Distribution Mgr",
    category: "Fresh Produce",
    email: "sarah@greenleaf.io",
    phone: "+1 (555) 882-1109",
    statusLabel: "Review Pending",
    statusTone: "pending",
    highlighted: true,
  },
  {
    id: "SUP-0881-Z",
    initials: "AP",
    entity: "ALPINE DAIRY",
    liaison: "Dominic Vanz",
    liaisonRole: "Logistics Lead",
    category: "Dairy Products",
    email: "d.vanz@alpine.co",
    phone: "+1 (555) 441-2900",
    statusLabel: "Active",
    statusTone: "active",
    highlighted: false,
  },
];

const supplierIdCandidates = ["supplier_id", "suppliers_id", "id", "vendor_id", "vendors_id", "user_id", "users_id"];
const supplierNameCandidates = ["supplier_name", "suppliers_name", "name", "company_name", "business_name", "vendor_name", "display_name"];
const supplierLiaisonCandidates = ["liaison_name", "contact_person", "liaison", "full_name", "owner_name", "representative_name"];
const supplierLiaisonRoleCandidates = ["liaison_role", "contact_role", "position", "role", "designation", "title"];
const supplierCategoryCandidates = ["category", "category_name", "product_category", "type", "group_name", "item_category"];
const supplierEmailCandidates = ["email", "contact_email", "supplier_email", "vendor_email"];
const supplierPhoneCandidates = ["phone", "contact_number", "mobile", "contact_phone", "supplier_phone", "telephone"];
const supplierStatusCandidates = ["status", "supplier_status", "active", "is_active", "enabled"];
const initialSupplierForm = {
  entityName: "",
  category: "",
  liaisonName: "",
  status: "active",
  email: "",
  phone: "",
};
const supplierCategoryOptions = ["Bread","Meat", "Dairy", "Produce", "Packaging", "Dry Goods", "General"];
const SUPPLIER_REPORT_STORE_TITLE = "ANDREI BITES CORNER";
const SUPPLIER_REPORT_FILE_PREFIX = "supplier-master-audit";
const PDF_LANDSCAPE_WIDTH = 841.89;
const PDF_LANDSCAPE_HEIGHT = 595.28;
const PDF_TABLE_ROW_HEIGHT = 22;
const PDF_TABLE_COLUMNS = [
  { key: "id", label: "SUPPLIER ID", width: 78, maxChars: 16 },
  { key: "entity", label: "SUPPLIER ENTITY", width: 160, maxChars: 30 },
  { key: "liaison", label: "LEAD LIAISON", width: 120, maxChars: 24 },
  { key: "category", label: "CATEGORY", width: 95, maxChars: 18 },
  { key: "email", label: "EMAIL", width: 160, maxChars: 32 },
  { key: "phone", label: "PHONE", width: 95, maxChars: 18 },
  { key: "statusLabel", label: "STATUS", width: 85, maxChars: 16 },
];

function normalizeSupplierText(value, fallback = "") {
  const normalizedValue = String(value ?? "").trim();
  return normalizedValue || fallback;
}

function readSupplierField(record, candidates = []) {
  if (!record || typeof record !== "object") {
    return null;
  }

  const keys = Object.keys(record);

  for (const candidate of candidates) {
    if (Object.prototype.hasOwnProperty.call(record, candidate)) {
      return record[candidate];
    }

    const matchingKey = keys.find((key) => key.toLowerCase() === String(candidate).toLowerCase());
    if (matchingKey) {
      return record[matchingKey];
    }
  }

  return null;
}

function deriveSupplierInitials(entityName) {
  const parts = normalizeSupplierText(entityName)
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return "SP";
  }

  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function mapSupplierRecordToRow(record, index = 0) {
  const supplierId = normalizeSupplierText(readSupplierField(record, supplierIdCandidates), `SUP-${index + 1}`);
  const entity = normalizeSupplierText(readSupplierField(record, supplierNameCandidates), `Supplier ${index + 1}`);
  const liaison = normalizeSupplierText(readSupplierField(record, supplierLiaisonCandidates), "Unassigned Liaison");
  const liaisonRole = normalizeSupplierText(readSupplierField(record, supplierLiaisonRoleCandidates), "Primary Contact");
  const category = normalizeSupplierText(readSupplierField(record, supplierCategoryCandidates), "General");
  const email = normalizeSupplierText(readSupplierField(record, supplierEmailCandidates), "No email");
  const phone = normalizeSupplierText(readSupplierField(record, supplierPhoneCandidates), "No phone");
  const rawStatus = readSupplierField(record, supplierStatusCandidates);
  const normalizedStatus = String(rawStatus ?? "").trim().toLowerCase();
  const isInactiveStatus =
    rawStatus === false ||
    normalizedStatus === "false" ||
    normalizedStatus.includes("inactive") ||
    normalizedStatus.includes("pending") ||
    normalizedStatus.includes("review") ||
    normalizedStatus.includes("suspend");
  const statusTone = isInactiveStatus ? "pending" : "active";
  const statusLabel = isInactiveStatus ? "Review Pending" : "Active";

  return {
    id: supplierId,
    initials: deriveSupplierInitials(entity),
    entity,
    liaison,
    liaisonRole,
    category,
    email,
    phone,
    statusLabel,
    statusTone,
    highlighted: isInactiveStatus,
  };
}

function mapSupplierOptionToRow(option, index = 0) {
  const baseRecord = option?.raw && typeof option.raw === "object" ? { ...option.raw } : {};

  if (!readSupplierField(baseRecord, supplierNameCandidates)) {
    baseRecord.name = option?.name;
  }

  if (!readSupplierField(baseRecord, supplierIdCandidates)) {
    baseRecord.id = option?.id;
  }

  return mapSupplierRecordToRow(baseRecord, index);
}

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

function truncatePdfCellText(value, maxChars) {
  const normalized = String(value ?? "").trim();
  if (!normalized) {
    return "-";
  }
  if (!Number.isFinite(maxChars) || maxChars <= 0 || normalized.length <= maxChars) {
    return normalized;
  }
  return `${normalized.slice(0, Math.max(1, maxChars - 1))}…`;
}

function formatReportDate(dateValue) {
  return new Intl.DateTimeFormat("en-PH", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(dateValue);
}

function formatReportDateTime(dateValue) {
  return new Intl.DateTimeFormat("en-PH", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(dateValue);
}

function buildSupplierStatusSummary(rows) {
  const activeCount = (Array.isArray(rows) ? rows : []).filter((row) => row?.statusTone === "active").length;
  const totalCount = Array.isArray(rows) ? rows.length : 0;
  return {
    totalCount,
    activeCount,
    pendingCount: Math.max(0, totalCount - activeCount),
  };
}

function buildSupplierAuditPdfPage({
  rows,
  pageNumber,
  totalPages,
  periodLabel,
  generatedLabel,
  summaryLabel,
}) {
  const tableWidth = PDF_TABLE_COLUMNS.reduce((sum, column) => sum + column.width, 0);
  const tableX = (PDF_LANDSCAPE_WIDTH - tableWidth) / 2;
  const tableTop = 455;
  const tableBottom = tableTop - PDF_TABLE_ROW_HEIGHT * (rows.length + 1);
  const commands = [];

  const pushCenteredText = (textValue, fontSize, yValue) => {
    const normalized = String(textValue ?? "");
    const textWidth = estimatePdfTextWidth(normalized, fontSize);
    const xValue = PDF_LANDSCAPE_WIDTH / 2 - textWidth / 2;
    commands.push(
      `BT /F1 ${toPdfNumber(fontSize)} Tf ${toPdfNumber(xValue)} ${toPdfNumber(yValue)} Td (${escapePdfText(normalized)}) Tj ET`,
    );
  };

  commands.push("0 g");
  pushCenteredText(SUPPLIER_REPORT_STORE_TITLE, 20, 555);
  pushCenteredText("SUPPLIER MASTER AUDIT REPORT", 12, 535);
  pushCenteredText(periodLabel, 10, 518);
  pushCenteredText(generatedLabel, 9, 504);
  pushCenteredText(summaryLabel, 9, 491);

  commands.push("0.94 0.94 0.94 rg");
  commands.push(
    `${toPdfNumber(tableX)} ${toPdfNumber(tableTop - PDF_TABLE_ROW_HEIGHT)} ${toPdfNumber(tableWidth)} ${toPdfNumber(PDF_TABLE_ROW_HEIGHT)} re f`,
  );
  commands.push("0 G");
  commands.push("0.8 w");

  for (let rowIndex = 0; rowIndex <= rows.length + 1; rowIndex += 1) {
    const yLine = tableTop - rowIndex * PDF_TABLE_ROW_HEIGHT;
    commands.push(
      `${toPdfNumber(tableX)} ${toPdfNumber(yLine)} m ${toPdfNumber(tableX + tableWidth)} ${toPdfNumber(yLine)} l S`,
    );
  }

  let currentX = tableX;
  commands.push(
    `${toPdfNumber(tableX)} ${toPdfNumber(tableTop)} m ${toPdfNumber(tableX)} ${toPdfNumber(tableBottom)} l S`,
  );
  PDF_TABLE_COLUMNS.forEach((column) => {
    currentX += column.width;
    commands.push(
      `${toPdfNumber(currentX)} ${toPdfNumber(tableTop)} m ${toPdfNumber(currentX)} ${toPdfNumber(tableBottom)} l S`,
    );
  });

  commands.push("0 g");

  const pushCellTextCentered = (textValue, xValue, yValue, widthValue, fontSize) => {
    const normalized = String(textValue ?? "");
    const textWidth = estimatePdfTextWidth(normalized, fontSize);
    const textX = xValue + (widthValue - textWidth) / 2;
    commands.push(
      `BT /F1 ${toPdfNumber(fontSize)} Tf ${toPdfNumber(textX)} ${toPdfNumber(yValue)} Td (${escapePdfText(normalized)}) Tj ET`,
    );
  };

  let headerX = tableX;
  PDF_TABLE_COLUMNS.forEach((column) => {
    pushCellTextCentered(column.label, headerX, tableTop - 15, column.width, 8.5);
    headerX += column.width;
  });

  rows.forEach((row, rowIndex) => {
    let rowX = tableX;
    PDF_TABLE_COLUMNS.forEach((column) => {
      const cellText = truncatePdfCellText(row?.[column.key], column.maxChars);
      const rowY = tableTop - PDF_TABLE_ROW_HEIGHT * (rowIndex + 1) - 15;
      pushCellTextCentered(cellText, rowX, rowY, column.width, 8.5);
      rowX += column.width;
    });
  });

  commands.push("0 g");
  pushCenteredText(`Page ${pageNumber} of ${totalPages}`, 9, 36);

  return commands.join("\n");
}

function createPdfDocumentFromPagesLandscape(pageStreams) {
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
    objectBodies.set(
      contentObjectId,
      `<< /Length ${streamLength} >>\nstream\n${streamContent}\nendstream`,
    );
    objectBodies.set(
      pageObjectId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${toPdfNumber(PDF_LANDSCAPE_WIDTH)} ${toPdfNumber(PDF_LANDSCAPE_HEIGHT)}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjectId} 0 R >>`,
    );
  });

  objectBodies.set(1, "<< /Type /Catalog /Pages 2 0 R >>");
  objectBodies.set(2, `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjectIds.length} >>`);
  objectBodies.set(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");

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

function Supplier({ onNavigate, onLogout }) {
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [supplierRows, setSupplierRows] = useState(fallbackSupplierRows);
  const [suppliersLoading, setSuppliersLoading] = useState(true);
  const [suppliersError, setSuppliersError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [secondarySearchTerm, setSecondarySearchTerm] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("all");
  const [supplierForm, setSupplierForm] = useState(initialSupplierForm);
  const [supplierSubmitError, setSupplierSubmitError] = useState("");
  const [supplierSuccessMessage, setSupplierSuccessMessage] = useState("");
  const [isSavingSupplier, setIsSavingSupplier] = useState(false);
  const [isExportingSuppliers, setIsExportingSuppliers] = useState(false);
  const [isDeletingSupplierKey, setIsDeletingSupplierKey] = useState("");
  const [supplierModalMode, setSupplierModalMode] = useState("create");
  const [editingSupplier, setEditingSupplier] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const loadSuppliers = async () => {
      setSuppliersLoading(true);
      setSuppliersError("");

      try {
        const { suppliers, error } = await fetchSupplierOptions();

        if (!isMounted) {
          return;
        }

        if (error) {
          setSuppliersError(error.message || "Unable to load suppliers. Showing fallback list.");
          setSupplierRows(fallbackSupplierRows);
          return;
        }

        const mappedRows = (Array.isArray(suppliers) ? suppliers : []).map((supplier, index) =>
          mapSupplierOptionToRow(supplier, index),
        );
        setSupplierRows(mappedRows);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setSuppliersError(error?.message || "Unable to load suppliers. Showing fallback list.");
        setSupplierRows(fallbackSupplierRows);
      } finally {
        if (isMounted) {
          setSuppliersLoading(false);
        }
      }
    };

    void loadSuppliers();

    return () => {
      isMounted = false;
    };
  }, []);

  const normalizedSearchTerm = searchTerm.trim().toLowerCase();
  const normalizedSecondarySearchTerm = secondarySearchTerm.trim().toLowerCase();
  const searchTokens = `${normalizedSearchTerm} ${normalizedSecondarySearchTerm}`.trim().split(/\s+/).filter(Boolean);
  const filteredSupplierRows = useMemo(
    () =>
      supplierRows.filter((row) => {
        const normalizedCategory = String(row?.category ?? "").trim().toLowerCase();
        const matchesCategory =
          selectedCategoryFilter === "all" || normalizedCategory.includes(selectedCategoryFilter);

        if (!matchesCategory) {
          return false;
        }

        if (searchTokens.length === 0) {
          return true;
        }

        const searchableText = [
          row?.id,
          row?.entity,
          row?.liaison,
          row?.liaisonRole,
          row?.category,
          row?.email,
          row?.phone,
          row?.statusLabel,
          row?.statusTone,
        ]
          .map((value) => String(value ?? "").trim().toLowerCase())
          .filter(Boolean)
          .join(" ");

        return searchTokens.every((token) => searchableText.includes(token));
      }),
    [selectedCategoryFilter, searchTokens, supplierRows],
  );
  const activeSuppliersCount = filteredSupplierRows.filter((row) => row.statusTone === "active").length;
  const paginationSummary =
    filteredSupplierRows.length > 0
      ? `Showing 1-${filteredSupplierRows.length} of ${filteredSupplierRows.length} suppliers`
      : "Showing 0 of 0 suppliers";
  const getSupplierRowKey = (row) => `${String(row?.id ?? "").trim()}|${String(row?.entity ?? "").trim().toLowerCase()}`;

  const openSupplierModal = () => {
    setSupplierModalMode("create");
    setEditingSupplier(null);
    setSupplierForm(initialSupplierForm);
    setSupplierSubmitError("");
    setSupplierSuccessMessage("");
    setIsSupplierModalOpen(true);
  };

  const openEditSupplierModal = (row) => {
    setSupplierModalMode("edit");
    setEditingSupplier(row);
    setSupplierSubmitError("");
    setSupplierSuccessMessage("");
    setSupplierForm({
      entityName: row?.entity ?? "",
      category: row?.category && row.category !== "General" ? row.category : "",
      liaisonName: row?.liaison && row.liaison !== "Unassigned Liaison" ? row.liaison : "",
      status: row?.statusTone === "pending" ? "inactive" : "active",
      email: row?.email && row.email !== "No email" ? row.email : "",
      phone: row?.phone && row.phone !== "No phone" ? row.phone : "",
    });
    setIsSupplierModalOpen(true);
  };

  const closeSupplierModal = () => {
    if (isSavingSupplier) {
      return;
    }

    setSupplierModalMode("create");
    setEditingSupplier(null);
    setSupplierForm(initialSupplierForm);
    setSupplierSubmitError("");
    setIsSupplierModalOpen(false);
  };

  const handleSupplierFormChange = (event) => {
    const { name, value } = event.target;
    setSupplierForm((currentValues) => ({
      ...currentValues,
      [name]: value,
    }));
    setSupplierSubmitError("");
  };

  const handleSaveSupplier = async (event) => {
    event.preventDefault();

    if (isSavingSupplier) {
      return;
    }

    const normalizedEntityName = supplierForm.entityName.trim();
    const normalizedCategory = supplierForm.category.trim();
    const normalizedEmail = supplierForm.email.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!normalizedEntityName) {
      setSupplierSubmitError("Supplier entity name is required.");
      return;
    }

    if (!normalizedCategory) {
      setSupplierSubmitError("Product category is required.");
      return;
    }

    if (normalizedEmail && !emailPattern.test(normalizedEmail)) {
      setSupplierSubmitError("Please provide a valid email address.");
      return;
    }

    setIsSavingSupplier(true);
    setSupplierSubmitError("");
    setSupplierSuccessMessage("");

    try {
      const actionResult =
        supplierModalMode === "edit"
          ? await updateSupplier({
              supplierId: editingSupplier?.id,
              currentEntityName: editingSupplier?.entity,
              entityName: normalizedEntityName,
              category: normalizedCategory,
              liaisonName: supplierForm.liaisonName,
              status: supplierForm.status,
              email: normalizedEmail,
              phone: supplierForm.phone,
            })
          : await insertSupplier({
              entityName: normalizedEntityName,
              category: normalizedCategory,
              liaisonName: supplierForm.liaisonName,
              status: supplierForm.status,
              email: normalizedEmail,
              phone: supplierForm.phone,
            });
      const { supplier, error } = actionResult;

      if (error) {
        setSupplierSubmitError(
          error.message || (supplierModalMode === "edit" ? "Unable to update supplier." : "Unable to create supplier."),
        );
        return;
      }

      const nextRow = mapSupplierOptionToRow(supplier, 0);
      const currentEditingKey = editingSupplier ? getSupplierRowKey(editingSupplier) : "";

      if (supplierModalMode === "edit" && currentEditingKey) {
        setSupplierRows((currentRows) => {
          let hasUpdated = false;
          const updatedRows = currentRows.map((row) => {
            if (getSupplierRowKey(row) !== currentEditingKey) {
              return row;
            }
            hasUpdated = true;
            return nextRow;
          });

          return hasUpdated ? updatedRows : [nextRow, ...updatedRows];
        });
        setSupplierSuccessMessage(`Supplier "${nextRow.entity}" has been updated successfully.`);
      } else {
        setSupplierRows((currentRows) =>
          Array.from(
            new Map([nextRow, ...currentRows].map((row) => [getSupplierRowKey(row), row])).values(),
          ),
        );
        setSupplierSuccessMessage(`Supplier "${nextRow.entity}" has been added successfully.`);
      }

      setSupplierForm(initialSupplierForm);
      setSupplierModalMode("create");
      setEditingSupplier(null);
      setIsSupplierModalOpen(false);
    } catch (error) {
      setSupplierSubmitError(
        error?.message || (supplierModalMode === "edit" ? "Unable to update supplier." : "Unable to create supplier."),
      );
    } finally {
      setIsSavingSupplier(false);
    }
  };

  const handleDeleteSupplier = async (row) => {
    if (!row || isSavingSupplier) {
      return;
    }

    const supplierName = String(row.entity ?? "").trim() || "this supplier";
    const confirmed = window.confirm(`Delete "${supplierName}" permanently? This action cannot be undone.`);
    if (!confirmed) {
      return;
    }

    const rowKey = getSupplierRowKey(row);
    setIsDeletingSupplierKey(rowKey);
    setSupplierSubmitError("");
    setSuppliersError("");
    setSupplierSuccessMessage("");

    try {
      const { error } = await deleteSupplier({
        supplierId: row.id,
        supplierName: row.entity,
      });

      if (error) {
        setSuppliersError(error.message || "Unable to delete supplier.");
        return;
      }

      setSupplierRows((currentRows) => currentRows.filter((currentRow) => getSupplierRowKey(currentRow) !== rowKey));
      setSupplierSuccessMessage(`Supplier "${supplierName}" has been deleted successfully.`);

      if (editingSupplier && getSupplierRowKey(editingSupplier) === rowKey) {
        setSupplierModalMode("create");
        setEditingSupplier(null);
        setSupplierForm(initialSupplierForm);
        setIsSupplierModalOpen(false);
      }
    } catch (error) {
      setSuppliersError(error?.message || "Unable to delete supplier.");
    } finally {
      setIsDeletingSupplierKey("");
    }
  };

  const handleExportSuppliersPdf = () => {
    if (isExportingSuppliers || suppliersLoading) {
      return;
    }

    const exportRows = Array.isArray(supplierRows) ? supplierRows : [];
    if (exportRows.length === 0) {
      setSuppliersError("No supplier data available for export.");
      return;
    }

    setIsExportingSuppliers(true);
    setSuppliersError("");
    setSupplierSubmitError("");

    try {
      const now = new Date();
      const sortedRows = [...exportRows].sort((first, second) => {
        const firstEntity = String(first?.entity ?? "").toLowerCase();
        const secondEntity = String(second?.entity ?? "").toLowerCase();
        return firstEntity.localeCompare(secondEntity);
      });
      const summary = buildSupplierStatusSummary(sortedRows);
      const generatedAtLabel = formatReportDateTime(now);
      const weekStartDate = new Date(now);
      weekStartDate.setDate(weekStartDate.getDate() - 6);
      const periodLabel = `Report Period: ${formatReportDate(weekStartDate)} to ${formatReportDate(now)}`;
      const summaryLabel =
        `Total Suppliers: ${summary.totalCount} | Active: ${summary.activeCount} | Pending/Review: ${summary.pendingCount}`;
      const rowsPerPage = 17;
      const totalPages = Math.max(1, Math.ceil(sortedRows.length / rowsPerPage));
      const pageStreams = [];

      for (let pageIndex = 0; pageIndex < totalPages; pageIndex += 1) {
        const pageStart = pageIndex * rowsPerPage;
        const pageEnd = pageStart + rowsPerPage;
        pageStreams.push(
          buildSupplierAuditPdfPage({
            rows: sortedRows.slice(pageStart, pageEnd),
            pageNumber: pageIndex + 1,
            totalPages,
            periodLabel,
            generatedLabel: `Generated: ${generatedAtLabel}`,
            summaryLabel,
          }),
        );
      }

      const pdfBytes = createPdfDocumentFromPagesLandscape(pageStreams);
      const pdfBlob = new Blob([pdfBytes], { type: "application/pdf" });
      const blobUrl = window.URL.createObjectURL(pdfBlob);
      const anchor = document.createElement("a");
      const exportDateLabel = now.toLocaleDateString("en-CA");
      anchor.href = blobUrl;
      anchor.download = `${SUPPLIER_REPORT_FILE_PREFIX}-${exportDateLabel}.pdf`;
      anchor.click();
      window.URL.revokeObjectURL(blobUrl);
      setSupplierSuccessMessage(`Supplier audit PDF exported successfully (${exportRows.length} records).`);
    } catch (error) {
      setSuppliersError(error?.message || "Unable to export supplier PDF.");
    } finally {
      setIsExportingSuppliers(false);
    }
  };

  return (
    <div className="admin-shell bg-surface text-on-surface font-body selection:bg-primary-container selection:text-on-primary overflow-x-hidden">
      <div className="flex min-h-screen flex-col lg:flex-row">
      <AdminSidebar activePage="suppliers" onLogout={onLogout} onNavigate={onNavigate} />

      <div className="flex-1">
      <header className="sticky top-0 right-0 z-30 flex h-16 w-full items-center justify-between border-b border-outline-variant bg-surface px-8">
        <div className="flex flex-1 items-center gap-4">
          <div className="relative w-full max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-sm text-on-surface-variant">search</span>
            <input
              className="w-full rounded-full border border-outline-variant bg-surface-container-lowest py-2 pl-10 pr-4 text-sm placeholder:text-on-surface-variant focus:ring-1 focus:ring-primary"
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search ANDREI BITES CORNER..."
              type="text"
              value={searchTerm}
            />
          </div>
        </div>
        <div className="flex items-center gap-6">
          <button
            className="flex items-center gap-2 rounded-lg bg-error px-4 py-2 text-sm font-headline font-bold uppercase tracking-tight text-white duration-150 active:scale-95"
            onClick={openSupplierModal}
            type="button"
          >
            Add Supplier
          </button>
          <div className="flex items-center gap-4 text-on-surface-variant">
        
          </div>
          
        </div>
      </header>

      <main className="min-h-screen p-8">
        <section className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            
            <h2 className="mt-2 text-5xl font-headline font-black uppercase tracking-tighter text-on-surface">
              Suppliers <span className="italic text-on-surface">ANDREI BITES CORNER</span>
            </h2>
          </div>
          <div className="flex gap-4">
            <div className="rounded-xl border-l-4 border-primary bg-surface-container-high px-6 py-4">
              <p className="text-xs font-headline font-bold uppercase text-on-surface-variant">Total Active</p>
              <p className="text-3xl font-headline font-black text-on-surface">{activeSuppliersCount}</p>
            </div>
            
          </div>
        </section>

        {supplierSuccessMessage ? (
          <div className="mb-6 rounded-xl border border-tertiary/30 bg-tertiary-container/25 px-4 py-3 text-sm font-semibold text-on-tertiary-container">
            {supplierSuccessMessage}
          </div>
        ) : null}
        {suppliersError ? (
          <div className="mb-6 rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm font-semibold text-error">
            {suppliersError}
          </div>
        ) : null}

        <section className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="flex rounded-xl bg-surface-container-lowest p-1 md:col-span-1">
            <button
              className={`flex-1 rounded-lg px-4 py-2 text-xs font-headline font-bold uppercase transition-colors ${
                selectedCategoryFilter === "all"
                  ? "bg-error text-white"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
              onClick={() => setSelectedCategoryFilter("all")}
              type="button"
            >
              All
            </button>
            <button
              className={`flex-1 px-4 py-2 text-xs font-headline font-bold uppercase transition-colors ${
                selectedCategoryFilter === "meat"
                  ? "rounded-lg bg-error text-white"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
              onClick={() => setSelectedCategoryFilter("meat")}
              type="button"
            >
              Meat
            </button>
            <button
              className={`flex-1 px-4 py-2 text-xs font-headline font-bold uppercase transition-colors ${
                selectedCategoryFilter === "dairy"
                  ? "rounded-lg bg-error text-white"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
              onClick={() => setSelectedCategoryFilter("dairy")}
              type="button"
            >
              Dairy
            </button>
          </div>
          <div className="flex rounded-xl bg-surface-container-lowest p-1 md:col-span-1">
            <button
              className={`flex-1 px-4 py-2 text-xs font-headline font-bold uppercase transition-colors ${
                selectedCategoryFilter === "produce"
                  ? "rounded-lg bg-error text-white"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
              onClick={() => setSelectedCategoryFilter("produce")}
              type="button"
            >
              Produce
            </button>
            <button
              className={`flex-1 px-4 py-2 text-xs font-headline font-bold uppercase transition-colors ${
                selectedCategoryFilter === "dry goods"
                  ? "rounded-lg bg-error text-white"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
              onClick={() => setSelectedCategoryFilter("dry goods")}
              type="button"
            >
              Dry Goods
            </button>
          </div>
          <div className="flex gap-4 md:col-span-2">
            <div className="relative flex-1">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">tune</span>
              <input
                className="w-full rounded-xl border-none bg-surface-container-high py-3 pl-12 pr-4 text-sm focus:ring-1 focus:ring-primary"
                onChange={(event) => setSecondarySearchTerm(event.target.value)}
                placeholder="Filter by region or contract type..."
                type="text"
                value={secondarySearchTerm}
              />
            </div>
            <button
              aria-label="Download supplier master audit PDF"
              className="rounded-xl bg-surface-container-highest px-6 transition-colors hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-50"
              disabled={suppliersLoading || isExportingSuppliers || supplierRows.length === 0}
              onClick={handleExportSuppliersPdf}
              title={isExportingSuppliers ? "Exporting supplier audit PDF..." : "Download supplier audit PDF"}
              type="button"
            >
              <span className="material-symbols-outlined">download</span>
            </button>
          </div>
        </section>

        <div className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest">
          <table className="w-full border-collapse text-left">
            <thead className="bg-inverse-surface text-on-tertiary">
              <tr>
                <th className="px-6 py-4 text-xs font-headline font-black uppercase tracking-widest">Supplier Entity</th>
                <th className="px-6 py-4 text-xs font-headline font-black uppercase tracking-widest">Lead Liaison</th>
                <th className="px-6 py-4 text-xs font-headline font-black uppercase tracking-widest">Category</th>
                <th className="px-6 py-4 text-xs font-headline font-black uppercase tracking-widest">Contact Info</th>
                <th className="px-6 py-4 text-xs font-headline font-black uppercase tracking-widest">Status</th>
                <th className="px-6 py-4 text-right text-xs font-headline font-black uppercase tracking-widest">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/5">
              {suppliersLoading ? (
                <tr>
                  <td className="px-6 py-10 text-center text-sm font-semibold text-on-surface-variant" colSpan={6}>
                    Loading supplier records...
                  </td>
                </tr>
              ) : filteredSupplierRows.length === 0 ? (
                <tr>
                  <td className="px-6 py-10 text-center text-sm font-semibold text-on-surface-variant" colSpan={6}>
                    No suppliers matched your current search/filter.
                  </td>
                </tr>
              ) : (
                filteredSupplierRows.map((row) => {
                  const statusDotClass =
                    row.statusTone === "active" ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" : "bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]";
                  const statusTextClass = row.statusTone === "active" ? "text-emerald-500" : "text-amber-500";
                  const rowKey = getSupplierRowKey(row);
                  const isDeletingRow = isDeletingSupplierKey === rowKey;

                  return (
                    <tr className="group transition-colors hover:bg-surface" key={`${row.id}-${row.entity}`}>
                      <td className={`px-6 py-6 ${row.highlighted ? "border-l-4 border-error" : ""}`}>
                        <div className="flex items-center gap-4">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface-container-high font-black italic text-primary">{row.initials}</div>
                          <div>
                            <p className="font-headline font-bold uppercase text-on-surface">{row.entity}</p>
                            <p className="text-[10px] font-bold uppercase tracking-tighter text-on-surface-variant">ID: {row.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-6">
                        <p className="text-sm font-medium text-on-surface">{row.liaison}</p>
                        <p className="text-xs text-on-surface-variant">{row.liaisonRole}</p>
                      </td>
                      <td className="px-6 py-6">
                        <span className="rounded-full bg-surface-container-high px-3 py-1 text-[10px] font-headline font-bold uppercase text-on-surface-variant">{row.category}</span>
                      </td>
                      <td className="px-6 py-6">
                        <p className="text-xs text-on-surface">{row.email}</p>
                        <p className="mt-1 text-xs text-on-surface-variant">{row.phone}</p>
                      </td>
                      <td className="px-6 py-6">
                        <div className="flex items-center gap-2">
                          <span className={`h-2 w-2 rounded-full ${statusDotClass}`}></span>
                          <span className={`text-[10px] font-headline font-bold uppercase tracking-tighter ${statusTextClass}`}>{row.statusLabel}</span>
                        </div>
                      </td>
                      <td className="px-6 py-6 text-right">
                        <div className="flex justify-end gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                          <button
                            className="rounded-lg p-2 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-50"
                            disabled={isSavingSupplier || isDeletingRow}
                            onClick={() => openEditSupplierModal(row)}
                            type="button"
                          >
                            <span className="material-symbols-outlined text-sm">edit</span>
                          </button>
                          <button
                            className="rounded-lg p-2 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-error disabled:cursor-not-allowed disabled:opacity-50"
                            disabled={isSavingSupplier || isDeletingRow}
                            onClick={() => {
                              void handleDeleteSupplier(row);
                            }}
                            type="button"
                          >
                            <span className="material-symbols-outlined text-sm">{isDeletingRow ? "hourglass_top" : "delete"}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          <div className="flex items-center justify-between border-t border-outline-variant bg-surface-container-low p-4">
            <span className="text-xs font-headline font-bold uppercase text-on-surface-variant">{paginationSummary}</span>
            <div className="flex gap-2">
              <button className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-container-high text-on-surface-variant hover:text-on-surface" type="button">
                <span className="material-symbols-outlined text-sm">chevron_left</span>
              </button>
              <button className="flex h-8 w-8 items-center justify-center rounded-lg bg-error text-white" type="button">
                <span className="text-xs font-bold">1</span>
              </button>
              <button className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-container-high text-on-surface-variant hover:text-on-surface" type="button">
                <span className="text-xs font-bold">2</span>
              </button>
              <button className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-container-high text-on-surface-variant hover:text-on-surface" type="button">
                <span className="material-symbols-outlined text-sm">chevron_right</span>
              </button>
            </div>
          </div>
        </div>
      </main>
      </div>
      </div>

      {isSupplierModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-container-highest/30 px-4">
          <div className="w-full max-w-2xl overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest shadow-xl">
            <div className="flex items-center justify-between border-b border-outline-variant px-8 py-6">
              <h3 className="text-xl font-headline font-black uppercase tracking-tighter">
                {supplierModalMode === "edit" ? (
                  <>
                    Update <span className="italic text-on-surface">Supplier Entity</span>
                  </>
                ) : (
                  <>
                    Onboard <span className="italic text-on-surface">New Entity</span>
                  </>
                )}
              </h3>
              <button
                className="text-on-surface-variant transition-colors hover:text-on-surface"
                disabled={isSavingSupplier}
                onClick={closeSupplierModal}
                type="button"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form className="grid grid-cols-2 gap-6 p-8" onSubmit={handleSaveSupplier}>
              <div className="col-span-2 md:col-span-1">
                <label className="mb-2 block text-[10px] font-headline font-black uppercase tracking-widest text-on-surface-variant">Supplier Entity Name</label>
                <input
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:ring-1 focus:ring-primary"
                  name="entityName"
                  onChange={handleSupplierFormChange}
                  placeholder="e.g. Gotham Meat Processing"
                  required
                  type="text"
                  value={supplierForm.entityName}
                />
              </div>
              <div className="col-span-2 md:col-span-1">
                <label className="mb-2 block text-[10px] font-headline font-black uppercase tracking-widest text-on-surface-variant">Product Category</label>
                <select
                  className="w-full appearance-none rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:ring-1 focus:ring-primary"
                  name="category"
                  onChange={handleSupplierFormChange}
                  required
                  value={supplierForm.category}
                >
                  <option value="">Select Category</option>
                  {supplierCategoryOptions.map((categoryOption) => (
                    <option key={categoryOption} value={categoryOption}>
                      {categoryOption}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2 md:col-span-1">
                <label className="mb-2 block text-[10px] font-headline font-black uppercase tracking-widest text-on-surface-variant">Liaison Name</label>
                <input
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:ring-1 focus:ring-primary"
                  name="liaisonName"
                  onChange={handleSupplierFormChange}
                  placeholder="Full legal name"
                  type="text"
                  value={supplierForm.liaisonName}
                />
              </div>
              <div className="col-span-2 md:col-span-1">
                <label className="mb-2 block text-[10px] font-headline font-black uppercase tracking-widest text-on-surface-variant">Operational Status</label>
                <div className="flex gap-4">
                  <label className="flex-1 cursor-pointer">
                    <input
                      checked={supplierForm.status === "active"}
                      className="peer hidden"
                      name="status"
                      onChange={handleSupplierFormChange}
                      type="radio"
                      value="active"
                    />
                    <div className="rounded-lg border border-outline-variant py-2 text-center text-xs font-headline font-bold uppercase transition-all peer-checked:border-error peer-checked:bg-error peer-checked:text-white">Active</div>
                  </label>
                  <label className="flex-1 cursor-pointer">
                    <input
                      checked={supplierForm.status === "inactive"}
                      className="peer hidden"
                      name="status"
                      onChange={handleSupplierFormChange}
                      type="radio"
                      value="inactive"
                    />
                    <div className="rounded-lg border border-outline-variant py-2 text-center text-xs font-headline font-bold uppercase transition-all peer-checked:border-outline peer-checked:bg-surface-container-high">Inactive</div>
                  </label>
                </div>
              </div>
              <div className="col-span-2 md:col-span-1">
                <label className="mb-2 block text-[10px] font-headline font-black uppercase tracking-widest text-on-surface-variant">Email Endpoint</label>
                <input
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:ring-1 focus:ring-primary"
                  name="email"
                  onChange={handleSupplierFormChange}
                  placeholder="official@company.com"
                  type="email"
                  value={supplierForm.email}
                />
              </div>
              <div className="col-span-2 md:col-span-1">
                <label className="mb-2 block text-[10px] font-headline font-black uppercase tracking-widest text-on-surface-variant">Direct Phone Line</label>
                <input
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:ring-1 focus:ring-primary"
                  name="phone"
                  onChange={handleSupplierFormChange}
                  placeholder="+1 (555) 000-0000"
                  type="tel"
                  value={supplierForm.phone}
                />
              </div>
              {supplierSubmitError ? (
                <p className="col-span-2 rounded-xl border border-error/40 bg-error/10 px-4 py-3 text-xs font-semibold text-error">
                  {supplierSubmitError}
                </p>
              ) : null}
              <div className="col-span-2 flex gap-4 pt-6">
                <button
                  className="flex-1 rounded-xl bg-surface-container-high py-4 text-sm font-headline font-bold uppercase tracking-widest transition-colors hover:bg-surface-container-highest"
                  disabled={isSavingSupplier}
                  onClick={closeSupplierModal}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="flex-[2] rounded-xl bg-error py-4 text-sm font-headline font-bold uppercase tracking-widest text-white transition-colors hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={isSavingSupplier}
                  type="submit"
                >
                  {isSavingSupplier ? (supplierModalMode === "edit" ? "Updating..." : "Saving...") : supplierModalMode === "edit" ? "Update Supplier" : "New Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default Supplier;
