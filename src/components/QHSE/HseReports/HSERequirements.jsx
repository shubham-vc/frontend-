import { useMemo, useRef, useState } from "react";
import {
  ClipboardList,
  Save,
  RotateCcw,
  Paperclip,
  XCircle,
  Search,
  Download,
} from "lucide-react";

const ITEMS = [
  "OHSE Plan",
  "Emergency Preparedness Plan",
  "Waste management plan",
  "Site Logistics Plan",
  "Sign off responsibility matrix, penalty classes, gate & waste management",
  "Safety organization Chart",
  "Hospital Tie Up Letter",
  "Form work engineer's test certificate for Scaffold/Mobile scaffold",
  "Drinking water Test certificate",
  "Profiles of Safety personnel's",
  "Authorization letter for electrician & profile",
  "Authorization letter for Scaffolder & profile",
  "Authorization letter for Qualified & experienced Male Nurse or First-aider",
  "ID Card approval from CLIENT",
  "PPE approval from CLIENT",
  "Job specific training-calendar",
  "Toolbox Talk & Pep Talk",
  "Emergency evacuation Mock drill-Matrix",
  "ELCB/RCCB Testing-Matrix",
  "Tools & tackles and Ladders inspection-Matrix",
  "Snake & Pest Control - Matrix (For base build projects)",
  "Safety committee formation & meeting-Matrix",
  "Illumination study around the site",
  "Noise study at site and maintain records",
  "PPE test certificates",
  "Fire Extinguisher test certificates",
  "Competency certificate for crane operators",
  "Welder qualified certificate",
  "Labor license",
  "Third party liability policy",
  "Labor compensation policy",
  "CAR policy",
  "Labor migration certificate",
  "Medical fitness certificate for worker",
  "Color vision test report for operators & Drivers",
  "Valid driving licenses, vehicle fitness, insurance for the vehicles & equipment's (wheel mounted cranes, earth moving machines like JCBs etc.)",
  "Calibration certificates for welding machines",
  "Third party certificates for air compressors",
  "Material safety data sheets (MSDS) of all materials",
  "Delegation of OHSE responsibilities",
  "Nonconformity reports",
  "Daily observation & compliance file",
  "Site notes & mail correspondence etc.",
  "Method statements & job safety analysis",
  "All work permits",
  "Relevant checklist",
  "List of project documents maintained at site",
  "Incident, Accident investigation reports",
  "HIRA & AIA",
];

const MANDATORY_ITEMS = [
  "Safety Posters",
  "Safety Sign Boards",
  "Safety policy display at site",
  "Project Information Board",
  "Emergency Contact Number display",
  "OHSE statistic board",
  "Safety Bulletin board",
  "PPE display Board",
  "Emergency vehicle/ ambulance",
  "Mandatory First Aid accessories",
  "Fire extinguishers & Fire Buckets",
  "Outdoor industrial Metal PDB with lock & key",
  "Emergency siren",
  "Megaphone",
  "Nail collecting Magnet (For base build projects)",
  "Scaffolding Tags",
  "LOTO Tags",
  "Trash Bins",
  "Barricades/ caution tapes/routing signage's",
];

const SITE_ITEMS = [
  "Drinking water arrangement for workers",
  "Workers Toilet & sanitation",
  "First Aid centre",
  "Safety Induction Room",
  "Emergency Assembly point",
  "Emergency vehicle/ ambulance Driver Number display at security room",
  "Vehicle barrier at entry (For base build projects)",
  "Safety gate & park",
  "Scrap Yard",
  "DA Gas Cylinder Yard",
  "Oxygen Gas Cylinder Yard",
  "Welding yard",
  "Fuel storage yard (For base build projects)",
  "Cement storage Yard",
  "Chemical storage Yard",
  "Other flammable storage Yard",
];

const SECTIONS = [
  { title: "Documentation & Compliance", items: ITEMS },
  { title: "Mandatory OHSE Items on Site", items: MANDATORY_ITEMS },
  { title: "Site Implementation", items: SITE_ITEMS },
];


const PROJECTS = [
  "Project Alpha - Mumbai",
  "Project Beta - Bengaluru",
  "Project Gamma - Pune",
  "Project Delta - Hyderabad",
];

