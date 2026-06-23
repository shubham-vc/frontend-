import React, { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";
import {
  Eye,
  Trash2,
  ArrowLeft,
  Plus,
  Search,
  History,
  Download,
  AlertTriangle,
  X,
  RefreshCw,
  FileText,
  CheckCircle2,
  Clock,
  UserCircle2,
  PencilLine,
  Send,
  ThumbsUp,
  ThumbsDown,
  Inbox,
} from "lucide-react";

import {
  listPermits,
  listPermitLogs,
  resolveActiveProjectId,
  deletePermit,
  downloadPermitPdf,
  downloadBlob,
} from "../../../../api";
import { showToast } from "../../../../utils/toast";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const ACTION_TYPES = [
  { value: "", label: "All actions" },
  { value: "created", label: "Created" },
  { value: "submitted", label: "Submitted" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "edited", label: "Edited" },
];

const actionMeta = (action = "") => {
  const a = String(action).toLowerCase();
  if (a.includes("approve"))
    return { Icon: ThumbsUp, dot: "bg-emerald-500", tint: "text-emerald-600" };
  if (a.includes("reject"))
    return { Icon: ThumbsDown, dot: "bg-red-500", tint: "text-red-600" };
  if (a.includes("submit"))
    return { Icon: Send, dot: "bg-blue-500", tint: "text-blue-600" };
  if (a.includes("edit") || a.includes("update"))
    return { Icon: PencilLine, dot: "bg-amber-500", tint: "text-amber-600" };
  if (a.includes("create"))
    return { Icon: Plus, dot: "bg-orange-500", tint: "text-orange-600" };
  return { Icon: Clock, dot: "bg-muted-foreground", tint: "text-muted-foreground" };
};

const relativeTime = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return d.toLocaleDateString();
};

const formatDate = (iso) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString();
};

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("") || "U";

/* ------------------------------------------------------------------ */
/* Modal shell                                                         */
/* ------------------------------------------------------------------ */

