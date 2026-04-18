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
  getUsersByProject,
  getUsersByOrganization,
  resolveActiveProjectId,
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
  const [organizationUsers, setOrganizationUsers] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [loadingTemplate, setLoadingTemplate] = useState(false);
  const [loadingPermit, setLoadingPermit] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);

  const projectId = resolveActiveProjectId?.() || null;
  const organizationId = resolveOrgId?.() || null;

  const normalizeUsers = (users) => {
    return (users || []).map((u) => ({
      id: u.id,
      name: u.first_name
        ? `${u.first_name} ${u.last_name || ""}`.trim()
        : u.name || u.username || `User ${u.id}`,
      role:
        u.role ||
        (Array.isArray(u.roles) ? u.roles[0] : "") ||
        u.role_name ||
        u.user_role ||
        u.designation ||
        "",
    }));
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

        const usersList = Array.isArray(usersRes?.data)
          ? usersRes.data
          : usersRes?.data?.results || [];

        setTemplates(templateList);
        setOrganizationUsers(normalizeUsers(usersList));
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

  const buildInitialChecklistAnswers = (questions) =>
    (questions || []).map((q) => ({
      question_id: q.id,
      answer: "",
      photo_url: "",
    }));

  const buildInitialStageAssignments = (flowId, template) => {
    const flowLink = (template?.flow_options || []).find(
      (x) => String(x?.approval_flow?.id) === String(flowId)
    );
    const stages = flowLink?.approval_flow?.stages || [];

    return stages.map((stage) => ({
      flow_stage_id: stage.id,
      assigned_user_id: "",
      assigned_user_name: "",
      assigned_role_name: stage.role_name || "",
    }));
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

        setSelectedFlowId(String(defaultFlow || ""));
        setFormData(buildInitialFormData(detail?.fields_config || []));
        setChecklistAnswers(buildInitialChecklistAnswers(detail?.checklist_template?.questions || []));
        setStageAssignments(buildInitialStageAssignments(defaultFlow, detail));
        (detail?.fields_config || []).forEach((row) => {
          const fd = row.field_definition || {};
          const key = fd.key;

          if (!key) return;

          const isLocationField =
            key.toLowerCase().includes("location") ||
            fd.label?.toLowerCase().includes("location");

          if (isLocationField) {
            fetchUserLocation(key);
          }
        });
      } catch (err) {
        toast.error(err?.response?.data?.detail || "Failed to load template details.");
      } finally {
        setLoadingTemplate(false);
      }
    };

    run();
  }, [selectedTemplateId]);

  useEffect(() => {
    if (!selectedFlowId || !templateDetail) return;
    setStageAssignments(buildInitialStageAssignments(selectedFlowId, templateDetail));
  }, [selectedFlowId, templateDetail]);

  useEffect(() => {
    if (!permitId) return;

    const run = async () => {
      setLoadingPermit(true);
      hydratingPermitRef.current = true;
      try {
        const res = await getPermit(permitId);
        const permit = res?.data;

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
        setStageAssignments(
          (permit?.stage_assignments || []).map((row) => ({
            flow_stage_id: row?.flow_stage?.id,
            assigned_user_id: row?.assigned_user_id || "",
            assigned_user_name: row?.assigned_user_name || "",
            assigned_role_name: row?.assigned_role_name || "",
          }))
        );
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
    setChecklistAnswers((prev) =>
      prev.map((row) => (row.question_id === questionId ? { ...row, [field]: value } : row))
    );
  };

  const getUsersForStage = (roleName) => {
    if (!roleName) return organizationUsers;

    return organizationUsers.filter((u) =>
      String(u.role || "")
        .toLowerCase()
        .includes(String(roleName).toLowerCase())
    );
  };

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
    if (!selectedFlowId) nextErrors.selectedFlow = "Approval flow is required.";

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

      if (id) {
        await updatePermit(id, payload);
      } else {
        const res = await createPermit(payload);
        id = res?.data?.id;
      }

      if (!id) throw new Error("Permit id not found.");

      await submitPermit(id);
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
    const isLocationField =
      key.toLowerCase().includes("location") ||
      fd.label?.toLowerCase().includes("location");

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
          readOnly={isLocationField}
        />
        {isLocationField && loadingLocation && (
          <p className="mt-1 text-xs text-gray-500">Fetching current location...</p>
        )}
        {errors[key] && <p className="mt-1 text-sm text-red-500">{errors[key]}</p>}
      </div>
    );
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

            <div>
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
            <h2 className="mb-4 text-lg font-semibold">Checklist</h2>

            {(templateDetail?.checklist_template?.questions || []).length === 0 ? (
              <p className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-3 text-sm text-gray-500">
                No checklist questions.
              </p>
            ) : (
              <div className="space-y-4">
                {(templateDetail?.checklist_template?.questions || []).map((q) => {
                  const answerRow = checklistAnswers.find((x) => x.question_id === q.id) || {};

                  return (
                    <div key={q.id} className="rounded-xl border p-4">
                      <p className="font-medium">{q.question}</p>

                      <div className="mt-3 flex flex-wrap gap-4">
                        {(q.options || []).map((opt, idx) => {
                          const value = typeof opt === "object" ? opt.value : opt;
                          return (
                            <label key={`${q.id}-${idx}-${value}`} className="flex items-center gap-2">
                              <input
                                type="radio"
                                name={`question_${q.id}`}
                                checked={answerRow.answer === value}
                                onChange={() =>
                                  handleChecklistAnswerChange(q.id, "answer", value)
                                }
                              />
                              <span>{value}</span>
                            </label>
                          );
                        })}
                      </div>

                      {q.photo_required && (
                        <div className="mt-3">
                          <label className="text-sm font-medium">Photo URL</label>
                          <input
                            type="text"
                            value={answerRow.photo_url || ""}
                            onChange={(e) =>
                              handleChecklistAnswerChange(q.id, "photo_url", e.target.value)
                            }
                            className="mt-1 w-full rounded-lg border p-2"
                            placeholder="Enter photo URL"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-10">
            <h2 className="mb-4 text-lg font-semibold">Stage Assignments</h2>

            {stageAssignments.length === 0 ? (
              <p className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-3 text-sm text-gray-500">
                No stages configured.
              </p>
            ) : (
              <div className="space-y-4">
                {(stageAssignments || []).map((row) => {
                  const flowLink = (templateDetail?.flow_options || []).find(
                    (x) => String(x?.approval_flow?.id) === String(selectedFlowId)
                  );
                  const stage = (flowLink?.approval_flow?.stages || []).find(
                    (s) => s.id === row.flow_stage_id
                  );
                  const usersForStage = getUsersForStage(stage?.role_name);

                  console.log("All users:", organizationUsers);
                  console.log("Stage role:", stage?.role_name);

                  return (
                    <div key={row.flow_stage_id} className="rounded-xl border p-4">
                      <p className="font-medium">{stage?.stage_label || row.assigned_role_name}</p>
                      <p className="mb-2 text-sm text-gray-500">
                        Role: {stage?.role_name || row.assigned_role_name}
                      </p>

                      <select
                        value={row.assigned_user_id || ""}
                        onChange={(e) =>
                          handleStageAssignmentUserChange(row.flow_stage_id, e.target.value)
                        }
                        className="w-full rounded-lg border p-2"
                      >
                        <option value="">Select user</option>
                        {usersForStage.length === 0 ? (
                          <option disabled>No users available for this role</option>
                        ) : (
                          usersForStage.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name}
                            </option>
                          ))
                        )}
                      </select>

                      {errors[`stage_${row.flow_stage_id}`] && (
                        <p className="mt-1 text-sm text-red-500">
                          {errors[`stage_${row.flow_stage_id}`]}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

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
        </div>
      </div>
    </div>
  );
}

export default PermitToWork;
