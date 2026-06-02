import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";

/* Inline Tailwind replacement for unavailable FormHeader component. */
const FormHeader = () => (
  <header className="border-b border-slate-200 bg-white">
    <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-blue-700">
          QHSE Register
        </p>
        <p className="text-base font-semibold text-slate-800">
          Calibration Register
        </p>
      </div>
      <p className="hidden text-xs text-slate-500 sm:block">
        Measuring Equipments & Instruments
      </p>
    </div>
  </header>
);

const emptyRow = () => ({
  itemDescription: "",
  makeModel: "",
  serialNo: "",
  certificateNo: "",
  calibratedDate: "",
  frequency: "6 Months",
  nextDueDate: "",
  remarks: "",
});

const inputClass =
  "w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const textareaClass =
  "w-full min-h-[56px] resize-y rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm leading-snug text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const labelClass = "mb-1 block text-xs font-medium text-slate-500";
const thClass =
  "border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-600";
const tdClass = "border border-slate-200 align-top p-2";

const frequencyOptions = ["3 Months", "6 Months", "12 Months", "As required"];

const CalibrationRegister = () => {
  const [project, setProject] = useState("");
  const [location, setLocation] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [rows, setRows] = useState([emptyRow()]);
  const [notice, setNotice] = useState(null);

  const showNotice = (type, title, description = "") => {
    setNotice({ type, title, description });
  };

  const updateRow = (index, field, value) =>
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, [field]: value } : r)));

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
      "Calibration register saved",
      `${rows.length} item${rows.length === 1 ? "" : "s"} recorded.`,
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <FormHeader />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            Calibration Register for Measuring Equipments &amp; Instruments
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Track calibration status and due dates for measuring equipment and instruments.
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
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                <label className="mb-1.5 block text-sm font-medium text-slate-600">Location</label>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Site Lab"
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
              <h2 className="text-lg font-semibold text-slate-800">Equipment Entries</h2>
              <span className="text-sm text-slate-500">{rows.length} item(s)</span>
            </div>

            {/* Register table */}
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[1200px] border-collapse text-sm">
                <thead>
                  <tr>
                    <th className={thClass + " w-12 text-center"}>Sl. No</th>
                    <th className={thClass + " min-w-[200px]"}>Item Description</th>
                    <th className={thClass + " w-40"}>Make &amp; Model</th>
                    <th className={thClass + " w-36"}>Serial No</th>
                    <th className={thClass + " w-44"}>Calibration Certificate #</th>
                    <th className={thClass + " w-36"}>Calibrated Date</th>
                    <th className={thClass + " w-32"}>Frequency</th>
                    <th className={thClass + " w-36"}>Next Due On</th>
                    <th className={thClass + " min-w-[160px]"}>Remarks</th>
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
                        <textarea
                          className={textareaClass}
                          value={row.itemDescription}
                          placeholder="e.g. Compression Testing Machine"
                          onChange={(e) => updateRow(i, "itemDescription", e.target.value)}
                        />
                      </td>
                      <td className={tdClass}>
                        <input
                          className={inputClass}
                          value={row.makeModel}
                          placeholder="Make & model"
                          onChange={(e) => updateRow(i, "makeModel", e.target.value)}
                        />
                      </td>
                      <td className={tdClass}>
                        <input
                          className={inputClass}
                          value={row.serialNo}
                          placeholder="Serial no"
                          onChange={(e) => updateRow(i, "serialNo", e.target.value)}
                        />
                      </td>
                      <td className={tdClass}>
                        <input
                          className={inputClass}
                          value={row.certificateNo}
                          placeholder="Certificate no"
                          onChange={(e) => updateRow(i, "certificateNo", e.target.value)}
                        />
                      </td>
                      <td className={tdClass}>
                        <input
                          type="date"
                          className={inputClass}
                          value={row.calibratedDate}
                          onChange={(e) => updateRow(i, "calibratedDate", e.target.value)}
                        />
                      </td>
                      <td className={tdClass}>
                        <select
                          className={inputClass}
                          value={row.frequency}
                          onChange={(e) => updateRow(i, "frequency", e.target.value)}
                        >
                          {frequencyOptions.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className={tdClass}>
                        <input
                          type="date"
                          className={inputClass}
                          value={row.nextDueDate}
                          onChange={(e) => updateRow(i, "nextDueDate", e.target.value)}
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

export default CalibrationRegister;