function Modal({ open, onClose, title, subtitle, headerRight, children }) {
  const closeRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-150 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="flex h-[95vh] w-full flex-col overflow-hidden rounded-t-2xl border bg-card shadow-2xl animate-in zoom-in-95 slide-in-from-bottom-4 duration-200 sm:h-auto sm:max-h-[85vh] sm:max-w-3xl sm:rounded-2xl">
        <div className="sticky top-0 flex items-start justify-between gap-3 border-b bg-card/95 px-5 py-4 backdrop-blur">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-foreground sm:text-lg">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 truncate text-xs text-muted-foreground sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1">
            {headerRight}
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-orange-400"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Logs Modal                                                          */
/* ------------------------------------------------------------------ */

function LogItem({ log, isLast, onOpenPermit }) {
  const action = log.action || log.event || log.type || "updated";
  const { Icon, dot, tint } = actionMeta(action);
  const actor =
    log.actor_name || log.user_name || log.created_by_name || log.user || "System";
  const stage = (log.stage || log.current_stage || "").replace(/_/g, " ");
  const permitId = log.permit_id || log.permit || log.object_id;
  const ts = log.created_at || log.timestamp || log.created || log.date;
  const note = log.comment || log.note || log.description || log.reason;

  return (
    <li className="relative flex gap-3 pb-5">
      {!isLast && (
        <span className="absolute left-[15px] top-8 h-full w-px bg-border" aria-hidden />
      )}
      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center">
        <span className={`absolute inset-0 rounded-full ${dot} opacity-15`} />
        <Icon className={`h-4 w-4 ${tint}`} />
      </div>
      <div className="min-w-0 flex-1 rounded-lg border bg-background p-3">
        <div className="flex justify-between items-start gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-sm font-semibold capitalize text-foreground">
            {action.replace(/_/g, " ")}
            {permitId ? ` PTW #${permitId}` : ""}
          </span>
          <span className="text-xs text-muted-foreground" title={formatDate(ts)}>
            • {relativeTime(ts) ? `${relativeTime(ts)} (${formatDate(ts)})` : formatDate(ts)}
          </span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-foreground">
            {initials(actor)}
          </span>
          <span className="font-medium text-foreground">{actor}</span>
          {stage && (
            <>
              <span>•</span>
              <span className="capitalize">{stage}</span>
            </>
          )}
        </div>
          </div>
          {permitId && onOpenPermit && (
            <button
              onClick={() => onOpenPermit(permitId)}
              className="shrink-0 inline-flex items-center justify-center rounded-md border border-gray-200 bg-white px-3 py-1 text-xs font-medium hover:bg-gray-50 shadow-sm transition-colors"
            >
              View
            </button>
          )}
        </div>
        {note && (
          <div className="mt-2 rounded-md bg-muted/60 px-3 py-2 text-xs text-foreground">
            {note}
          </div>
        )}
      </div>
    </li>
  );
}

function LogsModal({ open, onClose, projectId, items, initialPermitId, onOpenPermit }) {
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState("");
  const [permitFilter, setPermitFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listPermitLogs({ project_id: projectId || undefined });
      const data = res?.data;
      setLogs(Array.isArray(data) ? data : data?.results || []);
    } catch (err) {
      showToast(err?.response?.data?.detail || "Failed to load logs", "error");
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    if (open) {
      setPermitFilter(initialPermitId ? String(initialPermitId) : "");
      fetchLogs();
    }
  }, [open, initialPermitId, fetchLogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      const action = String(l.action || l.event || l.type || "").toLowerCase();
      const permitId = String(l.permit_id || l.permit || l.object_id || "");
      const actor = String(l.actor_name || l.user_name || l.user || "").toLowerCase();
      const note = String(l.comment || l.note || l.description || "").toLowerCase();

      if (permitFilter && permitId !== String(permitFilter)) return false;
      if (actionFilter && !action.includes(actionFilter)) return false;
      if (q && !(action.includes(q) || actor.includes(q) || note.includes(q) || permitId.includes(q)))
        return false;
      return true;
    });
  }, [logs, search, permitFilter, actionFilter]);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Activity Logs"
      subtitle="Recent actions across all permits"
      headerRight={
        <div className="flex items-center gap-2">

          <button
            type="button"
            onClick={fetchLogs}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      }
    >
      <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search action, user, note..."
            className="w-full rounded-md border bg-background py-2 pl-8 pr-3 text-sm outline-none focus:border-orange-400"
          />
        </div>
        <select
          value={permitFilter}
          onChange={(e) => setPermitFilter(e.target.value)}
          className="rounded-md border bg-background px-3 py-2 text-sm"
        >
          <option value="">All permits</option>
          {items.map((p) => (
            <option key={p.id} value={p.id}>
              PTW #{p.id}
            </option>
          ))}
        </select>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="rounded-md border bg-background px-3 py-2 text-sm"
        >
          {ACTION_TYPES.map((a) => (
            <option key={a.value} value={a.value}>
              {a.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex gap-3">
              <div className="h-8 w-8 animate-pulse rounded-full bg-muted" />
              <div className="flex-1 animate-pulse rounded-lg border bg-muted/40 p-3">
                <div className="mb-2 h-3 w-1/3 rounded bg-muted" />
                <div className="h-3 w-1/2 rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Inbox className="mb-3 h-10 w-10 text-muted-foreground" />
          <p className="text-sm font-medium text-foreground">No activity yet</p>
          <p className="text-xs text-muted-foreground">
            Try adjusting your filters or refresh.
          </p>
        </div>
      ) : (
        <ul className="relative">
          {filtered.map((log, i) => (
            <LogItem
              key={log.id || i}
              log={log}
              isLast={i === filtered.length - 1}
              onOpenPermit={onOpenPermit}
            />
          ))}
        </ul>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Rejected Modal                                                      */
/* ------------------------------------------------------------------ */

function RejectedCard({ row, onOpen, onViewLogs }) {
  const reason =
    row.last_rejection_remarks ||
    row.rejection_reason ||
    row.reject_reason ||
    row.reason ||
    row.rejection_note ||
    row.last_comment ||
    "No reason provided.";
  const stage = (row.current_stage || "").replace(/_/g, " ");
  const rejectedBy =
    row.rejected_by_name || row.updated_by_name || row.actor_name || "—";
  const date = row.last_rejected_at || row.rejected_at || row.updated_at || row.modified_at;

  return (
    <div className="relative overflow-hidden rounded-xl border bg-background shadow-sm transition hover:shadow-md">
      <span className="absolute inset-y-0 left-0 w-1 bg-red-500" aria-hidden />
      <div className="flex flex-col gap-3 p-4 pl-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-foreground">PTW #{row.id}</span>
            <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
              <ThumbsDown className="h-3 w-3" />
              Rejected
            </span>
            <span className="text-xs text-muted-foreground" title={formatDate(date)}>
              {relativeTime(date) || formatDate(date)}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <UserCircle2 className="h-3.5 w-3.5" />
            <span>
              Rejected by <span className="font-medium text-foreground">{rejectedBy}</span>
              {stage ? (
                <>
                  {" "}at <span className="capitalize">{stage}</span>
                </>
              ) : null}
            </span>
          </div>
          <div className="mt-3 rounded-md border border-red-200 bg-red-50 p-3">
            <p className="mb-0.5 text-[11px] font-semibold uppercase tracking-wide text-red-700">
              Reason / Description
            </p>
            <p className="text-sm text-red-900 whitespace-pre-wrap break-words">
              {reason}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 gap-2 sm:flex-col">
          <button
            type="button"
            onClick={() => onOpen(row)}
            className="flex-1 rounded-md bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-600 sm:flex-none"
          >
            Open
          </button>
          <button
            type="button"
            onClick={() => onViewLogs(row)}
            className="flex-1 inline-flex items-center justify-center gap-1 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted sm:flex-none"
          >
            <History className="h-3.5 w-3.5" /> Logs
          </button>
        </div>
      </div>
    </div>
  );
}

function RejectedModal({ open, onClose, rejectedItems, onOpenPermit, onViewLogs, onRefresh, refreshing }) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rejectedItems;
    return rejectedItems.filter((r) => {
      const reason = String(
        r.last_rejection_remarks ||
        r.rejection_reason ||
        r.reject_reason ||
        r.reason ||
        ""
      ).toLowerCase();
      return String(r.id).includes(q) || reason.includes(q);
    });
  }, [rejectedItems, search]);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Rejected Permits"
      subtitle={`${rejectedItems.length} rejected permit${rejectedItems.length === 1 ? "" : "s"}`}
      headerRight={
        <button
          type="button"
          onClick={onRefresh}
          className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          title="Refresh"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
        </button>
      }
    >
      <div className="mb-4 relative">
        <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by ID or reason..."
          className="w-full rounded-md border bg-background py-2 pl-8 pr-3 text-sm outline-none focus:border-orange-400"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-14 text-center">
          <CheckCircle2 className="mb-3 h-12 w-12 text-emerald-500" />
          <p className="text-sm font-semibold text-foreground">
            No rejected permits 🎉
          </p>
          <p className="text-xs text-muted-foreground">
            All caught up — nothing needs attention here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((row) => (
            <RejectedCard
              key={row.id}
              row={row}
              onOpen={onOpenPermit}
              onViewLogs={onViewLogs}
            />
          ))}
        </div>
      )}
    </Modal>
  );
}

