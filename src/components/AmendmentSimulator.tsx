import { AlertTriangle, ArrowRight, GitCompare, Lightbulb, Loader2, ShieldAlert } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { simulateAmendmentApi } from '../services/api.ts';
import type { AmendmentRecord, AnalysisRecord, StatuteDocumentRecord } from '../types/legal.ts';

interface AmendmentSimulatorProps {
  analyses: AnalysisRecord[];
  activeAnalysis: AnalysisRecord | null;
  statutes: StatuteDocumentRecord[];
  amendments: AmendmentRecord[];
  isAuthenticated: boolean;
  onRequestSignIn: () => void;
  onAmendmentSimulated: (amendment: AmendmentRecord, newAnalysis: AnalysisRecord) => void;
  onExplain: (title: string, legalText: string, precomputed?: string) => void;
}

export function AmendmentSimulator({
  analyses,
  activeAnalysis,
  statutes,
  amendments,
  isAuthenticated,
  onRequestSignIn,
  onAmendmentSimulated,
  onExplain,
}: AmendmentSimulatorProps) {
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<number>(
    activeAnalysis?.id ?? analyses[0]?.id ?? 0,
  );
  const [frameworkCode, setFrameworkCode] = useState('DPDP_2023');
  const [targetProvision, setTargetProvision] = useState('Section 16(1)');
  const [originalText, setOriginalText] = useState('');
  const [simulatedText, setSimulatedText] = useState(
    '[SIMULATED AMENDMENT] The Central Government hereby prohibits cross-border transfer or remote replication of financial, KYC, and biometric personal data of Indian Data Principals to any non-whitelisted country, including the United States, and mandates domestic key custody within India.',
  );
  const [effectiveDate, setEffectiveDate] = useState('2027-04-01');
  const [jurisdiction, setJurisdiction] = useState('Republic of India');
  const [affectedScope, setAffectedScope] = useState(
    'Financial KYC, payment settlement, and biometric identifiers of Indian Data Principals',
  );
  const [running, setRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [latestAmendment, setLatestAmendment] = useState<AmendmentRecord | null>(
    amendments[0] ?? null,
  );

  // Sync original text from selected framework & provision in corpus
  const matchingStatute = statutes.find(
    (s) => !s.isSuperseded && s.frameworkCode === frameworkCode,
  );
  const provisions = matchingStatute?.provisions || [];

  useEffect(() => {
    const matched =
      provisions.find((p) => p.articleOrSection === targetProvision) || provisions[0];
    if (matched) {
      setTargetProvision(matched.articleOrSection);
      setOriginalText(matched.verbatimText);
      setJurisdiction(matchingStatute?.jurisdiction || jurisdiction);
    }
  }, [frameworkCode, statutes]);

  const handleProvisionChange = (sec: string) => {
    setTargetProvision(sec);
    const matched = provisions.find((p) => p.articleOrSection === sec);
    if (matched) {
      setOriginalText(matched.verbatimText);
    }
  };

  const applyPreset = (preset: 'dpdp_ban' | 'gdpr_24h') => {
    if (preset === 'dpdp_ban') {
      setFrameworkCode('DPDP_2023');
      setTargetProvision('Section 16(1)');
      setJurisdiction('Republic of India');
      setEffectiveDate('2027-04-01');
      setAffectedScope('All financial KYC and payment metadata of Indian Data Principals');
      setSimulatedText(
        '[SIMULATED AMENDMENT] The Central Government hereby prohibits cross-border transfer or remote replication of financial, KYC, and biometric personal data of Indian Data Principals to any non-whitelisted country, including the United States, and mandates domestic key custody within India.',
      );
    } else {
      setFrameworkCode('GDPR');
      setTargetProvision('Article 33(1)');
      setJurisdiction('European Union / EEA');
      setEffectiveDate('2027-01-15');
      setAffectedScope('Automated personal data breach reporting SLA for financial processors');
      setSimulatedText(
        '[SIMULATED AMENDMENT] In the case of a personal data breach affecting financial or payment credentials, the controller shall notify the competent supervisory authority within 24 hours after becoming aware of it, including real-time automated telemetry proof.',
      );
    }
  };

  const handleRunSimulation = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onRequestSignIn();
      return;
    }
    if (!selectedAnalysisId) {
      setErrorMsg('Please select a baseline analysis to re-evaluate.');
      return;
    }

    setRunning(true);
    setErrorMsg(null);
    try {
      const res = await simulateAmendmentApi({
        analysisId: selectedAnalysisId,
        frameworkCode,
        targetProvision,
        originalText,
        simulatedText,
        effectiveDate,
        jurisdiction,
        affectedScope,
      });
      setLatestAmendment(res.amendment);
      onAmendmentSimulated(res.amendment, res.newAnalysis);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Simulation failed.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#F5B942]">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>SIMULATED REGULATORY CHANGE LAB — NOT ENACTED LEGISLATION</span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold text-[#F8F9FF]">
            Regulatory Amendment Simulator (Agent 07)
          </h1>
          <p className="text-sm text-[#DCD5FF]/70">
            Inject hypothetical statutory amendments to automatically re-evaluate conflicts, invalidate obsolete architecture choices, recalculate risk, and version specifications.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => applyPreset('dpdp_ban')}
            className="rounded-lg border border-white/12 bg-[#171A2B] px-3 py-2 text-xs font-medium text-[#DCD5FF] hover:border-[#8875FF] whitespace-nowrap"
          >
            Preset: DPDP US Transfer Ban
          </button>
          <button
            type="button"
            onClick={() => applyPreset('gdpr_24h')}
            className="rounded-lg border border-white/12 bg-[#171A2B] px-3 py-2 text-xs font-medium text-[#DCD5FF] hover:border-[#8875FF] whitespace-nowrap"
          >
            Preset: GDPR 24h Breach SLA
          </button>
        </div>
      </div>

      {!isAuthenticated && (
        <div className="rounded-xl border border-[#F5B942]/35 bg-[#F5B942]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-[#F8F9FF]">
            Showing pre-computed simulated amendment impact below. Sign in with Google to inject custom amendments and generate new versioned analyses in Cloud SQL.
          </div>
          <button
            type="button"
            onClick={onRequestSignIn}
            className="rounded-lg bg-[#8875FF] px-3.5 py-2 text-xs font-medium text-[#F8F9FF] hover:bg-[#7661FF] whitespace-nowrap shrink-0"
          >
            Sign in with Google
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-[#F16D78]/40 bg-[#F16D78]/10 p-4 text-sm text-[#F16D78]">
          {errorMsg}
        </div>
      )}

      {/* Simulator Input Form + Before/After Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleRunSimulation}
          className="lg:col-span-5 rounded-xl border border-white/10 bg-[#171A2B] p-6 space-y-4 h-fit"
        >
          <h2 className="text-base font-semibold text-[#F8F9FF] border-b border-white/8 pb-3">
            Inject Simulated Amendment
          </h2>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#DCD5FF]">Target Analysis Baseline</label>
            <select
              value={selectedAnalysisId}
              onChange={(e) => setSelectedAnalysisId(Number(e.target.value))}
              className="w-full rounded-lg border border-white/12 bg-[#101426] px-3 py-2 text-xs text-[#F8F9FF]"
            >
              {analyses.map((a) => (
                <option key={a.id} value={a.id}>
                  Analysis #{a.id} (v{a.versionNumber}.0 · Risk: {a.overallRiskLevel})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#DCD5FF]">Framework</label>
              <select
                value={frameworkCode}
                onChange={(e) => setFrameworkCode(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-[#101426] px-3 py-2 text-xs text-[#F8F9FF]"
              >
                {Array.from(new Set(statutes.map((s) => s.frameworkCode))).map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#DCD5FF]">Existing Provision</label>
              <select
                value={targetProvision}
                onChange={(e) => handleProvisionChange(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-[#101426] px-3 py-2 text-xs text-[#F8F9FF]"
              >
                {provisions.map((p) => (
                  <option key={p.id} value={p.articleOrSection}>
                    {p.articleOrSection}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#DCD5FF]">Simulated Effective Date</label>
              <input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-[#101426] px-3 py-2 text-xs text-[#F8F9FF]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#DCD5FF]">Jurisdiction</label>
              <input
                type="text"
                value={jurisdiction}
                onChange={(e) => setJurisdiction(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-[#101426] px-3 py-2 text-xs text-[#F8F9FF]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#DCD5FF]">Affected Regulatory Scope</label>
            <input
              type="text"
              value={affectedScope}
              onChange={(e) => setAffectedScope(e.target.value)}
              className="w-full rounded-lg border border-white/12 bg-[#101426] px-3 py-2 text-xs text-[#F8F9FF]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#DCD5FF]">
              Simulated Amendment Text *
            </label>
            <textarea
              rows={5}
              required
              value={simulatedText}
              onChange={(e) => setSimulatedText(e.target.value)}
              className="w-full rounded-lg border border-[#F5B942]/35 bg-[#101426] px-3 py-2 font-mono text-xs text-[#F8F9FF]"
            />
          </div>

          <button
            type="submit"
            disabled={running}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#8875FF] px-4 py-2.5 text-sm font-medium text-[#F8F9FF] hover:bg-[#7661FF] disabled:opacity-50"
          >
            {running ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <GitCompare className="h-4 w-4" />
            )}
            <span>
              {running
                ? 'Re-Evaluating Conflicts & Architecture...'
                : 'Simulate Amendment & Re-Evaluate'}
            </span>
          </button>
        </form>

        {/* Before-and-After Change-Impact Report */}
        <div className="lg:col-span-7 space-y-5">
          {latestAmendment ? (
            <div className="rounded-xl border border-white/10 bg-[#171A2B] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono text-[#72D5FF]">
                      {latestAmendment.frameworkCode} · {latestAmendment.targetProvision}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#F5B942] font-medium">SIMULATED AMENDMENT IMPACT</span>
                  </div>
                  <h2 className="mt-1 text-lg font-semibold text-[#F8F9FF]">
                    Before & After Change-Impact Report
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onExplain(
                      `Simulated Amendment: ${latestAmendment.frameworkCode} ${latestAmendment.targetProvision}`,
                      latestAmendment.impactReport.updatedArchitectureSummary,
                      latestAmendment.impactReport.plainLanguageSummary,
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#8875FF]/40 bg-[#8875FF]/12 px-3 py-1.5 text-xs font-medium text-[#F8F9FF]"
                >
                  <Lightbulb className="h-3.5 w-3.5 text-[#8875FF]" />
                  <span>Explain This to Me</span>
                </button>
              </div>

              {/* Risk Shift Banner */}
              <div className="rounded-lg border border-white/10 bg-[#101426] p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="text-xs text-[#DCD5FF]/65">Recalculated Residual Risk</div>
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <span className="uppercase text-[#DCD5FF]/75">
                      {latestAmendment.impactReport.previousRiskLevel}
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#F5B942]" />
                    <span className="uppercase text-[#F16D78]">
                      {latestAmendment.impactReport.recalculatedRiskLevel}
                    </span>
                  </div>
                </div>
                <div className="text-xs text-[#DCD5FF]/65 tabular-nums">
                  Simulated Effective Date: {latestAmendment.effectiveDate} · {latestAmendment.jurisdiction}
                </div>
              </div>

              {/* Side-by-Side Statutory Diff */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-white/10 bg-[#101426] p-4 space-y-2">
                  <div className="text-xs font-medium text-[#43C99A]">
                    Enacted Baseline Text (Before)
                  </div>
                  <p className="font-mono text-xs leading-relaxed text-[#DCD5FF]/85">
                    "{latestAmendment.originalText}"
                  </p>
                </div>

                <div className="rounded-lg border border-[#F5B942]/35 bg-[#101426] p-4 space-y-2">
                  <div className="text-xs font-medium text-[#F5B942]">
                    Simulated Amendment Text (After)
                  </div>
                  <p className="font-mono text-xs leading-relaxed text-[#F8F9FF]">
                    "{latestAmendment.simulatedText}"
                  </p>
                </div>
              </div>

              {/* Impact Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-white/8 pt-4 text-xs">
                <div className="space-y-2">
                  <div className="font-medium text-[#F16D78] flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span>New & Escalated Conflicts</span>
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-[#DCD5FF]/85">
                    {latestAmendment.impactReport.conflictDelta.addedConflicts.map((c, i) => (
                      <li key={`add-${i}`}>{c}</li>
                    ))}
                    {latestAmendment.impactReport.conflictDelta.escalatedConflicts.map((c, i) => (
                      <li key={`esc-${i}`}>{c}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <div className="font-medium text-[#F5B942]">
                    Obsolete Architecture Recommendations
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-[#DCD5FF]/85">
                    {latestAmendment.impactReport.obsoleteRecommendations.map((obs, i) => (
                      <li key={i}>{obs}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="border-t border-white/8 pt-4 space-y-1.5">
                <div className="text-xs font-medium text-[#72D5FF]">
                  Re-Evaluated Technical Architecture Guidance
                </div>
                <p className="text-xs leading-relaxed text-[#F8F9FF]/90">
                  {latestAmendment.impactReport.updatedArchitectureSummary}
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 bg-[#171A2B] p-12 text-center space-y-2">
              <GitCompare className="h-8 w-8 mx-auto text-[#DCD5FF]/40" />
              <p className="text-sm text-[#DCD5FF]/70">
                Submit a simulated amendment on the left to generate a before-and-after impact report.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
