export type VerificationStatus = 'VERIFIED' | 'PARAPHRASE' | 'INTERPRETATION' | 'UNVERIFIED';

export type ConflictClassification =
  | 'Direct statutory conflict'
  | 'Conditional conflict'
  | 'Apparent conflict'
  | 'Technical incompatibility'
  | 'Unresolved interpretation';

export type RiskLevel = 'low' | 'moderate' | 'high' | 'critical';

export type UserRole = 'admin' | 'counsel' | 'architect' | 'reviewer';

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  role: UserRole;
}

export interface StatuteProvisionRecord {
  id: number;
  documentId: number;
  frameworkCode: string;
  frameworkName: string;
  articleOrSection: string;
  title: string;
  verbatimText: string;
  pageOrLocation: string;
  charStart: number;
  charEnd: number;
  obligationType: 'mandatory_right' | 'prohibition' | 'condition' | 'obligation' | 'exception';
  isMandatoryRight: boolean;
  isSimulated: boolean;
}

export interface StatuteDocumentRecord {
  id: number;
  workspaceId: number | null;
  ownerUid: string;
  frameworkCode: string;
  frameworkName: string;
  version: string;
  jurisdiction: string;
  effectiveDate: string;
  sourceFile: string;
  fileHash: string;
  isSuperseded: boolean;
  supersededBy: number | null;
  isSimulated: boolean;
  rawText: string;
  uploadedBy: string;
  createdAt: string;
  provisions?: StatuteProvisionRecord[];
  referencedByCount?: number;
}

export interface UploadedArtifact {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  extractedText: string;
  uploadedAt: string;
}

export interface WorkspaceRecord {
  id: number;
  ownerUid: string;
  name: string;
  organization: string;
  defaultJurisdictions: string[];
  isDemo: boolean;
  createdAt: string;
}

export interface ProjectRecord {
  id: number;
  workspaceId: number;
  ownerUid: string;
  productName: string;
  industry: string;
  countries: string[];
  featureDescription: string;
  dataTypes: string[];
  storageLocations: string[];
  thirdPartyIntegrations: string[];
  crossBorderTransfers: string;
  auditRequirements: string;
  uploadedArtifacts: UploadedArtifact[];
  selectedFrameworks: string[];
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicabilityAssessment {
  frameworkCode: string;
  frameworkName: string;
  applies: 'Applies' | 'Conditionally Applies' | 'Does Not Apply' | 'Insufficient Evidence';
  rationale: string;
  evidencedBy: string[];
  triggers: string[];
  plainLanguageExplanation: string;
}

export interface AgentLogEntry {
  agentId: string;
  agentName: string;
  role: string;
  status: 'completed' | 'flagged' | 'rejected_citation';
  startedAt: string;
  durationMs: number;
  summary: string;
  structuredFindingsCount: number;
  handoffTarget: string;
}

export interface VerifiedClaim {
  claimId: string;
  exactClaim: string;
  statuteName: string;
  frameworkCode: string;
  sectionOrArticle: string;
  verbatimExcerpt: string;
  sourceFileId: string;
  pageOrLocation: string;
  charStart?: number;
  charEnd?: number;
  verificationStatus: VerificationStatus;
  verificationNotes: string;
  relatedProductRequirement: string;
  relatedConflictId: string | null;
  claimNature: 'verbatim_statute' | 'paraphrase' | 'legal_interpretation' | 'technical_interpretation';
}

export interface MappedObligation {
  obligationId: string;
  frameworkCode: string;
  sectionOrArticle: string;
  category: 'Obligation' | 'Mandatory Right' | 'Prohibition' | 'Condition' | 'Exception';
  regulatoryScope: string;
  summary: string;
  isNonWaivable: boolean;
  claimId: string;
  verificationStatus: VerificationStatus;
}

export interface ConflictMatrixRow {
  conflictId: string;
  frameworkA: string;
  sectionA: string;
  frameworkB: string;
  sectionB: string;
  verbatimProvisionA: string;
  verbatimProvisionB: string;
  highlightPhraseA: string;
  highlightPhraseB: string;
  sourceFileA: string;
  sourceFileB: string;
  pageA: string;
  pageB: string;
  productRequirementAffected: string;
  natureOfConflict: string;
  classification: ConflictClassification;
  legalExplanation: string;
  technicalImplications: string;
  proposedWorkaround: string;
  residualRisk: RiskLevel;
  verificationStatus: VerificationStatus;
  claimIds: string[];
  plainLanguageSummary: string;
}

export interface ArchitectureNode {
  id: string;
  label: string;
  category:
    | 'application'
    | 'gateway'
    | 'database'
    | 'encryption'
    | 'consent'
    | 'audit'
    | 'cross_border'
    | 'retention'
    | 'erasure'
    | 'breach'
    | 'third_party';
  x: number;
  y: number;
  regionTag: string;
  purpose: string;
  applicableEvidence: Array<{
    claimId: string;
    statute: string;
    section: string;
    verificationStatus: VerificationStatus;
  }>;
  technicalControls: string[];
  relatedConflicts: string[];
  implementationRecommendations: string[];
  legalRequirementVsChoice: {
    legalMandates: string[];
    engineeringChoices: string[];
  };
  riskState: 'nominal' | 'warning' | 'conflict';
}

export interface ArchitectureEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  dataClass: string;
  encrypted: boolean;
  crossBorder: boolean;
  hasConflict?: boolean;
}

