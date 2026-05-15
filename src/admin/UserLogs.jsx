import { useEffect, useMemo, useState } from "react";
import "./index.css";
import AdminSidebar from "./AdminSidebar.jsx";
import { fetchUserLogs, logUserActivity } from "../createClient.js";

const MAX_TABLE_ROWS = 10;

const ROLE_FILTER_OPTIONS = [
  { value: "All", label: "All Roles" },
  { value: "Admin", label: "Admin" },
  { value: "Cashier", label: "Cashier" },
  { value: "Rider", label: "Rider" },
  { value: "Customer", label: "Customer" },
  { value: "System", label: "System Automated" },
];


function getRoleBadge(role) {
  const normalizedRole = String(role ?? "").trim().toLowerCase();
  if (normalizedRole === "admin") return "bg-rose-500/10 text-rose-400 border-rose-500/20";
  if (normalizedRole === "cashier") return "bg-amber-500/10 text-amber-400 border-amber-500/20";
  if (normalizedRole === "rider") return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
  if (normalizedRole === "system") return "bg-indigo-500/10 text-indigo-400 border-indigo-500/20";
  return "bg-sky-500/10 text-sky-400 border-sky-500/20";
}

function getActionColor(action) {
  const normalizedAction = String(action ?? "").trim().toLowerCase();
  if (normalizedAction.includes("delete") || normalizedAction.includes("fail") || normalizedAction.includes("error")) return "text-error";
  if (normalizedAction.includes("update") || normalizedAction.includes("edit") || normalizedAction.includes("adjust")) return "text-primary";
  if (normalizedAction.includes("approve") || normalizedAction.includes("success") || normalizedAction.includes("login")) return "text-tertiary";
  return "text-on-surface-variant";
}

function buildSearchText(parts = []) {
  return parts
    .map((value) => String(value ?? "").trim().toLowerCase())
    .filter(Boolean)
    .join(" ");
}

