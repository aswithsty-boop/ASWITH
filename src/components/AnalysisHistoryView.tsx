import { GitBranch, History, ShieldCheck } from 'lucide-react';
import type { AnalysisRecord, AuditLogRecord, ProjectRecord } from '../types/legal.ts';

interface AnalysisHistoryViewProps {
  analyses: AnalysisRecord[];
  projects: ProjectRecord[];
  auditLogs: AuditLogRecord[];
  activeAnalysisId: number | null;
  onSelectAnalysis: (analysis: AnalysisRecord) => void;
  onNavigate: (tab: string) => void;
}

export function AnalysisHistoryView({
  analyses,
  projects,
  auditLogs,
  activeAnalysisId,
  onSelectAnalysis,
  onNavigate,
}: AnalysisHistoryViewProps) {
  return (
    <div className="space-y-8">
      <div className="border-b border-white/10 pb-5">
        <h1 className="text-2xl font-semibold text-[#F8F9FF]">Analysis History & Audit Trail</h1>
        <p className="text-sm text-[#DCD5FF]/70">
          Immutable version history across initial product reviews and simulated regulatory amendment re-evaluations.
        </p>
      </div>

      {/* Versioned Analyses Table */}
      <div className="rounded-xl border border-white/10 bg-[#171A2B] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex items-center gap-2">
          <History className="h-4 w-4 text-[#72D5FF]" />
          <h2 className="text-sm font-semibold text-[#F8F9FF]">Versioned Analysis Snapshots</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 bg-[#101426]/60 text-xs font-medium text-[#DCD5FF]/70">
                <th className="py-3 px-4">ID & Version</th>
                <th className="py-3 px-4">Project / Product</th>
                <th className="py-3 px-4">Trigger</th>
                <th className="py-3 px-4">Conflicts</th>
                <th className="py-3 px-4">Verified Claims</th>
                <th className="py-3 px-4">Risk Level</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8 text-xs">
              {analyses.map((item) => {
                const proj = projects.find((p) => p.id === item.projectId);
                const isSelected = activeAnalysisId === item.id;
                const verifiedCount = item.claims.filter(
                  (c) => c.verificationStatus !== 'UNVERIFIED',
                ).length;

                return (
                  <tr
                    key={item.id}
                    className={isSelected ? 'bg-[#8875FF]/10' : 'hover:bg-white/[0.02]'}
                  >
                    <td className="py-3.5 px-4 font-mono whitespace-nowrap tabular-nums">
                      <span className="text-[#F8F9FF]">#{item.id}</span>
                      <span className="mx-1.5 text-[#DCD5FF]/40">·</span>
                      <span className="text-[#8875FF]">v{item.versionNumber}.0</span>
                      {item.parentAnalysisId && (
                        <div className="text-[11px] text-[#DCD5FF]/50 flex items-center gap-1 mt-0.5">
                          <GitBranch className="h-3 w-3" />
                          <span>Forked from #{item.parentAnalysisId}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#F8F9FF]">
                        {proj?.productName || `Project #${item.projectId}`}
                      </div>
                      <div className="text-[#DCD5FF]/55">{item.triggerSummary}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {item.isSimulatedAmendment ? (
                        <span className="text-[#F5B942]">Simulated Amendment</span>
                      ) : item.isDemo ? (
                        <span className="text-[#72D5FF]">Demo Baseline</span>
                      ) : (
                        <span className="text-[#43C99A]">Live Analysis</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[#F8F9FF]">
                      {item.conflicts.length}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[#43C99A]">
                      {verifiedCount}/{item.claims.length}
                    </td>
                    <td className="py-3.5 px-4 uppercase font-medium">
                      <span
                        className={
                          item.overallRiskLevel === 'critical'
                            ? 'text-[#F16D78]'
                            : item.overallRiskLevel === 'high'
                              ? 'text-[#F5B942]'
                              : 'text-[#43C99A]'
                        }
                      >
                        {item.overallRiskLevel}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectAnalysis(item);
                          onNavigate('conflict-matrix');
                        }}
                        className="rounded-md border border-white/12 px-3 py-1 text-xs font-medium text-[#F8F9FF] hover:border-[#8875FF]"
                      >
                        Load Version
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Governance Audit Log */}
      <div className="rounded-xl border border-white/10 bg-[#171A2B] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#43C99A]" />
          <h2 className="text-sm font-semibold text-[#F8F9FF]">Workspace Governance Audit Log</h2>
        </div>

        {auditLogs.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#DCD5FF]/60">
            Sign in with Google and run analyses, statute uploads, or amendment simulations to record persistent Cloud SQL audit entries.
          </div>
        ) : (
          <div className="divide-y divide-white/8">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[#72D5FF]">{log.action}</span>
                  <span className="text-[#DCD5FF]/60">
                    {log.resourceType} #{log.resourceId}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[#DCD5FF]/55 font-mono tabular-nums">
                  <span>{log.actorEmail}</span>
                  <span>{new Date(log.createdAt).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
