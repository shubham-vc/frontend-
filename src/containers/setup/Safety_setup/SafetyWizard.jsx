import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Shield, ShieldCheck, Info } from "lucide-react";
import { toast } from "react-hot-toast";

import { getProjectsForCurrentUser, createSafetyTemplate } from "../../../api";
import SafetyCategory from "./SafetyCategory";
import UploadAndMapping from "./UploadAndMapping";
import FinalPreview from "./FinalPreview";
import SafetyReportTemplate from "./SafetyReportTemplate";
import SafetyHeaderFieldsConfig from "./SafetyHeaderFieldsConfig";
import SafetyFlowConfig from "./SafetyFlowConfig";

import {
    createDefaultHeaderFields,
    normaliseHeaderFields,
    validateHeaderFields,
    buildLegacyReportHeaderMeta,
} from "./safetyHeaderFields";

const STEP_DESCRIPTIONS = {
    performance: "I confirm that I have been given charge of the above mentioned work and I will take all necessary precaution to avoid danger to the workers engaged at the above site as well as property. I will abide by the recommendations of the safety engineer and implement them and will assign jobs to only trained personnel.",
    ehs_measure: "Identified EHS measure / isolation actions : The precaution and safe condition mentioned in checkpoints have been verified & satisfactory and allowed to work.",
    work_auth: "Authorized person ( Contractor ) (PM / Engineer / Task Incharge) authorizes the starting of work under specified safety measures.",
    release_auth: "Verified : Checklist / isolation action and specific EHS measures. Work is released for execution under defined precautions.",
    verify_ehs: "ADL safety engineer is authorized to visit and cross check safety measure at permit locations and in case of non-adherance, can STOP the work.",
    handover: "Work completed as specified, site cleared of all debris/materials, and permit handed over to ADL Site Team.",
    takeover: "Work site inspected, found clean and safe, house keeping is done properly, and custody of site is taken back.",
    closure: "All safety parameters are checked, work is completed, and permit is formally closed.",
};

