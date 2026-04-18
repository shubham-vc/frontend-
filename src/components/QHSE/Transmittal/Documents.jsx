import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { Routes, Route, useNavigate, useSearchParams } from "react-router-dom";
import { Folder, Plus, X, FileText, ChevronRight, FolderOpen, Clock, Upload as UploadIcon } from "lucide-react";
import CreateDocument from "./CreateDocument";
import MinimumManpowerRegisterTable from "../Resources/MMR/MinimumManpowerRegisterTable";
import QCAssetsRegisterTable from "../Resources/QcAssets/QCAssetsRegisterTable";
// import CommunicationMatrixRegisterTable from "../Resources/CommunicationMatrix/CommunicationMatrixRegisterTable";
import { takePendingAdd } from "./transmittalStorage";
import toast from "react-hot-toast";
import {
  getRootFolders,
  getFolderDetail,
  createFolder,
  listDmsDocuments,
  createDmsDocument,
  uploadDmsFile,
  getDmsFile,
  listDmsDrafts,
  getProjectsForCurrentUser,
  getSessionOrgId,
  getDmsMinimumManpowerRegister,
  getDmsQcAssetsRegister,
  saveDmsMinimumManpowerRegister,
  saveDmsQcAssetsRegister,
  getDmsCommunicationMatrix,
  getDmsEscalationMatrix,
  normalizeDmsMmrDeployment,
} from "../../../api";
import { capitalCase, safeCapitalCaseName } from "./stringCase";
import CommunicationMatrixRegisterTable from "../OrganizationChart/CommunicationMatrixRegisterTable";
import EscalationMatrix from "../OrganizationChart/EscalationMatrix";
import MomFolderView from "../ConstructionPrograms/MomFolderView";
import BoxFileRegister from "../BoxFile/BoxFileRegister";
import MIRForm from "../MIR/MaterialInspectionRequest/MIR";
import EquipmentInspectionReport from "../MIR/MaterialInspectionRequest/EquipmentInspectionReport";
import WorkInspectionRequest from "../WIR/WorkInspectionRequest";
import AreaClearanceForm from "../WIR/AreaClearanceForm";
import PVE from "../PeriodicVendorEvaluation/PVE";
import RFI from "../RequestForInformation/RFI";
import ContactDirectory from "../ContactDirectory/ContactDirectory";
import InternalNCR from "../NCR/InternalNCR";

const RESOURCES_ROOT_NAME = "Resources";
const RESOURCES_DEFAULT_SUBFOLDERS = ["Minimum Manpower", "QC Assets"];
const CONSTRUCTION_PROGRAMS_ROOT_NAMES = ["Construction Programs", "Construction Programmes"];
const MOM_SUBFOLDER_NAME = "MOM (Minutes of Meeting)";

