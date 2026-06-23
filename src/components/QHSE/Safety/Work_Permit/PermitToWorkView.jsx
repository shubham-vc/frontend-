import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import html2pdf from "html2pdf.js";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { getPermit, downloadPermitPdf, downloadBlob } from "../../../../api";
import { ArrowLeft, Download, FileText, Loader2, ShieldCheck, X, Plus, Check } from "lucide-react";
import { permitsData } from "./permitData";

const generatePTWNumber = (permitName, id) => {
  if (!permitName) return "";
  return `AN-ADL-${permitName.toUpperCase()}-${id}`;
};

export default function PermitToWorkView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [permit, setPermit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isTbtModalOpen, setIsTbtModalOpen] = useState(false);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const printRef = useRef(null);

  useEffect(() => {
    const fetchPermitDetails = async () => {
      if (String(id).startsWith("LOCAL-")) {
        const existingPermits = JSON.parse(localStorage.getItem("localPermits") || "[]");
        const localPermit = existingPermits.find((p) => p.id === id);
        if (localPermit) {
          setPermit(localPermit);
        } else {
          console.error("Local permit not found");
        }
        setLoading(false);
        return;
      }

      try {
        const res = await getPermit(id);
        setPermit(res.data);
      } catch (err) {
        console.error("Failed to fetch permit", err);
      } finally {
        setLoading(false);
      }
    };
    fetchPermitDetails();
  }, [id]);

  const handleDownloadPdf = async () => {
    const element = printRef.current;
    if (!element) return;

    try {
      // Capture the element at its natural size as currently rendered on screen
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false
      });

      const imgData = canvas.toDataURL("image/jpeg", 0.98);

      const widthInPx = element.offsetWidth || 1080;
      const heightInPx = element.scrollHeight || 800;

      // Create a PDF with page format matching the exact pixel dimensions of the view
      const pdf = new jsPDF({
        orientation: widthInPx > heightInPx ? "landscape" : "portrait",
        unit: "px",
        format: [widthInPx, heightInPx]
      });

      // Render the captured canvas image onto the PDF page
      pdf.addImage(imgData, "JPEG", 0, 0, widthInPx, heightInPx);
      pdf.save(`Permit_To_Work_${id}.pdf`);
    } catch (error) {
      console.error("Failed to generate PDF", error);
      alert("Error generating PDF. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
          <p className="text-sm font-medium text-gray-600">Loading permit data...</p>
        </div>
      </div>
    );
  }

  if (!permit) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-gray-50">
        <FileText className="h-12 w-12 text-gray-400" />
        <p className="text-lg font-medium text-gray-700">Permit not found</p>
        <button
          onClick={() => navigate("/safety/permit-to-work")}
          className="flex items-center gap-2 rounded-md bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </button>
      </div>
    );
  }

  const fd = permit.form_data || {};
  const contractorName = fd.nameOfContractor || fd.contractor_name || "";
  const shouldShowReleaseAndAuth = contractorName.toLowerCase() !== "arkade developer" && contractorName.toLowerCase() !== "contractor 3" && contractorName.toLowerCase() !== "other";
  const permitName = permit.template?.name || "General Work Permit (v1)";
  const getPermitDataFallback = (name) => {
    if (!name) return null;
    const cleanName = name.replace(" (v1)", "").replace(" (V1)", "").trim().toLowerCase();
    const key = Object.keys(permitsData).find(k => 
      k.replace(" (v1)", "").replace(" (V1)", "").trim().toLowerCase() === cleanName ||
      (cleanName.includes("open manhole") && k.includes("Manhole"))
    );
    return key ? permitsData[key] : null;
  };
  const permitTemplate = getPermitDataFallback(permitName) || { questions: [] };
  const isClosed = String(permit.current_status || "").toLowerCase() === "approved" || String(permit.current_status || "").toLowerCase() === "closed";

  // Resolve checker details from stage assignments/logs
  let checkerName = "-";
  let checkerDate = "-";
  let checkerMobile = "-";

  if (permit && permit.stage_assignments) {
    const checkerAssign = permit.stage_assignments.find(a => 
      a.flow_stage?.stage_key?.toLowerCase().includes("checker")
    );
    if (checkerAssign) {
      checkerName = checkerAssign.assigned_user_name || "AG-Checker";
      if (checkerAssign.acted_at) {
        checkerDate = new Date(checkerAssign.acted_at).toLocaleString();
      }
    }
  }

  if (permit && permit.workflow_logs && checkerDate === "-") {
    const approveLog = [...permit.workflow_logs]
      .reverse()
      .find(l => l.action?.toLowerCase() === "approve");
    if (approveLog) {
      checkerDate = new Date(approveLog.performed_at).toLocaleString();
    }
  }

  if (fd.approvalData) {
    checkerMobile = fd.approvalData.verifyEhsMobile || fd.approvalData.ehsClosureMobile || fd.approvalData.ehsMeasureMobile || "-";
  }

  const handleDownloadTbtSheet = () => {
    const attendeesList = fd.attendees || [];
    if (attendeesList.length === 0) {
      alert("No TBT attendance records found.");
      return;
    }
    
    try {
      const doc = new jsPDF();
      
      // Title
      doc.setFontSize(18);
      doc.setTextColor(234, 104, 34); // Arkade Developer theme orange
      doc.text("TBT Training Attendance Sheet", 14, 20);
      
      // Metadata info block
      doc.setFontSize(10);
      doc.setTextColor(80, 80, 80);
      doc.text(`Permit Name: ${permitName} (#${id || "-"})`, 14, 28);
      doc.text(`Date of Permit Issue: ${permit.created_at ? new Date(permit.created_at).toLocaleDateString() : "-"}`, 14, 34);
      doc.text(`TBT Topic: ${fd.tbtTopic || permitName}`, 14, 40);
      doc.text(`Contractor: ${fd.nameOfContractor || fd.contractor_name || "-"}`, 14, 46);
      
      // Separator Line
      doc.setDrawColor(234, 104, 34);
      doc.setLineWidth(0.5);
      doc.line(14, 52, 196, 52);
      
      // Generate Table Headers and Rows
      const tableHeaders = [["Sr.No", "Name", "Contractor", "Designation", "Signature"]];
      const tableRows = attendeesList.map((att, idx) => {
        const contractor = att.contractorName === "Other" ? att.otherContractorName : att.contractorName;
        return [
          idx + 1,
          att.name || "-",
          contractor || "-",
          att.designation || "-",
          att.signature ? "" : "Not Signed"
        ];
      });
      
      autoTable(doc, {
        head: tableHeaders,
        body: tableRows,
        startY: 58,
        theme: "grid",
        headStyles: {
          fillColor: [234, 104, 34],
          textColor: [255, 255, 255],
          fontSize: 10,
          halign: "left"
        },
        bodyStyles: {
          fontSize: 9,
          valign: "middle"
        },
        columnStyles: {
          0: { cellWidth: 15, halign: "center" },
          4: { cellWidth: 50, halign: "center" }
        },
        didDrawCell: (data) => {
          if (data.column.index === 4 && data.cell.section === "body") {
            const attendee = attendeesList[data.row.index];
            if (attendee && attendee.signature) {
              try {
                const x = data.cell.x + 2;
                const y = data.cell.y + 2;
                const w = data.cell.width - 4;
                const h = data.cell.height - 4;
                doc.addImage(attendee.signature, "PNG", x, y, w, h);
              } catch (err) {
                console.error("Failed to draw signature image in PDF cell", err);
              }
            }
          }
        }
      });
      
      doc.save(`TBT_Attendance_Permit_${id}.pdf`);
    } catch (error) {
      console.error("Error creating TBT PDF:", error);
      alert("Error generating TBT attendance PDF file. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6 font-sans">
      <div className="mx-auto max-w-4xl">
        {/* Top Action Bar */}
        <div className="mb-6 flex items-center justify-between rounded-xl bg-white p-4 shadow-sm">
          <button
            type="button"
            onClick={() => navigate("/safety/permit-to-work")}
            className="flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-5 w-5" />
            Back
          </button>
          <button
            onClick={handleDownloadPdf}
            className="flex items-center gap-2 rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-orange-700 transition-colors"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </button>
        </div>

        {/* Permit Action Bar */}
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl bg-white p-4 shadow-sm border border-orange-100">
          <div className="text-sm font-semibold text-gray-700 mr-2 flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-blue-500"></span>
            Permit Options:
          </div>
          
          <button
            onClick={() => setIsTbtModalOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-orange-50 px-4 py-2 text-xs font-semibold text-orange-700 hover:bg-orange-100 transition-colors"
          >
            View TBT Attendance
          </button>
          
          <button
            onClick={() => setIsImageModalOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-orange-50 px-4 py-2 text-xs font-semibold text-orange-700 hover:bg-orange-100 transition-colors"
          >
            View Checkpoint Images
          </button>
        </div>

        {/* Printable Area */}
        <div
          ref={printRef}
          className="bg-white p-8 sm:p-12 shadow-sm print:shadow-none print:p-0 mx-auto"
          style={{ width: "100%", maxWidth: "297mm", minHeight: "210mm" }}
        >
          {/* Custom Header & Details Table matching the requested format */}
          <div className="border-2 border-black p-0 text-black">
            <table className="w-full text-[11px] border-collapse border-b border-black" style={{ tableLayout: 'fixed' }}>
              <tbody>
                {/* Row 1: Logos and Metadata */}
                <tr>
                  <td rowSpan={3} colSpan={3} className="border-r border-b border-black p-2 text-center align-middle bg-white w-1/4">
                    <div className="flex items-center justify-center">
                      <svg viewBox="0 0 160 40" className="h-9 w-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <g transform="translate(22, 20)">
                          <path d="M -11 0 A 11 11 0 0 0 11 0" stroke="#EA6822" strokeWidth="3.5" fill="none" />
                          <rect x="-2" y="-14" width="4" height="5" fill="#71717a" transform="rotate(-60)" />
                          <rect x="-2" y="-14" width="4" height="5" fill="#71717a" transform="rotate(-30)" />
                          <rect x="-2" y="-14" width="4" height="5" fill="#71717a" transform="rotate(0)" />
                          <rect x="-2" y="-14" width="4" height="5" fill="#71717a" transform="rotate(30)" />
                          <rect x="-2" y="-14" width="4" height="5" fill="#71717a" transform="rotate(60)" />
                        </g>
                        <line x1="42" y1="6" x2="42" y2="34" stroke="#D1D5DB" strokeWidth="1.5" />
                        <text x="50" y="26" fill="#374151" fontSize="17" fontWeight="800" fontFamily="system-ui, -apple-system, sans-serif" letterSpacing="1.5">ARKADE</text>
                      </svg>
                    </div>
                  </td>
                  <td colSpan={4} className="border-r border-b border-black px-2 py-1 font-semibold w-1/4 bg-[#FEE6CE]" style={{ backgroundColor: '#FEE6CE' }}>
                    Format No.: {permitTemplate.metadata?.formatNo || "ADL-OH&S-P001"}
                  </td>
                  <td colSpan={4} className="border-r border-b border-black px-2 py-1 font-semibold w-1/4 bg-[#FEE6CE]" style={{ backgroundColor: '#FEE6CE' }}>
                    Ref: {permitTemplate.metadata?.ref || "ADL-OH&S-SOP-04"}
                  </td>
                  <td rowSpan={3} colSpan={3} className="border-b border-black p-2 text-center align-middle bg-white w-1/4">
                    <div className="flex items-center justify-center">
                      <svg viewBox="0 0 120 50" className="h-11 w-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <g transform="translate(60, 13)">
                          <path d="M 0 -9 C 4 -11, 9 -10, 9 -5 L 9 0 C 9 3, 7 6, 4 8" stroke="#EA6822" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                          <path d="M 0 -9 C -4 -11, -9 -10, -9 -5 L -9 0 C -9 4, -5 8, 0 11" stroke="#EA6822" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                          <path d="M -3 8 L 0 11 L 8 3" stroke="#4B5563" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                        </g>
                        <text x="60" y="34" textAnchor="middle" fill="#374151" fontSize="9" fontWeight="800" fontFamily="system-ui, -apple-system, sans-serif" letterSpacing="0.5">
                          <tspan fill="#374151">SAFETY </tspan>
                          <tspan fill="#EA6822">FIRST</tspan>
                        </text>
                        <text x="60" y="42" textAnchor="middle" fill="#6B7280" fontSize="4.5" fontWeight="600" fontFamily="system-ui, -apple-system, sans-serif" letterSpacing="0.2">
                          THINK SAFETY, ACT SAFELY, ALWAYS.
                        </text>
                      </svg>
                    </div>
                  </td>
                </tr>
                {/* Row 2 */}
                <tr>
                  <td colSpan={4} className="border-r border-b border-black px-2 py-1 font-semibold bg-[#FEE6CE]" style={{ backgroundColor: '#FEE6CE' }}>
                    Issued Date: {permitTemplate.metadata?.issuedDate || "1st September 25"}
                  </td>
                  <td colSpan={4} className="border-r border-b border-black px-2 py-1 font-semibold bg-[#FEE6CE]" style={{ backgroundColor: '#FEE6CE' }}>
                    Rev. No. & Date : {permitTemplate.metadata?.revNoDate || "R0"}
                  </td>
                </tr>
                {/* Row 3 */}
                <tr>
                  <td colSpan={4} className="border-r border-b border-black px-2 py-1 font-semibold bg-[#FEE6CE]" style={{ backgroundColor: '#FEE6CE' }}>
                    Project: {permit.project_id || "ARKADE"}
                  </td>
                  <td colSpan={4} className="border-r border-b border-black px-2 py-1 font-semibold bg-[#FEE6CE]" style={{ backgroundColor: '#FEE6CE' }}>
                    PTW No.: {generatePTWNumber(permitName, permit.id)}
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Title Row */}
            <div className="border-b border-black text-center font-bold py-1.5 bg-[#a3a3a3] uppercase text-[12px] tracking-wide" style={{ backgroundColor: '#a3a3a3' }}>
              Permit To Work - {permitName.toUpperCase().replace(" (V1)", "")}
            </div>

            {/* Details Section */}
            <table className="w-full border-collapse border-b border-black text-[11px]" style={{ tableLayout: 'fixed' }}>
              <tbody>
                <tr>
                  <td colSpan={8} className="border-r border-b border-black p-1.5 align-top w-2/3">
                    <div className="font-bold">Permit Applicant:</div>
                    <div className="text-gray-800 font-medium py-0.5">{permit.created_by_name || "Admin"}</div>
                    <div className="text-[9px] text-gray-500 italic">(Person Responsible For Performance of the Work (Name, & Company))</div>
                  </td>
                  <td colSpan={4} className="border-b border-black p-1.5 align-top w-1/3">
                    <div className="font-bold">Location:</div>
                    <div className="text-gray-800 font-medium py-0.5">{fd.workLocation || fd.workLocationFlat || "-"}</div>
                  </td>
                </tr>
                <tr>
                  <td colSpan={8} className="border-r border-b border-black p-1.5 align-top">
                    <div className="font-bold">Name of Contractor:</div>
                    <div className="text-gray-800 font-medium py-0.5">{fd.nameOfContractor === "Other" ? fd.otherContractorName : fd.nameOfContractor || "-"}</div>
                  </td>
                  <td colSpan={4} className="border-b border-black p-1.5 align-top">
                    <div className="font-bold">No. of Workmen:</div>
                    <div className="text-gray-800 font-medium py-0.5">{fd.numberOfWorkmen || "0"}</div>
                  </td>
                </tr>
                <tr>
                  <td colSpan={12} className="p-1.5 align-top">
                    <div className="font-bold">Type and Scope of work:</div>
                    <div className="text-gray-800 font-medium py-0.5">{fd.typeAndScopeOfWork || "-"}</div>
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Provided PPEs Section */}
            <div className="border-b border-black p-2 text-[11px]">
              <div className="font-bold">Provided PPEs:</div>
              <div className="text-[9px] text-gray-500 mb-1.5">(Tick the box against provided ppes)</div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-x-2 gap-y-1 mt-1 font-medium">
                {[
                  { key: "safetyHelmet", label: "Safety Helmet" },
                  { key: "safetyGoggles", label: "Safety Goggles/Face Shield" },
                  { key: "earPlug", label: "Ear plug/Ear Muff" },
                  { key: "dustMask", label: "Dust Mask/Canister Mask" },
                  { key: "shoulderPad", label: "Shoulder Pad" },
                  { key: "handGloves", label: "Hand Gloves" },
                  { key: "highVisibilityReflectiveJack", label: "High Visibility Reflective Jack" },
                  { key: "apronBoilerSuit", label: "Apron/Boiler Suit" },
                  { key: "safetyShoes", label: "Safety Shoes" },
                  { key: "fullBodyHarness", label: "Full Body Harness" },
                  { key: "fallArrestor", label: "Fall Arrestor" }
                ].map((item) => {
                  const isChecked = fd.providedPPEs?.[item.key];
                  return (
                    <div key={item.key} className="flex items-center gap-1.5">
                      <span className="inline-flex items-center justify-center w-3.5 h-3.5 border border-black text-center align-middle font-bold text-[10px] bg-white text-black">
                        {isChecked ? "✓" : " "}
                      </span>
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </div>
              {fd.providedPPEs?.other && fd.otherPpeText && (
                <div className="mt-2 text-[10px] font-semibold">
                  Other: <span className="font-medium text-gray-800">{fd.otherPpeText}</span>
                </div>
              )}
            </div>

            {/* Checkpoints Section Title */}
            <div className="border-b border-black text-center font-bold py-1 bg-[#a3a3a3] uppercase text-[11px] tracking-wide" style={{ backgroundColor: '#a3a3a3' }}>
              {permitName.replace(" (V1)", "").replace(" (v1)", "").toUpperCase()} - Check Points
            </div>
            <div className="border-b border-black p-1 text-[9px] text-gray-600 leading-tight text-center bg-gray-50/50">
              Any work on, below, or above ground level where there is risk of personal injury through falling and/or a potential risk to people below the work site being injured by falling objects.
            </div>

            {/* Checkpoints Table */}
            <table className="w-full border-collapse border-b border-black text-[11px]" style={{ tableLayout: 'fixed' }}>
              <thead>
                <tr className="text-center font-bold bg-[#E2F0D9]" style={{ backgroundColor: '#E2F0D9' }}>
                  <td rowSpan={2} className="border-r border-b border-black p-1 w-[8%] text-center align-middle">Sr. No</td>
                  <td rowSpan={2} className="border-r border-b border-black p-1 text-left align-middle w-[47%]">Measure</td>
                  <td colSpan={6} className="border-r border-b border-black p-1 w-[45%] text-center">Remarks</td>
                </tr>
                <tr className="text-center font-bold bg-[#E2F0D9]" style={{ backgroundColor: '#E2F0D9' }}>
                  <td className="border-r border-b border-black p-0.5 text-center w-[7.5%] text-[9px]">YES</td>
                  <td className="border-r border-b border-black p-0.5 text-center w-[7.5%]"></td>
                  <td className="border-r border-b border-black p-0.5 text-center w-[7.5%] text-[9px]">NO</td>
                  <td className="border-r border-b border-black p-0.5 text-center w-[7.5%]"></td>
                  <td className="border-r border-b border-black p-0.5 text-center w-[7.5%] text-[9px]">N/A</td>
                  <td className="border-r border-b border-black p-0.5 text-center w-[7.5%]"></td>
                </tr>
              </thead>
              <tbody>
                {permitTemplate.questions.map((q, idx) => {
                  const ans = fd.checklist?.[idx] || "";
                  return (
                    <tr key={idx} className="align-top">
                      <td className="border-r border-b border-black p-1.5 text-center font-semibold">{idx + 1}</td>
                      <td className="border-r border-b border-black p-1.5 text-left leading-normal">{q}</td>
                      
                      <td className="border-r border-b border-black p-1.5 text-center font-bold w-[7.5%] align-middle bg-white">YES</td>
                      <td className="border-r border-b border-black p-1.5 text-center w-[7.5%] align-middle bg-white">
                        <span className="inline-flex items-center justify-center w-3.5 h-3.5 border border-black text-center align-middle font-bold text-[10px] bg-white text-black leading-none">
                          {ans === "YES" ? "✓" : " "}
                        </span>
                      </td>
                      
                      <td className="border-r border-b border-black p-1.5 text-center font-bold w-[7.5%] align-middle bg-white">NO</td>
                      <td className="border-r border-b border-black p-1.5 text-center w-[7.5%] align-middle bg-white">
                        <span className="inline-flex items-center justify-center w-3.5 h-3.5 border border-black text-center align-middle font-bold text-[10px] bg-white text-black leading-none">
                          {ans === "NO" ? "✓" : " "}
                        </span>
                      </td>
                      
                      <td className="border-r border-b border-black p-1.5 text-center font-bold w-[7.5%] align-middle bg-white">N/A</td>
                      <td className="border-r border-b border-black p-1.5 text-center w-[7.5%] align-middle bg-white">
                        <span className="inline-flex items-center justify-center w-3.5 h-3.5 border border-black text-center align-middle font-bold text-[10px] bg-white text-black leading-none">
                          {(ans === "NA" || ans === "N/A" || ans === "N/a") ? "✓" : " "}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Additional Safety Precaution / Remarks */}
            <div className="border-b border-black p-2 text-[11px]">
              <div className="font-bold">Additional Safety Precaution / Remarks :-</div>
              <div className="text-gray-800 font-medium min-h-[25px] pt-1">{fd.rejectionDescription || fd.remarks || "None"}</div>
            </div>

            {/* Signatures & Approvals Section */}
            <table className="w-full border-collapse text-[10px]" style={{ tableLayout: 'fixed' }}>
              <tbody>
                {/* Performance of Work */}
                <tr>
                  <td className="border-r border-b border-black p-1.5 font-bold w-[20%] text-center align-middle bg-gray-50 leading-tight">
                    Performance of Work
                  </td>
                  <td className="border-b border-black p-1.5 w-[80%]">
                    <p className="mb-2 text-gray-500 leading-normal">
                      I confirm that I have been given charge of the above mentioned work and I will take all necessary precaution to avoid danger to the workers engaged at the above site as well as property. I will abide by the recommendations of the safety engineer and implement them and will assign jobs to only trained personnel.
                    </p>
                    <div className="flex items-center gap-4 mt-3">
                      <div className="flex-1 flex items-baseline gap-2">
                        <span className="font-bold whitespace-nowrap">Authorized Applicant of Contractor :</span>
                        <div className="flex-1 flex flex-col items-center">
                          <span className="border-b border-black w-full text-center font-semibold text-gray-800 flex items-center justify-center gap-2 whitespace-nowrap pb-0.5">
                            <span className="whitespace-nowrap truncate max-w-[180px]">{fd.performanceOfWork?.name || fd.approvalData?.authContractorName || "-"}</span>
                            <span>/</span>
                            <span className="whitespace-nowrap">{fd.performanceOfWork?.dateTime || "-"}</span>
                            {fd.performanceOfWork?.signature ? (
                              <img src={fd.performanceOfWork.signature} alt="Signature" className="h-5 object-contain mix-blend-multiply" />
                            ) : (fd.performanceOfWork?.name || fd.approvalData?.authContractorName) ? (
                              <span className="italic text-blue-800 font-serif text-[11px] whitespace-nowrap">({fd.performanceOfWork?.name || fd.approvalData?.authContractorName})</span>
                            ) : (
                              <span className="text-gray-400 italic text-[10px] whitespace-nowrap">(Pending Signature)</span>
                            )}
                          </span>
                          <span className="text-[9px] text-gray-500 font-bold mt-1 text-center">
                            Name/ Date / Time / Signature
                          </span>
                        </div>
                      </div>
                      <div className="w-1/3 flex flex-col">
                        <div className="flex items-baseline">
                          <span className="font-bold whitespace-nowrap">Mobile No:</span>
                          <span className="border-b border-black flex-1 ml-1 text-center font-semibold text-gray-800">
                            {fd.performanceOfWork?.mobileNumber || fd.approvalData?.authContractorMobile || "-"}
                          </span>
                        </div>
                        <div className="text-[9px] invisible mt-1">Spacer</div>
                      </div>
                    </div>
                  </td>
                </tr>

                {/* Check of EHS Measure and Isolation Action */}
                <tr>
                  <td className="border-r border-b border-black p-1.5 font-bold text-center align-middle bg-gray-50 leading-tight">
                    Check of EHS Measure and Isolation Action
                  </td>
                  <td className="border-b border-black p-1.5">
                    <p className="mb-2 text-gray-500 leading-normal">
                      Identified EHS measure / isolation actions : The precaution and safe condition mentioned in checkpoints have been verified & satisfactory and allowed to work.
                    </p>
                    <div className="flex items-baseline mt-3 w-4/5 ml-auto gap-2">
                      <span className="font-bold whitespace-nowrap">Contractor EHS Engineer / Manager :</span>
                      <div className="flex-1 flex flex-col items-center">
                        <span className="border-b border-black w-full text-center font-semibold text-gray-800 flex items-center justify-center gap-2 whitespace-nowrap pb-0.5">
                          <span className="whitespace-nowrap truncate max-w-[180px]">{fd.approvalData?.ehsMeasureName || "-"}</span>
                          <span>/</span>
                          <span className="whitespace-nowrap">{fd.approvalData?.ehsMeasureDate || "-"}</span>
                          {fd.approvalData?.ehsMeasureSignature ? (
                            <img src={fd.approvalData.ehsMeasureSignature} alt="Signature" className="h-5 object-contain mix-blend-multiply" />
                          ) : fd.approvalData?.ehsMeasureName ? (
                            <span className="italic text-blue-800 font-serif text-[11px] whitespace-nowrap">({fd.approvalData.ehsMeasureName})</span>
                          ) : (
                            <span className="text-gray-400 italic text-[10px] whitespace-nowrap">(Pending Signature)</span>
                          )}
                        </span>
                        <span className="text-[9px] text-gray-500 font-bold mt-1 text-center">
                          Name / Date / Signature
                        </span>
                      </div>
                    </div>
                  </td>
                </tr>

                {/* Work Authorization From Contractor */}
                {shouldShowReleaseAndAuth && (
                  <tr>
                    <td className="border-r border-b border-black p-1.5 font-bold text-center align-middle bg-gray-50 leading-tight w-[20%]">
                      Work Authorization
                    </td>
                    <td className="border-b border-black p-1.5 w-[80%]">
                      <div className="font-bold text-black text-[10px] mb-1">Authorized person (Contractor)</div>
                      <div className="flex items-center justify-between mt-2 gap-4">
                        <div className="flex-1 flex items-baseline gap-2">
                          <span className="font-semibold text-gray-800 whitespace-nowrap text-[10px]">(Respective Site Manager/Area Incharge/Sr. Engineer):</span>
                          <div className="flex-1 flex flex-col items-center">
                            <span className="border-b border-black w-full text-center font-semibold text-gray-800 flex items-center justify-center gap-2 whitespace-nowrap pb-0.5">
                              <span className="whitespace-nowrap truncate max-w-[180px]">{fd.approvalData?.authContractorName || "-"}</span>
                              <span>/</span>
                              <span className="whitespace-nowrap">{fd.approvalData?.authContractorDate || "-"}</span>
                              {fd.approvalData?.authContractorSignature ? (
                                <img src={fd.approvalData.authContractorSignature} alt="Signature" className="h-5 object-contain mix-blend-multiply" />
                              ) : fd.approvalData?.authContractorName ? (
                                <span className="italic text-blue-800 font-serif text-[11px] whitespace-nowrap">({fd.approvalData.authContractorName})</span>
                              ) : (
                                <span className="text-gray-400 italic text-[10px] whitespace-nowrap">(Pending Signature)</span>
                              )}
                            </span>
                            <span className="text-[9px] text-gray-500 font-bold mt-1 text-center">
                              Name (in block letters) / Date / Signature
                            </span>
                          </div>
                        </div>
                        <div className="w-1/3 flex flex-col">
                          <div className="flex items-baseline">
                            <span className="font-bold whitespace-nowrap">Mobile No:</span>
                            <span className="border-b border-black flex-1 ml-1 text-center font-semibold text-gray-800">
                              {fd.approvalData?.authContractorMobile || "-"}
                            </span>
                          </div>
                          <div className="text-[9px] invisible mt-1">Spacer</div>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}

                {/* Work Release Authority */}
                {shouldShowReleaseAndAuth && (
                  <tr>
                    <td className="border-r border-b border-black p-1.5 font-bold text-center align-middle bg-gray-50 leading-tight w-[20%]">
                      Work Monitoring / Releasing Authority
                    </td>
                    <td className="border-b border-black p-1.5 w-[80%]">
                      <div className="font-semibold mb-1 text-[10px]">Work location visited and controls checked. Provide comments if required.</div>
                      <div className="border border-gray-300 p-1 min-h-[20px] mb-2 bg-gray-50 rounded text-gray-800 font-medium text-[10px]">{fd.remarks || "None"}</div>
                      
                      <div className="flex items-end justify-between mt-4 gap-4">
                        <div className="font-bold text-black text-[10px] pb-1">
                          ADL Site Team ( Site manager / Area Incharge/ Tower Incharge )
                        </div>
                        <div className="w-1/2 flex flex-col items-center">
                          <span className="border-b border-black w-full text-center font-semibold text-gray-800 flex items-center justify-center gap-2 whitespace-nowrap pb-0.5">
                            <span className="whitespace-nowrap truncate max-w-[180px]">{fd.approvalData?.releaseAuthName || "-"}</span>
                            <span>/</span>
                            <span className="whitespace-nowrap">{fd.approvalData?.releaseAuthDate || "-"}</span>
                            {fd.approvalData?.releaseAuthSignature ? (
                              <img src={fd.approvalData.releaseAuthSignature} alt="Signature" className="h-5 object-contain mix-blend-multiply" />
                            ) : fd.approvalData?.releaseAuthName ? (
                              <span className="italic text-blue-800 font-serif text-[11px] whitespace-nowrap">({fd.approvalData.releaseAuthName})</span>
                            ) : (
                              <span className="text-gray-400 italic text-[10px] whitespace-nowrap">(Pending Signature)</span>
                            )}
                          </span>
                          <span className="text-[9px] text-gray-500 font-bold mt-1 text-center">
                            Name / Date / Signature
                          </span>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}



                {/* Notification of Completion & Work completion handover */}
                <tr>
                  <td className="border-r border-b border-black p-1.5 font-bold text-center align-middle bg-gray-50 leading-tight w-[20%]">
                    Notification of Completion
                  </td>
                  <td className="border-b border-black p-0 w-[80%]">
                    <div className="grid grid-cols-2 h-full min-h-[100px]">
                      <div className="p-2 border-r border-black flex flex-col justify-between h-full">
                        <div className="font-semibold text-[10px]">Work completed as specified :</div>
                        <div className="flex items-baseline gap-2 mt-4 w-full">
                          <span className="font-bold text-[10px] whitespace-nowrap">Applicant of Contractor :</span>
                          <div className="flex-1 flex flex-col items-center">
                            <span className="border-b border-black w-full text-center font-semibold text-gray-800 flex flex-wrap items-center justify-center gap-1.5 pb-0.5 text-[9px]">
                              <span className="truncate max-w-[110px]">{fd.approvalData?.notificationApplicantName || "-"}</span>
                              <span>/</span>
                              <span>{fd.approvalData?.notificationApplicantDate || "-"}</span>
                              {fd.approvalData?.notificationApplicantSignature ? (
                                <img src={fd.approvalData.notificationApplicantSignature} alt="Signature" className="h-4 object-contain mix-blend-multiply" />
                              ) : fd.approvalData?.notificationApplicantName ? (
                                <span className="italic text-blue-800 font-serif text-[10px]">({fd.approvalData.notificationApplicantName})</span>
                              ) : (
                                <span className="text-gray-400 italic text-[9px]">(Pending)</span>
                              )}
                            </span>
                            <span className="text-[9px] text-gray-500 font-semibold mt-1 text-center">
                              (PM / Engineer/ Task in charge ) Name / Date / Time / Signature
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="p-2 flex flex-col justify-between h-full">
                        <div className="font-semibold text-[10px]">Work completion handover :</div>
                        <div className="flex items-baseline gap-2 mt-4 w-full">
                          <span className="font-bold text-[10px] whitespace-nowrap">ADL Site Team :</span>
                          <div className="flex-1 flex flex-col items-center">
                            <span className="border-b border-black w-full text-center font-semibold text-gray-800 flex flex-wrap items-center justify-center gap-1.5 pb-0.5 text-[9px]">
                              <span className="truncate max-w-[110px]">{fd.approvalData?.notificationSiteName || "-"}</span>
                              <span>/</span>
                              <span>{fd.approvalData?.notificationSiteDate || "-"}</span>
                              {fd.approvalData?.notificationSiteSignature ? (
                                <img src={fd.approvalData.notificationSiteSignature} alt="Signature" className="h-4 object-contain mix-blend-multiply" />
                              ) : fd.approvalData?.notificationSiteName ? (
                                <span className="italic text-blue-800 font-serif text-[10px]">({fd.approvalData.notificationSiteName})</span>
                              ) : (
                                <span className="text-gray-400 italic text-[9px]">(Pending)</span>
                              )}
                            </span>
                            <span className="text-[9px] text-gray-500 font-semibold mt-1 text-center">
                              (PM / Engineer / Task in charge ) Name ( in block letters) / Date / Signature
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>


              </tbody>
            </table>

            {/* Note */}
            <div className="p-1.5 text-[9px] bg-gray-50 text-gray-700 leading-tight">
              <strong>Note:-</strong> - ADL safety engineer is authorized to visit and cross check safety measure at permit locations and in case of non-adherence, can STOP the work.
            </div>
          </div>

          {/* Footer */}
          <div className="mt-12 pt-4 border-t border-gray-300 text-center text-xs text-gray-500 html2pdf__page-break-inside-avoid">
            <p>Generated via Arkade Developer Platform • Document represents the electronic Permit Register</p>
          </div>

        </div>
      </div>

      {/* TBT Attendance Modal */}
      {isTbtModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl overflow-hidden flex flex-col max-h-[85vh] text-left">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-lg font-bold text-gray-900">TBT Attendance sheet</h3>
                <p className="text-xs text-gray-500 mt-0.5">Topic: {fd.tbtTopic || permitName}</p>
              </div>
              <button
                onClick={() => setIsTbtModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 rounded-full p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto my-4">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-orange-50 text-orange-900 border-b border-orange-100 text-xs font-bold uppercase">
                    <th className="p-3 w-10 text-center">Sr.No</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">Contractor</th>
                    <th className="p-3">Designation</th>
                    <th className="p-3 text-center">Signature</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {(fd.attendees || []).map((att, idx) => (
                    <tr key={att.id || idx} className="hover:bg-gray-50/50">
                      <td className="p-3 text-center text-gray-500">{idx + 1}</td>
                      <td className="p-3 font-semibold text-gray-950">{att.name || "-"}</td>
                      <td className="p-3 text-gray-700">{att.contractorName === "Other" ? att.otherContractorName : att.contractorName || "-"}</td>
                      <td className="p-3 text-gray-700">{att.designation || "-"}</td>
                      <td className="p-3 text-center">
                        {att.signature ? (
                          <img src={att.signature} alt="Sig" className="h-6 w-auto mx-auto" />
                        ) : (
                          <span className="text-xs text-gray-400 italic">Not Signed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {(fd.attendees || []).length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-gray-400 italic">No attendance records found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-3 border-t pt-3">
              <button
                type="button"
                onClick={handleDownloadTbtSheet}
                className="flex items-center gap-1.5 rounded-lg border border-orange-200 px-4 py-2 text-xs font-semibold text-orange-700 hover:bg-orange-50 transition-colors"
              >
                <Download className="h-3.5 w-3.5" /> Download Sheet
              </button>
              <button
                type="button"
                onClick={() => setIsTbtModalOpen(false)}
                className="rounded-lg bg-gray-100 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-200 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Checkpoint Images Modal */}
      {isImageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl overflow-hidden flex flex-col max-h-[85vh] text-left">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Checkpoint Verification Images</h3>
                <p className="text-xs text-gray-500 mt-0.5">Images uploaded during permit creation</p>
              </div>
              <button
                onClick={() => setIsImageModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 rounded-full p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto my-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Object.entries(fd.uploadedImages || {}).map(([idx, img]) => (
                  <div key={idx} className="border border-gray-200 rounded-xl p-3 bg-gray-50 flex flex-col gap-2.5 shadow-sm hover:shadow transition-shadow">
                    <div className="text-xs text-gray-700 font-semibold leading-relaxed border-b pb-2">
                      <span className="text-orange-600 font-bold">Q{Number(idx) + 1}:</span> {permitTemplate.questions[idx]}
                    </div>
                    <div className="relative h-48 bg-white border border-gray-100 rounded-lg overflow-hidden flex items-center justify-center group">
                      <img src={img.url} alt={`Q${Number(idx) + 1}`} className="max-h-full max-w-full object-contain" />
                      <a
                        href={img.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute top-2 right-2 rounded-full bg-black/60 p-1.5 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                        title="View Full Size"
                      >
                        <FileText className="h-4 w-4" />
                      </a>
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[10px] text-gray-400 truncate max-w-[150px]">{img.name || `image_${idx}.png`}</span>
                      <a
                        href={img.url}
                        download={img.name || `PTW_${id}_Q${Number(idx) + 1}.png`}
                        className="flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-800 transition-colors"
                      >
                        <Download className="h-3 w-3" /> Download
                      </a>
                    </div>
                  </div>
                ))}
                {Object.keys(fd.uploadedImages || {}).length === 0 && (
                  <div className="col-span-2 py-12 text-center text-gray-400 italic">No checkpoint verification images were uploaded.</div>
                )}
              </div>
            </div>

            <div className="flex justify-end border-t pt-3">
              <button
                type="button"
                onClick={() => setIsImageModalOpen(false)}
                className="rounded-lg bg-gray-100 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-200 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
