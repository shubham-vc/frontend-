import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Save, ShieldCheck, CheckCircle2 } from "lucide-react";

export default function PermitToWork() {
    const navigate = useNavigate();

    // Auto-fetch fields
    const [autoFields, setAutoFields] = useState({
        permitApplication: "PTW-APP-001",
        formatNo: "FMT-SAF-021",
        issuesDate: new Date().toLocaleDateString(),
        refNo: "REF-2026-X8",
        revNoDate: "Rev 1.0 - " + new Date().toLocaleDateString(),
    });

    // Manual fields
    const [manualFields, setManualFields] = useState({
        location: "",
        numberOfWorkers: "",
    });

    // PPE options
    const [providedPPEs, setProvidedPPEs] = useState({
        hardHat: false,
        safetyShoes: false,
        safetyGlasses: false,
        highVisVest: false,
        gloves: false,
        earProtection: false,
    });

    // Performance of Work
    const [performanceOfWork, setPerformanceOfWork] = useState({
        name: "AG-Maker", // Auto fetched name
        dateTime: new Date().toLocaleString(), // Auto fetched date time
        mobileNumber: "", // Manual
        digitalSignature: "", // Manual
    });

    useEffect(() => {
        // In a real app, you would fetch the user's name and auto-fetch fields from an API here
        const timer = setInterval(() => {
            setPerformanceOfWork((prev) => ({
                ...prev,
                dateTime: new Date().toLocaleString(),
            }));
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    const handlePPEChange = (e) => {
        setProvidedPPEs({
            ...providedPPEs,
            [e.target.name]: e.target.checked,
        });
    };

    const handleManualFieldChange = (e) => {
        setManualFields({
            ...manualFields,
            [e.target.name]: e.target.value,
        });
    };

    const handlePerformanceChange = (e) => {
        setPerformanceOfWork({
            ...performanceOfWork,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        // Simulate submission
        alert("Permit to Work saved successfully!");
        navigate("/safety/permit-to-work");
    };

    return (
        <div className="min-h-screen bg-gray-50/50 p-4 sm:p-6 md:p-8 font-sans">
            <div className="mx-auto max-w-5xl">
                {/* Header */}
                <div className="mb-8 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => navigate("/safety/permit-to-work")}
                            className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
                        >
                            <ArrowLeft className="h-5 w-5" />
                        </button>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Create Work Permit</h1>
                            <p className="text-sm text-gray-500 mt-1">Fill out the required safety documentation</p>
                        </div>
                    </div>
                    <button
                        onClick={handleSubmit}
                        className="flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-700 transition-all focus:ring-2 focus:ring-orange-500 focus:ring-offset-2"
                    >
                        <Save className="h-4 w-4" />
                        Save Permit
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">

                    {/* SECTION 1: Auto-Fetch Information */}
                    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                        <div className="mb-5 flex items-center gap-2 border-b border-gray-100 pb-4">
                            <ShieldCheck className="h-5 w-5 text-orange-500" />
                            <h2 className="text-lg font-semibold text-gray-800">Permit Information (Auto-Fetched)</h2>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">Permit Application</label>
                                <input
                                    type="text"
                                    readOnly
                                    value={autoFields.permitApplication}
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50/80 p-3 text-sm font-medium text-gray-700 cursor-not-allowed focus:outline-none"
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">Format No.</label>
                                <input
                                    type="text"
                                    readOnly
                                    value={autoFields.formatNo}
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50/80 p-3 text-sm font-medium text-gray-700 cursor-not-allowed focus:outline-none"
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">Issues Date</label>
                                <input
                                    type="text"
                                    readOnly
                                    value={autoFields.issuesDate}
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50/80 p-3 text-sm font-medium text-gray-700 cursor-not-allowed focus:outline-none"
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">Ref.</label>
                                <input
                                    type="text"
                                    readOnly
                                    value={autoFields.refNo}
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50/80 p-3 text-sm font-medium text-gray-700 cursor-not-allowed focus:outline-none"
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">Rev.No & Date</label>
                                <input
                                    type="text"
                                    readOnly
                                    value={autoFields.revNoDate}
                                    className="w-full rounded-xl border border-gray-200 bg-gray-50/80 p-3 text-sm font-medium text-gray-700 cursor-not-allowed focus:outline-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* SECTION 2: Manual Details */}
                    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                        <h2 className="mb-5 text-lg font-semibold text-gray-800 border-b border-gray-100 pb-4">Work Details</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold uppercase tracking-wider text-gray-600">Location <span className="text-red-500">*</span></label>
                                <input
                                    type="text"
                                    name="location"
                                    placeholder="Enter specific work location"
                                    value={manualFields.location}
                                    onChange={handleManualFieldChange}
                                    required
                                    className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-800 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none transition-shadow"
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold uppercase tracking-wider text-gray-600">Number of Workers <span className="text-red-500">*</span></label>
                                <input
                                    type="number"
                                    name="numberOfWorkers"
                                    placeholder="Total workers involved"
                                    value={manualFields.numberOfWorkers}
                                    onChange={handleManualFieldChange}
                                    min="1"
                                    required
                                    className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-800 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none transition-shadow"
                                />
                            </div>
                        </div>
                    </div>

                    {/* SECTION 3: Provided PPEs */}
                    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                        <h2 className="mb-5 text-lg font-semibold text-gray-800 border-b border-gray-100 pb-4">Provided PPEs</h2>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                            {[
                                { name: "hardHat", label: "Hard Hat" },
                                { name: "safetyShoes", label: "Safety Shoes" },
                                { name: "safetyGlasses", label: "Safety Glasses" },
                                { name: "highVisVest", label: "High-Vis Vest" },
                                { name: "gloves", label: "Safety Gloves" },
                                { name: "earProtection", label: "Ear Protection" },
                            ].map((ppe) => (
                                <label
                                    key={ppe.name}
                                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-all ${providedPPEs[ppe.name]
                                            ? "border-orange-500 bg-orange-50/50 ring-1 ring-orange-500"
                                            : "border-gray-200 bg-white hover:border-orange-200 hover:bg-orange-50/20"
                                        }`}
                                >
                                    <div className="relative flex h-5 w-5 items-center justify-center">
                                        <input
                                            type="checkbox"
                                            name={ppe.name}
                                            checked={providedPPEs[ppe.name]}
                                            onChange={handlePPEChange}
                                            className="peer h-5 w-5 cursor-pointer appearance-none rounded border border-gray-300 bg-white transition-all checked:border-orange-500 checked:bg-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:ring-offset-1"
                                        />
                                        <CheckCircle2 className="pointer-events-none absolute h-3.5 w-3.5 text-white opacity-0 transition-opacity peer-checked:opacity-100" />
                                    </div>
                                    <span className="text-sm font-medium text-gray-700">{ppe.label}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* SECTION 4: Performance of Work */}
                    <div className="rounded-2xl border border-orange-100 bg-orange-50/30 p-6 shadow-sm">
                        <h2 className="mb-5 text-lg font-semibold text-orange-900 border-b border-orange-100/60 pb-4">Performance of Work</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                            {/* Auto Fetched */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold uppercase tracking-wider text-orange-800">Name (Auto-fetched)</label>
                                <input
                                    type="text"
                                    readOnly
                                    value={performanceOfWork.name}
                                    className="w-full rounded-xl border border-orange-200 bg-white/60 p-3 text-sm font-medium text-orange-900 cursor-not-allowed focus:outline-none"
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold uppercase tracking-wider text-orange-800">Date & Time (Auto-fetched)</label>
                                <input
                                    type="text"
                                    readOnly
                                    value={performanceOfWork.dateTime}
                                    className="w-full rounded-xl border border-orange-200 bg-white/60 p-3 text-sm font-medium text-orange-900 cursor-not-allowed focus:outline-none"
                                />
                            </div>

                            {/* Manual Entry */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold uppercase tracking-wider text-gray-700">Mobile Number <span className="text-red-500">*</span></label>
                                <input
                                    type="tel"
                                    name="mobileNumber"
                                    placeholder="+1 (555) 000-0000"
                                    value={performanceOfWork.mobileNumber}
                                    onChange={handlePerformanceChange}
                                    required
                                    className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-800 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none transition-shadow"
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold uppercase tracking-wider text-gray-700">Digital Signature <span className="text-red-500">*</span></label>
                                <input
                                    type="text"
                                    name="digitalSignature"
                                    placeholder="Type your full name to sign"
                                    value={performanceOfWork.digitalSignature}
                                    onChange={handlePerformanceChange}
                                    required
                                    className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-800 font-serif italic focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none transition-shadow"
                                />
                                <span className="text-xs text-gray-400 mt-1">Typing your name acts as a binding digital signature.</span>
                            </div>
                        </div>
                    </div>

                </form>
            </div>
        </div>
    );
}