function newRegisterClientKey(prefix) {
  const uuid = window.crypto?.randomUUID?.();
  if (uuid) return `${prefix}-${uuid}`;
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function mapMinimumManpowerRowFromApi(r) {
  const dep = String(r.deployment ?? "").trim().toUpperCase().slice(0, 1);
  const isCustom = Boolean(r.is_custom) || r.template_id == null;
  return {
    ...r,
    is_custom: isCustom,
    deployment: ["B", "P", "S"].includes(dep) ? dep : "",
    actual_deployment: r.actual_deployment != null ? String(r.actual_deployment) : "",
  };
}

function mapQcRowFromApi(r) {
  const isCustom = Boolean(r.is_custom) || r.template_id == null;
  return { ...r, is_custom: isCustom };
}

function emptyMmrCustomRow() {
  return {
    template_id: null,
    entry_id: null,
    is_custom: true,
    serial_no: null,
    position: "",
    min_experience_years: "",
    required_number: "",
    actual_deployment: "",
    deployment: "",
    remark: "",
    clientKey: newRegisterClientKey("mmr"),
  };
}

function emptyQcCustomRow() {
  return {
    template_id: null,
    entry_id: null,
    is_custom: true,
    serial_no: null,
    description: "",
    minimum_number: "",
    actual_count: null,
    remark: "",
    clientKey: newRegisterClientKey("qc"),
  };
}

/** Single-flight guard so React Strict Mode / parallel loads cannot create duplicate “Resources” roots. */
let resourcesFolderEnsurePromise = null;
let constructionProgramsFolderEnsurePromise = null;

async function ensureDefaultResourcesFolders(handleApiError) {
  if (resourcesFolderEnsurePromise) return resourcesFolderEnsurePromise;

  resourcesFolderEnsurePromise = (async () => {
    try {
      const rootsRes = await getRootFolders();
      const roots = Array.isArray(rootsRes.data) ? rootsRes.data : [];
      const byName = (list, name) =>
        list.find((item) => String(item?.name || "").toLowerCase() === String(name).toLowerCase());

      let resourcesNode = byName(roots, RESOURCES_ROOT_NAME);

      if (!resourcesNode?.id) {
        await createFolder({ name: RESOURCES_ROOT_NAME, parent: null, folder_kind: "generic" });
        const again = await getRootFolders();
        const roots2 = Array.isArray(again.data) ? again.data : [];
        resourcesNode = byName(roots2, RESOURCES_ROOT_NAME);
      }

      const rid = resourcesNode?.id;
      if (rid == null) return;

      const detailRes = await getFolderDetail(rid);
      const detail = detailRes?.data;
      const children = Array.isArray(detail?.children) ? detail.children : [];
      const have = new Set(children.map((c) => String(c?.name || "").toLowerCase()));

      for (const sub of RESOURCES_DEFAULT_SUBFOLDERS) {
        const subKey = sub.toLowerCase();
        if (!have.has(subKey)) {
          await createFolder({
            name: sub,
            parent: rid,
            folder_kind: subKey === "minimum manpower" ? "minimum_manpower" : "qc_assets",
          });
          have.add(subKey);
        }
      }
    } catch (err) {
      handleApiError(err, "ensure default Resources folders");
    } finally {
      resourcesFolderEnsurePromise = null;
    }
  })();

  return resourcesFolderEnsurePromise;
}

async function ensureDefaultConstructionProgramsFolders(handleApiError) {
  if (constructionProgramsFolderEnsurePromise) return constructionProgramsFolderEnsurePromise;

  constructionProgramsFolderEnsurePromise = (async () => {
    try {
      const rootsRes = await getRootFolders();
      const roots = Array.isArray(rootsRes.data) ? rootsRes.data : [];
      const byNameLoose = (list, name) =>
        list.find((item) => String(item?.name || "").toLowerCase() === String(name).toLowerCase());

      let cpNode = null;
      for (const nm of CONSTRUCTION_PROGRAMS_ROOT_NAMES) {
        cpNode = byNameLoose(roots, nm);
        if (cpNode?.id) break;
      }
      if (!cpNode?.id) return;

      const detailRes = await getFolderDetail(cpNode.id);
      const detail = detailRes?.data;
      const children = Array.isArray(detail?.children) ? detail.children : [];
      const have = new Set(
        children.map((c) => String(c?.name || "").toLowerCase().replace(/\s+/g, " ").trim())
      );
      const momKey = MOM_SUBFOLDER_NAME.toLowerCase();
      if (!have.has(momKey)) {
        await createFolder({
          name: MOM_SUBFOLDER_NAME,
          parent: cpNode.id,
          folder_kind: "generic",
          can_upload_files: false,
        });
      }
    } catch (err) {
      handleApiError(err, "ensure default Construction Programs folders");
    } finally {
      constructionProgramsFolderEnsurePromise = null;
    }
  })();

  return constructionProgramsFolderEnsurePromise;
}

function normalizeDmsFolderTitle(name) {
  return String(name || "").toLowerCase().replace(/\s+/g, " ").trim();
}

function isLikelyMomFolderName(name) {
  const n = normalizeDmsFolderTitle(name);
  const compact = n.replace(/[()\s]/g, "");
  if (compact === "momminutesofmeeting") return true;
  return n.includes("mom") && n.includes("minute");
}

/**
 * Registers & Box Files: `folder_kind === box_file_register`, or name match ("Registers Box Files",
 * "Registers & Box Files", …). Name match also covers folders wrongly saved as `minimum_manpower`.
 */
function isRegistersBoxFilesFolderNode(folder) {
  if (!folder) return false;
  const kind = String(folder.folderKind || "").trim().toLowerCase();
  if (kind === "box_file_register") return true;
  const n = normalizeDmsFolderTitle(folder.name);
  const hasRegister = n.includes("register");
  const hasBox = n.includes("box");
  const hasFileWord = n.includes("file");
  return hasRegister && hasBox && hasFileWord;
}

function DocumentManager() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const folderId = searchParams.get("folder");
  const processedPendingRef = useRef(false);

  const [rootFolders, setRootFolders] = useState([]);
  const [folderMap, setFolderMap] = useState({});
  const [currentFolderDetail, setCurrentFolderDetail] = useState(null);
  const [unfiled, setUnfiled] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [folderKind, setFolderKind] = useState("generic");
  const [folderUploadEnabled, setFolderUploadEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [manpowerProjectId, setManpowerProjectId] = useState("");
  const [manpowerScope, setManpowerScope] = useState("Civil");
  const [manpowerRows, setManpowerRows] = useState([]);
  const [manpowerLoading, setManpowerLoading] = useState(false);
  const [manpowerSaving, setManpowerSaving] = useState(false);
  const [projectOptions, setProjectOptions] = useState([]);
  const [qcProjectId, setQcProjectId] = useState("");
  const [qcScope, setQcScope] = useState("Civil");
  const [qcRows, setQcRows] = useState([]);
  const [qcLoading, setQcLoading] = useState(false);
  const [qcSaving, setQcSaving] = useState(false);
  const [cmProjectId, setCmProjectId] = useState("");
  const [cmRows, setCmRows] = useState([]);
  const [cmLoading, setCmLoading] = useState(false);
  const [escalationRows, setEscalationRows] = useState([]);
  const [escalationLoading, setEscalationLoading] = useState(false);
  const [escalationProjectName, setEscalationProjectName] = useState("");

  useEffect(() => {
    if (!showModal) {
      setFolderName("");
      setFolderKind("generic");
      setFolderUploadEnabled(false);
    }
  }, [showModal]);

  const handleApiError = useCallback((err, action) => {
    const status = err?.response?.status;
    const msg =
      status === 404
        ? `DMS API route not found (404) while trying to ${action}. Please verify backend route /api/dms/... is available.`
        : err?.response?.data?.detail || err?.message || `Failed to ${action}.`;
    setApiError(msg);
    console.error(`[DMS] ${action} failed`, err);
  }, []);

  useEffect(() => {
    const pending = takePendingAdd();
    if (!pending || processedPendingRef.current) return;
    processedPendingRef.current = true;
    const { refNo, projectName, folderId: fid } = pending;
    createDmsDocument({
      name: refNo || "Transmittal Document",
      ref_no: refNo || `TMT-${Date.now()}`,
      project_name: projectName || "",
      folder: fid || null,
    }).catch((err) => {
      handleApiError(err, "create pending transmittal");
    }).finally(() => {
      // refresh after draft submit handoff
      loadRootData();
      if (folderId) loadFolderDetailData(folderId);
    });
  }, [folderId, handleApiError]);

  const normalizeFolderNode = useCallback(
    (node) => ({
      id: node.id,
      name: node.name,
      parentId: node.parent ?? null,
      folderKind: node.folder_kind != null ? String(node.folder_kind) : node.folderKind ?? "",
      canUploadFiles: Boolean(node.can_upload_files),
      documents: Array.isArray(node.documents) ? node.documents : [],
      files: Array.isArray(node.files) ? node.files : [],
      children: Array.isArray(node.children) ? node.children : [],
      createdAt: node.created_at,
    }),
    []
  );

  const hydrateFolderMapFromTree = useCallback(
    (nodes, prev = {}) => {
      const next = { ...prev };
      const walk = (node) => {
        const n = normalizeFolderNode(node);
        next[String(n.id)] = n;
        (n.children || []).forEach(walk);
      };
      (nodes || []).forEach(walk);
      return next;
    },
    [normalizeFolderNode]
  );

  const loadRootData = useCallback(async () => {
    setLoading(true);
    try {
      setApiError("");
      await ensureDefaultResourcesFolders(handleApiError);
      await ensureDefaultConstructionProgramsFolders(handleApiError);
      const [rootsRes, docsRes, draftsRes] = await Promise.all([
        getRootFolders(),
        listDmsDocuments(),
        listDmsDrafts(),
      ]);
      const roots = Array.isArray(rootsRes.data) ? rootsRes.data : [];
      setRootFolders(roots.map(normalizeFolderNode));
      setFolderMap((prev) => hydrateFolderMapFromTree(roots, prev));

      const docs = Array.isArray(docsRes.data) ? docsRes.data : [];
      setUnfiled(
        docs
          .filter((d) => !d.folder)
          .map((d) => ({
            id: d.id,
            refNo: d.ref_no || "—",
            projectName: d.project_name || "",
            name: d.name || d.ref_no || "Document",
            createdAt: d.created_at,
          }))
      );
      setDrafts(Array.isArray(draftsRes.data) ? draftsRes.data : []);
    } catch (err) {
      handleApiError(err, "load DMS root data");
    } finally {
      setLoading(false);
    }
  }, [handleApiError, hydrateFolderMapFromTree, normalizeFolderNode]);

  const loadFolderDetailData = useCallback(
    async (fid) => {
      if (!fid) {
        setCurrentFolderDetail(null);
        return;
      }
      try {
        setApiError("");
        const res = await getFolderDetail(fid);
        const detail = normalizeFolderNode(res.data);
        setCurrentFolderDetail(detail);
        setFolderMap((prev) => hydrateFolderMapFromTree([res.data], prev));
      } catch (err) {
        handleApiError(err, "load folder detail");
      }
    },
    [handleApiError, hydrateFolderMapFromTree, normalizeFolderNode]
  );

  useEffect(() => {
    loadRootData();
  }, [loadRootData]);

  useEffect(() => {
    loadFolderDetailData(folderId);
  }, [folderId, loadFolderDetailData]);

  const currentFolder = useMemo(
    () => (folderId ? folderMap[String(folderId)] || currentFolderDetail : null),
    [folderId, folderMap, currentFolderDetail]
  );

  const validDrafts = useMemo(() => drafts || [], [drafts]);

  const refreshData = useCallback(async () => {
    await loadRootData();
    if (folderId) await loadFolderDetailData(folderId);
  }, [folderId, loadFolderDetailData, loadRootData]);

  const handleAddFolder = async () => {
    if (!folderName.trim()) return;
    try {
      setApiError("");
      await createFolder({
        name: folderName.trim(),
        parent: currentFolder ? currentFolder.id : null,
        folder_kind: folderKind,
        can_upload_files: folderUploadEnabled,
      });
      setFolderName("");
      setFolderUploadEnabled(false);
      setShowModal(false);
      await refreshData();
    } catch (err) {
      handleApiError(err, "create folder");
    }
  };

  const openFolder = (id) => {
    setSearchParams({ folder: String(id) });
  };

  const goRoot = () => {
    setSearchParams({});
  };

  const childFolders = useMemo(
    () => (currentFolder?.children || []).map((c) => normalizeFolderNode(c)),
    [currentFolder, normalizeFolderNode]
  );

  const isInResourcesTree = (folder) => {
    if (!folder) return false;
    const map = new Map(Object.values(folderMap).map((f) => [String(f.id), f]));
    let cur = folder;
    while (cur) {
      if (String(cur.name).toLowerCase() === String(RESOURCES_ROOT_NAME).toLowerCase()) return true;
      cur = cur.parentId != null ? map.get(String(cur.parentId)) : null;
    }
    return false;
  };

  const { specialResourcesLeaf, resourceLeafKind } = useMemo(() => {
    if (!currentFolder) {
      return { specialResourcesLeaf: false, resourceLeafKind: null };
    }
    const normalized = String(currentFolder.name || "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
    const compact = normalized.replace(/\s/g, "");
    let kind = null;
    if (normalized === "minimum manpower" || compact === "minimummanpower") {
      kind = "mm";
    } else if (
      normalized === "qc assets" ||
      normalized === "qc asset" ||
      compact === "qcassets"
    ) {
      kind = "qc";
    }
    if (kind == null) {
      return { specialResourcesLeaf: false, resourceLeafKind: null };
    }
    const map = new Map(Object.values(folderMap).map((f) => [String(f.id), f]));
    const parent =
      currentFolder.parentId != null ? map.get(String(currentFolder.parentId)) : null;
    const underResources =
      parent && String(parent.name || "").toLowerCase() === RESOURCES_ROOT_NAME.toLowerCase();
    return {
      specialResourcesLeaf: Boolean(underResources),
      resourceLeafKind: underResources ? kind : null,
    };
  }, [currentFolder, folderMap]);

  const isMinimumManpowerFolder = specialResourcesLeaf && resourceLeafKind === "mm";

  const isQcAssetsFolder = specialResourcesLeaf && resourceLeafKind === "qc";
  const isEscalationMatrixFolder = useMemo(() => {
    if (!currentFolder) return false;
    const byKind = String(currentFolder.folderKind || "").trim().toLowerCase();
    if (byKind === "escalation_matrix") return true;
    const normalized = String(currentFolder.name || "").toLowerCase().replace(/\s+/g, " ").trim();
    return normalized === "escalation matrix";
  }, [currentFolder]);

  const isCommunicationMatrixFolder = useMemo(() => {
    if (!currentFolder || isEscalationMatrixFolder) return false;
    const byKind = String(currentFolder.folderKind || "").trim().toLowerCase();
    const normalized = String(currentFolder.name || "").toLowerCase().replace(/\s+/g, " ").trim();
    if (byKind === "communication_matrix") return true;
    return normalized === "communication matrix";
  }, [currentFolder, isEscalationMatrixFolder]);

  const isMomMinutesFolder = useMemo(() => {
    if (!currentFolder || !isLikelyMomFolderName(currentFolder.name)) return false;
    const map = new Map(Object.values(folderMap).map((f) => [String(f.id), f]));
    let cur = currentFolder;
    while (cur?.parentId != null) {
      cur = map.get(String(cur.parentId));
      if (!cur) break;
      const pn = normalizeDmsFolderTitle(cur.name);
      if (
        pn === "construction programs" ||
        pn === "construction programmes" ||
        CONSTRUCTION_PROGRAMS_ROOT_NAMES.some(
          (x) => normalizeDmsFolderTitle(x) === pn
        )
      ) {
        return true;
      }
    }
    return false;
  }, [currentFolder, folderMap]);

  const isRegistersBoxFilesFolder = useMemo(
    () => isRegistersBoxFilesFolderNode(currentFolder),
    [currentFolder]
  );

  const isMirFolder = useMemo(() => {
    if (!currentFolder) return false;
    const curName = normalizeDmsFolderTitle(currentFolder.name);
    if (!(curName === "mir" || curName.includes("mir"))) return false;

    const map = new Map(Object.values(folderMap).map((f) => [String(f.id), f]));
    const parent = currentFolder.parentId != null ? map.get(String(currentFolder.parentId)) : null;
    if (!parent) return false;
    const parentName = normalizeDmsFolderTitle(parent.name);
    return parentName.includes("material inspection request");
  }, [currentFolder, folderMap]);

  const isEquipmentInspectionReportFolder = useMemo(() => {
    if (!currentFolder) return false;
    const curName = normalizeDmsFolderTitle(currentFolder.name);
    return curName === "plant and equipment inspection report";
  }, [currentFolder]);

  const isWirWorkInspectionRequestFolder = useMemo(() => {
    if (!currentFolder) return false;
    const curName = normalizeDmsFolderTitle(currentFolder.name);
    if (curName !== "work inspection request") return false;
    const map = new Map(Object.values(folderMap).map((f) => [String(f.id), f]));
    const parent = currentFolder.parentId != null ? map.get(String(currentFolder.parentId)) : null;
    if (!parent) return false;
    const parentName = normalizeDmsFolderTitle(parent.name);
    return parentName === "wir";
  }, [currentFolder, folderMap]);

  const isWirAreaClearanceFormFolder = useMemo(() => {
    if (!currentFolder) return false;
    const curName = normalizeDmsFolderTitle(currentFolder.name);
    if (curName !== "area clearance form") return false;
    const map = new Map(Object.values(folderMap).map((f) => [String(f.id), f]));
    const parent = currentFolder.parentId != null ? map.get(String(currentFolder.parentId)) : null;
    if (!parent) return false;
    const parentName = normalizeDmsFolderTitle(parent.name);
    return parentName === "wir";
  }, [currentFolder, folderMap]);

  const isPeriodicVendorEvaluationFolder = useMemo(() => {
    if (!currentFolder) return false;
    const curName = normalizeDmsFolderTitle(currentFolder.name);
    return curName === "periodic vendor evaluation";
  }, [currentFolder]);

  const isRequestForInformationFolder = useMemo(() => {
    if (!currentFolder) return false;
    const curName = normalizeDmsFolderTitle(currentFolder.name);
    return curName === "request for information";
  }, [currentFolder]);

  const isContactDirectoryFolder = useMemo(() => {
    if (!currentFolder) return false;
    const curName = normalizeDmsFolderTitle(currentFolder.name);
    return curName === "contact directory";
  }, [currentFolder]);

  const isInternalNcrFolder = useMemo(() => {
    if (!currentFolder) return false;
    const curName = normalizeDmsFolderTitle(currentFolder.name);
    return curName === "internal ncr";
  }, [currentFolder]);

  useEffect(() => {
    if (
      !isMinimumManpowerFolder &&
      !isQcAssetsFolder &&
      !isCommunicationMatrixFolder &&
      !isEscalationMatrixFolder
    )
      return;
    let cancelled = false;
    (async () => {
      try {
        const projRes = await getProjectsForCurrentUser();
        const projectsRaw = Array.isArray(projRes.data) ? projRes.data : projRes.data?.results ?? [];
        const opts = projectsRaw
          .filter((p) => p?.id != null)
          .map((p) => ({ id: String(p.id), name: p.name || p.project_name || `Project ${p.id}` }));
        if (!cancelled) {
          setProjectOptions(opts);
          if (opts.length) {
            setManpowerProjectId((prev) => prev || opts[0].id);
            setQcProjectId((prev) => prev || opts[0].id);
            setCmProjectId((prev) => prev || opts[0].id);
          }
        }
      } catch (err) {
        if (!cancelled) handleApiError(err, "load projects for resource registers");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    isMinimumManpowerFolder,
    isQcAssetsFolder,
    isCommunicationMatrixFolder,
    isEscalationMatrixFolder,
    handleApiError,
  ]);

  useEffect(() => {
    if (!isMinimumManpowerFolder) return;
    const org = getSessionOrgId();
    if (!org || !manpowerProjectId || !manpowerScope) {
      setManpowerRows([]);
      return;
    }
    let cancelled = false;
    (async () => {
      setManpowerLoading(true);
      try {
        const res = await getDmsMinimumManpowerRegister({
          org_id: org,
          project_id: manpowerProjectId,
          scope: manpowerScope,
        });
        if (!cancelled) {
          const raw = Array.isArray(res?.data?.minimum_manpower) ? res.data.minimum_manpower : [];
          setManpowerRows(raw.map(mapMinimumManpowerRowFromApi));
        }
      } catch (err) {
        if (!cancelled) {
          setManpowerRows([]);
          handleApiError(err, "load manpower template rows");
        }
      } finally {
        if (!cancelled) setManpowerLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isMinimumManpowerFolder, manpowerProjectId, manpowerScope, handleApiError]);

  useEffect(() => {
    if (!isQcAssetsFolder || !currentFolder?.id) {
      setQcRows([]);
      return;
    }
    const org = getSessionOrgId();
    if (!org) {
      setQcRows([]);
      return;
    }
    if (!qcProjectId || !qcScope) {
      setQcRows([]);
      return;
    }
    let cancelled = false;
    (async () => {
      setQcLoading(true);
      try {
        const res = await getDmsQcAssetsRegister({
          org_id: org,
          project_id: qcProjectId,
          scope: qcScope,
        });
        if (!cancelled) {
          const raw = Array.isArray(res?.data?.qc_assets) ? res.data.qc_assets : [];
          setQcRows(raw.map(mapQcRowFromApi));
        }
      } catch (err) {
        if (!cancelled) {
          handleApiError(err, "load QC assets template rows");
          setQcRows([]);
        }
      } finally {
        if (!cancelled) setQcLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isQcAssetsFolder, currentFolder?.id, qcProjectId, qcScope, handleApiError]);

  useEffect(() => {
    if (!isCommunicationMatrixFolder) {
      setCmRows([]);
      return;
    }
    if (!cmProjectId) {
      setCmRows([]);
      return;
    }
    let cancelled = false;
    (async () => {
      setCmLoading(true);
      try {
        const res = await getDmsCommunicationMatrix({ project_id: String(cmProjectId) });
        const rows = Array.isArray(res?.data?.rows) ? res.data.rows : [];
        if (!cancelled) setCmRows(rows);
      } catch (err) {
        if (!cancelled) {
          handleApiError(err, "load communication matrix");
          setCmRows([]);
        }
      } finally {
        if (!cancelled) setCmLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isCommunicationMatrixFolder, cmProjectId, handleApiError]);

  useEffect(() => {
    if (!isEscalationMatrixFolder) {
      setEscalationRows([]);
      setEscalationProjectName("");
      return;
    }
    if (!cmProjectId) {
      setEscalationRows([]);
      setEscalationProjectName("");
      return;
    }
    let cancelled = false;
    (async () => {
      setEscalationLoading(true);
      setEscalationRows([]);
      try {
        const res = await getDmsEscalationMatrix({ project_id: String(cmProjectId) });
        const rows = Array.isArray(res?.data?.rows) ? res.data.rows : [];
        const pname = res?.data?.project_name != null ? String(res.data.project_name) : "";
        if (!cancelled) {
          setEscalationRows(rows);
          setEscalationProjectName(pname);
        }
      } catch (err) {
        if (!cancelled) {
          handleApiError(err, "load escalation matrix");
          setEscalationRows([]);
          setEscalationProjectName("");
        }
      } finally {
        if (!cancelled) setEscalationLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEscalationMatrixFolder, cmProjectId, handleApiError]);

  /** Hide duplicate root tiles with the same name (e.g. double “Resources” from race). */
  const dedupedRootFolders = useMemo(() => {
    const seen = new Set();
    return rootFolders.filter((f) => {
      const k = String(f.name || "").trim().toLowerCase();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [rootFolders]);

  const handleUploadToFolder = async (targetFolderId, file) => {
    if (!file) return;
    try {
      setApiError("");
      const form = new FormData();
      form.append("name", file.name);
      form.append("folder", targetFolderId);
      form.append("file", file);
      await uploadDmsFile(form);
      await refreshData();
    } catch (err) {
      handleApiError(err, "upload file");
    }
  };

  const uploadInputRef = useRef(null);

  const handleOpenFile = async (_folderId, fileMeta) => {
    try {
      setApiError("");
      const res = await getDmsFile(fileMeta.id);
      const fileUrl = res?.data?.file_url || res?.data?.file;
      if (fileUrl) window.open(fileUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      handleApiError(err, "open file");
    }
  };

  const createDocumentPath = (draftId, targetFolderId) => {
    const base = "/documents/create";
    const params = new URLSearchParams();
    if (targetFolderId) params.set("folder", targetFolderId);
    if (draftId) params.set("id", draftId);
    return params.toString() ? `${base}?${params}` : base;
  };

  const handleCreateDocument = () => {
    navigate(createDocumentPath(null, folderId || undefined));
  };

  const handlePrimaryCreateAction = () => {
    if (specialResourcesLeaf && currentFolder) {
      const n = String(currentFolder.name).toLowerCase();
      if (n === "minimum manpower" || n === "qc assets" || n === "qc asset") return;
      return;
    }
    if (
      isCommunicationMatrixFolder ||
      isEscalationMatrixFolder ||
      isMomMinutesFolder ||
      isRegistersBoxFilesFolder ||
      isMirFolder ||
      isEquipmentInspectionReportFolder ||
      isWirWorkInspectionRequestFolder ||
      isWirAreaClearanceFormFolder ||
      isPeriodicVendorEvaluationFolder ||
      isRequestForInformationFolder ||
      isContactDirectoryFolder ||
      isInternalNcrFolder
    )
      return;
    handleCreateDocument();
  };

  const handleResumeDraft = (draft) => {
    navigate(createDocumentPath(draft.id, draft.folder || undefined));
  };

  const formatDraftTime = (ts) => {
    const d = new Date(ts);
    const now = new Date();
    const diff = now - d;
    if (diff < 60000) return "Just now";
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const breadcrumbChain = useMemo(() => {
    if (!currentFolder) return [];
    const map = new Map(Object.values(folderMap).map((f) => [String(f.id), f]));
    const chain = [];
    let cur = currentFolder;
    while (cur) {
      chain.unshift(cur);
      cur = cur.parentId != null ? map.get(String(cur.parentId)) : null;
    }
    return chain;
  }, [currentFolder, folderMap]);

  const goUp = () => {
    if (currentFolder?.parentId) {
      setSearchParams({ folder: String(currentFolder.parentId) });
    } else {
      setSearchParams({});
    }
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-start mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{capitalCase("document management")}</h1>
          <div className="flex items-center gap-1 mt-2 text-sm text-gray-600 flex-wrap">
            <button type="button" onClick={goRoot} className="hover:text-primary">
              {capitalCase("documents")}
            </button>
            {breadcrumbChain.map((folder, idx) => {
              const isLast = idx === breadcrumbChain.length - 1;
              return (
                <span key={folder.id} className="flex items-center gap-1">
                  <ChevronRight className="w-4 h-4 shrink-0" />
                  {isLast ? (
                    <span className="font-medium text-gray-900">{safeCapitalCaseName(folder.name)}</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openFolder(folder.id)}
                      className="hover:text-primary"
                    >
                      {safeCapitalCaseName(folder.name)}
                    </button>
                  )}
                </span>
              );
            })}
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 border border-gray-300 bg-white px-4 py-2 rounded-lg hover:bg-gray-50 text-gray-800"
          >
            <Folder className="w-4 h-4" />
            <span>{capitalCase("new folder")}</span>
          </button>
          <button
            type="button"
            onClick={handlePrimaryCreateAction}
            disabled={
              isRegistersBoxFilesFolder ||
              isMirFolder ||
              isEquipmentInspectionReportFolder ||
              isWirWorkInspectionRequestFolder ||
              isWirAreaClearanceFormFolder ||
              isPeriodicVendorEvaluationFolder ||
              isRequestForInformationFolder ||
              isContactDirectoryFolder ||
              isInternalNcrFolder
            }
            className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:opacity-90 disabled:opacity-50 disabled:pointer-events-none"
          >
            <Plus size={18} />
            <span>
              {specialResourcesLeaf ? capitalCase("create") : capitalCase("create transmittal")}
            </span>
          </button>
        </div>
      </div>

      {currentFolder ? (
        <div>
          <button type="button" onClick={goUp} className="text-sm text-primary mb-4">
            ← {capitalCase("back")}
          </button>

          {isMinimumManpowerFolder && (
            <MinimumManpowerRegisterTable
              projectOptions={projectOptions}
              projectId={manpowerProjectId}
              scope={manpowerScope}
              rows={manpowerRows}
              loading={manpowerLoading}
              saving={manpowerSaving}
              onProjectChange={setManpowerProjectId}
              onScopeChange={setManpowerScope}
              onAddRow={() => setManpowerRows((prev) => [...prev, emptyMmrCustomRow()])}
              onRemoveRow={(index) =>
                setManpowerRows((prev) => prev.filter((_, i) => i !== index))
              }
              onCellChange={(index, field, value) => {
                setManpowerRows((prev) =>
                  prev.map((r, i) => {
                    if (i !== index) return r;
                    if (field === "deployment") {
                      const v = String(value || "").toUpperCase().slice(0, 1);
                      return { ...r, deployment: ["B", "P", "S"].includes(v) ? v : "" };
                    }
                    if (field === "actual_deployment") {
                      return { ...r, actual_deployment: String(value ?? "").slice(0, 255) };
                    }
                    if (field === "position") {
                      return { ...r, position: String(value ?? "").slice(0, 500) };
                    }
                    if (field === "min_experience_years") {
                      return { ...r, min_experience_years: String(value ?? "").slice(0, 128) };
                    }
                    if (field === "required_number") {
                      return { ...r, required_number: String(value ?? "").slice(0, 128) };
                    }
                    return { ...r, [field]: value };
                  })
                );
              }}
              onSave={async () => {
                const org = getSessionOrgId();
                if (!org || !manpowerProjectId || !manpowerScope) return;
                setManpowerSaving(true);
                try {
                  const res = await saveDmsMinimumManpowerRegister({
                    org_id: String(org),
                    project_id: String(manpowerProjectId),
                    scope: manpowerScope,
                    minimum_manpower: manpowerRows.map((r) => {
                      const isCustom = Boolean(r.is_custom) || r.template_id == null;
                      if (isCustom) {
                        return {
                          template_id: null,
                          is_custom: true,
                          entry_id: r.entry_id ?? null,
                          position: String(r.position ?? ""),
                          min_experience_years: String(r.min_experience_years ?? ""),
                          required_number: String(r.required_number ?? ""),
                          actual_deployment: String(r.actual_deployment ?? "").slice(0, 255),
                          deployment: normalizeDmsMmrDeployment(r.deployment),
                          remark: String(r.remark || ""),
                        };
                      }
                      return {
                        template_id: r.template_id,
                        is_custom: false,
                        actual_deployment: String(r.actual_deployment ?? "").slice(0, 255),
                        deployment: normalizeDmsMmrDeployment(r.deployment),
                        remark: String(r.remark || ""),
                      };
                    }),
                  });
                  const raw = Array.isArray(res?.data?.minimum_manpower) ? res.data.minimum_manpower : [];
                  setManpowerRows(raw.map(mapMinimumManpowerRowFromApi));
                  toast.success("Minimum manpower saved");
                } catch (err) {
                  handleApiError(err, "save minimum manpower");
                  toast.error("Save failed");
                } finally {
                  setManpowerSaving(false);
                }
              }}
            />
          )}

          {isQcAssetsFolder && (
            <QCAssetsRegisterTable
              projectOptions={projectOptions}
              projectId={qcProjectId}
              scope={qcScope}
              rows={qcRows}
              loading={qcLoading}
              saving={qcSaving}
              onProjectChange={setQcProjectId}
              onScopeChange={setQcScope}
              onAddRow={() => setQcRows((prev) => [...prev, emptyQcCustomRow()])}
              onRemoveRow={(index) => setQcRows((prev) => prev.filter((_, i) => i !== index))}
              onCellChange={(index, field, value) => {
                setQcRows((prev) =>
                  prev.map((r, i) => {
                    if (i !== index) return r;
                    if (field === "actual_count") {
                      return {
                        ...r,
                        actual_count: value === "" ? null : Math.max(0, Number(value)),
                      };
                    }
                    if (field === "description") {
                      return { ...r, description: String(value ?? "").slice(0, 255) };
                    }
                    if (field === "minimum_number") {
                      return { ...r, minimum_number: String(value ?? "").slice(0, 128) };
                    }
                    return { ...r, [field]: value };
                  })
                );
              }}
              onSave={async () => {
                const org = getSessionOrgId();
                if (!org || !qcProjectId || !qcScope) return;
                setQcSaving(true);
                try {
                  const res = await saveDmsQcAssetsRegister({
                    org_id: String(org),
                    project_id: String(qcProjectId),
                    scope: qcScope,
                    qc_assets: qcRows.map((r) => {
                      const isCustom = Boolean(r.is_custom) || r.template_id == null;
                      const ac =
                        r.actual_count === "" || r.actual_count == null ? null : Number(r.actual_count);
                      if (isCustom) {
                        return {
                          template_id: null,
                          is_custom: true,
                          entry_id: r.entry_id ?? null,
                          description: String(r.description ?? ""),
                          minimum_number: String(r.minimum_number ?? ""),
                          actual_count: ac,
                          remark: String(r.remark || ""),
                        };
                      }
                      return {
                        template_id: r.template_id,
                        is_custom: false,
                        actual_count: ac,
                        remark: String(r.remark || ""),
                      };
                    }),
                  });
                  const raw = Array.isArray(res?.data?.qc_assets) ? res.data.qc_assets : [];
                  setQcRows(raw.map(mapQcRowFromApi));
                  toast.success("QC assets saved");
                } catch (err) {
                  handleApiError(err, "save QC assets");
                  toast.error("Save failed");
                } finally {
                  setQcSaving(false);
                }
              }}
            />
          )}

          {isCommunicationMatrixFolder && (
            <CommunicationMatrixRegisterTable
              projectOptions={projectOptions}
              projectId={cmProjectId}
              rows={cmRows}
              loading={cmLoading}
              onProjectChange={setCmProjectId}
              onInviteSuccess={async () => {
                if (!cmProjectId) return;
                setCmLoading(true);
                try {
                  const res = await getDmsCommunicationMatrix({
                    project_id: String(cmProjectId),
                  });
                  setCmRows(Array.isArray(res?.data?.rows) ? res.data.rows : []);
                } catch (err) {
                  handleApiError(err, "load communication matrix");
                  setCmRows([]);
                } finally {
                  setCmLoading(false);
                }
              }}
            />
          )}

          {isEscalationMatrixFolder && (
            <EscalationMatrix
              projectOptions={projectOptions}
              projectId={cmProjectId}
              projectName={escalationProjectName}
              rows={escalationRows}
              loading={escalationLoading}
              onProjectChange={setCmProjectId}
            />
          )}

          {isMomMinutesFolder && <MomFolderView folderId={currentFolder.id} />}

          {isRegistersBoxFilesFolder && <BoxFileRegister folderId={currentFolder.id} />}

          {isMirFolder && <MIRForm />}

          {isEquipmentInspectionReportFolder && <EquipmentInspectionReport />}

          {isWirWorkInspectionRequestFolder && <WorkInspectionRequest />}

          {isWirAreaClearanceFormFolder && <AreaClearanceForm />}

          {isPeriodicVendorEvaluationFolder && <PVE />}

          {isRequestForInformationFolder && <RFI />}

          {isContactDirectoryFolder && <ContactDirectory />}

          {isInternalNcrFolder && <InternalNCR />}

          {/* Subfolders + files/documents as list view */}
          {(() => {
            // For Resources leaf registers, only show register table (no generic folder list table).
            if (
              isMinimumManpowerFolder ||
              isQcAssetsFolder ||
              isCommunicationMatrixFolder ||
              isEscalationMatrixFolder ||
              isMomMinutesFolder ||
              isRegistersBoxFilesFolder ||
              isMirFolder ||
              isEquipmentInspectionReportFolder ||
              isWirWorkInspectionRequestFolder ||
              isWirAreaClearanceFormFolder ||
              isPeriodicVendorEvaluationFolder ||
              isRequestForInformationFolder ||
              isContactDirectoryFolder ||
              isInternalNcrFolder
            ) {
              return null;
            }

            const folders = childFolders;
            const docs = currentFolder.documents || [];
            const files = currentFolder.files || [];
            const showUpload = Boolean(currentFolder?.canUploadFiles);
            const hasItems = folders.length > 0 || docs.length > 0 || files.length > 0;

            if (!hasItems && !showUpload && !isInResourcesTree(currentFolder)) {
              return (
                <p className="text-sm text-gray-500">
                  No items in this folder yet. {capitalCase("use create transmittal to add a document")}.
                </p>
              );
            }

            const formatSize = (bytes) => {
              if (bytes == null || bytes === 0) return "—";
              if (bytes < 1024) return `${bytes} B`;
              if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
              return `${(bytes / 1048576).toFixed(1)} MB`;
            };

            const formatDate = (d) => {
              if (!d) return "—";
              const date = new Date(d);
              return date.toLocaleDateString("en-CA");
            };

            return (
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                {showUpload && (
                  <div className="px-4 py-3 border-b border-gray-100">
                    <input
                      ref={uploadInputRef}
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadToFolder(currentFolder.id, file);
                        if (uploadInputRef.current) uploadInputRef.current.value = "";
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => uploadInputRef.current && uploadInputRef.current.click()}
                      className="flex items-center gap-2 text-sm text-primary hover:text-primary/80 border border-dashed border-gray-300 px-3 py-2 rounded-md hover:bg-gray-50"
                    >
                      <UploadIcon className="w-4 h-4" />
                      <span>{capitalCase("upload file")}</span>
                    </button>
                  </div>
                )}
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50/80">
                      <th className="text-left px-4 py-3 font-medium text-gray-600 w-[45%]">
                        Name <span className="text-gray-400 text-xs ml-0.5">↑↓</span>
                      </th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600 w-[20%]">Created By</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600 w-[20%]">
                        Date <span className="text-gray-400 text-xs ml-0.5">↑↓</span>
                      </th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600 w-[15%]">Size</th>
                    </tr>
                  </thead>
                  <tbody>
                    {folders.map((folder) => {
                      const folderFiles = folder.files || [];
                      const totalSize = folderFiles.reduce(
                        (sum, f) => sum + (f.size || f.file_size || 0),
                        0
                      );
                      return (
                        <tr
                          key={`folder-${folder.id}`}
                          className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors"
                          onClick={() => openFolder(folder.id)}
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <FolderOpen size={20} className="text-yellow-500 shrink-0" />
                              <span className="font-medium text-gray-800 truncate" title={safeCapitalCaseName(folder.name)}>
                                {safeCapitalCaseName(folder.name)}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-gray-500">—</td>
                          <td className="px-4 py-3 text-gray-500">{formatDate(folder.createdAt)}</td>
                          <td className="px-4 py-3 text-gray-500">{totalSize > 0 ? formatSize(totalSize) : "—"}</td>
                        </tr>
                      );
                    })}
                    {docs.map((doc) => (
                      <tr
                        key={`doc-${doc.id}`}
                        className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <FileText size={20} className="text-primary shrink-0" />
                            <span className="text-gray-800 truncate" title={doc.refNo || doc.name}>
                              {doc.refNo || doc.name || capitalCase("document")}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-500">{doc.created_by || "—"}</td>
                        <td className="px-4 py-3 text-gray-500">{formatDate(doc.created_at || doc.createdAt)}</td>
                        <td className="px-4 py-3 text-gray-500">{formatSize(doc.size || doc.file_size)}</td>
                      </tr>
                    ))}
                    {files.map((file) => (
                      <tr
                        key={`file-${file.id}`}
                        className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors"
                        onClick={() => handleOpenFile(currentFolder.id, file)}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <FileText size={20} className="text-gray-500 shrink-0" />
                            <span className="text-gray-800 truncate" title={file.name}>
                              {file.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-500">{file.uploaded_by || file.created_by || "—"}</td>
                        <td className="px-4 py-3 text-gray-500">{formatDate(file.created_at || file.createdAt)}</td>
                        <td className="px-4 py-3 text-gray-500">{formatSize(file.size || file.file_size)}</td>
                      </tr>
                    ))}
                    {folders.length === 0 && docs.length === 0 && files.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-gray-400">
                          No items in this folder.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            );
          })()}
        </div>
      ) : (
        <>
          {validDrafts.length > 0 && (
            <div className="mb-8">
              <h2 className="text-sm font-semibold text-gray-700 mb-3">
                In progress (resume within 24h)
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50/80">
                      <th className="text-left px-4 py-3 font-medium text-gray-600 w-[45%]">Name</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600 w-[20%]">Status</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600 w-[20%]">Date</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600 w-[15%]">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {validDrafts.map((draft) => (
                      <tr
                        key={draft.id}
                        className="border-b border-gray-100 hover:bg-orange-50/50 cursor-pointer transition-colors"
                        onClick={() => handleResumeDraft(draft)}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Clock size={20} className="text-orange-500 shrink-0" />
                            <span className="font-mono text-gray-800 truncate">
                              {draft.formData?.transmittalRefNo || capitalCase("draft")}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-700">
                            Draft
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-500">{formatDraftTime(draft.created_at)}</td>
                        <td className="px-4 py-3 text-primary text-xs">Click to resume</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {unfiled.length > 0 && (
            <div className="mb-8">
              <h2 className="text-sm font-semibold text-gray-700 mb-3">
                {capitalCase("unfiled transmittals")}
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50/80">
                      <th className="text-left px-4 py-3 font-medium text-gray-600 w-[35%]">Name</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600 w-[30%]">Project</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600 w-[20%]">Date</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600 w-[15%]">Size</th>
                    </tr>
                  </thead>
                  <tbody>
                    {unfiled.map((doc) => (
                      <tr key={doc.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <FileText size={20} className="text-gray-500 shrink-0" />
                            <span className="font-mono text-gray-800 truncate">{doc.refNo}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-600 truncate">{safeCapitalCaseName(doc.projectName)}</td>
                        <td className="px-4 py-3 text-gray-500">
                          {doc.createdAt ? new Date(doc.createdAt).toLocaleDateString("en-CA") : "—"}
                        </td>
                        <td className="px-4 py-3 text-gray-500">—</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <h2 className="text-sm font-semibold text-gray-700 mb-3">{capitalCase("folders")}</h2>
          {dedupedRootFolders.length === 0 ? (
            <p className="text-sm text-gray-500">
              No folders yet. Create a folder or start with Create document.
            </p>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/80">
                    <th className="text-left px-4 py-3 font-medium text-gray-600 w-[45%]">
                      Name <span className="text-gray-400 text-xs ml-0.5">↑↓</span>
                    </th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600 w-[20%]">Created By</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600 w-[20%]">
                      Date <span className="text-gray-400 text-xs ml-0.5">↑↓</span>
                    </th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600 w-[15%]">Size</th>
                  </tr>
                </thead>
                <tbody>
                  {dedupedRootFolders.map((folder) => {
                    const folderFiles = folder.files || [];
                    const totalSize = folderFiles.reduce(
                      (sum, f) => sum + (f.size || f.file_size || 0),
                      0
                    );
                    const formatSize = (bytes) => {
                      if (bytes == null || bytes === 0) return "—";
                      if (bytes < 1024) return `${bytes} B`;
                      if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
                      return `${(bytes / 1048576).toFixed(1)} MB`;
                    };
                    return (
                      <tr
                        key={folder.id}
                        className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors"
                        onClick={() => openFolder(folder.id)}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <FolderOpen size={20} className="text-yellow-500 shrink-0" />
                            <span className="font-medium text-gray-800 truncate" title={safeCapitalCaseName(folder.name)}>
                              {safeCapitalCaseName(folder.name)}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-500">—</td>
                        <td className="px-4 py-3 text-gray-500">
                          {folder.createdAt ? new Date(folder.createdAt).toLocaleDateString("en-CA") : "—"}
                        </td>
                        <td className="px-4 py-3 text-gray-500">{totalSize > 0 ? formatSize(totalSize) : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      {loading && (
        <p className="mt-4 text-xs text-gray-500">{`${capitalCase("loading")}...`}</p>
      )}
      {apiError && <p className="mt-2 text-xs text-rose-600">{apiError}</p>}

      {/* Modals and forms remain unchanged */}
      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/40 z-50">
          <div className="bg-white rounded-xl shadow-lg w-[350px] p-6 relative">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="absolute top-3 right-3 text-gray-500 hover:text-black"
            >
              <X size={20} />
            </button>
            <h2 className="text-lg font-semibold mb-4">{capitalCase("create new folder")}</h2>
            <input
              type="text"
              placeholder={capitalCase("enter folder name")}
              value={folderName}
              onChange={(e) => setFolderName(e.target.value)}
              className="w-full border border-gray-200 px-3 py-2 rounded mb-4 focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
              {capitalCase("folder behavior")}
            </label>
            <select
              value={folderKind}
              onChange={(e) => setFolderKind(e.target.value)}
              className="w-full border border-gray-200 px-3 py-2 rounded mb-4 focus:outline-none focus:ring-2 focus:ring-primary bg-white text-sm"
            >
              <option value="generic">Generic</option>
              <option value="communication_matrix">Communication Matrix</option>
              <option value="escalation_matrix">Escalation Matrix</option>
              <option value="minimum_manpower">Minimum Manpower</option>
              <option value="qc_assets">QC Assets</option>
              <option value="box_file_register">Registers &amp; box files</option>
            </select>
            <label className="mb-4 flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={folderUploadEnabled}
                onChange={(e) => setFolderUploadEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
              />
              <span>{capitalCase("enable upload button for this folder")}</span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddFolder}
                className="px-4 py-2 rounded bg-primary text-white hover:opacity-90"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

}

export default function Documents() {
  return (
    <Routes>
      <Route index element={<DocumentManager />} />
      <Route path="create" element={<CreateDocument />} />
    </Routes>
  );
}
