import { ArrowLeft, ArrowRight, Check, FileText, Loader2, ShieldCheck, Upload, X } from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import {
  parseProductDocumentApi,
  pollAnalysisJobApi,
  startAnalysisApi,
} from '../services/api.ts';
import type { StatuteDocumentRecord, UploadedArtifact, WorkspaceRecord } from '../types/legal.ts';

interface NewAnalysisWizardProps {
  workspace: WorkspaceRecord | null;
  statutes: StatuteDocumentRecord[];
  isAuthenticated: boolean;
  onRequestSignIn: () => void;
  onAnalysisComplete: (analysisId: number) => void;
}

const SAMPLE_SCENARIO = {
  productName: 'MedSync Telehealth AI Triage & Billing Hub',
  industry: 'Digital Health & Telemedicine',
  countries: 'United States (California), Germany, India',
  featureDescription:
    'A clinical triage assistant that collects patient symptom transcripts, medical insurance identifiers, and diagnostic imaging summaries from patients in California, Germany, and India, runs an automated AI severity classifier, and stores unified patient telemetry in a US-West analytics cluster for 10 years.',
  dataTypes: 'Patient Health Information (PHI), Government ID, Insurance Policy ID, AI Triage Risk Scores',
  storageLocations: 'AWS us-west-2 (Primary EHR Lake)',
  thirdPartyIntegrations: 'Twilio Video, Stripe Health Billing, OpenTelemetry Cloud',
  crossBorderTransfers:
    'Streams German and Indian patient symptom records and AI risk logs directly to AWS us-west-2 for model retraining and unified clinician audit.',
  auditRequirements:
    'HIPAA audit trail (6 years), EU AI Act automatic event logging, and immediate patient record export.',
};

const AGENT_PIPELINE_STEPS = [
  { id: 'AGENT-01', title: 'Feature Analyst', desc: 'Extracting data flows, processing activities & technical assumptions' },
  { id: 'AGENT-02', title: 'Statute Retrieval Agent', desc: 'Retrieving exact statutory wording, sections & page boundaries' },
  { id: 'AGENT-03', title: 'Legal Obligation Mapper', desc: 'Mapping obligations, mandatory rights, prohibitions & exceptions' },
  { id: 'AGENT-04', title: 'Conflict Detection Agent', desc: 'Classifying direct, conditional, apparent & technical conflicts' },
  { id: 'AGENT-05', title: 'Technical Architecture Agent', desc: 'Designing regional gateways, crypto-shredding & federated audit' },
  { id: 'AGENT-06', title: 'Policy Generation Agent', desc: 'Compiling 19-section specification with evidence index' },
  { id: 'AGENT-08', title: 'Independent Validation Agent', desc: 'Auditing every citation verbatim and enforcing zero-fabrication' },
];

