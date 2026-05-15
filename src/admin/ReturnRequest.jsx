import { useEffect, useMemo, useState } from "react";
import "./index.css";
import AdminSidebar from "./AdminSidebar.jsx";
import { fetchReturnRequests, markOrderForReorder, updateReturnRequestStatus } from "../createClient.js";

const RETURN_REQUESTS_PAGE_SIZE = 10;

function normalizeRefundImages(imagesValue) {
  if (Array.isArray(imagesValue)) {
    return imagesValue
      .map((entry) => String(entry ?? "").trim())
      .filter((entry) => entry.length > 0);
  }

  if (typeof imagesValue === "string") {
    const trimmed = imagesValue.trim();
    if (!trimmed) {
      return [];
    }

    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed
          .map((entry) => String(entry ?? "").trim())
          .filter((entry) => entry.length > 0);
      }
    } catch {
      // Not JSON, use as single image value.
    }

    return [trimmed];
  }

  return [];
}

function isRenderableImageSource(source) {
  const value = String(source ?? "").trim().toLowerCase();
  return value.startsWith("data:image/") || value.startsWith("http://") || value.startsWith("https://") || value.startsWith("blob:");
}

function ReturnRequest({ onNavigate, onLogout }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [adminResolutionNote, setAdminResolutionNote] = useState("");
  const [inventoryResolution, setInventoryResolution] = useState("auto");
  const [currentPage, setCurrentPage] = useState(1);

  const loadRequests = async () => {
    setLoading(true);
    setError("");
    const { requests: data, error: fetchError } = await fetchReturnRequests();
    
    if (fetchError) {
      setError("Failed to load return requests.");
    } else {
      setRequests(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadRequests();
  }, []);

  const handleRowClick = (req) => {
    setSelectedRequest(req);
    setAdminResolutionNote(String(req?.admin_note ?? req?.resolution_note ?? "").trim());
    setInventoryResolution(String(req?.inventory_action ?? "auto").trim() || "auto");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (!actionLoading) {
      setIsModalOpen(false);
      setSelectedRequest(null);
      setAdminResolutionNote("");
      setInventoryResolution("auto");
    }
  };

  const handleUpdateStatus = async (status) => {
    if (!selectedRequest) return;
    
    setActionLoading(true);
    const { error: updateError } = await updateReturnRequestStatus(selectedRequest.id, status, {
      adminNote: adminResolutionNote,
      inventoryAction: inventoryResolution,
    });
    
    if (updateError) {
      alert("Failed to update status: " + updateError.message);
    } else {
      // Update local state to reflect changes instantly
      setRequests((prev) => 
        prev.map((r) =>
          r.id === selectedRequest.id
            ? {
                ...r,
                status,
                admin_note: adminResolutionNote,
                inventory_action: inventoryResolution,
              }
            : r,
        )
      );
      closeModal();
    }
    setActionLoading(false);
  };

  const handleMarkReorder = async () => {
    if (!selectedRequest) return;

    setActionLoading(true);
    const { error: reorderError } = await markOrderForReorder(selectedRequest.order_id, {
      adminNote: adminResolutionNote,
    });

    if (reorderError) {
      alert("Failed to mark order as re-order: " + reorderError.message);
      setActionLoading(false);
      return;
    }

    const { error: statusError } = await updateReturnRequestStatus(selectedRequest.id, "confirmed", {
      adminNote: adminResolutionNote,
      inventoryAction: inventoryResolution,
    });

    if (statusError) {
      alert("Re-order was set, but refund status failed to update: " + statusError.message);
      setActionLoading(false);
      return;
    }

    setRequests((prev) =>
      prev.map((r) =>
        r.id === selectedRequest.id
          ? {
              ...r,
              status: "confirmed",
              admin_note: adminResolutionNote,
              inventory_action: inventoryResolution,
            }
          : r,
      ),
    );

    alert(`Order ${selectedRequest.order_id} is now marked as re-order and refund status is confirmed.`);
    closeModal();
    setActionLoading(false);
  };

  const filteredRequests = requests.filter(req => {
    const normalizedStatus = String(req?.status || "").toLowerCase();

    if (statusFilter === "all") return true;
    if (statusFilter === "reorder") {
      return ["approved", "confirmed", "refunded", "closed"].includes(normalizedStatus);
    }

    return normalizedStatus === statusFilter;
  });
  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / RETURN_REQUESTS_PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter]);

  useEffect(() => {
    setCurrentPage((previousPage) => Math.max(1, Math.min(previousPage, totalPages)));
  }, [totalPages]);

  const paginatedRequests = useMemo(() => {
    const startIndex = (currentPage - 1) * RETURN_REQUESTS_PAGE_SIZE;
    return filteredRequests.slice(startIndex, startIndex + RETURN_REQUESTS_PAGE_SIZE);
  }, [filteredRequests, currentPage]);

  const pageStart = filteredRequests.length === 0 ? 0 : (currentPage - 1) * RETURN_REQUESTS_PAGE_SIZE + 1;
  const pageEnd = Math.min(currentPage * RETURN_REQUESTS_PAGE_SIZE, filteredRequests.length);

  const getStatusBadge = (status) => {
    const s = String(status).toLowerCase();
    if (s === "approved" || s === "confirmed") return "bg-tertiary-container/35 text-tertiary border-tertiary/30";
    if (s === "rejected") return "bg-error/10 text-error border-error/30";
    return "bg-primary-container/20 text-primary border-primary/30";
  };
  const selectedRequestImages = useMemo(
    () => normalizeRefundImages(selectedRequest?.images).filter(isRenderableImageSource),
    [selectedRequest],
  );
  const selectedRequestStatus = String(selectedRequest?.status ?? "").trim().toLowerCase();
  const isPendingRequest = selectedRequestStatus === "pending";
  const canShowApprovedActions = !isPendingRequest;

  return (
    <div className="admin-shell flex min-h-screen flex-col bg-surface text-on-surface xl:h-screen xl:flex-row xl:overflow-hidden">
      <AdminSidebar
        activePage="returnRequest"
        onLogout={onLogout}
        onNavigate={onNavigate}
      />

      <main className="flex flex-1 flex-col overflow-hidden">
        <header className="border-b border-outline-variant bg-surface px-6 py-5 xl:px-10">
          <div className="flex items-center justify-between">
            <h1 className="font-headline text-2xl font-black uppercase tracking-tight">
              Refund <span className="text-on-surface">Management</span>
            </h1>
            <button
              onClick={loadRequests}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-container px-4 py-2 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high disabled:opacity-50"
              type="button"
            >
              <span className="material-symbols-outlined text-base">refresh</span>
              Refresh
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 xl:p-10 custom-scrollbar">
          <div className="mb-6 flex gap-2">
            {["all", "pending", "approved", "rejected", "reorder"].map((filter) => (
              <button
                key={filter}
                onClick={() => setStatusFilter(filter)}
                className={`px-5 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest transition-colors ${
                  statusFilter === filter 
                    ? "bg-error text-white" 
                    : "bg-surface-container text-on-surface-variant hover:bg-surface hover:text-on-surface"
                }`}
              >
                {filter === "reorder" ? "re-order list" : filter}
              </button>
            ))}
          </div>

          <div className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left min-w-[800px]">
                <thead>
                  <tr className="bg-inverse-surface text-on-tertiary">
                    <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Date</th>
                    <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Order ID</th>
                    <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Customer</th>
                    <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Reason</th>
                    <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Notes</th>
                    <th className="px-6 py-5 text-right text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Amount</th>
                    <th className="px-6 py-5 text-center text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/5">
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="px-6 py-12 text-center text-sm text-on-surface-variant">Loading return requests...</td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan="7" className="px-6 py-12 text-center text-sm text-error">{error}</td>
                    </tr>
                  ) : filteredRequests.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="px-6 py-12 text-center text-sm text-on-surface-variant">No refund requests found.</td>
                    </tr>
                  ) : (
                    paginatedRequests.map((req) => (
                      <tr 
                        key={req.id} 
                        onClick={() => handleRowClick(req)}
                        className="group cursor-pointer bg-surface-container-lowest transition-colors hover:bg-surface"
                      >
                        <td className="px-6 py-5 text-sm font-medium text-on-surface-variant">{new Date(req.created_at).toLocaleDateString()}</td>
                        <td className="px-6 py-5 font-headline font-bold text-on-surface">{req.order_id}</td>
                        <td className="px-6 py-5">
                          <p className="text-sm font-semibold text-on-surface">{req.customer_name}</p>
                          <p className="text-[10px] text-on-surface-variant">{req.customer_email}</p>
                        </td>
                        <td className="px-6 py-5 text-sm text-on-surface-variant">{req.reason}</td>
                        <td className="px-6 py-5 text-xs text-on-surface-variant">{String(req.admin_note ?? req.resolution_note ?? "").trim() || "—"}</td>
                        <td className="px-6 py-5 text-right font-headline font-bold text-on-surface">₱{Number(req.amount).toFixed(2)}</td>
                        <td className="px-6 py-5 text-center">
                          <span className={`inline-flex items-center rounded-full border px-3 py-1 text-[9px] font-headline font-bold uppercase tracking-widest ${getStatusBadge(req.status)}`}>
                            {req.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {!loading && !error && filteredRequests.length > 0 ? (
              <div className="flex flex-col gap-3 border-t border-outline-variant bg-surface px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-on-surface-variant">
                  Showing {pageStart}-{pageEnd} of {filteredRequests.length} requests
                </p>
                <div className="flex items-center gap-2">
                  <button
                    className="rounded-lg border border-outline-variant px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high disabled:opacity-50"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((previousPage) => Math.max(1, previousPage - 1))}
                    type="button"
                  >
                    Prev
                  </button>
                  <span className="px-2 text-xs font-semibold text-on-surface-variant">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    className="rounded-lg bg-error px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-white transition-colors hover:opacity-90 disabled:opacity-50"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((previousPage) => Math.min(totalPages, previousPage + 1))}
                    type="button"
                  >
                    Next
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </main>

      {/* Evidence Modal */}
      {isModalOpen && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-container-highest/30 p-4" onClick={closeModal}>
          <div 
            className="w-full max-w-2xl overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest shadow-xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="border-b border-outline-variant px-8 py-6 flex items-center justify-between">
              <div>
                <h2 className="font-headline text-2xl font-black uppercase tracking-tight text-on-surface">Refund Evidence</h2>
                <p className="text-xs text-on-surface-variant mt-1">Review customer claim for Order {selectedRequest.order_id}</p>
              </div>
              <button onClick={closeModal} className="text-on-surface-variant hover:text-on-surface transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <div className="p-8 space-y-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg bg-surface-container-low p-4 border border-outline-variant">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Customer</p>
                  <p className="mt-1 text-sm font-semibold text-on-surface">{selectedRequest.customer_name}</p>
                </div>
                <div className="rounded-lg bg-surface-container-low p-4 border border-outline-variant">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Refund Amount</p>
                  <p className="mt-1 text-sm font-semibold text-on-surface">₱{Number(selectedRequest.amount).toFixed(2)}</p>
                </div>
              </div>

              <div>
                <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Reason: {selectedRequest.reason}</p>
                <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4 text-sm text-on-surface leading-relaxed">
                  {selectedRequest.description || "No additional description provided."}
                </div>
              </div>
              <div>
                <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Admin Notes</p>
                <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-4 text-sm text-on-surface leading-relaxed">
                  {String(selectedRequest.admin_note ?? selectedRequest.resolution_note ?? "").trim() || "No admin notes yet."}
                </div>
              </div>

              {selectedRequestImages.length > 0 && (
                <div>
                  <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Attached Proof</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {selectedRequestImages.map((img, i) => (
                      <img key={i} src={img} alt="Proof" className="w-full h-32 object-cover rounded-lg border border-outline-variant" />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {isPendingRequest && (
              <div className="border-t border-outline-variant bg-surface-container-low p-6 flex gap-4">
                <div className="w-full space-y-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <label className="space-y-2">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Inventory Action</span>
                      <select
                        className="w-full rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs font-semibold uppercase tracking-wide text-on-surface focus:border-primary focus:outline-none"
                        value={inventoryResolution}
                        onChange={(event) => setInventoryResolution(event.target.value)}
                      >
                        <option value="auto">Auto by reason</option>
                        <option value="restock">Restock Missing Item</option>
                        <option value="waste">Mark as Waste</option>
                        <option value="no_change">No Inventory Change</option>
                      </select>
                    </label>
                    <label className="space-y-2">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">Approval Notes</span>
                      <textarea
                        className="min-h-[84px] w-full resize-none rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none"
                        placeholder="Example: Confirmed missing burger with rider."
                        value={adminResolutionNote}
                        onChange={(event) => setAdminResolutionNote(event.target.value)}
                      />
                    </label>
                  </div>

                  <div className="flex gap-4">
                    <button
                      onClick={() => handleUpdateStatus('rejected')}
                      disabled={actionLoading}
                      className="flex-1 rounded-lg border border-error/30 bg-error/10 py-4 text-xs font-bold uppercase tracking-widest text-error transition-colors hover:bg-error/20 disabled:opacity-50"
                    >
                      {actionLoading ? "Processing..." : "Reject Refund"}
                    </button>
                    <button
                      onClick={() => handleUpdateStatus('approved')}
                      disabled={actionLoading}
                      className="flex-1 rounded-lg bg-error py-4 text-xs font-bold uppercase tracking-widest text-white transition-all hover:opacity-90 disabled:opacity-50"
                    >
                      {actionLoading ? "Processing..." : "Approve Refund"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {canShowApprovedActions && (
              <div className="border-t border-outline-variant bg-surface-container-low p-6">
                <div>
                  <button
                    onClick={handleMarkReorder}
                    disabled={actionLoading}
                    className="w-full rounded-lg border border-outline-variant bg-surface py-4 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high"
                    type="button"
                  >
                    {actionLoading ? "Processing..." : "Re-order"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ReturnRequest;
