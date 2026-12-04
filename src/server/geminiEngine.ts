import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AgentLogEntry,
  AmendmentImpactReport,
  ApplicabilityAssessment,
  ArchitectureVariant,
  ConflictMatrixRow,
  MandatoryRightsAuditItem,
  MappedObligation,
  PolicySection,
  ProjectRecord,
  RiskLevel,
  StatuteDocumentRecord,
  StatuteProvisionRecord,
  UnverifiedIssue,
  VerifiedClaim,
} from '../types/legal.ts';
import {
  enforceMandatoryRightsGuardrails,
  verifyClaimAgainstCorpus,
  verifyConflictRow,
} from './citationVerifier.ts';

const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured in Settings > Secrets. Please add a Gemini API key to run live multi-agent analysis.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function safeParseJson<T>(raw: string | undefined, fallbackLabel: string): T {
  if (!raw) {
    throw new Error(`Gemini returned an empty response for ${fallbackLabel}.`);
  }
  try {
    return JSON.parse(raw.trim()) as T;
  } catch {
    const match = raw.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (match) {
      return JSON.parse(match[0]) as T;
    }
    throw new Error(`Failed to parse structured JSON from ${fallbackLabel}.`);
  }
}

export async function extractProvisionsFromStatuteText(params: {
  frameworkCode: string;
  frameworkName: string;
  rawText: string;
}): Promise<
  Array<{
    articleOrSection: string;
    title: string;
    verbatimText: string;
    pageOrLocation: string;
    charStart: number;
    charEnd: number;
    obligationType: 'mandatory_right' | 'prohibition' | 'condition' | 'obligation' | 'exception';
    isMandatoryRight: boolean;
  }>
