import { useState, useCallback, useEffect } from "react";
import { Plus, Trash2, FileText, ShieldCheck, ChevronDown } from "lucide-react";
import { getProjectsForCurrentUser } from "../../../api";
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
  };
}

function storageKey(folderId) {
  return folderId ? `konstruct-dms-box-file-register-${folderId}` : null;
}

function loadStoredState(key) {
  if (!key || typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const normRows = (arr) => {
      if (!Array.isArray(arr) || arr.length === 0) return [makeEmptyRow()];
      return arr.map((r) => ({
        id: r.id || newRowId(),
        fileName: String(r.fileName ?? ""),
        fileNo: String(r.fileNo ?? ""),
        volumes:
          Array.isArray(r.volumes) && r.volumes.length > 0
            ? r.volumes.map((v) => ({ volume: String(v?.volume ?? "") }))
            : [{ volume: "" }],
        remarks: String(r.remarks ?? ""),
      }));
    };
    return {
      qualityRows: normRows(parsed.qualityRows),
      hseRows: normRows(parsed.hseRows),
    };
  } catch {
    return null;
  }
}

function persistState(key, qualityRows, hseRows) {
  if (!key || typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(
      key,
      JSON.stringify({
        qualityRows: qualityRows.map(({ id, fileName, fileNo, volumes, remarks }) => ({
          id,
          fileName,
          fileNo,
          volumes,
          remarks,
        })),
        hseRows: hseRows.map(({ id, fileName, fileNo, volumes, remarks }) => ({
          id,
          fileName,
          fileNo,
          volumes,
          remarks,
        })),
      })
    );
  } catch {
    /* ignore quota / private mode */
  }
}

/**
 * Manual box-file master list: Quality vs HSE registers, one empty row by default.
 * Optional `folderId` scopes localStorage draft per DMS folder.
 */
export default function BoxFileRegister({ folderId }) {
  const persistKey = storageKey(folderId);
  const [activeTab, setActiveTab] = useState("quality");
  const [selectedProject, setSelectedProject] = useState("");
  const [projectOptions, setProjectOptions] = useState([]);

  const [qualityRows, setQualityRows] = useState(() => {
    const s = loadStoredState(persistKey);
    return s?.qualityRows ?? [makeEmptyRow()];
  });
  const [hseRows, setHseRows] = useState(() => {
    const s = loadStoredState(persistKey);
    return s?.hseRows ?? [makeEmptyRow()];
  });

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
    if (!persistKey) return;
    const s = loadStoredState(persistKey);
    if (s) {
      setQualityRows(s.qualityRows);
      setHseRows(s.hseRows);
    } else {
      setQualityRows([makeEmptyRow()]);
      setHseRows([makeEmptyRow()]);
    }
  }, [persistKey]);

  useEffect(() => {
    if (!persistKey) return;
    persistState(persistKey, qualityRows, hseRows);
  }, [persistKey, qualityRows, hseRows]);

  const rows = activeTab === "quality" ? qualityRows : hseRows;
  const setRows = activeTab === "quality" ? setQualityRows : setHseRows;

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

  const tabLabel = activeTab === "quality" ? "Quality" : "HSE";

  return (
    <div className="bg-card rounded-xl border border-border shadow-sm mb-8">
      <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-border">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center shrink-0">
              <FileText className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-semibold text-foreground">Box File Master List</h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Add rows manually for file tracking. Switch between the two registers below.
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
                className="h-9 w-full rounded-md border border-input bg-card pl-3 pr-8 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring appearance-none cursor-pointer"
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
                  <th className="px-3 py-3 text-center font-semibold text-primary w-16">Action</th>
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
                    <td className="px-3 py-2 align-top text-center">
                      <button
                        type="button"
                        onClick={() => deleteRow(row.id)}
                        disabled={rows.length <= 1}
                        className="h-8 w-8 rounded-md flex items-center justify-center text-destructive hover:bg-destructive/10 transition-colors mx-auto disabled:opacity-40 disabled:pointer-events-none"
                        title={rows.length <= 1 ? "At least one row required" : "Delete row"}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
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
              className="flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              <Plus className="h-4 w-4" /> {capitalCase("add new entry")}
            </button>
          </div>
        </div>

        <p className="text-xs text-muted-foreground mt-3">
          {tabLabel} · {rows.length} {rows.length === 1 ? "row" : "rows"} · S.No follows row order
        </p>
      </div>
    </div>
  );
}
