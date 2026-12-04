import { AlertOctagon, CheckCircle2, ExternalLink, Lightbulb, Lock, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import type { AnalysisRecord, ArchitectureNode, VerifiedClaim } from '../types/legal.ts';

interface ArchitectureStudioProps {
  analysis: AnalysisRecord | null;
  onOpenCitation: (claim: VerifiedClaim) => void;
  onExplain: (title: string, legalText: string) => void;
}

export function ArchitectureStudio({
  analysis,
  onOpenCitation,
  onExplain,
}: ArchitectureStudioProps) {
  const [variantKey, setVariantKey] = useState<'current' | 'proposed' | 'alternative'>('proposed');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  if (!analysis) {
    return (
      <div className="rounded-xl border border-white/10 bg-[#171A2B] p-12 text-center">
        <p className="text-sm text-[#DCD5FF]/70">
          Select or run an analysis to inspect interactive legal-engineering architecture diagrams.
        </p>
      </div>
    );
  }

  const activeVariant = analysis.architectures[variantKey];
  const selectedNode: ArchitectureNode | null =
    activeVariant.nodes.find((n) => n.id === selectedNodeId) || activeVariant.nodes[0] || null;

  const findClaim = (claimId: string): VerifiedClaim | undefined =>
    analysis.claims.find((c) => c.claimId === claimId);

  const nodeColor = (riskState: ArchitectureNode['riskState']) => {
    if (riskState === 'conflict') return { stroke: '#F16D78', bg: '#2A1824', label: '#F16D78' };
    if (riskState === 'warning') return { stroke: '#F5B942', bg: '#262019', label: '#F5B942' };
    return { stroke: '#43C99A', bg: '#132626', label: '#43C99A' };
  };

  return (
    <div className="space-y-6">
      {/* Header + Mode Switcher */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-white/10 pb-5">
        <div>
          <h1 className="text-2xl font-semibold text-[#F8F9FF]">Architecture Studio</h1>
          <p className="text-sm text-[#DCD5FF]/70">
            Interactive node topology separating mandatory statutory requirements from technical engineering choices.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#171A2B] p-1 shrink-0">
          {(
            [
              { key: 'current', label: 'Current Architecture' },
              { key: 'proposed', label: 'Proposed Compliant' },
              { key: 'alternative', label: 'Alternative (ZK/Enclave)' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setVariantKey(tab.key);
                setSelectedNodeId(null);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                variantKey === tab.key
                  ? 'bg-[#8875FF] text-[#F8F9FF]'
                  : 'text-[#DCD5FF]/70 hover:text-[#F8F9FF]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Variant Overview & Assumptions */}
      <div className="rounded-xl border border-white/10 bg-[#171A2B] p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#F8F9FF]">{activeVariant.title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#DCD5FF]/85">{activeVariant.summary}</p>
          </div>
          <button
            type="button"
            onClick={() => onExplain(activeVariant.title, activeVariant.summary)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#8875FF]/40 bg-[#8875FF]/12 px-3 py-1.5 text-xs font-medium text-[#F8F9FF] hover:bg-[#8875FF]/25 whitespace-nowrap shrink-0"
          >
            <Lightbulb className="h-3.5 w-3.5 text-[#8875FF]" />
            <span>Explain This to Me</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-white/8 pt-4 text-xs">
          <div className="space-y-1">
            <div className="font-medium text-[#72D5FF]">Legal Assumptions</div>
            <ul className="space-y-1 text-[#DCD5FF]/75 list-disc pl-4">
              {activeVariant.legalAssumptions.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-1">
            <div className="font-medium text-[#F5B942]">Engineering Limitations</div>
            <ul className="space-y-1 text-[#DCD5FF]/75 list-disc pl-4">
              {activeVariant.limitations.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-1">
            <div className="font-medium text-[#F16D78]">Residual Risks</div>
            <ul className="space-y-1 text-[#DCD5FF]/75 list-disc pl-4">
              {activeVariant.residualRisks.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Interactive SVG Canvas + Node Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#101426] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-[#DCD5FF]/65 pb-3 border-b border-white/8">
            <span>Click any component node to inspect statutory evidence & controls</span>
            <div className="flex items-center gap-4">
              <span className="text-[#43C99A]">Nominal</span>
              <span className="text-[#F5B942]">Warning</span>
              <span className="text-[#F16D78]">Conflict</span>
            </div>
          </div>

          <div className="overflow-x-auto py-2">
            <svg
              viewBox="0 0 880 340"
              className="w-full min-w-[640px] h-auto select-none"
              role="img"
              aria-label={activeVariant.title}
            >
              <defs>
                <marker
                  id="arrow-nominal"
                  markerWidth="8"
                  markerHeight="8"
                  refX="7"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0,1 L7,4 L0,7 Z" fill="#72D5FF" />
                </marker>
                <marker
                  id="arrow-conflict"
                  markerWidth="8"
                  markerHeight="8"
                  refX="7"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0,1 L7,4 L0,7 Z" fill="#F16D78" />
                </marker>
              </defs>

              {/* Subtle Blueprint Grid */}
              <pattern id="arch-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path
                  d="M 24 0 L 0 0 0 24"
                  fill="none"
                  stroke="rgba(220,213,255,0.04)"
                  strokeWidth="1"
                />
              </pattern>
              <rect width="880" height="340" fill="url(#arch-grid)" />

              {/* Edges */}
              {activeVariant.edges.map((edge) => {
                const fromNode = activeVariant.nodes.find((n) => n.id === edge.from);
                const toNode = activeVariant.nodes.find((n) => n.id === edge.to);
                if (!fromNode || !toNode) return null;
                const x1 = fromNode.x + 85;
                const y1 = fromNode.y + 28;
                const x2 = toNode.x + 85;
                const y2 = toNode.y + 28;
                const midX = (x1 + x2) / 2;
                const midY = (y1 + y2) / 2;
                const strokeColor = edge.hasConflict ? '#F16D78' : edge.crossBorder ? '#F5B942' : '#72D5FF';

                return (
                  <g key={edge.id}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={strokeColor}
                      strokeWidth={edge.hasConflict ? 2 : 1.5}
                      strokeDasharray={edge.crossBorder ? '5 4' : undefined}
                      markerEnd={edge.hasConflict ? 'url(#arrow-conflict)' : 'url(#arrow-nominal)'}
                      opacity={0.85}
                    />
                    <rect
                      x={midX - 54}
                      y={midY - 10}
                      width="108"
                      height="18"
                      rx="4"
                      fill="#171A2B"
                      stroke="rgba(255,255,255,0.1)"
                    />
                    <text
                      x={midX}
                      y={midY + 2}
                      textAnchor="middle"
                      fontSize="9"
                      fill="#DCD5FF"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {edge.label.slice(0, 20)}
                    </text>
                  </g>
                );
              })}

              {/* Nodes */}
              {activeVariant.nodes.map((node) => {
                const isSelected = selectedNode?.id === node.id;
                const colors = nodeColor(node.riskState);
                return (
                  <g
                    key={node.id}
                    onClick={() => setSelectedNodeId(node.id)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={node.x}
                      y={node.y}
                      width="170"
                      height="56"
                      rx="8"
                      fill={isSelected ? '#232844' : colors.bg}
                      stroke={isSelected ? '#8875FF' : colors.stroke}
                      strokeWidth={isSelected ? 2 : 1.2}
                    />
                    <text
                      x={node.x + 10}
                      y={node.y + 21}
                      fontSize="11"
                      fontWeight="600"
                      fill="#F8F9FF"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {node.label.slice(0, 23)}
                    </text>
                    <text
                      x={node.x + 10}
                      y={node.y + 39}
                      fontSize="9.5"
                      fill={colors.label}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {node.regionTag.slice(0, 24)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Selected Node Inspector */}
        <div className="lg:col-span-5 rounded-xl border border-white/10 bg-[#171A2B] p-6 space-y-4">
          {selectedNode ? (
            <>
              <div className="border-b border-white/10 pb-3 flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-mono text-[#72D5FF]">
                    {selectedNode.category.toUpperCase()} · {selectedNode.regionTag}
                  </div>
                  <h3 className="text-base font-semibold text-[#F8F9FF] mt-0.5">
                    {selectedNode.label}
                  </h3>
                </div>
                <span
                  className={`text-xs font-medium uppercase ${
                    selectedNode.riskState === 'conflict'
                      ? 'text-[#F16D78]'
                      : selectedNode.riskState === 'warning'
                        ? 'text-[#F5B942]'
                        : 'text-[#43C99A]'
                  }`}
                >
                  {selectedNode.riskState}
                </span>
              </div>

              <div className="space-y-1">
                <div className="text-xs font-medium text-[#DCD5FF]/70">Component Purpose</div>
                <p className="text-xs leading-relaxed text-[#F8F9FF]/90">{selectedNode.purpose}</p>
              </div>

              <div className="space-y-1.5 border-t border-white/8 pt-3">
                <div className="text-xs font-medium text-[#72D5FF]">
                  Legal Mandate vs. Engineering Choice
                </div>
                <div className="grid grid-cols-1 gap-2 text-xs">
                  <div className="rounded-lg bg-[#101426] p-3">
                    <div className="font-medium text-[#43C99A] mb-1">Statutory Legal Mandates</div>
                    <ul className="list-disc pl-4 space-y-0.5 text-[#DCD5FF]/85">
                      {selectedNode.legalRequirementVsChoice.legalMandates.map((m, i) => (
                        <li key={i}>{m}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-lg bg-[#101426] p-3">
                    <div className="font-medium text-[#8875FF] mb-1">Engineering Choices</div>
                    <ul className="list-disc pl-4 space-y-0.5 text-[#DCD5FF]/85">
                      {selectedNode.legalRequirementVsChoice.engineeringChoices.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 border-t border-white/8 pt-3">
                <div className="text-xs font-medium text-[#DCD5FF]/70">
                  Technical Controls & Recommendations
                </div>
                <div className="text-xs text-[#DCD5FF]/85">
                  Controls: {selectedNode.technicalControls.join(' · ')}
                </div>
                <ul className="list-disc pl-4 text-xs text-[#DCD5FF]/80 space-y-0.5">
                  {selectedNode.implementationRecommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>

              {selectedNode.applicableEvidence.length > 0 && (
                <div className="space-y-1.5 border-t border-white/8 pt-3">
                  <div className="text-xs font-medium text-[#DCD5FF]/70">
                    Supporting Statutory Evidence
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedNode.applicableEvidence.map((ev, idx) => {
                      const clm = findClaim(ev.claimId);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => clm && onOpenCitation(clm)}
                          disabled={!clm}
                          className="inline-flex items-center gap-1 rounded-md border border-white/12 bg-[#101426] px-2.5 py-1 font-mono text-xs text-[#72D5FF] hover:border-[#8875FF] disabled:opacity-60"
                        >
                          <span>
                            {ev.claimId}: {ev.statute} {ev.section}
                          </span>
                          {clm && <ExternalLink className="h-3 w-3" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="text-xs text-[#DCD5FF]/60">Click a node in the diagram to inspect details.</p>
          )}
        </div>
      </div>

      {/* Immutable Mandatory-Rights Protection Layer */}
      <div className="rounded-xl border border-white/10 bg-[#171A2B] p-6 space-y-4">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <Lock className="h-5 w-5 text-[#43C99A]" />
            <div>
              <h2 className="text-base font-semibold text-[#F8F9FF]">
                Immutable Mandatory-Rights Protection Audit
              </h2>
              <p className="text-xs text-[#DCD5FF]/65">
                Automatically blocks architectural shortcuts that weaken erasure, breach deadlines, access, correction, or consent rights.
              </p>
            </div>
          </div>
        </div>

        <div className="divide-y divide-white/8">
          {analysis.mandatoryRightsAudit.map((item) => (
            <div key={item.checkId} className="py-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-4 space-y-1">
                <div className="flex items-center gap-2 text-xs">
                  {item.decision === 'WORKAROUND_REJECTED' ? (
                    <span className="inline-flex items-center gap-1 font-medium text-[#F16D78]">
                      <AlertOctagon className="h-3.5 w-3.5" />
                      WORKAROUND REJECTED
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-medium text-[#43C99A]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      RIGHTS PROTECTED
                    </span>
                  )}
                  {item.requiresHumanReview && (
                    <span className="text-[#F5B942]">· Human Counsel Review Required</span>
                  )}
                </div>
                <div className="text-sm font-medium text-[#F8F9FF]">{item.rightName}</div>
                <div className="font-mono text-xs text-[#DCD5FF]/60">{item.sectionOrArticle}</div>
              </div>

              <div className="lg:col-span-4 space-y-1 text-xs">
                <div className="font-medium text-[#DCD5FF]/70">Evaluated Approach</div>
                <p className="text-[#DCD5FF]/85">{item.evaluatedWorkaround}</p>
                <p className="text-[#DCD5FF]/60">{item.rationale}</p>
              </div>

              <div className="lg:col-span-4 space-y-1 text-xs">
                <div className="font-medium text-[#43C99A] flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Compliant Engineering Alternative</span>
                </div>
                <p className="text-[#F8F9FF]/90">{item.compliantAlternative}</p>
                <div className="font-mono text-[#72D5FF]">Evidence: {item.verifiedEvidence}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
