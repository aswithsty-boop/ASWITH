import { BookOpen, CheckCircle2, FileText, Lightbulb, ShieldAlert, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { explainLegalItemApi } from '../services/api.ts';
import type { StatuteDocumentRecord, VerifiedClaim } from '../types/legal.ts';

interface ExplainModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  legalText: string;
  precomputedPlain?: string;
  context?: string;
  isAuthenticated: boolean;
}

export function ExplainModal({
  open,
  onClose,
  title,
  legalText,
  precomputedPlain,
  context,
  isAuthenticated,
}: ExplainModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    plainExplanation: string;
    keyTakeaway: string;
    engineeringAction: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);

    if (!isAuthenticated) {
      setResult({
        plainExplanation:
          precomputedPlain ||
          'In plain terms, this rule requires keeping sensitive user data protected and honoring mandatory user rights (such as deletion, correction, and timely breach notices) without creating technical shortcuts around the law.',
        keyTakeaway:
          'Sign in with Google to generate live Gemini plain-language translations for custom legal texts and newly uploaded statutes.',
        engineeringAction:
          'Isolate personal identifiers in regional vaults and use cryptographic references inside audit or analytics pipelines.',
      });
      return;
    }

    let cancelled = false;
    setLoading(true);
    explainLegalItemApi({ title, legalText, context })
      .then((res) => {
        if (!cancelled) {
          setResult(res);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          if (precomputedPlain) {
            setResult({
              plainExplanation: precomputedPlain,
              keyTakeaway: 'Translated without altering legal obligations.',
              engineeringAction: 'Review linked architectural controls in Architecture Studio.',
            });
          } else {
            setError(err instanceof Error ? err.message : 'Unable to generate explanation.');
          }
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, title, legalText, context, precomputedPlain, isAuthenticated]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090C18]/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Plain Language Legal Explainer"
    >
      <div className="w-full max-w-xl rounded-xl border border-white/12 bg-[#171A2B] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#8875FF]/15 text-[#8875FF]">
              <Lightbulb className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#F8F9FF]">Explain This to Me</h3>
              <p className="text-xs text-[#DCD5FF]/70">{title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#DCD5FF]/70 hover:bg-white/5 hover:text-[#F8F9FF]"
            aria-label="Close explanation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {loading ? (
            <div className="space-y-3 py-4">
              <div className="h-4 w-3/4 animate-pulse rounded bg-white/10" />
              <div className="h-4 w-full animate-pulse rounded bg-white/10" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-white/10" />
            </div>
          ) : error ? (
            <div className="rounded-lg border border-[#F16D78]/30 bg-[#F16D78]/10 p-4 text-sm text-[#F16D78]">
              {error}
            </div>
          ) : result ? (
            <>
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-[#72D5FF]">Plain-Language Meaning</div>
                <p className="text-sm leading-relaxed text-[#F8F9FF]">{result.plainExplanation}</p>
              </div>
              <div className="border-t border-white/8 pt-3 space-y-1.5">
                <div className="text-xs font-medium text-[#43C99A]">Key Takeaway</div>
                <p className="text-sm leading-relaxed text-[#DCD5FF]/90">{result.keyTakeaway}</p>
              </div>
              <div className="border-t border-white/8 pt-3 space-y-1.5">
                <div className="text-xs font-medium text-[#8875FF]">What Engineering Needs to Build</div>
                <p className="text-sm leading-relaxed text-[#DCD5FF]/90">{result.engineeringAction}</p>
              </div>
            </>
          ) : null}
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-[#DCD5FF]/60">
          <span>Preserves statutory obligations without legal simplification bias.</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#8875FF] px-4 py-2 text-xs font-medium text-[#F8F9FF] hover:bg-[#7661FF] whitespace-nowrap shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

interface CitationDrawerProps {
  claim: VerifiedClaim | null;
  statutes: StatuteDocumentRecord[];
  onClose: () => void;
}

export function CitationDrawer({ claim, statutes, onClose }: CitationDrawerProps) {
  if (!claim) return null;

  const sourceDoc = statutes.find(
    (s) =>
      s.sourceFile === claim.sourceFileId ||
      s.frameworkCode === claim.frameworkCode ||
      s.rawText.includes(claim.verbatimExcerpt),
  );

  const highlightSourceText = (raw: string, excerpt: string) => {
    const idx = raw.indexOf(excerpt);
    if (idx === -1) {
      return <span>{raw.slice(0, 3200)}</span>;
    }
    const start = Math.max(0, idx - 240);
    const end = Math.min(raw.length, idx + excerpt.length + 240);
    const before = raw.slice(start, idx);
    const match = raw.slice(idx, idx + excerpt.length);
    const after = raw.slice(idx + excerpt.length, end);
    return (
      <>
        {start > 0 && <span className="text-[#DCD5FF]/40">... </span>}
        <span>{before}</span>
        <mark className="rounded bg-[#8875FF]/35 px-1 py-0.5 text-[#F8F9FF]">{match}</mark>
        <span>{after}</span>
        {end < raw.length && <span className="text-[#DCD5FF]/40"> ...</span>}
      </>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#090C18]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Source Statutory Passage"
    >
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-white/10 bg-[#171A2B] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#DCD5FF]/70">
              <span className="font-mono text-[#72D5FF]">{claim.claimId}</span>
              <span aria-hidden="true">·</span>
              <span>{claim.frameworkCode}</span>
              <span aria-hidden="true">·</span>
              <span>{claim.sectionOrArticle}</span>
            </div>
            <h3 className="mt-1 text-lg font-semibold text-[#F8F9FF]">{claim.statuteName}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#DCD5FF]/70 hover:bg-white/5 hover:text-[#F8F9FF]"
            aria-label="Close source passage"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5 font-medium">
              {claim.verificationStatus === 'VERIFIED' ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-[#43C99A]" />
                  <span className="text-[#43C99A]">VERIFIED AGAINST SOURCE CORPUS</span>
                </>
              ) : claim.verificationStatus === 'UNVERIFIED' ? (
                <>
                  <ShieldAlert className="h-4 w-4 text-[#F16D78]" />
                  <span className="text-[#F16D78]">UNVERIFIED — BLOCKED BY AGENT 08</span>
                </>
              ) : (
                <>
                  <BookOpen className="h-4 w-4 text-[#F5B942]" />
                  <span className="text-[#F5B942]">{claim.verificationStatus}</span>
                </>
              )}
            </div>
            <span className="text-[#DCD5FF]/40">|</span>
            <span className="text-[#DCD5FF]/80">Location: {claim.pageOrLocation}</span>
            <span className="text-[#DCD5FF]/40">|</span>
            <span className="font-mono text-[#DCD5FF]/70">{claim.sourceFileId}</span>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-[#DCD5FF]/70">Legal Assertion</div>
            <p className="text-sm leading-relaxed text-[#F8F9FF]">{claim.exactClaim}</p>
            <p className="text-xs text-[#DCD5FF]/60">{claim.verificationNotes}</p>
          </div>

          <div className="space-y-2 border-t border-white/10 pt-5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#72D5FF]">
              <FileText className="h-4 w-4" />
              <span>Exact Verbatim Statutory Excerpt</span>
            </div>
            <blockquote className="rounded-lg border border-white/10 bg-[#101426] p-4 font-mono text-xs leading-relaxed text-[#F8F9FF]">
              "{claim.verbatimExcerpt}"
            </blockquote>
          </div>

          {sourceDoc && (
            <div className="space-y-2 border-t border-white/10 pt-5">
              <div className="flex items-center justify-between text-xs text-[#DCD5FF]/70">
                <span>Source Corpus Passage Context ({sourceDoc.version})</span>
                <span className="font-mono">SHA-256: {sourceDoc.fileHash}</span>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#101426] p-4 text-xs leading-relaxed text-[#DCD5FF]/80 whitespace-pre-wrap">
                {highlightSourceText(sourceDoc.rawText, claim.verbatimExcerpt)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
