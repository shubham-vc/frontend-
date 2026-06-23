

import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { 
  ArrowLeft, 
  Save, 
  CheckCircle2, 
  Image as ImageIcon,
  FileText,
  Layers,
  ClipboardCheck,
  ChevronDown,
  Upload,
  Plus,
  X,
  PenTool,
  Eraser,
  UserCheck,
  ShieldCheck,
  FileSignature,
  Lock,
  Check,
  XCircle
} from "lucide-react";
import SignatureCanvas from "react-signature-canvas";
import { permitsData } from "./permitData";
import { 
  permitWorkflowAction, 
  createPermit, 
  listPTWTemplates, 
  getPTWTemplate,
  getPermit, 
  updatePermit,
  submitPermit,
  getUsersByProject,
  getUsersByOrganization,
  resolveActiveProjectId,
  resolveOrgId,
  resolveCurrentUserId
} from "../../../../api";

const SignaturePad = ({ label, value, onChange }) => {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // Initialize canvas with existing value if any
  useEffect(() => {
    if (value && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      const img = new Image();
      img.src = value;
      img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
      };
    } else if (!value && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [value]);

  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext("2d");
    
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#1e3a8a"; // Blue ink color
    
    ctx.beginPath();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
    setIsDrawing(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext("2d");
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (isDrawing) {
      setIsDrawing(false);
      if (onChange && canvasRef.current) {
        onChange(canvasRef.current.toDataURL("image/png"));
      }
    }
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (onChange) {
      onChange("");
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold text-gray-700">{label}</label>
        <button 
          type="button" 
          onClick={clearSignature}
          className="text-xs flex items-center gap-1 text-gray-500 hover:text-red-500 transition-colors"
        >
          <Eraser className="h-3 w-3" />
          Clear
        </button>
      </div>
      <div className="relative border-2 border-dashed border-gray-200 rounded-xl bg-gray-50 overflow-hidden group">
        <canvas 
          ref={canvasRef}
          width={400}
          height={160}
          className="w-full h-[160px] cursor-crosshair touch-none"
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
        />
        {!isDrawing && !value && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-30 group-hover:opacity-10 transition-opacity">
            <span className="text-2xl font-serif italic text-gray-400">Sign Here</span>
          </div>
        )}
      </div>
      <p className="text-xs text-gray-400 text-center">Use your mouse or finger to draw your signature</p>
    </div>
  );
};


const generatePTWNumber = (permitName) => {
  if (!permitName) return "";
  return `AN-ADL-${permitName.toUpperCase()}`;
};

const compressImage = (base64Str, maxWidth = 800, maxHeight = 800, quality = 0.7) => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement("canvas");
      let width = img.width;
      let height = img.height;

      if (width > height) {
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      resolve(base64Str);
    };
  });
};

const saveLocalPermitsSafely = (permits) => {
  try {
    localStorage.setItem("localPermits", JSON.stringify(permits));
    return true;
  } catch (e) {
    if (e.name === "QuotaExceededError" || e.code === 22 || e.code === 1014) {
      const activePermits = permits.filter(p => {
        const status = String(p.current_status || "").toLowerCase();
        const stage = String(p.current_stage || "").toLowerCase();
        return status !== "approved" && status !== "closed" && status !== "cancelled" && stage !== "closed";
      });

      try {
        localStorage.setItem("localPermits", JSON.stringify(activePermits));
        alert("Local storage quota exceeded. Older closed and approved permits have been cleared to free up space.");
        return true;
      } catch (retryError) {
        alert("Failed to save permit locally: browser storage is full. Please clear your browser cache or delete old permits.");
        return false;
      }
    }
    return false;
  }
};

const templateCodeMap = {
  "General Work Permit (v1)": "ptw_general_work",
  "Confined Space Work Permit (v1)": "ptw_confined_space",
  "Blasting Work Permit (v1)": "ptw_blasting_work",
  "Electrical Work Permit (v1)": "ptw_electrical_work",
  "Excavation Work Permit (v1)": "ptw_excavation_work",
  "Height Work Permit (v1)": "ptw_height_work",
  "Hot Work Permit (v1)": "ptw_hot_work",
  "Lifting Permit (v1)": "ptw_lifting",
  "Night Work Permit (v1)": "ptw_night_work",
  "Permit To Open Manhole Cover / Cut-outs (v1)": "ptw_open_manhole_cutout",
  "Pilling Work Permit (v1)": "ptw_pilling_work"
};

const codeToTemplateKeyMap = {
  "ptw_general_work": "General Work Permit (v1)",
  "ptw_confined_space": "Confined Space Work Permit (v1)",
  "ptw_blasting_work": "Blasting Work Permit (v1)",
  "ptw_electrical_work": "Electrical Work Permit (v1)",
  "ptw_excavation_work": "Excavation Work Permit (v1)",
  "ptw_height_work": "Height Work Permit (v1)",
  "ptw_hot_work": "Hot Work Permit (v1)",
  "ptw_lifting": "Lifting Permit (v1)",
  "ptw_night_work": "Night Work Permit (v1)",
  "ptw_open_manhole_cutout": "Permit To Open Manhole Cover / Cut-outs (v1)",
  "ptw_pilling_work": "Pilling Work Permit (v1)"
};

