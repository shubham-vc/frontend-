import React, { useEffect, useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { toast } from "react-hot-toast";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  createPermit,
  getPermit,
  listPTWTemplates,
  getPTWTemplate,
  submitPermit,
  updatePermit,
  permitWorkflowAction,
  getUsersByProject,
  getUsersByOrganization,
  resolveActiveProjectId,
  resolveCurrentUserDisplayName,
  resolveCurrentUserId,
  resolveOrgId,
} from "../../../../api";

function PermitToWork() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const permitId = searchParams.get("permitId");
  const hydratingPermitRef = useRef(false);

  const [templates, setTemplates] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [templateDetail, setTemplateDetail] = useState(null);
  const [selectedFlowId, setSelectedFlowId] = useState("");
  const [formData, setFormData] = useState({});
  const [checklistAnswers, setChecklistAnswers] = useState([]);
  const [stageAssignments, setStageAssignments] = useState([]);
  const [initialAssignRole, setInitialAssignRole] = useState("");
  const [organizationUsers, setOrganizationUsers] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [loadingTemplate, setLoadingTemplate] = useState(false);
  const [loadingPermit, setLoadingPermit] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);

  // Permit Statement
  const [permitDetail, setPermitDetail] = useState(null);
  const [actionRemarks, setActionRemarks] = useState("");
  const [nextAssigneeUserId, setNextAssigneeUserId] = useState("");

  const projectId = resolveActiveProjectId?.() || null;
  const organizationId = resolveOrgId?.() || null;
  const currentUserDisplayName = resolveCurrentUserDisplayName?.() || "";

  const currentUserId = resolveCurrentUserId?.() || null;

  // const normalizeUsers = (users) => {
  //   return (users || []).map((u) => ({
  //     id: u.id,
  //     name: u.first_name
  //       ? `${u.first_name} ${u.last_name || ""}`.trim()
  //       : u.name || u.username || `User ${u.id}`,
  //     role:
  //       u.role ||
  //       (Array.isArray(u.roles) ? u.roles[0] : "") ||
  //       u.role_name ||
  //       u.user_role ||
  //       u.designation ||
  //       "",
  //   }));
  // };



  const toText = (value) => {
    if (value === null || value === undefined) return "";

    if (Array.isArray(value)) {
      return value.map(toText).filter(Boolean).join(" ");
    }

    if (typeof value === "object") {
      return (
        value.name ||
        value.role_name ||
        value.role ||
        value.label ||
        value.title ||
        value.code ||
        value.designation ||
        value.username ||
        ""
      );
    }

    return String(value);
  };

  
  const normalizeRole = (role = "") =>
    String(role || "")
      .toLowerCase()
      .replaceAll("_", " ")
      .replaceAll("-", " ")
      .replace(/\s+/g, " ")
      .trim();

  const extractUsersList = (response) => {
    const data = response?.data ?? response;

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.results)) return data.results;
    if (Array.isArray(data?.users)) return data.users;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.members)) return data.members;
    if (Array.isArray(data?.project_users)) return data.project_users;
    if (Array.isArray(data?.organization_users)) return data.organization_users;
    if (Array.isArray(data?.employees)) return data.employees;

    return [];
  };

  const normalizeUsers = (users) => {
    return (users || [])
      .map((row) => {
        const user =
          row.user ||
          row.employee ||
          row.member ||
          row.profile?.user ||
          row;

        const id =
          user.id ||
          row.user_id ||
          row.employee_id ||
          row.member_id ||
          row.assigned_user_id ||
          row.id;

        const name =
          user.first_name || user.last_name
            ? `${user.first_name || ""} ${user.last_name || ""}`.trim()
            : user.name ||
            user.full_name ||
            user.username ||
            row.name ||
            row.full_name ||
            row.username ||
            `User ${id}`;

        const role = [
          row.role,
          row.roles,
          row.role_name,
          row.user_role,
          row.designation,
          row.position,
          row.project_role,
          row.assigned_role_name,
          row.group,
          row.groups,

          user.role,
          user.roles,
          user.role_name,
          user.user_role,
          user.designation,
          user.position,
          user.project_role,
          user.group,
          user.groups,

          user.profile?.role,
          user.profile?.roles,
          user.profile?.role_name,
          user.employee_profile?.role,
          user.employee_profile?.role_name,
        ]
          .map(toText)
          .filter(Boolean)
          .join(" ");

        return {
          id,
          name,
          role,
          normalizedRole: normalizeRole(role),
        };
      })
      .filter((u) => u.id);
  };

  const roleMatches = (userRole, requiredRole) => {
    const userRoleText = normalizeRole(userRole);
    const requiredRoleText = normalizeRole(requiredRole);

    if (!requiredRoleText) return true;
    if (!userRoleText) return false;

    if (userRoleText.includes(requiredRoleText)) return true;
    if (requiredRoleText.includes(userRoleText)) return true;

    // safer fallback for your PTW role names
    if (requiredRoleText.includes("checker") && userRoleText.includes("checker")) {
      return true;
    }

    if (
      requiredRoleText.includes("supervisor") &&
      userRoleText.includes("supervisor")
    ) {
      return true;
    }

    return false;
  };

  const getUsersForStage = (roleName) => {
    return organizationUsers.filter((u) => roleMatches(u.role, roleName));
  };



  // const normalizeRole = (role = "") =>
  //   String(role || "")
  //     .toLowerCase()
  //     .replaceAll("_", " ")
  //     .replaceAll("-", " ")
  //     .trim();

  const getCurrentUserRoleName = () => {
    try {
      const raw = localStorage.getItem("USER_DATA");
      const user = raw && raw !== "undefined" ? JSON.parse(raw) : null;

      return (
        user?.role ||
        user?.role_name ||
        user?.user_role ||
        user?.designation ||
        localStorage.getItem("ROLE") ||
        ""
      );
    } catch {
      return localStorage.getItem("ROLE") || "";
    }
  };

  const currentUserRoleName = getCurrentUserRoleName();

  const isCurrentUserSupervisor = () =>
    normalizeRole(currentUserRoleName).includes("supervisor");

  const getInitialAssignRoleOptions = () => {
    // Flow 3: supervisor raises PTW and assigns directly to checker
    if (isCurrentUserSupervisor()) {
      return ["Checker"];
    }

    // Flow 1 or Flow 2: maker raises PTW
    return ["Checker", "Supervisor"];
  };

  const findFlowByCode = (code) => {
    return (templateDetail?.flow_options || []).find(
      (x) => String(x?.approval_flow?.code) === String(code)
    )?.approval_flow;
  };

  const getFirstStage = (flow) => {
    return (flow?.stages || []).sort((a, b) => a.sort_order - b.sort_order)[0];
  };

  const resolveFlowForInitialAssignment = (assignRole) => {
    const role = normalizeRole(assignRole);

    // Supervisor creates PTW -> assign directly to checker final
    if (isCurrentUserSupervisor() && role.includes("checker")) {
      return findFlowByCode("ptw_flow_checker_final_only");
    }

    // Maker creates PTW -> assign to checker -> checker/supervisor/checker flow
    if (role.includes("checker")) {
      return findFlowByCode("ptw_flow_checker_supervisor_checker");
    }

    // Maker creates PTW -> assign to supervisor -> supervisor/checker flow
    if (role.includes("supervisor")) {
      return findFlowByCode("ptw_flow_supervisor_checker");
    }

    return null;
  };

  const applyInitialAssignmentRole = (assignRole) => {
    setInitialAssignRole(assignRole);

    const flow = resolveFlowForInitialAssignment(assignRole);
    const firstStage = getFirstStage(flow);

    if (!flow || !firstStage) {
      setSelectedFlowId("");
      setStageAssignments([]);
      toast.error("No approval flow configured for this assignment path.");
      return;
    }

    setSelectedFlowId(String(flow.id));
    setStageAssignments([
      {
        flow_stage_id: firstStage.id,
        assigned_user_id: "",
        assigned_user_name: "",
        assigned_role_name: firstStage.role_name || assignRole,
      },
    ]);
  };


  useEffect(() => {
    const run = async () => {
      try {
        const usersPromise = projectId
          ? getUsersByProject(projectId)
          : organizationId
            ? getUsersByOrganization(organizationId)
            : Promise.resolve({ data: [] });
        const [templatesRes, usersRes] = await Promise.all([listPTWTemplates(), usersPromise]);

        const templateList = Array.isArray(templatesRes?.data)
          ? templatesRes.data
          : templatesRes?.data?.results || [];

        const usersList = extractUsersList(usersRes);

        const normalizedUsers = normalizeUsers(usersList);

        console.log("PTW raw users response:", usersRes?.data);
        console.log("PTW normalized users:", normalizedUsers);

        setTemplates(templateList);
        setOrganizationUsers(normalizedUsers);
      } catch (err) {
        toast.error(err?.response?.data?.detail || "Failed to load PTW setup data.");
      }
    };

    run();
  }, [projectId, organizationId]);

  const buildInitialFormData = (fieldsConfig) => {
    const next = {};
    (fieldsConfig || []).forEach((row) => {
      const fd = row.field_definition || {};
      const key = fd.key;
      if (!key) return;

      if (fd.default_value !== undefined && fd.default_value !== null) {
        next[key] = fd.default_value;
        return;
      }

      if (fd.field_type === "multi_select" || fd.field_type === "array") {
        next[key] = [];
      } else {
        next[key] = "";
      }
    });
    return next;
  };

  const buildInitialChecklistAnswers = () => [];

  const buildInitialStageAssignments = (flowId, template) => {
    const flowLink = (template?.flow_options || []).find(
      (x) => String(x?.approval_flow?.id) === String(flowId)
    );

    const stages = flowLink?.approval_flow?.stages || [];
    const firstStage = stages.sort((a, b) => a.sort_order - b.sort_order)[0];

    if (!firstStage) return [];

    return [
      {
        flow_stage_id: firstStage.id,
        assigned_user_id: "",
        assigned_user_name: "",
        assigned_role_name: firstStage.role_name || "",
      },
    ];
  };


  const isLocationField = (fieldDefinition = {}, key = "") => {
    const keyText = String(key || "").toLowerCase();
    const labelText = String(fieldDefinition?.label || "").toLowerCase();
    return keyText.includes("location") || labelText.includes("location");
  };

  const isApplicantNameField = (fieldDefinition = {}, key = "") => {
    const keyText = String(key || "").toLowerCase();
    const labelText = String(fieldDefinition?.label || "").toLowerCase();

    return (
      keyText === "applicant_name" ||
      keyText.includes("applicant") ||
      labelText.includes("applicant name")
    );
  };

  const applySystemFieldDefaults = (fieldsConfig = [], baseFormData = {}) => {
    const nextDefaults = {};

    (fieldsConfig || []).forEach((row) => {
      const fieldDefinition = row.field_definition || {};
      const key = fieldDefinition.key;
      if (!key) return;

      const currentValue = baseFormData[key];
      const hasValue = !(
        currentValue === "" ||
        currentValue === null ||
        currentValue === undefined
      );

      if (hasValue) return;

      if (isApplicantNameField(fieldDefinition, key) && currentUserDisplayName) {
        nextDefaults[key] = currentUserDisplayName;
      }

      if (isLocationField(fieldDefinition, key)) {
        fetchUserLocation(key);
      }
    });

    return nextDefaults;
  };

  const fetchUserLocation = async (fieldKey) => {
    if (!navigator.geolocation) {
      toast.error("Geolocation not supported by your browser.");
      return;
    }

    setLoadingLocation(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          const data = await res.json();

          const address =
            data?.display_name ||
            `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

          setFormData((prev) => ({
            ...prev,
            [fieldKey]: address,
          }));
        } catch (err) {
          setFormData((prev) => ({
            ...prev,
            [fieldKey]: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
          }));
        } finally {
          setLoadingLocation(false);
        }
      },
      () => {
        setLoadingLocation(false);
        toast.error("Unable to fetch location.");
      }
    );
  };

  useEffect(() => {
    if (!selectedTemplateId) {
      setTemplateDetail(null);
      setSelectedFlowId("");
      setFormData({});
      setChecklistAnswers([]);
      setStageAssignments([]);
      return;
    }

    if (hydratingPermitRef.current) return;

    const run = async () => {
      setLoadingTemplate(true);
      try {
        const res = await getPTWTemplate(selectedTemplateId);
        const detail = res?.data;
        setTemplateDetail(detail);

        const defaultFlow =
          (detail?.flow_options || []).find((x) => x.is_default)?.approval_flow?.id ||
          detail?.flow_options?.[0]?.approval_flow?.id ||
          "";

        const initialFormData = buildInitialFormData(detail?.fields_config || []);
        const systemDefaults = applySystemFieldDefaults(
          detail?.fields_config || [],
          initialFormData
        );

        setSelectedFlowId("");
        setInitialAssignRole("");
        setFormData({
          ...initialFormData,
          ...systemDefaults,
        });
        setChecklistAnswers(buildInitialChecklistAnswers());
        setStageAssignments([]);
      } catch (err) {
        toast.error(err?.response?.data?.detail || "Failed to load template details.");
      } finally {
        setLoadingTemplate(false);
      }
    };

    run();
  }, [selectedTemplateId]);


  useEffect(() => {
    if (!permitId) return;

    const run = async () => {
      setLoadingPermit(true);
      hydratingPermitRef.current = true;
      try {
        const res = await getPermit(permitId);
        const permit = res?.data;
        setPermitDetail(permit);

        const templateId = permit?.template?.id;
        const flowId = permit?.selected_flow?.id;

        if (!templateId) {
          throw new Error("Template not found in permit detail.");
        }

        const templateRes = await getPTWTemplate(templateId);
        const detail = templateRes?.data;

        setSelectedTemplateId(String(templateId));
        setTemplateDetail(detail);
        setSelectedFlowId(String(flowId || ""));
        setFormData(permit?.form_data || {});
        setChecklistAnswers(permit?.checklist_response || []);
        const mappedAssignments = (permit?.stage_assignments || []).map((row) => ({
          flow_stage_id: row?.flow_stage?.id,
          assigned_user_id: row?.assigned_user_id || "",
          assigned_user_name: row?.assigned_user_name || "",
          assigned_role_name: row?.assigned_role_name || row?.flow_stage?.role_name || "",
        }));

        setStageAssignments(mappedAssignments);

        const firstAssignment = mappedAssignments[0];
        setInitialAssignRole(firstAssignment?.assigned_role_name || "");
      } catch (err) {
        toast.error(err?.response?.data?.detail || err?.message || "Failed to load permit.");
      } finally {
        hydratingPermitRef.current = false;
        setLoadingPermit(false);
      }
    };

    run();
  }, [permitId]);

  const handleFieldChange = (key, value) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleChecklistAnswerChange = (questionId, field, value) => {
    setChecklistAnswers((prev) => {
      const existingIndex = prev.findIndex((row) => row.question_id === questionId);

      if (existingIndex >= 0) {
        return prev.map((row, index) =>
          index === existingIndex ? { ...row, [field]: value } : row
        );
      }

      return [
        ...prev,
        {
          question_id: questionId,
          answer: field === "answer" ? value : "",
          photo_url: field === "photo_url" ? value : "",
        },
      ];
    });
  };

  // const getUsersForStage = (roleName) => {
  //   if (!roleName) return organizationUsers;

  //   return organizationUsers.filter((u) =>
  //     String(u.role || "")
  //       .toLowerCase()
  //       .includes(String(roleName).toLowerCase())
  //   );
  // };

  const handleStageAssignmentUserChange = (flowStageId, userId) => {
    const user = organizationUsers.find((u) => String(u.id) === String(userId));

    setStageAssignments((prev) =>
      prev.map((row) =>
        row.flow_stage_id === flowStageId
          ? {
            ...row,
            assigned_user_id: user?.id || "",
            assigned_user_name: user?.name || "",
          }
          : row
      )
    );
  };

  const validateForm = () => {
    const nextErrors = {};

    if (!selectedTemplateId) nextErrors.template = "Template is required.";
    if (!initialAssignRole) nextErrors.initialAssignRole = "Assign To Role is required.";
    if (!selectedFlowId) nextErrors.selectedFlow = "Approval flow could not be resolved.";

    (templateDetail?.fields_config || []).forEach((row) => {
      const fd = row.field_definition || {};
      const key = fd.key;
      const required =
        row.required_override !== null && row.required_override !== undefined
          ? row.required_override
          : fd.required_default;

      const value = formData[key];

      if (
        required &&
        (value === "" ||
          value === null ||
          value === undefined ||
          (Array.isArray(value) && value.length === 0))
      ) {
        nextErrors[key] = `${fd.label || key} is required.`;
      }
    });

    (stageAssignments || []).forEach((row) => {
      if (!row.assigned_user_id) {
        nextErrors[`stage_${row.flow_stage_id}`] = "Please assign a user for this stage.";
      }
    });

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const buildPayload = () => ({
    template_id: Number(selectedTemplateId),
    selected_flow_id: Number(selectedFlowId),
    form_data: formData,
    checklist_response: checklistAnswers,
    stage_assignments: stageAssignments.map((row) => ({
      flow_stage_id: Number(row.flow_stage_id),
      assigned_user_id: Number(row.assigned_user_id),
      assigned_user_name: row.assigned_user_name || "",
      assigned_role_name: row.assigned_role_name || "",
    })),
    project_id: projectId || undefined,
    organization_id: organizationId || undefined,
  });

  const handleSaveDraft = async () => {
    if (!validateForm()) return;

    setSaving(true);
    try {
      const payload = buildPayload();

      if (permitId) {
        await updatePermit(permitId, payload);
        toast.success("Permit draft updated.");
      } else {
        const res = await createPermit(payload);
        const id = res?.data?.id;
        toast.success("Permit draft created.");
        if (id) {
          navigate(`/safety/permit-to-work/create?permitId=${id}`);
        }
      }
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Failed to save permit draft.");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitPermit = async () => {
    if (!validateForm()) return;

    setSaving(true);
    try {
      let id = permitId;
      const payload = buildPayload();
      let updateRes = null;
      let createRes = null;

      if (id) {
        const editableStatuses = ["draft", "rejected"];
        const status = String(permitDetail?.current_status || "draft").toLowerCase();

        if (editableStatuses.includes(status)) {
          updateRes = await updatePermit(id, payload);
        }
      } else {
        createRes = await createPermit(payload);
        id = createRes?.data?.id;
      }

      if (!id) throw new Error("Permit id not found.");

      const submitRes = await submitPermit(id);
      const submittedPermit = submitRes?.data;

      console.log("PTW create response:", createRes?.data);
      console.log("PTW update response:", updateRes?.data);
      console.log("PTW submit response:", submitRes?.data);

      if (
        submittedPermit?.current_status !== "in_review" &&
        submittedPermit?.current_status !== "approved"
      ) {
        throw new Error("Permit submit did not move to review state.");
      }

      toast.success("Permit submitted successfully.");
      navigate("/safety/permit-to-work");
    } catch (err) {
      const detail =
        err?.response?.data?.detail ||
        JSON.stringify(err?.response?.data || {}) ||
        "Submit failed.";
      toast.error(detail);
    } finally {
      setSaving(false);
    }
  };

  const getSafeOptions = (fieldDefinition) => {
    const rules = fieldDefinition?.validation_rules || {};
    if (Array.isArray(rules.choices)) return rules.choices;
    if (Array.isArray(rules.select_options)) return rules.select_options;
    return [];
  };

  const renderDynamicField = (row) => {
    const fd = row.field_definition || {};
    const key = fd.key;
    if (!key) return null;

    const value = formData[key];
    const locationField = isLocationField(fd, key);

    if (fd.field_type === "textarea") {
      return (
        <div key={key} className="md:col-span-2">
          <label className="font-semibold">{fd.label}</label>
          <textarea
            value={value || ""}
            onChange={(e) => handleFieldChange(key, e.target.value)}
            className="mt-2 w-full rounded-lg border p-2"
            rows={4}
          />
          {errors[key] && <p className="mt-1 text-sm text-red-500">{errors[key]}</p>}
        </div>
      );
    }

    if (fd.field_type === "select") {
      const options = getSafeOptions(fd);
      return (
        <div key={key}>
          <label className="font-semibold">{fd.label}</label>
          <select
            value={value || ""}
            onChange={(e) => handleFieldChange(key, e.target.value)}
            className="mt-2 w-full rounded-lg border p-2"
          >
            <option value="">Select</option>
            {options.map((opt, idx) => {
              const val = typeof opt === "object" ? opt.value : opt;
              const label = typeof opt === "object" ? opt.label || opt.value : opt;
              return (
                <option key={`${key}-${val}-${idx}`} value={val}>
                  {label}
                </option>
              );
            })}
          </select>
          {errors[key] && <p className="mt-1 text-sm text-red-500">{errors[key]}</p>}
        </div>
      );
    }

    if (fd.field_type === "multi_select") {
      const options = getSafeOptions(fd);
      const current = Array.isArray(value) ? value : [];

      return (
        <div key={key}>
          <label className="font-semibold">{fd.label}</label>
          <div className="mt-2 space-y-2">
            {options.map((opt, idx) => {
              const val = typeof opt === "object" ? opt.value : opt;
              const label = typeof opt === "object" ? opt.label || opt.value : opt;
              return (
                <label key={`${key}-${val}-${idx}`} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={current.includes(val)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...current, val]
                        : current.filter((x) => x !== val);
                      handleFieldChange(key, next);
                    }}
                  />
                  <span>{label}</span>
                </label>
              );
            })}
          </div>
          {errors[key] && <p className="mt-1 text-sm text-red-500">{errors[key]}</p>}
        </div>
      );
    }

    let inputType = "text";
    if (fd.field_type === "date") inputType = "date";
    else if (fd.field_type === "datetime") inputType = "datetime-local";
    else if (fd.field_type === "number") inputType = "number";

    return (
      <div key={key}>
        <label className="font-semibold">{fd.label}</label>
        <input
          type={inputType}
          value={value || ""}
          onChange={(e) => handleFieldChange(key, e.target.value)}
          className="mt-2 w-full rounded-lg border p-2"
          readOnly={locationField}
        />
        {locationField && loadingLocation && (
          <p className="mt-1 text-xs text-gray-500">Fetching current location...</p>
        )}
        {errors[key] && <p className="mt-1 text-sm text-red-500">{errors[key]}</p>}
      </div>
    );
  };


  const getSelectedFlowStages = () => {
    const flowLink = (templateDetail?.flow_options || []).find(
      (x) => String(x?.approval_flow?.id) === String(selectedFlowId)
    );
    return flowLink?.approval_flow?.stages || [];
  };

  const isCurrentAssignee =
    permitDetail?.current_status === "in_review" &&
    Number(permitDetail?.current_assignee_id) === Number(currentUserId);

  const nextStage = permitDetail?.next_stage_config || null;

  const getNextStageUsers = () => {
    if (!nextStage?.role_name) return [];
    return getUsersForStage(nextStage.role_name);
  };

  const getSelectedNextAssignee = () => {
    return organizationUsers.find(
      (u) => String(u.id) === String(nextAssigneeUserId)
    );
  };

  const handleApprovePermit = async () => {
    if (!permitId) return;

    const payload = {
      action: "approve",
      remarks: actionRemarks || "",
    };

    if (nextStage) {
      if (!nextAssigneeUserId) {
        toast.error(`Please select next ${nextStage.role_name || "assignee"}.`);
        return;
      }

      const user = getSelectedNextAssignee();

      payload.next_assignee = {
        assigned_user_id: Number(user?.id),
        assigned_user_name: user?.name || "",
        assigned_role_name: nextStage.role_name || "",
      };
    }

    setSaving(true);
    try {
      await permitWorkflowAction(permitId, payload);
      toast.success(nextStage ? "PTW moved to next stage." : "PTW approved successfully.");
      navigate("/safety/permit-to-work");
    } catch (err) {
      toast.error(
        err?.response?.data?.detail ||
        JSON.stringify(err?.response?.data || {}) ||
        "Approval failed."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRejectPermit = async () => {
    if (!permitId) return;

    if (!actionRemarks.trim()) {
      toast.error("Rejection remarks are required.");
      return;
    }

    setSaving(true);
    try {
      await permitWorkflowAction(permitId, {
        action: "reject",
        remarks: actionRemarks,
      });
      toast.success("PTW rejected and sent back to creator.");
      navigate("/safety/permit-to-work");
    } catch (err) {
      toast.error(
        err?.response?.data?.detail ||
        JSON.stringify(err?.response?.data || {}) ||
        "Reject failed."
      );
    } finally {
      setSaving(false);
    }
  };


  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <div className="mb-8 flex items-center gap-3">
            <div className="rounded-xl bg-orange-100 p-3 text-orange-600">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {permitId ? "Edit Permit To Work" : "Create Permit To Work"}
              </h1>
              <p className="text-sm text-gray-500">
                Use the selected PTW template and approval flow to complete this permit.
              </p>
            </div>
          </div>

          {loadingPermit && (
            <div className="mb-6 rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-700">
              Loading permit...
            </div>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label className="font-semibold">Permit Template</label>
              <select
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                className="mt-2 w-full rounded-lg border p-2"
              >
                <option value="">Select template</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} (v{t.version})
                  </option>
                ))}
              </select>
              {errors.template && <p className="mt-1 text-sm text-red-500">{errors.template}</p>}
            </div>

            {/* <div>
              <label className="font-semibold">Approval Flow</label>
              <select
                value={selectedFlowId}
                onChange={(e) => setSelectedFlowId(e.target.value)}
                className="mt-2 w-full rounded-lg border p-2"
                disabled={!templateDetail}
              >
                <option value="">Select flow</option>
                {(templateDetail?.flow_options || []).map((flowLink) => (
                  <option key={flowLink.id} value={flowLink.approval_flow.id}>
                    {flowLink.approval_flow.name}
                  </option>
                ))}
              </select>
              {errors.selectedFlow && (
                <p className="mt-1 text-sm text-red-500">{errors.selectedFlow}</p>
              )}
            </div> */}

            {/* For read Only */}
            {/* <input type="hidden" value={selectedFlowId || ""} readOnly /> */}

            {/* For debugging */}
            <div>
              <label className="font-semibold">Approval Flow</label>
              <div className="mt-2 rounded-lg border bg-gray-50 p-2 text-sm text-gray-600">
                {selectedFlowId
                  ? "Selected automatically after Assign To selection"
                  : "Will be selected after Assign To selection"}
              </div>
              {errors.selectedFlow && (
                <p className="mt-1 text-sm text-red-500">{errors.selectedFlow}</p>
              )}
            </div>

          </div>

          <div className="mt-8">
            {loadingTemplate && (
              <p className="mb-4 text-sm text-gray-500">Loading template...</p>
            )}

            <h2 className="mb-4 text-lg font-semibold">Permit Details</h2>

            {templateDetail && (templateDetail?.fields_config || []).length === 0 ? (
              <p className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-3 text-sm text-gray-500">
                No fields configured for this template.
              </p>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {(templateDetail?.fields_config || []).map(renderDynamicField)}
              </div>
            )}
          </div>

          <div className="mt-10">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Checklist</h2>
                <p className="text-sm text-gray-500">
                  Review each safety checkpoint before submitting this permit.
                </p>
              </div>
              {!!(templateDetail?.checklist_template?.questions || []).length && (
                <div className="rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
                  {(templateDetail?.checklist_template?.questions || []).length} questions
                </div>
              )}
            </div>

            {(templateDetail?.checklist_template?.questions || []).length === 0 ? (
              <p className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-3 text-sm text-gray-500">
                No checklist questions.
              </p>
            ) : (
              <div className="space-y-5">
                {(templateDetail?.checklist_template?.questions || []).map((q, index) => {
                  const answerRow = checklistAnswers.find((x) => x.question_id === q.id) || {};

                  return (
                    <div
                      key={q.id}
                      className="overflow-hidden rounded-2xl border border-gray-200 bg-gradient-to-br from-white to-orange-50/40 shadow-sm"
                    >
                      <div className="border-b border-gray-100 bg-white/80 px-5 py-4">
                        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                          <div className="flex items-start gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-100 text-sm font-bold text-orange-700">
                              {index + 1}
                            </div>
                            <div>
                              <p className="text-base font-semibold text-gray-900">{q.question}</p>
                              <p className="mt-1 text-xs uppercase tracking-wide text-gray-400">
                                Select the most accurate answer
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {q.photo_required && (
                              <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                                Photo required
                              </span>
                            )}
                            {answerRow.answer && (
                              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                                Answered
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="px-5 py-5">
                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                          {(q.options || []).map((opt, idx) => {
                            const value = typeof opt === "object" ? opt.value : opt;
                            const selected = answerRow.answer === value;
                            return (
                              <button
                                key={`${q.id}-${idx}-${value}`}
                                type="button"
                                onClick={() =>
                                  handleChecklistAnswerChange(q.id, "answer", value)
                                }
                                className={[
                                  "group rounded-2xl border px-4 py-3 text-left transition-all duration-150",
                                  selected
                                    ? "border-orange-400 bg-orange-500 text-white shadow-md shadow-orange-100"
                                    : "border-gray-200 bg-white text-gray-700 hover:border-orange-300 hover:bg-orange-50",
                                ].join(" ")}
                              >
                                <div className="flex items-center justify-between gap-3">
                                  <span className="text-sm font-semibold">{value}</span>
                                  <span
                                    className={[
                                      "flex h-5 w-5 items-center justify-center rounded-full border text-[11px] font-bold transition-colors",
                                      selected
                                        ? "border-white/70 bg-white text-orange-600"
                                        : "border-gray-300 text-transparent group-hover:border-orange-300",
                                    ].join(" ")}
                                  >
                                    ✓
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {q.photo_required && (
                          <div className="mt-5 rounded-xl border border-gray-200 bg-white p-4">
                            <div className="mb-2 flex items-center justify-between gap-3">
                              <label className="text-sm font-semibold text-gray-800">Photo URL</label>
                              <span className="text-xs text-gray-400">Required evidence</span>
                            </div>
                            <input
                              type="text"
                              value={answerRow.photo_url || ""}
                              onChange={(e) =>
                                handleChecklistAnswerChange(q.id, "photo_url", e.target.value)
                              }
                              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none transition focus:border-orange-400 focus:bg-white"
                              placeholder="Enter photo URL"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-10">
            <h2 className="mb-4 text-lg font-semibold">Assign Permit To</h2>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border p-4">
                <label className="font-semibold">Assign To Role</label>

                <select
                  value={initialAssignRole}
                  onChange={(e) => applyInitialAssignmentRole(e.target.value)}
                  className="mt-2 w-full rounded-lg border p-2"
                >
                  <option value="">Select role</option>
                  {getInitialAssignRoleOptions().map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>

                {errors.initialAssignRole && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.initialAssignRole}
                  </p>
                )}

                {selectedFlowId && (
                  <p className="mt-2 text-xs text-gray-500">
                    Flow selected automatically based on creator role and assigned role.
                  </p>
                )}
              </div>

              <div className="rounded-xl border p-4">
                <label className="font-semibold">Assign To User</label>

                <select
                  value={stageAssignments?.[0]?.assigned_user_id || ""}
                  onChange={(e) =>
                    handleStageAssignmentUserChange(
                      stageAssignments?.[0]?.flow_stage_id,
                      e.target.value
                    )
                  }
                  disabled={!initialAssignRole || stageAssignments.length === 0}
                  className="mt-2 w-full rounded-lg border p-2"
                >
                  <option value="">Select user</option>

                  {getUsersForStage(initialAssignRole).length === 0 ? (
                    <option disabled>
                      {organizationUsers.length === 0
                        ? "No users loaded for this project/organization"
                        : `No ${initialAssignRole} users available`}
                    </option>
                  ) : (
                    getUsersForStage(initialAssignRole).map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))
                  )}
                </select>

                {stageAssignments?.[0]?.flow_stage_id &&
                  errors[`stage_${stageAssignments[0].flow_stage_id}`] && (
                    <p className="mt-1 text-sm text-red-500">
                      {errors[`stage_${stageAssignments[0].flow_stage_id}`]}
                    </p>
                  )}
              </div>
            </div>
          </div>


          {isCurrentAssignee && (
            <div className="mt-10 rounded-2xl border border-blue-200 bg-blue-50 p-5">
              <h2 className="mb-2 text-lg font-semibold text-blue-900">
                Approval Action
              </h2>

              <p className="mb-4 text-sm text-blue-700">
                Current Stage:{" "}
                <strong>{permitDetail?.current_stage_config?.stage_label || permitDetail?.current_stage}</strong>
              </p>

              {nextStage ? (
                <div className="mb-4">
                  <label className="font-semibold">
                    Assign next stage to {nextStage.role_name}
                  </label>

                  <select
                    value={nextAssigneeUserId}
                    onChange={(e) => setNextAssigneeUserId(e.target.value)}
                    className="mt-2 w-full rounded-lg border p-2"
                  >
                    <option value="">Select {nextStage.role_name}</option>
                    {getNextStageUsers().map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <p className="mb-4 rounded-lg bg-white px-3 py-2 text-sm text-green-700">
                  This is the final approval stage.
                </p>
              )}

              <div className="mb-4">
                <label className="font-semibold">Remarks</label>
                <textarea
                  value={actionRemarks}
                  onChange={(e) => setActionRemarks(e.target.value)}
                  className="mt-2 w-full rounded-lg border p-2"
                  rows={3}
                  placeholder="Enter approval/rejection remarks"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleApprovePermit}
                  disabled={saving}
                  className="rounded-lg bg-green-600 px-4 py-2 font-medium text-white"
                >
                  {nextStage ? "Approve & Forward" : "Final Approve"}
                </button>

                <button
                  type="button"
                  onClick={handleRejectPermit}
                  disabled={saving}
                  className="rounded-lg bg-red-600 px-4 py-2 font-medium text-white"
                >
                  Reject
                </button>
              </div>
            </div>
          )}

          {(!permitDetail || ["draft", "rejected"].includes(String(permitDetail?.current_status || "draft").toLowerCase())) && (
            <div className="mt-10 flex gap-3">
              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={saving}
                className="rounded-lg border px-4 py-2 font-medium"
              >
                {saving ? "Saving..." : "Save Draft"}
              </button>

              <button
                type="button"
                onClick={handleSubmitPermit}
                disabled={saving}
                className="rounded-lg bg-orange-500 px-4 py-2 font-medium text-white"
              >
                {saving ? "Submitting..." : "Submit Permit"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default PermitToWork;
