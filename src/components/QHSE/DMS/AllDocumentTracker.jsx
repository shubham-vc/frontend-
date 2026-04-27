import { useMemo, useState } from "react";
import { ClipboardList, FileText, FolderOpen, Filter } from "lucide-react";

const SAMPLE_TRACKER_ROWS = [
  {
    id: "sample-tracker-1",
    document_type: "Prerequisite",
    description: "All Document Submission Tracker",
    planned_submission_date: "2025-03-01",
    pdf_submission_date: "2025-03-03",
    draft_cleared_date: "2025-03-05",
    joint_review_date: "2025-03-06",
    hard_copy_submission_date: "2025-03-07",
    status: "B",
    released_date: "2025-03-07",
    remarks: "-",
  },
  {
    id: "sample-tracker-2",
    document_type: "Prerequisite",
    description: "Organization Chart",
    planned_submission_date: "2025-03-07",
    pdf_submission_date: "2025-03-10",
    draft_cleared_date: "2025-03-12",
    joint_review_date: "2025-03-13",
    hard_copy_submission_date: "2025-03-14",
    status: "B",
    released_date: "2025-03-14",
    remarks: "-",
  },
  {
    id: "sample-tracker-3",
    document_type: "Project Plan",
    description: "Project Quality Plan",
    planned_submission_date: "2025-03-15",
    pdf_submission_date: "2025-03-15",
    draft_cleared_date: "2025-03-17",
    joint_review_date: "2025-03-17",
    hard_copy_submission_date: "",
    status: "B",
    released_date: "2025-03-17",
    remarks: "Cleared",
  },
];

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-CA");
}

function getDocumentTypeLabel(doc) {
  return (
    doc.document_type ||
    doc.documentType ||
    doc.type_of_document ||
    doc.typeOfDocument ||
    doc.doc_type ||
    doc.docType ||
    "Unspecified"
  );
}

function getDescription(doc) {
  return (
    doc.description ||
    doc.materialDescription ||
    doc.name ||
    "Document Submission"
  );
}

export default function AllDocumentTracker({
  folderName = "All Document Tracker - Civil Works",
  documents = [],
}) {
  const actualRows = Array.isArray(documents) ? documents : [];
  const sourceRows = actualRows.length > 0 ? actualRows : SAMPLE_TRACKER_ROWS;
  const isUsingSampleRows = actualRows.length === 0;

  const [documentTypeFilter, setDocumentTypeFilter] = useState("all");

  const documentTypeOptions = useMemo(() => {
    const values = Array.from(
      new Set(sourceRows.map((doc) => String(getDocumentTypeLabel(doc)).trim()).filter(Boolean))
    );
    return ["all", ...values];
  }, [sourceRows]);

  const rows = useMemo(() => {
    if (documentTypeFilter === "all") return sourceRows;
    return sourceRows.filter(
      (doc) => String(getDocumentTypeLabel(doc)).trim() === documentTypeFilter
    );
  }, [documentTypeFilter, sourceRows]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-gray-200 bg-gradient-to-r from-orange-50 via-white to-amber-50 p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary shadow-sm ring-1 ring-orange-100">
              <ClipboardList className="h-3.5 w-3.5" />
              All Document Tracker
            </div>
            <h2 className="mt-3 text-xl font-semibold text-gray-900">{folderName}</h2>
            <p className="mt-1 text-sm text-gray-600">
              Track civil works document submissions and review milestones in one place.
            </p>
          </div>
          <div className="rounded-2xl border border-orange-100 bg-white px-4 py-3 text-right shadow-sm">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
              Visible Rows
            </div>
            <div className="mt-1 text-2xl font-semibold text-gray-900">{rows.length}</div>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
            <FolderOpen className="h-4 w-4 text-primary" />
            <span>Document Submission Tracker</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
              <Filter className="h-3.5 w-3.5" />
              <span>Document Type</span>
            </label>
            <select
              value={documentTypeFilter}
              onChange={(e) => setDocumentTypeFilter(e.target.value)}
              className="h-9 min-w-[220px] rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-700 shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {documentTypeOptions.map((option) => (
                <option key={option} value={option}>
                  {option === "all" ? "All document types" : option}
                </option>
              ))}
            </select>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="rounded-full bg-orange-50 p-3 text-primary">
              <FileText className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-gray-900">No tracker rows found</h3>
            <p className="mt-1 max-w-md text-sm text-gray-500">
              Try another document type filter or add documents to this folder to populate the tracker.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-[1650px] w-full text-sm">
              <thead>
                <tr className="bg-gray-50/80 text-left">
                  <th className="px-4 py-3 font-semibold text-gray-600">Sl. No.</th>
                  <th className="px-4 py-3 font-semibold text-gray-600">Document Type</th>
                  <th className="px-4 py-3 font-semibold text-gray-600">Description of Submission</th>
                  <th className="px-4 py-3 font-semibold text-gray-600">Planned Submission Date</th>
                  <th className="px-4 py-3 font-semibold text-gray-600">Pdf Submission (Date)</th>
                  <th className="px-4 py-3 font-semibold text-gray-600">
                    Draft cleared prior to Submission to PMC (Date)
                  </th>
                  <th className="px-4 py-3 font-semibold text-gray-600">
                    Joint Review by PMC & HIP (Date)
                  </th>
                  <th className="px-4 py-3 font-semibold text-gray-600">Hard Copy Submission</th>
                  <th className="px-4 py-3 font-semibold text-gray-600">Status</th>
                  <th className="px-4 py-3 font-semibold text-gray-600">Status released (Date)</th>
                  <th className="px-4 py-3 font-semibold text-gray-600">Remarks</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((doc, index) => (
                  <tr
                    key={doc.id || `${getDescription(doc)}-${index}`}
                    className="border-t border-gray-100 hover:bg-orange-50/30"
                  >
                    <td className="px-4 py-3 text-gray-700">{index + 1}</td>
                    <td className="px-4 py-3 text-gray-800">{getDocumentTypeLabel(doc)}</td>
                    <td className="px-4 py-3 text-gray-800">{getDescription(doc)}</td>
                    <td className="px-4 py-3 text-gray-700">
                      {formatDate(doc.planned_submission_date || doc.plannedSubmissionDate)}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {formatDate(doc.pdf_submission_date || doc.pdfSubmissionDate || doc.created_at)}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {formatDate(doc.draft_cleared_date || doc.draftClearedDate)}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {formatDate(doc.joint_review_date || doc.jointReviewDate)}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {formatDate(doc.hard_copy_submission_date || doc.hardCopySubmissionDate)}
                    </td>
                    <td className="px-4 py-3 text-center text-gray-700">{doc.status || "-"}</td>
                    <td className="px-4 py-3 text-gray-700">
                      {formatDate(doc.released_date || doc.releasedDate)}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{doc.remarks || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {isUsingSampleRows && (
          <div className="border-t border-amber-100 bg-amber-50 px-5 py-3 text-xs text-amber-700">
            Sample preview data is showing for layout only. Real documents in this folder will replace these rows automatically.
          </div>
        )}
      </div>
    </div>
  );
}