export default function PermitToWork() {
  const navigate = useNavigate();
  const location = useLocation();

  const searchParams = new URLSearchParams(location.search);
  const isApprovalModeQuery = searchParams.has('permitId');
  const permitId = searchParams.get('permitId');

  const userRaw = localStorage.getItem("USER_DATA");
  let loggedInUser = null;
  try {
    if (userRaw && userRaw !== "undefined") {
      loggedInUser = JSON.parse(userRaw);
    }
  } catch (e) {}
  const loggedInUsername = loggedInUser?.username || loggedInUser?.name || "AGadmin";
  const isMaker = String(loggedInUsername).toLowerCase().includes("maker");
  const userRole = String(loggedInUser?.role || loggedInUser?.roles?.[0] || "").toLowerCase();
  const isChecker = userRole.includes("checker") || userRole.includes("cheaker") || String(loggedInUsername).toLowerCase().includes("checker");
  
  const [isApprovalMode, setIsApprovalMode] = useState(isMaker ? false : isApprovalModeQuery);
  const [activeSection, setActiveSection] = useState(isApprovalMode ? "ehs-measure" : "configuration");
  
  // Sequential Approval State
  const [currentApprovalStep, setCurrentApprovalStep] = useState(1);
  const [currentStatus, setCurrentStatus] = useState("draft");
  const [rejectionCounts, setRejectionCounts] = useState({
    1: 0,
    2: 0,
    3: 0,
    4: 0
  });

  // Manual fields
  const [manualFields, setManualFields] = useState({
    workLocationWing: "",
    workLocationFloor: "",
    workLocationFlat: "",
    workLocation: "",
    typeAndScopeOfWork: "",
    numberOfWorkmen: "",
    nameOfContractor: "MBLLP",
  });

  // PPE options
  const [providedPPEs, setProvidedPPEs] = useState({
    safetyHelmet: false,
    safetyGoggles: false,
    earPlug: false,
    dustMask: false,
    shoulderPad: false,
    handGloves: false,
    highVisJacket: false,
    apron: false,
    safetyShoes: false,
    fullBodyHarness: false,
    fallArrestor: false,
    other: false,
  });

  const [otherPpeText, setOtherPpeText] = useState("");
  const [rejectionDescription, setRejectionDescription] = useState("");
  const [showRejectReasonInput, setShowRejectReasonInput] = useState(null);
  const [tempRejectionReason, setTempRejectionReason] = useState("");

  // Performance of Work
  const [performanceOfWork, setPerformanceOfWork] = useState({
    name: loggedInUsername,
    dateTime: new Date().toLocaleString(),
    mobileNumber: "",
  });

  // Approval Block states
  const [approvalData, setApprovalData] = useState({
    ehsMeasureName: "John Doe (EHS Manager)",
    ehsMeasureDate: new Date().toLocaleDateString(),
    ehsMeasureMobile: "",
    ehsMeasureSignature: "",
    
    releaseAuthName: "Jane Smith (Site Manager)",
    releaseAuthDate: new Date().toLocaleDateString(),
    releaseAuthMobile: "",
    releaseAuthSignature: "",
    
    authContractorName: "Robert Johnson (Contractor Incharge)",
    authContractorDate: new Date().toLocaleDateString(),
    authContractorMobile: "",
    authContractorSignature: "",
    
    verifyEhsName: "Michael Brown (Safety Engineer)",
    verifyEhsDate: new Date().toLocaleDateString(),
    verifyEhsMobile: "",
    verifyEhsSignature: "",
    
    notificationApplicantName: "David Wilson (Task Incharge)",
    notificationApplicantDate: new Date().toLocaleDateString(),
    notificationApplicantMobile: "",
    notificationApplicantSignature: "",
    
    notificationSiteName: "Sarah Davis (ADL Site Team)",
    notificationSiteDate: new Date().toLocaleDateString(),
    notificationSiteMobile: "",
    notificationSiteSignature: "",
    
    ehsClosureName: "Chris Evans (Safety Officer)",
    ehsClosureDate: new Date().toLocaleDateString(),
    ehsClosureMobile: "",
    ehsClosureSignature: "",
  });

  // Permit Template selection
  const [selectedPermit, setSelectedPermit] = useState("General Work Permit (v1)");
  
  // Database contexts
  const [templates, setTemplates] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);
  const [selectedFlowId, setSelectedFlowId] = useState(null);
  const [stageAssignments, setStageAssignments] = useState([]);
  const [templateDetail, setTemplateDetail] = useState(null);

  // Resolve questions and testRequired dynamically from templateDetail or permitsData fallback
  const getPermitDataFallback = (name) => {
    if (!name) return null;
    const cleanName = name.replace(" (v1)", "").replace(" (V1)", "").trim().toLowerCase();
    const key = Object.keys(permitsData).find(k => 
      k.replace(" (v1)", "").replace(" (V1)", "").trim().toLowerCase() === cleanName ||
      (cleanName.includes("open manhole") && k.includes("Manhole"))
    );
    return key ? permitsData[key] : null;
  };
  const permitData = getPermitDataFallback(selectedPermit);
  const questions = (templateDetail?.checklist_template?.questions && templateDetail.checklist_template.questions.length > 0)
    ? templateDetail.checklist_template.questions.map(q => q.question)
    : (permitData?.questions || []);
    
  const testRequired = (templateDetail?.fields_config?.filter(f => f.field_definition?.field_type === "number" && !f.field_definition?.key?.toLowerCase().includes("workmen") && !f.field_definition?.label?.toLowerCase().includes("workmen") && !f.field_definition?.key?.toLowerCase().includes("workman") && !f.field_definition?.label?.toLowerCase().includes("workman") && !f.field_definition?.key?.toLowerCase().includes("worker") && !f.field_definition?.label?.toLowerCase().includes("worker")) && templateDetail.fields_config.filter(f => f.field_definition?.field_type === "number" && !f.field_definition?.key?.toLowerCase().includes("workmen") && !f.field_definition?.label?.toLowerCase().includes("workmen") && !f.field_definition?.key?.toLowerCase().includes("workman") && !f.field_definition?.label?.toLowerCase().includes("workman") && !f.field_definition?.key?.toLowerCase().includes("worker") && !f.field_definition?.label?.toLowerCase().includes("worker")).length > 0)
    ? templateDetail.fields_config.filter(f => f.field_definition?.field_type === "number" && !f.field_definition?.key?.toLowerCase().includes("workmen") && !f.field_definition?.label?.toLowerCase().includes("workmen") && !f.field_definition?.key?.toLowerCase().includes("workman") && !f.field_definition?.label?.toLowerCase().includes("workman") && !f.field_definition?.key?.toLowerCase().includes("worker") && !f.field_definition?.label?.toLowerCase().includes("worker")).map((f, i) => ({ id: i + 1, gas: f.field_definition?.label, limit: "" }))
    : (permitData?.testRequired || null);

  const [testRequiredState, setTestRequiredState] = useState({});
  const [checklist, setChecklist] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadedImages, setUploadedImages] = useState({});

  // TBT Modal state
  const [isTbtModalOpen, setIsTbtModalOpen] = useState(false);
  const [tbtTopic, setTbtTopic] = useState("");
  const [attendees, setAttendees] = useState([
    { id: 1, name: "", contractorName: "Arkade developer", otherContractorName: "", designation: "", signed: false, signature: null }
  ]);
  const [signingAttendeeId, setSigningAttendeeId] = useState(null);
  const sigCanvas = useRef({});

  const projectId = resolveActiveProjectId?.() || null;
  const organizationId = resolveOrgId?.() || null;
  const currentUserId = resolveCurrentUserId?.() || null;

  const handleSaveSignature = () => {
    if (sigCanvas.current.isEmpty()) {
      alert("Please provide a signature first.");
      return;
    }
    const dataURL = sigCanvas.current.getCanvas().toDataURL('image/png');
    handleAttendeeChange(signingAttendeeId, "signature", dataURL);
    handleAttendeeChange(signingAttendeeId, "signed", true);
    setSigningAttendeeId(null);
  };

  const handleClearSignature = () => {
    sigCanvas.current.clear();
  };

  useEffect(() => {
    if (!permitId) {
      setChecklist(questions.reduce((acc, q, idx) => ({ ...acc, [idx]: "NA" }), {}));
      if (testRequired) {
        setTestRequiredState(testRequired.reduce((acc, test) => ({ ...acc, [test.id]: { reading: "", remark: "" } }), {}));
      }
    }
    setTbtTopic(selectedPermit);
  }, [selectedPermit, permitId, questions, testRequired]);

  useEffect(() => {
    const timer = setInterval(() => {
      setPerformanceOfWork((prev) => ({
        ...prev,
        dateTime: new Date().toLocaleString(),
      }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (isChecker && !permitId) {
      alert("Checker roles are not allowed to create permits.");
      navigate("/safety/permit-to-work");
    }
  }, [isChecker, permitId, navigate]);

  // Fetch templates and users on mount
  useEffect(() => {
    const fetchTemplatesAndUsers = async () => {
      try {
        const templatesRes = await listPTWTemplates();
        const templateList = Array.isArray(templatesRes?.data)
          ? templatesRes.data
          : templatesRes?.data?.results || [];
        setTemplates(templateList);

        if (templateList.length > 0 && !permitId) {
          // Find if General Work Permit exists, otherwise use the first template
          const hasGeneral = templateList.find(t => t.name === "General Work Permit" || t.name === "General Work Permit (v1)");
          setSelectedPermit(hasGeneral ? hasGeneral.name : templateList[0].name);
        }

        const usersPromise = projectId
          ? getUsersByProject(projectId)
          : organizationId
            ? getUsersByOrganization(organizationId)
            : Promise.resolve({ data: [] });
        const usersRes = await usersPromise;
        
        const data = usersRes?.data ?? usersRes;
        let usersList = [];
        if (Array.isArray(data)) usersList = data;
        else if (Array.isArray(data?.results)) usersList = data.results;
        else if (Array.isArray(data?.users)) usersList = data.users;
        else if (Array.isArray(data?.data)) usersList = data.data;
        setUsers(usersList.map(u => ({
          id: u.user?.id || u.id || u.user_id,
          name: u.user?.first_name || u.first_name
            ? `${u.user?.first_name || u.first_name} ${u.user?.last_name || u.last_name || ""}`.trim()
            : u.name || u.username || `User ${u.id}`,
          role: u.role || u.role_name || u.user_role || u.designation || ""
        })));
      } catch (err) {
        console.error("Failed to load templates/users", err);
      }
    };
    fetchTemplatesAndUsers();
  }, [projectId, organizationId, permitId]);

  // Load detailed template configuration when selectedPermit changes
  useEffect(() => {
    const resolveTemplate = async () => {
      if (!templates.length) return;
      const cleanName = selectedPermit.replace(" (v1)", "").replace(" (V1)", "").trim().toLowerCase();
      const codeKey = Object.keys(templateCodeMap).find(k => 
        k.replace(" (v1)", "").replace(" (V1)", "").trim().toLowerCase() === cleanName ||
        (cleanName.includes("open manhole") && k.includes("Manhole"))
      );
      const code = codeKey ? templateCodeMap[codeKey] : undefined;
      const tmpl = templates.find(t => 
        t.name === selectedPermit || 
        t.name.replace(" (v1)", "").replace(" (V1)", "").trim().toLowerCase() === cleanName ||
        (code && t.code === code)
      );
      if (tmpl) {
        setSelectedTemplateId(tmpl.id);
        try {
          const detailRes = await getPTWTemplate(tmpl.id);
          const detail = detailRes?.data || detailRes;
          setTemplateDetail(detail);
          const defaultFlow =
            (detail?.flow_options || []).find((x) => x.is_default)?.approval_flow ||
            detail?.flow_options?.[0]?.approval_flow;
          if (defaultFlow) {
            setSelectedFlowId(defaultFlow.id);
            const stages = defaultFlow.stages || [];
            const sortedStages = [...stages].sort((a, b) => a.sort_order - b.sort_order);
            const firstStage = sortedStages[0];
            if (firstStage) {
              const defaultChecker = users.find(u => 
                String(u.name || "").toLowerCase().includes("checker") || 
                String(u.role || "").toLowerCase().includes("checker")
              ) || users[0] || { id: currentUserId, name: loggedInUsername };
              
              setStageAssignments([
                {
                  flow_stage_id: firstStage.id,
                  assigned_user_id: defaultChecker.id,
                  assigned_user_name: defaultChecker.name,
                  assigned_role_name: firstStage.role_name || "Checker"
                }
              ]);
            }
          }
        } catch (err) {
          console.error("Failed to resolve template details", err);
        }
      }
    };
    resolveTemplate();
  }, [selectedPermit, templates, users, currentUserId, loggedInUsername]);

  useEffect(() => {
    const loadPermitData = async () => {
      if (!permitId) return;
      
      if (String(permitId).startsWith("LOCAL-")) {
        const existingPermits = JSON.parse(localStorage.getItem("localPermits") || "[]");
        const localPermit = existingPermits.find((p) => p.id === permitId);
        if (localPermit) {
          const fd = localPermit.form_data || {};
          let resolvedPermitName = "General Work Permit (v1)";
          const code = localPermit.template?.code || localPermit.template_code;
          if (code && codeToTemplateKeyMap[code]) {
            resolvedPermitName = codeToTemplateKeyMap[code];
          } else if (localPermit.template?.name) {
            resolvedPermitName = localPermit.template.name;
          } else if (fd.selectedPermit) {
            resolvedPermitName = fd.selectedPermit;
          }
          setSelectedPermit(resolvedPermitName);
          setManualFields({
            workLocationWing: fd.workLocationWing || "",
            workLocationFloor: fd.workLocationFloor || "",
            workLocationFlat: fd.workLocationFlat || "",
            workLocation: fd.workLocation || "",
            typeAndScopeOfWork: fd.typeAndScopeOfWork || "",
            numberOfWorkmen: fd.numberOfWorkmen || "",
            nameOfContractor: fd.nameOfContractor || fd.contractor_name || "MBLLP",
            otherContractorName: fd.otherContractorName || "",
          });
          setProvidedPPEs(fd.providedPPEs || {});
          setOtherPpeText(fd.otherPpeText || "");
          setPerformanceOfWork(fd.performanceOfWork || {});
          setChecklist(fd.checklist || {});
          setTestRequiredState(fd.testRequiredState || {});
          setUploadedImages(fd.uploadedImages || {});
          setAttendees(fd.attendees || []);
          if (fd.approvalData) {
            setApprovalData(prev => ({ ...prev, ...fd.approvalData }));
          }
          if (fd.rejectionCounts) {
            setRejectionCounts(fd.rejectionCounts);
          }
          setCurrentStatus(localPermit.current_status || "draft");
          setRejectionDescription(fd.rejectionDescription || "");
        }
      } else {
        try {
          const res = await getPermit(permitId);
          const serverPermit = res.data;
          if (serverPermit) {
            const fd = serverPermit.form_data || {};
            let resolvedPermitName = "General Work Permit (v1)";
            const code = serverPermit.template?.code;
            if (code && codeToTemplateKeyMap[code]) {
              resolvedPermitName = codeToTemplateKeyMap[code];
            } else if (serverPermit.template?.name) {
              resolvedPermitName = serverPermit.template.name;
            } else if (fd.selectedPermit) {
              resolvedPermitName = fd.selectedPermit;
            }
            setSelectedPermit(resolvedPermitName);
            setManualFields({
              workLocationWing: fd.workLocationWing || "",
              workLocationFloor: fd.workLocationFloor || "",
              workLocationFlat: fd.workLocationFlat || "",
              workLocation: fd.workLocation || "",
              typeAndScopeOfWork: fd.typeAndScopeOfWork || "",
              numberOfWorkmen: fd.numberOfWorkmen || "",
              nameOfContractor: fd.nameOfContractor || fd.contractor_name || "MBLLP",
              otherContractorName: fd.otherContractorName || "",
            });
            setProvidedPPEs(fd.providedPPEs || {});
            setOtherPpeText(fd.otherPpeText || "");
            setPerformanceOfWork(fd.performanceOfWork || {});
            setChecklist(fd.checklist || {});
            setTestRequiredState(fd.testRequiredState || {});
            setUploadedImages(fd.uploadedImages || {});
            setAttendees(fd.attendees || []);
            if (fd.approvalData) {
              setApprovalData(prev => ({ ...prev, ...fd.approvalData }));
            }
            if (fd.rejectionCounts) {
              setRejectionCounts(fd.rejectionCounts);
            }
            setCurrentStatus(serverPermit.current_status || "draft");
            setRejectionDescription(fd.rejectionDescription || serverPermit.last_rejection_remarks || "");
            if (serverPermit.current_stage) {
              const stageMap = {
                "release auth": 2,
                "auth contractor": 3,
                "verify ehs": 4,
                "handover": 5,
                "takeover": 6,
                "closure": 7
              };
              const step = stageMap[serverPermit.current_stage] || 1;
              setCurrentApprovalStep(step);
            }
          }
        } catch (err) {
          console.error("Failed to load server permit details", err);
        }
      }
    };
    
    loadPermitData();
  }, [permitId]);

  const buildChecklistResponse = () => {
    const questionsDb = templateDetail?.checklist_template?.questions || [];
    return Object.entries(checklist).map(([idxStr, answer]) => {
      const idx = parseInt(idxStr, 10);
      const qDb = questionsDb[idx];
      return {
        question_id: qDb ? qDb.id : idx + 1,
        answer: answer || "NA"
      };
    });
  };

  const handlePPEChange = (e) => setProvidedPPEs({ ...providedPPEs, [e.target.name]: e.target.checked });
  

  const handleManualFieldChange = (e) => {
    let value = e.target.value;
    const name = e.target.name;
    if (name === "numberOfWorkmen" && value !== "") {
      const num = parseInt(value, 10);
      if (num < 0) value = "0";
    }
    setManualFields((prev) => {
      const newState = { ...prev, [name]: value };
      if (['workLocationWing', 'workLocationFloor', 'workLocationFlat'].includes(name)) {
         const wing = newState.workLocationWing ? `Wing ${newState.workLocationWing}` : '';
         const floor = newState.workLocationFloor ? `Floor ${newState.workLocationFloor}` : '';
         const flat = newState.workLocationFlat ? `Flat/Area ${newState.workLocationFlat}` : '';
         newState.workLocation = [wing, floor, flat].filter(Boolean).join(", ");
      }
      return newState;
    });
  };

  const handlePerformanceChange = (e) => {
    let value = e.target.value;
    if (e.target.name === "mobileNumber") {
      value = value.replace(/\D/g, '').slice(0, 10);
    }
    setPerformanceOfWork({ ...performanceOfWork, [e.target.name]: value });
  };
  
  const handleApprovalChange = (e) => {
    let value = e.target.value;
    if (e.target.name.includes("Mobile")) {
      value = value.replace(/\D/g, '').slice(0, 10);
    }
    setApprovalData({ ...approvalData, [e.target.name]: value });
  };
  const handleChecklistChange = (idx, value) => setChecklist({ ...checklist, [idx]: value });
  
  const handleTestChange = (id, field, value) => {
    setTestRequiredState(prev => ({
      ...prev,
      [id]: { ...prev[id], [field]: value }
    }));
  };

  const handleImageUpload = (idx, e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const compressedUrl = await compressImage(reader.result);
        setUploadedImages(prev => ({ ...prev, [idx]: { name: file.name, url: compressedUrl } }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddAttendee = () => setAttendees(prev => [...prev, { id: prev.length ? Math.max(...prev.map(a => a.id)) + 1 : 1, name: "", contractorName: "Arkade developer", otherContractorName: "", designation: "", signed: false, signature: null }]);
  const handleAttendeeChange = (id, field, value) => setAttendees(prev => prev.map(a => a.id === id ? { ...a, [field]: value } : a));

  const ppeMapping = {
    safetyHelmet: 'Safety Helmet',
    safetyGoggles: 'Safety Goggles/Face Shield',
    earPlug: 'Ear plug/Ear Muff',
    dustMask: 'Dust Mask/Cansiter Mask',
    shoulderPad: 'Shoulder Pad',
    handGloves: 'Hand Gloves',
    highVisJacket: 'High Visibilty Reflective Jack',
    apron: 'Apron/Boiler Suit',
    safetyShoes: 'Safety Shoes',
    fullBodyHarness: 'Full Body Harness',
    fallArrestor: 'Fall Arrestor'
  };

  const handleApproveStep = async (e, stepIndex) => {
    e.preventDefault();
    if (currentApprovalStep === stepIndex) {
      // Validate mobile number
      const mobileFieldMap = {
        1: 'ehsMeasureMobile',
        2: 'releaseAuthMobile',
        3: 'authContractorMobile',
        4: 'verifyEhsMobile',
        5: 'notificationApplicantMobile',
        6: 'notificationSiteMobile',
        7: 'ehsClosureMobile'
      };
      
      const mobileKey = mobileFieldMap[stepIndex];
      const mobileVal = approvalData[mobileKey] || "";
      if (mobileVal.trim().length !== 10) {
        alert("Please enter exactly 10 digits for the Mobile Number before proceeding.");
        return;
      }

      if (currentApprovalStep === 7) {
        if (permitId) {
          if (String(permitId).startsWith("LOCAL-")) {
            const existingPermits = JSON.parse(localStorage.getItem("localPermits") || "[]");
            const updatedPermits = existingPermits.map(p => {
              if (p.id === permitId) {
                return { 
                  ...p, 
                  current_status: "approved", 
                  current_stage: "closed",
                  form_data: {
                    ...p.form_data,
                    approvalData: approvalData
                  }
                };
              }
              return p;
            });
            saveLocalPermitsSafely(updatedPermits);
            alert("Permit Approval Flow Completed Successfully! Permit is now Closed.");
            navigate("/safety/permit-to-work");
          } else {
            try {
              const payload = {
                form_data: {
                  ...manualFields,
                  providedPPEs,
                  otherPpeText,
                  performanceOfWork,
                  tbtTopic,
                  attendees,
                  checklist,
                  uploadedImages,
                  selectedPermit,
                  approvalData: approvalData,
                  rejectionCounts,
                  applicant_name: performanceOfWork.name || loggedInUsername,
                  contractor_name: manualFields.nameOfContractor === "Other" ? (manualFields.otherContractorName || "Other") : manualFields.nameOfContractor,
                  no_of_workmen: Number(manualFields.numberOfWorkmen || 0),
                  work_location: manualFields.workLocation || "Site Location",
                  work_description: manualFields.typeAndScopeOfWork || "Type and Scope of Work",
                  start_datetime: new Date().toISOString(),
                  end_datetime: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
                  ppe_required: Object.entries(providedPPEs)
                    .filter(([key, val]) => val && ppeMapping[key])
                    .map(([key]) => ppeMapping[key]),
                  emergency_contact: performanceOfWork.mobileNumber || "9999999999",
                  work_permit_number: generatePTWNumber(selectedPermit)
                }
              };
              await updatePermit(permitId, payload);
              await permitWorkflowAction(permitId, { action: "close" });
              alert("Permit Approval Flow Completed Successfully! Permit is now Closed.");
              navigate("/safety/permit-to-work");
            } catch (err) {
              console.error(err);
              alert("Failed to close permit on server: " + (err?.response?.data?.detail || err.message));
            }
          }
        } else {
          alert("Permit Approval Flow Completed Successfully!");
          navigate("/safety/permit-to-work");
        }
      } else {
        let nextStep = stepIndex + 1;
        const cName = (manualFields.nameOfContractor || "").toLowerCase();
        if ((cName === "arkade developer" || cName === "contractor 3" || cName === "other") && stepIndex === 1) {
            nextStep = 4;
        }
        
        if (permitId && !String(permitId).startsWith("LOCAL-")) {
          try {
            const nextStageName = nextStep === 2 ? "release auth" : nextStep === 3 ? "auth contractor" : nextStep === 4 ? "verify ehs" : nextStep === 5 ? "handover" : nextStep === 6 ? "takeover" : "closure";
            const payload = {
              form_data: {
                ...manualFields,
                providedPPEs,
                otherPpeText,
                performanceOfWork,
                tbtTopic,
                attendees,
                checklist,
                uploadedImages,
                selectedPermit,
                approvalData: approvalData,
                rejectionCounts,
                applicant_name: performanceOfWork.name || loggedInUsername,
                contractor_name: manualFields.nameOfContractor === "Other" ? (manualFields.otherContractorName || "Other") : manualFields.nameOfContractor,
                no_of_workmen: Number(manualFields.numberOfWorkmen || 0),
                work_location: manualFields.workLocation || "Site Location",
                work_description: manualFields.typeAndScopeOfWork || "Type and Scope of Work",
                start_datetime: new Date().toISOString(),
                end_datetime: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
                ppe_required: Object.entries(providedPPEs)
                  .filter(([key, val]) => val && ppeMapping[key])
                  .map(([key]) => ppeMapping[key]),
                emergency_contact: performanceOfWork.mobileNumber || "9999999999",
                work_permit_number: generatePTWNumber(selectedPermit)
              }
            };
            await updatePermit(permitId, payload);
          } catch (err) {
            console.error("Failed to save step progress to server", err);
          }
        }

        setCurrentApprovalStep(nextStep);
        if (permitId && String(permitId).startsWith("LOCAL-")) {
          const existingPermits = JSON.parse(localStorage.getItem("localPermits") || "[]");
          const updatedPermits = existingPermits.map(p => {
            if (p.id === permitId) {
              return { 
                ...p, 
                current_status: "in review", 
                current_stage: nextStep === 2 ? "release auth" : nextStep === 3 ? "auth contractor" : nextStep === 4 ? "verify ehs" : nextStep === 5 ? "handover" : nextStep === 6 ? "takeover" : "closure",
                form_data: {
                  ...p.form_data,
                  approvalData: approvalData
                }
              };
            }
            return p;
          });
          saveLocalPermitsSafely(updatedPermits);
        }
        const stepMap = { 1: "release-auth", 2: "auth-contractor", 3: "verify-ehs", 4: "notification-handover", 5: "notification-takeover", 6: "ehs-closure" };
        const cNameScroll = (manualFields.nameOfContractor || "").toLowerCase();
        if ((cNameScroll === "arkade developer" || cNameScroll === "contractor 3" || cNameScroll === "other") && stepIndex === 1) {
            scrollToSection("verify-ehs");
        } else {
            scrollToSection(stepMap[stepIndex]);
        }
      }
    }
  };

  const handleDeclineStep = (e, stepIndex) => {
    e.preventDefault();
    setShowRejectReasonInput(stepIndex);
    setTempRejectionReason("");
  };

  const handleConfirmDecline = async (e, stepIndex) => {
    e.preventDefault();
    const reason = tempRejectionReason.trim();
    if (!reason) {
      alert("Rejection description is required.");
      return;
    }
    setRejectionDescription(reason);
    setShowRejectReasonInput(null);
    setTempRejectionReason("");

    const currentCount = (rejectionCounts[stepIndex] || 0) + 1;
    const nextRejectionCounts = { ...rejectionCounts, [stepIndex]: currentCount };
    setRejectionCounts(nextRejectionCounts);

    if (permitId && !String(permitId).startsWith("LOCAL-")) {
      try {
        const payload = {
          form_data: {
            ...manualFields,
            providedPPEs,
            otherPpeText,
            performanceOfWork,
            tbtTopic,
            attendees,
            checklist,
            uploadedImages,
            selectedPermit,
            approvalData: approvalData,
            rejectionCounts: nextRejectionCounts,
            applicant_name: performanceOfWork.name || loggedInUsername,
            contractor_name: manualFields.nameOfContractor === "Other" ? (manualFields.otherContractorName || "Other") : manualFields.nameOfContractor,
            no_of_workmen: Number(manualFields.numberOfWorkmen || 0),
            work_location: manualFields.workLocation || "Site Location",
            work_description: manualFields.typeAndScopeOfWork || "Type and Scope of Work",
            start_datetime: new Date().toISOString(),
            end_datetime: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
            ppe_required: Object.entries(providedPPEs)
              .filter(([key, val]) => val && ppeMapping[key])
              .map(([key]) => ppeMapping[key]),
            emergency_contact: performanceOfWork.mobileNumber || "9999999999",
            work_permit_number: generatePTWNumber(selectedPermit)
          }
        };
        await updatePermit(permitId, payload);

        if (stepIndex === 6 || stepIndex === 7) {
          await permitWorkflowAction(permitId, { action: "reject", remarks: reason, step_index: stepIndex });
          alert("Permit rejected. Returning to Work Completion Handover.");
          navigate("/safety/permit-to-work");
          return;
        } else if (stepIndex === 5) {
          await permitWorkflowAction(permitId, { action: "reject", remarks: reason, step_index: stepIndex });
          alert("Permit rejected. Reverting to Work Completion stage.");
          navigate("/safety/permit-to-work");
          return;
        } else {
          if (currentCount >= 2) {
            await permitWorkflowAction(permitId, { action: "close", remarks: `Rejected twice at step ${stepIndex}: ${reason}`, step_index: stepIndex });
            alert("This step has been rejected 2 times. The permit is now closed.");
            navigate("/safety/permit-to-work");
            return;
          } else {
            await permitWorkflowAction(permitId, { action: "reject", remarks: reason, step_index: stepIndex });
            alert(`Permit rejected. Returning to maker for correction. 1 attempt remaining before closure.`);
            navigate("/safety/permit-to-work");
            return;
          }
        }
      } catch (err) {
        console.error("Failed to reject permit on server", err);
        alert("Failed to reject permit: " + (err?.response?.data?.detail || err.message));
        return;
      }
    }

    if ([1, 2, 3, 4].includes(stepIndex)) {
      if (currentCount >= 2) {
        alert("This step has been rejected 2 times. The permit is now closed.");
        navigate("/safety/permit-to-work");
        return;
      }

      alert(`Permit rejected. Returning to 4. Performance of Work for correction. You have 1 attempt remaining before closure.`);
      setIsApprovalMode(false);
      setActiveSection("performance");
      setTimeout(() => {
        document.getElementById("performance")?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else if (stepIndex === 6 || stepIndex === 7) {
      // Infinite loop back to Step 5
      alert("Permit rejected. Returning to Work Completion Handover.");
      setCurrentApprovalStep(5);
      scrollToSection("notification-handover");
    }
  };

  const handleCancelPermit = (e) => {
    e.preventDefault();
    if (window.confirm("Are you sure you want to cancel this permit's progress and start over?")) {
      alert("Permit progress has been cancelled. Returning to Step 1.");
      setCurrentApprovalStep(1);
      scrollToSection("ehs-measure");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    if (!isApprovalMode) {
      if (performanceOfWork.mobileNumber.length !== 10) {
        alert("Please enter exactly 10 digits for the Mobile Number in Performance of Work.");
        setIsSubmitting(false);
        return;
      }
      
      if (!selectedTemplateId || !selectedFlowId) {
        alert("Permit template or approval flow could not be resolved from database. Please check connection.");
        setIsSubmitting(false);
        return;
      }

      try {
        const payload = {
          template_id: Number(selectedTemplateId),
          selected_flow_id: Number(selectedFlowId),
          form_data: {
            ...manualFields,
            providedPPEs,
            otherPpeText,
            performanceOfWork,
            tbtTopic,
            attendees,
            checklist,
            testRequiredState,
            uploadedImages,
            selectedPermit,
            approvalData: approvalData,
            applicant_name: performanceOfWork.name || loggedInUsername,
            contractor_name: manualFields.nameOfContractor === "Other" ? (manualFields.otherContractorName || "Other") : manualFields.nameOfContractor,
            no_of_workmen: Number(manualFields.numberOfWorkmen || 0),
            work_location: manualFields.workLocation || "Site Location",
            work_description: manualFields.typeAndScopeOfWork || "Type and Scope of Work",
            start_datetime: new Date().toISOString(),
            end_datetime: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
            ppe_required: Object.entries(providedPPEs)
              .filter(([key, val]) => val && ppeMapping[key])
              .map(([key]) => ppeMapping[key]),
            emergency_contact: performanceOfWork.mobileNumber || "9999999999",
            work_permit_number: generatePTWNumber(selectedPermit)
          },
          checklist_response: buildChecklistResponse(),
          stage_assignments: stageAssignments.map(s => ({
            flow_stage_id: Number(s.flow_stage_id),
            assigned_user_id: Number(s.assigned_user_id),
            assigned_user_name: s.assigned_user_name || "",
            assigned_role_name: s.assigned_role_name || ""
          })),
          project_id: projectId || undefined,
          organization_id: organizationId || undefined
        };

        let res;
        if (permitId && !String(permitId).startsWith("LOCAL-")) {
          res = await updatePermit(permitId, payload);
        } else {
          res = await createPermit(payload);
        }

        const id = res?.data?.id;
        if (!id) {
          throw new Error("Failed to obtain permit ID from response");
        }

        await submitPermit(id);

        alert("Permit Created and Submitted Successfully!");
        setIsSubmitting(false);
        navigate("/safety/permit-to-work");
      } catch (err) {
        console.error("Failed to submit permit to database", err);
        const errMsg = err?.response?.data?.detail || JSON.stringify(err?.response?.data || {}) || err.message;
        alert("Failed to submit permit: " + errMsg);
        setIsSubmitting(false);
      }
    } else {
      alert("Permit Approval Flow Completed Successfully!");
      setIsSubmitting(false);
      navigate("/safety/permit-to-work");
    }
  };


  const scrollToSection = (id) => {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const shouldShowReleaseAndAuth = (manualFields.nameOfContractor || "").toLowerCase() !== "arkade developer" && (manualFields.nameOfContractor || "").toLowerCase() !== "contractor 3" && (manualFields.nameOfContractor || "").toLowerCase() !== "other";

  return (
    <div className="min-h-screen bg-gray-50 flex font-sans">
      
      {/* Left Sidebar - Document Outline */}
      <div className="w-64 flex-shrink-0 border-r border-gray-200 bg-white/50 hidden lg:block sticky top-0 h-screen overflow-y-auto">
        <div className="p-6">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-6">
            {isApprovalMode ? "Issue of Work Permit" : "Document Outline"}
          </h3>
          <nav className="space-y-1">
            
            {/* Creation Outline */}
            {/* Creation Outline */}
            {!isApprovalMode && (
              <>
                <button onClick={() => scrollToSection("configuration")} className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors ${activeSection === "configuration" ? "bg-gray-100 text-gray-900 font-semibold" : "text-gray-600 hover:bg-gray-50 font-medium"}`}>
                  <Layers className="h-4 w-4" /> Configuration
                </button>
                <button onClick={() => scrollToSection("details")} className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors ${activeSection === "details" ? "bg-gray-100 text-gray-900 font-semibold" : "text-gray-600 hover:bg-gray-50 font-medium"}`}>
                  <FileText className="h-4 w-4" /> Details & Info
                </button>
                <button onClick={() => scrollToSection("checkpoint")} className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors ${activeSection === "checkpoint" ? "bg-gray-100 text-gray-900 font-semibold" : "text-gray-600 hover:bg-gray-50 font-medium"}`}>
                  <CheckCircle2 className="h-4 w-4" /> Check Point
                </button>
                <button onClick={() => scrollToSection("performance")} className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors ${activeSection === "performance" ? "bg-gray-100 text-gray-900 font-semibold" : "text-gray-600 hover:bg-gray-50 font-medium"}`}>
                  <PenTool className="h-4 w-4" /> Performance of Work
                </button>
              </>
            )}

            {/* Approval Outline */}
            {isApprovalMode && (
              <>
                <button onClick={() => scrollToSection("ehs-measure")} className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors ${currentApprovalStep > 1 ? "text-green-600" : currentApprovalStep === 1 ? "bg-orange-50 text-orange-700 font-semibold" : "text-gray-400"}`}>
                  {currentApprovalStep > 1 ? <CheckCircle2 className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />} Check of EHS Measure
                </button>
                {shouldShowReleaseAndAuth && (
                  <>
                    <button onClick={() => scrollToSection("release-auth")} className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors ${currentApprovalStep > 2 ? "text-green-600" : currentApprovalStep === 2 ? "bg-orange-50 text-orange-700 font-semibold" : "text-gray-400"}`}>
                      {currentApprovalStep > 2 ? <CheckCircle2 className="h-4 w-4" /> : currentApprovalStep === 2 ? <FileSignature className="h-4 w-4" /> : <Lock className="h-4 w-4" />} Work Release Authority
                    </button>
                    <button onClick={() => scrollToSection("auth-contractor")} className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors ${currentApprovalStep > 3 ? "text-green-600" : currentApprovalStep === 3 ? "bg-orange-50 text-orange-700 font-semibold" : "text-gray-400"}`}>
                      {currentApprovalStep > 3 ? <CheckCircle2 className="h-4 w-4" /> : currentApprovalStep === 3 ? <UserCheck className="h-4 w-4" /> : <Lock className="h-4 w-4" />} Work Authorization
                    </button>
                  </>
                )}
                <button onClick={() => scrollToSection("verify-ehs")} className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors ${currentApprovalStep > 4 ? "text-green-600" : currentApprovalStep === 4 ? "bg-orange-50 text-orange-700 font-semibold" : "text-gray-400"}`}>
                  {currentApprovalStep > 4 ? <CheckCircle2 className="h-4 w-4" /> : currentApprovalStep === 4 ? <ShieldCheck className="h-4 w-4" /> : <Lock className="h-4 w-4" />} Verifying EHS
                </button>
                <div className="pt-6 pb-2">
                  <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                    Closure of Work Permit
                  </h3>
                </div>
                <button onClick={() => scrollToSection("notification-handover")} className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors ${currentApprovalStep > 5 ? "text-green-600" : currentApprovalStep === 5 ? "bg-orange-50 text-orange-700 font-semibold" : "text-gray-400"}`}>
                  {currentApprovalStep > 5 ? <CheckCircle2 className="h-4 w-4" /> : currentApprovalStep === 5 ? <ClipboardCheck className="h-4 w-4" /> : <Lock className="h-4 w-4" />} Work Completion Handover
                </button>
                <button onClick={() => scrollToSection("notification-takeover")} className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors ${currentApprovalStep > 6 ? "text-green-600" : currentApprovalStep === 6 ? "bg-orange-50 text-orange-700 font-semibold" : "text-gray-400"}`}>
                  {currentApprovalStep > 6 ? <CheckCircle2 className="h-4 w-4" /> : currentApprovalStep === 6 ? <ClipboardCheck className="h-4 w-4" /> : <Lock className="h-4 w-4" />} Work Completion Takeover
                </button>
                <button onClick={() => scrollToSection("ehs-closure")} className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors ${currentApprovalStep > 7 ? "text-green-600" : currentApprovalStep === 7 ? "bg-orange-50 text-orange-700 font-semibold" : "text-gray-400"}`}>
                  {currentApprovalStep > 7 ? <CheckCircle2 className="h-4 w-4" /> : currentApprovalStep === 7 ? <ShieldCheck className="h-4 w-4" /> : <Lock className="h-4 w-4" />} EHS Parameter's Closure
                </button>
              </>
            )}

          </nav>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
        <div className="max-w-4xl mx-auto space-y-8">
          
          <div className="flex items-center justify-between mb-2">
            <button type="button" onClick={() => navigate("/safety/permit-to-work")} className="text-gray-500 hover:text-gray-900 transition-colors">
              <ArrowLeft className="h-6 w-6" />
            </button>
             {!isApprovalMode && (!permitId || String(currentStatus).toLowerCase() === "draft" || String(currentStatus).toLowerCase() === "rejected") && (
              <button onClick={handleSubmit} className="flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-700 transition-all">
                <Save className="h-4 w-4" /> Submit Permit
              </button>
            )}
          </div>
          
          {rejectionDescription && !isApprovalMode && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm animate-fade-in">
              <div className="flex items-center gap-3">
                <span className="text-2xl">⚠️</span>
                <div>
                  <h4 className="font-bold text-red-800 text-sm">Permit Rejected</h4>
                  <p className="text-xs text-red-600">This permit has been sent back for correction. Click 'Description' to read the reason.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => alert(`Rejection Reason / Remarks:\n\n"${rejectionDescription}"`)}
                className="flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-red-700 transition-colors"
              >
                Description
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">

            {/* SECTIONS 1, 2, 3, 4 (Read-only in approval mode or when Maker views a submitted permit) */}
              <div className={(isApprovalMode || (permitId && String(currentStatus).toLowerCase() !== "rejected" && String(currentStatus).toLowerCase() !== "draft")) ? "opacity-90 pointer-events-none" : ""}>
                {/* 1. Permit Configuration */}
                <div id="configuration" className="rounded-2xl border border-gray-100 bg-white p-6 sm:p-8 shadow-sm">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-1 h-6 bg-orange-500 rounded-full"></div>
                    <h2 className="text-xl font-bold text-gray-900">1. Permit Configuration</h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-semibold text-gray-700">Types of Permit</label>
                      <div className="relative">
                        <select value={selectedPermit} onChange={(e) => setSelectedPermit(e.target.value)} className="w-full appearance-none rounded-xl border border-orange-500 bg-white p-3.5 pr-10 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20">
                          {templates.length > 0 ? (
                            templates.filter(t => !String(t.name || "").toLowerCase().includes("tbt")).map(t => (
                              <option key={t.id} value={t.name}>{t.name}</option>
                            ))
                          ) : (
                            Object.keys(permitsData).filter(name => !String(name || "").toLowerCase().includes("tbt")).map(permitName => (
                              <option key={permitName} value={permitName}>{permitName}</option>
                            ))
                          )}
                        </select>
                        <ChevronDown className="absolute right-3 top-3.5 h-5 w-5 text-gray-500 pointer-events-none" />
                      </div>
                    </div>

                  </div>

                  {/* Auto-Fetched Metadata Table */}
                  <div className="mt-6 border border-[#EAD5C8] rounded-xl overflow-hidden shadow-sm">
                    <table className="w-full text-sm text-left">
                      <tbody className="divide-y divide-[#EAD5C8]">
                        <tr className="divide-x divide-[#EAD5C8] bg-[#FDF5ED]">
                          <td className="p-3 w-1/2"><span className="font-bold text-gray-900">Format No.:</span> {permitData?.metadata?.formatNo || "ADL-OH&S-P001"}</td>
                          <td className="p-3 w-1/2"><span className="font-bold text-gray-900">Ref:</span> {permitData?.metadata?.ref || "ADL-OH&S-SOP-04"}</td>
                        </tr>
                        <tr className="divide-x divide-[#EAD5C8] bg-[#FDF5ED]">
                          <td className="p-3 w-1/2"><span className="font-bold text-gray-900">Issued Date:</span> {permitData?.metadata?.issuedDate || "1st September 25"}</td>
                          <td className="p-3 w-1/2"><span className="font-bold text-gray-900">Rev. No. & Date :</span> {permitData?.metadata?.revNoDate || "R0"}</td>
                        </tr>
                        <tr className="divide-x divide-[#EAD5C8] bg-[#FDF5ED]">
                          <td className="p-3 w-1/2"><span className="font-bold text-gray-900">Project:</span> <span className="ml-1 text-gray-700">{projectId || "ARKADE"}</span></td>
                          <td className="p-3 w-1/2"><span className="font-bold text-gray-900">PTW No.:</span> <span className="ml-1 text-gray-700">{generatePTWNumber(selectedPermit)}</span></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 2. Details & Specifications */}
                <div id="details" className="rounded-2xl border border-gray-100 bg-white p-6 sm:p-8 shadow-sm">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-1 h-6 bg-orange-500 rounded-full"></div>
                    <h2 className="text-xl font-bold text-gray-900">2. Details & Specifications</h2>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-semibold text-gray-700 flex items-center gap-2"><span className="text-orange-500">👤</span> Permit Applicant</label>
                      <input type="text" readOnly value={performanceOfWork.name} className="w-full rounded-xl border border-gray-100 bg-gray-50 p-3.5 text-sm text-gray-500 cursor-not-allowed" />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-semibold text-gray-700 flex items-center gap-2"><span className="text-orange-500">📍</span> Work Location <span className="text-red-500">*</span></label>
                      <div className="flex gap-2">
                        <select name="workLocationWing" value={manualFields.workLocationWing || ""} onChange={handleManualFieldChange} required className="w-1/3 rounded-xl border border-gray-200 bg-white p-3.5 text-sm text-gray-900 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none">
                          <option value="" disabled>Select Wing</option>
                          {["A", "B", "C", "D", "E", "F", "G", "NTA"].map(w => <option key={w} value={w}>{w}</option>)}
                        </select>
                        <select name="workLocationFloor" value={manualFields.workLocationFloor || ""} onChange={handleManualFieldChange} required className="w-1/3 rounded-xl border border-gray-200 bg-white p-3.5 text-sm text-gray-900 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none">
                          <option value="" disabled>Select Floor</option>
                          <option value="BASEMENT 2">BASEMENT 2</option>
                          <option value="BASEMENT 1">BASEMENT 1</option>
                          <option value="GROUNDFLOOR">GROUNDFLOOR</option>
                          {Array.from({length: 22}, (_, i) => `FLOOR NO ${i+1}`).map(f => <option key={f} value={f}>{f}</option>)}
                          <option value="TERRACE">TERRACE</option>
                        </select>
                        <input type="text" name="workLocationFlat" placeholder="Flat/Area" value={manualFields.workLocationFlat || ""} onChange={handleManualFieldChange} required className="w-1/3 rounded-xl border border-gray-200 bg-white p-3.5 text-sm text-gray-900 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none" />
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 md:col-span-2">
                      <label className="text-sm font-semibold text-gray-700 flex items-center gap-2"><span className="text-orange-500">📋</span> Type and Scope of work <span className="text-red-500">*</span></label>
                      <textarea name="typeAndScopeOfWork" placeholder="Enter type and scope of work..." rows={3} value={manualFields.typeAndScopeOfWork} onChange={handleManualFieldChange} required className="w-full rounded-xl border border-gray-200 bg-white p-3.5 text-sm text-gray-900 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none resize-none" />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-semibold text-gray-700">Name of Contractor</label>
                      <div className="relative">
                        <select name="nameOfContractor" value={manualFields.nameOfContractor} onChange={handleManualFieldChange} className="w-full appearance-none rounded-xl border border-gray-200 bg-white p-3.5 pr-10 text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500">
                          <option value="MBLLP">1. MBLLP</option>
                          <option value="Arkade developer">2. Arkade developer</option>
                          <option value="CONTRACTOR 3">3. CONTRACTOR 3</option>
                          <option value="Other">4. Other</option>
                        </select>
                        <ChevronDown className="absolute right-3 top-3.5 h-5 w-5 text-gray-500 pointer-events-none" />
                      </div>
                      {manualFields.nameOfContractor === "Other" && (
                        <input type="text" name="otherContractorName" placeholder="Enter Contractor Name" value={manualFields.otherContractorName || ""} onChange={handleManualFieldChange} required className="w-full mt-3 rounded-xl border border-gray-200 bg-white p-3.5 text-sm text-gray-900 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none" />
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-semibold text-gray-700">Number of Workmen</label>
                      <input type="number" name="numberOfWorkmen" placeholder="0" min="0" value={manualFields.numberOfWorkmen} onChange={handleManualFieldChange} className="w-full rounded-xl border border-gray-200 bg-white p-3.5 text-sm text-gray-900 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none" />
                    </div>
                  </div>

                  {/* Provided PPEs */}
                  <div className="mt-8 border-t border-gray-100 pt-6">
                    <h3 className="text-base font-semibold text-gray-900 mb-4">Provided PPEs</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {[
                        { name: "safetyHelmet", label: "Safety Helmet" },
                        { name: "safetyGoggles", label: "Safety Goggles / Face Shield" },
                        { name: "earPlug", label: "Ear plug / Ear Muff" },
                        { name: "dustMask", label: "Dust Mask / Canister Mask" },
                        { name: "shoulderPad", label: "Shoulder Pad" },
                        { name: "handGloves", label: "Hand Gloves" },
                        { name: "highVisJacket", label: "High Visibilty Reflective Jacket" },
                        { name: "apron", label: "Apron / Boiler Suit" },
                        { name: "safetyShoes", label: "Safety Shoes" },
                        { name: "fullBodyHarness", label: "Full Body Harness" },
                        { name: "fallArrestor", label: "Fall Arrestor" },
                      ].map((ppe) => (
                        <label key={ppe.name} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-all ${providedPPEs[ppe.name] ? "border-orange-500 bg-orange-50/50" : "border-gray-200 bg-white hover:border-orange-200"}`}>
                          <input type="checkbox" name={ppe.name} checked={!!providedPPEs[ppe.name]} onChange={handlePPEChange} className="h-4 w-4 cursor-pointer rounded border-gray-300 text-orange-600 focus:ring-orange-500" />
                          <span className="text-xs font-medium text-gray-700">{ppe.label}</span>
                        </label>
                      ))}

                      {/* Other Checkbox */}
                      <label className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-all ${providedPPEs.other ? "border-orange-500 bg-orange-50/50" : "border-gray-200 bg-white hover:border-orange-200"}`}>
                        <input type="checkbox" name="other" checked={!!providedPPEs.other} onChange={handlePPEChange} className="h-4 w-4 cursor-pointer rounded border-gray-300 text-orange-600 focus:ring-orange-500" />
                        <span className="text-xs font-medium text-gray-700">Other (Specify below)</span>
                      </label>
                    </div>

                    {/* Manual specification text box if Other is checked */}
                    {providedPPEs.other && (
                      <div className="mt-3">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Specify Other PPEs</label>
                        <input
                          type="text"
                          placeholder="Type other PPEs manually..."
                          value={otherPpeText}
                          onChange={(e) => setOtherPpeText(e.target.value)}
                          className="w-full mt-1 rounded-xl border border-gray-200 bg-white p-3.5 text-sm text-gray-900 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none"
                        />
                      </div>
                    )}
                  </div>

                  {/* Test Required Table (Only for Confined Space) */}
                  {testRequired && (
                    <div className="mt-8 border-t border-gray-100 pt-6">
                      <h3 className="text-base font-semibold text-gray-900 mb-4">TEST REQUIRED</h3>
                      <div className="overflow-x-auto rounded-xl border border-gray-200">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-orange-50 text-orange-900 font-semibold border-b border-gray-200">
                            <tr>
                              <th className="px-4 py-3 border-r border-gray-200">S.No</th>
                              <th className="px-4 py-3 border-r border-gray-200">Gas Test Result</th>
                              <th className="px-4 py-3 border-r border-gray-200">Permissible Limit (Without BA)</th>
                              <th className="px-4 py-3 border-r border-gray-200">Reading</th>
                              <th className="px-4 py-3">Remark</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200 bg-white text-gray-700">
                            {testRequired.map((test) => (
                              <tr key={test.id} className="hover:bg-gray-50">
                                <td className="px-4 py-3 border-r border-gray-200 font-medium">{test.id}</td>
                                <td className="px-4 py-3 border-r border-gray-200">{test.gas}</td>
                                <td className="px-4 py-3 border-r border-gray-200 bg-gray-50/50">{test.limit}</td>
                                <td className="px-4 py-3 border-r border-gray-200 p-0">
                                  <input type="text" value={testRequiredState[test.id]?.reading || ""} onChange={(e) => handleTestChange(test.id, "reading", e.target.value)} className="w-full h-full p-3 bg-transparent focus:outline-none focus:ring-1 focus:ring-orange-500" placeholder="Enter reading" />
                                </td>
                                <td className="px-4 py-3 p-0">
                                  <input type="text" value={testRequiredState[test.id]?.remark || ""} onChange={(e) => handleTestChange(test.id, "remark", e.target.value)} className="w-full h-full p-3 bg-transparent focus:outline-none focus:ring-1 focus:ring-orange-500" placeholder="Enter remark" />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>

                {/* 3. check point */}
                <div id="checkpoint" className="rounded-2xl bg-white p-0 shadow-sm overflow-hidden">
                  <div className="p-6 sm:p-8 border-b border-gray-100">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-1 h-6 bg-orange-500 rounded-full"></div>
                      <h2 className="text-xl font-bold text-gray-900">3. Check Point</h2>
                    </div>
                    <p className="text-sm text-gray-500">Check and verify each item before filling work permit.</p>
                  </div>

                  <div className="divide-y divide-gray-100">
                    {questions.map((q, idx) => (
                      <React.Fragment key={idx}>
                        {selectedPermit === "Blasting Work Permit (v1)" && idx === 0 && (
                          <div className="bg-orange-50 border-y border-orange-100 px-6 py-4 flex items-center gap-3">
                            <div className="w-1.5 h-6 bg-orange-600 rounded-full"></div>
                            <h3 className="text-lg font-bold text-orange-900 tracking-wide uppercase">A. Before Blasting</h3>
                          </div>
                        )}
                        {selectedPermit === "Blasting Work Permit (v1)" && idx === 20 && (
                          <div className="bg-orange-50 border-y border-orange-100 px-6 py-4 flex items-center gap-3 mt-4">
                            <div className="w-1.5 h-6 bg-orange-600 rounded-full"></div>
                            <h3 className="text-lg font-bold text-orange-900 tracking-wide uppercase">B. After Blasting</h3>
                          </div>
                        )}
                      <div className="p-6 sm:p-8 hover:bg-gray-50/50 transition-colors">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
                          
                          <div className="flex items-start gap-4">
                            <div className="flex-shrink-0 flex items-center justify-center w-8 h-8 rounded-full bg-orange-100 text-orange-600 font-bold text-sm">
                              {selectedPermit === "Blasting Work Permit (v1)" && idx >= 20 ? idx - 19 : idx + 1}
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-gray-900 mb-4">{q}</p>
                              <div className="flex items-center gap-2">
                                {['Yes', 'No', 'NA'].map((opt) => (
                                  <button key={opt} type="button" onClick={() => handleChecklistChange(idx, opt)} className={`px-5 py-1.5 rounded-full text-sm font-medium border transition-all ${checklist[idx] === opt ? "bg-orange-500 border-orange-500 text-white shadow-sm" : "bg-white border-gray-200 text-gray-600 hover:border-gray-300"}`}>
                                    {opt}
                                  </button>
                                ))}
                              </div>
                              
                              {/* TBT Attendance Box for Q1 */}
                              {idx === 0 && (
                                <div onClick={() => setIsTbtModalOpen(true)} className={`mt-4 inline-flex items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 cursor-pointer hover:bg-orange-100 transition-colors ${isApprovalMode ? "pointer-events-auto" : ""}`}>
                                  <ClipboardCheck className="h-4 w-4 text-orange-600" />
                                  <span className="text-sm font-semibold text-orange-700">Fill Digital TBT Attendance Sheet (TBT TRAINING.xlsx Template)</span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="sm:ml-auto relative flex flex-col items-end gap-2">
                            <label className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${uploadedImages[idx] ? "border-green-500 text-green-600 bg-green-50" : (idx === 0 ? "border-red-200 text-red-600 hover:bg-red-50" : "border-gray-200 text-gray-600 hover:bg-gray-50")}`}>
                              <ImageIcon className="h-4 w-4" />
                              {uploadedImages[idx] ? "Image Uploaded" : `Add Image ${idx === 0 ? "*" : ""}`}
                              <input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(idx, e)} />
                            </label>
                            {uploadedImages[idx] && (
                              <a 
                                href={uploadedImages[idx].url} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className={`text-xs font-semibold text-blue-600 hover:text-blue-800 underline transition-colors ${isApprovalMode ? "pointer-events-auto" : ""}`}
                              >
                                View Image
                              </a>
                            )}
                          </div>

                        </div>
                      </div>
                      </React.Fragment>
                    ))}
                  </div>
                </div>
                {/* 4. Performance of Work */}
                <div id="performance" className="rounded-2xl border border-gray-100 bg-white p-6 sm:p-8 shadow-sm">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-1 h-6 bg-orange-500 rounded-full"></div>
                    <h2 className="text-xl font-bold text-gray-900">4. Performance of Work</h2>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Name</label>
                        <input type="text" readOnly value={performanceOfWork.name} className="w-full rounded-xl border border-gray-100 bg-gray-50 p-3.5 text-sm text-gray-500 cursor-not-allowed" />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Date & Time</label>
                        <input type="text" readOnly value={performanceOfWork.dateTime} className="w-full rounded-xl border border-gray-100 bg-gray-50 p-3.5 text-sm text-gray-500 cursor-not-allowed" />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-sm font-semibold text-gray-700">Mobile Number <span className="text-red-500">*</span></label>
                        <input type="tel" name="mobileNumber" value={performanceOfWork.mobileNumber} onChange={handlePerformanceChange} required className="w-full rounded-xl border border-gray-200 p-3.5 text-sm focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none" placeholder="+91 XXXXX XXXXX" />
                      </div>
                    </div>
                    <SignaturePad 
                      label="Digital Signature" 
                      value={performanceOfWork.signature} 
                      onChange={(val) => setPerformanceOfWork(prev => ({ ...prev, signature: val }))} 
                    />
                  </div>
                </div>
              </div>

            {/* NEW APPROVAL WORKFLOW SECTIONS */}
            {isApprovalMode && (
              <div className="space-y-8">
                {/* 1. Check of EHS Measure */}
                <div id="ehs-measure" className={`rounded-2xl border bg-white p-6 sm:p-8 shadow-sm relative overflow-hidden transition-all duration-300 ${currentApprovalStep === 1 ? 'border-orange-200 ring-2 ring-orange-500/20' : currentApprovalStep > 1 ? 'border-green-200' : 'border-gray-100 opacity-60'}`}>
                  {currentApprovalStep < 1 && <div className="absolute inset-0 bg-gray-50/50 z-10 flex items-center justify-center backdrop-blur-[1px]"><div className="bg-white/90 px-4 py-2 rounded-full shadow-sm text-sm font-semibold text-gray-500 flex items-center gap-2"><Lock className="h-4 w-4" /> Locked</div></div>}
                  <div className="flex items-center gap-3 mb-6">
                    <div className={`w-1 h-6 rounded-full ${currentApprovalStep > 1 ? 'bg-green-500' : 'bg-orange-500'}`}></div>
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">1. Check of EHS Measure</h2>
                      <p className="text-sm text-gray-500 mt-2 leading-relaxed">Identified EHS measure/isolation actions: The precaution and safe condition mentioned in checkpoints have been verified & satisfactory and allowed to work.</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Name</label>
                        <input type="text" name="ehsMeasureName" value={approvalData.ehsMeasureName} readOnly className="w-full rounded-xl border border-gray-100 bg-gray-50 p-3.5 text-sm text-gray-500 cursor-not-allowed" />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</label>
                        <input type="text" name="ehsMeasureDate" value={approvalData.ehsMeasureDate} className="w-full rounded-xl border border-gray-100 bg-gray-50 p-3.5 text-sm text-gray-500 cursor-not-allowed" readOnly />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-sm font-semibold text-gray-700">Mobile Number <span className="text-red-500">*</span></label>
                        <input type="tel" name="ehsMeasureMobile" value={approvalData.ehsMeasureMobile} onChange={handleApprovalChange} disabled={currentApprovalStep !== 1} required={currentApprovalStep === 1} className="w-full rounded-xl border border-gray-200 p-3.5 text-sm focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none disabled:bg-gray-50 disabled:text-gray-500" placeholder="+91 XXXXX XXXXX" />
                      </div>
                    </div>
                    <div className={currentApprovalStep !== 1 ? "opacity-50 pointer-events-none" : ""}>
                      <SignaturePad 
                        label="Contractor EHS Signature" 
                        value={approvalData.ehsMeasureSignature}
                        onChange={(val) => setApprovalData(prev => ({ ...prev, ehsMeasureSignature: val }))}
                      />
                    </div>
                  </div>
                  <div className="mt-6 mb-2 p-3 bg-red-50 border border-red-100 rounded-lg">
                    <p className="text-xs text-red-600 font-medium">
                      * ADL safety engineer is authorized to visit and cross check safety measure at permit locations and in case of non-adherance, can STOP the work.
                    </p>
                  </div>
                  {currentApprovalStep === 1 && (
                    <div className="mt-8 pt-6 border-t border-gray-100 space-y-4">
                      <div className="flex justify-end gap-3">
                        <button type="button" onClick={(e) => handleDeclineStep(e, 1)} className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-semibold transition-colors">
                          <XCircle className="h-4 w-4" /> Reject
                        </button>
                        <button type="button" onClick={(e) => handleApproveStep(e, 1)} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 text-white hover:bg-green-700 font-semibold transition-colors">
                          <Check className="h-4 w-4" /> Approve & Continue
                        </button>
                      </div>
                      {showRejectReasonInput === 1 && (
                        <div className="p-4 border border-red-200 rounded-xl bg-red-50/50 space-y-3 mt-4">
                          <label className="text-sm font-semibold text-red-800">Reason for Rejection</label>
                          <textarea
                            placeholder="Type the rejection description here..."
                            value={tempRejectionReason}
                            onChange={(e) => setTempRejectionReason(e.target.value)}
                            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-900 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none resize-none"
                            rows={2}
                          />
                          <div className="flex gap-2 justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                setShowRejectReasonInput(null);
                                setTempRejectionReason("");
                              }}
                              className="px-4 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-semibold"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleConfirmDecline(e, 1)}
                              className="px-4 py-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 text-xs font-semibold"
                            >
                              Confirm Rejection
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  {currentApprovalStep > 1 && (
                    <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-100">
                      <button type="button" onClick={handleCancelPermit} className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-semibold transition-colors">
                        <XCircle className="h-4 w-4" /> Cancel Permit
                      </button>
                    </div>
                  )}
                </div>

                {/* 2. Work Release Authority & 3. Work Authorization */}
                {shouldShowReleaseAndAuth && (
                  <>
                    {/* 2. Work Release Authority */}
                    <div id="release-auth" className={`rounded-2xl border bg-white p-6 sm:p-8 shadow-sm relative overflow-hidden transition-all duration-300 ${currentApprovalStep === 2 ? 'border-orange-200 ring-2 ring-orange-500/20' : currentApprovalStep > 2 ? 'border-green-200' : 'border-gray-100 opacity-60'}`}>
                      {currentApprovalStep < 2 && <div className="absolute inset-0 bg-gray-50/50 z-10 flex items-center justify-center backdrop-blur-[1px]"><div className="bg-white/90 px-4 py-2 rounded-full shadow-sm text-sm font-semibold text-gray-500 flex items-center gap-2"><Lock className="h-4 w-4" /> Locked</div></div>}
                      <div className="flex items-center gap-3 mb-6">
                        <div className={`w-1 h-6 rounded-full ${currentApprovalStep > 2 ? 'bg-green-500' : 'bg-orange-500'}`}></div>
                        <div>
                          <h2 className="text-xl font-bold text-gray-900">2. Work Release Authority</h2>
                          <p className="text-sm text-gray-500 mt-2 leading-relaxed">Authorized person (contractor)</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-6">
                          <div className="flex flex-col gap-2">
                            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Name</label>
                            <input type="text" name="releaseAuthName" value={approvalData.releaseAuthName} readOnly className="w-full rounded-xl border border-gray-100 bg-gray-50 p-3.5 text-sm text-gray-500 cursor-not-allowed" />
                          </div>
                          <div className="flex flex-col gap-2">
                            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</label>
                            <input type="text" name="releaseAuthDate" value={approvalData.releaseAuthDate} className="w-full rounded-xl border border-gray-100 bg-gray-50 p-3.5 text-sm text-gray-500 cursor-not-allowed" readOnly />
                          </div>
                          <div className="flex flex-col gap-2">
                            <label className="text-sm font-semibold text-gray-700">Mobile Number <span className="text-red-500">*</span></label>
                            <input type="tel" name="releaseAuthMobile" value={approvalData.releaseAuthMobile} onChange={handleApprovalChange} disabled={currentApprovalStep !== 2} required={currentApprovalStep === 2} className="w-full rounded-xl border border-gray-200 p-3.5 text-sm focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none disabled:bg-gray-50 disabled:text-gray-500" placeholder="+91 XXXXX XXXXX" />
                          </div>
                        </div>
                        <div className={currentApprovalStep !== 2 ? "opacity-50 pointer-events-none" : ""}>
                          <SignaturePad 
                            label="ADL Site Team Signature" 
                            value={approvalData.releaseAuthSignature}
                            onChange={(val) => setApprovalData(prev => ({ ...prev, releaseAuthSignature: val }))}
                          />
                        </div>
                      </div>
                      <div className="mt-6 mb-2 p-3 bg-red-50 border border-red-100 rounded-lg">
                        <p className="text-xs text-red-600 font-medium">
                          * ADL safety engineer is authorized to visit and cross check safety measure at permit locations and in case of non-adherance, can STOP the work.
                        </p>
                      </div>
                      {currentApprovalStep === 2 && (
                        <div className="mt-8 pt-6 border-t border-gray-100 space-y-4">
                          <div className="flex justify-end gap-3">
                            <button type="button" onClick={(e) => handleDeclineStep(e, 2)} className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-semibold transition-colors">
                              <XCircle className="h-4 w-4" /> Reject
                            </button>
                            <button type="button" onClick={(e) => handleApproveStep(e, 2)} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 text-white hover:bg-green-700 font-semibold transition-colors">
                              <Check className="h-4 w-4" /> Approve & Continue
                            </button>
                          </div>
                          {showRejectReasonInput === 2 && (
                            <div className="p-4 border border-red-200 rounded-xl bg-red-50/50 space-y-3 mt-4">
                              <label className="text-sm font-semibold text-red-800">Reason for Rejection</label>
                              <textarea
                                placeholder="Type the rejection description here..."
                                value={tempRejectionReason}
                                onChange={(e) => setTempRejectionReason(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-900 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none resize-none"
                                rows={2}
                              />
                              <div className="flex gap-2 justify-end">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowRejectReasonInput(null);
                                    setTempRejectionReason("");
                                  }}
                                  className="px-4 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-semibold"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => handleConfirmDecline(e, 2)}
                                  className="px-4 py-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 text-xs font-semibold"
                                >
                                  Confirm Rejection
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                      {currentApprovalStep > 2 && (
                        <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-100">
                          <button type="button" onClick={handleCancelPermit} className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-semibold transition-colors">
                            <XCircle className="h-4 w-4" /> Cancel Permit
                          </button>
                        </div>
                      )}
                    </div>

                    {/* 3. Work Authorization From Contractor */}
                    <div id="auth-contractor" className={`rounded-2xl border bg-white p-6 sm:p-8 shadow-sm relative overflow-hidden transition-all duration-300 ${currentApprovalStep === 3 ? 'border-orange-200 ring-2 ring-orange-500/20' : currentApprovalStep > 3 ? 'border-green-200' : 'border-gray-100 opacity-60'}`}>
                      {currentApprovalStep < 3 && <div className="absolute inset-0 bg-gray-50/50 z-10 flex items-center justify-center backdrop-blur-[1px]"><div className="bg-white/90 px-4 py-2 rounded-full shadow-sm text-sm font-semibold text-gray-500 flex items-center gap-2"><Lock className="h-4 w-4" /> Locked</div></div>}
                      <div className="flex items-center gap-3 mb-6">
                        <div className={`w-1 h-6 rounded-full ${currentApprovalStep > 3 ? 'bg-green-500' : 'bg-orange-500'}`}></div>
                        <div>
                          <h2 className="text-xl font-bold text-gray-900">3. Work Authorization</h2>
                          <p className="text-sm text-gray-500 mt-2 leading-relaxed">Additional Safety Precautions/Remarks:</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-6">
                          <div className="flex flex-col gap-2">
                            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Name</label>
                            <input type="text" name="authContractorName" value={approvalData.authContractorName} readOnly className="w-full rounded-xl border border-gray-100 bg-gray-50 p-3.5 text-sm text-gray-500 cursor-not-allowed" />
                          </div>
                          <div className="flex flex-col gap-2">
                            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</label>
                            <input type="text" name="authContractorDate" value={approvalData.authContractorDate} className="w-full rounded-xl border border-gray-100 bg-gray-50 p-3.5 text-sm text-gray-500 cursor-not-allowed" readOnly />
                          </div>
                          <div className="flex flex-col gap-2">
                            <label className="text-sm font-semibold text-gray-700">Mobile Number <span className="text-red-500">*</span></label>
                            <input type="tel" name="authContractorMobile" value={approvalData.authContractorMobile} onChange={handleApprovalChange} disabled={currentApprovalStep !== 3} required={currentApprovalStep === 3} className="w-full rounded-xl border border-gray-200 p-3.5 text-sm focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none disabled:bg-gray-50 disabled:text-gray-500" placeholder="+91 XXXXX XXXXX" />
                          </div>
                        </div>
                        <div className={currentApprovalStep !== 3 ? "opacity-50 pointer-events-none" : ""}>
                          <SignaturePad 
                            label="Contractor Incharge Signature" 
                            value={approvalData.authContractorSignature}
                            onChange={(val) => setApprovalData(prev => ({ ...prev, authContractorSignature: val }))}
                          />
                        </div>
                      </div>
                      <div className="mt-6 mb-2 p-3 bg-red-50 border border-red-100 rounded-lg">
                        <p className="text-xs text-red-600 font-medium">
                          * ADL safety engineer is authorized to visit and cross check safety measure at permit locations and in case of non-adherance, can STOP the work.
                        </p>
                      </div>
                      {currentApprovalStep === 3 && (
                        <div className="mt-8 pt-6 border-t border-gray-100 space-y-4">
                          <div className="flex justify-end gap-3">
                            <button type="button" onClick={(e) => handleDeclineStep(e, 3)} className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-semibold transition-colors">
                              <XCircle className="h-4 w-4" /> Reject
                            </button>
                            <button type="button" onClick={(e) => handleApproveStep(e, 3)} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 text-white hover:bg-green-700 font-semibold transition-colors">
                              <Check className="h-4 w-4" /> Approve & Continue
                            </button>
                          </div>
                          {showRejectReasonInput === 3 && (
                            <div className="p-4 border border-red-200 rounded-xl bg-red-50/50 space-y-3 mt-4">
                              <label className="text-sm font-semibold text-red-800">Reason for Rejection</label>
                              <textarea
                                placeholder="Type the rejection description here..."
                                value={tempRejectionReason}
                                onChange={(e) => setTempRejectionReason(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-900 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none resize-none"
                                rows={2}
                              />
                              <div className="flex gap-2 justify-end">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowRejectReasonInput(null);
                                    setTempRejectionReason("");
                                  }}
                                  className="px-4 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-semibold"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => handleConfirmDecline(e, 3)}
                                  className="px-4 py-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 text-xs font-semibold"
                                >
                                  Confirm Rejection
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                      {currentApprovalStep > 3 && (
                        <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-100">
                          <button type="button" onClick={handleCancelPermit} className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-semibold transition-colors">
                            <XCircle className="h-4 w-4" /> Cancel Permit
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* 4. Verifying EHS Parameter's */}
                <div id="verify-ehs" className={`rounded-2xl border bg-white p-6 sm:p-8 shadow-sm relative overflow-hidden transition-all duration-300 ${currentApprovalStep === 4 ? 'border-orange-200 ring-2 ring-orange-500/20' : currentApprovalStep > 4 ? 'border-green-200' : 'border-gray-100 opacity-60'}`}>
                  {currentApprovalStep < 4 && <div className="absolute inset-0 bg-gray-50/50 z-10 flex items-center justify-center backdrop-blur-[1px]"><div className="bg-white/90 px-4 py-2 rounded-full shadow-sm text-sm font-semibold text-gray-500 flex items-center gap-2"><Lock className="h-4 w-4" /> Locked</div></div>}
                  <div className="flex items-center gap-3 mb-6">
                    <div className={`w-1 h-6 rounded-full ${currentApprovalStep > 4 ? 'bg-green-500' : 'bg-orange-500'}`}></div>
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">4. Verifying EHS Parameter's</h2>
                      <p className="text-sm text-gray-500 mt-2 leading-relaxed">All EHS parameter's are complied</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Name</label>
                        <input type="text" name="verifyEhsName" value={approvalData.verifyEhsName} readOnly className="w-full rounded-xl border border-gray-100 bg-gray-50 p-3.5 text-sm text-gray-500 cursor-not-allowed" />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</label>
                        <input type="text" name="verifyEhsDate" value={approvalData.verifyEhsDate} className="w-full rounded-xl border border-gray-100 bg-gray-50 p-3.5 text-sm text-gray-500 cursor-not-allowed" readOnly />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-sm font-semibold text-gray-700">Mobile Number <span className="text-red-500">*</span></label>
                        <input type="tel" name="verifyEhsMobile" value={approvalData.verifyEhsMobile} onChange={handleApprovalChange} disabled={currentApprovalStep !== 4} required={currentApprovalStep === 4} className="w-full rounded-xl border border-gray-200 p-3.5 text-sm focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none disabled:bg-gray-50 disabled:text-gray-500" placeholder="+91 XXXXX XXXXX" />
                      </div>
                    </div>
                    <div className={currentApprovalStep !== 4 ? "opacity-50 pointer-events-none" : ""}>
                      <SignaturePad 
                        label="ADL Safety Engineer Signature" 
                        value={approvalData.verifyEhsSignature}
                        onChange={(val) => setApprovalData(prev => ({ ...prev, verifyEhsSignature: val }))}
                      />
                    </div>
                  </div>
                  <div className="mt-6 mb-2 p-3 bg-red-50 border border-red-100 rounded-lg">
                    <p className="text-xs text-red-600 font-medium">
                      * ADL safety engineer is authorized to visit and cross check safety measure at permit locations and in case of non-adherance, can STOP the work.
                    </p>
                  </div>
                  {currentApprovalStep === 4 && (
                    <div className="mt-8 pt-6 border-t border-gray-100 space-y-4">
                      <div className="flex justify-end gap-3">
                        <button type="button" onClick={(e) => handleDeclineStep(e, 4)} className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-semibold transition-colors">
                          <XCircle className="h-4 w-4" /> Reject
                        </button>
                        <button type="button" onClick={(e) => handleApproveStep(e, 4)} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 text-white hover:bg-green-700 font-semibold transition-colors">
                          <Check className="h-4 w-4" /> Approve & Continue
                        </button>
                      </div>
                      {showRejectReasonInput === 4 && (
                        <div className="p-4 border border-red-200 rounded-xl bg-red-50/50 space-y-3 mt-4">
                          <label className="text-sm font-semibold text-red-800">Reason for Rejection</label>
                          <textarea
                            placeholder="Type the rejection description here..."
                            value={tempRejectionReason}
                            onChange={(e) => setTempRejectionReason(e.target.value)}
                            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-900 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none resize-none"
                            rows={2}
                          />
                          <div className="flex gap-2 justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                setShowRejectReasonInput(null);
                                setTempRejectionReason("");
                              }}
                              className="px-4 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-semibold"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleConfirmDecline(e, 4)}
                              className="px-4 py-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 text-xs font-semibold"
                            >
                              Confirm Rejection
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  {currentApprovalStep > 4 && (
                    <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-100">
                      <button type="button" onClick={handleCancelPermit} className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-semibold transition-colors">
                        <XCircle className="h-4 w-4" /> Cancel Permit
                      </button>
                    </div>
                  )}
                </div>

                {/* 5. Notification of Completion (Handover) */}
                <div id="notification-handover" className={`rounded-2xl border bg-white p-6 sm:p-8 shadow-sm relative overflow-hidden transition-all duration-300 ${currentApprovalStep === 5 ? 'border-orange-200 ring-2 ring-orange-500/20' : currentApprovalStep > 5 ? 'border-green-200' : 'border-gray-100 opacity-60'}`}>
                  {currentApprovalStep < 5 && <div className="absolute inset-0 bg-gray-50/50 z-10 flex items-center justify-center backdrop-blur-[1px]"><div className="bg-white/90 px-4 py-2 rounded-full shadow-sm text-sm font-semibold text-gray-500 flex items-center gap-2"><Lock className="h-4 w-4" /> Locked</div></div>}
                  <div className="flex items-center gap-3 mb-6">
                    <div className={`w-1 h-6 rounded-full ${currentApprovalStep > 5 ? 'bg-green-500' : 'bg-orange-500'}`}></div>
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">5. Work Completion Handover</h2>
                      <p className="text-sm text-gray-500 mt-2 leading-relaxed">All EHS parameter's are complied</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Name (PM / Engineer / Task Incharge)</label>
                        <input type="text" name="notificationApplicantName" value={approvalData.notificationApplicantName} readOnly className="w-full rounded-xl border border-gray-100 bg-gray-50 p-3.5 text-sm text-gray-500 cursor-not-allowed" />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</label>
                        <input type="text" name="notificationApplicantDate" value={approvalData.notificationApplicantDate} className="w-full rounded-xl border border-gray-100 bg-gray-50 p-3.5 text-sm text-gray-500 cursor-not-allowed" readOnly />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-sm font-semibold text-gray-700">Mobile Number <span className="text-red-500">*</span></label>
                        <input type="tel" name="notificationApplicantMobile" value={approvalData.notificationApplicantMobile} onChange={handleApprovalChange} disabled={currentApprovalStep !== 5} required={currentApprovalStep === 5} className="w-full rounded-xl border border-gray-200 p-3.5 text-sm focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none disabled:bg-gray-50 disabled:text-gray-500" placeholder="+91 XXXXX XXXXX" />
                      </div>
                    </div>
                    <div className={currentApprovalStep !== 5 ? "opacity-50 pointer-events-none" : ""}>
                      <SignaturePad 
                        label="Contractor Applicant Signature" 
                        value={approvalData.notificationApplicantSignature}
                        onChange={(val) => setApprovalData(prev => ({ ...prev, notificationApplicantSignature: val }))}
                      />
                    </div>
                  </div>
                  <div className="mt-6 mb-2 p-3 bg-red-50 border border-red-100 rounded-lg">
                    <p className="text-xs text-red-600 font-medium">
                      * ADL safety engineer is authorized to visit and cross check safety measure at permit locations and in case of non-adherance, can STOP the work.
                    </p>
                  </div>
                  
                  {currentApprovalStep === 5 && (
                    <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-100">
                      <button type="button" onClick={(e) => handleApproveStep(e, 5)} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 text-white hover:bg-orange-700 font-semibold transition-colors">
                        <Upload className="h-4 w-4" /> Submit
                      </button>
                    </div>
                  )}
                </div>

                {/* 6. Notification of Completion (Takeover) */}
                <div id="notification-takeover" className={`rounded-2xl border bg-white p-6 sm:p-8 shadow-sm relative overflow-hidden transition-all duration-300 ${currentApprovalStep === 6 ? 'border-orange-200 ring-2 ring-orange-500/20' : currentApprovalStep > 6 ? 'border-green-200' : 'border-gray-100 opacity-60'}`}>
                  {currentApprovalStep < 6 && <div className="absolute inset-0 bg-gray-50/50 z-10 flex items-center justify-center backdrop-blur-[1px]"><div className="bg-white/90 px-4 py-2 rounded-full shadow-sm text-sm font-semibold text-gray-500 flex items-center gap-2"><Lock className="h-4 w-4" /> Locked</div></div>}
                  <div className="flex items-center gap-3 mb-6">
                    <div className={`w-1 h-6 rounded-full ${currentApprovalStep > 6 ? 'bg-green-500' : 'bg-orange-500'}`}></div>
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">6. Work Completion Takeover</h2>
                      <p className="text-sm text-gray-500 mt-1">ADL Site Team</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Name (PM / Engineer / Task Incharge)</label>
                        <input type="text" name="notificationSiteName" value={approvalData.notificationSiteName} readOnly className="w-full rounded-xl border border-gray-100 bg-gray-50 p-3.5 text-sm text-gray-500 cursor-not-allowed" />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</label>
                        <input type="text" name="notificationSiteDate" value={approvalData.notificationSiteDate} className="w-full rounded-xl border border-gray-100 bg-gray-50 p-3.5 text-sm text-gray-500 cursor-not-allowed" readOnly />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-sm font-semibold text-gray-700">Mobile Number <span className="text-red-500">*</span></label>
                        <input type="tel" name="notificationSiteMobile" value={approvalData.notificationSiteMobile} onChange={handleApprovalChange} disabled={currentApprovalStep !== 6} required={currentApprovalStep === 6} className="w-full rounded-xl border border-gray-200 p-3.5 text-sm focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none disabled:bg-gray-50 disabled:text-gray-500" placeholder="+91 XXXXX XXXXX" />
                      </div>
                    </div>
                    <div className={currentApprovalStep !== 6 ? "opacity-50 pointer-events-none" : ""}>
                      <SignaturePad 
                        label="ADL Site Team Signature" 
                        value={approvalData.notificationSiteSignature}
                        onChange={(val) => setApprovalData(prev => ({ ...prev, notificationSiteSignature: val }))}
                      />
                    </div>
                  </div>
                  <div className="mt-6 mb-2 p-3 bg-red-50 border border-red-100 rounded-lg">
                    <p className="text-xs text-red-600 font-medium">
                      * ADL safety engineer is authorized to visit and cross check safety measure at permit locations and in case of non-adherance, can STOP the work.
                    </p>
                  </div>
                  
                  {currentApprovalStep === 6 && (
                    <div className="mt-8 pt-6 border-t border-gray-100 space-y-4">
                      <div className="flex justify-end gap-3">
                        <button type="button" onClick={(e) => handleDeclineStep(e, 6)} className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-semibold transition-colors">
                          <XCircle className="h-4 w-4" /> Reject
                        </button>
                        <button type="button" onClick={(e) => handleApproveStep(e, 6)} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 text-white hover:bg-green-700 font-semibold transition-colors">
                          <Check className="h-4 w-4" /> Approve & Continue
                        </button>
                      </div>
                      {showRejectReasonInput === 6 && (
                        <div className="p-4 border border-red-200 rounded-xl bg-red-50/50 space-y-3 mt-4">
                          <label className="text-sm font-semibold text-red-800">Reason for Rejection</label>
                          <textarea
                            placeholder="Type the rejection description here..."
                            value={tempRejectionReason}
                            onChange={(e) => setTempRejectionReason(e.target.value)}
                            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-900 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none resize-none"
                            rows={2}
                          />
                          <div className="flex gap-2 justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                setShowRejectReasonInput(null);
                                setTempRejectionReason("");
                              }}
                              className="px-4 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-semibold"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleConfirmDecline(e, 6)}
                              className="px-4 py-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 text-xs font-semibold"
                            >
                              Confirm Rejection
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                </div>

                {/* 7. EHS Parameter's Closure */}
                <div id="ehs-closure" className={`rounded-2xl border bg-white p-6 sm:p-8 shadow-sm relative overflow-hidden transition-all duration-300 ${currentApprovalStep === 7 ? 'border-orange-200 ring-2 ring-orange-500/20' : currentApprovalStep > 7 ? 'border-green-200' : 'border-gray-100 opacity-60'}`}>
                  {currentApprovalStep < 7 && <div className="absolute inset-0 bg-gray-50/50 z-10 flex items-center justify-center backdrop-blur-[1px]"><div className="bg-white/90 px-4 py-2 rounded-full shadow-sm text-sm font-semibold text-gray-500 flex items-center gap-2"><Lock className="h-4 w-4" /> Locked</div></div>}
                  <div className="flex items-center gap-3 mb-6">
                    <div className={`w-1 h-6 rounded-full ${currentApprovalStep > 7 ? 'bg-green-500' : 'bg-orange-500'}`}></div>
                    <div>
                      <h2 className="text-xl font-bold text-gray-900">7. EHS Parameter's Closure</h2>
                      <p className="text-sm text-gray-500 mt-1">ADL EHS Team (Safety officer/safety Manager)</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Name</label>
                        <input type="text" name="ehsClosureName" value={approvalData.ehsClosureName} readOnly className="w-full rounded-xl border border-gray-100 bg-gray-50 p-3.5 text-sm text-gray-500 cursor-not-allowed" />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</label>
                        <input type="text" name="ehsClosureDate" value={approvalData.ehsClosureDate} className="w-full rounded-xl border border-gray-100 bg-gray-50 p-3.5 text-sm text-gray-500 cursor-not-allowed" readOnly />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-sm font-semibold text-gray-700">Mobile Number <span className="text-red-500">*</span></label>
                        <input type="tel" name="ehsClosureMobile" value={approvalData.ehsClosureMobile} onChange={handleApprovalChange} disabled={currentApprovalStep !== 7} required={currentApprovalStep === 7} className="w-full rounded-xl border border-gray-200 p-3.5 text-sm focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none disabled:bg-gray-50 disabled:text-gray-500" placeholder="+91 XXXXX XXXXX" />
                      </div>
                    </div>
                    <div className={currentApprovalStep !== 7 ? "opacity-50 pointer-events-none" : ""}>
                      <SignaturePad 
                        label="ADL EHS Signature" 
                        value={approvalData.ehsClosureSignature}
                        onChange={(val) => setApprovalData(prev => ({ ...prev, ehsClosureSignature: val }))}
                      />
                    </div>
                  </div>
                  <div className="mt-6 mb-2 p-3 bg-red-50 border border-red-100 rounded-lg">
                    <p className="text-xs text-red-600 font-medium">
                      * ADL safety engineer is authorized to visit and cross check safety measure at permit locations and in case of non-adherance, can STOP the work.
                    </p>
                  </div>
                  {currentApprovalStep === 7 && (
                    <div className="mt-8 pt-6 border-t border-gray-100 space-y-4">
                      <div className="flex justify-end gap-3">
                        <button type="button" onClick={(e) => handleDeclineStep(e, 7)} className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-semibold transition-colors">
                          <XCircle className="h-4 w-4" /> Reject
                        </button>
                        <button type="button" onClick={(e) => handleApproveStep(e, 7)} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 text-white hover:bg-green-700 font-semibold transition-colors">
                          <Lock className="h-4 w-4" /> Closure
                        </button>
                      </div>
                      {showRejectReasonInput === 7 && (
                        <div className="p-4 border border-red-200 rounded-xl bg-red-50/50 space-y-3 mt-4">
                          <label className="text-sm font-semibold text-red-800">Reason for Rejection</label>
                          <textarea
                            placeholder="Type the rejection description here..."
                            value={tempRejectionReason}
                            onChange={(e) => setTempRejectionReason(e.target.value)}
                            className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-900 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none resize-none"
                            rows={2}
                          />
                          <div className="flex gap-2 justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                setShowRejectReasonInput(null);
                                setTempRejectionReason("");
                              }}
                              className="px-4 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-semibold"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleConfirmDecline(e, 7)}
                              className="px-4 py-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 text-xs font-semibold"
                            >
                              Confirm Rejection
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Bottom Actions */}
            <div className="flex justify-end gap-4 pb-12">
              <button type="button" onClick={() => navigate("/safety/permit-to-work")} className="px-6 py-3 rounded-xl border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 transition-colors">
                Cancel
              </button>
              {!isApprovalMode && (
                <button type="submit" className="flex items-center gap-2 px-6 py-3 rounded-xl bg-orange-600 text-white font-semibold shadow-sm hover:bg-orange-700 transition-colors">
                  <Upload className="h-4 w-4" /> Submit Permit
                </button>
              )}
            </div>

          </form>
        </div>
      </div>

      {/* TBT Training Modal */}
      {isTbtModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
            
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-white">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-orange-100 rounded-lg text-orange-600">
                  <ClipboardCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">TBT Training Attendance Sheet</h2>
                  <p className="text-sm text-gray-500">Fill details and capture signatures.</p>
                </div>
              </div>
              <button onClick={() => setIsTbtModalOpen(false)} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                <div className="bg-white rounded-xl border border-orange-200 p-4 shadow-sm flex flex-col gap-1">
                  <span className="text-xs font-semibold text-gray-500 uppercase">Format No.</span>
                  <span className="text-sm font-medium text-gray-900">ADL-OH&S-F003</span>
                </div>
                <div className="bg-white rounded-xl border border-orange-200 p-4 shadow-sm flex flex-col gap-1">
                  <span className="text-xs font-semibold text-gray-500 uppercase">Revision No.</span>
                  <span className="text-sm font-medium text-gray-900">R0</span>
                </div>
                <div className="bg-white rounded-xl border border-orange-200 p-4 shadow-sm flex flex-col gap-1">
                  <span className="text-xs font-semibold text-gray-500 uppercase">Issued Date</span>
                  <span className="text-sm font-medium text-gray-900">1st September 25</span>
                </div>
                <div className="bg-white rounded-xl border border-orange-200 p-4 shadow-sm flex flex-col gap-1">
                  <span className="text-xs font-semibold text-gray-500 uppercase">Date of Training</span>
                  <span className="text-sm font-medium text-gray-900">{new Date().toLocaleDateString()}</span>
                </div>
                <div className="bg-white rounded-xl border border-orange-200 p-4 shadow-sm flex flex-col gap-1">
                  <span className="text-xs font-semibold text-gray-500 uppercase">Project</span>
                  <span className="text-sm font-medium text-gray-900">Agile Const. Sector 5</span>
                </div>
                <div className="bg-white rounded-xl border border-orange-200 p-4 shadow-sm flex flex-col gap-1">
                  <span className="text-xs font-semibold text-gray-500 uppercase">Contractor Name</span>
                  <span className="text-sm font-medium text-gray-900">{manualFields.nameOfContractor === "Other" ? (manualFields.otherContractorName || "Other") : manualFields.nameOfContractor}</span>
                </div>
                <div className="bg-white rounded-xl border border-orange-200 p-4 shadow-sm flex flex-col gap-1 md:col-span-2">
                  <span className="text-xs font-semibold text-gray-500 uppercase">Topic Discussed</span>
                  <input type="text" value={tbtTopic} onChange={(e) => setTbtTopic(e.target.value)} className="text-sm font-medium text-gray-900 border-b border-dashed border-orange-300 focus:outline-none focus:border-orange-500 bg-transparent p-1" />
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-orange-50 text-orange-900 font-semibold border-b border-gray-200">
                      <tr>
                        <th className="px-4 py-3 border-r border-gray-200 w-16 text-center">S.No</th>
                        <th className="px-4 py-3 border-r border-gray-200">Name of Person</th>
                        <th className="px-4 py-3 border-r border-gray-200">Name of Contractor</th>
                        <th className="px-4 py-3 border-r border-gray-200">Designation</th>
                        <th className="px-4 py-3 text-center w-32">Signature</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 text-gray-700">
                      {attendees.map((attendee) => (
                        <tr key={attendee.id} className="hover:bg-gray-50 group">
                          <td className="px-4 py-3 border-r border-gray-200 text-center font-medium">{attendee.id}</td>
                          <td className="px-4 py-3 border-r border-gray-200 p-0">
                            <input type="text" value={attendee.name} onChange={(e) => handleAttendeeChange(attendee.id, "name", e.target.value)} className="w-full h-full min-h-[44px] px-4 bg-transparent focus:outline-none focus:ring-1 focus:ring-orange-500" placeholder="Enter name" />
                          </td>
                          <td className="px-4 py-3 border-r border-gray-200 p-0">
                            {manualFields.nameOfContractor === "Arkade developer" ? (
                              <div className="flex flex-col h-full">
                                <select value={attendee.contractorName || "Arkade developer"} onChange={(e) => handleAttendeeChange(attendee.id, "contractorName", e.target.value)} className="w-full h-full min-h-[44px] px-4 bg-transparent focus:outline-none focus:ring-1 focus:ring-orange-500 appearance-none text-gray-700 font-medium">
                                  <option value="Arkade developer">Arkade developer</option>
                                  <option value="MBLLP">MBLLP</option>
                                  <option value="CONTRACTOR 3">CONTRACTOR 3</option>
                                  <option value="Other">Other</option>
                                </select>
                                {attendee.contractorName === "Other" && (
                                  <input type="text" value={attendee.otherContractorName || ""} onChange={(e) => handleAttendeeChange(attendee.id, "otherContractorName", e.target.value)} className="w-full h-[40px] px-4 border-t border-gray-200 bg-gray-50 focus:outline-none focus:ring-1 focus:ring-orange-500 text-xs" placeholder="Enter contractor name" />
                                )}
                              </div>
                            ) : (
                              <div className="h-full min-h-[44px] px-4 flex items-center bg-gray-50/50 text-gray-700 font-medium">
                                {manualFields.nameOfContractor === "Other" ? (manualFields.otherContractorName || "Other") : manualFields.nameOfContractor}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 border-r border-gray-200 p-0">
                            <input type="text" value={attendee.designation} onChange={(e) => handleAttendeeChange(attendee.id, "designation", e.target.value)} className="w-full h-full min-h-[44px] px-4 bg-transparent focus:outline-none focus:ring-1 focus:ring-orange-500" placeholder="Enter designation" />
                          </td>
                          <td className="px-4 py-3 p-0 text-center">
                            {attendee.signed && attendee.signature ? (
                              <div onClick={() => setSigningAttendeeId(attendee.id)} className="h-full min-h-[44px] flex flex-col items-center justify-center cursor-pointer bg-green-50/50 hover:bg-green-100 transition-colors py-1 relative group">
                                <img src={attendee.signature} alt="Signature" className="h-8 object-contain mix-blend-multiply" />
                                <div className="absolute inset-0 bg-white/80 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                  <span className="text-[10px] font-bold text-gray-700">Re-sign</span>
                                </div>
                              </div>
                            ) : (
                              <button onClick={() => setSigningAttendeeId(attendee.id)} className="w-20 h-8 mx-auto rounded-lg bg-orange-100 text-orange-600 text-xs font-bold hover:bg-orange-200 transition-colors">
                                E-Sign
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="p-4 border-t border-gray-200 bg-gray-50 flex justify-center">
                  <button onClick={handleAddAttendee} className="flex items-center gap-2 px-4 py-2 rounded-full border border-dashed border-orange-400 text-orange-600 font-medium hover:bg-orange-100 hover:border-orange-500 transition-all">
                    <Plus className="h-4 w-4" /> Add Person
                  </button>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 bg-white flex justify-end gap-3">
              <button onClick={() => setIsTbtModalOpen(false)} className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 transition-colors">Cancel</button>
              <button onClick={() => setIsTbtModalOpen(false)} className="px-5 py-2.5 rounded-xl bg-orange-600 text-white font-semibold shadow-sm hover:bg-orange-700 transition-colors flex items-center gap-2">
                <Save className="h-4 w-4" /> Save Attendance
              </button>
            </div>
            
          </div>

            {/* Signature Pad Modal */}
            {signingAttendeeId !== null && (
              <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm">
                <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                  <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                    <h3 className="text-lg font-bold text-gray-900">Digital Signature</h3>
                    <button onClick={() => setSigningAttendeeId(null)} className="p-1 text-gray-400 hover:text-gray-600 rounded-full transition-colors">
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="p-6 bg-white">
                    <p className="text-sm text-gray-500 mb-3 text-center">Please sign inside the box below</p>
                    <div className="border-2 border-dashed border-gray-300 rounded-xl overflow-hidden bg-white cursor-crosshair">
                      <SignatureCanvas 
                        ref={sigCanvas} 
                        penColor="black"
                        canvasProps={{ className: "w-full h-48" }} 
                      />
                    </div>
                  </div>
                  <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-between items-center">
                    <button onClick={handleClearSignature} className="px-4 py-2 text-sm font-semibold text-gray-600 hover:text-gray-900 transition-colors">
                      Clear
                    </button>
                    <div className="flex gap-3">
                      <button onClick={() => setSigningAttendeeId(null)} className="px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-200 rounded-lg transition-colors border border-gray-200">
                        Cancel
                      </button>
                      <button onClick={handleSaveSignature} className="px-4 py-2 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg shadow-sm transition-colors flex items-center gap-2">
                        <Check className="h-4 w-4" /> Save Signature
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

        </div>
      )}

    </div>
  );
}
