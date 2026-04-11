import { useState, useCallback, useEffect } from "react";
import {
  Plus,
  Trash2,
  FileText,
  ShieldCheck,
  ChevronDown,
  Eye,
  Download,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import { getProjectsForCurrentUser, getDmsBoxFileRegister, saveDmsBoxFileRegister } from "../../../api";
import { capitalCase } from "../Transmittal/stringCase";

function newRowId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `row-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function makeEmptyRow() {
  return {
    id: newRowId(),
    fileName: "",
    fileNo: "",
    volumes: [{ volume: "" }],
    remarks: "",
    attachments: [],
  };
}

function fromApiRow(r) {
  const vols = Array.isArray(r.volumes) && r.volumes.length > 0
    ? r.volumes.map((v) => ({
        volume: typeof v === "string" ? v : String(v?.volume ?? ""),
      }))
    : [{ volume: "" }];
  return {
    id: r.id || newRowId(),
    fileName: String(r.file_name ?? ""),
    fileNo: String(r.file_no ?? ""),
    remarks: String(r.remarks ?? ""),
    volumes: vols,
    attachments: Array.isArray(r.attachments) ? r.attachments : [],
  };
}

function toApiRow(r, idx) {
  return {
    id: r.id,
    sort_order: idx,
    file_name: r.fileName ?? "",
    file_no: r.fileNo ?? "",
    remarks: r.remarks ?? "",
    volumes: (r.volumes || []).map((v) => v.volume ?? ""),
  };
}

function primaryAttachment(row) {
  const list = row.attachments || [];
  return list.length > 0 ? list[0] : null;
}

/**
 * Box file master list: server-backed when folder + project are set.
 */
export default function BoxFileRegister({ folderId }) {
  const [activeTab, setActiveTab] = useState("quality");
  const [selectedProject, setSelectedProject] = useState("");
  const [projectOptions, setProjectOptions] = useState([]);
  const [qualityRows, setQualityRows] = useState(() => [makeEmptyRow()]);
  const [hseRows, setHseRows] = useState(() => [makeEmptyRow()]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const projRes = await getProjectsForCurrentUser();
        const projectsRaw = Array.isArray(projRes.data) ? projRes.data : projRes.data?.results ?? [];
        const opts = projectsRaw
          .filter((p) => p?.id != null)
          .map((p) => ({
            id: String(p.id),
            name: p.name || p.project_name || `Project ${p.id}`,
          }));
        if (!cancelled) {
          setProjectOptions(opts);
          setSelectedProject((prev) => prev || opts[0]?.id || "");
        }
      } catch {
        if (!cancelled) setProjectOptions([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!folderId || !selectedProject) {
      setQualityRows([makeEmptyRow()]);
      setHseRows([makeEmptyRow()]);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await getDmsBoxFileRegister({
          folder: folderId,
          project_id: selectedProject,
        });
        const q = res?.data?.quality_rows;
        const h = res?.data?.hse_rows;
        if (cancelled) return;
        setQualityRows(
          Array.isArray(q) && q.length > 0 ? q.map(fromApiRow) : [makeEmptyRow()]
        );
        setHseRows(Array.isArray(h) && h.length > 0 ? h.map(fromApiRow) : [makeEmptyRow()]);
      } catch {
        if (!cancelled) {
          setQualityRows([makeEmptyRow()]);
          setHseRows([makeEmptyRow()]);
          toast.error(capitalCase("could not load box file register"));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [folderId, selectedProject]);

  const rows = activeTab === "quality" ? qualityRows : hseRows;
  const setRows = activeTab === "quality" ? setQualityRows : setHseRows;

  const handleSave = async () => {
    if (!folderId || !selectedProject) {
      toast.error(capitalCase("select a project first"));
      return;
    }
    setSaving(true);
    try {
      const res = await saveDmsBoxFileRegister({
        folder: folderId,
        project_id: selectedProject,
        quality_rows: qualityRows.map(toApiRow),
        hse_rows: hseRows.map(toApiRow),
      });
      const q = res?.data?.quality_rows;
      const h = res?.data?.hse_rows;
      if (Array.isArray(q) && q.length > 0) setQualityRows(q.map(fromApiRow));
      else setQualityRows([makeEmptyRow()]);
      if (Array.isArray(h) && h.length > 0) setHseRows(h.map(fromApiRow));
      else setHseRows([makeEmptyRow()]);
      toast.success(capitalCase("saved"));
    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        (typeof err?.response?.data === "object"
          ? Object.values(err.response.data).flat().filter(Boolean).join(" ")
          : null) ||
        err?.message ||
        "Save failed";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const updateRow = useCallback(
    (id, field, value) => {
      setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
    },
    [setRows]
  );

  const updateVolume = useCallback(
    (rowId, volIdx, value) => {
      setRows((prev) =>
        prev.map((r) =>
          r.id === rowId
            ? {
                ...r,
                volumes: r.volumes.map((v, i) => (i === volIdx ? { volume: value } : v)),
              }
            : r
        )
      );
    },
    [setRows]
  );

  const addVolume = useCallback(
    (rowId) => {
      setRows((prev) =>
        prev.map((r) =>
          r.id === rowId
            ? {
                ...r,
                volumes: [...r.volumes, { volume: "" }],
              }
            : r
        )
      );
    },
    [setRows]
  );

  const removeVolume = useCallback(
    (rowId, volIdx) => {
      setRows((prev) =>
        prev.map((r) =>
          r.id === rowId && r.volumes.length > 1
            ? { ...r, volumes: r.volumes.filter((_, i) => i !== volIdx) }
            : r
        )
      );
    },
    [setRows]
  );

  const addRow = useCallback(() => {
    setRows((prev) => [...prev, makeEmptyRow()]);
  }, [setRows]);

  const deleteRow = useCallback(
    (id) => {
      setRows((prev) => {
        if (prev.length <= 1) return prev;
        return prev.filter((r) => r.id !== id);
      });
    },
    [setRows]
  );

  const handleViewAttachment = (row) => {
    const att = primaryAttachment(row);
    const url = att?.file_url;
    if (!url) {
      toast(capitalCase("no attachment on this row yet"));
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleDownloadAttachment = (row) => {
    const att = primaryAttachment(row);
    const url = att?.file_url;
    if (!url) {
      toast(capitalCase("no attachment on this row yet"));
      return;
    }
    const name = att.original_filename || "attachment";
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.rel = "noopener noreferrer";
    a.target = "_blank";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const tabLabel = activeTab === "quality" ? "Quality" : "HSE";

  return (
    <div className="bg-card rounded-xl border border-border shadow-sm mb-8 relative">
      {saving ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-card/70 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin mr-2" aria-hidden />
          {capitalCase("saving")}…
        </div>
      ) : null}
      <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-border">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center shrink-0">
              <FileText className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-foreground">Box File Master List</h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Rows are saved per project. Use Save after editing.
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <label className="text-xs font-semibold uppercase tracking-wide text-primary shrink-0">
              {capitalCase("project")}
            </label>
            <div className="relative min-w-[200px]">
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                disabled={loading}
                className="h-9 w-full rounded-md border border-input bg-card pl-3 pr-8 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring appearance-none cursor-pointer disabled:opacity-50"
              >
                <option value="">{capitalCase("select project")}</option>
                {projectOptions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            </div>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || loading || !folderId || !selectedProject}
              className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-50"
            >
              {capitalCase("save")}
            </button>
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-6 pt-4">
        <p className="text-xs text-muted-foreground mb-3">
          {capitalCase("register")}: choose Quality or HSE — each has its own rows.
        </p>
        <div className="flex gap-1 mb-4">
          {[
            { key: "quality", label: "Quality register", Icon: FileText },
            { key: "hse", label: "HSE register", Icon: ShieldCheck },
          ].map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-t-lg text-sm font-semibold transition-colors ${
                activeTab === key
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground hover:bg-table-row-hover"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 sm:px-6 pb-6">
        {loading ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            <Loader2 className="h-5 w-5 inline-block animate-spin mr-2 align-middle" aria-hidden />
            {capitalCase("loading")}…
          </p>
        ) : (
          <div className="rounded-lg border border-border overflow-hidden bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-primary">
                    <th className="px-3 py-3 text-left font-semibold text-primary w-16">S.No</th>
                    <th className="px-3 py-3 text-left font-semibold text-primary min-w-[250px]">
                      Name of File
                    </th>
                    <th className="px-3 py-3 text-left font-semibold text-primary w-24">File No</th>
                    <th className="px-3 py-3 text-left font-semibold text-primary min-w-[160px]">Volume</th>
                    <th className="px-3 py-3 text-left font-semibold text-primary min-w-[200px]">Remarks</th>
                    <th className="px-3 py-3 text-center font-semibold text-primary min-w-[140px]">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, rowIdx) => (
                    <tr
                      key={row.id}
                      className={`border-t border-border transition-colors hover:bg-table-row-hover ${
                        rowIdx % 2 === 0 ? "bg-card" : "bg-table-row-even"
                      }`}
                    >
                      <td className="px-3 py-2 align-top">
                        <span className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-primary/10 text-primary font-semibold text-xs">
                          {rowIdx + 1}
                        </span>
                      </td>
                      <td className="px-3 py-2 align-top">
                        <input
                          type="text"
                          value={row.fileName}
                          onChange={(e) => updateRow(row.id, "fileName", e.target.value)}
                          className="w-full h-9 rounded-md border border-input bg-background px-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                          placeholder={capitalCase("name of file")}
                        />
                      </td>
                      <td className="px-3 py-2 align-top">
                        <input
                          type="text"
                          value={row.fileNo}
                          onChange={(e) => updateRow(row.id, "fileNo", e.target.value)}
                          className="w-full h-9 rounded-md border border-input bg-background px-2.5 text-sm text-foreground text-center focus:outline-none focus:ring-2 focus:ring-ring"
                          placeholder="—"
                        />
                      </td>
                      <td className="px-3 py-2 align-top">
                        <div className="space-y-1.5">
                          {row.volumes.map((vol, vIdx) => (
                            <div key={vIdx} className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={vol.volume}
                                onChange={(e) => updateVolume(row.id, vIdx, e.target.value)}
                                className="w-16 h-8 rounded border border-input bg-background px-2 text-sm text-foreground text-center focus:outline-none focus:ring-2 focus:ring-ring"
                                placeholder="—"
                              />
                              {row.volumes.length > 1 ? (
                                <button
                                  type="button"
                                  onClick={() => removeVolume(row.id, vIdx)}
                                  className="h-6 w-6 rounded flex items-center justify-center text-destructive hover:bg-destructive/10 transition-colors"
                                  title="Remove volume"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              ) : null}
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() => addVolume(row.id)}
                            className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 font-medium transition-colors"
                          >
                            <Plus className="h-3 w-3" /> Add Vol
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-2 align-top">
                        <textarea
                          value={row.remarks}
                          onChange={(e) => updateRow(row.id, "remarks", e.target.value)}
                          placeholder={capitalCase("remarks")}
                          rows={3}
                          className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y min-h-[60px]"
                        />
                      </td>
                      <td className="px-2 py-2 align-top">
                        <div className="flex flex-col items-center gap-1.5">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleViewAttachment(row)}
                              className="h-8 w-8 rounded-md flex items-center justify-center text-primary border border-primary/30 hover:bg-primary/10 transition-colors"
                              title={capitalCase("view")}
                              aria-label={capitalCase("view")}
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadAttachment(row)}
                              className="h-8 w-8 rounded-md flex items-center justify-center text-primary border border-primary/30 hover:bg-primary/10 transition-colors"
                              title={capitalCase("download")}
                              aria-label={capitalCase("download")}
                            >
                              <Download className="h-4 w-4" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => deleteRow(row.id)}
                            disabled={rows.length <= 1}
                            className="h-8 w-8 rounded-md flex items-center justify-center text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                            title={rows.length <= 1 ? "At least one row required" : "Delete row"}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-border px-4 py-3 bg-muted/50">
              <button
                type="button"
                onClick={addRow}
                disabled={!selectedProject}
                className="flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                <Plus className="h-4 w-4" /> {capitalCase("add new entry")}
              </button>
            </div>
          </div>
        )}

        <p className="text-xs text-muted-foreground mt-3">
          {tabLabel} · {rows.length} {rows.length === 1 ? "row" : "rows"} · View/Download use the first attachment when
          present (upload API is available for later UI wiring).
        </p>
      </div>
    </div>
  );
}
