import { useState } from "react";

const now = new Date();
const formatDate = (d) => d.toISOString().split("T")[0];
const formatTime = (d) => d.toTimeString().slice(0, 5);

const SectionHeader = ({ number, title }) => (
  <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-4">
    <span className="inline-flex h-9 min-w-9 items-center justify-center rounded-full border border-sky-200 bg-sky-50 px-3 text-xs font-semibold uppercase tracking-[0.2em] text-sky-700">
      {number}
    </span>
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-400">
        Section
      </p>
      <h2 className="text-base font-semibold text-slate-800">{title}</h2>
    </div>
  </div>
);

const SectionCard = ({ children, number, title }) => (
  <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_10px_35px_rgba(15,23,42,0.06)]">
    <SectionHeader number={number} title={title} />
    {children}
  </section>
);

const Index = () => {
  const [project, setProject] = useState("");
  const [mirNo] = useState("HIPPL-API-KLP-QUA-MIR-001");
  const [submissionDate, setSubmissionDate] = useState(formatDate(now));
  const [submissionTime, setSubmissionTime] = useState(formatTime(now));
  const [inspectionDate, setInspectionDate] = useState("");
  const [inspectionTime, setInspectionTime] = useState("");
  const [storageLocation, setStorageLocation] = useState("");

  const [materials, setMaterials] = useState([{ material: "", unit: "" }]);

  const referenceLabels = [
    "MAS Ref. No.",
    "MAS Status",
    "Apprvd Make",
    "MTC. Ref. No.",
    "Test Report No.",
    "Specs. Ref. No.",
    "BOQ Ref.",
    "Drwg Ref.",
    "Other Doc",
  ];
  const [references, setReferences] = useState(
    referenceLabels.map((label) => ({ label, remark: "" }))
  );

  const defaultDeliveryRows = [
    "Delivery Note/Invoice No.",
    "Quantity",
    "Date Delivered",
    "Packing/Offer List No.",
    "Batch / Heat No.",
  ];
  const [deliveryRows, setDeliveryRows] = useState(
    defaultDeliveryRows.map((desc) => ({
      description: desc,
      remark: "",
      isDefault: true,
    }))
  );

  const [supplierName, setSupplierName] = useState("");
  const [manufacturer, setManufacturer] = useState("");
  const [dateOfManufacture, setDateOfManufacture] = useState("");
  const [others, setOthers] = useState("");
  const [deliveryType, setDeliveryType] = useState("");

  const checklistPoints = [
    "Delivery Note / Invoice",
    "Verify requisition and LPO",
    "Quantity of material",
    "Size of Material",
    "Grade of material",
    "Name of Sup. as per LPO",
    "Packaging No Damage",
    "Visual check (Packaging)",
    "Test results/Reports",
    "Compliance Certificate",
    "Ref./Batch No",
    "Date of Expiry",
    "Guarantee / Warranty",
    "As per Approved MAS",
    "Complied with Consultant Comments",
    "As per Approved Actual Sample",
    "Approved Supplier?",
    "Others",
  ];
  const [checklistResponses, setChecklistResponses] = useState(
    checklistPoints.map(() => "")
  );

  const verificationPoints = [
    "Is it correct in identification and marks?",
    "Is there sufficient protective cover?",
    "Whether any physical damages",
    "Is its characteristics in accord with SPEC?",
  ];
  const [verificationResponses, setVerificationResponses] = useState(
    verificationPoints.map(() => "")
  );

  const projectOptions = [
    "Project Alpha",
    "Project Beta",
    "Project Gamma",
    "Project Delta",
  ];

  const inputClass =
    "w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm transition-all placeholder:text-slate-400 focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-100";
  const selectClass =
    "w-full appearance-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm transition-all focus:border-sky-400 focus:outline-none focus:ring-4 focus:ring-sky-100";
  const thClass =
    "border-b border-slate-200 bg-slate-50/80 px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500";
  const tdClass = "border-b border-slate-200 px-4 py-3 align-top";
  const addBtnClass =
    "mt-4 inline-flex items-center justify-center rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-700 transition-colors hover:bg-sky-100";

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(14,165,233,0.08),_transparent_32%),linear-gradient(180deg,#f8fbff_0%,#f8fafc_42%,#f1f5f9_100%)] px-4 py-8 md:px-6 md:py-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 text-center">
          <div className="mx-auto inline-flex rounded-full border border-sky-100 bg-white/80 px-4 py-1 text-xs font-semibold uppercase tracking-[0.28em] text-sky-700 shadow-sm backdrop-blur">
            QHSE Form
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
            Material Inspection Request (MIR)
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Fill in all required fields below
          </p>
        </div>

        <div className="space-y-6">
          <SectionCard number={1} title="Discipline">
            <div className="space-y-5 p-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Project
                </label>
                <select
                  value={project}
                  onChange={(e) => setProject(e.target.value)}
                  className={selectClass}
                >
                  <option value="">Select Project</option>
                  {projectOptions.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  MIR No.
                </label>
                <input
                  type="text"
                  value={mirNo}
                  readOnly
                  className={`${inputClass} cursor-not-allowed border-slate-200 bg-slate-50 text-slate-500`}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Date of Submission
                  </label>
                  <input
                    type="date"
                    value={submissionDate}
                    onChange={(e) => setSubmissionDate(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Time
                  </label>
                  <input
                    type="time"
                    value={submissionTime}
                    onChange={(e) => setSubmissionTime(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Date of Inspection
                  </label>
                  <input
                    type="date"
                    value={inspectionDate}
                    onChange={(e) => setInspectionDate(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Time
                  </label>
                  <input
                    type="time"
                    value={inspectionTime}
                    onChange={(e) => setInspectionTime(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Storage Location
                </label>
                <input
                  type="text"
                  value={storageLocation}
                  onChange={(e) => setStorageLocation(e.target.value)}
                  placeholder="Enter storage location"
                  className={inputClass}
                />
              </div>
            </div>
          </div>
          </SectionCard>

          <SectionCard number={2} title="Description of Material / Equipment">
            <div className="p-6">
              <div className="overflow-hidden rounded-2xl border border-slate-200">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={`${thClass} w-16`}>Sr. No.</th>
                  <th className={thClass}>Material / Equipment</th>
                  <th className={`${thClass} w-40`}>Unit</th>
                </tr>
              </thead>
              <tbody>
                {materials.map((row, i) => (
                  <tr key={i}>
                    <td className={`${tdClass} text-center text-sm text-slate-500`}>
                      {i + 1}
                    </td>
                    <td className={tdClass}>
                      <input
                        type="text"
                        value={row.material}
                        onChange={(e) => {
                          const updated = [...materials];
                          updated[i].material = e.target.value;
                          setMaterials(updated);
                        }}
                        placeholder="Enter material / equipment"
                        className={inputClass}
                      />
                    </td>
                    <td className={tdClass}>
                      <input
                        type="text"
                        value={row.unit}
                        onChange={(e) => {
                          const updated = [...materials];
                          updated[i].unit = e.target.value;
                          setMaterials(updated);
                        }}
                        placeholder="Unit"
                        className={inputClass}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
                  </table>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setMaterials([...materials, { material: "", unit: "" }])
                }
                className={addBtnClass}
              >
                + Add Row
              </button>
            </div>
          </SectionCard>

          <SectionCard number={3} title="References">
            <div className="p-6">
              <div className="overflow-hidden rounded-2xl border border-slate-200">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={`${thClass} w-16`}>Sr. No.</th>
                  <th className={thClass}>References</th>
                  <th className={`${thClass} w-48`}>Remark</th>
                </tr>
              </thead>
              <tbody>
                {references.map((row, i) => (
                  <tr key={i}>
                    <td className={`${tdClass} text-center text-sm text-slate-500`}>
                      {i + 1}
                    </td>
                    <td className={`${tdClass} text-sm font-medium text-slate-700`}>
                      {row.label}
                    </td>
                    <td className={tdClass}>
                      {row.label === "Apprvd Make" ? (
                        <select
                          value={row.remark}
                          onChange={(e) => {
                            const updated = [...references];
                            updated[i].remark = e.target.value;
                            setReferences(updated);
                          }}
                          className={selectClass}
                        >
                          <option value="">Select</option>
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={row.remark}
                          onChange={(e) => {
                            const updated = [...references];
                            updated[i].remark = e.target.value;
                            setReferences(updated);
                          }}
                          placeholder="Enter remark"
                          className={inputClass}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
                  </table>
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard number={4} title="Delivery Details">
            <div className="p-6">
              <div className="overflow-hidden rounded-2xl border border-slate-200">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={`${thClass} w-16`}>Sr. No.</th>
                  <th className={thClass}>Description</th>
                  <th className={`${thClass} w-48`}>Remark</th>
                </tr>
              </thead>
              <tbody>
                {deliveryRows.map((row, i) => (
                  <tr key={i}>
                    <td className={`${tdClass} text-center text-sm text-slate-500`}>
                      {i + 1}
                    </td>
                    <td className={tdClass}>
                      {row.isDefault ? (
                        <span className="text-sm font-medium text-slate-700">
                          {row.description}
                        </span>
                      ) : (
                        <input
                          type="text"
                          value={row.description}
                          onChange={(e) => {
                            const updated = [...deliveryRows];
                            updated[i].description = e.target.value;
                            setDeliveryRows(updated);
                          }}
                          placeholder="Enter description"
                          className={inputClass}
                        />
                      )}
                    </td>
                    <td className={tdClass}>
                      <input
                        type="text"
                        value={row.remark}
                        onChange={(e) => {
                          const updated = [...deliveryRows];
                          updated[i].remark = e.target.value;
                          setDeliveryRows(updated);
                        }}
                        placeholder="Enter remark"
                        className={inputClass}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
                  </table>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDeliveryRows([
                    ...deliveryRows,
                    { description: "", remark: "", isDefault: false },
                  ])
                }
                className={addBtnClass}
              >
                + Add Row
              </button>
            </div>
          </SectionCard>

          <SectionCard number={5} title="Manufacturer / Supplier Details">
            <div className="space-y-5 p-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Supplier / Agent Name
                </label>
                <input
                  type="text"
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  placeholder="Enter supplier / agent name"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Manufacturer
                </label>
                <input
                  type="text"
                  value={manufacturer}
                  onChange={(e) => setManufacturer(e.target.value)}
                  placeholder="Enter manufacturer"
                  className={inputClass}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Date of Manufacture
                </label>
                <input
                  type="date"
                  value={dateOfManufacture}
                  onChange={(e) => setDateOfManufacture(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Others
                </label>
                <input
                  type="text"
                  value={others}
                  onChange={(e) => setOthers(e.target.value)}
                  placeholder="Enter other details"
                  className={inputClass}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Type of Delivery
                </label>
                <select
                  value={deliveryType}
                  onChange={(e) => setDeliveryType(e.target.value)}
                  className={selectClass}
                >
                  <option value="">Select Delivery Type</option>
                  <option value="Full Delivery">Full Delivery</option>
                  <option value="Partial Delivery">Partial Delivery</option>
                </select>
              </div>
            </div>
          </div>
          </SectionCard>

          <SectionCard number={6} title="Verification Checklist (by Contractor)">
            <div className="p-6">
              <div className="overflow-hidden rounded-2xl border border-slate-200">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={`${thClass} w-16`}>Sr. No.</th>
                  <th className={thClass}>Verification Points</th>
                  <th className={`${thClass} w-40`}>Response</th>
                </tr>
              </thead>
              <tbody>
                {checklistPoints.map((point, i) => (
                  <tr key={i}>
                    <td className={`${tdClass} text-center text-sm text-slate-500`}>
                      {String.fromCharCode(97 + i)})
                    </td>
                    <td className={`${tdClass} text-sm text-slate-700`}>
                      {point}
                    </td>
                    <td className={tdClass}>
                      <select
                        value={checklistResponses[i]}
                        onChange={(e) => {
                          const updated = [...checklistResponses];
                          updated[i] = e.target.value;
                          setChecklistResponses(updated);
                        }}
                        className={selectClass}
                      >
                        <option value="">Select</option>
                        <option value="OK">OK</option>
                        <option value="Not OK">Not OK</option>
                        <option value="N/A">N/A</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
                  </table>
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard number={7} title="Verification (by Consultant)">
            <div className="p-6">
              <div className="overflow-hidden rounded-2xl border border-slate-200">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={`${thClass} w-16`}>Sr. No.</th>
                  <th className={thClass}>Verification Points</th>
                  <th className={`${thClass} w-40`}>Response</th>
                </tr>
              </thead>
              <tbody>
                {verificationPoints.map((point, i) => (
                  <tr key={i}>
                    <td className={`${tdClass} text-center text-sm text-slate-500`}>
                      {String.fromCharCode(97 + i)})
                    </td>
                    <td className={`${tdClass} text-sm text-slate-700`}>
                      {point}
                    </td>
                    <td className={tdClass}>
                      <select
                        value={verificationResponses[i]}
                        onChange={(e) => {
                          const updated = [...verificationResponses];
                          updated[i] = e.target.value;
                          setVerificationResponses(updated);
                        }}
                        className={selectClass}
                      >
                        <option value="">Select</option>
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
                  </table>
                </div>
              </div>
            </div>
          </SectionCard>

          <div className="flex justify-end pb-10">
            <button
              type="button"
              onClick={() => alert("MIR Form submitted successfully!")}
              className="inline-flex items-center justify-center rounded-2xl bg-slate-900 px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition-colors hover:bg-slate-800"
            >
              Submit MIR
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