export interface ArchitectureVariant {
  variantKey: 'current' | 'proposed' | 'alternative';
  title: string;
  summary: string;
  legalAssumptions: string[];
  limitations: string[];
  residualRisks: string[];
  nodes: ArchitectureNode[];
  edges: ArchitectureEdge[];
}

export interface MandatoryRightsAuditItem {
  checkId: string;
  rightName: string;
  frameworkCode: string;
  sectionOrArticle: string;
  evaluatedWorkaround: string;
  decision: 'PROTECTED' | 'WORKAROUND_REJECTED';
  rationale: string;
  verifiedEvidence: string;
  compliantAlternative: string;
  requiresHumanReview: boolean;
}

export interface PolicySection {
  sectionNumber: number;
  title: string;
  content: string;
  citations: string[];
}

export interface UnverifiedIssue {
  issueId: string;
  rejectedAssertion: string;
  attemptedCitation: string;
  rejectionReason: string;
  agentSource: string;
  requiredAction: string;
}

export interface AnalysisRecord {
  id: number;
  projectId: number;
  ownerUid: string;
  versionNumber: number;
  parentAnalysisId: number | null;
  triggerType: 'initial' | 'amendment_simulation' | 'manual_rerun';
  triggerSummary: string | null;
  status: 'running' | 'completed' | 'failed';
  isDemo: boolean;
  isSimulatedAmendment: boolean;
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
  createdAt: string;
  project?: ProjectRecord;
}

export interface AmendmentImpactReport {
  affectedProvisions: Array<{
    provision: string;
    changeType: 'Modified' | 'Tightened' | 'New Restriction' | 'Expanded Scope';
    summary: string;
  }>;
  affectedObligations: string[];
  conflictDelta: {
    addedConflicts: string[];
    escalatedConflicts: string[];
    resolvedConflicts: string[];
  };
  obsoleteRecommendations: string[];
  updatedArchitectureSummary: string;
  previousRiskLevel: RiskLevel;
  recalculatedRiskLevel: RiskLevel;
  plainLanguageSummary: string;
}

export interface AmendmentRecord {
  id: number;
  analysisId: number;
  newAnalysisId: number | null;
  ownerUid: string;
  frameworkCode: string;
  targetProvision: string;
  originalText: string;
  simulatedText: string;
  effectiveDate: string;
  jurisdiction: string;
  affectedScope: string;
  impactReport: AmendmentImpactReport;
  createdAt: string;
}

export interface AuditLogRecord {
  id: number;
  ownerUid: string;
  actorEmail: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details: Record<string, unknown>;
  createdAt: string;
}
