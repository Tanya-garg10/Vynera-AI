import { Download } from 'lucide-react';
import { AuditEntry } from '../types/vynera';

interface AuditLogsPageProps {
  auditLogs: AuditEntry[];
  searchQuery: string;
  onOpenWorkflow: (workflowId: string) => void;
}

export function AuditLogsPage({
  auditLogs,
  searchQuery,
  onOpenWorkflow,
}: AuditLogsPageProps) {
  const filtered = auditLogs.filter((entry) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      entry.actor.toLowerCase().includes(q) ||
      entry.action.toLowerCase().includes(q) ||
      entry.details.toLowerCase().includes(q) ||
      (entry.workflowId?.toLowerCase().includes(q) ?? false)
    );
  });

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vynera-audit-logs-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            Immutable Activity & Audit Trail ({filtered.length})
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Every extraction, semantic match, rule evaluation, human approval, and reply dispatch is logged chronologically.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-white/[0.06] hover:bg-white/[0.1] text-slate-100 border border-white/[0.08] whitespace-nowrap"
        >
          <Download className="w-4 h-4 text-cyan-400" />
          <span>Export JSON</span>
        </button>
      </div>

      <section className="rounded-xl bg-[#0B101E] border border-white/[0.08] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs text-slate-400">
                <th className="py-3 px-4 font-medium">Timestamp</th>
                <th className="py-3 px-4 font-medium">Actor</th>
                <th className="py-3 px-4 font-medium">Event</th>
                <th className="py-3 px-4 font-medium">Workflow</th>
                <th className="py-3 px-4 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {filtered.map((entry) => (
                <tr key={entry.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 px-4 font-mono text-xs text-slate-400 whitespace-nowrap tabular-nums">
                    {entry.timestamp.replace('T', ' ').slice(0, 19)}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-200 whitespace-nowrap">
                    {entry.actor}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-cyan-300 whitespace-nowrap">
                    {entry.action}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs">
                    {entry.workflowId ? (
                      <button
                        type="button"
                        onClick={() => onOpenWorkflow(entry.workflowId!)}
                        className="text-violet-400 hover:text-violet-300 underline"
                      >
                        {entry.workflowId}
                      </button>
                    ) : (
                      <span className="text-slate-500">—</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-300">
                    {entry.details}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
