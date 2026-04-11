import { useState, useRef } from "react";
import {
  FileText,
  MessageCircle,
  Users,
  Paperclip,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { BulletTextarea } from "../Transmittal/DocTypes/WMS";

export const MOM_MEETING_TYPE_OPTIONS = [
  { value: "kick_off", label: "Kick-Off" },
  { value: "weekly_progress_review", label: "Weekly Progress Review" },
  { value: "weekly_qhse", label: "Weekly QHSE" },
  { value: "safety_committee_meeting", label: "Safety Committee Meeting" },
];

const TAG_OPTIONS = ["", "Safety", "Quality", "Schedule", "Commercial", "Design"];

function newId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `mom-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function emptyDiscussionPoint() {
  return {
    id: newId(),
    discussion: "",
    responsibleType: "internal",
    responsiblePerson: "",
    /** Shown when responsibleType is external */
    responsibleRole: "",
    continual: false,
    targetDate: "",
    tag: "",
  };
}

function emptyAttendee() {
  return {
    id: newId(),
    attendeeType: "internal",
    internalName: "",
    externalName: "",
    organization: "",
    role: "",
    email: "",
  };
}

function SectionShell({ icon: Icon, title, children }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Icon className="h-5 w-5" aria-hidden />
        </div>
        <h2 className="text-sm font-bold uppercase tracking-wide text-violet-950">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function FieldLabel({ children, required }) {
  return (
    <label className="mb-1.5 block text-xs font-medium text-gray-600">
      {children}
      {required ? <span className="text-red-500">*</span> : null}
    </label>
  );
}

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
const selectClass = inputClass;

/**
 * Minutes of Meeting — create form (JSX). Matches Construction Programs / MOM UI spec.
 * @param {{ value: string, label: string }[]} [vendorOptions] — active vendors from `/vendors/directory/` (values are vendor ids).
 * @param {(payload: object, files: File[]) => void | Promise<void>} [onSave] — files are uploaded after the MOM row is created.
 */
export default function MomForm({
  onCancel,
  onSave,
  vendorOptions = [],
  vendorsLoading = false,
  vendorSelectPlaceholder = "Select vendor",
}) {
  const [meetingType, setMeetingType] = useState("");
  const [meetingDate, setMeetingDate] = useState("");
  const [basicTag, setBasicTag] = useState("");

  const [points, setPoints] = useState([emptyDiscussionPoint()]);
  const [attendees, setAttendees] = useState([emptyAttendee()]);
  /** @type {{ id: string, file: File, name: string, size: number }[]} */
  const [attachmentItems, setAttachmentItems] = useState([]);
  const fileInputRef = useRef(null);

  const [error, setError] = useState("");

  const updatePoint = (id, patch) => {
    setPoints((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const updateAttendee = (id, patch) => {
    setAttendees((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const removePoint = (id) => {
    setPoints((prev) => (prev.length <= 1 ? prev : prev.filter((p) => p.id !== id)));
  };

  const removeAttendee = (id) => {
    setAttendees((prev) => (prev.length <= 1 ? prev : prev.filter((a) => a.id !== id)));
  };

  const removeAttachmentAt = (index) => {
    setAttachmentItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    setError("");
    if (!String(meetingType).trim()) {
      setError("Type of meeting is required.");
      return;
    }
    if (!String(meetingDate).trim()) {
      setError("Date of meeting is required.");
      return;
    }
    const payload = {
      meetingType,
      meetingDate,
      basicTag,
      discussionPoints: points,
      attendees,
    };
    const files = attachmentItems.map((x) => x.file).filter(Boolean);
    onSave?.(payload, files);
  };

  const onFilesPicked = (e) => {
    const list = e.target.files;
    if (!list?.length) return;
    setAttachmentItems((prev) => [
      ...prev,
      ...Array.from(list).map((f) => ({
        id: newId(),
        file: f,
        name: f.name,
        size: f.size,
      })),
    ]);
    e.target.value = "";
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50/80 p-4 sm:p-6">
      <div className="mb-6">
        <h1 className="text-xl font-bold tracking-tight text-gray-900">NEW MOM</h1>
        <p className="mt-1 text-sm text-gray-500">Minutes of Meeting</p>
      </div>

      {error ? (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </div>
      ) : null}

      <div className="space-y-6">
        <SectionShell icon={FileText} title="Basic details">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <FieldLabel required>Type of meeting</FieldLabel>
              <select
                className={selectClass}
                value={meetingType}
                onChange={(e) => setMeetingType(e.target.value)}
              >
                <option value="">Select type</option>
                {MOM_MEETING_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel required>Date of Meeting</FieldLabel>
              <input
                type="date"
                className={inputClass}
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Tag</FieldLabel>
              <select
                className={selectClass}
                value={basicTag}
                onChange={(e) => setBasicTag(e.target.value)}
              >
                <option value="">Select Tag</option>
                {TAG_OPTIONS.filter(Boolean).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </SectionShell>

        <SectionShell icon={MessageCircle} title="Points To Discuss">
          <div className="space-y-4">
            {points.map((p, pointIndex) => (
              <div
                key={p.id}
                className={`relative rounded-lg border border-gray-200 bg-gray-50/50 p-4 ${points.length > 1 ? "pr-12" : ""
                  }`}
              >
                {points.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removePoint(p.id)}
                    className="absolute right-3 top-3 rounded-md p-1.5 text-gray-500 transition-colors hover:bg-red-50 hover:text-red-600"
                    aria-label="Remove discussion point"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
                <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
                  <div className="lg:col-span-12">
                    {pointIndex === 0 ? (
                      <FieldLabel>Points To Discuss</FieldLabel>
                    ) : null}
                    <BulletTextarea
                      value={p.discussion}
                      onChange={(v) => updatePoint(p.id, { discussion: v })}
                      placeholder={
                        pointIndex === 0
                          ? "Enter Discussion"
                          : "Add another discussion point"
                      }
                      rows={pointIndex === 0 ? 6 : 5}
                      className={`${inputClass} min-h-[100px] resize-y font-sans leading-relaxed`}
                    />
                  </div>
                  <div className="lg:col-span-4">
                    <span className="mb-2 block text-xs font-medium text-gray-600">
                      Responsible Person Type
                    </span>
                    <div className="flex flex-wrap gap-4">
                      <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-800">
                        <input
                          type="radio"
                          name={`rt-${p.id}`}
                          className="h-4 w-4 accent-primary"
                          checked={p.responsibleType === "internal"}
                          onChange={() =>
                            updatePoint(p.id, {
                              responsibleType: "internal",
                              responsibleRole: "",
                            })
                          }
                        />
                        Internal
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-800">
                        <input
                          type="radio"
                          name={`rt-${p.id}`}
                          className="h-4 w-4 accent-primary"
                          checked={p.responsibleType === "external"}
                          onChange={() => updatePoint(p.id, { responsibleType: "external" })}
                        />
                        External
                      </label>
                    </div>
                  </div>
                  <div className={p.responsibleType === "external" ? "lg:col-span-3" : "lg:col-span-4"}>
                    <FieldLabel>Responsible Person</FieldLabel>
                    {p.responsibleType === "internal" ? (
                      <select
                        className={selectClass}
                        disabled={vendorsLoading}
                        value={p.responsiblePerson}
                        onChange={(e) =>
                          updatePoint(p.id, { responsiblePerson: e.target.value })
                        }
                      >
                        <option value="">{vendorSelectPlaceholder}</option>
                        {vendorOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        className={inputClass}
                        placeholder="Enter name"
                        value={p.responsiblePerson}
                        onChange={(e) =>
                          updatePoint(p.id, { responsiblePerson: e.target.value })
                        }
                      />
                    )}
                  </div>
                  {p.responsibleType === "external" ? (
                    <div className="lg:col-span-3">
                      <FieldLabel>Role</FieldLabel>
                      <input
                        className={inputClass}
                        placeholder="Enter Role"
                        value={p.responsibleRole ?? ""}
                        onChange={(e) =>
                          updatePoint(p.id, { responsibleRole: e.target.value })
                        }
                      />
                    </div>
                  ) : null}
                  <div className="flex flex-col gap-3 lg:col-span-4 lg:flex-row lg:items-end">
                    <label className="flex cursor-pointer items-center gap-2 pb-2 text-sm text-gray-800">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-gray-300 accent-primary"
                        checked={p.continual}
                        onChange={(e) => updatePoint(p.id, { continual: e.target.checked })}
                      />
                      Continual/In Progress
                    </label>
                    <div className="flex-1">
                      <FieldLabel>Target Date</FieldLabel>
                      <input
                        type="date"
                        className={inputClass}
                        value={p.targetDate}
                        onChange={(e) => updatePoint(p.id, { targetDate: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="lg:col-span-4">
                    <FieldLabel>Tag</FieldLabel>
                    <select
                      className={selectClass}
                      value={p.tag}
                      onChange={(e) => updatePoint(p.id, { tag: e.target.value })}
                    >
                      <option value="">Select Tag</option>
                      {TAG_OPTIONS.filter(Boolean).map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setPoints((prev) => [...prev, emptyDiscussionPoint()])}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>
        </SectionShell>

        <SectionShell icon={Users} title="Attendees">
          <div className="space-y-4">
            {attendees.map((a) => (
              <div
                key={a.id}
                className={`relative rounded-lg border border-gray-200 bg-gray-50/50 p-4 ${attendees.length > 1 ? "pr-12" : ""
                  }`}
              >
                {attendees.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeAttendee(a.id)}
                    className="absolute right-3 top-3 rounded-md p-1.5 text-gray-500 transition-colors hover:bg-red-50 hover:text-red-600"
                    aria-label="Remove attendee"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
                <div className="mb-3">
                  <span className="mb-2 block text-xs font-medium text-gray-600">
                    Attendee Type
                  </span>
                  <div className="flex flex-wrap gap-4">
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-800">
                      <input
                        type="radio"
                        name={`at-${a.id}`}
                        className="h-4 w-4 accent-primary"
                        checked={a.attendeeType === "internal"}
                        onChange={() => updateAttendee(a.id, { attendeeType: "internal" })}
                      />
                      Internal
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-800">
                      <input
                        type="radio"
                        name={`at-${a.id}`}
                        className="h-4 w-4 accent-primary"
                        checked={a.attendeeType === "external"}
                        onChange={() => updateAttendee(a.id, { attendeeType: "external" })}
                      />
                      External
                    </label>
                  </div>
                </div>
                {a.attendeeType === "internal" ? (
                  <div className="max-w-md">
                    <FieldLabel>Name</FieldLabel>
                    <select
                      className={selectClass}
                      disabled={vendorsLoading}
                      value={a.internalName}
                      onChange={(e) => updateAttendee(a.id, { internalName: e.target.value })}
                    >
                      <option value="">{vendorSelectPlaceholder}</option>
                      {vendorOptions.map((opt) => (
                        <option key={`${a.id}-${opt.value}`} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <FieldLabel>Name</FieldLabel>
                      <input
                        className={inputClass}
                        placeholder="Enter Name"
                        value={a.externalName}
                        onChange={(e) =>
                          updateAttendee(a.id, { externalName: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <FieldLabel>Organization</FieldLabel>
                      <input
                        className={inputClass}
                        placeholder="Enter Organization"
                        value={a.organization}
                        onChange={(e) =>
                          updateAttendee(a.id, { organization: e.target.value })
                        }
                      />
                    </div>
                    <div>
                      <FieldLabel>Role</FieldLabel>
                      <input
                        className={inputClass}
                        placeholder="Enter Role"
                        value={a.role}
                        onChange={(e) => updateAttendee(a.id, { role: e.target.value })}
                      />
                    </div>
                    <div>
                      <FieldLabel>Email</FieldLabel>
                      <input
                        type="email"
                        className={inputClass}
                        placeholder="Enter Email"
                        value={a.email}
                        onChange={(e) => updateAttendee(a.id, { email: e.target.value })}
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() => setAttendees((prev) => [...prev, emptyAttendee()])}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              Add Attendee
            </button>
          </div>
        </SectionShell>

        <SectionShell icon={Paperclip} title="Attachment">
          <div className="rounded-lg border border-gray-200 bg-gray-50/50 p-4">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={onFilesPicked}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
            >
              <Plus className="h-4 w-4" />
              Attach file
            </button>
            {attachmentItems.length > 0 ? (
              <ul className="mt-3 space-y-1 text-xs text-gray-600">
                {attachmentItems.map((f, i) => (
                  <li
                    key={f.id}
                    className="flex items-center justify-between gap-2 rounded-md border border-gray-100 bg-white px-2 py-1.5"
                  >
                    <span className="min-w-0 truncate">
                      {f.name}
                      {f.size != null ? ` (${Math.round(f.size / 1024)} KB)` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeAttachmentAt(i)}
                      className="shrink-0 rounded p-1 text-gray-500 hover:bg-red-50 hover:text-red-600"
                      aria-label={`Remove ${f.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </SectionShell>
      </div>

      <div className="mt-8 flex flex-wrap justify-end gap-3 border-t border-gray-200 pt-6">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          <Save className="h-4 w-4" />
          Save MOM
        </button>
      </div>
    </div>
  );
}