const formatStatusBadge = (status) => {
  const s = String(status || "").toLowerCase().trim();
  let label = s.replace(/_/g, " ");
  let badgeClasses = "border-gray-200 bg-white text-gray-700";
  
  if (s.includes("active") && !s.includes("inactive")) {
    label = "Active";
    badgeClasses = "border-emerald-200 bg-emerald-50 text-emerald-700";
  } else if (s.includes("inactive")) {
    label = "Inactive";
    badgeClasses = "border-gray-200 bg-gray-50 text-gray-500";
  } else if (s.includes("review")) {
    label = "In Review";
    badgeClasses = "border-amber-200 bg-amber-50 text-amber-700";
  } else if (s.includes("close") || s === "approved") {
    label = "Closed Permit";
    badgeClasses = "border-green-200 bg-green-50 text-green-700";
  } else if (s.includes("cancel")) {
    label = "Cancelled Permit";
    badgeClasses = "border-red-200 bg-red-50 text-red-600";
  } else if (s === "rejected") {
    label = "Rejected";
    badgeClasses = "border-red-200 bg-red-50 text-red-700 font-bold";
  } else if (s === "draft") {
    label = "Draft";
    badgeClasses = "border-gray-200 bg-gray-50 text-gray-600";
  } else {
    label = label.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  }

  return (
    <span className={`inline-block rounded-full border px-3 py-1 text-xs font-medium shadow-sm ${badgeClasses}`}>
      {label}
    </span>
  );
};