const today = () => new Date().toISOString().slice(0, 10);

export default function HSERequirements() {
  const [project, setProject] = useState("");
  const [contractor, setContractor] = useState("");
  const [preparedBy, setPreparedBy] = useState("");
  const [reviewDate, setReviewDate] = useState(today());
  const [search, setSearch] = useState("");

  const [rows, setRows] = useState({});
  const [notice, setNotice] = useState(null);
  const fileInputs = useRef({});

  const showNotice = (type, message) => {
    setNotice({ type, message });
  };

  const keyOf = (s, i) => `${s}-${i}`;
  const getRow = (k) =>
    rows[k] ?? { attachment: "", remark: "" };

  const update = (k, patch) =>
    setRows((p) => ({ ...p, [k]: { ...getRow(k), ...patch } }));

  const stats = useMemo(() => {
    const total = SECTIONS.reduce((count, section) => count + section.items.length, 0);
    const rowValues = Object.values(rows);
    const attachments = rowValues.filter((row) => Boolean(row.attachment)).length;
    const remarks = rowValues.filter((row) => Boolean(row.remark?.trim())).length;

    return { total, attachments, remarks };
  }, [rows]);


  const handleFile = (k, file) => {
    if (!file) return;
    update(k, { attachment: file.name });
    showNotice("success", `Attached: ${file.name}`);
  };

  const handleSubmit = () => {
    if (!project) {
      showNotice("error", "Please select a project");
      return;
    }
    const payload = {
      project,
      contractor,
      preparedBy,
      reviewDate,
      stats,
      entries: SECTIONS.flatMap((s, si) =>
        s.items.map((detail, ii) => ({
          section: s.title,
          srNo: ii + 1,
          detail,
          ...getRow(keyOf(si, ii)),
        })),
      ),
    };
    console.log("HSE Requirements submission:", payload);
    showNotice("success", "HSE Requirements saved successfully");
  };

  const handleReset = () => {
    setRows({});
    setProject("");
    setContractor("");
    setPreparedBy("");
    setReviewDate(today());
    setSearch("");
    showNotice("info", "Form reset");
  };

  const matches = (text, sectionTitle) => {
    if (!search.trim()) return true;
    const query = search.toLowerCase();
    return (
      text.toLowerCase().includes(query) ||
      sectionTitle.toLowerCase().includes(query)
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-slate-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center">
              <ClipboardList className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">HSE Requirements Tracker</h1>
              <p className="text-blue-100 text-sm">
                Track and manage Health, Safety & Environment compliance items
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-lg bg-white/10 hover:bg-white/20 px-4 py-2 text-sm font-medium transition"
            >
              <RotateCcw className="h-4 w-4" /> Reset
            </button>
            <button
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 rounded-lg bg-white text-blue-700 hover:bg-blue-50 px-4 py-2 text-sm font-semibold shadow transition"
            >
              <Save className="h-4 w-4" /> Save
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {notice && (
          <div
            role="alert"
            className={`flex items-center justify-between gap-3 rounded-md border px-4 py-3 text-sm ${
              notice.type === "success"
                ? "border-green-200 bg-green-50 text-green-800"
                : notice.type === "error"
                  ? "border-red-200 bg-red-50 text-red-800"
                  : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            <span>{notice.message}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-current opacity-70 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <XCircle className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Summary */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { label: "Total Requirements", value: stats.total, icon: ClipboardList },
            { label: "Attachments Added", value: stats.attachments, icon: Paperclip },
            { label: "Remarks Added", value: stats.remarks, icon: ClipboardList },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
                <item.icon className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs text-slate-500">{item.label}</div>
                <div className="text-lg font-semibold text-slate-800">{item.value}</div>
              </div>
            </div>
          ))}
        </div>

        {/* General info */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-5 py-3 font-semibold">
            General Information
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Project *</label>
              <select
                value={project}
                onChange={(e) => setProject(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select project</option>
                {PROJECTS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Contractor</label>
              <input
                value={contractor}
                onChange={(e) => setContractor(e.target.value)}
                placeholder="Contractor name"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Prepared By</label>
              <input
                value={preparedBy}
                onChange={(e) => setPreparedBy(e.target.value)}
                placeholder="Name"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Review Date</label>
              <input
                type="date"
                value={reviewDate}
                onChange={(e) => setReviewDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search requirements..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Sections */}
        {SECTIONS.map((section, si) => {
          const filtered = section.items
            .map((d, ii) => ({ d, ii }))
            .filter(({ d }) => matches(d, section.title));
          if (filtered.length === 0) return null;
          return (
            <div
              key={section.title}
              className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden"
            >
              <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-5 py-3 flex items-center justify-between">
                <div className="font-semibold">{section.title}</div>
                <span className="text-xs bg-white/20 rounded-full px-2.5 py-0.5">
                  {section.items.length} items
                </span>
              </div>

              {/* Desktop table */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600 text-xs uppercase tracking-wide">
                    <tr>
                      <th className="px-3 py-2.5 text-left w-14">Sr.</th>
                      <th className="px-3 py-2.5 text-left">Requirement</th>
                      <th className="px-3 py-2.5 text-left w-52">Attachment</th>
                      <th className="px-3 py-2.5 text-left w-64">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map(({ d, ii }) => {
                      const k = keyOf(si, ii);
                      const row = getRow(k);
                      return (
                        <tr key={k} className="hover:bg-blue-50/30">
                          <td className="px-3 py-2.5 text-slate-500 font-medium">{ii + 1}</td>
                          <td className="px-3 py-2.5 text-slate-800">{d}</td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2">
                              <input
                                ref={(el) => (fileInputs.current[k] = el)}
                                type="file"
                                className="hidden"
                                onChange={(e) => handleFile(k, e.target.files?.[0])}
                              />
                              <button
                                type="button"
                                onClick={() => fileInputs.current[k]?.click()}
                                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                              >
                                <Paperclip className="h-3.5 w-3.5" />
                                Upload
                              </button>
                              {row.attachment && (
                                <span
                                  className="truncate max-w-[120px] text-xs text-blue-700"
                                  title={row.attachment}
                                >
                                  {row.attachment}
                                </span>
                              )}
                              {row.attachment && (
                                <button
                                  type="button"
                                  onClick={() => update(k, { attachment: "" })}
                                  className="text-rose-500 hover:text-rose-700"
                                  title="Remove"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <textarea
                              value={row.remark}
                              onChange={(e) => update(k, { remark: e.target.value })}
                              rows={2}
                              placeholder="Add remarks..."
                              className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs resize-y focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="lg:hidden divide-y divide-slate-100">
                {filtered.map(({ d, ii }) => {
                  const k = keyOf(si, ii);
                  const row = getRow(k);
                  return (
                    <div key={k} className="p-4 space-y-3">
                      <div className="flex items-start gap-2">
                        <span className="text-xs font-semibold text-slate-500 bg-slate-100 rounded-md px-2 py-0.5 mt-0.5">
                          #{ii + 1}
                        </span>
                        <div className="text-sm text-slate-800 font-medium">{d}</div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 mb-1">
                          Attachment
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            ref={(el) => (fileInputs.current[k] = el)}
                            type="file"
                            className="hidden"
                            onChange={(e) => handleFile(k, e.target.files?.[0])}
                          />
                          <button
                            type="button"
                            onClick={() => fileInputs.current[k]?.click()}
                            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
                          >
                            <Paperclip className="h-3.5 w-3.5" /> Upload
                          </button>
                          {row.attachment && (
                            <span className="truncate text-xs text-blue-700 flex-1">
                              {row.attachment}
                            </span>
                          )}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-500 mb-1">
                          Remarks
                        </label>
                        <textarea
                          value={row.remark}
                          onChange={(e) => update(k, { remark: e.target.value })}
                          rows={2}
                          placeholder="Add remarks..."
                          className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-xs"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        <div className="flex justify-end gap-2 pb-8">
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-5 py-2.5 text-sm font-medium text-slate-700"
          >
            <RotateCcw className="h-4 w-4" /> Reset
          </button>
          <button
            onClick={handleSubmit}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 text-sm font-semibold shadow"
          >
            <Download className="h-4 w-4" /> Save Tracker
          </button>
        </div>
      </div>
    </div>
  );
}
