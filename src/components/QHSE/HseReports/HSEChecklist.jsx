import { useMemo, useState } from "react";
import {
  ClipboardCheck,
  Save,
  RotateCcw,
  CheckCircle2,
  XCircle,
  MinusCircle,
} from "lucide-react";

import { SECTIONS } from "./hseChecklistData";

const scoreOf = (answer) =>
  answer === "Yes" || answer === "NA" ? 1 : answer === "No" ? 0 : null;

const initialState = () => {
  const obj = {};

  SECTIONS.forEach((section, sectionIndex) => {
    section.items.forEach((_, itemIndex) => {
      obj[`${sectionIndex}-${itemIndex}`] = {
        answer: "",
        remark: "",
      };
    });
  });

  return obj;
};

export default function HSEChecklist() {
  const today = new Date().toISOString().slice(0, 10);

  const [meta, setMeta] = useState({
    project: "",
    location: "",
    date: today,
    auditor: "",
    participants: "",
    contractors: "",
  });

  const [rows, setRows] = useState(initialState);
  const [notice, setNotice] = useState(null);

  const stats = useMemo(() => {
    let answered = 0;
    let score = 0;
    let yes = 0;
    let no = 0;
    let na = 0;

    const total = Object.keys(rows).length;

    Object.values(rows).forEach((row) => {
      if (!row.answer) return;

      answered += 1;

      const rowScore = scoreOf(row.answer);
      if (rowScore !== null) score += rowScore;

      if (row.answer === "Yes") yes += 1;
      else if (row.answer === "No") no += 1;
      else if (row.answer === "NA") na += 1;
    });

    const pct = total ? Math.round((score / total) * 100) : 0;

    return {
      total,
      answered,
      score,
      yes,
      no,
      na,
      pct,
    };
  }, [rows]);

  const showNotice = (type, message) => {
    setNotice({ type, message });
  };

  const setRow = (key, patch) => {
    setRows((previous) => ({
      ...previous,
      [key]: {
        ...previous[key],
        ...patch,
      },
    }));
  };

  const handleReset = () => {
    setRows(initialState());
    showNotice("success", "Checklist reset");
  };

  const handleSubmit = () => {
    const payload = {
      meta,
      stats,
      responses: SECTIONS.map((section, sectionIndex) => ({
        section: section.title,
        items: section.items.map((question, itemIndex) => ({
          question,
          ...rows[`${sectionIndex}-${itemIndex}`],
        })),
      })),
    };

    console.log("HSE Checklist Submission", payload);
    showNotice("success", `Submitted. Compliance score: ${stats.pct}%`);
  };

  const answerClass = (answer) => {
    if (answer === "Yes") {
      return "border-emerald-300 bg-emerald-50 text-emerald-700 focus:ring-emerald-400";
    }

    if (answer === "No") {
      return "border-red-300 bg-red-50 text-red-700 focus:ring-red-400";
    }

    if (answer === "NA") {
      return "border-slate-300 bg-slate-100 text-slate-700 focus:ring-slate-400";
    }

    return "border-slate-300 bg-white text-slate-700 focus:ring-sky-500";
  };

  const scoreClass = (score) => {
    if (score === 1) return "bg-emerald-50 text-emerald-700";
    if (score === 0) return "bg-red-50 text-red-700";
    return "bg-slate-100 text-slate-500";
  };

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-6">
      <div className="mx-auto max-w-[1400px] space-y-5">
        <div className="rounded-md border border-slate-200 bg-white shadow-sm">
          <div className="flex items-start gap-3 p-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-sky-700 text-white">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-800">
                Project HSE Score / Safety Inspection Checklist
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                All answers must be supplemented with documentary evidence; implementation shall be assessed in site audit/inspection.
              </p>
            </div>
          </div>
        </div>

        {notice && (
          <div
            role="alert"
            className={`rounded-md border px-4 py-3 text-sm ${
              notice.type === "success"
                ? "border-green-200 bg-green-50 text-green-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {notice.message}
          </div>
        )}

        <div className="rounded-md border border-slate-200 bg-white shadow-sm">
          <div className="rounded-t-md bg-sky-700 px-4 py-2 text-sm font-semibold text-white">
            General Details
          </div>

          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { key: "project", label: "Project", placeholder: "Project name" },
              { key: "location", label: "Location", placeholder: "Site location" },
              { key: "date", label: "Date", type: "date" },
              { key: "auditor", label: "Audit Conducted By", placeholder: "Name" },
              { key: "participants", label: "Participants", placeholder: "Names" },
              { key: "contractors", label: "Contractor(s)", placeholder: "Contractor names" },
            ].map((field) => (
              <div key={field.key}>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  {field.label}
                </label>
                <input
                  type={field.type || "text"}
                  value={meta[field.key]}
                  onChange={(event) =>
                    setMeta({
                      ...meta,
                      [field.key]: event.target.value,
                    })
                  }
                  placeholder={field.placeholder}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: "Total", value: stats.total, className: "text-slate-700" },
            { label: "Answered", value: stats.answered, className: "text-sky-700" },
            { label: "Yes", value: stats.yes, className: "text-emerald-700" },
            { label: "No", value: stats.no, className: "text-red-700" },
            { label: "NA", value: stats.na, className: "text-slate-700" },
            { label: "Compliance", value: `${stats.pct}%`, className: "text-sky-700" },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-md border border-slate-200 bg-white px-4 py-3 shadow-sm"
            >
              <p className="text-xs text-slate-500">{card.label}</p>
              <p className={`text-xl font-bold ${card.className}`}>{card.value}</p>
            </div>
          ))}
        </div>

        {SECTIONS.map((section, sectionIndex) => {
          const sectionScore = section.items.reduce((total, _, itemIndex) => {
            const itemScore = scoreOf(rows[`${sectionIndex}-${itemIndex}`]?.answer || "");
            return total + (itemScore ?? 0);
          }, 0);

          return (
            <div
              key={sectionIndex}
              className="overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 bg-sky-700 px-4 py-2 text-white">
                <h2 className="text-sm font-semibold">{section.title}</h2>
                <span className="rounded bg-white px-2 py-1 text-xs font-medium text-sky-700">
                  Score: {sectionScore} / {section.items.length}
                </span>
              </div>

              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full border-collapse text-sm">
                  <thead className="bg-slate-100 text-slate-700">
                    <tr>
                      <th className="w-14 border border-slate-300 px-3 py-2 text-left">
                        Sl.
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-left">
                        Audit Point
                      </th>
                      <th className="w-40 border border-slate-300 px-3 py-2 text-left">
                        Yes / No / NA
                      </th>
                      <th className="w-20 border border-slate-300 px-3 py-2 text-center">
                        Score
                      </th>
                      <th className="w-[28%] border border-slate-300 px-3 py-2 text-left">
                        Remarks
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {section.items.map((question, itemIndex) => {
                      const key = `${sectionIndex}-${itemIndex}`;
                      const row = rows[key];
                      const itemScore = scoreOf(row.answer);

                      return (
                        <tr key={key} className="align-top hover:bg-slate-50">
                          <td className="border border-slate-300 px-3 py-2 text-slate-600">
                            {itemIndex + 1}
                          </td>
                          <td className="border border-slate-300 px-3 py-2 text-slate-800">
                            {question}
                          </td>
                          <td className="border border-slate-300 p-2">
                            <select
                              value={row.answer}
                              onChange={(event) =>
                                setRow(key, { answer: event.target.value })
                              }
                              className={`w-full rounded border px-2 py-1.5 text-sm focus:outline-none focus:ring-2 ${answerClass(row.answer)}`}
                            >
                              <option value="">Select</option>
                              <option value="Yes">Yes</option>
                              <option value="No">No</option>
                              <option value="NA">NA</option>
                            </select>
                          </td>
                          <td className="border border-slate-300 px-3 py-2 text-center">
                            <span
                              className={`inline-flex min-w-8 items-center justify-center rounded px-2 py-1 text-sm font-semibold ${scoreClass(itemScore)}`}
                            >
                              {itemScore ?? "-"}
                            </span>
                          </td>
                          <td className="border border-slate-300 p-2">
                            <textarea
                              rows={2}
                              value={row.remark}
                              onChange={(event) =>
                                setRow(key, { remark: event.target.value })
                              }
                              placeholder="Add remarks, evidence, observations..."
                              className="min-h-[60px] w-full resize-y rounded border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-slate-200 lg:hidden">
                {section.items.map((question, itemIndex) => {
                  const key = `${sectionIndex}-${itemIndex}`;
                  const row = rows[key];
                  const itemScore = scoreOf(row.answer);

                  return (
                    <div key={key} className="space-y-3 p-4">
                      <div className="flex gap-2">
                        <span className="shrink-0 text-xs font-semibold text-slate-500">
                          {itemIndex + 1}.
                        </span>
                        <p className="text-sm text-slate-800">{question}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={row.answer}
                          onChange={(event) =>
                            setRow(key, { answer: event.target.value })
                          }
                          className={`flex-1 rounded border px-2 py-2 text-sm focus:outline-none focus:ring-2 ${answerClass(row.answer)}`}
                        >
                          <option value="">Select</option>
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                          <option value="NA">NA</option>
                        </select>
                        <span
                          className={`inline-flex h-9 min-w-10 items-center justify-center rounded px-3 text-sm font-semibold ${scoreClass(itemScore)}`}
                        >
                          {itemScore ?? "-"}
                        </span>
                      </div>

                      <textarea
                        rows={3}
                        value={row.remark}
                        onChange={(event) =>
                          setRow(key, { remark: event.target.value })
                        }
                        placeholder="Remarks..."
                        className="w-full resize-y rounded border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        <div className="sticky bottom-3 flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <div className="flex items-center gap-1.5 text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> Yes: <b>{stats.yes}</b>
            </div>
            <div className="flex items-center gap-1.5 text-red-700">
              <XCircle className="h-4 w-4" /> No: <b>{stats.no}</b>
            </div>
            <div className="flex items-center gap-1.5 text-slate-600">
              <MinusCircle className="h-4 w-4" /> NA: <b>{stats.na}</b>
            </div>
            <div className="text-slate-700">
              Compliance Score:{" "}
              <span className="font-bold text-sky-700">{stats.pct}%</span>{" "}
              <span className="text-slate-400">
                ({stats.score}/{stats.total})
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" /> Reset
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-5 py-2 text-sm font-semibold text-white transition hover:bg-sky-800"
            >
              <Save className="h-4 w-4" /> Submit Checklist
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
