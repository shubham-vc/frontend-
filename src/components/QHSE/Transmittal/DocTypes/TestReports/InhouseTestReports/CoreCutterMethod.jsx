import { useState, useCallback } from "react";

const defaultData = [
    { section: "A", srNo: 1, description: "Weight of the cutter, Wc, g", samples: ["", "", ""] },
    { section: "A", srNo: 2, description: "Weight of Cutter + Soil, Ws, g", samples: ["", "", ""] },
    { section: "A", srNo: 3, description: "Volume of Cutter, Vc, cm³", samples: ["", "", ""] },
    { section: "A", srNo: 4, description: "Bulk Density of Soil γb = (Ws – Wc) / Vc, g/cm³", samples: ["", "", ""] },
    { section: "B", srNo: 1, description: "Weight of Container with Lid, W1, g", samples: ["", "", ""] },
    { section: "B", srNo: 2, description: "W1 + Weight of wet Soil = W2, g", samples: ["", "", ""] },
    { section: "B", srNo: 3, description: "W1 + Weight of Oven dried soil = W3, g", samples: ["", "", ""] },
    { section: "B", srNo: 4, description: "% of Water Content, w = 100 × (W2 – W3) / (W3 – W1)", samples: ["", "", ""] },
    { section: "C", srNo: 1, description: "Dry Density of Soil, γd = 100 γb / (100 + w), g/cm³", samples: ["", "", ""] },
    { section: "C", srNo: 2, description: "Average Field Dry Density, γd′, g/cm³", samples: ["", "", ""] },
    { section: "D", srNo: 1, description: "% Compaction Achieved, 100 × (γd avg / MDD)", samples: ["", "", ""] },
];

const sectionLabels = {
    A: "Bulk Density of Soil",
    B: "Water Content %",
    C: "Dry Density of Soil",
    D: "% Compaction Achieved",
};

const sectionColors = {
    A: "bg-section-a/10 text-section-a",
    B: "bg-section-b/10 text-section-b",
    C: "bg-section-c/10 text-section-c",
    D: "bg-section-d/10 text-section-d",
};

let idCounter = 0;
const makeId = () => `cc-${++idCounter}`;

const sections = ["A", "B", "C", "D"];

