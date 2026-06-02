import { useState, useRef } from "react";
import { Link } from "react-router-dom";

const formatDate = (date) => date.toISOString().split("T")[0];
const formatTime = (date) => date.toTimeString().slice(0, 5);

const CATEGORIES = [
  "Quality",
  "Health & Safety",
  "Environment",
  "QHSE Process",
  "Others",
];

const createAttendanceRows = () =>
  Array.from({ length: 50 }, (_, index) => ({
    id: index + 1,
    name: "",
    jobTitle: "",
    signature: "",
  }));

const SectionHeader = ({ number, title }) => (
  <div className="rounded-t-md bg-sky-700 px-4 py-2 text-sm font-semibold text-white">
    Section {number}: {title}
  </div>
);

// const AttendanceTable = ({ title, rows, onChange }) => (
//   <div className="space-y-2">
//     <h3 className="text-sm font-semibold text-slate-700">{title}</h3>
//     <div className="overflow-x-auto rounded-md border border-slate-200">
//       <table className="w-full min-w-[700px] border-collapse text-sm">
//         <thead>
//           <tr className="bg-slate-200 text-left text-slate-700">
//             <th className="w-14 border border-slate-300 px-3 py-2 text-center">#</th>
//             <th className="border border-slate-300 px-3 py-2">Name</th>
//             <th className="border border-slate-300 px-3 py-2">Job Title</th>
//             <th className="border border-slate-300 px-3 py-2">Signature</th>
//           </tr>
//         </thead>
//         <tbody>
//           {rows.map((row) => (
//             <tr key={row.id}>
//               <td className="border border-slate-300 px-3 py-2 text-center font-medium text-slate-700">
//                 {row.id}
//               </td>
//               <td className="border border-slate-300 p-1">
//                 <input
//                   type="text"
//                   value={row.name}
//                   onChange={(e) => onChange(row.id, "name", e.target.value)}
//                   className="w-full rounded border border-transparent px-2 py-1.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
//                   aria-label={`Attendee ${row.id} name`}
//                 />
//               </td>
//               <td className="border border-slate-300 p-1">
//                 <input
//                   type="text"
//                   value={row.jobTitle}
//                   onChange={(e) => onChange(row.id, "jobTitle", e.target.value)}
//                   className="w-full rounded border border-transparent px-2 py-1.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
//                   aria-label={`Attendee ${row.id} job title`}
//                 />
//               </td>
//               <td className="border border-slate-300 p-1">
//                 <input
//                   type="text"
//                   value={row.signature}
//                   onChange={(e) => onChange(row.id, "signature", e.target.value)}
//                   className="w-full rounded border border-transparent px-2 py-1.5 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
//                   aria-label={`Attendee ${row.id} signature`}
//                 />
//               </td>
//             </tr>
//           ))}
//         </tbody>
//       </table>
//     </div>
//   </div>
// );