export function NewAnalysisWizard({
  workspace,
  statutes,
  isAuthenticated,
  onRequestSignIn,
  onAnalysisComplete,
}: NewAnalysisWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [productName, setProductName] = useState('');
  const [industry, setIndustry] = useState('');
  const [countriesInput, setCountriesInput] = useState('');
  const [featureDescription, setFeatureDescription] = useState('');
  const [dataTypesInput, setDataTypesInput] = useState('');
  const [storageLocationsInput, setStorageLocationsInput] = useState('');
  const [thirdPartyInput, setThirdPartyInput] = useState('');
  const [crossBorderTransfers, setCrossBorderTransfers] = useState('');
  const [auditRequirements, setAuditRequirements] = useState('');
  const [uploadedArtifacts, setUploadedArtifacts] = useState<UploadedArtifact[]>([]);
  const [uploadingFile, setUploadingFile] = useState(false);

  const uniqueFrameworks = Array.from(
    new Map(
      statutes
        .filter((s) => !s.isSuperseded)
        .map((s) => [s.frameworkCode, s]),
    ).values(),
  );

  const [selectedFrameworks, setSelectedFrameworks] = useState<string[]>([
    'GDPR',
    'DPDP_2023',
    'CCPA_CPRA',
  ]);

  const [jobId, setJobId] = useState<string | null>(null);
  const [jobState, setJobState] = useState<{
    status: 'running' | 'completed' | 'failed';
    currentStepIndex: number;
    currentStepLabel: string;
    error?: string;
    analysisId?: number;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!jobId) return;
    const interval = setInterval(async () => {
      try {
        const res = await pollAnalysisJobApi(jobId);
        setJobState(res.job);
        if (res.job.status === 'completed' && res.job.analysisId) {
          clearInterval(interval);
          onAnalysisComplete(res.job.analysisId);
        } else if (res.job.status === 'failed') {
          clearInterval(interval);
          setErrorMsg(res.job.error || 'Multi-agent analysis failed.');
        }
      } catch (err) {
        clearInterval(interval);
        setErrorMsg(err instanceof Error ? err.message : 'Lost connection to analysis job.');
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [jobId, onAnalysisComplete]);

  const applySampleScenario = () => {
    setProductName(SAMPLE_SCENARIO.productName);
    setIndustry(SAMPLE_SCENARIO.industry);
    setCountriesInput(SAMPLE_SCENARIO.countries);
    setFeatureDescription(SAMPLE_SCENARIO.featureDescription);
    setDataTypesInput(SAMPLE_SCENARIO.dataTypes);
    setStorageLocationsInput(SAMPLE_SCENARIO.storageLocations);
    setThirdPartyInput(SAMPLE_SCENARIO.thirdPartyIntegrations);
    setCrossBorderTransfers(SAMPLE_SCENARIO.crossBorderTransfers);
    setAuditRequirements(SAMPLE_SCENARIO.auditRequirements);
    setSelectedFrameworks(['GDPR', 'DPDP_2023', 'CCPA_CPRA', 'HIPAA', 'EU_AI_ACT']);
    setErrorMsg(null);
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (!isAuthenticated) {
      onRequestSignIn();
      return;
    }

    setUploadingFile(true);
    setErrorMsg(null);
    try {
      for (const file of Array.from(files)) {
        const res = await parseProductDocumentApi(file);
        setUploadedArtifacts((prev) => [...prev, res.artifact]);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to parse document.');
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  };

  const toggleFramework = (code: string) => {
    setSelectedFrameworks((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  const handleLaunch = async () => {
    if (!isAuthenticated) {
      onRequestSignIn();
      return;
    }
    if (!workspace) {
      setErrorMsg('Workspace is still loading. Please wait a moment and try again.');
      return;
    }
    if (!productName.trim() || !featureDescription.trim()) {
      setErrorMsg('Product name and feature description are required.');
      return;
    }
    if (selectedFrameworks.length === 0) {
      setErrorMsg('Select at least one regulatory framework to evaluate.');
      return;
    }

    setErrorMsg(null);
    setStep(3);
    setJobState({
      status: 'running',
      currentStepIndex: 0,
      currentStepLabel: 'Agent 01 (Feature Analyst): Extracting data flows and assumptions',
    });

    try {
      const splitList = (raw: string) =>
        raw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

      const res = await startAnalysisApi({
        workspaceId: workspace.id,
        productName: productName.trim(),
        industry: industry.trim() || 'Enterprise Software',
        countries: splitList(countriesInput),
        featureDescription: featureDescription.trim(),
        dataTypes: splitList(dataTypesInput),
        storageLocations: splitList(storageLocationsInput),
        thirdPartyIntegrations: splitList(thirdPartyInput),
        crossBorderTransfers: crossBorderTransfers.trim(),
        auditRequirements: auditRequirements.trim(),
        uploadedArtifacts,
        selectedFrameworks,
      });
      setJobId(res.jobId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to start analysis.');
      setStep(2);
    }
  };

  return (
    <div className="max-w-5xl space-y-6">
      {/* Header & Stepper */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-white/10 pb-5">
        <div>
          <h1 className="text-2xl font-semibold text-[#F8F9FF]">New Regulatory Analysis</h1>
          <p className="text-sm text-[#DCD5FF]/70">
            Guided intake for multi-agent conflict detection, zero-fabrication citation audit, and architecture synthesis.
          </p>
        </div>

        <button
          type="button"
          onClick={applySampleScenario}
          className="rounded-lg border border-[#8875FF]/40 bg-[#8875FF]/10 px-3.5 py-2 text-xs font-medium text-[#DCD5FF] hover:bg-[#8875FF]/20 whitespace-nowrap shrink-0"
        >
          Load Sample HealthTech Scenario
        </button>
      </div>

      {/* Stepper Bar */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { num: 1, label: '01. Product & Data Flows' },
          { num: 2, label: '02. Regulatory Frameworks' },
          { num: 3, label: '03. Multi-Agent Execution' },
        ].map((item) => {
          const active = step === item.num;
          const completed = step > item.num;
          return (
            <button
              key={item.num}
              type="button"
              disabled={step === 3 && jobState?.status === 'running'}
              onClick={() => {
                if (item.num < 3) setStep(item.num as 1 | 2);
              }}
              className={`rounded-lg border px-4 py-3 text-left transition-colors ${
                active
                  ? 'border-[#8875FF] bg-[#8875FF]/12 text-[#F8F9FF]'
                  : completed
                    ? 'border-[#43C99A]/40 bg-[#171A2B] text-[#43C99A]'
                    : 'border-white/10 bg-[#171A2B] text-[#DCD5FF]/60'
              }`}
            >
              <div className="text-xs font-medium whitespace-nowrap truncate">{item.label}</div>
            </button>
          );
        })}
      </div>

      {!isAuthenticated && (
        <div className="rounded-xl border border-[#F5B942]/35 bg-[#F5B942]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-[#F8F9FF]">
            You are currently viewing the read-only Demo Workspace. Sign in with Google to upload documents and run live multi-agent analyses persisted to your Cloud SQL workspace.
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

      {/* STEP 1 */}
      {step === 1 && (
        <div className="rounded-xl border border-white/10 bg-[#171A2B] p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#DCD5FF]">
                Product or Company Name *
              </label>
              <input
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g., AegisPay Global Treasury Engine"
                className="w-full rounded-lg border border-white/12 bg-[#101426] px-3.5 py-2.5 text-sm text-[#F8F9FF] placeholder:text-[#DCD5FF]/35 focus:border-[#8875FF] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#DCD5FF]">Industry</label>
              <input
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g., FinTech, Healthcare SaaS, AI Infrastructure"
                className="w-full rounded-lg border border-white/12 bg-[#101426] px-3.5 py-2.5 text-sm text-[#F8F9FF] placeholder:text-[#DCD5FF]/35 focus:border-[#8875FF] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#DCD5FF]">
                Countries / Jurisdictions of Operation
              </label>
              <input
                type="text"
                value={countriesInput}
                onChange={(e) => setCountriesInput(e.target.value)}
                placeholder="e.g., Germany, India, United States (California)"
                className="w-full rounded-lg border border-white/12 bg-[#101426] px-3.5 py-2.5 text-sm text-[#F8F9FF] placeholder:text-[#DCD5FF]/35 focus:border-[#8875FF] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#DCD5FF]">
                Data Storage Locations
              </label>
              <input
                type="text"
                value={storageLocationsInput}
                onChange={(e) => setStorageLocationsInput(e.target.value)}
                placeholder="e.g., AWS us-east-1, GCP europe-west3, Mumbai"
                className="w-full rounded-lg border border-white/12 bg-[#101426] px-3.5 py-2.5 text-sm text-[#F8F9FF] placeholder:text-[#DCD5FF]/35 focus:border-[#8875FF] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#DCD5FF]">
              Product Feature Description *
            </label>
            <textarea
              rows={4}
              value={featureDescription}
              onChange={(e) => setFeatureDescription(e.target.value)}
              placeholder="Describe how the proposed feature collects, processes, stores, shares, and audits user or business data..."
              className="w-full rounded-lg border border-white/12 bg-[#101426] px-3.5 py-2.5 text-sm text-[#F8F9FF] placeholder:text-[#DCD5FF]/35 focus:border-[#8875FF] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#DCD5FF]">
                Types of Personal or Business Data Processed
              </label>
              <input
                type="text"
                value={dataTypesInput}
                onChange={(e) => setDataTypesInput(e.target.value)}
                placeholder="e.g., Government IDs, IBANs, Patient PHI, Device IDs"
                className="w-full rounded-lg border border-white/12 bg-[#101426] px-3.5 py-2.5 text-sm text-[#F8F9FF] placeholder:text-[#DCD5FF]/35 focus:border-[#8875FF] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#DCD5FF]">
                Third-Party Integrations
              </label>
              <input
                type="text"
                value={thirdPartyInput}
                onChange={(e) => setThirdPartyInput(e.target.value)}
                placeholder="e.g., Snowflake, Stripe, PagerDuty, OpenAI"
                className="w-full rounded-lg border border-white/12 bg-[#101426] px-3.5 py-2.5 text-sm text-[#F8F9FF] placeholder:text-[#DCD5FF]/35 focus:border-[#8875FF] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#DCD5FF]">
                Cross-Border Data Transfer Requirements
              </label>
              <textarea
                rows={2}
                value={crossBorderTransfers}
                onChange={(e) => setCrossBorderTransfers(e.target.value)}
                placeholder="Describe any replication, remote support access, or central analytics flows across borders..."
                className="w-full rounded-lg border border-white/12 bg-[#101426] px-3.5 py-2.5 text-sm text-[#F8F9FF] placeholder:text-[#DCD5FF]/35 focus:border-[#8875FF] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#DCD5FF]">
                Audit & Reporting Requirements
              </label>
              <textarea
                rows={2}
                value={auditRequirements}
                onChange={(e) => setAuditRequirements(e.target.value)}
                placeholder="e.g., 7-year immutable append-only log, real-time fraud audit..."
                className="w-full rounded-lg border border-white/12 bg-[#101426] px-3.5 py-2.5 text-sm text-[#F8F9FF] placeholder:text-[#DCD5FF]/35 focus:border-[#8875FF] focus:outline-none"
              />
            </div>
          </div>

          {/* Real File Upload Area */}
          <div className="border-t border-white/10 pt-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-xs font-medium text-[#F8F9FF]">
                  Upload PRDs, Technical Architecture Specs, or Privacy Policies
                </div>
                <div className="text-xs text-[#DCD5FF]/60">
                  Supports PDF, DOCX, TXT, MD, CSV, and JSON (max 12 MB per file).
                </div>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-[#101426] px-3.5 py-2 text-xs font-medium text-[#F8F9FF] hover:border-[#8875FF] whitespace-nowrap shrink-0">
                {uploadingFile ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#8875FF]" />
                ) : (
                  <Upload className="h-4 w-4 text-[#72D5FF]" />
                )}
                <span>{uploadingFile ? 'Parsing Document...' : 'Attach Documents'}</span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.docx,.txt,.md,.json,.csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {uploadedArtifacts.length > 0 && (
              <div className="divide-y divide-white/8 rounded-lg border border-white/10 bg-[#101426]">
                {uploadedArtifacts.map((art) => (
                  <div key={art.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="h-4 w-4 text-[#72D5FF] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#F8F9FF] truncate">
                          {art.filename}
                        </div>
                        <div className="text-xs text-[#DCD5FF]/55 font-mono tabular-nums">
                          {(art.sizeBytes / 1024).toFixed(1)} KB · {art.extractedText.length} chars extracted
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setUploadedArtifacts((prev) => prev.filter((item) => item.id !== art.id))
                      }
                      className="p-1 text-[#DCD5FF]/60 hover:text-[#F16D78]"
                      aria-label={`Remove ${art.filename}`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={() => {
                if (!productName.trim() || !featureDescription.trim()) {
                  setErrorMsg('Please fill in Product Name and Product Feature Description to continue.');
                  return;
                }
                setErrorMsg(null);
                setStep(2);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#8875FF] px-5 py-2.5 text-sm font-medium text-[#F8F9FF] hover:bg-[#7661FF] whitespace-nowrap shrink-0"
            >
              <span>Continue to Regulatory Selection</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2 */}
      {step === 2 && (
        <div className="rounded-xl border border-white/10 bg-[#171A2B] p-6 space-y-6">
          <div className="rounded-lg border border-[#72D5FF]/25 bg-[#72D5FF]/8 p-4 space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#72D5FF]">
              <ShieldCheck className="h-4 w-4" />
              <span>Evidence-Based Applicability Assessment</span>
            </div>
            <p className="text-xs text-[#DCD5FF]/85 leading-relaxed">
              Selecting a framework instructs Agent 02 & Agent 03 to evaluate whether it legally applies to your product based on your jurisdictions, industry, and data types. Frameworks without factual triggers (such as HIPAA when no PHI is present) will be explicitly marked as &ldquo;Does Not Apply&rdquo;.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {uniqueFrameworks.map((fw) => {
              const checked = selectedFrameworks.includes(fw.frameworkCode);
              return (
                <button
                  key={fw.frameworkCode}
                  type="button"
                  onClick={() => toggleFramework(fw.frameworkCode)}
                  className={`rounded-xl border p-4 text-left transition-colors flex items-start justify-between gap-4 ${
                    checked
                      ? 'border-[#8875FF] bg-[#8875FF]/12'
                      : 'border-white/10 bg-[#101426] hover:border-white/25'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="text-sm font-medium text-[#F8F9FF]">{fw.frameworkName}</div>
                    <div className="text-xs text-[#DCD5FF]/60">
                      {fw.frameworkCode} · {fw.jurisdiction} · {fw.provisions?.length || 0} provisions
                    </div>
                  </div>
                  <div
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                      checked
                        ? 'border-[#8875FF] bg-[#8875FF] text-white'
                        : 'border-white/25 bg-transparent'
                    }`}
                  >
                    {checked && <Check className="h-3.5 w-3.5" />}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-2 rounded-lg border border-white/12 px-4 py-2.5 text-sm font-medium text-[#DCD5FF] hover:text-[#F8F9FF] whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={handleLaunch}
              className="inline-flex items-center gap-2 rounded-lg bg-[#8875FF] px-5 py-2.5 text-sm font-medium text-[#F8F9FF] hover:bg-[#7661FF] whitespace-nowrap shrink-0"
            >
              <span>Launch Multi-Agent Analysis</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Animated Multi-Agent Pipeline */}
      {step === 3 && (
        <div className="rounded-xl border border-white/10 bg-[#171A2B] p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-[#F8F9FF]">
                Multi-Agent Legal Engineering Engine Running
              </h2>
              <p className="text-xs text-[#72D5FF] mt-0.5">
                {jobState?.currentStepLabel || 'Initializing agent handoff pipeline...'}
              </p>
            </div>
            <Loader2 className="h-5 w-5 animate-spin text-[#8875FF] shrink-0" />
          </div>

          <div className="divide-y divide-white/8">
            {AGENT_PIPELINE_STEPS.map((agent, idx) => {
              const currentIdx = jobState?.currentStepIndex ?? 0;
              const isDone = currentIdx > idx || jobState?.status === 'completed';
              const isActive = currentIdx === idx && jobState?.status === 'running';
              return (
                <div key={agent.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-xs ${
                        isDone
                          ? 'bg-[#43C99A]/15 text-[#43C99A]'
                          : isActive
                            ? 'bg-[#8875FF]/20 text-[#8875FF]'
                            : 'bg-white/5 text-[#DCD5FF]/40'
                      }`}
                    >
                      {isDone ? <Check className="h-4 w-4" /> : idx + 1}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#F8F9FF]">
                        {agent.id} — {agent.title}
                      </div>
                      <div className="text-xs text-[#DCD5FF]/65 truncate">{agent.desc}</div>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-medium shrink-0 ${
                      isDone
                        ? 'text-[#43C99A]'
                        : isActive
                          ? 'text-[#8875FF]'
                          : 'text-[#DCD5FF]/40'
                    }`}
                  >
                    {isDone ? 'Verified' : isActive ? 'Processing...' : 'Queued'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
