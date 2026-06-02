import { useRef, useState } from "react";
import { UploadCloud, X } from "lucide-react";

/* Inline Tailwind replacements for unavailable shared UI components. */
const Button = ({ type = "button", className = "", children, ...props }) => (
  <button
    type={type}
    className={`inline-flex h-10 items-center justify-center rounded-md bg-sky-700 px-5 text-sm font-medium text-white transition hover:bg-sky-800 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    {...props}
  >
    {children}
  </button>
);

const Input = ({ className = "", ...props }) => (
  <input
    className={`h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 ${className}`}
    {...props}
  />
);

const Label = ({ className = "", children, ...props }) => (
  <label className={`text-sm font-medium text-slate-700 ${className}`} {...props}>
    {children}
  </label>
);

const Checkbox = ({ checked, onCheckedChange, className = "", ...props }) => (
  <input
    type="checkbox"
    checked={checked}
    onChange={(event) => onCheckedChange(event.target.checked)}
    className={`h-4 w-4 shrink-0 rounded border-slate-300 accent-sky-700 ${className}`}
    {...props}
  />
);

const FormHeader = () => (
  <header className="border-b border-slate-200 bg-white">
    <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-sky-700">
          HSE Records
        </p>
        <p className="text-base font-semibold text-slate-800">Site HSE Induction</p>
      </div>
      <p className="hidden text-xs text-slate-500 sm:block">Attendance Sheet</p>
    </div>
  </header>
);

const SectionCard = ({ step, title, description, children }) => (
  <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
    <div className="border-b border-slate-200 bg-sky-700 px-4 py-3 text-white sm:px-5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-sky-700">
          {step}
        </span>
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="mt-0.5 text-xs text-sky-100">{description}</p>
        </div>
      </div>
    </div>
    <div className="p-4 sm:p-5">{children}</div>
  </section>
);

const DETAIL_FIELDS = [
  { id: "project", label: "Project", placeholder: "e.g. Project Alpha" },
  { id: "referenceNo", label: "Reference No.", placeholder: "e.g. HSE-IND-0142" },
  { id: "date", label: "Date", type: "date" },
  { id: "duration", label: "Duration", placeholder: "e.g. 2 hours" },
  { id: "trainer", label: "Trainer", placeholder: "Full name" },
  { id: "departmentCovered", label: "Department Covered", placeholder: "e.g. Civil Works" },
  { id: "venue", label: "Venue", placeholder: "e.g. Site Office — Room 2" },
  { id: "lineSupervisor", label: "Name of the Line Supervisor", placeholder: "Full name" },
];

const TOPICS = [
  "HSE Policy",
  "General Housekeeping",
  "Use of Personal Protective Equipment (PPEs)",
  "Use and Inspection of Tool and Tackles",
  "HIRA",
  "General Site Safety Rules & Regulations",
  "Safe Access",
  "Emergency Response",
  "Fire Safety & fire fighting training",
  "Emergency Contact Numbers",
  "First Aid",
  "Safe Erection procedure of column & beam",
  "Fault/Complaint Reporting Procedure",
  "Hot Work",
  "Electrical Safety",
  "Site Welfare Facility",
  "Work At Height",
  "Excavation Safety",
  "Permit System",
  "Cold Work",
  "Safety Committee",
  "Working on Scaffolds",
  "No smoking policy",
  "Environmental Issues",
  "Hazard identification",
  "Manual material handling",
  "Working with Hazardous Chemicals",
  "Safety Violation & fine",
  "Vehicle Safety",
  "Incident, Accident Prevention & Reporting",
];

const Induction = () => {
  const [details, setDetails] = useState({});
  const [topics, setTopics] = useState([]);
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [notice, setNotice] = useState(null);
  const inputRef = useRef(null);

  const showNotice = (type, title, description = "") => {
    setNotice({ type, title, description });
  };

  const updateDetail = (id, value) =>
    setDetails((d) => ({ ...d, [id]: value }));

  const toggleTopic = (topic, checked) =>
    setTopics((t) => (checked ? [...t, topic] : t.filter((x) => x !== topic)));

  const handleFiles = (list) => {
    if (!list) return;
    const incoming = Array.from(list).filter((f) => f.size <= 10 * 1024 * 1024);
    if (incoming.length !== list.length) {
      showNotice("error", "Some files exceeded 10MB and were skipped.");
    }
    const newPreviews = incoming.map((f) =>
      f.type.startsWith("image/") ? URL.createObjectURL(f) : null,
    );
    setFiles((prev) => [...prev, ...incoming]);
    setPreviews((prev) => [...prev, ...newPreviews]);
  };

  const removeFile = (idx) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!details.project || !details.date) {
      showNotice(
        "error",
        "Please complete the required fields",
        "Project and Date are required.",
      );
      return;
    }
    showNotice(
      "success",
      "Induction record submitted",
      `${topics.length} topic(s) covered, ${files.length} file(s) attached.`,
    );
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <FormHeader />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-800">
            Attendance Sheet — Site HSE Induction
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Record induction details, topics covered, and attach the signed attendance sheet.
          </p>
        </div>

        {notice && (
          <div
            role="alert"
            className={`mb-6 flex items-start justify-between gap-3 rounded-md border px-4 py-3 text-sm ${
              notice.type === "success"
                ? "border-green-200 bg-green-50 text-green-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            <div>
              <p className="font-medium">{notice.title}</p>
              {notice.description && (
                <p className="mt-0.5 text-xs">{notice.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="rounded p-0.5 opacity-70 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 pb-24 sm:pb-6">
          <SectionCard
            step={1}
            title="Induction Details"
            description="Provide the session and trainer information."
          >
            <div className="grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              {DETAIL_FIELDS.map((f) => (
                <div key={f.id}>
                  <Label htmlFor={f.id} className="mb-1.5 block">
                    {f.label}
                    {(f.id === "project" || f.id === "date") && (
                      <span className="text-red-600"> *</span>
                    )}
                  </Label>
                  <Input
                    id={f.id}
                    type={"type" in f ? f.type : "text"}
                    placeholder={"placeholder" in f ? f.placeholder : undefined}
                    value={details[f.id] ?? ""}
                    onChange={(e) => updateDetail(f.id, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </SectionCard>

          <SectionCard
            step={2}
            title="Typical Topics Covered During HSE Induction"
            description="Select all topics that were covered during this induction."
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {TOPICS.map((topic) => {
                const checked = topics.includes(topic);
                return (
                  <label
                    key={topic}
                    className="flex items-start gap-3 rounded-md border border-slate-200 p-3 cursor-pointer transition-colors hover:bg-slate-50 has-[:checked]:border-sky-700 has-[:checked]:bg-sky-50"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(v) => toggleTopic(topic, v === true)}
                      className="mt-0.5"
                    />
                    <span className="text-sm leading-snug text-slate-800">{topic}</span>
                  </label>
                );
              })}
            </div>
            <p className="mt-4 text-xs text-slate-500">
              {topics.length} topic{topics.length === 1 ? "" : "s"} selected
            </p>
          </SectionCard>

          <SectionCard
            step={3}
            title="Attendance Sheet Upload"
            description="Upload the signed attendance sheet(s). Accepted formats: images (JPG, PNG) or PDF. You can upload multiple files."
          >
            <div
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFiles(e.dataTransfer.files);
              }}
              className="rounded-lg border-2 border-dashed border-slate-200 p-8 text-center cursor-pointer transition-colors hover:border-sky-600 hover:bg-sky-50"
            >
              <UploadCloud className="mx-auto h-10 w-10 text-slate-500" />
              <p className="mt-2 text-sm font-medium text-slate-800">
                Click to upload or drag and drop
              </p>
              <p className="mt-1 text-xs text-slate-500">PNG, JPG, PDF up to 10MB each</p>
              <input
                ref={inputRef}
                type="file"
                multiple
                accept="image/*,application/pdf"
                onChange={(e) => handleFiles(e.target.files)}
                className="hidden"
              />
            </div>

            {files.length > 0 && (
              <div className="mt-4 space-y-2">
                <h3 className="text-sm font-semibold text-slate-800">
                  Uploaded Files ({files.length})
                </h3>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                  {files.map((f, idx) => (
                    <div
                      key={idx}
                      className="relative rounded-md border border-slate-200 bg-slate-50 p-2"
                    >
                      {previews[idx] ? (
                        <img
                          src={previews[idx]}
                          alt={f.name}
                          className="h-32 w-full rounded object-cover"
                        />
                      ) : (
                        <div className="flex h-32 w-full items-center justify-center rounded bg-slate-100 text-xs text-slate-500">
                          PDF Document
                        </div>
                      )}
                      <p className="mt-2 truncate text-xs text-slate-800" title={f.name}>
                        {f.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {(f.size / 1024).toFixed(1)} KB
                      </p>
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white transition-colors hover:bg-red-700"
                        aria-label="Remove file"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </SectionCard>

          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:static sm:inset-auto sm:flex sm:justify-end sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:backdrop-blur-none">
            <div className="mx-auto flex max-w-6xl items-center justify-end gap-2 sm:max-w-none">
              <Button type="submit" className="min-w-[140px]">
                Submit Record
              </Button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
};

export default Induction;
