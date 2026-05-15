import React, { useEffect, useState } from "react";
import {
    X,
    Clock,
    Image as ImageIcon,
    User,
    CheckCircle,
    AlertTriangle,
    ChevronDown,
    ChevronRight,
} from "lucide-react";
// import { getSafetyChecklistHistory } from "../../../../../../api";
import { getSafetyChecklistHistory } from "../../../../api";
// import { showToast } from "../../../../../../utils/toast";
import { showToast } from "../../../../utils/toast";

const resolveMediaUrl = (path) => {
    if (!path) return null;
    if (path.startsWith("http://") || path.startsWith("https://")) return path;

    const base =
        window.location.hostname === "127.0.0.1" ||
            window.location.hostname === "localhost"
            ? "http://127.0.0.1:8001"
            : "https://konstruct.world/checklist";

    const clean = path.startsWith("/") ? path : `/${path}`;
    return `${base}${clean}`;
};

const PhotoLink = ({ url, label }) => {
    const finalUrl = resolveMediaUrl(url);

    if (!finalUrl) {
        return (
            <span className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs text-gray-400">
                <ImageIcon className="h-3.5 w-3.5" />
                No photo
            </span>
        );
    }

    return (
        <a
            href={finalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100"
        >
            <ImageIcon className="h-3.5 w-3.5" />
            {label}
        </a>
    );
};

const AttemptBadge = ({ status }) => {
    if (status === "approved") {
        return (
            <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                <CheckCircle className="h-3.5 w-3.5" />
                Approved
            </span>
        );
    }

    if (status === "rejected") {
        return (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
                <AlertTriangle className="h-3.5 w-3.5" />
                Rejected
            </span>
        );
    }

    return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
            <Clock className="h-3.5 w-3.5" />
            Pending Review
        </span>
    );
};

const TextValue = ({ label, value }) => (
    <p>
        <span className="font-semibold">{label}:</span>{" "}
        <span className={value ? "text-gray-800" : "text-gray-400"}>
            {value || "-"}
        </span>
    </p>
);