function StepPreviewCard({ stepId, label }) {
    const [showDesc, setShowDesc] = React.useState(false);
    const description = STEP_DESCRIPTIONS[stepId] || "Workflow approval and closure stage.";

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-orange-100 p-8 max-w-2xl mx-auto space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-4">
                <div>
                    <h2 className="text-xl font-bold text-gray-900">{label}</h2>
                    <p className="text-xs text-gray-400 mt-0.5">Workflow / Signature Stage Preview</p>
                </div>
                <button
                    type="button"
                    onClick={() => setShowDesc(!showDesc)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-orange-200 text-xs font-semibold text-orange-600 bg-orange-50/50 hover:bg-orange-50 transition animate-all"
                >
                    <Info size={14} />
                    {showDesc ? "Hide Description" : "Description"}
                </button>
            </div>

            {showDesc && (
                <div className="bg-orange-50/50 border border-orange-100 rounded-xl p-4 text-sm text-orange-800 leading-relaxed animate-fade-in">
                    {description}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                <div className="space-y-4">
                    <div>
                        <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1.5">Name of contractor</label>
                        <div className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50/50 px-3.5 flex items-center text-sm text-gray-400 italic">
                            Contractor Name
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1.5">Date</label>
                            <div className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50/50 px-3.5 flex items-center text-sm text-gray-400 italic">
                                DD/MM/YYYY
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1.5">Time</label>
                            <div className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50/50 px-3.5 flex items-center text-sm text-gray-400 italic">
                                HH:MM
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1.5">Mobile No</label>
                        <div className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50/50 px-3.5 flex items-center text-sm text-gray-400 italic">
                            +91 XXXXX XXXXX
                        </div>
                    </div>
                </div>

                <div className="flex flex-col">
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide block mb-1.5">Signature</label>
                    <div className="flex-1 min-h-[140px] rounded-xl border border-dashed border-gray-200 bg-gray-50/30 flex flex-col items-center justify-center p-4">
                        <div className="h-10 w-10 rounded-full bg-white border border-gray-100 flex items-center justify-center text-gray-400 shadow-sm mb-2">
                            ✍️
                        </div>
                        <span className="text-xs text-gray-400 italic">Digital Signature Area</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

const PERMIT_STEPS = [
    { id: "permit_name", label: "Permit Name" },
    { id: "project", label: "Project Name" },
    { id: "header", label: "Enter Your Header" },
    { id: "details", label: "Enter All Details" },
    { id: "checkpoints", label: "Check Points" },
    { id: "performance", label: "Performance of Work" },
    { id: "ehs_measure", label: "Check of EHS Measure" },
    { id: "release_auth", label: "Work Release Authority" },
    { id: "work_auth", label: "Work Authorization" },
    { id: "verify_ehs", label: "Verifying EHS Parameter's" },
    { id: "handover", label: "Work Completion Handover" },
    { id: "takeover", label: "Work Completion Takeover" },
    { id: "closure", label: "EHS Parameter's Closure" },
    { id: "flow", label: "Flow Config" },
];

const NORMAL_STEPS = [
    { id: "permit_name", label: "Checklist Name" },
    { id: "project", label: "Project Name" },
    { id: "header", label: "Enter Your Header" },
    { id: "details", label: "Enter All Details" },
    { id: "checkpoints", label: "Check Points" },
    { id: "flow", label: "Flow Config" },
];

const DEFAULT_MOVEMENT_STEPS = [
    { order_index: 1, role: "MAKER" },
    { order_index: 2, role: "CHECKER" },
];

function buildTemplateCode(title) {
    return (
        String(title || "TEMPLATE")
            .toUpperCase()
            .replace(/\s+/g, "_")
            .replace(/[^A-Z0-9_]/g, "") || "TEMPLATE"
    );
}

function SafetyWizard() {
    const navigate = useNavigate();
    const isPermitToWorkFlow = window.location.pathname.includes("permit-to-work");
    const STEPS = isPermitToWorkFlow ? PERMIT_STEPS : NORMAL_STEPS;

    const [currentStepIndex, setCurrentStepIndex] = useState(0);

    const [categories, setCategories] = useState([]);
    const [selectedCategoryId, setSelectedCategoryId] = useState("");
    const [projects, setProjects] = useState([]);
    const [selectedProjectId, setSelectedProjectId] = useState("");
    const [projectsLoading, setProjectsLoading] = useState(true);

    const [excelData, setExcelData] = useState(null);
    const [sheetNames, setSheetNames] = useState([]);
    const [activeSheet, setActiveSheet] = useState("");

    const [excelQuestions, setExcelQuestions] = useState([]);
    const [manualQuestions, setManualQuestions] = useState([]);
    const [finalQuestions, setFinalQuestions] = useState([]);
    const [reportTitle, setReportTitle] = useState("");

    const [movementSteps, setMovementSteps] = useState(DEFAULT_MOVEMENT_STEPS);
    const [reportDraft, setReportDraft] = useState(null);
    const [creatingTemplate, setCreatingTemplate] = useState(false);
    const [leftLogoFile, setLeftLogoFile] = useState(null);
    const [leftLogoPreview, setLeftLogoPreview] = useState(null);
    const [rightLogoFile, setRightLogoFile] = useState(null);
    const [rightLogoPreview, setRightLogoPreview] = useState(null);

    const [headerFields, setHeaderFields] = useState(() =>
        createDefaultHeaderFields()
    );

    const [reportNumberConfig, setReportNumberConfig] = useState({
        prefix: "",
        padding: 2,
    });

    const [tillApprove, setTillApprove] = useState(true);
    const [roundCount, setRoundCount] = useState(1);

    const selectedProject = Array.isArray(projects)
        ? projects.find((p) => String(p.id) === String(selectedProjectId))
        : null;

    const selectedOrgId = selectedProject?.org_id;

    useEffect(() => {
        const load = async () => {
            setProjectsLoading(true);

            try {
                const res = await getProjectsForCurrentUser();
                const raw = res?.data ?? res;
                const list = Array.isArray(raw) ? raw : raw?.results ?? [];

                const mapped = list.map((p) => ({
                    id: p.id,
                    name:
                        p.name ||
                        p.project_name ||
                        p.project_title ||
                        `Project #${p.id}`,
                    org_id: p.organization_id ?? p.org_id ?? p.org,
                }));

                setProjects(mapped);

                if (mapped.length && !selectedProjectId) {
                    setSelectedProjectId(String(mapped[0].id));
                }
            } catch (e) {
                console.error(e);

                const status = e?.response?.status;
                const msg =
                    status === 404
                        ? "Projects service not available. Please ensure the backend is running."
                        : e?.response?.data?.detail ||
                        e?.message ||
                        "Failed to load projects";

                toast.error(msg);
                setProjects([]);
            } finally {
                setProjectsLoading(false);
            }
        };

        load();
    }, []);

    const currentStep = STEPS[currentStepIndex];

    const handleSheetChange = (sheetName) => {
        setActiveSheet(sheetName);
    };

    const goPrev = () => {
        if (currentStepIndex === 0) return;
        setCurrentStepIndex((i) => i - 1);
    };

    const handleCreateTemplate = async () => {
        if (!selectedOrgId || !selectedProjectId || !selectedCategoryId) {
            toast.error("Please complete Category step and select project/category.");
            return;
        }

        if (!finalQuestions.length) {
            toast.error("Please add at least one question.");
            return;
        }

        const validSteps = (movementSteps || []).filter((step) => step.role);

        if (!validSteps.length) {
            toast.error("Please configure at least one flow step.");
            return;
        }

        const headerValidationError = validateHeaderFields(
            headerFields,
            reportNumberConfig
        );

        if (headerValidationError) {
            toast.error(headerValidationError);
            setCurrentStepIndex(STEPS.findIndex((step) => step.id === "details"));
            return;
        }

        const cleanHeaderFields = normaliseHeaderFields(headerFields);

        const titleVal =
            reportDraft?.title || reportTitle || "Untitled Template";

        const rowsToUse = reportDraft?.checklistRows && reportDraft.checklistRows.length > 0
            ? reportDraft.checklistRows.map(r => ({ text: r.point || r.text || "" }))
            : finalQuestions;

        const questions = (rowsToUse || []).map((q, idx) => {
            const photoRequired = !!(q.photo_required ?? q.required);

            return {
                order_index: idx + 1,
                text: typeof q.text === "string" ? q.text.trim() : (typeof q.point === "string" ? q.point.trim() : ""),
                description: q.description || "",
                type: q.type || "multiple_choice",
                options: Array.isArray(q.options) ? q.options : ["Yes", "No", "N/A"],
                required: !!q.required,
                photo_required: photoRequired,
            };
        });

        // const workflowConfig = validSteps.map((step, idx) => ({
        //     order_index: idx + 1,
        //     role: step.role,
        //     user_id: Number(step.user_id),
        //     user_name: step.user_name || "",
        // }));


        const workflowConfig = validSteps.map((step, idx) => ({
            order_index: idx + 1,
            role: step.role,
        }));


        // const meta = reportDraft?.meta || {};



        setCreatingTemplate(true);

        try {
            const formData = new FormData();

            formData.append("org_id", Number(selectedOrgId));
            formData.append("project_id", Number(selectedProjectId));
            formData.append("category", Number(selectedCategoryId));
            formData.append("title", titleVal);
            formData.append("template_code", buildTemplateCode(titleVal));
            formData.append("status", "ACTIVE");



            formData.append(
                "header_fields",
                JSON.stringify(cleanHeaderFields)
            );

            formData.append(
                "report_number_config",
                JSON.stringify({
                    prefix: String(reportNumberConfig.prefix || "")
                        .trim()
                        .replace(/-+$/, ""),
                    padding: Number(reportNumberConfig.padding || 2),
                })
            );

            /*
                Keep report_header_meta temporarily for backward compatibility
                with old backend/list screens while frontend migration is ongoing.
                New dynamic rendering should use header_fields.
            */
            formData.append(
                "report_header_meta",
                JSON.stringify(
                    buildLegacyReportHeaderMeta(
                        cleanHeaderFields,
                        reportNumberConfig
                    )
                )
            );

            formData.append(
                "report_layout",
                JSON.stringify({
                    show_remark: true,
                    repeat_config: {
                        mode: tillApprove ? "TILL_APPROVED" : "COUNT",
                        count: tillApprove ? null : Number(roundCount || 1),
                    },
                })
            );

            formData.append("flow_config", JSON.stringify(workflowConfig));

            formData.append("questions", JSON.stringify(questions));

            if (leftLogoFile) {
                formData.append("report_logo", leftLogoFile);
            } else if (reportDraft?.leftLogoFile) {
                formData.append("report_logo", reportDraft.leftLogoFile);
            }

            if (rightLogoFile) {
                formData.append("report_logo_right", rightLogoFile);
            } else if (reportDraft?.rightLogoFile) {
                formData.append("report_logo_right", reportDraft.rightLogoFile);
            }

            await createSafetyTemplate(formData);

            toast.success("Template created successfully.");
            if (isPermitToWorkFlow) {
                navigate("/safety/permit-to-work");
            } else {
                navigate("/safetySetup");
            }
        } catch (e) {
            console.error(e);

            const msg =
                e?.response?.data?.title?.[0] ||
                e?.response?.data?.category?.[0] ||
                e?.response?.data?.detail ||
                "Failed to create template";

            toast.error(msg);
        } finally {
            setCreatingTemplate(false);
        }
    };

    const goNext = () => {
        const isLast = currentStepIndex === STEPS.length - 1;

        if (currentStep.id === "permit_name" && !String(reportTitle).trim()) {
            toast.error(isPermitToWorkFlow ? "Please enter a permit name." : "Please enter a checklist name.");
            return;
        }

        if (currentStep.id === "project" && !selectedProjectId) {
            toast.error("Please select a project.");
            return;
        }

        if (currentStep.id === "checkpoints") {
            setFinalQuestions([...excelQuestions, ...manualQuestions]);
        }

        if (isLast) {
            handleCreateTemplate();
            return;
        }

        setCurrentStepIndex((i) => Math.min(i + 1, STEPS.length - 1));
    };

    const isFirstStep = currentStepIndex === 0;
    const isLastStep = currentStepIndex === STEPS.length - 1;

    const renderStepContent = () => {
        switch (currentStep.id) {
            case "permit_name":
                return (
                    <div className="bg-white rounded-2xl shadow-sm border border-orange-100 p-8 max-w-xl mx-auto">
                        <h2 className="text-xl font-bold text-gray-900 mb-2">{isPermitToWorkFlow ? "Permit Name" : "Checklist Name"}</h2>
                        <p className="text-sm text-gray-500 mb-6">{isPermitToWorkFlow ? "Enter the name of the new work permit template you wish to create." : "Enter the name of the new safety inspection checklist template you wish to create."}</p>
                        <div className="space-y-4">
                            <label className="text-sm font-semibold text-gray-700 block mb-1">{isPermitToWorkFlow ? "Permit Name / Title" : "Checklist Name / Title"}</label>
                            <input
                                type="text"
                                value={reportTitle}
                                onChange={(e) => setReportTitle(e.target.value)}
                                placeholder={isPermitToWorkFlow ? "e.g. Height Work Permit, Hot Work Permit" : "e.g. Electrical Safety Inspection, Fire Safety Inspection"}
                                className="w-full h-12 rounded-xl border border-gray-200 bg-white px-4 text-base outline-none focus:border-orange-500 shadow-sm transition"
                            />
                        </div>
                    </div>
                );

            case "project":
                return (
                    <SafetyCategory
                        categories={Array.isArray(categories) ? categories : []}
                        setCategories={setCategories}
                        selectedCategoryId={selectedCategoryId}
                        onSelectCategory={setSelectedCategoryId}
                        projects={Array.isArray(projects) ? projects : []}
                        selectedProjectId={selectedProjectId}
                        onSelectProject={setSelectedProjectId}
                        orgId={selectedOrgId}
                        projectId={selectedProjectId}
                        projectsLoading={projectsLoading}
                    />
                );

            case "header":
                return (
                    <div className="bg-white rounded-2xl shadow-sm border border-orange-100 p-8 max-w-3xl mx-auto">
                        <h2 className="text-xl font-bold text-gray-900 mb-2">Enter Your Header</h2>
                        <p className="text-sm text-gray-500 mb-6">Upload the left and right logo images for the permit header layout.</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {/* Left Logo Upload */}
                            <div className="flex flex-col items-center p-6 border border-dashed border-gray-200 rounded-xl bg-gray-50/50 hover:bg-orange-50/20 transition">
                                <span className="text-sm font-semibold text-gray-700 mb-3">Left Logo</span>
                                <input
                                    id="wizard-left-logo"
                                    type="file"
                                    accept="image/png,image/jpeg,image/jpg"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file && /^image\/(png|jpeg|jpg)$/i.test(file.type)) {
                                            setLeftLogoFile(file);
                                            setLeftLogoPreview(URL.createObjectURL(file));
                                        }
                                    }}
                                    className="hidden"
                                />
                                <label htmlFor="wizard-left-logo" className="w-full flex flex-col items-center justify-center min-h-[140px] cursor-pointer">
                                    {leftLogoPreview ? (
                                        <img src={leftLogoPreview} alt="Left Logo" className="max-h-[100px] object-contain" />
                                    ) : (
                                        <div className="flex flex-col items-center gap-2">
                                            <div className="h-16 w-16 flex items-center justify-center rounded-full border border-orange-200 bg-white text-orange-500">
                                                <Shield className="h-8 w-8" />
                                            </div>
                                            <span className="text-xs text-orange-600 font-medium">Click to upload Left Logo</span>
                                        </div>
                                    )}
                                </label>
                            </div>
                            {/* Right Logo Upload */}
                            <div className="flex flex-col items-center p-6 border border-dashed border-gray-200 rounded-xl bg-gray-50/50 hover:bg-orange-50/20 transition">
                                <span className="text-sm font-semibold text-gray-700 mb-3">Right Logo</span>
                                <input
                                    id="wizard-right-logo"
                                    type="file"
                                    accept="image/png,image/jpeg,image/jpg"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file && /^image\/(png|jpeg|jpg)$/i.test(file.type)) {
                                            setRightLogoFile(file);
                                            setRightLogoPreview(URL.createObjectURL(file));
                                        }
                                    }}
                                    className="hidden"
                                />
                                <label htmlFor="wizard-right-logo" className="w-full flex flex-col items-center justify-center min-h-[140px] cursor-pointer">
                                    {rightLogoPreview ? (
                                        <img src={rightLogoPreview} alt="Right Logo" className="max-h-[100px] object-contain" />
                                    ) : (
                                        <div className="flex flex-col items-center gap-2">
                                            <div className="h-16 w-16 flex items-center justify-center rounded-full border border-orange-200 bg-white text-orange-500">
                                                <ShieldCheck className="h-8 w-8" />
                                            </div>
                                            <span className="text-xs text-orange-600 font-medium">Click to upload Right Logo</span>
                                        </div>
                                    )}
                                </label>
                            </div>
                        </div>
                    </div>
                );

            case "details":
                return (
                    <SafetyHeaderFieldsConfig
                        headerFields={headerFields}
                        setHeaderFields={setHeaderFields}
                        reportNumberConfig={reportNumberConfig}
                        setReportNumberConfig={setReportNumberConfig}
                        projectName={selectedProject?.name || ""}
                        leftLogoFile={leftLogoFile}
                        leftLogoPreview={leftLogoPreview}
                        rightLogoFile={rightLogoFile}
                        rightLogoPreview={rightLogoPreview}
                        setLeftLogoFile={setLeftLogoFile}
                        setLeftLogoPreview={setLeftLogoPreview}
                        setRightLogoFile={setRightLogoFile}
                        setRightLogoPreview={setRightLogoPreview}
                        reportTitle={reportTitle}
                        setReportTitle={setReportTitle}
                        selectedCategoryId={selectedCategoryId}
                        categories={categories}
                    />
                );

            case "checkpoints":
                return (
                    <UploadAndMapping
                        excelData={excelData}
                        setExcelData={setExcelData}
                        sheetNames={sheetNames}
                        setSheetNames={setSheetNames}
                        activeSheet={activeSheet}
                        setActiveSheet={setActiveSheet}
                        excelQuestions={excelQuestions}
                        setExcelQuestions={setExcelQuestions}
                        manualQuestions={manualQuestions}
                        setManualQuestions={setManualQuestions}
                        onUploadComplete={() => { }}
                        onSheetChange={handleSheetChange}
                        onBack={goPrev}
                    />
                );

            case "performance":
            case "ehs_measure":
            case "release_auth":
            case "work_auth":
            case "verify_ehs":
            case "handover":
            case "takeover":
            case "closure":
                return (
                    <StepPreviewCard
                        stepId={currentStep.id}
                        label={currentStep.label}
                    />
                );

            case "flow":
                return (
                    <SafetyFlowConfig
                        movementSteps={movementSteps}
                        setMovementSteps={setMovementSteps}
                        tillApprove={tillApprove}
                        setTillApprove={setTillApprove}
                        roundCount={roundCount}
                        setRoundCount={setRoundCount}
                    />
                );

            default:
                return null;
        }
    };

    return (
        <div className="min-h-screen bg-[#f5f5f7] flex flex-col">
            <header className="border-b border-orange-100 bg-white">
                <div className="max-w-6xl mx-auto px-6 py-4">
                    <div className="flex items-center gap-4 overflow-x-auto">
                        {STEPS.map((step, index) => {
                            const isActive = index === currentStepIndex;
                            const isCompleted = index < currentStepIndex;

                            return (
                                <div key={step.id} className="flex items-center shrink-0">
                                    <button
                                        type="button"
                                        className={`flex items-center gap-2 text-xs font-medium ${isActive
                                            ? "text-orange-600"
                                            : isCompleted
                                                ? "text-green-600"
                                                : "text-gray-400"
                                            }`}
                                        onClick={() => setCurrentStepIndex(index)}
                                    >
                                        <span
                                            className={`h-6 w-6 flex items-center justify-center rounded-full text-[11px] ${isActive
                                                ? "bg-orange-500 text-white"
                                                : isCompleted
                                                    ? "bg-green-500 text-white"
                                                    : "bg-gray-200 text-gray-600"
                                                }`}
                                        >
                                            {index + 1}
                                        </span>

                                        <span>{step.label}</span>
                                    </button>

                                    {index < STEPS.length - 1 && (
                                        <div className="mx-2 h-px w-8 bg-gray-200" />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </header>

            <main className="flex-1 px-4 py-6 flex justify-center">
                <div className="w-full max-w-6xl space-y-6">
                    {renderStepContent()}

                    <div className="mt-6 flex justify-between items-center">
                        <button
                            type="button"
                            onClick={goPrev}
                            disabled={isFirstStep || creatingTemplate}
                            className={`inline-flex items-center px-4 py-2 rounded-xl border text-sm ${isFirstStep || creatingTemplate
                                ? "border-gray-200 text-gray-300 cursor-not-allowed"
                                : "border-gray-200 text-gray-700 hover:bg-gray-50"
                                }`}
                        >
                            <ArrowLeft className="mr-1 h-4 w-4" />
                            Previous
                        </button>

                        <button
                            type="button"
                            onClick={goNext}
                            disabled={creatingTemplate}
                            className="inline-flex items-center px-5 py-2.5 rounded-xl bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isLastStep
                                ? creatingTemplate
                                    ? "Creating..."
                                    : isPermitToWorkFlow
                                        ? "Permit Created"
                                        : "Create Template"
                                : "Next"}

                            <ArrowRight className="ml-1 h-4 w-4" />
                        </button>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default SafetyWizard;