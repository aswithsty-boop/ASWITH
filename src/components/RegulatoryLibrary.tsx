import { BookOpen, Columns2, FileUp, Loader2, Search, ShieldCheck, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { uploadStatuteApi } from '../services/api.ts';
import type { AnalysisRecord, StatuteDocumentRecord, StatuteProvisionRecord } from '../types/legal.ts';

interface RegulatoryLibraryProps {
  statutes: StatuteDocumentRecord[];
  analyses: AnalysisRecord[];
  isAuthenticated: boolean;
  onRequestSignIn: () => void;
  onStatuteUploaded: (statute: StatuteDocumentRecord) => void;
  onExplain: (title: string, legalText: string) => void;
}

export function RegulatoryLibrary({
  statutes,
  analyses,
  isAuthenticated,
  onRequestSignIn,
  onStatuteUploaded,
  onExplain,
}: RegulatoryLibraryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [frameworkFilter, setFrameworkFilter] = useState('ALL');
  const [showSuperseded, setShowSuperseded] = useState(true);
  const [selectedDocId, setSelectedDocId] = useState<number | null>(statutes[0]?.id ?? null);
  const [compareLeft, setCompareLeft] = useState<StatuteProvisionRecord | null>(null);
  const [compareRight, setCompareRight] = useState<StatuteProvisionRecord | null>(null);

  // Upload modal state
  const [uploadOpen, setUploadOpen] = useState(false);
  const [fwCode, setFwCode] = useState('');
  const [fwName, setFwName] = useState('');
  const [version, setVersion] = useState('v2026.1');
  const [jurisdiction, setJurisdiction] = useState('');
  const [effectiveDate, setEffectiveDate] = useState('2026-01-01');
  const [supersededDocId, setSupersededDocId] = useState<string>('');
  const [pastedText, setPastedText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const frameworkCodes = Array.from(new Set(statutes.map((s) => s.frameworkCode)));

  const filteredDocs = statutes.filter((doc) => {
    if (!showSuperseded && doc.isSuperseded) return false;
    if (frameworkFilter !== 'ALL' && doc.frameworkCode !== frameworkFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      doc.frameworkName.toLowerCase().includes(q) ||
      doc.frameworkCode.toLowerCase().includes(q) ||
      doc.jurisdiction.toLowerCase().includes(q) ||
      (doc.provisions || []).some(
        (p) =>
          p.articleOrSection.toLowerCase().includes(q) ||
          p.title.toLowerCase().includes(q) ||
          p.verbatimText.toLowerCase().includes(q),
      )
    );
  });

  const activeDoc =
    filteredDocs.find((d) => d.id === selectedDocId) || filteredDocs[0] || null;

  const getReferencingAnalysesCount = (frameworkCode: string, section: string) => {
    return analyses.filter((a) =>
      a.claims.some(
        (c) =>
          c.frameworkCode === frameworkCode &&
          c.sectionOrArticle.toLowerCase().includes(section.toLowerCase()),
      ),
    ).length;
  };

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onRequestSignIn();
      return;
    }
    setUploadError(null);
    setUploading(true);
    try {
      const form = new FormData();
      form.append('frameworkCode', fwCode);
      form.append('frameworkName', fwName);
      form.append('version', version);
      form.append('jurisdiction', jurisdiction || 'Global');
      form.append('effectiveDate', effectiveDate);
      if (supersededDocId) form.append('supersededDocumentId', supersededDocId);
      if (selectedFile) {
        form.append('file', selectedFile);
      } else {
        form.append('rawText', pastedText);
      }
      const res = await uploadStatuteApi(form);
      onStatuteUploaded(res.statute);
      setSelectedDocId(res.statute.id);
      setUploadOpen(false);
      setFwCode('');
      setFwName('');
      setPastedText('');
      setSelectedFile(null);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload statute.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-white/10 pb-5">
        <div>
          <h1 className="text-2xl font-semibold text-[#F8F9FF]">Regulatory Library & Evidence Explorer</h1>
          <p className="text-sm text-[#DCD5FF]/70">
            Search verified statutory wording, track corpus provenance, compare provisions, and upload custom regulations without overwriting historical versions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!isAuthenticated) {
              onRequestSignIn();
              return;
            }
            setUploadOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-[#8875FF] px-4 py-2.5 text-sm font-medium text-[#F8F9FF] hover:bg-[#7661FF] whitespace-nowrap shrink-0"
        >
          <FileUp className="h-4 w-4" />
          <span>Upload Statute Corpus</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#DCD5FF]/45" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by statute title, article/section number, or verbatim statutory phrase..."
            className="w-full rounded-lg border border-white/12 bg-[#171A2B] pl-10 pr-4 py-2.5 text-sm text-[#F8F9FF] placeholder:text-[#DCD5FF]/40 focus:border-[#8875FF] focus:outline-none"
          />
        </div>

        <select
          value={frameworkFilter}
          onChange={(e) => setFrameworkFilter(e.target.value)}
          className="rounded-lg border border-white/12 bg-[#171A2B] px-3.5 py-2.5 text-sm text-[#F8F9FF] focus:border-[#8875FF] focus:outline-none"
        >
          <option value="ALL">All Frameworks</option>
          {frameworkCodes.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setShowSuperseded((v) => !v)}
          className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium whitespace-nowrap shrink-0 ${
            showSuperseded
              ? 'border-[#8875FF]/50 bg-[#8875FF]/10 text-[#F8F9FF]'
              : 'border-white/12 bg-[#171A2B] text-[#DCD5FF]/70'
          }`}
        >
          {showSuperseded ? 'Showing Superseded Versions' : 'Hiding Superseded Versions'}
        </button>
      </div>

      {/* Side-by-side comparison bar if activated */}
      {(compareLeft || compareRight) && (
        <div className="rounded-xl border border-[#72D5FF]/35 bg-[#171A2B] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#72D5FF]">
              <Columns2 className="h-4 w-4" />
              <span>Side-by-Side Provision Comparison</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setCompareLeft(null);
                setCompareRight(null);
              }}
              className="text-xs text-[#DCD5FF]/70 hover:text-[#F8F9FF]"
            >
              Clear Comparison
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[compareLeft, compareRight].map((item, idx) => (
              <div key={idx} className="rounded-lg border border-white/10 bg-[#101426] p-4 space-y-2">
                {item ? (
                  <>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-[#8875FF]">
                        {item.frameworkCode} · {item.articleOrSection}
                      </span>
                      <span className="text-[#DCD5FF]/60">{item.pageOrLocation}</span>
                    </div>
                    <div className="text-sm font-medium text-[#F8F9FF]">{item.title}</div>
                    <p className="font-mono text-xs leading-relaxed text-[#DCD5FF]/90">
                      "{item.verbatimText}"
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-[#DCD5FF]/50 py-6 text-center">
                    Click &ldquo;Compare&rdquo; on a second provision below to populate this slot.
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Split View: Corpus List + Provision Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-2.5">
          {filteredDocs.map((doc) => {
            const active = activeDoc?.id === doc.id;
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => setSelectedDocId(doc.id)}
                className={`w-full rounded-xl border p-4 text-left transition-colors ${
                  active
                    ? 'border-[#8875FF] bg-[#171A2B]'
                    : 'border-white/10 bg-[#171A2B]/60 hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[#72D5FF]">{doc.frameworkCode}</span>
                  {doc.isSuperseded ? (
                    <span className="text-[#F5B942]">Superseded</span>
                  ) : (
                    <span className="text-[#43C99A]">Active Corpus</span>
                  )}
                </div>
                <div className="mt-1 text-sm font-medium text-[#F8F9FF] line-clamp-2">
                  {doc.frameworkName}
                </div>
                <div className="mt-2 flex items-center gap-2 text-xs text-[#DCD5FF]/55 tabular-nums">
                  <span>{doc.version}</span>
                  <span aria-hidden="true">·</span>
                  <span>{doc.provisions?.length || 0} provisions</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 rounded-xl border border-white/10 bg-[#171A2B] p-6 space-y-5">
          {activeDoc ? (
            <>
              <div className="border-b border-white/10 pb-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-[#F8F9FF]">{activeDoc.frameworkName}</h2>
                  <span className="font-mono text-xs text-[#DCD5FF]/70">
                    SHA-256: {activeDoc.fileHash}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#DCD5FF]/65">
                  <span>Version: {activeDoc.version}</span>
                  <span aria-hidden="true">·</span>
                  <span>Jurisdiction: {activeDoc.jurisdiction}</span>
                  <span aria-hidden="true">·</span>
                  <span>Effective: {activeDoc.effectiveDate}</span>
                  <span aria-hidden="true">·</span>
                  <span>Source: {activeDoc.sourceFile}</span>
                  <span aria-hidden="true">·</span>
                  <span>Uploaded by: {activeDoc.uploadedBy}</span>
                </div>
                {activeDoc.isSuperseded && (
                  <div className="rounded-lg border border-[#F5B942]/30 bg-[#F5B942]/10 px-3 py-2 text-xs text-[#F5B942]">
                    This corpus version is marked SUPERSEDED by Document #{activeDoc.supersededBy}. Preserved for audit provenance.
                  </div>
                )}
              </div>

              <div className="divide-y divide-white/8">
                {(activeDoc.provisions || []).map((prov) => {
                  const refCount = getReferencingAnalysesCount(
                    prov.frameworkCode,
                    prov.articleOrSection,
                  );
                  return (
                    <div key={prov.id} className="py-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-medium text-[#8875FF]">
                            {prov.articleOrSection}
                          </span>
                          <span className="text-sm font-medium text-[#F8F9FF]">{prov.title}</span>
                          {prov.isMandatoryRight && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#43C99A]">
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Mandatory Right
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-xs">
                          <span className="text-[#DCD5FF]/55 tabular-nums">
                            {refCount} {refCount === 1 ? 'analysis' : 'analyses'} cite this
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              if (!compareLeft) setCompareLeft(prov);
                              else setCompareRight(prov);
                            }}
                            className="text-[#72D5FF] hover:underline whitespace-nowrap"
                          >
                            Compare
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onExplain(
                                `${prov.frameworkCode} ${prov.articleOrSection} — ${prov.title}`,
                                prov.verbatimText,
                              )
                            }
                            className="text-[#DCD5FF] hover:text-[#F8F9FF] hover:underline whitespace-nowrap"
                          >
                            Explain This to Me
                          </button>
                        </div>
                      </div>

                      <blockquote className="rounded-lg border border-white/8 bg-[#101426] p-3.5 font-mono text-xs leading-relaxed text-[#F8F9FF]/95">
                        "{prov.verbatimText}"
                      </blockquote>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#DCD5FF]/50 font-mono tabular-nums">
                        <span>{prov.pageOrLocation}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Offsets [{prov.charStart}..{prov.charEnd}]
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Classification: {prov.obligationType}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="py-12 text-center space-y-2">
              <BookOpen className="h-8 w-8 mx-auto text-[#DCD5FF]/40" />
              <p className="text-sm text-[#DCD5FF]/70">No statutory documents match your current filters.</p>
            </div>
          )}
        </div>
      </div>

      {/* Upload Statute Modal */}
      {uploadOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090C18]/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Upload Regulatory Statute"
        >
          <form
            onSubmit={handleUploadSubmit}
            className="w-full max-w-xl rounded-xl border border-white/12 bg-[#171A2B] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-base font-semibold text-[#F8F9FF]">Upload Statutory Corpus Document</h3>
                <p className="text-xs text-[#DCD5FF]/65">
                  Provisions are indexed verbatim with SHA-256 provenance. Existing documents are never silently overwritten.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                className="text-[#DCD5FF]/60 hover:text-[#F8F9FF]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {uploadError && (
              <div className="rounded-lg border border-[#F16D78]/40 bg-[#F16D78]/10 p-3 text-xs text-[#F16D78]">
                {uploadError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#DCD5FF]">Framework Code *</label>
                <input
                  required
                  value={fwCode}
                  onChange={(e) => setFwCode(e.target.value)}
                  placeholder="e.g., DORA_EU or MAS_TRM"
                  className="w-full rounded-lg border border-white/12 bg-[#101426] px-3 py-2 text-sm text-[#F8F9FF]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#DCD5FF]">Statute Title *</label>
                <input
                  required
                  value={fwName}
                  onChange={(e) => setFwName(e.target.value)}
                  placeholder="e.g., EU Digital Operational Resilience Act"
                  className="w-full rounded-lg border border-white/12 bg-[#101426] px-3 py-2 text-sm text-[#F8F9FF]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#DCD5FF]">Jurisdiction</label>
                <input
                  value={jurisdiction}
                  onChange={(e) => setJurisdiction(e.target.value)}
                  placeholder="e.g., Singapore / European Union"
                  className="w-full rounded-lg border border-white/12 bg-[#101426] px-3 py-2 text-sm text-[#F8F9FF]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-[#DCD5FF]">Version & Effective Date</label>
                <div className="flex gap-2">
                  <input
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    placeholder="v1.0"
                    className="w-1/2 rounded-lg border border-white/12 bg-[#101426] px-3 py-2 text-sm text-[#F8F9FF]"
                  />
                  <input
                    type="date"
                    value={effectiveDate}
                    onChange={(e) => setEffectiveDate(e.target.value)}
                    className="w-1/2 rounded-lg border border-white/12 bg-[#101426] px-3 py-2 text-sm text-[#F8F9FF]"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#DCD5FF]">
                Optional: Mark Existing Version as Superseded
              </label>
              <select
                value={supersededDocId}
                onChange={(e) => setSupersededDocId(e.target.value)}
                className="w-full rounded-lg border border-white/12 bg-[#101426] px-3 py-2 text-sm text-[#F8F9FF]"
              >
                <option value="">New standalone statute (supersedes nothing)</option>
                {statutes
                  .filter((s) => !s.isSuperseded && s.ownerUid !== 'SYSTEM_CORPUS')
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      Supersedes: {s.frameworkCode} ({s.version})
                    </option>
                  ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#DCD5FF]">
                Upload Statute File (PDF, DOCX, TXT) OR Paste Statutory Text
              </label>
              <input
                type="file"
                accept=".pdf,.docx,.txt,.md"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                className="block w-full text-xs text-[#DCD5FF] file:mr-3 file:rounded-md file:border-0 file:bg-[#8875FF]/20 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[#F8F9FF]"
              />
              {!selectedFile && (
                <textarea
                  rows={5}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Paste exact statutory articles or sections here..."
                  className="w-full rounded-lg border border-white/12 bg-[#101426] px-3 py-2 text-xs font-mono text-[#F8F9FF]"
                />
              )}
            </div>

            <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                className="rounded-lg border border-white/12 px-4 py-2 text-xs font-medium text-[#DCD5FF]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="inline-flex items-center gap-2 rounded-lg bg-[#8875FF] px-4 py-2 text-xs font-medium text-[#F8F9FF] hover:bg-[#7661FF] disabled:opacity-50"
              >
                {uploading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{uploading ? 'Indexing Verbatim Provisions...' : 'Index Statute'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