export default function CoreCutterMethod() {
    const [fields, setFields] = useState({
        dateOfTesting: "",
        layerNo: "",
        mddOfSoil: "",
        thicknessOfLayer: "",
        omcPercent: "",
    });

    const [rows, setRows] = useState(
        defaultData.map((d) => ({ ...d, id: makeId() }))
    );

    const [dropdownOpen, setDropdownOpen] = useState(false);

    const updateField = (key, value) =>
        setFields((f) => ({ ...f, [key]: value }));

    const updateSample = useCallback((id, sampleIdx, value) => {
        setRows((prev) =>
            prev.map((r) => {
                if (r.id !== id) return r;
                const samples = [...r.samples];
                samples[sampleIdx] = value;
                return { ...r, samples };
            })
        );
    }, []);

    const updateDescription = useCallback((id, value) => {
        setRows((prev) =>
            prev.map((r) => (r.id === id ? { ...r, description: value } : r))
        );
    }, []);

    const addRow = (section) => {
        setRows((prev) => {
            const sectionRows = prev.filter((r) => r.section === section);
            const maxSr =
                sectionRows.length > 0
                    ? Math.max(...sectionRows.map((r) => r.srNo))
                    : 0;

            const newRow = {
                id: makeId(),
                section,
                srNo: maxSr + 1,
                description: "",
                samples: ["", "", ""],
            };

            let lastIdx = -1;
            for (let i = prev.length - 1; i >= 0; i--) {
                if (prev[i].section === section) {
                    lastIdx = i;
                    break;
                }
            }

            const result = [...prev];
            result.splice(lastIdx + 1, 0, newRow);
            return result;
        });

        setDropdownOpen(false);
    };

    const deleteRow = (id) => {
        setRows((prev) => prev.filter((r) => r.id !== id));
    };

    const grouped = sections.map((s) => ({
        key: s,
        label: sectionLabels[s],
        rows: rows.filter((r) => r.section === s),
    }));

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 bg-card rounded-lg border">
                {[
                    { key: "dateOfTesting", label: "Date of Testing", type: "date" },
                    { key: "layerNo", label: "Layer No." },
                    { key: "mddOfSoil", label: "MDD of Soil (g/cm²)" },
                    { key: "thicknessOfLayer", label: "Thickness of Layer" },
                    { key: "omcPercent", label: "OMC %" },
                ].map((f) => (
                    <div key={f.key} className="space-y-1">
                        <label className="field-label">{f.label}</label>
                        <input
                            type={f.type || "text"}
                            className="field-input w-full"
                            value={fields[f.key]}
                            onChange={(e) => updateField(f.key, e.target.value)}
                        />
                    </div>
                ))}
            </div>

            <div className="bg-card rounded-lg border overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="bg-primary text-primary-foreground">
                                <th className="py-2.5 px-3 text-left font-semibold w-12">Sr.</th>
                                <th className="py-2.5 px-3 text-left font-semibold">Description</th>
                                <th className="py-2.5 px-3 text-center font-semibold w-28">Sample I</th>
                                <th className="py-2.5 px-3 text-center font-semibold w-28">Sample II</th>
                                <th className="py-2.5 px-3 text-center font-semibold w-28">Sample III</th>
                                <th className="py-2.5 px-3 w-10"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {grouped.map((group) => (
                                <React.Fragment key={group.key}>
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className={`section-header ${sectionColors[group.key]} border-t`}
                                        >
                                            <span className="font-bold mr-2">{group.key}.</span>
                                            {group.label}
                                        </td>
                                    </tr>

                                    {group.rows.map((row, idx) => (
                                        <tr
                                            key={row.id}
                                            className={idx % 2 === 0 ? "bg-card" : "bg-muted/20"}
                                        >
                                            <td className="py-1.5 px-3 text-center text-muted-foreground font-mono text-xs">
                                                {row.srNo}
                                            </td>

                                            <td className="py-1.5 px-3">
                                                <input
                                                    className="table-input text-left"
                                                    value={row.description}
                                                    onChange={(e) =>
                                                        updateDescription(row.id, e.target.value)
                                                    }
                                                />
                                            </td>

                                            {row.samples.map((s, i) => (
                                                <td key={i} className="py-1.5 px-1">
                                                    <input
                                                        className="table-input font-mono"
                                                        value={s}
                                                        onChange={(e) =>
                                                            updateSample(row.id, i, e.target.value)
                                                        }
                                                        placeholder="—"
                                                    />
                                                </td>
                                            ))}

                                            <td className="py-1.5 px-1">
                                                <button
                                                    onClick={() => deleteRow(row.id)}
                                                    className="p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                                                    title="Delete row"
                                                >
                                                    ✕
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </React.Fragment>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="p-3 border-t bg-muted/30 relative">
                    <button
                        onClick={() => setDropdownOpen(!dropdownOpen)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm border rounded-md bg-background hover:bg-muted transition-colors"
                    >
                        + Add Test Point
                    </button>

                    {dropdownOpen && (
                        <>
                            <div
                                className="fixed inset-0 z-10"
                                onClick={() => setDropdownOpen(false)}
                            />
                            <div className="absolute left-3 bottom-full mb-1 z-20 bg-popover border rounded-md shadow-md py-1 min-w-[220px]">
                                {sections.map((s) => (
                                    <button
                                        key={s}
                                        onClick={() => addRow(s)}
                                        className="block w-full text-left px-3 py-1.5 text-sm hover:bg-muted transition-colors"
                                    >
                                        Section {s} – {sectionLabels[s]}
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}