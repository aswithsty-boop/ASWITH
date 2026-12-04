import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, ExternalLink, Lightbulb, Search, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import type { AnalysisRecord, ConflictClassification, ConflictMatrixRow, VerifiedClaim } from '../types/legal.ts';

interface ConflictMatrixViewProps {
  analysis: AnalysisRecord | null;
  onOpenCitation: (claim: VerifiedClaim) => void;
  onExplain: (title: string, legalText: string, precomputed?: string) => void;
}

const CLASSIFICATIONS: Array<'ALL' | ConflictClassification> = [
  'ALL',
  'Direct statutory conflict',
  'Conditional conflict',
  'Apparent conflict',
  'Technical incompatibility',
  'Unresolved interpretation',
];

function highlightPhrase(text: string, phrase: string) {
  if (!phrase || phrase.trim().length < 4) return <span>{text}</span>;
  const idx = text.toLowerCase().indexOf(phrase.toLowerCase());
  if (idx === -1) return <span>{text}</span>;
  return (
    <>
      <span>{text.slice(0, idx)}</span>
      <mark className="rounded bg-[#F16D78]/30 px-1 py-0.5 text-[#F8F9FF] font-semibold">
        {text.slice(idx, idx + phrase.length)}
      </mark>
      <span>{text.slice(idx + phrase.length)}</span>
    </>
  );
}

