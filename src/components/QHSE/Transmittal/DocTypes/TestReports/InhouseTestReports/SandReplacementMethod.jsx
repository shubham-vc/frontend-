import React, { useState, useCallback } from "react";

const unitOptions = ["g", "g/cc", "g/cm³", "cc", "cm³", "%", "kg", "kg/m³", "ml", "mm"];

const defaultData = [
    { section: "calibration", description: "Vol. of calibrating container (V)", unit: "cc", samples: ["", "", ""] },
    { section: "calibration", description: "Wt. of sand (+cylinder) before pouring (W1)", unit: "g", samples: ["", "", ""] },
    { section: "calibration", description: "Wt. of sand (+cylinder) after pouring (W2)", unit: "g", samples: ["", "", ""] },
    { section: "calibration", description: "Mean wt. of sand in cone (W3)", unit: "g", samples: ["", "", ""] },
    { section: "calibration", description: "Wt. of sand filling calibrating container (Ws = W1-W2-W3)", unit: "g", samples: ["", "", ""] },
    { section: "calibration", description: "Bulk density of sand (γs = Ws/V)", unit: "g/cc", samples: ["", "", ""] },
    { section: "measurement", description: "Wt. of wet soil from hole (Ww)", unit: "g", samples: ["", "", ""] },
    { section: "measurement", description: "Wt. of sand (+cylinder) before pouring (W1)", unit: "g", samples: ["", "", ""] },
    { section: "measurement", description: "Wt. of sand (+cylinder) after pouring (W2)", unit: "g", samples: ["", "", ""] },
    { section: "measurement", description: "Weight of Sand in Hole (Wsh = W1-W4-W3)", unit: "g", samples: ["", "", ""] },
    { section: "measurement", description: "Bulk density of soil (γb = γs × Ww/Wsh)", unit: "g/cc", samples: ["", "", ""] },
    { section: "measurement", description: "Weight of wet Sample (Ww)", unit: "g", samples: ["", "", ""] },
    { section: "measurement", description: "Weight of oven Dry Sample (Wd)", unit: "g", samples: ["", "", ""] },
    { section: "measurement", description: "Water Content (W)", unit: "%", samples: ["", "", ""] },
    { section: "measurement", description: "Field Dry Density (γd = 100 × γb / (100+W))", unit: "g/cc", samples: ["", "", ""] },
    { section: "measurement", description: "Average Dry Density", unit: "g/cc", samples: ["", "", ""] },
    { section: "measurement", description: "Field Compaction", unit: "%", samples: ["", "", ""] },
];

const sectionLabels = {
    calibration: "Calibration of Sand",
    measurement: "Measurement of Soil Density",
};

const sectionColors = {
    calibration: "bg-section-a/10 text-section-a",
    measurement: "bg-section-b/10 text-section-b",
};

const sectionKeys = ["calibration", "measurement"];

let idCounter = 0;
const makeId = () => `sr-${++idCounter}`;

export default function SandReplacementMethod() {
    const [fields, setFields] = useState({
        maxDryDensity: "",
        omcPercent: "",
        dateOfTesting: "",
        layerNo: "",
        thicknessOfLayer: "",
        bulkDensityOfSand: "",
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

    const updateUnit = useCallback((id, value) => {
        setRows((prev) =>
            prev.map((r) => (r.id === id ? { ...r, unit: value } : r))
        );
    }, []);

    const addRow = (section) => {
        setRows((prev) => {
            const newRow = {
                id: makeId(),
                section,
                description: "",
                unit: "g",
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

    const grouped = sectionKeys.map((s) => ({
        key: s,
        label: sectionLabels[s],
        rows: rows.filter((r) => r.section === s),
    }));

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 bg-card rounded-lg border">
                {[
                    { key: "maxDryDensity", label: "Max. Dry Density" },
                    { key: "omcPercent", label: "OMC %" },
                    { key: "dateOfTesting", label: "Date of Testing", type: "date" },
                    { key: "layerNo", label: "Layer No." },
                    { key: "thicknessOfLayer", label: "Thickness of Layer" },
                    { key: "bulkDensityOfSand", label: "Bulk Density of Sand" },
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
                                <th className="py-2.5 px-3 text-left font-semibold">Description</th>
                                <th className="py-2.5 px-3 text-center font-semibold w-24">Unit</th>
                                <th className="py-2.5 px-3 text-center font-semibold w-28">Sample 1</th>
                                <th className="py-2.5 px-3 text-center font-semibold w-28">Sample 2</th>
                                <th className="py-2.5 px-3 text-center font-semibold w-28">Sample 3</th>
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
                                            {group.label}
                                        </td>
                                    </tr>

                                    {group.rows.map((row, idx) => (
                                        <tr
                                            key={row.id}
                                            className={idx % 2 === 0 ? "bg-card" : "bg-muted/20"}
                                        >
                                            <td className="py-1.5 px-3">
                                                <input
                                                    className="table-input text-left"
                                                    value={row.description}
                                                    onChange={(e) => updateDescription(row.id, e.target.value)}
                                                />
                                            </td>

                                            <td className="py-1.5 px-1">
                                                <select
                                                    value={row.unit}
                                                    onChange={(e) => updateUnit(row.id, e.target.value)}
                                                    className="h-8 w-full text-xs rounded-md border bg-background px-2 focus:outline-none focus:ring-1 focus:ring-ring"
                                                >
                                                    {unitOptions.map((u) => (
                                                        <option key={u} value={u}>
                                                            {u}
                                                        </option>
                                                    ))}
                                                </select>
                                            </td>

                                            {row.samples.map((s, i) => (
                                                <td key={i} className="py-1.5 px-1">
                                                    <input
                                                        className="table-input font-mono"
                                                        value={s}
                                                        onChange={(e) => updateSample(row.id, i, e.target.value)}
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
                                {sectionKeys.map((s) => (
                                    <button
                                        key={s}
                                        onClick={() => addRow(s)}
                                        className="block w-full text-left px-3 py-1.5 text-sm hover:bg-muted transition-colors"
                                    >
                                        {sectionLabels[s]}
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