const TrainingAttendanceSheet = () => {
  const now = new Date();
  const [trainingRefNo, setTrainingRefNo] = useState("");
  const [categories, setCategories] = useState([]);
  const [trainingSubject, setTrainingSubject] = useState("");
  const [trainingDate, setTrainingDate] = useState(formatDate(now));
  const [trainingTime, setTrainingTime] = useState(formatTime(now));
  const [duration, setDuration] = useState("");
  const [location, setLocation] = useState("");
  const [givenBy, setGivenBy] = useState("");
  const [givenByPosition, setGivenByPosition] = useState("");
  const [givenTo, setGivenTo] = useState("");
  const [totalNos, setTotalNos] = useState("");
  const [conductedBy, setConductedBy] = useState("");
  const [attendanceRows, setAttendanceRows] = useState(createAttendanceRows);

  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const inputRef = useRef(null);

  const toggleCategory = (value) => {
    setCategories((previous) =>
      previous.includes(value)
        ? previous.filter((category) => category !== value)
        : [...previous, value],
    );
  };

  const updateAttendanceRow = (id, field, value) => {
    setAttendanceRows((previous) =>
      previous.map((row) => (row.id === id ? { ...row, [field]: value } : row)),
    );
  };

  const resetForm = () => {
    const current = new Date();
    setTrainingRefNo("");
    setCategories([]);
    setTrainingSubject("");
    setTrainingDate(formatDate(current));
    setTrainingTime(formatTime(current));
    setDuration("");
    setLocation("");
    setGivenBy("");
    setGivenByPosition("");
    setGivenTo("");
    setTotalNos("");
    setConductedBy("");
    setAttendanceRows(createAttendanceRows());
  };


  const handleFiles = (selected) => {
    if (!selected) return;
    const arr = Array.from(selected);
    setFiles((prev) => [...prev, ...arr]);
    arr.forEach((f) => {
      if (f.type.startsWith("image/")) {
        const url = URL.createObjectURL(f);
        setPreviews((prev) => [...prev, url]);
      } else {
        setPreviews((prev) => [...prev, ""]);
      }
    });
  };

  const removeFile = (idx) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setPreviews((prev) => {
      const next = [...prev];
      if (next[idx]) URL.revokeObjectURL(next[idx]);
      next.splice(idx, 1);
      return next;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const attendees = attendanceRows.filter(
      (row) => row.name.trim() || row.jobTitle.trim() || row.signature.trim(),
    );

    const payload = {
      trainingRefNo,
      categories,
      trainingSubject,
      trainingDate,
      trainingTime,
      duration,
      location,
      trainingGivenBy: {
        name: givenBy,
        position: givenByPosition,
      },
      givenTo,
      totalNos,
      conductedBy,
      attendees,
    };

    console.log("Training Record & Attendance Sheet submitted:", payload);
    alert("Training Record & Attendance Sheet submitted successfully!");
  };

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Training Record & Attendance Sheet
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              HIPPL/QHSE/IMS/FMT/105, Rev:5 &nbsp;|&nbsp; Issue Date: 01-05-25
            </p>
          </div>
          {/* <Link to="/" className="shrink-0 text-sm text-sky-700 hover:underline">
            ← Back to MIR
          </Link> */}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Training Information */}
          <div className="rounded-md border border-slate-200 bg-white shadow-sm">
            <SectionHeader number={1} title="Training Information" />
            <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Training Reference No.
                </label>
                <input
                  type="text"
                  value={trainingRefNo}
                  onChange={(e) => setTrainingRefNo(e.target.value)}
                  placeholder="Enter training reference number"
                  className="w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="md:col-span-2">
                <p className="mb-2 block text-sm font-medium text-slate-700">Training</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
                  {CATEGORIES.map((category) => (
                    <label
                      key={category}
                      className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={categories.includes(category)}
                        onChange={() => toggleCategory(category)}
                        className="h-4 w-4 accent-sky-700"
                      />
                      {category}
                    </label>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Training Subject
                </label>
                <textarea
                  value={trainingSubject}
                  onChange={(e) => setTrainingSubject(e.target.value)}
                  rows={3}
                  placeholder="Describe the subject covered during training"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:col-span-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Date of Training
                  </label>
                  <input
                    type="date"
                    value={trainingDate}
                    onChange={(e) => setTrainingDate(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Time
                  </label>
                  <input
                    type="time"
                    value={trainingTime}
                    onChange={(e) => setTrainingTime(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Duration
                  </label>
                  <input
                    type="text"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="e.g. 30 minutes"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Location / Venue of Training
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Training Given By (Name)
                </label>
                <input
                  type="text"
                  value={givenBy}
                  onChange={(e) => setGivenBy(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Position
                </label>
                <input
                  type="text"
                  value={givenByPosition}
                  onChange={(e) => setGivenByPosition(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Given to Team / Department / Contractor (Name)
                </label>
                <input
                  type="text"
                  value={givenTo}
                  onChange={(e) => setGivenTo(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Total Nos.
                </label>
                <input
                  type="number"
                  min={0}
                  value={totalNos}
                  onChange={(e) => setTotalNos(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Attendance */}
          <div className="bg-white rounded-md shadow-sm border border-slate-200">
            <SectionHeader number={2} title="Attendance" />
            <div className="p-5 space-y-4">
              <p className="text-sm text-slate-600">
                Upload the signed attendance sheet(s). Accepted formats: images (JPG, PNG) or PDF. You can upload multiple files.
              </p>

              <div
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFiles(e.dataTransfer.files);
                }}
                className="border-2 border-dashed border-slate-300 rounded-md p-8 text-center cursor-pointer hover:border-sky-500 hover:bg-sky-50 transition"
              >
                <svg className="mx-auto h-10 w-10 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.9 5 5 0 019.9-1A5.5 5.5 0 0118 16M12 12v9m0-9l-3 3m3-3l3 3" />
                </svg>
                <p className="mt-2 text-sm font-medium text-slate-700">Click to upload or drag and drop</p>
                <p className="text-xs text-slate-500 mt-1">PNG, JPG, PDF up to 10MB each</p>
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
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-700">Uploaded Files ({files.length})</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {files.map((f, idx) => (
                      <div key={idx} className="relative border border-slate-200 rounded-md p-2 bg-slate-50">
                        {previews[idx] ? (
                          <img src={previews[idx]} alt={f.name} className="w-full h-32 object-cover rounded" />
                        ) : (
                          <div className="w-full h-32 flex items-center justify-center bg-slate-200 rounded text-slate-500 text-xs">
                            PDF Document
                          </div>
                        )}
                        <p className="text-xs text-slate-700 mt-2 truncate" title={f.name}>{f.name}</p>
                        <p className="text-xs text-slate-500">{(f.size / 1024).toFixed(1)} KB</p>
                        <button
                          type="button"
                          onClick={() => removeFile(idx)}
                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                          aria-label="Remove file"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pb-6">
            <button
              type="button"
              onClick={resetForm}
              className="rounded-md border border-slate-300 px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Reset
            </button>
            <button
              type="submit"
              className="rounded-md bg-sky-700 px-5 py-2 text-sm font-medium text-white hover:bg-sky-800"
            >
              Submit Form
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TrainingAttendanceSheet;