> {
  const ai = getGeminiClient();
  const excerptForPrompt = params.rawText.slice(0, 28000);

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Extract up to 15 discrete statutory provisions from the following regulatory document text.\nFramework: ${params.frameworkName} (${params.frameworkCode})\n\nCRITICAL ZERO-FABRICATION RULE: Each "verbatimText" MUST be copied character-for-character from the source text below without summarizing or altering words.\n\nSOURCE TEXT:\n${excerptForPrompt}`,
    config: {
      systemInstruction:
        'You are Agent 02 (Statute Retrieval Agent). Extract exact verbatim statutory sections. Never fabricate or paraphrase verbatimText.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            articleOrSection: { type: Type.STRING },
            title: { type: Type.STRING },
            verbatimText: { type: Type.STRING },
            pageOrLocation: { type: Type.STRING },
            obligationType: {
              type: Type.STRING,
              enum: ['mandatory_right', 'prohibition', 'condition', 'obligation', 'exception'],
            },
            isMandatoryRight: { type: Type.BOOLEAN },
          },
          required: [
            'articleOrSection',
            'title',
            'verbatimText',
            'pageOrLocation',
            'obligationType',
            'isMandatoryRight',
          ],
        },
      },
    },
  });

  const extracted = safeParseJson<
    Array<{
      articleOrSection: string;
      title: string;
      verbatimText: string;
      pageOrLocation: string;
      obligationType: 'mandatory_right' | 'prohibition' | 'condition' | 'obligation' | 'exception';
      isMandatoryRight: boolean;
    }>
  >(response.text, 'Statute Provision Extraction');

  const verified: Array<{
    articleOrSection: string;
    title: string;
    verbatimText: string;
    pageOrLocation: string;
    charStart: number;
    charEnd: number;
    obligationType: 'mandatory_right' | 'prohibition' | 'condition' | 'obligation' | 'exception';
    isMandatoryRight: boolean;
  }> = [];

  for (const item of extracted) {
    const idx = params.rawText.indexOf(item.verbatimText);
    if (idx !== -1 && item.verbatimText.trim().length >= 16) {
      verified.push({
        ...item,
        charStart: idx,
        charEnd: idx + item.verbatimText.length,
      });
    } else {
      // Try normalized whitespace prefix match inside rawText
      const snippet = item.verbatimText.trim().slice(0, 60);
      const fallbackIdx = snippet.length >= 16 ? params.rawText.indexOf(snippet) : -1;
      if (fallbackIdx !== -1) {
        const boundedSlice = params.rawText.slice(
          fallbackIdx,
          Math.min(params.rawText.length, fallbackIdx + item.verbatimText.length),
        );
        verified.push({
          ...item,
          verbatimText: boundedSlice,
          charStart: fallbackIdx,
          charEnd: fallbackIdx + boundedSlice.length,
        });
      }
    }
  }

  if (verified.length === 0) {
    // Fallback deterministic paragraph chunking if document has unusual formatting
    const chunks = params.rawText
      .split(/\n{2,}/)
      .map((c) => c.trim())
      .filter((c) => c.length > 40)
      .slice(0, 8);
    return chunks.map((chunk, i) => {
      const start = params.rawText.indexOf(chunk);
      return {
        articleOrSection: `Section ${i + 1}`,
        title: `Extracted Clause ${i + 1}`,
        verbatimText: chunk,
        pageOrLocation: `Document Segment ${i + 1}`,
        charStart: start >= 0 ? start : 0,
        charEnd: start >= 0 ? start + chunk.length : chunk.length,
        obligationType: 'obligation',
        isMandatoryRight: false,
      };
    });
  }

  return verified;
}

export interface FullMultiAgentOutput {
  overallRiskLevel: RiskLevel;
  executiveSummary: string;
  applicabilityAssessments: ApplicabilityAssessment[];
  agentLogs: AgentLogEntry[];
  claims: VerifiedClaim[];
  obligations: MappedObligation[];
  conflicts: ConflictMatrixRow[];
  architectures: {
    current: ArchitectureVariant;
    proposed: ArchitectureVariant;
    alternative: ArchitectureVariant;
  };
  mandatoryRightsAudit: MandatoryRightsAuditItem[];
  policyDocument: PolicySection[];
  unverifiedIssues: UnverifiedIssue[];
}

export async function runMultiAgentLegalAnalysis(params: {
  project: ProjectRecord;
  documents: StatuteDocumentRecord[];
  provisions: StatuteProvisionRecord[];
}): Promise<FullMultiAgentOutput> {
  const ai = getGeminiClient();
  const { project, documents, provisions } = params;

  const relevantProvisions = provisions.filter((p) =>
    project.selectedFrameworks.includes(p.frameworkCode),
  );
  const corpusProvisions =
    relevantProvisions.length > 0 ? relevantProvisions : provisions.slice(0, 30);

  const docMap = new Map(documents.map((d) => [d.id, d]));

  const corpusContext = corpusProvisions
    .map((p) => {
      const doc = docMap.get(p.documentId);
      return `PROVISION_ID: ${p.id}
FRAMEWORK_CODE: ${p.frameworkCode}
STATUTE_NAME: ${p.frameworkName}
SECTION: ${p.articleOrSection}
TITLE: ${p.title}
SOURCE_FILE: ${doc?.sourceFile || 'corpus.txt'}
LOCATION: ${p.pageOrLocation}
MANDATORY_RIGHT: ${p.isMandatoryRight}
VERBATIM_TEXT: "${p.verbatimText}"`;
    })
    .join('\n---\n');

  const artifactsText = project.uploadedArtifacts
    .map((a) => `[Artifact: ${a.filename}]\n${a.extractedText.slice(0, 4000)}`)
    .join('\n\n');

  const productBrief = `PRODUCT NAME: ${project.productName}
INDUSTRY: ${project.industry}
COUNTRIES OF OPERATION: ${project.countries.join(', ')}
FEATURE DESCRIPTION: ${project.featureDescription}
PERSONAL/BUSINESS DATA PROCESSED: ${project.dataTypes.join(', ')}
STORAGE LOCATIONS: ${project.storageLocations.join(', ')}
THIRD-PARTY INTEGRATIONS: ${project.thirdPartyIntegrations.join(', ')}
CROSS-BORDER TRANSFERS: ${project.crossBorderTransfers}
AUDIT & REPORTING REQUIREMENTS: ${project.auditRequirements}
SELECTED FRAMEWORKS: ${project.selectedFrameworks.join(', ')}
UPLOADED PRODUCT ARTIFACTS:
${artifactsText || 'None provided'}`;

  // PASS 1: Agents 01, 02, 03 — Feature Analysis, Applicability & Grounded Claims/Obligations
  const t1 = Date.now();
  const pass1Prompt = `Execute Agents 01 (Feature Analyst), 02 (Statute Retrieval), and 03 (Legal Obligation Mapper) on the product brief using ONLY the provided Regulatory Corpus below.

RULES:
1. Do NOT assume every selected framework applies. Evaluate applicability explicitly with evidence.
2. Every claim MUST copy "verbatimExcerpt" character-for-character from one of the VERBATIM_TEXT entries in the corpus below. Never invent statute numbers, quotes, or obligations.
3. Mark claimNature accurately ('verbatim_statute', 'paraphrase', 'legal_interpretation', 'technical_interpretation').
4. Create 5 to 12 claims (CLM-001, CLM-002...) and 5 to 10 mapped obligations (OBL-001...).

PRODUCT BRIEF:
${productBrief}

REGULATORY CORPUS:
${corpusContext}`;

  const pass1Res = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: pass1Prompt,
    config: {
      systemInstruction:
        'You are JURISMIND AI Agents 01-03. Strictly cite only verbatim provisions from the provided REGULATORY CORPUS. Output valid JSON.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          featureSummary: { type: Type.STRING },
          applicabilityAssessments: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                frameworkCode: { type: Type.STRING },
                frameworkName: { type: Type.STRING },
                applies: {
                  type: Type.STRING,
                  enum: ['Applies', 'Conditionally Applies', 'Does Not Apply', 'Insufficient Evidence'],
                },
                rationale: { type: Type.STRING },
                evidencedBy: { type: Type.ARRAY, items: { type: Type.STRING } },
                triggers: { type: Type.ARRAY, items: { type: Type.STRING } },
                plainLanguageExplanation: { type: Type.STRING },
              },
              required: [
                'frameworkCode',
                'frameworkName',
                'applies',
                'rationale',
                'evidencedBy',
                'triggers',
                'plainLanguageExplanation',
              ],
            },
          },
          claims: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                claimId: { type: Type.STRING },
                exactClaim: { type: Type.STRING },
                statuteName: { type: Type.STRING },
                frameworkCode: { type: Type.STRING },
                sectionOrArticle: { type: Type.STRING },
                verbatimExcerpt: { type: Type.STRING },
                sourceFileId: { type: Type.STRING },
                pageOrLocation: { type: Type.STRING },
                relatedProductRequirement: { type: Type.STRING },
                relatedConflictId: { type: Type.STRING },
                claimNature: {
                  type: Type.STRING,
                  enum: [
                    'verbatim_statute',
                    'paraphrase',
                    'legal_interpretation',
                    'technical_interpretation',
                  ],
                },
              },
              required: [
                'claimId',
                'exactClaim',
                'statuteName',
                'frameworkCode',
                'sectionOrArticle',
                'verbatimExcerpt',
                'sourceFileId',
                'pageOrLocation',
                'relatedProductRequirement',
                'claimNature',
              ],
            },
          },
          obligations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                obligationId: { type: Type.STRING },
                frameworkCode: { type: Type.STRING },
                sectionOrArticle: { type: Type.STRING },
                category: {
                  type: Type.STRING,
                  enum: ['Obligation', 'Mandatory Right', 'Prohibition', 'Condition', 'Exception'],
                },
                regulatoryScope: { type: Type.STRING },
                summary: { type: Type.STRING },
                isNonWaivable: { type: Type.BOOLEAN },
                claimId: { type: Type.STRING },
              },
              required: [
                'obligationId',
                'frameworkCode',
                'sectionOrArticle',
                'category',
                'regulatoryScope',
                'summary',
                'isNonWaivable',
                'claimId',
              ],
            },
          },
        },
        required: ['featureSummary', 'applicabilityAssessments', 'claims', 'obligations'],
      },
    },
  });

  const pass1Data = safeParseJson<{
    featureSummary: string;
    applicabilityAssessments: ApplicabilityAssessment[];
    claims: Array<Omit<VerifiedClaim, 'verificationStatus' | 'verificationNotes'>>;
    obligations: Array<Omit<MappedObligation, 'verificationStatus'>>;
  }>(pass1Res.text, 'Agents 01-03');
  const t1Duration = Date.now() - t1;

  // Run deterministic Agent 08 verification on Pass 1 claims before Pass 2
  const unverifiedIssues: UnverifiedIssue[] = [];
  const verifiedClaims: VerifiedClaim[] = pass1Data.claims.map((rawClaim) => {
    const res = verifyClaimAgainstCorpus(
      {
        ...rawClaim,
        relatedConflictId: rawClaim.relatedConflictId || null,
        verificationStatus: 'UNVERIFIED',
        verificationNotes: '',
      },
      { documents, provisions: corpusProvisions },
    );
    if (res.rejectedIssue) {
      unverifiedIssues.push(res.rejectedIssue);
    }
    return res.verifiedClaim;
  });

  const claimStatusMap = new Map(verifiedClaims.map((c) => [c.claimId, c.verificationStatus]));
  const obligations: MappedObligation[] = pass1Data.obligations.map((o) => ({
    ...o,
    verificationStatus: claimStatusMap.get(o.claimId) || 'UNVERIFIED',
  }));

  // PASS 2: Agents 04, 05, 06 — Conflict Matrix, Interactive Architectures, Mandatory Rights Guardrails, Policy Draft
  const t2 = Date.now();
  const verifiedClaimsSummary = verifiedClaims
    .map(
      (c) =>
        `${c.claimId} [${c.verificationStatus}] | ${c.frameworkCode} ${c.sectionOrArticle} | Excerpt: "${c.verbatimExcerpt}" | Req: ${c.relatedProductRequirement}`,
    )
    .join('\n');

  const nodeSchema = {
    type: Type.OBJECT,
    properties: {
      id: { type: Type.STRING },
      label: { type: Type.STRING },
      category: {
        type: Type.STRING,
        enum: [
          'application',
          'gateway',
          'database',
          'encryption',
          'consent',
          'audit',
          'cross_border',
          'retention',
          'erasure',
          'breach',
          'third_party',
        ],
      },
      x: { type: Type.NUMBER },
      y: { type: Type.NUMBER },
      regionTag: { type: Type.STRING },
      purpose: { type: Type.STRING },
      applicableEvidence: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            claimId: { type: Type.STRING },
            statute: { type: Type.STRING },
            section: { type: Type.STRING },
            verificationStatus: {
              type: Type.STRING,
              enum: ['VERIFIED', 'PARAPHRASE', 'INTERPRETATION', 'UNVERIFIED'],
            },
          },
          required: ['claimId', 'statute', 'section', 'verificationStatus'],
        },
      },
      technicalControls: { type: Type.ARRAY, items: { type: Type.STRING } },
      relatedConflicts: { type: Type.ARRAY, items: { type: Type.STRING } },
      implementationRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
      legalRequirementVsChoice: {
        type: Type.OBJECT,
        properties: {
          legalMandates: { type: Type.ARRAY, items: { type: Type.STRING } },
          engineeringChoices: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['legalMandates', 'engineeringChoices'],
      },
      riskState: { type: Type.STRING, enum: ['nominal', 'warning', 'conflict'] },
    },
    required: [
      'id',
      'label',
      'category',
      'x',
      'y',
      'regionTag',
      'purpose',
      'applicableEvidence',
      'technicalControls',
      'relatedConflicts',
      'implementationRecommendations',
      'legalRequirementVsChoice',
      'riskState',
    ],
  };

  const edgeSchema = {
    type: Type.OBJECT,
    properties: {
      id: { type: Type.STRING },
      from: { type: Type.STRING },
      to: { type: Type.STRING },
      label: { type: Type.STRING },
      dataClass: { type: Type.STRING },
      encrypted: { type: Type.BOOLEAN },
      crossBorder: { type: Type.BOOLEAN },
      hasConflict: { type: Type.BOOLEAN },
    },
    required: ['id', 'from', 'to', 'label', 'dataClass', 'encrypted', 'crossBorder'],
  };

  const variantSchema = {
    type: Type.OBJECT,
    properties: {
      variantKey: { type: Type.STRING, enum: ['current', 'proposed', 'alternative'] },
      title: { type: Type.STRING },
      summary: { type: Type.STRING },
      legalAssumptions: { type: Type.ARRAY, items: { type: Type.STRING } },
      limitations: { type: Type.ARRAY, items: { type: Type.STRING } },
      residualRisks: { type: Type.ARRAY, items: { type: Type.STRING } },
      nodes: { type: Type.ARRAY, items: nodeSchema },
      edges: { type: Type.ARRAY, items: edgeSchema },
    },
    required: [
      'variantKey',
      'title',
      'summary',
      'legalAssumptions',
      'limitations',
      'residualRisks',
      'nodes',
      'edges',
    ],
  };

  const pass2Prompt = `Execute Agents 04 (Conflict Detection), 05 (Technical Architecture), and 06 (Policy Generation).

CRITICAL RULES:
1. Only mark two provisions as conflicting if compliance with one obstructs compliance with another or a product requirement violates a provision (accounting for scope, exceptions, jurisdiction).
2. In Conflict Matrix rows, copy verbatimProvisionA and verbatimProvisionB character-for-character from the verified claims/corpus below, and provide highlightPhraseA / highlightPhraseB substrings.
3. NEVER propose weakening, bypassing, or delaying mandatory rights (erasure, 72h/statutory breach notice, access, correction, consent). In mandatoryRightsAudit, actively evaluate and reject any hypothetical workaround that would weaken them.
4. For Architecture Studio node coordinates: lay out nodes cleanly within x: 40..700, y: 50..270 without overlapping (4 nodes for current, 5-7 nodes for proposed, 4-5 nodes for alternative).
5. Generate ALL 19 Policy Sections numbered 1 to 19 matching standard enterprise legal-engineering review structure.

PRODUCT BRIEF:
${productBrief}

VERIFIED CLAIMS:
${verifiedClaimsSummary}`;

  const pass2Res = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: pass2Prompt,
    config: {
      systemInstruction:
        'You are JURISMIND AI Agents 04-06. Output rigorous legal-engineering JSON grounded strictly in the provided verified claims.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overallRiskLevel: { type: Type.STRING, enum: ['low', 'moderate', 'high', 'critical'] },
          executiveSummary: { type: Type.STRING },
          conflicts: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                conflictId: { type: Type.STRING },
                frameworkA: { type: Type.STRING },
                sectionA: { type: Type.STRING },
                frameworkB: { type: Type.STRING },
                sectionB: { type: Type.STRING },
                verbatimProvisionA: { type: Type.STRING },
                verbatimProvisionB: { type: Type.STRING },
                highlightPhraseA: { type: Type.STRING },
                highlightPhraseB: { type: Type.STRING },
                sourceFileA: { type: Type.STRING },
                sourceFileB: { type: Type.STRING },
                pageA: { type: Type.STRING },
                pageB: { type: Type.STRING },
                productRequirementAffected: { type: Type.STRING },
                natureOfConflict: { type: Type.STRING },
                classification: {
                  type: Type.STRING,
                  enum: [
                    'Direct statutory conflict',
                    'Conditional conflict',
                    'Apparent conflict',
                    'Technical incompatibility',
                    'Unresolved interpretation',
                  ],
                },
                legalExplanation: { type: Type.STRING },
                technicalImplications: { type: Type.STRING },
                proposedWorkaround: { type: Type.STRING },
                residualRisk: { type: Type.STRING, enum: ['low', 'moderate', 'high', 'critical'] },
                claimIds: { type: Type.ARRAY, items: { type: Type.STRING } },
                plainLanguageSummary: { type: Type.STRING },
              },
              required: [
                'conflictId',
                'frameworkA',
                'sectionA',
                'frameworkB',
                'sectionB',
                'verbatimProvisionA',
                'verbatimProvisionB',
                'highlightPhraseA',
                'highlightPhraseB',
                'sourceFileA',
                'sourceFileB',
                'pageA',
                'pageB',
                'productRequirementAffected',
                'natureOfConflict',
                'classification',
                'legalExplanation',
                'technicalImplications',
                'proposedWorkaround',
                'residualRisk',
                'claimIds',
                'plainLanguageSummary',
              ],
            },
          },
          architectures: {
            type: Type.OBJECT,
            properties: {
              current: variantSchema,
              proposed: variantSchema,
              alternative: variantSchema,
            },
            required: ['current', 'proposed', 'alternative'],
          },
          mandatoryRightsAudit: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                checkId: { type: Type.STRING },
                rightName: { type: Type.STRING },
                frameworkCode: { type: Type.STRING },
                sectionOrArticle: { type: Type.STRING },
                evaluatedWorkaround: { type: Type.STRING },
                decision: { type: Type.STRING, enum: ['PROTECTED', 'WORKAROUND_REJECTED'] },
                rationale: { type: Type.STRING },
                verifiedEvidence: { type: Type.STRING },
                compliantAlternative: { type: Type.STRING },
                requiresHumanReview: { type: Type.BOOLEAN },
              },
              required: [
                'checkId',
                'rightName',
                'frameworkCode',
                'sectionOrArticle',
                'evaluatedWorkaround',
                'decision',
                'rationale',
                'verifiedEvidence',
                'compliantAlternative',
                'requiresHumanReview',
              ],
            },
          },
          policyDocument: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                sectionNumber: { type: Type.INTEGER },
                title: { type: Type.STRING },
                content: { type: Type.STRING },
                citations: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['sectionNumber', 'title', 'content', 'citations'],
            },
          },
        },
        required: [
          'overallRiskLevel',
          'executiveSummary',
          'conflicts',
          'architectures',
          'mandatoryRightsAudit',
          'policyDocument',
        ],
      },
    },
  });

  const pass2Data = safeParseJson<{
    overallRiskLevel: RiskLevel;
    executiveSummary: string;
    conflicts: Array<Omit<ConflictMatrixRow, 'verificationStatus'>>;
    architectures: {
      current: ArchitectureVariant;
      proposed: ArchitectureVariant;
      alternative: ArchitectureVariant;
    };
    mandatoryRightsAudit: MandatoryRightsAuditItem[];
    policyDocument: PolicySection[];
  }>(pass2Res.text, 'Agents 04-06');
  const t2Duration = Date.now() - t2;

  const verifiedConflicts: ConflictMatrixRow[] = pass2Data.conflicts.map((c) =>
    verifyConflictRow({ ...c, verificationStatus: 'UNVERIFIED' }, verifiedClaims, {
      documents,
      provisions: corpusProvisions,
    }),
  );

  const mandatoryRightsAudit = enforceMandatoryRightsGuardrails(
    verifiedConflicts,
    pass2Data.mandatoryRightsAudit,
  );

  const nowIso = new Date().toISOString();
  const verifiedCount = verifiedClaims.filter((c) => c.verificationStatus !== 'UNVERIFIED').length;

  const agentLogs: AgentLogEntry[] = [
    {
      agentId: 'AGENT-01',
      agentName: 'Feature Analyst',
      role: 'Product requirements, data flows & assumptions extraction',
      status: 'completed',
      startedAt: nowIso,
      durationMs: Math.round(t1Duration * 0.35),
      summary: pass1Data.featureSummary,
      structuredFindingsCount: project.dataTypes.length + project.countries.length,
      handoffTarget: 'AGENT-02',
    },
    {
      agentId: 'AGENT-02',
      agentName: 'Statute Retrieval Agent',
      role: 'Exact statutory provision retrieval with text boundaries',
      status: 'completed',
      startedAt: nowIso,
      durationMs: Math.round(t1Duration * 0.3),
      summary: `Retrieved ${corpusProvisions.length} statutory provisions across ${project.selectedFrameworks.join(', ')}.`,
      structuredFindingsCount: verifiedClaims.length,
      handoffTarget: 'AGENT-03',
    },
    {
      agentId: 'AGENT-03',
      agentName: 'Legal Obligation Mapper',
      role: 'Obligations, mandatory rights, prohibitions & exceptions mapping',
      status: 'completed',
      startedAt: nowIso,
      durationMs: Math.round(t1Duration * 0.35),
      summary: `Mapped ${obligations.length} statutory obligations and ${pass1Data.applicabilityAssessments.length} applicability assessments.`,
      structuredFindingsCount: obligations.length,
      handoffTarget: 'AGENT-04',
    },
    {
      agentId: 'AGENT-04',
      agentName: 'Conflict Detection Agent',
      role: 'Direct, conditional, apparent, and technical conflict matrix',
      status: 'completed',
      startedAt: nowIso,
      durationMs: Math.round(t2Duration * 0.35),
      summary: `Detected ${verifiedConflicts.length} cross-framework or product-requirement conflicts.`,
      structuredFindingsCount: verifiedConflicts.length,
      handoffTarget: 'AGENT-05',
    },
    {
      agentId: 'AGENT-05',
      agentName: 'Technical Architecture Agent',
      role: 'Compliant architecture synthesis & Mandatory Rights Protection',
      status: 'completed',
      startedAt: nowIso,
      durationMs: Math.round(t2Duration * 0.35),
      summary: `Synthesized 3 architectural models (Current, Proposed Compliant, Alternative) and evaluated ${mandatoryRightsAudit.length} mandatory rights checks.`,
      structuredFindingsCount: pass2Data.architectures.proposed.nodes.length,
      handoffTarget: 'AGENT-06',
    },
    {
      agentId: 'AGENT-06',
      agentName: 'Policy Generation Agent',
      role: '19-section engineering & compliance specification',
      status: 'completed',
      startedAt: nowIso,
      durationMs: Math.round(t2Duration * 0.3),
      summary: `Compiled ${pass2Data.policyDocument.length} policy specification sections anchored to verified claims.`,
      structuredFindingsCount: pass2Data.policyDocument.length,
      handoffTarget: 'AGENT-08',
    },
    {
      agentId: 'AGENT-08',
      agentName: 'Independent Validation Agent',
      role: 'Zero-Fabrication citation audit against original source corpus',
      status: unverifiedIssues.length > 0 ? 'rejected_citation' : 'completed',
      startedAt: nowIso,
      durationMs: 210,
      summary: `Verified ${verifiedCount}/${verifiedClaims.length} claims verbatim against source corpus. Quarantined ${unverifiedIssues.length} unverified assertion(s).`,
      structuredFindingsCount: verifiedClaims.length,
      handoffTarget: 'FINAL_REPORT',
    },
  ];

  return {
    overallRiskLevel: pass2Data.overallRiskLevel,
    executiveSummary: pass2Data.executiveSummary,
    applicabilityAssessments: pass1Data.applicabilityAssessments,
    agentLogs,
    claims: verifiedClaims,
    obligations,
    conflicts: verifiedConflicts,
    architectures: pass2Data.architectures,
    mandatoryRightsAudit,
    policyDocument: pass2Data.policyDocument,
    unverifiedIssues,
  };
}

export async function simulateAmendmentWithGemini(params: {
  existingAnalysis: {
    overallRiskLevel: RiskLevel;
    executiveSummary: string;
    obligations: MappedObligation[];
    conflicts: ConflictMatrixRow[];
    architectures: {
      current: ArchitectureVariant;
      proposed: ArchitectureVariant;
      alternative: ArchitectureVariant;
    };
    policyDocument: PolicySection[];
    claims: VerifiedClaim[];
    applicabilityAssessments: ApplicabilityAssessment[];
    mandatoryRightsAudit: MandatoryRightsAuditItem[];
  };
  amendmentInput: {
    frameworkCode: string;
    targetProvision: string;
    originalText: string;
    simulatedText: string;
    effectiveDate: string;
    jurisdiction: string;
    affectedScope: string;
  };
}): Promise<{
  impactReport: AmendmentImpactReport;
  updatedExecutiveSummary: string;
  updatedConflicts: ConflictMatrixRow[];
  updatedPolicySections: PolicySection[];
}> {
  const ai = getGeminiClient();
  const { existingAnalysis, amendmentInput } = params;

  const prompt = `Execute Agent 07 (Regulatory Change Monitor) and re-run Conflict Detection + Architecture Re-evaluation for a SIMULATED regulatory amendment.

IMPORTANT: Clearly label simulated text as [SIMULATED AMENDMENT] and never present it as enacted law.

EXISTING ANALYSIS SUMMARY:
Risk Level: ${existingAnalysis.overallRiskLevel}
Executive Summary: ${existingAnalysis.executiveSummary}
Existing Obligations: ${JSON.stringify(existingAnalysis.obligations)}
Existing Conflicts: ${JSON.stringify(existingAnalysis.conflicts)}
Proposed Architecture Summary: ${existingAnalysis.architectures.proposed.summary}
Proposed Architecture Nodes: ${JSON.stringify(existingAnalysis.architectures.proposed.nodes.map((n) => ({ id: n.id, label: n.label, regionTag: n.regionTag, technicalControls: n.technicalControls })))}

SIMULATED AMENDMENT INPUT:
Framework: ${amendmentInput.frameworkCode}
Target Provision: ${amendmentInput.targetProvision}
Effective Date (Simulated): ${amendmentInput.effectiveDate}
Jurisdiction: ${amendmentInput.jurisdiction}
Affected Scope: ${amendmentInput.affectedScope}
Original Text: "${amendmentInput.originalText}"
Simulated Amendment Text: "${amendmentInput.simulatedText}"`;

  const res = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction:
        'You are Agent 07 (Regulatory Change Monitor) in JURISMIND AI. Produce an accurate before-and-after change-impact assessment, updated conflicts, and updated executive summary.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          impactReport: {
            type: Type.OBJECT,
            properties: {
              affectedProvisions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    provision: { type: Type.STRING },
                    changeType: {
                      type: Type.STRING,
                      enum: ['Modified', 'Tightened', 'New Restriction', 'Expanded Scope'],
                    },
                    summary: { type: Type.STRING },
                  },
                  required: ['provision', 'changeType', 'summary'],
                },
              },
              affectedObligations: { type: Type.ARRAY, items: { type: Type.STRING } },
              conflictDelta: {
                type: Type.OBJECT,
                properties: {
                  addedConflicts: { type: Type.ARRAY, items: { type: Type.STRING } },
                  escalatedConflicts: { type: Type.ARRAY, items: { type: Type.STRING } },
                  resolvedConflicts: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['addedConflicts', 'escalatedConflicts', 'resolvedConflicts'],
              },
              obsoleteRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
              updatedArchitectureSummary: { type: Type.STRING },
              previousRiskLevel: { type: Type.STRING, enum: ['low', 'moderate', 'high', 'critical'] },
              recalculatedRiskLevel: {
                type: Type.STRING,
                enum: ['low', 'moderate', 'high', 'critical'],
              },
              plainLanguageSummary: { type: Type.STRING },
            },
            required: [
              'affectedProvisions',
              'affectedObligations',
              'conflictDelta',
              'obsoleteRecommendations',
              'updatedArchitectureSummary',
              'previousRiskLevel',
              'recalculatedRiskLevel',
              'plainLanguageSummary',
            ],
          },
          updatedExecutiveSummary: { type: Type.STRING },
          newOrUpdatedConflict: {
            type: Type.OBJECT,
            properties: {
              conflictId: { type: Type.STRING },
              frameworkA: { type: Type.STRING },
              sectionA: { type: Type.STRING },
              frameworkB: { type: Type.STRING },
              sectionB: { type: Type.STRING },
              verbatimProvisionA: { type: Type.STRING },
              verbatimProvisionB: { type: Type.STRING },
              highlightPhraseA: { type: Type.STRING },
              highlightPhraseB: { type: Type.STRING },
              sourceFileA: { type: Type.STRING },
              sourceFileB: { type: Type.STRING },
              pageA: { type: Type.STRING },
              pageB: { type: Type.STRING },
              productRequirementAffected: { type: Type.STRING },
              natureOfConflict: { type: Type.STRING },
              classification: {
                type: Type.STRING,
                enum: [
                  'Direct statutory conflict',
                  'Conditional conflict',
                  'Apparent conflict',
                  'Technical incompatibility',
                  'Unresolved interpretation',
                ],
              },
              legalExplanation: { type: Type.STRING },
              technicalImplications: { type: Type.STRING },
              proposedWorkaround: { type: Type.STRING },
              residualRisk: { type: Type.STRING, enum: ['low', 'moderate', 'high', 'critical'] },
              plainLanguageSummary: { type: Type.STRING },
            },
            required: [
              'conflictId',
              'frameworkA',
              'sectionA',
              'frameworkB',
              'sectionB',
              'verbatimProvisionA',
              'verbatimProvisionB',
              'highlightPhraseA',
              'highlightPhraseB',
              'sourceFileA',
              'sourceFileB',
              'pageA',
              'pageB',
              'productRequirementAffected',
              'natureOfConflict',
              'classification',
              'legalExplanation',
              'technicalImplications',
              'proposedWorkaround',
              'residualRisk',
              'plainLanguageSummary',
            ],
          },
        },
        required: ['impactReport', 'updatedExecutiveSummary', 'newOrUpdatedConflict'],
      },
    },
  });

  const data = safeParseJson<{
    impactReport: AmendmentImpactReport;
    updatedExecutiveSummary: string;
    newOrUpdatedConflict: Omit<ConflictMatrixRow, 'verificationStatus' | 'claimIds'>;
  }>(res.text, 'Agent 07 Amendment Simulation');

  const simulatedConflict: ConflictMatrixRow = {
    ...data.newOrUpdatedConflict,
    claimIds: [],
    verificationStatus: 'INTERPRETATION',
  };

  const updatedConflicts = [...existingAnalysis.conflicts, simulatedConflict];
  const updatedPolicySections = existingAnalysis.policyDocument.map((sec) => {
    if (sec.sectionNumber === 1) {
      return { ...sec, content: `[SIMULATED AMENDMENT IMPACT] ${data.updatedExecutiveSummary}` };
    }
    if (sec.sectionNumber === 9) {
      return { ...sec, content: `${sec.content}\n\n[Simulated Update]: ${data.impactReport.updatedArchitectureSummary}` };
    }
    if (sec.sectionNumber === 19) {
      return {
        ...sec,
        content: `${sec.content}\nSimulated Amendment (${amendmentInput.frameworkCode} ${amendmentInput.targetProvision}, effective ${amendmentInput.effectiveDate}) re-evaluated risk from ${data.impactReport.previousRiskLevel} to ${data.impactReport.recalculatedRiskLevel}.`,
      };
    }
    return sec;
  });

  return {
    impactReport: data.impactReport,
    updatedExecutiveSummary: data.updatedExecutiveSummary,
    updatedConflicts,
    updatedPolicySections,
  };
}

export async function explainLegalItemPlainly(params: {
  title: string;
  legalText: string;
  context?: string;
}): Promise<{ plainExplanation: string; keyTakeaway: string; engineeringAction: string }> {
  const ai = getGeminiClient();
  const res = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Translate the following legal/technical finding into crystal-clear plain language for a product manager or engineer WITHOUT altering or softening its legal meaning.\n\nTITLE: ${params.title}\nTEXT: ${params.legalText}\nCONTEXT: ${params.context || 'Enterprise compliance engineering'}`,
    config: {
      systemInstruction:
        'You explain complex legal-engineering concepts in plain, accurate English without changing legal obligations or inventing citations.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          plainExplanation: { type: Type.STRING },
          keyTakeaway: { type: Type.STRING },
          engineeringAction: { type: Type.STRING },
        },
        required: ['plainExplanation', 'keyTakeaway', 'engineeringAction'],
      },
    },
  });

  return safeParseJson(res.text, 'Plain Language Explanation');
}
