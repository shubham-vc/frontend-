import { useEffect, useMemo, useState } from "react";
import { getRootFolders, getFolderDetail, getProjectsForCurrentUser } from "../../../api";
import { capitalCase, safeCapitalCaseName } from "./stringCase";

/** First letter of each word, uppercased (e.g. "Horizon Industrial Park" -> "HIP"). */
export function initialsFromProjectName(name) {
  if (!name || !String(name).trim()) return "PRJ";
  return String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
    .join("");
}

/** e.g. "Horizon Industrial Park" + id 989 -> "HIP-989" */
export function buildProjectNoFromNameAndId(name, id) {
  const prefix = initialsFromProjectName(name);
  if (id == null || id === "") return prefix;
  return `${prefix}-${id}`;
}

const NONE_VALUE = "__none__";
const selectCls =
  "mt-1 w-full h-8 text-xs rounded-sm border border-gray-200 bg-white px-2 py-1 focus:outline-none focus:ring-2 focus:ring-primary";

export default function TransmittalHeader({
  formData,
  onProjectNameChange,
  onBlockNoChange,
  onWorkOrderChange,
  blockNoOptions,
  onLocationChange,
}) {
  const [workOrderOptions, setWorkOrderOptions] = useState([]);
  const [loadingWorkOrders, setLoadingWorkOrders] = useState(false);
  const [apiProjects, setApiProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(false);


  useEffect(() => {
    const hasExactLocation =
      formData?.location &&
      formData.location !== "Location unavailable";

    if (hasExactLocation) return;
    if (!("geolocation" in navigator)) return;

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`
          );

          const data = await res.json();
          const addr = data.address || {};

          const locationStr = [
            addr.road || addr.pedestrian || addr.footway || addr.residential || "",
            addr.suburb || addr.neighbourhood || addr.village || addr.town || "",
            addr.city || addr.state_district || "",
            addr.state || "",
          ]
            .filter(Boolean)
            .join(", ");

          onLocationChange?.(
            locationStr || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
          );
        } catch {
          onLocationChange?.(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        }
      },
      () => {
        onLocationChange?.("Location unavailable");
      }
    );
  }, [formData?.location, onLocationChange]);



  const normalizedProjects = useMemo(
    () =>
      (apiProjects || [])
        .filter((p) => p?.id != null && p.id !== "")
        .map((p) => {
          const name = p.name || p.project_name || "";
          const id = p.id;
          return {
            id: String(id),
            name,
            projectNo: buildProjectNoFromNameAndId(name, id),
            raw: p,
          };
        }),
    [apiProjects]
  );

  /** Current selection id for dropdown (syncs with form when possible). */
  const projectSelectValue = useMemo(() => {
    if (!normalizedProjects.length) return NONE_VALUE;
    const byName = normalizedProjects.find((p) => p.name === formData.projectName);
    if (byName) return byName.id;
    const byNo = normalizedProjects.find((p) => p.projectNo === formData.projectNo);
    if (byNo) return byNo.id;
    return NONE_VALUE;
  }, [normalizedProjects, formData.projectName, formData.projectNo]);

  const handleProjectSelect = (val) => {
    if (val === NONE_VALUE) {
      onProjectNameChange?.("", "");
      return;
    }
    const project = normalizedProjects.find((p) => p.id === val);
    if (project) onProjectNameChange?.(project.name, project.projectNo);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingProjects(true);
      try {
        const res = await getProjectsForCurrentUser();
        const raw = res?.data;
        const list = Array.isArray(raw) ? raw : raw?.results ?? [];
        if (active) setApiProjects(list);
      } catch {
        if (active) setApiProjects([]);
      } finally {
        if (active) setLoadingProjects(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const stripExt = (filename = "") => filename.replace(/\.[^/.]+$/, "").trim();
    const findByName = (nodes, name) =>
      (nodes || []).find((n) => String(n?.name || "").toLowerCase() === String(name).toLowerCase());

    const loadWorkOrders = async () => {
      setLoadingWorkOrders(true);
      try {
        const rootsRes = await getRootFolders();
        const roots = Array.isArray(rootsRes.data) ? rootsRes.data : [];
        const references = findByName(roots, "References");
        if (!references?.id) {
          if (active) setWorkOrderOptions([]);
          return;
        }

        const referencesRes = await getFolderDetail(references.id);
        const refChildren = referencesRes?.data?.children || [];
        const workOrderFolder = findByName(refChildren, "Work Order");
        if (!workOrderFolder?.id) {
          if (active) setWorkOrderOptions([]);
          return;
        }

        const workOrderRes = await getFolderDetail(workOrderFolder.id);
        const files = Array.isArray(workOrderRes?.data?.files) ? workOrderRes.data.files : [];

        const names = Array.from(
          new Set(
            files
              .map((f) => stripExt(f?.name || ""))
              .filter(Boolean)
          )
        ).sort((a, b) => a.localeCompare(b));

        if (active) setWorkOrderOptions(names);
      } catch (err) {
        if (active) setWorkOrderOptions([]);
      } finally {
        if (active) setLoadingWorkOrders(false);
      }
    };

    loadWorkOrders();
    return () => {
      active = false;
    };
  }, []);

  const workOrderSelectValue = useMemo(() => formData.workOrderNo || NONE_VALUE, [formData.workOrderNo]);
  const workOrderSelectOptions = useMemo(() => {
    const base = workOrderOptions || [];
    if (formData.workOrderNo && !base.includes(formData.workOrderNo)) {
      return [formData.workOrderNo, ...base];
    }
    return base;
  }, [workOrderOptions, formData.workOrderNo]);

  return (
    <div className="bg-gray-50 rounded-sm border border-gray-200 p-6">
      <h2 className="text-[12px] uppercase tracking-wider font-bold text-gray-500 mb-4">
        {capitalCase("project information")}
      </h2>
      {/* Row 1: Transmittal Ref. No + Date */}
      <div className="grid grid-cols-3 gap-x-8 gap-y-3">
        <div className="min-w-0">
          <span className="text-[10px] uppercase tracking-wider font-bold text-gray-500 block">
            {capitalCase("transmittal ref no")}
          </span>
          <span className="text-sm font-medium text-foreground tabular-nums break-words">{formData.transmittalRefNo}</span>
        </div>
        <div className="min-w-0">
          <span className="text-[10px] uppercase tracking-wider font-bold text-gray-500 block">{capitalCase("date")}</span>
          <span className="text-sm font-medium text-foreground tabular-nums break-words">{formData.date}</span>
        </div>
      </div>

      {/* Row 2: Project Name + Block No */}
      <div className="grid grid-cols-3 gap-x-8 gap-y-3 mt-3">
        <div className="min-w-0">
          <span className="text-[10px] uppercase tracking-wider font-bold text-gray-500 block">
            {capitalCase("project name")}
          </span>
          {onProjectNameChange ? (
            <select
              className={`${selectCls} max-w-[260px]`}
              value={projectSelectValue}
              onChange={(e) => handleProjectSelect(e.target.value)}
              disabled={loadingProjects}
            >
              <option value={NONE_VALUE}>
                {loadingProjects ? `${capitalCase("loading projects")}...` : capitalCase("select project")}
              </option>
              {normalizedProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {safeCapitalCaseName(p.name) || `Project #${p.id}`}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-sm font-medium text-foreground tabular-nums break-words">{formData.projectName || "-"}</span>
          )}
        </div>
        <div className="min-w-0">
          <span className="text-[10px] uppercase tracking-wider font-bold text-gray-500 block">
            {capitalCase("block name")}
          </span>
          {onBlockNoChange ? (
            <input
              type="text"
              className={`${selectCls} max-w-[260px]`}
              value={formData.blockNo || ""}
              onChange={(e) => onBlockNoChange(e.target.value)}
              placeholder="Enter block name"
            />
          ) : (
            <span className="text-sm font-medium text-foreground tabular-nums break-words">
              {safeCapitalCaseName(formData.blockNo) || "—"}
            </span>
          )}
        </div>
      </div>

      {/* Row 3: Location + Project No + Work Order # */}
      <div className="grid grid-cols-3 gap-x-8 gap-y-3 mt-3">
        <div className="min-w-0">
          <span className="text-[10px] uppercase tracking-wider font-bold text-gray-500 block">
            {capitalCase("location")}
          </span>
          <input
            type="text"
            value={formData.location || ""}
            readOnly={Boolean(formData.location && formData.location !== "Location unavailable")}
            placeholder="Fetching current location..."
            className="mt-1 h-9 w-full rounded-md border border-gray-200 bg-gray-50 px-3 text-sm text-gray-700 focus:outline-none"
          />

        </div>
        <div className="min-w-0">
          <span className="text-[10px] uppercase tracking-wider font-bold text-gray-500 block">
            {capitalCase("project no")}
          </span>
          <span className="text-sm font-medium text-foreground tabular-nums break-words">{formData.projectNo || "-"}</span>
        </div>
        <div className="min-w-0">
          <span className="text-[10px] uppercase tracking-wider font-bold text-gray-500 block">
            {`${capitalCase("work order")} #`}
          </span>
          {onWorkOrderChange ? (
            <select
              className={`${selectCls} max-w-[260px]`}
              value={workOrderSelectValue}
              onChange={(e) => onWorkOrderChange(e.target.value === NONE_VALUE ? "" : e.target.value)}
              disabled={loadingWorkOrders}
            >
              <option value={NONE_VALUE}>
                {loadingWorkOrders
                  ? `${capitalCase("loading work orders")}...`
                  : capitalCase("select work order")}
              </option>
              {workOrderSelectOptions.map((wo) => (
                <option key={wo} value={wo}>
                  {safeCapitalCaseName(wo)}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-sm font-medium text-foreground tabular-nums break-words">
              {formData.workOrderNo || "—"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