function UserLogs({ onNavigate, onLogout }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function loadLogs() {
      setIsLoading(true);
      setError("");
      
      try {
        const { data, error: fetchError } = await fetchUserLogs(roleFilter);
        
        if (isMounted) {
          if (fetchError) {
            setError(fetchError.message || "Failed to load logs");
          } else {
            setLogs(data || []);
          }
        }
      } catch (err) {
        if (isMounted) setError("An unexpected error occurred while fetching logs.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadLogs();

    return () => {
      isMounted = false;
    };
  }, [refreshTick, roleFilter]);

  const filteredLogs = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return logs.filter((log) => {
      if (!query) {
        return true;
      }

      const searchableText = buildSearchText([
        log.id,
        log.user_name,
        log.username,
        log.email,
        log.name,
        log.actor,
        log.role,
        log.user_role,
        log.actor_role,
        log.action,
        log.event_type,
        log.activity,
        log.event,
        log.target,
        log.resource,
        log.entity,
        log.details,
        log.description,
        log.message,
        log.ip_address,
        log.ip,
        log.client_ip,
      ]);

      return searchableText.includes(query);
    });
  }, [searchTerm, logs]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / MAX_TABLE_ROWS));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * MAX_TABLE_ROWS;
  const endIndex = startIndex + MAX_TABLE_ROWS;
  const displayedLogs = filteredLogs.slice(startIndex, endIndex);
  const visibleStart = filteredLogs.length > 0 ? startIndex + 1 : 0;
  const visibleEnd = filteredLogs.length > 0 ? Math.min(endIndex, filteredLogs.length) : 0;

  const handleSearchTermChange = (event) => {
    setSearchTerm(event.target.value);
    setCurrentPage(1);
  };

  const handleRoleFilterChange = (event) => {
    setRoleFilter(event.target.value);
    setCurrentPage(1);
  };

  const goToPreviousPage = () => {
    setCurrentPage(Math.max(1, safeCurrentPage - 1));
  };

  const goToNextPage = () => {
    setCurrentPage(Math.min(totalPages, safeCurrentPage + 1));
  };

  const handleExportLogs = () => {
    alert("Exporting logs to CSV format...");
    // In production, this would trigger a download of the `filteredLogs` array.
  };

  return (
    <div className="admin-shell flex min-h-screen flex-col bg-surface text-on-surface xl:h-screen xl:flex-row xl:overflow-hidden">
      <AdminSidebar
        activePage="userLogs"
        onLogout={onLogout}
        onNavigate={onNavigate}
      />

      <main className="flex flex-1 flex-col overflow-hidden bg-surface">
        <header className="border-b border-outline-variant bg-surface px-6 py-5 xl:px-10">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-1 items-center gap-6">
              <div className="relative w-full max-w-2xl group">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant group-focus-within:text-primary transition-colors">
                  search
                </span>
                <input
                  className="w-full rounded-full border border-outline-variant bg-surface-container-lowest py-3 pl-12 pr-4 text-sm text-on-surface placeholder:text-on-surface-variant focus:ring-1 focus:ring-primary transition-all"
                  onChange={handleSearchTermChange}
                  placeholder="Search logs by ID, User, Action, or Target..."
                  type="text"
                  value={searchTerm}
                />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                className="flex items-center gap-2 rounded-lg bg-error px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:opacity-90 disabled:opacity-50"
                onClick={async () => {
                  const { error } = await logUserActivity("SYSTEM_TEST", "Database", "Testing connection and RLS policies", "127.0.0.1");
                  if (error) alert("Supabase Error: " + (error.message || JSON.stringify(error)));
                  else setRefreshTick((t) => t + 1);
                }}
                type="button"
              >
                <span className="material-symbols-outlined text-base">science</span>
                Test Insert
              </button>
              <button
                className="flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-container px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high disabled:opacity-50"
                onClick={() => setRefreshTick((t) => t + 1)}
                disabled={isLoading}
                type="button"
              >
                <span className="material-symbols-outlined text-base">refresh</span>
                Refresh
              </button>
              <button
                className="flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-container px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-on-surface transition-colors hover:bg-surface-container-high"
                onClick={handleExportLogs}
                type="button"
              >
                <span className="material-symbols-outlined text-base">download</span>
                Export CSV
              </button>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 xl:p-10 custom-scrollbar">
          <section className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-2">
              <h1 className="font-headline text-3xl font-black uppercase tracking-tight sm:text-4xl">
                System <span className="text-on-surface">Audit Logs</span>
              </h1>
              <p className="text-sm text-on-surface-variant">
                Monitor system-wide activities, role changes, and security events.
              </p>
            </div>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="flex flex-col gap-2">
                <label className="ml-2 text-[10px] font-headline uppercase tracking-widest text-on-surface-variant/50">
                  Filter by actor role
                </label>
                <div className="relative">
                  <select
                    className="min-w-[200px] appearance-none rounded-lg border border-outline-variant bg-surface-container-lowest py-3 pl-5 pr-12 text-sm font-semibold text-on-surface focus:ring-1 focus:ring-primary"
                    onChange={handleRoleFilterChange}
                    value={roleFilter}
                  >
                    {ROLE_FILTER_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant">
                    expand_more
                  </span>
                </div>
              </div>
            </div>
          </section>

          <div className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest">
            <div className="border-b border-outline-variant px-6 py-4 text-xs font-semibold text-on-surface-variant xl:px-8">
              Displaying {visibleStart}-{visibleEnd} of {filteredLogs.length} log entries
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left min-w-[1000px]">
                <thead>
                  <tr className="bg-inverse-surface text-on-tertiary">
                    <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary xl:px-8">
                      Timestamp
                    </th>
                    <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">
                      Actor
                    </th>
                    <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">
                      Event / Action
                    </th>
                    <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary">
                      Target Resource
                    </th>
                    <th className="px-6 py-5 text-[10px] font-bold uppercase tracking-[0.2em] text-on-tertiary xl:px-8">
                      IP Address
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/5">
                  {isLoading ? (
                    <tr>
                      <td className="px-6 py-12 text-center text-sm text-on-surface-variant xl:px-8" colSpan="5">
                        <div className="flex flex-col items-center gap-4">
                          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/30 border-t-primary"></div>
                          <p className="animate-pulse font-medium">Retrieving secure audit logs...</p>
                        </div>
                      </td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td className="px-6 py-12 text-center text-sm text-error xl:px-8" colSpan="5">
                        <span className="material-symbols-outlined text-4xl mb-2">error</span>
                        <p className="font-bold">Connection Error</p>
                        <p className="text-xs opacity-70">{error}</p>
                      </td>
                    </tr>
                  ) : displayedLogs.length > 0 ? (
                    displayedLogs.map((log) => (
                      <tr className="group bg-surface-container-lowest transition-colors hover:bg-surface" key={log.id}>
                        <td className="px-6 py-5 xl:px-8">
                          <p className="font-headline font-bold text-on-surface">
                            {new Date(log.created_at || log.timestamp || new Date()).toLocaleDateString()}
                          </p>
                          <p className="text-[10px] font-mono text-on-surface-variant">
                            {new Date(log.created_at || log.timestamp || new Date()).toLocaleTimeString()}
                          </p>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex flex-col gap-1.5 items-start">
                            <span className="text-sm font-bold text-on-surface">
                              {log.user_name || log.name || log.email || log.actor || log.user_id || "System"}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] font-headline font-bold uppercase tracking-widest ${getRoleBadge(log.role || log.user_role || log.actor_role)}`}
                            >
                              {log.role || log.user_role || log.actor_role || "Unknown"}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <p className={`text-xs font-bold uppercase tracking-wider ${getActionColor(log.action || log.event_type || log.activity || log.event)}`}>
                            {log.action || log.event_type || log.activity || log.event || "UNKNOWN_ACTION"}
                          </p>
                          <p className="text-[10px] font-mono mt-1 text-on-surface-variant opacity-60">
                            {log.id}
                          </p>
                        </td>
                        <td className="px-6 py-5">
                          <p className="text-sm font-semibold text-on-surface">{log.target || log.resource || log.entity || "-"}</p>
                          <p className="text-xs text-on-surface-variant mt-0.5">
                            {log.details || log.description || log.message || (log.metadata ? JSON.stringify(log.metadata) : "-")}
                          </p>
                        </td>
                        <td className="px-6 py-5 text-sm font-mono text-on-surface-variant xl:px-8">
                          {log.ip_address || log.ip || log.client_ip || "N/A"}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="px-6 py-12 text-center text-sm text-on-surface-variant xl:px-8" colSpan="5">
                        <span className="material-symbols-outlined text-4xl mb-2 opacity-50">history_off</span>
                        <p>No user logs matched your current search and role filter.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            
            {filteredLogs.length > 0 && (
              <div className="flex items-center justify-between border-t border-outline-variant bg-surface px-6 py-4 xl:px-8">
                <button
                  className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-widest transition-all ${
                    safeCurrentPage <= 1
                      ? "cursor-not-allowed bg-surface-container-high/50 text-on-surface-variant/40"
                      : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                  }`}
                  disabled={safeCurrentPage <= 1}
                  onClick={goToPreviousPage}
                  type="button"
                >
                  <span className="material-symbols-outlined text-base">arrow_back</span>
                  Back
                </button>
                
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-on-surface-variant uppercase tracking-widest">Page</span>
                  <span className="rounded-full bg-surface-container px-4 py-1.5 text-xs font-bold text-on-surface">
                    {safeCurrentPage} of {totalPages}
                  </span>
                </div>

                <button
                  className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-widest transition-all ${
                    safeCurrentPage >= totalPages
                      ? "cursor-not-allowed bg-surface-container-high/50 text-on-surface-variant/40"
                      : "bg-error text-white hover:opacity-90"
                  }`}
                  disabled={safeCurrentPage >= totalPages}
                  onClick={goToNextPage}
                  type="button"
                >
                  Next
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default UserLogs;