export function ConflictMatrixView({
  analysis,
  onOpenCitation,
  onExplain,
}: ConflictMatrixViewProps) {
  const [search, setSearch] = useState('');
  const [classificationFilter, setClassificationFilter] = useState<'ALL' | ConflictClassification>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(
    analysis?.conflicts[0]?.conflictId ?? null,
  );

  if (!analysis) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#171A2B] p-12 text-center">
        <p className="text-sm text-[#DCD5FF]/70">
          Select or run a regulatory analysis to inspect its Formal Legal Conflict Matrix.
        </p>
      </div>
    );
  }

  const filteredConflicts = analysis.conflicts.filter((c) => {
    if (classificationFilter !== 'ALL' && c.classification !== classificationFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      c.conflictId.toLowerCase().includes(q) ||
      c.frameworkA.toLowerCase().includes(q) ||
      c.frameworkB.toLowerCase().includes(q) ||
      c.natureOfConflict.toLowerCase().includes(q) ||
      c.productRequirementAffected.toLowerCase().includes(q)
    );
  });

  const findClaim = (claimId: string): VerifiedClaim | undefined =>
    analysis.claims.find((cl) => cl.claimId === claimId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#DCD5FF]/65">
            <span>Version v{analysis.versionNumber}.0</span>
            <span aria-hidden="true">·</span>
            <span>{analysis.conflicts.length} detected conflicts</span>
            <span aria-hidden="true">·</span>
            <span>Zero-Fabrication Verified Matrix</span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold text-[#F8F9FF]">Formal Legal Conflict Matrix</h1>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#DCD5FF]/65">
            {analysis.unverifiedIssues.length} blocked unverified assertion(s)
          </span>
        </div>
      </div>

      {/* Applicability Summary Strip */}
      <div className="rounded-xl border border-white/10 bg-[#171A2B] p-4">
        <div className="text-xs font-medium text-[#DCD5FF]/70 mb-3">
          Evidence-Based Framework Applicability
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {analysis.applicabilityAssessments.map((app) => (
            <div key={app.frameworkCode} className="rounded-lg border border-white/8 bg-[#101426] p-3 space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-medium text-[#F8F9FF]">{app.frameworkCode}</span>
                <span
                  className={
                    app.applies === 'Applies'
                      ? 'text-[#43C99A]'
                      : app.applies === 'Conditionally Applies'
                        ? 'text-[#F5B942]'
                        : 'text-[#DCD5FF]/50'
                  }
                >
                  {app.applies}
                </span>
              </div>
              <p className="text-xs text-[#DCD5FF]/65 line-clamp-2">{app.rationale}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#DCD5FF]/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter conflicts by ID, framework, section, or product requirement..."
            className="w-full rounded-lg border border-white/12 bg-[#171A2B] pl-10 pr-4 py-2 text-sm text-[#F8F9FF] placeholder:text-[#DCD5FF]/40 focus:border-[#8875FF] focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {CLASSIFICATIONS.map((cls) => (
            <button
              key={cls}
              type="button"
              onClick={() => setClassificationFilter(cls)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                classificationFilter === cls
                  ? 'bg-[#8875FF] text-[#F8F9FF]'
                  : 'border border-white/10 bg-[#171A2B] text-[#DCD5FF]/70 hover:text-[#F8F9FF]'
              }`}
            >
              {cls === 'ALL' ? 'All Types' : cls}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Matrix Table + Expandable Side-by-Side Comparison */}
      <div className="rounded-xl border border-white/10 bg-[#171A2B] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 bg-[#101426]/60 text-xs font-medium text-[#DCD5FF]/70">
                <th className="py-3 px-4 whitespace-nowrap">Conflict ID</th>
                <th className="py-3 px-4 whitespace-nowrap">Framework A & Section</th>
                <th className="py-3 px-4 whitespace-nowrap">Framework B & Section</th>
                <th className="py-3 px-4">Product Requirement Affected</th>
                <th className="py-3 px-4 whitespace-nowrap">Classification</th>
                <th className="py-3 px-4 whitespace-nowrap">Residual Risk</th>
                <th className="py-3 px-4 whitespace-nowrap">Evidence Status</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8 text-sm">
              {filteredConflicts.map((row: ConflictMatrixRow) => {
                const isExpanded = expandedId === row.conflictId;
                return (
                  <>
                    <tr
                      key={row.conflictId}
                      onClick={() => setExpandedId(isExpanded ? null : row.conflictId)}
                      className="cursor-pointer hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono text-xs text-[#72D5FF] whitespace-nowrap tabular-nums">
                        {row.conflictId}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-xs font-medium text-[#F8F9FF]">{row.frameworkA}</div>
                        <div className="font-mono text-xs text-[#DCD5FF]/65">{row.sectionA}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-xs font-medium text-[#F8F9FF]">{row.frameworkB}</div>
                        <div className="font-mono text-xs text-[#DCD5FF]/65">{row.sectionB}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#DCD5FF]/90 max-w-xs">
                        <div className="line-clamp-2">{row.productRequirementAffected}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap text-[#F8F9FF]">
                        {row.classification}
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap font-medium">
                        <span
                          className={
                            row.residualRisk === 'critical'
                              ? 'text-[#F16D78]'
                              : row.residualRisk === 'high'
                                ? 'text-[#F5B942]'
                                : row.residualRisk === 'moderate'
                                  ? 'text-[#8875FF]'
                                  : 'text-[#43C99A]'
                          }
                        >
                          {row.residualRisk.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        {row.verificationStatus === 'VERIFIED' ? (
                          <span className="inline-flex items-center gap-1 text-[#43C99A] font-medium">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            VERIFIED
                          </span>
                        ) : row.verificationStatus === 'UNVERIFIED' ? (
                          <span className="inline-flex items-center gap-1 text-[#F16D78] font-medium">
                            <ShieldAlert className="h-3.5 w-3.5" />
                            UNVERIFIED
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#F5B942] font-medium">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            {row.verificationStatus}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4 inline text-[#8875FF]" />
                        ) : (
                          <ChevronDown className="h-4 w-4 inline text-[#DCD5FF]/60" />
                        )}
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr key={`${row.conflictId}-detail`} className="bg-[#101426]/70">
                        <td colSpan={8} className="p-6 space-y-6">
                          {/* Side-by-Side Verbatim Statutory Wording Comparison */}
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            <div className="rounded-lg border border-white/10 bg-[#171A2B] p-4 space-y-2">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-mono font-medium text-[#72D5FF]">
                                  Provision A: {row.frameworkA} · {row.sectionA}
                                </span>
                                <span className="text-[#DCD5FF]/55">{row.pageA}</span>
                              </div>
                              <blockquote className="font-mono text-xs leading-relaxed text-[#DCD5FF]/90">
                                "{highlightPhrase(row.verbatimProvisionA, row.highlightPhraseA)}"
                              </blockquote>
                              <div className="text-xs text-[#DCD5FF]/50 font-mono">
                                Source: {row.sourceFileA}
                              </div>
                            </div>

                            <div className="rounded-lg border border-white/10 bg-[#171A2B] p-4 space-y-2">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-mono font-medium text-[#8875FF]">
                                  Provision B: {row.frameworkB} · {row.sectionB}
                                </span>
                                <span className="text-[#DCD5FF]/55">{row.pageB}</span>
                              </div>
                              <blockquote className="font-mono text-xs leading-relaxed text-[#DCD5FF]/90">
                                "{highlightPhrase(row.verbatimProvisionB, row.highlightPhraseB)}"
                              </blockquote>
                              <div className="text-xs text-[#DCD5FF]/50 font-mono">
                                Source: {row.sourceFileB}
                              </div>
                            </div>
                          </div>

                          {/* Detailed Legal & Engineering Analysis */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 border-t border-white/8 pt-4">
                            <div className="space-y-1.5">
                              <div className="text-xs font-medium text-[#72D5FF]">
                                Legal Explanation & Nature of Conflict
                              </div>
                              <p className="text-xs leading-relaxed text-[#F8F9FF]/90">
                                {row.legalExplanation}
                              </p>
                            </div>
                            <div className="space-y-1.5">
                              <div className="text-xs font-medium text-[#F5B942]">
                                Technical Implications
                              </div>
                              <p className="text-xs leading-relaxed text-[#DCD5FF]/90">
                                {row.technicalImplications}
                              </p>
                            </div>
                            <div className="space-y-1.5">
                              <div className="text-xs font-medium text-[#43C99A]">
                                Proposed Compliant Workaround
                              </div>
                              <p className="text-xs leading-relaxed text-[#F8F9FF]/90">
                                {row.proposedWorkaround}
                              </p>
                            </div>
                          </div>

                          {/* Clickable Citations & Plain-Language Action */}
                          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs text-[#DCD5FF]/60">Source Citations:</span>
                              {row.claimIds.map((cid) => {
                                const clm = findClaim(cid);
                                if (!clm) return null;
                                return (
                                  <button
                                    key={cid}
                                    type="button"
                                    onClick={() => onOpenCitation(clm)}
                                    className="inline-flex items-center gap-1 rounded-md border border-white/12 bg-[#171A2B] px-2.5 py-1 font-mono text-xs text-[#72D5FF] hover:border-[#8875FF]"
                                  >
                                    <span>{cid}</span>
                                    <ExternalLink className="h-3 w-3" />
                                  </button>
                                );
                              })}
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                onExplain(
                                  `${row.conflictId}: ${row.frameworkA} vs ${row.frameworkB}`,
                                  `${row.natureOfConflict}\n${row.legalExplanation}\nWorkaround: ${row.proposedWorkaround}`,
                                  row.plainLanguageSummary,
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#8875FF]/40 bg-[#8875FF]/12 px-3 py-1.5 text-xs font-medium text-[#F8F9FF] hover:bg-[#8875FF]/25 whitespace-nowrap shrink-0"
                            >
                              <Lightbulb className="h-3.5 w-3.5 text-[#8875FF]" />
                              <span>Explain This to Me</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Agent 08 Quarantined Unverified Assertions */}
      {analysis.unverifiedIssues.length > 0 && (
        <div className="rounded-xl border border-[#F16D78]/35 bg-[#171A2B] p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F16D78]">
            <ShieldAlert className="h-4 w-4" />
            <span>Quarantined by Agent 08 (Independent Validation Agent) — Unverified Assertions</span>
          </div>
          <div className="divide-y divide-white/8">
            {analysis.unverifiedIssues.map((issue) => (
              <div key={issue.issueId} className="py-3 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[#F16D78]">{issue.issueId} · {issue.attemptedCitation}</span>
                  <span className="text-[#DCD5FF]/55">{issue.agentSource}</span>
                </div>
                <p className="text-xs text-[#F8F9FF]">{issue.rejectedAssertion}</p>
                <p className="text-xs text-[#DCD5FF]/70">{issue.rejectionReason} — {issue.requiredAction}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
