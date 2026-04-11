import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Search } from "lucide-react";

import { listPermits, resolveActiveProjectId } from "../../../../api";
import { showToast } from "../../../../utils/toast";

export default function PermitToWorkDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [projectId, setProjectId] = useState("");
  const [searchText, setSearchText] = useState("");

  useEffect(() => {
    setProjectId(String(resolveActiveProjectId?.() || ""));
  }, []);

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      try {
        const res = await listPermits({
          project_id: projectId || undefined,
          assigned_to_me: true,
        });
        const data = res?.data;
        setItems(Array.isArray(data) ? data : data?.results || []);
      } catch (err) {
        showToast(err?.response?.data?.detail || "Failed to load permits", "error");
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [projectId]);

  const filteredItems = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return items;
    return items.filter((row) => {
      const name = `PTW #${row.id} ${row.type_label || row.permit_type || ""}`.toLowerCase();
      const assignee = `${row.current_assignee_name || ""} ${row.current_assignee_role || ""}`.toLowerCase();
      const status = `${row.current_status || ""}`.toLowerCase();
      return name.includes(q) || assignee.includes(q) || status.includes(q);
    });
  }, [items]);

  return (
    <div className="min-h-screen bg-muted/40 p-4 sm:p-6 md:p-8">
      <div className="mx-auto max-w-7xl rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-lg font-semibold text-foreground">Permit To Work Checklists</h1>
            <p className="text-sm text-muted-foreground">
              Create and manage Permit To Work checklists
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/safety/permit-to-work/create")}
            className="inline-flex items-center gap-2 self-start rounded-md bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600"
          >
            <Plus className="h-4 w-4" />
            Create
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
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="w-full rounded-md border bg-background px-3 py-2 text-sm sm:w-48"
          >
            <option value={projectId || ""}>{projectId ? `Project ${projectId}` : "All projects"}</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead>
              <tr className="border-b text-left text-xs font-semibold uppercase tracking-wide text-orange-600">
                <th className="px-3 py-3">SR NO.</th>
                <th className="px-3 py-3">Name</th>
                <th className="px-3 py-3">Current Assignee</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Report</th>
                <th className="px-3 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-3 py-8 text-center text-sm text-muted-foreground">
                    Loading permits...
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-8 text-center text-sm text-muted-foreground">
                    No permits found.
                  </td>
                </tr>
              ) : (
                filteredItems.map((row, idx) => (
                  <tr key={row.id} className="border-b text-sm">
                    <td className="px-3 py-3 text-muted-foreground">{idx + 1}</td>
                    <td className="px-3 py-3 font-medium text-foreground">
                      PTW #{row.id} · {row.type_label || row.permit_type}
                    </td>
                    <td className="px-3 py-3 text-foreground">
                      {row.current_assignee_name || row.current_assignee_role || "-"}
                    </td>
                    <td className="px-3 py-3">
                      <span className="rounded-full border px-2 py-0.5 text-xs capitalize">
                        {(row.progress_status || row.current_status || "-").replaceAll("_", " ")}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">
                      {row.current_status === "approved" || row.current_status === "completed" ? "Available" : "-"}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => navigate(`/safety/permit-to-work/create?permitId=${row.id}`)}
                        className="rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted"
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
