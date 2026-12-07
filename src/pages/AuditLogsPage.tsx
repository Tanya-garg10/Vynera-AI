import { Activity, Bot, Download, Search, ShieldCheck, User } from 'lucide-react';
import { useState } from 'react';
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
  const [actorFilter, setActorFilter] = useState<'all' | 'ai' | 'human'>('all');
  const [localSearch, setLocalSearch] = useState('');

  const combinedQuery = (localSearch || searchQuery).trim().toLowerCase();

  const filtered = auditLogs.filter((entry) => {
    const isAi =
      entry.actor.toLowerCase().includes('vynera') ||
      entry.actor.toLowerCase().includes('semantic') ||
      entry.actor.toLowerCase().includes('system');
    if (actorFilter === 'ai' && !isAi) return false;
    if (actorFilter === 'human' && isAi) return false;

    if (!combinedQuery) return true;
    return (
      entry.actor.toLowerCase().includes(combinedQuery) ||
      entry.action.toLowerCase().includes(combinedQuery) ||
      entry.details.toLowerCase().includes(combinedQuery) ||
      (entry.workflowId?.toLowerCase().includes(combinedQuery) ?? false)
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
      {/* Header */}
      <section className="vynera-surface rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#f5f0e6]">
            Chronological Activity & Audit Timeline ({filtered.length})
          </h2>
          <p className="text-xs text-[#9a958a] mt-0.5">
            Immutable record of multimodal extractions, semantic matches, rule checks, human approvals, and reply dispatches.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#8a9a7a] absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Filter actor, event, WF ID..."
              className="pl-8 pr-3 py-2 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.09)] text-xs text-[#f5f0e6] placeholder:text-[#6a6560] focus:outline-none focus:border-[#c4f000]/45"
            />
          </div>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium bg-[#050a08] hover:bg-[#111915] text-[#f5f0e6] border border-[rgba(245,240,230,0.12)] whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#c4f000]" />
            <span>Export JSON</span>
          </button>
        </div>
      </section>

      {/* Actor Filter */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all', label: 'All Events' },
            { id: 'ai', label: 'Agent & Engine Actions' },
            { id: 'human', label: 'Human Decisions' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActorFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              actorFilter === tab.id
                ? 'bg-[#c4f000] text-[#050a08] font-semibold'
                : 'bg-[#0b120e] text-[#9a958a] border border-[rgba(245,240,230,0.08)] hover:text-[#f5f0e6]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Chronological Timeline */}
      <section className="vynera-surface rounded-2xl p-6">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#9a958a]">
            No audit events match your filter criteria.
          </div>
        ) : (
          <div className="space-y-4 border-l border-[rgba(245,240,230,0.12)] ml-3 pl-6">
            {filtered.map((entry) => {
              const isHuman = entry.action.startsWith('HUMAN_') || entry.actor.includes('Director') || entry.actor.includes('Admin');
              return (
                <div
                  key={entry.id}
                  className="relative p-4 rounded-xl bg-[#050a08] border border-[rgba(245,240,230,0.07)] space-y-1.5"
                >
                  <span
                    className={`absolute -left-[31px] top-5 w-3 h-3 rounded-full border-2 border-[#050a08] ${
                      isHuman ? 'bg-[#c4f000]' : 'bg-[#8a9a7a]'
                    }`}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      {isHuman ? (
                        <User className="w-3.5 h-3.5 text-[#c4f000]" />
                      ) : entry.action.includes('SEMANTIC') ? (
                        <Activity className="w-3.5 h-3.5 text-[#8a9a7a]" />
                      ) : (
                        <Bot className="w-3.5 h-3.5 text-[#8a9a7a]" />
                      )}
                      <span className="text-xs font-semibold text-[#f5f0e6]">{entry.actor}</span>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[rgba(245,240,230,0.05)] text-[#c4f000]">
                        {entry.action}
                      </span>
                      {entry.workflowId && (
                        <button
                          type="button"
                          onClick={() => onOpenWorkflow(entry.workflowId!)}
                          className="font-mono text-[11px] text-[#d4cfcc] hover:text-[#c4f000] underline"
                        >
                          {entry.workflowId}
                        </button>
                      )}
                    </div>

                    <span className="font-mono text-[11px] text-[#6a6560] tabular-nums">
                      {entry.timestamp.replace('T', ' ').slice(0, 19)}
                    </span>
                  </div>

                  <p className="text-xs text-[#9a958a] leading-relaxed">{entry.details}</p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="flex items-center gap-2 text-[11px] text-[#8a9a7a]">
        <ShieldCheck className="w-3.5 h-3.5 text-[#c4f000]" />
        <span>Audit entries are appended automatically by the backend on every state transition.</span>
      </div>
    </div>
  );
}
