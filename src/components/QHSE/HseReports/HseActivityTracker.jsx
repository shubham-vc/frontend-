import { useRef, useState } from "react";
import { Plus, Trash2, Paperclip, X } from "lucide-react";

const emptyRow = () => ({
  id: crypto.randomUUID(),
  date: "",
  activity: "",
  attachment: null,
  status: "Open",
  remarks: "",
});

const today = () => new Date().toISOString().slice(0, 10);

const statusClass = {
  Open: "text-amber-700",
  Closed: "text-green-700",
  Holiday: "text-slate-600",
  Scheduled: "text-blue-700",
};

const inputClass =
  "w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-500";

const textareaClass =
  "w-full min-h-[64px] resize-y rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-500";

export function HseActivityTracker() {
  const [project, setProject] = useState("");
  const [month, setMonth] = useState(() => {
    const date = new Date();
    return `${date.toLocaleString("en", { month: "long" })} ${date.getFullYear()}`;
  });
  const [rows, setRows] = useState([emptyRow()]);
  const fileInputs = useRef({});

  const updateRow = (id, patch) =>
    setRows((previous) =>
      previous.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );

  const addRow = () => setRows((previous) => [...previous, emptyRow()]);

  const deleteRow = (id) => {
    setRows((previous) => {
      if (previous.length === 1) return previous;

      const deletedRow = previous.find((row) => row.id === id);
      if (deletedRow?.attachment?.url) {
        URL.revokeObjectURL(deletedRow.attachment.url);
      }

      return previous.filter((row) => row.id !== id);
    });

    delete fileInputs.current[id];
  };

  const handleFile = (id, file) => {
    if (!file) return;

    const existingRow = rows.find((row) => row.id === id);
    if (existingRow?.attachment?.url) {
      URL.revokeObjectURL(existingRow.attachment.url);
    }

    const url = URL.createObjectURL(file);
    updateRow(id, {
      attachment: { name: file.name, url },
      date: today(),
      status: "Closed",
    });
  };

  const clearAttachment = (id) => {
    const row = rows.find((item) => item.id === id);

    if (row?.attachment?.url) {
      URL.revokeObjectURL(row.attachment.url);
    }

    updateRow(id, {
      attachment: null,
      status: "Open",
      date: "",
    });

    const input = fileInputs.current[id];
    if (input) input.value = "";
  };

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-6">
      <div className="mx-auto max-w-[1400px]">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">
            HSE Monthly Activity Plan Tracker
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Plan and track monthly HSE inspection and training activities.
          </p>
        </div>

        {/* Header Information */}
        <div className="mb-5 rounded-md border border-slate-200 bg-white shadow-sm">
          <div className="rounded-t-md bg-sky-700 px-4 py-2 text-sm font-semibold text-white">
            Tracker Information
          </div>
          <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="project"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Project
              </label>
              <input
                id="project"
                type="text"
                value={project}
                onChange={(event) => setProject(event.target.value)}
                placeholder="Project name"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label
                htmlFor="month"
                className="mb-1 block text-sm font-medium text-slate-700"
              >
                Month
              </label>
              <input
                id="month"
                type="text"
                value={month}
                onChange={(event) => setMonth(event.target.value)}
                placeholder="e.g. November 2026"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>
        </div>

        {/* Activity Table */}
        <div className="rounded-md border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between rounded-t-md bg-sky-700 px-4 py-2 text-sm font-semibold text-white">
            <span>Activity Entries</span>
            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1 rounded bg-white px-3 py-1 text-xs font-semibold text-sky-700 hover:bg-slate-100"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Row
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] border-collapse text-sm">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="w-12 border border-slate-300 px-2 py-2 text-center">Sl. No</th>
                  <th className="w-36 border border-slate-300 px-2 py-2 text-center">Date</th>
                  <th className="min-w-[250px] border border-slate-300 px-2 py-2 text-center">
                    Inspection / Training
                  </th>
                  <th className="w-60 border border-slate-300 px-2 py-2 text-center">Attachment</th>
                  <th className="w-28 border border-slate-300 px-2 py-2 text-center">Status</th>
                  <th className="min-w-[230px] border border-slate-300 px-2 py-2 text-center">Remarks</th>
                  <th className="w-16 border border-slate-300 px-2 py-2 text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={row.id} className="align-top hover:bg-slate-50">
                    <td className="border border-slate-300 px-2 py-3 text-center font-medium text-slate-600">
                      {index + 1}
                    </td>

                    <td className="border border-slate-300 p-1">
                      <input
                        type="date"
                        value={row.date}
                        onChange={(event) =>
                          updateRow(row.id, { date: event.target.value })
                        }
                        className={inputClass}
                      />
                    </td>

                    <td className="border border-slate-300 p-1">
                      <input
                        type="text"
                        placeholder="e.g. Ladder Inspection"
                        value={row.activity}
                        onChange={(event) =>
                          updateRow(row.id, { activity: event.target.value })
                        }
                        className={inputClass}
                      />
                    </td>

                    <td className="border border-slate-300 p-1">
                      <input
                        ref={(element) => {
                          fileInputs.current[row.id] = element;
                        }}
                        type="file"
                        className="hidden"
                        onChange={(event) =>
                          handleFile(row.id, event.target.files?.[0] ?? null)
                        }
                      />

                      {row.attachment ? (
                        <div className="flex items-center gap-2 rounded border border-slate-300 bg-slate-50 px-2 py-1.5">
                          <Paperclip className="h-4 w-4 shrink-0 text-slate-500" />
                          <a
                            href={row.attachment.url}
                            target="_blank"
                            rel="noreferrer"
                            title={row.attachment.name}
                            className="flex-1 truncate text-xs text-sky-700 hover:underline"
                          >
                            {row.attachment.name}
                          </a>
                          <button
                            type="button"
                            onClick={() => clearAttachment(row.id)}
                            className="inline-flex h-6 w-6 items-center justify-center rounded text-red-600 hover:bg-red-50"
                            aria-label="Remove attachment"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => fileInputs.current[row.id]?.click()}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Paperclip className="h-3.5 w-3.5" />
                          Upload File
                        </button>
                      )}
                    </td>

                    <td className="border border-slate-300 px-2 py-3 text-center">
                      <span className={`text-sm font-medium  ${statusClass[row.status]}`}>
                        {row.status}
                      </span>
                    </td>

                    <td className="border border-slate-300 p-1">
                      <textarea
                        rows={2}
                        placeholder="Remarks"
                        value={row.remarks}
                        onChange={(event) =>
                          updateRow(row.id, { remarks: event.target.value })
                        }
                        className={textareaClass}
                      />
                    </td>

                    <td className="border border-slate-300 px-1 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => deleteRow(row.id)}
                        disabled={rows.length === 1}
                        className="inline-flex h-8 w-8 items-center justify-center rounded text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label={`Delete row ${index + 1}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Uploading a file automatically sets today&apos;s date and changes the row status to Closed.
        </p>
      </div>
    </div>
  );
}

export default HseActivityTracker;
