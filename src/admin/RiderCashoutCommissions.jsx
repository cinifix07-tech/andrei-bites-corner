import { useEffect, useMemo, useState } from "react";
import "./index.css";
import AdminSidebar from "./AdminSidebar.jsx";
import { fetchRiderPayoutRows, updateRiderPayoutRowStatus } from "../createClient.js";

function formatCurrency(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `₱${amount.toFixed(2)}` : "₱0.00";
}

function formatDateLabel(value) {
  const parsed = new Date(value ?? "");
  if (Number.isNaN(parsed.getTime())) {
    return "-";
  }

  return parsed.toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function normalizeStatusLabel(status) {
  const normalized = String(status ?? "").trim().toLowerCase();
  if (!normalized) {
    return "pending";
  }

  return normalized;
}

function getStatusBadgeClass(status) {
  const normalized = normalizeStatusLabel(status);
  if (/(confirm|completed|paid|success|sent|done|transferred)/.test(normalized)) {
    return "bg-tertiary-container/35 text-tertiary border-tertiary/30";
  }

  if (/(fail|reject|cancel|void|declin)/.test(normalized)) {
    return "bg-error/10 text-error border-error/30";
  }

  if (/(process|review|queue)/.test(normalized)) {
    return "bg-primary-container/20 text-primary border-primary/30";
  }

  return "bg-surface-container text-on-surface border-outline-variant";
}

function isStatusLocked(status) {
  const normalized = normalizeStatusLabel(status);
  if (/(confirm|completed|paid|success|sent|done|transferred)/.test(normalized)) {
    return true;
  }

  if (/(fail|reject|cancel|void|declin)/.test(normalized)) {
    return true;
  }

  return false;
}

function RiderCashoutCommissions({ onNavigate, onLogout }) {
  const PAGE_SIZE = 10;
  const [statusFilter, setStatusFilter] = useState("all");
  const [ridersError, setRidersError] = useState("");
  const [lastSyncedAt, setLastSyncedAt] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [payoutRows, setPayoutRows] = useState([]);
  const [isPayoutsLoading, setIsPayoutsLoading] = useState(false);
  const [payoutsError, setPayoutsError] = useState("");
  const [statusUpdatingKey, setStatusUpdatingKey] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const totals = useMemo(() => {
    let totalAmount = 0;
    let confirmedAmount = 0;
    let pendingCount = 0;

    for (const row of payoutRows) {
      const rowAmount = Number(row.amount ?? 0);
      totalAmount += Number.isFinite(rowAmount) ? rowAmount : 0;

      const normalizedStatus = normalizeStatusLabel(row.status);
      if (/(confirm|completed|paid|success|sent|done|transferred)/.test(normalizedStatus)) {
        confirmedAmount += Number.isFinite(rowAmount) ? rowAmount : 0;
      } else if (!/(fail|reject|cancel|void|declin)/.test(normalizedStatus)) {
        pendingCount += 1;
      }
    }

    return {
      totalAmount,
      confirmedAmount,
      pendingCount,
    };
  }, [payoutRows]);
  const latestRequestedAt = useMemo(
    () => payoutRows.reduce((latest, row) => {
      const current = Number(row.requestedAtTimestamp ?? 0);
      return current > latest ? current : latest;
    }, 0),
    [payoutRows],
  );
  const filteredRows = useMemo(() => {
    if (statusFilter === "all") {
      return payoutRows;
    }

    if (statusFilter === "confirmed") {
      return payoutRows.filter((row) =>
        /(confirm|completed|paid|success|sent|done|transferred)/.test(normalizeStatusLabel(row.status)),
      );
    }

    if (statusFilter === "failed") {
      return payoutRows.filter((row) =>
        /(fail|reject|cancel|void|declin)/.test(normalizeStatusLabel(row.status)),
      );
    }

    return payoutRows.filter((row) =>
      !/(confirm|completed|paid|success|sent|done|transferred|fail|reject|cancel|void|declin)/.test(
        normalizeStatusLabel(row.status),
      ),
    );
  }, [payoutRows, statusFilter]);
  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE)),
    [filteredRows.length, PAGE_SIZE],
  );
  const paginatedRows = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return filteredRows.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredRows, currentPage, PAGE_SIZE]);

  const loadPayoutRows = async () => {
    setIsPayoutsLoading(true);
    setPayoutsError("");
    setRidersError("");
    const { payouts, error } = await fetchRiderPayoutRows({
      riderUserId: null,
      limit: 800,
    });

    if (error) {
      setPayoutRows([]);
      const errorMessage = error.message ?? "Unable to load payout records.";
      setPayoutsError(errorMessage);
      if (/rider|user/i.test(errorMessage)) {
        setRidersError(errorMessage);
      }
      setIsPayoutsLoading(false);
      return;
    }

    setPayoutRows(Array.isArray(payouts) ? payouts : []);
    setLastSyncedAt(new Date().toISOString());
    setIsPayoutsLoading(false);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await loadPayoutRows();
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadPayoutRows();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [payoutRows.length, statusFilter]);

  const handleQuickStatusUpdate = async (row, nextStatus) => {
    if (!row || typeof row !== "object") {
      return;
    }
    if (isStatusLocked(row.status)) {
      return;
    }

    const rowKey = `${row.id}-${row.requestedAt}`;
    setStatusUpdatingKey(rowKey);
    setPayoutsError("");

    const { error } = await updateRiderPayoutRowStatus({
      payoutRow: row,
      nextStatus,
      referenceNo: row.referenceNo,
    });

    if (error) {
      setPayoutsError(error.message ?? "Unable to update payout status.");
      setStatusUpdatingKey("");
      return;
    }

    setPayoutRows((currentRows) =>
      currentRows.map((currentRow) =>
        `${currentRow.id}-${currentRow.requestedAt}` === rowKey
          ? {
              ...currentRow,
              status: normalizeStatusLabel(nextStatus),
              isTransferConfirmed: /(confirm|completed|paid|success|sent|done|transferred)/.test(
                normalizeStatusLabel(nextStatus),
              ),
            }
          : currentRow,
      ),
    );
    await loadPayoutRows();
    setStatusUpdatingKey("");
  };

  return (
    <div className="admin-shell flex min-h-screen flex-col bg-surface text-on-surface xl:h-screen xl:flex-row xl:overflow-hidden">
      <AdminSidebar
        activePage="riderCashouts"
        onLogout={onLogout}
        onNavigate={onNavigate}
      />

      <main className="flex flex-1 flex-col overflow-hidden bg-surface">
        <header className="border-b border-outline-variant bg-surface px-6 py-5 xl:px-10">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h1 className="font-headline text-3xl font-black uppercase tracking-tight">
                Rider <span className="text-on-surface">Cashout Commissions</span>
              </h1>
            
            </div>
            <div className="flex items-center gap-3">
              <button
                className="rounded-lg border border-outline-variant bg-surface-container px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high disabled:opacity-50"
                disabled={isPayoutsLoading || isRefreshing}
                onClick={handleRefresh}
                type="button"
              >
                {isRefreshing ? "Refreshing..." : "Refresh"}
              </button>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant/70">
                {lastSyncedAt ? `Last sync: ${formatDateLabel(lastSyncedAt)}` : "Last sync: -"}
              </span>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 xl:p-10 custom-scrollbar">
          <section className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-4">
            <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">Total Requested</p>
              <p className="mt-3 font-headline text-2xl font-black">{formatCurrency(totals.totalAmount)}</p>
            </div>
            <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">Confirmed Transfers</p>
              <p className="mt-3 font-headline text-2xl font-black text-tertiary">{formatCurrency(totals.confirmedAmount)}</p>
            </div>
            <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">Pending Requests</p>
              <p className="mt-3 font-headline text-2xl font-black text-primary">{totals.pendingCount}</p>
            </div>
            <div className="rounded-lg border border-outline-variant bg-surface-container-lowest p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant">Latest Transfer</p>
              <p className="mt-3 font-headline text-lg font-black">
                {latestRequestedAt > 0 ? formatDateLabel(latestRequestedAt) : "No records"}
              </p>
            </div>
          </section>

          <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="xl:col-span-12">
              <div className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest">
                <div className="flex flex-col gap-4 border-b border-outline-variant px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-headline text-lg font-black uppercase tracking-tight">
                      Rider Payouts Table
                    </h3>
                    <p className="text-xs text-on-surface-variant">Showing all payout rows from Supabase rider_payouts table.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      className={`rounded-lg px-3 py-2 text-[10px] font-bold uppercase tracking-widest transition-colors ${
                        statusFilter === "pending"
                          ? "bg-error text-white border border-error"
                          : "bg-surface-container text-on-surface-variant border border-outline-variant hover:bg-surface-container-high"
                      }`}
                      onClick={() => setStatusFilter("pending")}
                      type="button"
                    >
                      Pending
                    </button>
                    <button
                      className={`rounded-lg px-3 py-2 text-[10px] font-bold uppercase tracking-widest transition-colors ${
                        statusFilter === "confirmed"
                          ? "bg-error text-white border border-error"
                          : "bg-surface-container text-on-surface-variant border border-outline-variant hover:bg-surface-container-high"
                      }`}
                      onClick={() => setStatusFilter("confirmed")}
                      type="button"
                    >
                      Confirmed
                    </button>
                    <button
                      className={`rounded-lg px-3 py-2 text-[10px] font-bold uppercase tracking-widest transition-colors ${
                        statusFilter === "failed"
                          ? "bg-error text-white border border-error"
                          : "bg-surface-container text-on-surface-variant border border-outline-variant hover:bg-surface-container-high"
                      }`}
                      onClick={() => setStatusFilter("failed")}
                      type="button"
                    >
                      Failed
                    </button>
                    <button
                      className={`rounded-lg px-3 py-2 text-[10px] font-bold uppercase tracking-widest transition-colors ${
                        statusFilter === "all"
                          ? "bg-error text-white border border-error"
                          : "bg-surface-container text-on-surface-variant border border-outline-variant hover:bg-surface-container-high"
                      }`}
                      onClick={() => setStatusFilter("all")}
                      type="button"
                    >
                      All
                    </button>
                  </div>
                </div>

                {ridersError ? (
                  <div className="mx-6 mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-300">
                    {ridersError}
                  </div>
                ) : null}
                {payoutsError ? (
                  <div className="mx-6 mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-300">
                    {payoutsError}
                  </div>
                ) : null}

                <div className="overflow-x-auto">
                  <table className="min-w-[980px] w-full border-collapse text-left">
                    <thead>
                      <tr className="bg-inverse-surface text-on-tertiary">
                        <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">
                          Date
                        </th>
                        <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">
                          Reference
                        </th>
                         <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">
                          Rider ID
                        </th>
                        <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">
                          Bank Details
                        </th>
                        <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">
                          Status
                        </th>
                        <th className="px-6 py-4 text-right text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">
                          Amount
                        </th>
                        <th className="px-6 py-4 text-right text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/5">
                      {isPayoutsLoading ? (
                        <tr>
                          <td className="px-6 py-10 text-sm text-on-surface-variant" colSpan="7">
                            Loading payout rows...
                          </td>
                        </tr>
                      ) : filteredRows.length === 0 ? (
                        <tr>
                          <td className="px-6 py-10 text-sm text-on-surface-variant" colSpan="7">
                            No payout rows match the selected status filter.
                          </td>
                        </tr>
                      ) : (
                        paginatedRows.map((row) => {
                          const rowKey = `${row.id}-${row.requestedAt}`;
                          const isUpdating = statusUpdatingKey === rowKey;
                          const statusLabel = normalizeStatusLabel(row.status).replace(/_/g, " ");
                          const isLocked = isStatusLocked(row.status);

                          return (
                            <tr className="bg-surface-container-lowest transition-colors hover:bg-surface" key={rowKey}>
                              <td className="px-6 py-4 text-sm text-on-surface-variant">
                                {formatDateLabel(row.requestedAt)}
                              </td>
                              <td className="px-6 py-4">
                                <p className="text-sm font-semibold text-on-surface">
                                  {row.referenceNo || String(row.id)}
                                </p>
                                <p className="text-xs text-on-surface-variant">{row.riderEmail || "-"}</p>
                              </td>
                              <td className="px-6 py-4">
                                <p className="text-sm font-semibold text-on-surface">
                                  {String(row?.raw?.rider_id ?? row?.riderId ?? "").trim() || "-"}
                                </p>
                              </td>
                              <td className="px-6 py-4 text-sm text-on-surface-variant">
                                <p>
                                  <span className="font-semibold text-on-surface">Bank Name:</span> {row.bankName || "-"}
                                </p>
                                <p className="text-xs text-on-surface-variant/70">
                                  <span className="font-semibold text-on-surface-variant">Bank No.:</span> {row.bankAccountNo || "-"}
                                </p>
                              </td>
                              <td className="px-6 py-4">
                                <span className={`inline-flex rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${getStatusBadgeClass(statusLabel)}`}>
                                  {statusLabel}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right font-headline text-base font-black text-on-surface">
                                {formatCurrency(row.amount)}
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex justify-end gap-2">
                                  <button
                                  className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high disabled:opacity-40"
                                    disabled={isUpdating || isLocked}
                                    onClick={() => handleQuickStatusUpdate(row, "confirmed")}
                                    type="button"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                  className="rounded-lg bg-error px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-white transition-colors hover:opacity-90 disabled:opacity-40"
                                    disabled={isUpdating || isLocked}
                                    onClick={() => handleQuickStatusUpdate(row, "failed")}
                                    type="button"
                                  >
                                    Mark Failed
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                {filteredRows.length > 0 ? (
                  <div className="flex items-center justify-between border-t border-outline-variant px-6 py-4">
                    <button
                      className="rounded-lg border border-outline-variant px-4 py-2 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high disabled:opacity-40"
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((previous) => Math.max(1, previous - 1))}
                      type="button"
                    >
                      Previous
                    </button>
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-on-surface-variant">
                      Page {currentPage} of {totalPages}
                    </span>
                    <button
                      className="rounded-lg bg-error px-4 py-2 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:opacity-90 disabled:opacity-40"
                      disabled={currentPage >= totalPages}
                      onClick={() => setCurrentPage((previous) => Math.min(totalPages, previous + 1))}
                      type="button"
                    >
                      Next
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default RiderCashoutCommissions;