function SafetyChecklistHistoryModal({ open, onClose, checklistId, title }) {
    const [loading, setLoading] = useState(false);
    const [history, setHistory] = useState(null);

    const [expandedAttempts, setExpandedAttempts] = useState({});
    const [expandedQuestions, setExpandedQuestions] = useState({});

    useEffect(() => {
        if (!open || !checklistId) return;

        let alive = true;

        const loadHistory = async () => {
            setLoading(true);

            try {
                const res = await getSafetyChecklistHistory(checklistId);
                if (!alive) return;

                const data = res?.data || null;
                setHistory(data);

                const attempts = data?.attempts || [];

                // Open latest attempt by default.
                if (attempts.length) {
                    const latestAttempt = attempts[attempts.length - 1];

                    setExpandedAttempts({
                        [latestAttempt.attempt_no]: true,
                    });

                    // Open first question of latest attempt by default.
                    const firstQuestion = latestAttempt.questions?.[0];

                    if (firstQuestion) {
                        setExpandedQuestions({
                            [`${latestAttempt.attempt_no}-${firstQuestion.item_id}`]: true,
                        });
                    }
                }
            } catch (err) {
                showToast(
                    err?.response?.data?.detail || "Failed to load checklist history.",
                    "error"
                );
            } finally {
                if (alive) setLoading(false);
            }
        };

        loadHistory();

        return () => {
            alive = false;
        };
    }, [open, checklistId]);

    if (!open) return null;

    const attempts = history?.attempts || [];

    const toggleAttempt = (attemptNo) => {
        setExpandedAttempts((prev) => ({
            ...prev,
            [attemptNo]: !prev[attemptNo],
        }));
    };

    const toggleQuestion = (attemptNo, itemId) => {
        const key = `${attemptNo}-${itemId}`;

        setExpandedQuestions((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
    };

    const expandAllAttempts = () => {
        const next = {};

        attempts.forEach((attempt) => {
            next[attempt.attempt_no] = true;
        });

        setExpandedAttempts(next);
    };

    const collapseAllAttempts = () => {
        setExpandedAttempts({});
        setExpandedQuestions({});
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3">
            <div className="flex max-h-[90vh] w-full max-w-6xl flex-col rounded-2xl bg-white shadow-2xl">
                <div className="flex items-center justify-between border-b px-5 py-4">
                    <div>
                        <h2 className="text-lg font-bold text-gray-900">
                            Checklist History
                        </h2>
                        <p className="text-sm text-gray-500">
                            {title || history?.checklist?.name || "Safety Checklist"}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="flex items-center justify-between border-b bg-gray-50 px-5 py-3">
                    <p className="text-xs text-gray-500">
                        {attempts.length
                            ? `${attempts.length} attempt(s) found`
                            : "No attempts found"}
                    </p>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={expandAllAttempts}
                            className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                        >
                            Expand All
                        </button>

                        <button
                            type="button"
                            onClick={collapseAllAttempts}
                            className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                        >
                            Collapse All
                        </button>
                    </div>
                </div>

                <div className="overflow-y-auto p-5">
                    {loading && (
                        <div className="py-10 text-center text-sm text-gray-500">
                            Loading history...
                        </div>
                    )}

                    {!loading && !history?.summary?.history_available && (
                        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                            {history?.summary?.message ||
                                "No history found for this checklist."}
                        </div>
                    )}

                    {!loading && attempts.length > 0 && (
                        <div className="space-y-4">
                            {attempts.map((attempt) => {
                                const isAttemptOpen = !!expandedAttempts[attempt.attempt_no];

                                return (
                                    <div
                                        key={attempt.attempt_no}
                                        className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => toggleAttempt(attempt.attempt_no)}
                                            className="flex w-full items-center justify-between gap-3 bg-gray-50 px-4 py-3 text-left hover:bg-gray-100"
                                        >
                                            <div className="flex items-center gap-3">
                                                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500 text-xs font-bold text-white">
                                                    {attempt.attempt_no}
                                                </span>

                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        {isAttemptOpen ? (
                                                            <ChevronDown className="h-4 w-4 text-gray-500" />
                                                        ) : (
                                                            <ChevronRight className="h-4 w-4 text-gray-500" />
                                                        )}

                                                        <h3 className="text-base font-bold text-gray-900">
                                                            Attempt {attempt.attempt_no}
                                                        </h3>
                                                    </div>

                                                    <p className="mt-0.5 text-xs text-gray-500">
                                                        Maker Round #{attempt.maker_round_no}
                                                        {attempt.submitted_at
                                                            ? ` · Submitted ${new Date(
                                                                attempt.submitted_at
                                                            ).toLocaleString()}`
                                                            : ""}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <span className="hidden text-xs text-gray-500 sm:inline">
                                                    {(attempt.questions || []).length} question(s)
                                                </span>
                                                <AttemptBadge status={attempt.status} />
                                            </div>
                                        </button>

                                        {isAttemptOpen && (
                                            <div className="divide-y">
                                                {(attempt.questions || []).map((row, index) => {
                                                    const maker = row.maker || {};
                                                    const checker = row.checker || {};
                                                    const questionKey = `${attempt.attempt_no}-${row.item_id}`;
                                                    const isQuestionOpen = !!expandedQuestions[questionKey];

                                                    return (
                                                        <div key={row.item_id} className="bg-white">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    toggleQuestion(
                                                                        attempt.attempt_no,
                                                                        row.item_id
                                                                    )
                                                                }
                                                                className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left hover:bg-gray-50"
                                                            >
                                                                <div className="flex min-w-0 items-start gap-3">
                                                                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-700">
                                                                        {index + 1}
                                                                    </span>

                                                                    <div className="min-w-0">
                                                                        <div className="flex items-center gap-1">
                                                                            {isQuestionOpen ? (
                                                                                <ChevronDown className="h-4 w-4 shrink-0 text-gray-500" />
                                                                            ) : (
                                                                                <ChevronRight className="h-4 w-4 shrink-0 text-gray-500" />
                                                                            )}

                                                                            <p className="line-clamp-2 text-sm font-semibold text-gray-900">
                                                                                {row.question}
                                                                            </p>
                                                                        </div>

                                                                        <div className="mt-1 flex flex-wrap gap-2">
                                                                            {row.carried_forward && (
                                                                                <span className="inline-flex rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                                                                                    Carried forward
                                                                                </span>
                                                                            )}

                                                                            {maker.answer && (
                                                                                <span className="inline-flex rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-medium text-orange-700">
                                                                                    Maker: {maker.answer}
                                                                                </span>
                                                                            )}

                                                                            {checker.action && (
                                                                                <span className="inline-flex rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-700">
                                                                                    Checker: {checker.action}
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </button>

                                                            {isQuestionOpen && (
                                                                <div className="px-4 pb-4">
                                                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                                                        <div className="rounded-xl border border-orange-100 bg-orange-50/40 p-3">
                                                                            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase text-orange-700">
                                                                                <User className="h-3.5 w-3.5" />
                                                                                Maker Response
                                                                            </div>

                                                                            <div className="space-y-2 text-sm">
                                                                                <TextValue
                                                                                    label="Answer"
                                                                                    value={maker.answer}
                                                                                />

                                                                                <TextValue
                                                                                    label="Comment"
                                                                                    value={maker.remarks}
                                                                                />

                                                                                <PhotoLink
                                                                                    url={maker.photo_url}
                                                                                    label="View Maker Photo"
                                                                                />

                                                                                {maker.actor_name && (
                                                                                    <p className="text-xs text-gray-500">
                                                                                        By {maker.actor_name}
                                                                                        {maker.created_at
                                                                                            ? ` · ${new Date(
                                                                                                maker.created_at
                                                                                            ).toLocaleString()}`
                                                                                            : ""}
                                                                                    </p>
                                                                                )}
                                                                            </div>
                                                                        </div>

                                                                        <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-3">
                                                                            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase text-blue-700">
                                                                                <User className="h-3.5 w-3.5" />
                                                                                Checker Response
                                                                            </div>

                                                                            <div className="space-y-2 text-sm">
                                                                                <TextValue
                                                                                    label="Action"
                                                                                    value={checker.action}
                                                                                />

                                                                                <TextValue
                                                                                    label="Comment"
                                                                                    value={checker.remarks}
                                                                                />

                                                                                <PhotoLink
                                                                                    url={checker.photo_url}
                                                                                    label="View Checker Photo"
                                                                                />

                                                                                {checker.actor_name && (
                                                                                    <p className="text-xs text-gray-500">
                                                                                        By {checker.actor_name}
                                                                                        {checker.created_at
                                                                                            ? ` · ${new Date(
                                                                                                checker.created_at
                                                                                            ).toLocaleString()}`
                                                                                            : ""}
                                                                                    </p>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default SafetyChecklistHistoryModal;