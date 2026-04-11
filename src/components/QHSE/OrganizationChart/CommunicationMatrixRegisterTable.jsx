import { capitalCase } from "change-case";
import { ClipboardList } from "lucide-react";
// import { capitalCase } from "../../Transmittal/stringCase";

export default function CommunicationMatrixRegisterTable({
  projectOptions = [],
  projectId = "",
  rows = [],
  loading = false,
  onProjectChange,
}) {
  return (
    <div className="bg-card rounded-xl border border-border shadow-sm overflow-hidden mb-8">
      <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-border">
        <div className="flex items-center gap-2 mb-1">
          <ClipboardList className="w-5 h-5 text-primary shrink-0" />
          <h2 className="text-base sm:text-lg font-semibold text-foreground">
            Communication Matrix
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Derived from active vendors and their communication contacts.
        </p>
      </div>

      <div className="px-4 sm:px-6 py-3 border-b border-border">
        <div className="max-w-sm">
          <label className="block text-xs font-semibold text-primary mb-1.5">
            {capitalCase("project")}
          </label>
          <select
            className="w-full h-10 text-sm rounded-lg border border-primary/40 bg-background px-3 text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
            value={projectId}
            onChange={(e) => onProjectChange?.(e.target.value)}
          >
            <option value="">Select Project</option>
            {projectOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              {["SR. NO", "PROJECT ACTIVITIES", "TO", "CARBON COPY (CC)"].map((h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-left text-xs font-bold text-primary uppercase tracking-wider whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                  Loading communication matrix...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                  No active vendors/contacts found for this project.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.sr_no} className="border-b border-border last:border-b-0 hover:bg-content-bg/50 transition-colors align-top">
                  <td className="px-4 py-3 text-muted-foreground tabular-nums">{row.sr_no}</td>
                  <td className="px-4 py-3 text-foreground">{row.project_activity || "—"}</td>
                  <td className="px-4 py-3 text-foreground">
                    <div className="leading-relaxed">
                      <div className="font-medium">{row?.to?.name || "—"}</div>
                      {row?.to?.email ? <div className="text-xs text-muted-foreground">{row.to.email}</div> : null}
                      {row?.to?.phone ? <div className="text-xs text-muted-foreground">{row.to.phone}</div> : null}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-foreground">
                    {Array.isArray(row.cc) && row.cc.length > 0 ? (
                      <div className="space-y-2">
                        {row.cc.map((c, idx) => (
                          <div key={`${row.sr_no}-${idx}`} className="leading-relaxed">
                            <div className="font-medium">{c.name || "—"}</div>
                            {c.email ? <div className="text-xs text-muted-foreground">{c.email}</div> : null}
                            {c.phone ? <div className="text-xs text-muted-foreground">{c.phone}</div> : null}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