/* ------------------------------------------------------------------ */
/* Main Dashboard                                                      */
/* ------------------------------------------------------------------ */

export default function PermitToWorkDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [projectId, setProjectId] = useState("");
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [logsOpen, setLogsOpen] = useState(false);
  const [rejectedOpen, setRejectedOpen] = useState(false);
  const [logsPermitId, setLogsPermitId] = useState("");
  const [userRole, setUserRole] = useState("");
  const [loggedInUsername, setLoggedInUsername] = useState("");
  const [downloadDropdownOpen, setDownloadDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDownloadDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const getRole = () => {
      let role = localStorage.getItem("SAFETY_INSPECTION_ROLE") || localStorage.getItem("FLOW_ROLE") || localStorage.getItem("ROLE") || "";
      if (!role) {
        try {
          const ud = localStorage.getItem("USER_DATA");
          if (ud && ud !== "undefined") {
            const data = JSON.parse(ud);
            role = data?.role || data?.roles?.[0] || "";
          }
        } catch (e) {
          // ignore
        }
      }
      return String(role).toLowerCase();
    };
    setUserRole(getRole());

    try {
      const ud = localStorage.getItem("USER_DATA");
      if (ud && ud !== "undefined") {
        const data = JSON.parse(ud);
        setLoggedInUsername(data?.username || data?.name || "AGadmin");
      }
    } catch (e) {}
  }, []);

  const isChecker = userRole.includes("checker") || userRole.includes("cheaker");

  const handleDeletePermit = async (permitId) => {
    if (!window.confirm(`Are you sure you want to delete Permit #${permitId}?`)) return;
    
    if (String(permitId).startsWith("LOCAL-")) {
      const existingPermits = JSON.parse(localStorage.getItem("localPermits") || "[]");
      const updatedPermits = existingPermits.filter(p => p.id !== permitId);
      localStorage.setItem("localPermits", JSON.stringify(updatedPermits));
      showToast("Local permit deleted successfully", "success");
      fetchPermits();
      return;
    }

    try {
      await deletePermit(permitId);
      showToast("Permit deleted successfully", "success");
      fetchPermits();
    } catch (err) {
      showToast(err?.response?.data?.detail || "Failed to delete permit", "error");
    }
  };


  const handleDownloadXLSX = () => {
    const header = [
      ["", "", "", "", "", "Format No: ADL-OH&S- F036", "", "", "", "Revision No:", "", "", "", ""],
      ["", "", "", "", "", "Issued Date: 1st September 25", "", "", "", "Revision Date:", "", "", "", ""],
      ["PERMIT REGISTER", "", "", "", "", "Project:", "", "", "", "", "", "", "", ""],
      [],
      ["Sr.No", "Date Of Permit Issue", "Type Of Permit", "Permit Serial Number", "Name Of Contractor", "Location", "", "", "Name Of Permit Issuer", "Contact Number", "Name Of Permit Issuing Authority", "Scope Of Work", "Signature", "Status"],
      ["", "", "", "", "", "Wing", "Floor", "Flat/Area", "", "", "", "", "", ""]
    ];

    const rows = items.map((p, index) => {
      const fd = p.form_data || {};
      const statusRaw = String(p.current_status || "").toLowerCase();
      let label = statusRaw;
      if (statusRaw.includes("active") && !statusRaw.includes("inactive")) label = "Active";
      else if (statusRaw.includes("inactive")) label = "Inactive";
      else if (statusRaw.includes("review")) label = "In Review";
      else if (statusRaw.includes("close") || statusRaw === "approved") label = "Closed";
      else if (statusRaw.includes("cancel")) label = "Cancelled";
      else label = label.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

      return [
        index + 1,
        p.created_at ? new Date(p.created_at).toLocaleDateString() : "",
        p.form_data?.selectedPermit || p.template?.name || "PTW",
        p.id ? `PTW #${p.id}` : "",
        fd.nameOfContractor || "",
        fd.workLocationWing || "",
        fd.workLocationFloor || "",
        fd.workLocationFlat || fd.workLocation || "",
        "AGadmin", // Issuer
        fd.mobileNumber || "",
        p.current_assignee_name || "",
        fd.typeAndScopeOfWork || "",
        "", // Signature
        label
      ];
    });

    const ws = XLSX.utils.aoa_to_sheet([...header, ...rows]);

    if (!ws['!merges']) ws['!merges'] = [];
    ws['!merges'].push(
      { s: { r: 4, c: 5 }, e: { r: 4, c: 7 } },
      { s: { r: 4, c: 0 }, e: { r: 5, c: 0 } },
      { s: { r: 4, c: 1 }, e: { r: 5, c: 1 } },
      { s: { r: 4, c: 2 }, e: { r: 5, c: 2 } },
      { s: { r: 4, c: 3 }, e: { r: 5, c: 3 } },
      { s: { r: 4, c: 4 }, e: { r: 5, c: 4 } },
      { s: { r: 4, c: 8 }, e: { r: 5, c: 8 } },
      { s: { r: 4, c: 9 }, e: { r: 5, c: 9 } },
      { s: { r: 4, c: 10 }, e: { r: 5, c: 10 } },
      { s: { r: 4, c: 11 }, e: { r: 5, c: 11 } },
      { s: { r: 4, c: 12 }, e: { r: 5, c: 12 } },
      { s: { r: 4, c: 13 }, e: { r: 5, c: 13 } }
    );

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Permit Register");

    XLSX.writeFile(wb, "Permit_Register.xlsx");
  };

  const handleDownloadPDF = () => {
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "pt",
      format: "a4"
    });

    // Add format and date info header
    doc.setFontSize(8);
    doc.setTextColor(100);
    doc.text("Format No: ADL-OH&S- F036", 550, 25);
    doc.text("Issued Date: 1st September 25", 550, 35);
    doc.text("Revision No: -", 730, 25);
    doc.text("Revision Date: -", 730, 35);

    doc.setFontSize(16);
    doc.setTextColor(34, 197, 94); // Green
    doc.setFont("helvetica", "bold");
    doc.text("PERMIT REGISTER", 40, 45);

    // Columns structure matching xlsx header:
    const columns = [
      "Sr.No", 
      "Date of Issue", 
      "Type of Permit", 
      "Serial Number", 
      "Contractor", 
      "Location (Wing/Floor/Area)", 
      "Permit Issuer", 
      "Contact Number", 
      "Issuing Authority", 
      "Scope of Work", 
      "Status"
    ];

    const rows = items.map((p, index) => {
      const fd = p.form_data || {};
      const statusRaw = String(p.current_status || "").toLowerCase();
      let label = statusRaw;
      if (statusRaw.includes("active") && !statusRaw.includes("inactive")) label = "Active";
      else if (statusRaw.includes("inactive")) label = "Inactive";
      else if (statusRaw.includes("review")) label = "In Review";
      else if (statusRaw.includes("close") || statusRaw === "approved") label = "Closed";
      else if (statusRaw.includes("cancel")) label = "Cancelled";
      else label = label.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

      const wing = fd.workLocationWing || "";
      const floor = fd.workLocationFloor || "";
      const area = fd.workLocationFlat || fd.workLocation || "";
      const location = [wing, floor, area].filter(Boolean).join(" / ");

      return [
        index + 1,
        p.created_at ? new Date(p.created_at).toLocaleDateString() : "",
        p.form_data?.selectedPermit || p.template?.name || "PTW",
        p.id ? `PTW #${p.id}` : "",
        fd.nameOfContractor || "",
        location,
        "AGadmin",
        fd.mobileNumber || "",
        p.current_assignee_name || "",
        fd.typeAndScopeOfWork || "",
        label
      ];
    });

    doc.autoTable({
      head: [columns],
      body: rows,
      startY: 60,
      theme: "striped",
      styles: { fontSize: 8 },
      headStyles: { fillColor: [249, 115, 22] }, // orange-500
      columnStyles: {
        5: { cellWidth: 100 }, // Location
        9: { cellWidth: 100 }  // Scope of Work
      }
    });

    doc.save("Permit_Register.pdf");
  };

  const handleDownloadSinglePermit = async (permitId) => {
    try {
      const res = await downloadPermitPdf(permitId);
      downloadBlob(res.data, `Permit_To_Work_${permitId}.pdf`);
      showToast("PDF downloaded successfully", "success");
    } catch (err) {
      showToast("Failed to download PDF", "error");
    }
  };


  useEffect(() => {
    setProjectId(String(resolveActiveProjectId?.() || ""));
  }, []);

  const fetchPermits = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listPermits({ project_id: projectId || undefined });
      const data = res?.data;
      const serverItems = Array.isArray(data) ? data : data?.results || [];
      const localItems = JSON.parse(localStorage.getItem("localPermits") || "[]");
      setItems([...localItems, ...serverItems]);
    } catch (err) {
      showToast(err?.response?.data?.detail || "Failed to load permits", "error");
      const localItems = JSON.parse(localStorage.getItem("localPermits") || "[]");
      setItems(localItems);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchPermits();
  }, [fetchPermits]);

  const stats = useMemo(() => {
    let created = items.length;
    let closed = 0;
    let rejected = 0;
    let draft = 0;
    let inReview = 0;

    items.forEach((p) => {
      const s = String(p.current_status || "").toLowerCase().trim();
      if (s.includes("close") || s === "approved") {
        closed++;
      } else if (s === "rejected") {
        rejected++;
      } else if (s === "draft") {
        draft++;
      } else if (s.includes("review")) {
        inReview++;
      }
    });

    return { created, closed, rejected, draft, inReview };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return items.filter((row) => {
      const name = `ptw #${row.id}`.toLowerCase();
      const statusRaw = `${row.current_status || ""}`.toLowerCase();
      const statusText = statusRaw.replace(/_/g, " ");
      const stage = `${row.current_assignee_name || row.current_stage || "-"}`.toLowerCase();
      
      let matchesSearch = true;
      if (q) {
        matchesSearch = name.includes(q) || statusText.includes(q) || stage.includes(q);
      }
      
      let matchesStatus = true;
      if (statusFilter) {
        if (statusFilter === "active" && statusRaw.includes("active") && !statusRaw.includes("inactive")) matchesStatus = true;
        else if (statusFilter === "inactive" && statusRaw.includes("inactive")) matchesStatus = true;
        else if (statusFilter === "in review" && statusRaw.includes("review")) matchesStatus = true;
        else if (statusFilter === "close permit" && (statusRaw.includes("close") || statusRaw === "approved")) matchesStatus = true;
        else if (statusFilter === "cancelled permit" && statusRaw.includes("cancel")) matchesStatus = true;
        else if (statusFilter === "rejected" && statusRaw === "rejected") matchesStatus = true;
        else if (statusFilter === "draft" && statusRaw === "draft") matchesStatus = true;
        else matchesStatus = false;
      }
      
      return matchesSearch && matchesStatus;
    });
  }, [items, searchText, statusFilter]);

  const rejectedItems = useMemo(
    () => items.filter((r) => String(r.current_status).toLowerCase() === "rejected"),
    [items]
  );

  const openLogsForPermit = (row) => {
    setLogsPermitId(row.id);
    setRejectedOpen(false);
    setLogsOpen(true);
  };

  return (
    <div className="min-h-screen bg-muted/40 p-4 sm:p-6 md:p-8">
      <div className="mx-auto max-w-7xl rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/safety")}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              aria-label="Back"
            >
              <ArrowLeft className="h-6 w-6" />
            </button>
            <div>
              <h1 className="text-lg font-semibold text-foreground">
                Permit To Work Checklists
              </h1>
              <p className="text-sm text-muted-foreground">
                Create and manage Permit To Work checklists
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setLogsPermitId("");
                setLogsOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-md border bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
            >
              <History className="h-4 w-4" />
              Logs
            </button>
            {!isChecker && (
              <button
                type="button"
                onClick={() => setRejectedOpen(true)}
                className="relative inline-flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
              >
                <AlertTriangle className="h-4 w-4" />
                Rejected PTWs
                {rejectedItems.length > 0 && (
                  <span className="ml-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white">
                    {rejectedItems.length}
                  </span>
                )}
              </button>
            )}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDownloadDropdownOpen(!downloadDropdownOpen)}
                className="inline-flex items-center gap-2 rounded-md border bg-background px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
              >
                <Download className="h-4 w-4" />
                Download Register
              </button>
              {downloadDropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-md border border-border bg-white text-popover-foreground shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none z-50">
                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        handleDownloadPDF();
                        setDownloadDropdownOpen(false);
                      }}
                      className="flex w-full items-center px-4 py-2 text-left text-sm hover:bg-muted text-gray-700 hover:bg-gray-100 transition-colors"
                    >
                      PDF Format
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleDownloadXLSX();
                        setDownloadDropdownOpen(false);
                      }}
                      className="flex w-full items-center px-4 py-2 text-left text-sm hover:bg-muted text-gray-700 hover:bg-gray-100 transition-colors"
                    >
                      .xlsx Format
                    </button>
                  </div>
                </div>
              )}
            </div>
            {(!isChecker && (loggedInUsername.toLowerCase() === "agadmin" || userRole.toLowerCase().includes("admin"))) && (
              <button
                type="button"
                onClick={() => navigate("/safety/permit-to-work/create-template")}
                className="inline-flex items-center gap-2 rounded-md border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-100"
              >
                <Plus className="h-4 w-4" />
                Create New Permit
              </button>
            )}
            {!isChecker && (
              <button
                type="button"
                onClick={() => navigate("/safety/permit-to-work/create")}
                className="inline-flex items-center gap-2 rounded-md bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600"
              >
                <Plus className="h-4 w-4" />
                Create
              </button>
            )}
          </div>
        </div>

        {/* Stats Grid Dashboard */}
        <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
          <button 
            type="button"
            onClick={() => setStatusFilter("")}
            className={`flex flex-col text-left rounded-xl border p-4 transition-all hover:shadow-md outline-none focus:ring-2 focus:ring-blue-500/20 ${statusFilter === "" ? "border-blue-400 bg-blue-50/40 ring-2 ring-blue-500/10" : "border-border bg-background"}`}
          >
            <div className="flex w-full items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase">Permits Created</span>
              <FileText className="h-5 w-5 text-blue-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">{stats.created}</p>
          </button>
          
          <button 
            type="button"
            onClick={() => setStatusFilter("close permit")}
            className={`flex flex-col text-left rounded-xl border p-4 transition-all hover:shadow-md outline-none focus:ring-2 focus:ring-green-500/20 ${statusFilter === "close permit" ? "border-green-400 bg-green-50/40 ring-2 ring-green-500/10" : "border-border bg-background"}`}
          >
            <div className="flex w-full items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase">Permits Closed</span>
              <CheckCircle2 className="h-5 w-5 text-green-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">{stats.closed}</p>
          </button>
          
          <button 
            type="button"
            onClick={() => setStatusFilter("rejected")}
            className={`flex flex-col text-left rounded-xl border p-4 transition-all hover:shadow-md outline-none focus:ring-2 focus:ring-red-500/20 ${statusFilter === "rejected" ? "border-red-400 bg-red-50/40 ring-2 ring-red-500/10" : "border-border bg-background"}`}
          >
            <div className="flex w-full items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase">Permits Rejected</span>
              <AlertTriangle className="h-5 w-5 text-red-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">{stats.rejected}</p>
          </button>
          
          <button 
            type="button"
            onClick={() => setStatusFilter("draft")}
            className={`flex flex-col text-left rounded-xl border p-4 transition-all hover:shadow-md outline-none focus:ring-2 focus:ring-gray-500/20 ${statusFilter === "draft" ? "border-gray-400 bg-gray-50/40 ring-2 ring-gray-500/10" : "border-border bg-background"}`}
          >
            <div className="flex w-full items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase">Permit Drafts</span>
              <Inbox className="h-5 w-5 text-gray-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">{stats.draft}</p>
          </button>
          
          <button 
            type="button"
            onClick={() => setStatusFilter("in review")}
            className={`flex flex-col text-left rounded-xl border p-4 transition-all hover:shadow-md outline-none focus:ring-2 focus:ring-amber-500/20 ${statusFilter === "in review" ? "border-amber-400 bg-amber-50/40 ring-2 ring-amber-500/10" : "border-border bg-background"}`}
          >
            <div className="flex w-full items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase">In Review</span>
              <Clock className="h-5 w-5 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">{stats.inReview}</p>
          </button>
        </div>

        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search by name, assignee..."
              className="w-full rounded-md border bg-background py-2 pl-8 pr-3 text-sm outline-none focus:border-orange-400"
            />
          </div>
          {!isChecker && (
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm sm:w-48"
            >
              <option value={projectId || ""}>
                {projectId ? `Project ${projectId}` : "All projects"}
              </option>
            </select>
          )}
          {!isChecker && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm sm:w-48"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="in review">In Review</option>
              <option value="close permit">Close Permit</option>
              <option value="cancelled permit">Cancelled Permit</option>
              <option value="rejected">Rejected</option>
              <option value="draft">Draft</option>
            </select>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr className="border-b text-left text-xs font-semibold uppercase tracking-wide text-orange-600">
                <th className="px-3 py-3">SR NO.</th>
                <th className="px-3 py-3">Permit No.</th>
                <th className="px-3 py-3">Date</th>
                <th className="px-3 py-3">Type of Permit</th>
                <th className="px-3 py-3">Sub. Contractor</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Report</th>
                <th className="px-3 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-3 py-8 text-center text-sm text-muted-foreground">
                    Loading permits...
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-8 text-center text-sm text-muted-foreground">
                    <FileText className="mx-auto mb-2 h-8 w-8 opacity-50" />
                    No permits found.
                  </td>
                </tr>
              ) : (
                filteredItems.map((row, idx) => {
                  const fd = row.form_data || {};
                  const contractorName = fd.nameOfContractor || fd.contractor_name || "";
                  const displayContractor = contractorName === "Other" ? (fd.otherContractorName || "Other") : (contractorName || "-");

                  return (
                    <tr key={row.id} className="border-b text-sm">
                      <td className="px-3 py-3 text-muted-foreground">{idx + 1}</td>
                      <td className="px-3 py-3 font-medium text-foreground">PTW #{row.id}</td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {row.created_at ? new Date(row.created_at).toLocaleDateString() : "-"}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {row.form_data?.selectedPermit || row.template?.name || "PTW"}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {displayContractor}
                      </td>
                      <td className="px-3 py-3">
                        {formatStatusBadge(row.current_status)}
                      </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/safety/permit-to-work/view/${row.id}`)
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                          title="View"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadSinglePermit(row.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-green-200 bg-green-50 text-green-600 hover:bg-green-100 transition-colors"
                          title="Download PDF"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/safety/permit-to-work/create?permitId=${row.id}`)
                          }
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-orange-200 bg-orange-50 text-orange-600 hover:bg-orange-100 transition-colors"
                          title="Open/Edit"
                        >
                          <PencilLine className="h-4 w-4" />
                        </button>
                        {loggedInUsername === "AGadmin" && (
                          <button
                            type="button"
                            onClick={() => handleDeletePermit(row.id)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <LogsModal
        open={logsOpen}
        onClose={() => setLogsOpen(false)}
        projectId={projectId}
        items={items}
        initialPermitId={logsPermitId}
        onOpenPermit={(permitId) => {
          setLogsOpen(false);
          navigate(`/safety/permit-to-work/view/${permitId}`);
        }}
      />

      <RejectedModal
        open={rejectedOpen}
        onClose={() => setRejectedOpen(false)}
        rejectedItems={rejectedItems}
        onOpenPermit={(row) =>
          navigate(`/safety/permit-to-work/create?permitId=${row.id}`)
        }
        onViewLogs={openLogsForPermit}
        onRefresh={fetchPermits}
        refreshing={loading}
      />
    </div>
  );
}
