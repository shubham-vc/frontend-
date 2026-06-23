// frontendservice/kounstruct-frontend/src/containers/setup/Safety_setup/SafetyCategory.jsx
import React, { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import { listSafetyCategories, createSafetyCategory } from "../../../api";

function SafetyCategory({
    categories,
    setCategories,
    selectedCategoryId,
    onSelectCategory,
    projects,
    selectedProjectId,
    onSelectProject,
    orgId,
    projectId,
    projectsLoading,
}) {
    const [showModal, setShowModal] = useState(false);
    const [newName, setNewName] = useState("");
    const [addLoading, setAddLoading] = useState(false);
    const [categoriesLoading, setCategoriesLoading] = useState(false);

    const safeProjects = Array.isArray(projects) ? projects : [];
    const safeCategories = Array.isArray(categories) ? categories : [];

    // Fetch categories when org and project are selected
    useEffect(() => {
        if (!orgId || !projectId) {
            if (setCategories) setCategories([]);
            return;
        }
        let cancelled = false;
        setCategoriesLoading(true);
        const load = async () => {
            try {
                const res = await listSafetyCategories({
                    org_id: orgId,
                    project_id: projectId,
                    active: true,
                });
                const data = res?.data ?? res;
                const list = Array.isArray(data) ? data : data?.results ?? [];
                if (!cancelled && setCategories) setCategories(list);
            } catch (e) {
                console.error(e);
                if (!cancelled) toast.error("Failed to load categories");
                if (!cancelled && setCategories) setCategories([]);
            } finally {
                if (!cancelled) setCategoriesLoading(false);
            }
        };
        load();
        return () => { cancelled = true; };
    }, [orgId, projectId, setCategories]);

    const handleAdd = async () => {
        if (!newName.trim()) {
            toast.error("Category name is required.");
            return;
        }
        if (!orgId || !projectId) {
            toast.error("Please select a project first.");
            return;
        }
        setAddLoading(true);
        try {
            const res = await createSafetyCategory({
                org_id: Number(orgId),
                project_id: Number(projectId),
                name: newName.trim(),
                description: "",
                active: true,
            });
            const created = res?.data ?? res;
            if (created?.id) {
                onSelectCategory(created.id);
                const listRes = await listSafetyCategories({
                    org_id: orgId,
                    project_id: projectId,
                    active: true,
                });
                const data = listRes?.data ?? listRes;
                const next = Array.isArray(data) ? data : data?.results ?? [];
                if (setCategories) setCategories(next);
                setShowModal(false);
                setNewName("");
                toast.success("Category created.");
            }
        } catch (e) {
            console.error(e);
            const msg = e?.response?.data?.name?.[0]
                || e?.response?.data?.detail
                || "Failed to create category";
            toast.error(msg);
        } finally {
            setAddLoading(false);
        }
    };

    // Automatically resolve/create "Permit To Work" category
    useEffect(() => {
        if (categoriesLoading || !orgId || !projectId || !categories) return;

        const isPermitToWorkFlow = window.location.pathname.includes("permit-to-work");
        if (!isPermitToWorkFlow) return;

        const defaultCategoryName = "Permit To Work";
        const found = categories.find(c => String(c.name).toLowerCase() === defaultCategoryName.toLowerCase());
        
        if (found) {
            if (String(selectedCategoryId) !== String(found.id)) {
                onSelectCategory?.(found.id);
            }
        } else {
            const autoCreate = async () => {
                try {
                    const res = await createSafetyCategory({
                        org_id: Number(orgId),
                        project_id: Number(projectId),
                        name: defaultCategoryName,
                        description: "Permit To Work Templates",
                        active: true,
                    });
                    const created = res?.data ?? res;
                    if (created?.id) {
                        onSelectCategory?.(created.id);
                        const listRes = await listSafetyCategories({
                            org_id: orgId,
                            project_id: projectId,
                            active: true,
                        });
                        const data = listRes?.data ?? listRes;
                        const next = Array.isArray(data) ? data : data?.results ?? [];
                        if (setCategories) setCategories(next);
                    }
                } catch (e) {
                    console.error("Failed to auto create default category, attempting to resolve existing one...", e);
                    try {
                        const listRes = await listSafetyCategories({
                            org_id: orgId,
                            project_id: projectId,
                        });
                        const data = listRes?.data ?? listRes;
                        const next = Array.isArray(data) ? data : data?.results ?? [];
                        const foundAgain = next.find(c => String(c.name).toLowerCase() === defaultCategoryName.toLowerCase());
                        if (foundAgain) {
                            onSelectCategory?.(foundAgain.id);
                            if (setCategories) setCategories(next);
                        }
                    } catch (err) {
                        console.error("Failed to fallback fetch categories", err);
                    }
                }
            };
            autoCreate();
        }
    }, [categories, categoriesLoading, orgId, projectId, selectedCategoryId, onSelectCategory, setCategories]);

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-orange-100 p-6">
            <h2 className="text-base font-semibold text-gray-900 mb-4">
                Select Project
            </h2>

            {projectsLoading ? (
                <p className="text-sm text-gray-500">Loading projects...</p>
            ) : (
                <div className="flex flex-col gap-4 mb-4">
                    <div>
                        <label className="text-xs font-medium text-gray-700 block mb-1">Project</label>
                        <select
                            value={selectedProjectId || ""}
                            onChange={(e) => onSelectProject?.(e.target.value)}
                            className="w-full max-w-md rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800"
                        >
                            <option value="">Select Project</option>
                            {safeProjects.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            )}
        </div>
    );
}

export default SafetyCategory;
