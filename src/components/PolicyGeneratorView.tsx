import { AlertTriangle, Download, ExternalLink, FileText, Lightbulb, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { LEGAL_DISCLAIMER, exportPolicyAsDocx, exportPolicyAsPdf } from '../services/reportExporter.ts';
import type { AnalysisRecord, ProjectRecord, VerifiedClaim } from '../types/legal.ts';

interface PolicyGeneratorViewProps {
  analysis: AnalysisRecord | null;
  project?: ProjectRecord;
  onOpenCitation: (claim: VerifiedClaim) => void;
  onExplain: (title: string, legalText: string) => void;
}

export function PolicyGeneratorView({
  analysis,
  project,
  onOpenCitation,
  onExplain,
}: PolicyGeneratorViewProps) {
  const [exportingDocx, setExportingDocx] = useState(false);

  if (!analysis) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#171A2B] p-12 text-center">
        <p className="text-sm text-[#DCD5FF]/70">
          Select or run an analysis to review and export its 19-section Compliance Policy Specification.
        </p>
      </div>
    );
  }

  const findClaim = (claimId: string) => analysis.claims.find((c) => c.claimId === claimId);

  const handleDocx = async () => {
    setExportingDocx(true);
    try {
      await exportPolicyAsDocx(analysis, project);
    } finally {
      setExportingDocx(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Export Actions */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#DCD5FF]/65">
            <span>{project?.productName || `Project #${analysis.projectId}`}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[#72D5FF]">Version v{analysis.versionNumber}.0</span>
            {analysis.isSimulatedAmendment && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#F5B942]">Simulated Amendment Re-Evaluation</span>
              </>
            )}
          </div>
          <h1 className="mt-1 text-2xl font-semibold text-[#F8F9FF]">
            Policy & Architecture Specification
          </h1>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => exportPolicyAsPdf(analysis, project)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#8875FF] px-4 py-2 text-xs font-medium text-[#F8F9FF] hover:bg-[#7661FF] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export PDF</span>
          </button>
          <button
            type="button"
            disabled={exportingDocx}
            onClick={handleDocx}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#171A2B] px-4 py-2 text-xs font-medium text-[#F8F9FF] hover:border-[#8875FF] whitespace-nowrap shrink-0"
          >
            <FileText className="h-3.5 w-3.5 text-[#72D5FF]" />
            <span>{exportingDocx ? 'Building DOCX...' : 'Export DOCX'}</span>
          </button>
        </div>
      </div>

      {/* Mandatory Legal Disclaimer */}
      <div className="rounded-xl border border-[#F5B942]/35 bg-[#F5B942]/8 p-4 flex items-start gap-3">
        <AlertTriangle className="h-4 w-4 text-[#F5B942] shrink-0 mt-0.5" />
        <p className="text-xs leading-relaxed text-[#F8F9FF]/90">{LEGAL_DISCLAIMER}</p>
      </div>

      {/* Table of Contents & 19 Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="lg:col-span-3 rounded-xl border border-white/10 bg-[#171A2B] p-4 h-fit lg:sticky lg:top-6 space-y-2">
          <div className="text-xs font-medium text-[#DCD5FF]/70 pb-2 border-b border-white/8">
            Specification Index (19 Sections)
          </div>
          <nav className="space-y-1 max-h-[65vh] overflow-y-auto pr-1">
            {analysis.policyDocument.map((sec) => (
              <a
                key={sec.sectionNumber}
                href={`#policy-sec-${sec.sectionNumber}`}
                className="block rounded-md px-2.5 py-1.5 text-xs text-[#DCD5FF]/75 hover:bg-white/5 hover:text-[#F8F9FF] truncate"
              >
                <span className="font-mono text-[#72D5FF] mr-1.5 tabular-nums">
                  {String(sec.sectionNumber).padStart(2, '0')}.
                </span>
                {sec.title}
              </a>
            ))}
          </nav>
        </aside>

        <div className="lg:col-span-9 space-y-4">
          {analysis.policyDocument.map((sec) => (
            <section
              key={sec.sectionNumber}
              id={`policy-sec-${sec.sectionNumber}`}
              className="rounded-xl border border-white/10 bg-[#171A2B] p-6 space-y-3"
            >
              <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-3">
                <h2 className="text-base font-semibold text-[#F8F9FF]">
                  <span className="font-mono text-[#8875FF] mr-2 tabular-nums">
                    {String(sec.sectionNumber).padStart(2, '0')}.
                  </span>
                  {sec.title}
                </h2>
                <button
                  type="button"
                  onClick={() => onExplain(`${sec.sectionNumber}. ${sec.title}`, sec.content)}
                  className="inline-flex items-center gap-1 text-xs text-[#DCD5FF]/70 hover:text-[#F8F9FF] whitespace-nowrap shrink-0"
                >
                  <Lightbulb className="h-3.5 w-3.5 text-[#8875FF]" />
                  <span>Explain This to Me</span>
                </button>
              </div>

              <p className="text-sm leading-relaxed text-[#DCD5FF]/90 whitespace-pre-line">
                {sec.content}
              </p>

              {sec.citations.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <span className="text-xs text-[#DCD5FF]/55">Grounded Citations:</span>
                  {sec.citations.map((cid) => {
                    const clm = findClaim(cid);
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => clm && onOpenCitation(clm)}
                        disabled={!clm}
                        className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#101426] px-2 py-0.5 font-mono text-xs text-[#72D5FF] hover:border-[#8875FF]"
                      >
                        <span>{cid}</span>
                        {clm && <ExternalLink className="h-3 w-3" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          ))}

          {/* Unverified Issues Section */}
          {analysis.unverifiedIssues.length > 0 && (
            <div className="rounded-xl border border-[#F16D78]/35 bg-[#171A2B] p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#F16D78]">
                <ShieldAlert className="h-4 w-4" />
                <span>Unverified & Quarantined Legal Assertions</span>
              </div>
              <div className="divide-y divide-white/8">
                {analysis.unverifiedIssues.map((u) => (
                  <div key={u.issueId} className="py-3 text-xs space-y-1">
                    <div className="font-mono text-[#F16D78]">
                      {u.issueId} · {u.attemptedCitation}
                    </div>
                    <div className="text-[#F8F9FF]">{u.rejectedAssertion}</div>
                    <div className="text-[#DCD5FF]/70">{u.rejectionReason}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
