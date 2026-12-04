import { ArrowRight, CheckCircle2, FileWarning, GitCompare, Layers, Scale, ShieldAlert } from 'lucide-react';
import type {
  AmendmentRecord,
  AnalysisRecord,
  ProjectRecord,
  StatuteDocumentRecord,
} from '../types/legal.ts';

interface OverviewDashboardProps {
  analyses: AnalysisRecord[];
  projects: ProjectRecord[];
  statutes: StatuteDocumentRecord[];
  amendments: AmendmentRecord[];
  activeAnalysis: AnalysisRecord | null;
  onSelectAnalysis: (analysis: AnalysisRecord) => void;
  onNavigate: (tab: string) => void;
  isDemoMode: boolean;
}

export function OverviewDashboard({
  analyses,
  projects,
  statutes,
  amendments,
  activeAnalysis,
  onSelectAnalysis,
  onNavigate,
  isDemoMode,
}: OverviewDashboardProps) {
  const totalAnalyses = analyses.length;
  const totalVerifiedRefs = analyses.reduce(
    (sum, a) => sum + a.claims.filter((c) => c.verificationStatus !== 'UNVERIFIED').length,
    0,
  );
  const totalConflicts = analyses.reduce((sum, a) => sum + a.conflicts.length, 0);
  const pendingVerification = analyses.reduce(
    (sum, a) => sum + a.unverifiedIssues.length + a.claims.filter((c) => c.verificationStatus === 'UNVERIFIED').length,
    0,
  );
  const archRecs = analyses.reduce(
    (sum, a) => sum + (a.architectures?.proposed?.nodes?.length || 0),
    0,
  );

  // Risk distribution across active conflicts & analyses
  const riskCounts = {
    critical: analyses.filter((a) => a.overallRiskLevel === 'critical').length,
    high: analyses.filter((a) => a.overallRiskLevel === 'high').length,
    moderate: analyses.filter((a) => a.overallRiskLevel === 'moderate').length,
    low: analyses.filter((a) => a.overallRiskLevel === 'low').length,
  };
  const totalRiskItems = Math.max(1, riskCounts.critical + riskCounts.high + riskCounts.moderate + riskCounts.low);

  const metrics = [
    {
      label: 'Total Regulatory Analyses',
      value: totalAnalyses,
      sub: isDemoMode ? 'Simulated demo baseline' : 'Persistent Cloud SQL records',
      icon: Scale,
      color: 'text-[#8875FF]',
    },
    {
      label: 'Verified Statutory References',
      value: totalVerifiedRefs,
      sub: '100% verbatim corpus matched',
      icon: CheckCircle2,
      color: 'text-[#43C99A]',
    },
    {
      label: 'Detected Legal Conflicts',
      value: totalConflicts,
      sub: 'Across cross-border & retention flows',
      icon: ShieldAlert,
      color: 'text-[#F16D78]',
    },
    {
      label: 'Pending Verification Items',
      value: pendingVerification,
      sub: 'Quarantined by Agent 08',
      icon: FileWarning,
      color: 'text-[#F5B942]',
    },
    {
      label: 'Architecture Controls',
      value: archRecs,
      sub: 'Traceable node components',
      icon: Layers,
      color: 'text-[#72D5FF]',
    },
    {
      label: 'Simulated Amendments',
      value: amendments.length,
      sub: 'Active change-impact tracks',
      icon: GitCompare,
      color: 'text-[#DCD5FF]',
    },
  ];

  const activeFrameworks = statutes.filter((s) => !s.isSuperseded);

  return (
    <div className="space-y-8">
      {/* Editorial Hero Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-white/10 pb-6">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-xs text-[#DCD5FF]/70">
            <span>Legal-Engineering Command Center</span>
            <span aria-hidden="true">·</span>
            <span className={isDemoMode ? 'text-[#F5B942]' : 'text-[#43C99A]'}>
              {isDemoMode ? 'Simulated Demo Workspace Active' : 'Live Enterprise Workspace'}
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-[#F8F9FF] text-balance">
            Understand the Law. Detect the Conflict. Engineer the Solution.
          </h1>
          <p className="text-sm text-[#DCD5FF]/75 leading-relaxed">
            Every statutory claim is anchored verbatim to your regulatory corpus, evaluated by 8 specialized legal-engineering agents, and protected against mandatory-rights erosion.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('new-analysis')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#8875FF] px-4 py-2.5 text-sm font-medium text-[#F8F9FF] hover:bg-[#7661FF] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Start New Analysis</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('amendment-simulator')}
            className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#171A2B] px-4 py-2.5 text-sm font-medium text-[#DCD5FF] hover:border-[#8875FF]/50 hover:text-[#F8F9FF] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Simulate Amendment</span>
          </button>
        </div>
      </div>

      {/* 6-Metric KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <div
              key={m.label}
              className="rounded-xl border border-white/10 bg-[#171A2B] p-5 flex items-start justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="text-xs font-medium text-[#DCD5FF]/70">{m.label}</div>
                <div className="text-3xl font-semibold font-mono tabular-nums text-[#F8F9FF]">
                  {m.value}
                </div>
                <div className="text-xs text-[#DCD5FF]/55">{m.sub}</div>
              </div>
              <Icon className={`h-5 w-5 shrink-0 ${m.color}`} />
            </div>
          );
        })}
      </div>

      {/* Risk Distribution + Framework Coverage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Regulatory Risk Distribution */}
        <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#171A2B] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#F8F9FF]">Regulatory Risk Distribution</h2>
              <p className="text-xs text-[#DCD5FF]/65">
                {isDemoMode ? 'Simulated baseline across active projects' : 'Live risk profile across analyses'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('conflict-matrix')}
              className="text-xs font-medium text-[#72D5FF] hover:underline whitespace-nowrap shrink-0"
            >
              Inspect Matrix
            </button>
          </div>

          <div className="space-y-3.5 pt-2">
            {[
              { label: 'Critical Risk', count: riskCounts.critical, color: 'bg-[#F16D78]', text: 'text-[#F16D78]' },
              { label: 'High Risk', count: riskCounts.high, color: 'bg-[#F5B942]', text: 'text-[#F5B942]' },
              { label: 'Moderate Risk', count: riskCounts.moderate, color: 'bg-[#8875FF]', text: 'text-[#8875FF]' },
              { label: 'Low Residual Risk', count: riskCounts.low, color: 'bg-[#43C99A]', text: 'text-[#43C99A]' },
            ].map((bar) => {
              const pct = Math.round((bar.count / totalRiskItems) * 100);
              return (
                <div key={bar.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-medium ${bar.text}`}>{bar.label}</span>
                    <span className="font-mono tabular-nums text-[#DCD5FF]/80">
                      {bar.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-sm bg-[#101426] overflow-hidden">
                    <div className={`h-full ${bar.color}`} style={{ width: `${Math.max(pct, bar.count > 0 ? 8 : 0)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          {activeAnalysis && (
            <div className="border-t border-white/10 pt-4 space-y-2">
              <div className="text-xs font-medium text-[#DCD5FF]/70">Active Specification Focus</div>
              <p className="text-xs leading-relaxed text-[#DCD5FF]/85 line-clamp-3">
                {activeAnalysis.executiveSummary}
              </p>
            </div>
          )}
        </div>

        {/* Regulatory Framework Coverage */}
        <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#171A2B] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#F8F9FF]">Regulatory Corpus Coverage</h2>
              <p className="text-xs text-[#DCD5FF]/65">
                Indexed source statutes with verbatim provision boundaries
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('regulatory-library')}
              className="text-xs font-medium text-[#72D5FF] hover:underline whitespace-nowrap shrink-0"
            >
              Open Library
            </button>
          </div>

          <div className="divide-y divide-white/8">
            {activeFrameworks.slice(0, 5).map((doc) => {
              const appMatch = activeAnalysis?.applicabilityAssessments.find(
                (a) => a.frameworkCode === doc.frameworkCode,
              );
              return (
                <div key={doc.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-medium text-[#F8F9FF] truncate">
                      <span>{doc.frameworkName}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-[#DCD5FF]/60">
                      <span className="font-mono">{doc.frameworkCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{doc.jurisdiction}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{doc.provisions?.length || 0} indexed provisions</span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    {appMatch ? (
                      <span
                        className={`text-xs font-medium ${
                          appMatch.applies === 'Applies'
                            ? 'text-[#43C99A]'
                            : appMatch.applies === 'Conditionally Applies'
                              ? 'text-[#F5B942]'
                              : 'text-[#DCD5FF]/55'
                        }`}
                      >
                        {appMatch.applies}
                      </span>
                    ) : (
                      <span className="text-xs text-[#DCD5FF]/55">Indexed</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Analysis Timeline & Amendment Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#171A2B] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#F8F9FF]">Recent Analysis Timeline & Active Projects</h2>
            <button
              type="button"
              onClick={() => onNavigate('analysis-history')}
              className="text-xs font-medium text-[#72D5FF] hover:underline whitespace-nowrap shrink-0"
            >
              View All Versions
            </button>
          </div>
          <div className="divide-y divide-white/8">
            {analyses.slice(0, 4).map((item) => {
              const proj = projects.find((p) => p.id === item.projectId);
              return (
                <div
                  key={item.id}
                  className="py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.02] -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[#F8F9FF] truncate">
                        {proj?.productName || `Analysis #${item.id}`}
                      </span>
                      <span className="font-mono text-xs text-[#8875FF]">v{item.versionNumber}.0</span>
                      {item.isDemo && (
                        <span className="text-xs text-[#F5B942]">Simulated Demo</span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#DCD5FF]/60 tabular-nums">
                      <span>{item.conflicts.length} conflicts</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.claims.length} citations</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          item.overallRiskLevel === 'critical'
                            ? 'text-[#F16D78]'
                            : item.overallRiskLevel === 'high'
                              ? 'text-[#F5B942]'
                              : 'text-[#43C99A]'
                        }
                      >
                        Risk: {item.overallRiskLevel}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectAnalysis(item);
                      onNavigate('conflict-matrix');
                    }}
                    className="rounded-lg border border-white/12 px-3 py-1.5 text-xs font-medium text-[#F8F9FF] hover:border-[#8875FF] whitespace-nowrap shrink-0"
                  >
                    Open Report
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#171A2B] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#F8F9FF]">Latest Regulatory Amendment Activity</h2>
            <button
              type="button"
              onClick={() => onNavigate('amendment-simulator')}
              className="text-xs font-medium text-[#72D5FF] hover:underline whitespace-nowrap shrink-0"
            >
              Open Simulator
            </button>
          </div>
          {amendments.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm text-[#DCD5FF]/70">No simulated amendments recorded yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('amendment-simulator')}
                className="text-xs font-medium text-[#8875FF] hover:underline"
              >
                Inject a simulated regulatory amendment
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/8">
              {amendments.slice(0, 3).map((am) => (
                <div key={am.id} className="py-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-medium text-[#72D5FF]">
                      {am.frameworkCode} · {am.targetProvision}
                    </span>
                    <span className="text-[#F5B942]">Simulated Amendment</span>
                  </div>
                  <p className="text-xs text-[#DCD5FF]/85 line-clamp-2">
                    {am.impactReport.plainLanguageSummary}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-[#DCD5FF]/60 tabular-nums">
                    <span>Effective: {am.effectiveDate}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Risk: {am.impactReport.previousRiskLevel} to {am.impactReport.recalculatedRiskLevel}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
