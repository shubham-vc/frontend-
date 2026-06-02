import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";

/* Inline Tailwind replacement for the unavailable shared FormHeader component. */
const FormHeader = () => (
  <header className="border-b border-slate-200 bg-white">
    <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-blue-700">
          HSE Records
        </p>
        <p className="text-base font-semibold text-slate-800">
          Site HSE Induction Register
        </p>
      </div>
      <p className="hidden text-xs text-slate-500 sm:block">Induction Register</p>
    </div>
  </header>
);

const emptyRow = () => ({
  reportNo: "",
  date: "",
  time: "",
  description: "",
  location: "",
  providedTo: "",
  providedBy: "",
  attendees: "",
  remarks: "",
});

const inputClass =
  "w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const textareaClass =
  "w-full min-h-[64px] resize-y rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm leading-snug text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const labelClass = "mb-1 block text-xs font-medium text-slate-500 lg:hidden";
const thClass =
  "border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-600";
const tdClass = "border border-slate-200 align-top p-2";

const InductionRegister = () => {
  const [project, setProject] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [rows, setRows] = useState([emptyRow()]);
  const [notice, setNotice] = useState(null);

  const showNotice = (type, title, description = "") => {
    setNotice({ type, title, description });
  };

  const updateRow = (index, field, value) =>
    setRows((prev) =>
      prev.map((r, i) => (i === index ? { ...r, [field]: value } : r))
    );

  const addRow = () => setRows((prev) => [...prev, emptyRow()]);
  const removeRow = (index) =>
    setRows((prev) => (prev.length === 1 ? prev : prev.filter((_, i) => i !== index)));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!project.trim()) {
      showNotice("error", "Project name is required");
      return;
    }
    showNotice(
      "success",
      "Induction register saved",
      `${rows.length} entr${rows.length === 1 ? "y" : "ies"} recorded.`,
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <FormHeader />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            Site HSE Induction Register
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Maintain a running log of HSE inductions conducted on site.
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
              className="rounded p-0.5 opacity-70 transition hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 pb-24 sm:pb-6">
          {/* Register header details */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-600">
                  Project <span className="text-red-500">*</span>
                </label>
                <input
                  value={project}
                  onChange={(e) => setProject(e.target.value)}
                  placeholder="e.g. Project Alpha"
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-600">Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>
          </div>

          {/* Register table */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-800">Induction Entries</h2>
              <span className="text-sm text-slate-500">{rows.length} row(s)</span>
            </div>

            {/* Desktop / tablet table */}
            <div className="hidden overflow-x-auto rounded-lg border border-slate-200 lg:block">
              <table className="w-full min-w-[1100px] border-collapse">
                <thead>
                  <tr>
                    <th className={thClass + " w-12 text-center"}>Sr.</th>
                    <th className={thClass + " w-44"}>Induction Report No.</th>
                    <th className={thClass + " w-32"}>Date</th>
                    <th className={thClass + " w-24"}>Time</th>
                    <th className={thClass + " min-w-[240px]"}>Induction Description</th>
                    <th className={thClass + " w-36"}>Location</th>
                    <th className={thClass + " min-w-[200px]"}>Induction Provided to/Agency</th>
                    <th className={thClass + " w-40"}>Induction Provided by</th>
                    <th className={thClass + " w-24 text-center"}>Total Attendees</th>
                    <th className={thClass + " min-w-[180px]"}>Remarks</th>
                    <th className={thClass + " w-12 text-center"}></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={i} className="even:bg-slate-50/50">
                      <td className={tdClass + " text-center text-sm font-medium text-slate-600"}>
                        {i + 1}
                      </td>
                      <td className={tdClass}>
                        <input
                          className={inputClass}
                          value={row.reportNo}
                          placeholder="HIPPL-XXX-HSE-IND-001"
                          onChange={(e) => updateRow(i, "reportNo", e.target.value)}
                        />
                      </td>
                      <td className={tdClass}>
                        <input
                          type="date"
                          className={inputClass}
                          value={row.date}
                          onChange={(e) => updateRow(i, "date", e.target.value)}
                        />
                      </td>
                      <td className={tdClass}>
                        <input
                          className={inputClass}
                          value={row.time}
                          placeholder="08:30 AM"
                          onChange={(e) => updateRow(i, "time", e.target.value)}
                        />
                      </td>
                      <td className={tdClass}>
                        <textarea
                          className={textareaClass}
                          value={row.description}
                          placeholder="Topics covered during induction…"
                          onChange={(e) => updateRow(i, "description", e.target.value)}
                        />
                      </td>
                      <td className={tdClass}>
                        <input
                          className={inputClass}
                          value={row.location}
                          placeholder="Induction room"
                          onChange={(e) => updateRow(i, "location", e.target.value)}
                        />
                      </td>
                      <td className={tdClass}>
                        <textarea
                          className={textareaClass}
                          value={row.providedTo}
                          placeholder="Agency / person name"
                          onChange={(e) => updateRow(i, "providedTo", e.target.value)}
                        />
                      </td>
                      <td className={tdClass}>
                        <input
                          className={inputClass}
                          value={row.providedBy}
                          placeholder="Trainer name"
                          onChange={(e) => updateRow(i, "providedBy", e.target.value)}
                        />
                      </td>
                      <td className={tdClass}>
                        <input
                          type="number"
                          min={0}
                          className={inputClass + " text-center"}
                          value={row.attendees}
                          placeholder="0"
                          onChange={(e) => updateRow(i, "attendees", e.target.value)}
                        />
                      </td>
                      <td className={tdClass}>
                        <textarea
                          className={textareaClass}
                          value={row.remarks}
                          placeholder="Remark…"
                          onChange={(e) => updateRow(i, "remarks", e.target.value)}
                        />
                      </td>
                      <td className={tdClass + " text-center"}>
                        <button
                          type="button"
                          onClick={() => removeRow(i)}
                          disabled={rows.length === 1}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-red-500 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label="Remove row"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked cards */}
            <div className="space-y-4 lg:hidden">
              {rows.map((row, i) => (
                <div key={i} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-700">Entry #{i + 1}</span>
                    <button
                      type="button"
                      onClick={() => removeRow(i)}
                      disabled={rows.length === 1}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-red-500 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className={labelClass + " !block"}>Induction Report No.</label>
                      <input
                        className={inputClass}
                        value={row.reportNo}
                        placeholder="HIPPL-XXX-HSE-IND-001"
                        onChange={(e) => updateRow(i, "reportNo", e.target.value)}
                      />
                    </div>
                    <div>
                      <label className={labelClass + " !block"}>Date</label>
                      <input
                        type="date"
                        className={inputClass}
                        value={row.date}
                        onChange={(e) => updateRow(i, "date", e.target.value)}
                      />
                    </div>
                    <div>
                      <label className={labelClass + " !block"}>Time</label>
                      <input
                        className={inputClass}
                        value={row.time}
                        placeholder="08:30 AM"
                        onChange={(e) => updateRow(i, "time", e.target.value)}
                      />
                    </div>
                    <div>
                      <label className={labelClass + " !block"}>Location</label>
                      <input
                        className={inputClass}
                        value={row.location}
                        placeholder="Induction room"
                        onChange={(e) => updateRow(i, "location", e.target.value)}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass + " !block"}>Induction Description</label>
                      <textarea
                        className={textareaClass}
                        value={row.description}
                        placeholder="Topics covered during induction…"
                        onChange={(e) => updateRow(i, "description", e.target.value)}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass + " !block"}>Induction Provided to/Agency</label>
                      <textarea
                        className={textareaClass}
                        value={row.providedTo}
                        placeholder="Agency / person name"
                        onChange={(e) => updateRow(i, "providedTo", e.target.value)}
                      />
                    </div>
                    <div>
                      <label className={labelClass + " !block"}>Induction Provided by</label>
                      <input
                        className={inputClass}
                        value={row.providedBy}
                        placeholder="Trainer name"
                        onChange={(e) => updateRow(i, "providedBy", e.target.value)}
                      />
                    </div>
                    <div>
                      <label className={labelClass + " !block"}>Total Attendees</label>
                      <input
                        type="number"
                        min={0}
                        className={inputClass}
                        value={row.attendees}
                        placeholder="0"
                        onChange={(e) => updateRow(i, "attendees", e.target.value)}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelClass + " !block"}>Remarks</label>
                      <textarea
                        className={textareaClass}
                        value={row.remarks}
                        placeholder="Remark…"
                        onChange={(e) => updateRow(i, "remarks", e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addRow}
              className="mt-4 inline-flex items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 transition-colors hover:bg-blue-100"
            >
              <Plus className="h-4 w-4" /> Add Row
            </button>
          </div>

          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:static sm:inset-auto sm:flex sm:justify-end sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:backdrop-blur-none">
            <div className="mx-auto flex max-w-7xl items-center justify-end sm:max-w-none">
              <button
                type="submit"
                className="inline-flex min-w-[160px] items-center justify-center rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
              >
                Save Register
              </button>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
};

export default InductionRegister;
