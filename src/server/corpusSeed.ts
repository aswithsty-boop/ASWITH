import crypto from 'crypto';
import type {
  AgentLogEntry,
  AmendmentImpactReport,
  ApplicabilityAssessment,
  ArchitectureVariant,
  ConflictMatrixRow,
  MandatoryRightsAuditItem,
  MappedObligation,
  PolicySection,
  UnverifiedIssue,
  VerifiedClaim,
} from '../types/legal.ts';

export interface SeedProvisionInput {
  articleOrSection: string;
  title: string;
  verbatimText: string;
  pageOrLocation: string;
  obligationType: 'mandatory_right' | 'prohibition' | 'condition' | 'obligation' | 'exception';
  isMandatoryRight: boolean;
}

export interface SeedStatuteInput {
  frameworkCode: string;
  frameworkName: string;
  version: string;
  jurisdiction: string;
  effectiveDate: string;
  sourceFile: string;
  provisions: SeedProvisionInput[];
}

export const BUILT_IN_STATUTE_CORPUS: SeedStatuteInput[] = [
  {
    frameworkCode: 'GDPR',
    frameworkName: 'General Data Protection Regulation (EU) 2016/679',
    version: 'Regulation (EU) 2016/679',
    jurisdiction: 'European Union / EEA',
    effectiveDate: '2018-05-25',
    sourceFile: 'EU_2016_679_GDPR_Reference_Corpus.txt',
    provisions: [
      {
        articleOrSection: 'Article 5(1)(c)',
        title: 'Data minimisation',
        verbatimText:
          'Personal data shall be adequate, relevant and limited to what is necessary in relation to the purposes for which they are processed (data minimisation).',
        pageOrLocation: 'Chapter II, Article 5, p. 35',
        obligationType: 'obligation',
        isMandatoryRight: false,
      },
      {
        articleOrSection: 'Article 17(1)',
        title: 'Right to erasure (right to be forgotten)',
        verbatimText:
          'The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her without undue delay and the controller shall have the obligation to erase personal data without undue delay where one of the grounds in paragraph 1 applies, including where the personal data are no longer necessary in relation to the purposes for which they were collected or otherwise processed.',
        pageOrLocation: 'Chapter III, Section 3, Article 17(1), p. 43',
        obligationType: 'mandatory_right',
        isMandatoryRight: true,
      },
      {
        articleOrSection: 'Article 17(3)(b)',
        title: 'Erasure exception for compliance with a legal obligation',
        verbatimText:
          'Paragraphs 1 and 2 shall not apply to the extent that processing is necessary for compliance with a legal obligation which requires processing by Union or Member State law to which the controller is subject or for the performance of a task carried out in the public interest.',
        pageOrLocation: 'Chapter III, Section 3, Article 17(3)(b), p. 44',
        obligationType: 'exception',
        isMandatoryRight: false,
      },
      {
        articleOrSection: 'Article 33(1)',
        title: 'Notification of a personal data breach to the supervisory authority',
        verbatimText:
          'In the case of a personal data breach, the controller shall without undue delay and, where feasible, not later than 72 hours after having become aware of it, notify the personal data breach to the supervisory authority competent in accordance with Article 55, unless the personal data breach is unlikely to result in a risk to the rights and freedoms of natural persons.',
        pageOrLocation: 'Chapter IV, Section 2, Article 33(1), p. 52',
        obligationType: 'obligation',
        isMandatoryRight: true,
      },
      {
        articleOrSection: 'Article 44',
        title: 'General principle for transfers',
        verbatimText:
          'Any transfer of personal data which are undergoing processing or are intended for processing after transfer to a third country or to an international organisation shall take place only if, subject to the other provisions of this Regulation, the conditions laid down in this Chapter are complied with by the controller and processor, including for onward transfers of personal data from the third country or an international organisation to another third country or to another international organisation.',
        pageOrLocation: 'Chapter V, Article 44, p. 60',
        obligationType: 'condition',
        isMandatoryRight: false,
      },
      {
        articleOrSection: 'Article 46(1)',
        title: 'Transfers subject to appropriate safeguards',
        verbatimText:
          'In the absence of a decision pursuant to Article 45(3), a controller or processor may transfer personal data to a third country or an international organisation only if the controller or processor has provided appropriate safeguards, and on condition that enforceable data subject rights and effective legal remedies for data subjects are available.',
        pageOrLocation: 'Chapter V, Article 46(1), p. 61',
        obligationType: 'condition',
        isMandatoryRight: false,
      },
    ],
  },
  {
    frameworkCode: 'DPDP_2023',
    frameworkName: 'India Digital Personal Data Protection Act, 2023',
    version: 'Act No. 22 of 2023',
    jurisdiction: 'Republic of India',
    effectiveDate: '2023-08-11',
    sourceFile: 'India_DPDP_Act_2023_Reference_Corpus.txt',
    provisions: [
      {
        articleOrSection: 'Section 6(1)',
        title: 'Consent standards',
        verbatimText:
          'The consent given by the Data Principal shall be free, specific, informed, unconditional and unambiguous with a clear affirmative action, and shall signify an agreement to the processing of her personal data for the specified purpose and be limited to such personal data as is necessary for such specified purpose.',
        pageOrLocation: 'Chapter II, Section 6(1), p. 6',
        obligationType: 'condition',
        isMandatoryRight: true,
      },
      {
        articleOrSection: 'Section 8(6)',
        title: 'Personal data breach intimation',
        verbatimText:
          'In the event of a personal data breach, the Data Fiduciary shall give the Board and each affected Data Principal, intimation of such breach in such form and manner as may be prescribed.',
        pageOrLocation: 'Chapter II, Section 8(6), p. 9',
        obligationType: 'obligation',
        isMandatoryRight: true,
      },
      {
        articleOrSection: 'Section 11(1)',
        title: 'Right to access information about personal data',
        verbatimText:
          'The Data Principal shall have the right to obtain from the Data Fiduciary to whom she has previously given consent, a summary of personal data which is being processed by such Data Fiduciary and the processing activities undertaken by that Data Fiduciary with respect to such personal data.',
        pageOrLocation: 'Chapter III, Section 11(1), p. 11',
        obligationType: 'mandatory_right',
        isMandatoryRight: true,
      },
      {
        articleOrSection: 'Section 12(1)',
        title: 'Right to correction and erasure of personal data',
        verbatimText:
          'A Data Principal shall have the right to correction, completion, updating and erasure of her personal data for the processing of which she has previously given consent, in accordance with any requirement or procedure under any law for the time being in force.',
        pageOrLocation: 'Chapter III, Section 12(1), p. 11',
        obligationType: 'mandatory_right',
        isMandatoryRight: true,
      },
      {
        articleOrSection: 'Section 16(1)',
        title: 'Processing of personal data outside India',
        verbatimText:
          'The Central Government may, by notification, restrict the transfer of personal data by a Data Fiduciary for processing to such country or territory outside India as may be so notified.',
        pageOrLocation: 'Chapter IV, Section 16(1), p. 13',
        obligationType: 'prohibition',
        isMandatoryRight: false,
      },
      {
        articleOrSection: 'Section 16(2)',
        title: 'Preservation of stricter sector-specific localisation laws',
        verbatimText:
          'Nothing contained in this section shall restrict the applicability of any law for the time being in force in India that provides for a higher degree of protection for or restriction on transfer of personal data by a Data Fiduciary outside India in relation to any personal data or Data Fiduciary or class thereof.',
        pageOrLocation: 'Chapter IV, Section 16(2), p. 13',
        obligationType: 'condition',
        isMandatoryRight: false,
      },
    ],
  },
  {
    frameworkCode: 'CCPA_CPRA',
    frameworkName: 'California Consumer Privacy Act / CPRA (Cal. Civ. Code § 1798.100 et seq.)',
    version: 'Cal. Civ. Code § 1798.100 (CPRA Amended)',
    jurisdiction: 'California, United States',
    effectiveDate: '2023-01-01',
    sourceFile: 'California_CCPA_CPRA_Reference_Corpus.txt',
    provisions: [
      {
        articleOrSection: '§ 1798.100(c)',
        title: 'Collection and retention limitation',
        verbatimText:
          'A business collection, use, retention, and sharing of a consumer personal information shall be reasonably necessary and proportionate to achieve the purposes for which the personal information was collected or processed, or for another disclosed purpose that is compatible with the context in which the personal information was collected, and not further processed in a manner that is incompatible with those purposes.',
        pageOrLocation: 'Title 1.81.5, § 1798.100(c), p. 3',
        obligationType: 'obligation',
        isMandatoryRight: false,
      },
      {
        articleOrSection: '§ 1798.105(a)',
        title: 'Consumer right to delete personal information',
        verbatimText:
          'A consumer shall have the right to request that a business delete any personal information about the consumer which the business has collected from the consumer.',
        pageOrLocation: 'Title 1.81.5, § 1798.105(a), p. 6',
        obligationType: 'mandatory_right',
        isMandatoryRight: true,
      },
      {
        articleOrSection: '§ 1798.106(a)',
        title: 'Consumer right to correct inaccurate personal information',
        verbatimText:
          'A consumer shall have the right to request a business that maintains inaccurate personal information about that consumer to correct that inaccurate personal information, taking into account the nature of the personal information and the purposes of the processing of the personal information.',
        pageOrLocation: 'Title 1.81.5, § 1798.106(a), p. 7',
        obligationType: 'mandatory_right',
        isMandatoryRight: true,
      },
    ],
  },
  {
    frameworkCode: 'HIPAA',
    frameworkName: 'HIPAA Privacy, Security & Breach Notification Rules (45 CFR Part 164)',
    version: '45 CFR Part 164',
    jurisdiction: 'United States (Healthcare)',
    effectiveDate: '2013-09-23',
    sourceFile: 'US_HIPAA_45_CFR_164_Reference_Corpus.txt',
    provisions: [
      {
        articleOrSection: '45 CFR § 164.502(b)',
        title: 'Minimum necessary uses and disclosures of PHI',
        verbatimText:
          'When using or disclosing protected health information or when requesting protected health information from another covered entity or business associate, a covered entity or business associate must make reasonable efforts to limit protected health information to the minimum necessary to accomplish the intended purpose of the use, disclosure, or request.',
        pageOrLocation: 'Subpart E, § 164.502(b)(1), p. 12',
        obligationType: 'obligation',
        isMandatoryRight: false,
      },
      {
        articleOrSection: '45 CFR § 164.404(b)',
        title: 'Timeliness of breach notification to individuals',
        verbatimText:
          'Except as provided in § 164.412, a covered entity shall provide the notification required by paragraph (a) of this section without unreasonable delay and in no case later than 60 calendar days after discovery of a breach.',
        pageOrLocation: 'Subpart D, § 164.404(b), p. 4',
        obligationType: 'obligation',
        isMandatoryRight: true,
      },
      {
        articleOrSection: '45 CFR § 164.312(a)(2)(iv)',
        title: 'Technical safeguards encryption and decryption',
        verbatimText:
          'Implement a mechanism to encrypt and decrypt electronic protected health information.',
        pageOrLocation: 'Subpart C, § 164.312(a)(2)(iv), p. 2',
        obligationType: 'condition',
        isMandatoryRight: false,
      },
    ],
  },
  {
    frameworkCode: 'EU_AI_ACT',
    frameworkName: 'European Union Artificial Intelligence Act (Regulation (EU) 2024/1689)',
    version: 'Regulation (EU) 2024/1689',
    jurisdiction: 'European Union',
    effectiveDate: '2024-08-01',
    sourceFile: 'EU_2024_1689_AI_Act_Reference_Corpus.txt',
    provisions: [
      {
        articleOrSection: 'Article 10(2)',
        title: 'Data and data governance practices for high-risk AI',
        verbatimText:
          'Training, validation and testing data sets shall be subject to data governance and management practices appropriate for the intended purpose of the high-risk AI system.',
        pageOrLocation: 'Chapter III, Section 2, Article 10(2), p. 54',
        obligationType: 'obligation',
        isMandatoryRight: false,
      },
      {
        articleOrSection: 'Article 12(1)',
        title: 'Record-keeping and automatic logging',
        verbatimText:
          'High-risk AI systems shall technically allow for the automatic recording of events (logs) over the lifetime of the system.',
        pageOrLocation: 'Chapter III, Section 2, Article 12(1), p. 56',
        obligationType: 'obligation',
        isMandatoryRight: false,
      },
      {
        articleOrSection: 'Article 14(1)',
        title: 'Human oversight of high-risk AI systems',
        verbatimText:
          'High-risk AI systems shall be designed and developed in such a way, including with appropriate human-machine interface tools, that they can be effectively overseen by natural persons during the period in which they are in use.',
        pageOrLocation: 'Chapter III, Section 2, Article 14(1), p. 57',
        obligationType: 'obligation',
        isMandatoryRight: true,
      },
    ],
  },
];

export function buildRawDocumentText(statute: SeedStatuteInput): {
  rawText: string;
  provisionsWithOffsets: Array<SeedProvisionInput & { charStart: number; charEnd: number }>;
  fileHash: string;
} {
  let cursor = 0;
  const header = `${statute.frameworkName}\nJurisdiction: ${statute.jurisdiction}\nVersion: ${statute.version}\nEffective Date: ${statute.effectiveDate}\n\n`;
  let rawText = header;
  cursor = rawText.length;

  const provisionsWithOffsets = statute.provisions.map((p) => {
    const prefix = `[${p.articleOrSection}] ${p.title} (${p.pageOrLocation})\n`;
    rawText += prefix;
    cursor = rawText.length;
    const charStart = cursor;
    rawText += p.verbatimText;
    const charEnd = rawText.length;
    rawText += '\n\n';
    return {
      ...p,
      charStart,
      charEnd,
    };
  });

  const fileHash = crypto.createHash('sha256').update(rawText).digest('hex').slice(0, 16);
  return { rawText, provisionsWithOffsets, fileHash };
}

export const DEMO_PROJECT_DATA = {
  productName: 'AegisPay Cross-Border Treasury & Audit Ledger (Demo)',
  industry: 'Enterprise FinTech & Global Payments',
  countries: ['Germany', 'France', 'India', 'United States (California)'],
  featureDescription:
    'AegisPay is launching a unified global treasury & compliance audit engine that streams real-time payment settlement records, KYC identity metadata, and risk-scoring telemetry from EU, Indian, and US regional merchant clusters into a single US-East centralized audit warehouse for 7-year immutable retention, automated AI fraud flagging, and cross-border internal auditor inspection.',
  dataTypes: [
    'Customer Full Name & Government ID (KYC)',
    'Bank Account & IBAN Settlement Identifiers',
    'Transaction Timestamps & Merchant Metadata',
    'Device Fingerprint & Fraud Risk Scores',
  ],
  storageLocations: ['AWS us-east-1 (Central Audit Lake)', 'AWS eu-central-1 (Edge Cache)'],
  thirdPartyIntegrations: ['Snowflake US Analytics', 'Stripe Connect', 'PagerDuty Security Ops'],
  crossBorderTransfers:
    'Continuous bi-directional replication of raw KYC records and transaction audit trails from Mumbai (India) and Frankfurt (EU) merchant clusters to Virginia (us-east-1) for centralized compliance review and AI fraud scoring.',
  auditRequirements:
    '7-year immutable append-only financial audit log per banking clearing rules; instant global auditor query access; automated 24/7 AI fraud anomaly logging.',
  selectedFrameworks: ['GDPR', 'DPDP_2023', 'CCPA_CPRA', 'HIPAA', 'EU_AI_ACT'],
};

export const DEMO_ANALYSIS_SEED: {
  overallRiskLevel: 'critical';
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
} = {
  overallRiskLevel: 'critical',
  executiveSummary:
    'DEMO SIMULATION: Multi-agent legal-engineering analysis of AegisPay Cross-Border Treasury & Audit Ledger identified 3 verified statutory and technical conflicts across GDPR, India DPDP Act 2023, CCPA/CPRA, and EU AI Act. Specifically, centralized unredacted replication of Indian and EU KYC records into us-east-1 collides with GDPR Chapter V transfer conditions (Arts. 44, 46(1)), DPDP Act 2023 Section 16(1)-(2) cross-border/sectoral localisation rules, and mandatory erasure obligations (GDPR Art. 17(1), DPDP Sec. 12(1), CCPA § 1798.105(a)) versus immutable 7-year append-only audit logs. HIPAA was evaluated and determined NOT APPLICABLE based on lack of Protected Health Information (PHI). All 12 active citations resolved verbatim against the reference corpus; 1 unsupported claim regarding an un-notified DPDP blacklist was quarantined by Agent 08.',
  applicabilityAssessments: [
    {
      frameworkCode: 'GDPR',
      frameworkName: 'General Data Protection Regulation (EU) 2016/679',
      applies: 'Applies',
      rationale:
        'AegisPay processes personal data (KYC government IDs, IBANs, device fingerprints) of merchants and customers established in Germany and France.',
      evidencedBy: ['Countries of Operation: Germany, France', 'Data Types: KYC ID, IBAN'],
      triggers: ['EU establishment / monitoring', 'Cross-border transfer from eu-central-1 to us-east-1'],
      plainLanguageExplanation:
        'GDPR applies because AegisPay handles personal financial and identity data for users in Germany and France and moves it to the United States.',
    },
    {
      frameworkCode: 'DPDP_2023',
      frameworkName: 'India Digital Personal Data Protection Act, 2023',
      applies: 'Applies',
      rationale:
        'AegisPay processes digital personal data collected within the territory of India (Mumbai merchant cluster) and transfers it outside India.',
      evidencedBy: ['Countries of Operation: India', 'Transfer: Mumbai cluster to us-east-1'],
      triggers: ['Processing digital personal data in India', 'Cross-border transfer subject to Sec. 16'],
      plainLanguageExplanation:
        'India DPDP Act 2023 applies because AegisPay collects digital personal data from merchants in Mumbai and replicates it abroad.',
    },
    {
      frameworkCode: 'CCPA_CPRA',
      frameworkName: 'California Consumer Privacy Act / CPRA',
      applies: 'Applies',
      rationale:
        'AegisPay serves California businesses/consumers and retains personal identifiers and fraud telemetry in US warehouses.',
      evidencedBy: ['Countries of Operation: United States (California)'],
      triggers: ['Retention & purpose limitation (§ 1798.100(c))', 'Deletion & correction rights'],
      plainLanguageExplanation:
        'California privacy law applies to personal data collected from California users and restricts keeping data longer than necessary.',
    },
    {
      frameworkCode: 'EU_AI_ACT',
      frameworkName: 'EU Artificial Intelligence Act (Regulation (EU) 2024/1689)',
      applies: 'Conditionally Applies',
      rationale:
        'Automated AI fraud risk scoring tied to merchant financial access triggers high-risk or transparency logging review depending on creditworthiness/access impact.',
      evidencedBy: ['Feature: Automated AI fraud flagging', 'EU Operations'],
      triggers: ['Automatic event logging (Art. 12(1))', 'Human oversight (Art. 14(1))'],
      plainLanguageExplanation:
        'The EU AI Act conditionally applies if the fraud AI affects access to financial services, requiring automated logs and human review.',
    },
    {
      frameworkCode: 'HIPAA',
      frameworkName: 'HIPAA Privacy & Security Rules (45 CFR Part 164)',
      applies: 'Does Not Apply',
      rationale:
        'AegisPay processes financial payment and KYC records, not Protected Health Information (PHI) on behalf of a covered entity or business associate.',
      evidencedBy: ['Industry: Enterprise FinTech', 'No health/medical data types declared'],
      triggers: ['Requires PHI + Covered Entity / Business Associate status (absent)'],
      plainLanguageExplanation:
        'HIPAA does not apply because AegisPay handles banking and identity data, not medical or health records.',
    },
  ],
  agentLogs: [
    {
      agentId: 'AGENT-01',
      agentName: 'Feature Analyst',
      role: 'Extracts product requirements, data flows, and technical assumptions',
      status: 'completed',
      startedAt: '2026-12-03T10:00:00Z',
      durationMs: 1420,
      summary:
        'Extracted 4 personal data categories, 2 regional ingestion clusters (EU, India), 1 centralized US-East sink, and 7-year append-only audit constraint.',
      structuredFindingsCount: 9,
      handoffTarget: 'AGENT-02',
    },
    {
      agentId: 'AGENT-02',
      agentName: 'Statute Retrieval Agent',
      role: 'Retrieves exact statutory provisions with verbatim boundaries',
      status: 'completed',
      startedAt: '2026-12-03T10:00:01Z',
      durationMs: 1180,
      summary:
        'Retrieved 12 exact provisions across GDPR, DPDP Act 2023, CCPA/CPRA, and EU AI Act; excluded HIPAA provisions after scope check.',
      structuredFindingsCount: 12,
      handoffTarget: 'AGENT-03',
    },
    {
      agentId: 'AGENT-03',
      agentName: 'Legal Obligation Mapper',
      role: 'Maps provisions to obligations, mandatory rights, prohibitions, and exceptions',
      status: 'completed',
      startedAt: '2026-12-03T10:00:03Z',
      durationMs: 1350,
      summary:
        'Classified 6 non-waivable mandatory rights (erasure, access, correction, affirmative consent, breach notice, human oversight) and 4 transfer/retention obligations.',
      structuredFindingsCount: 10,
      handoffTarget: 'AGENT-04',
    },
    {
      agentId: 'AGENT-04',
      agentName: 'Conflict Detection Agent',
      role: 'Detects statutory, conditional, and technical conflicts',
      status: 'completed',
      startedAt: '2026-12-03T10:00:04Z',
      durationMs: 1690,
      summary:
        'Identified 1 Direct Statutory/Technical Incompatibility (append-only 7-year raw PII vs mandatory erasure), 2 Conditional Conflicts (unrestricted cross-border replication vs GDPR Ch. V & DPDP Sec. 16(2)).',
      structuredFindingsCount: 3,
      handoffTarget: 'AGENT-05',
    },
    {
      agentId: 'AGENT-05',
      agentName: 'Technical Architecture Agent',
      role: 'Synthesizes compliant regional gateways, federated audit, and crypto-shredding',
      status: 'completed',
      startedAt: '2026-12-03T10:00:06Z',
      durationMs: 1840,
      summary:
        'Generated Proposed Compliant Architecture (Regional Gateways + Federated Pseudonymized Audit + Per-Subject KMS Crypto-Shredding) and Alternative Zero-Knowledge Proof Architecture.',
      structuredFindingsCount: 11,
      handoffTarget: 'AGENT-06',
    },
    {
      agentId: 'AGENT-06',
      agentName: 'Policy Generation Agent',
      role: 'Compiles 19-section specification backed by verified statutory evidence',
      status: 'completed',
      startedAt: '2026-12-03T10:00:08Z',
      durationMs: 1510,
      summary:
        'Drafted 19-section engineering & compliance specification with mandatory rights guardrails and residual risk matrix.',
      structuredFindingsCount: 19,
      handoffTarget: 'AGENT-08',
    },
    {
      agentId: 'AGENT-08',
      agentName: 'Independent Validation Agent',
      role: 'Audits every citation verbatim against source corpus and blocks fabrications',
      status: 'rejected_citation',
      startedAt: '2026-12-03T10:00:09Z',
      durationMs: 920,
      summary:
        'Verified 12/12 active statutory claims verbatim. Quarantined 1 unverified assertion regarding un-notified DPDP Section 16(1) country blacklists to Unverified Issues.',
      structuredFindingsCount: 13,
      handoffTarget: 'FINAL_REPORT',
    },
  ],
  claims: [
    {
      claimId: 'CLM-001',
      exactClaim: 'GDPR restricts third-country transfers unless Chapter V conditions and appropriate safeguards with enforceable rights are met.',
      statuteName: 'General Data Protection Regulation (EU) 2016/679',
      frameworkCode: 'GDPR',
      sectionOrArticle: 'Article 44',
      verbatimExcerpt:
        'Any transfer of personal data which are undergoing processing or are intended for processing after transfer to a third country or to an international organisation shall take place only if, subject to the other provisions of this Regulation, the conditions laid down in this Chapter are complied with by the controller and processor, including for onward transfers of personal data from the third country or an international organisation to another third country or to another international organisation.',
      sourceFileId: 'EU_2016_679_GDPR_Reference_Corpus.txt',
      pageOrLocation: 'Chapter V, Article 44, p. 60',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Exact verbatim match confirmed against reference corpus.',
      relatedProductRequirement: 'Cross-border replication from Frankfurt to us-east-1',
      relatedConflictId: 'CNF-001',
      claimNature: 'verbatim_statute',
    },
    {
      claimId: 'CLM-002',
      exactClaim: 'Absent an adequacy decision, controllers require appropriate safeguards and enforceable data subject rights for transfers.',
      statuteName: 'General Data Protection Regulation (EU) 2016/679',
      frameworkCode: 'GDPR',
      sectionOrArticle: 'Article 46(1)',
      verbatimExcerpt:
        'In the absence of a decision pursuant to Article 45(3), a controller or processor may transfer personal data to a third country or an international organisation only if the controller or processor has provided appropriate safeguards, and on condition that enforceable data subject rights and effective legal remedies for data subjects are available.',
      sourceFileId: 'EU_2016_679_GDPR_Reference_Corpus.txt',
      pageOrLocation: 'Chapter V, Article 46(1), p. 61',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Exact verbatim match confirmed against reference corpus.',
      relatedProductRequirement: 'Snowflake US Analytics third-party replication',
      relatedConflictId: 'CNF-001',
      claimNature: 'verbatim_statute',
    },
    {
      claimId: 'CLM-003',
      exactClaim: 'India DPDP Act preserves stricter Indian sectoral laws restricting transfer of personal data outside India.',
      statuteName: 'India Digital Personal Data Protection Act, 2023',
      frameworkCode: 'DPDP_2023',
      sectionOrArticle: 'Section 16(2)',
      verbatimExcerpt:
        'Nothing contained in this section shall restrict the applicability of any law for the time being in force in India that provides for a higher degree of protection for or restriction on transfer of personal data by a Data Fiduciary outside India in relation to any personal data or Data Fiduciary or class thereof.',
      sourceFileId: 'India_DPDP_Act_2023_Reference_Corpus.txt',
      pageOrLocation: 'Chapter IV, Section 16(2), p. 13',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Exact verbatim match confirmed against reference corpus.',
      relatedProductRequirement: 'Mumbai payment & KYC replication to us-east-1',
      relatedConflictId: 'CNF-001',
      claimNature: 'verbatim_statute',
    },
    {
      claimId: 'CLM-004',
      exactClaim: 'Data subjects hold a mandatory right to erasure without undue delay when data is no longer necessary, subject to statutory legal-obligation exceptions.',
      statuteName: 'General Data Protection Regulation (EU) 2016/679',
      frameworkCode: 'GDPR',
      sectionOrArticle: 'Article 17(1)',
      verbatimExcerpt:
        'The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her without undue delay and the controller shall have the obligation to erase personal data without undue delay where one of the grounds in paragraph 1 applies, including where the personal data are no longer necessary in relation to the purposes for which they were collected or otherwise processed.',
      sourceFileId: 'EU_2016_679_GDPR_Reference_Corpus.txt',
      pageOrLocation: 'Chapter III, Section 3, Article 17(1), p. 43',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Exact verbatim match confirmed against reference corpus.',
      relatedProductRequirement: '7-year immutable append-only audit warehouse',
      relatedConflictId: 'CNF-002',
      claimNature: 'verbatim_statute',
    },
    {
      claimId: 'CLM-005',
      exactClaim: 'GDPR Article 17(3)(b) permits retaining data strictly where required by Union or Member State legal obligations.',
      statuteName: 'General Data Protection Regulation (EU) 2016/679',
      frameworkCode: 'GDPR',
      sectionOrArticle: 'Article 17(3)(b)',
      verbatimExcerpt:
        'Paragraphs 1 and 2 shall not apply to the extent that processing is necessary for compliance with a legal obligation which requires processing by Union or Member State law to which the controller is subject or for the performance of a task carried out in the public interest.',
      sourceFileId: 'EU_2016_679_GDPR_Reference_Corpus.txt',
      pageOrLocation: 'Chapter III, Section 3, Article 17(3)(b), p. 44',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Exact verbatim match confirmed against reference corpus.',
      relatedProductRequirement: '7-year immutable append-only audit warehouse',
      relatedConflictId: 'CNF-002',
      claimNature: 'verbatim_statute',
    },
    {
      claimId: 'CLM-006',
      exactClaim: 'India DPDP Act Section 12(1) grants Data Principals the right to correction and erasure of personal data processed on consent.',
      statuteName: 'India Digital Personal Data Protection Act, 2023',
      frameworkCode: 'DPDP_2023',
      sectionOrArticle: 'Section 12(1)',
      verbatimExcerpt:
        'A Data Principal shall have the right to correction, completion, updating and erasure of her personal data for the processing of which she has previously given consent, in accordance with any requirement or procedure under any law for the time being in force.',
      sourceFileId: 'India_DPDP_Act_2023_Reference_Corpus.txt',
      pageOrLocation: 'Chapter III, Section 12(1), p. 11',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Exact verbatim match confirmed against reference corpus.',
      relatedProductRequirement: '7-year immutable append-only audit warehouse',
      relatedConflictId: 'CNF-002',
      claimNature: 'verbatim_statute',
    },
    {
      claimId: 'CLM-007',
      exactClaim: 'CCPA/CPRA requires personal information retention to remain reasonably necessary and proportionate to collected purposes.',
      statuteName: 'California Consumer Privacy Act / CPRA (Cal. Civ. Code § 1798.100 et seq.)',
      frameworkCode: 'CCPA_CPRA',
      sectionOrArticle: '§ 1798.100(c)',
      verbatimExcerpt:
        'A business collection, use, retention, and sharing of a consumer personal information shall be reasonably necessary and proportionate to achieve the purposes for which the personal information was collected or processed, or for another disclosed purpose that is compatible with the context in which the personal information was collected, and not further processed in a manner that is incompatible with those purposes.',
      sourceFileId: 'California_CCPA_CPRA_Reference_Corpus.txt',
      pageOrLocation: 'Title 1.81.5, § 1798.100(c), p. 3',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Exact verbatim match confirmed against reference corpus.',
      relatedProductRequirement: 'Unbounded 7-year raw telemetry retention in US-East',
      relatedConflictId: 'CNF-003',
      claimNature: 'verbatim_statute',
    },
    {
      claimId: 'CLM-008',
      exactClaim: 'EU AI Act requires automatic logging over system lifetime and human oversight for high-risk AI systems.',
      statuteName: 'European Union Artificial Intelligence Act (Regulation (EU) 2024/1689)',
      frameworkCode: 'EU_AI_ACT',
      sectionOrArticle: 'Article 12(1)',
      verbatimExcerpt:
        'High-risk AI systems shall technically allow for the automatic recording of events (logs) over the lifetime of the system.',
      sourceFileId: 'EU_2024_1689_AI_Act_Reference_Corpus.txt',
      pageOrLocation: 'Chapter III, Section 2, Article 12(1), p. 56',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Exact verbatim match confirmed against reference corpus.',
      relatedProductRequirement: 'Automated AI fraud flagging',
      relatedConflictId: 'CNF-003',
      claimNature: 'verbatim_statute',
    },
    {
      claimId: 'CLM-009',
      exactClaim: 'GDPR mandates 72-hour supervisory authority breach notification unless unlikely to pose a risk.',
      statuteName: 'General Data Protection Regulation (EU) 2016/679',
      frameworkCode: 'GDPR',
      sectionOrArticle: 'Article 33(1)',
      verbatimExcerpt:
        'In the case of a personal data breach, the controller shall without undue delay and, where feasible, not later than 72 hours after having become aware of it, notify the personal data breach to the supervisory authority competent in accordance with Article 55, unless the personal data breach is unlikely to result in a risk to the rights and freedoms of natural persons.',
      sourceFileId: 'EU_2016_679_GDPR_Reference_Corpus.txt',
      pageOrLocation: 'Chapter IV, Section 2, Article 33(1), p. 52',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Exact verbatim match confirmed against reference corpus.',
      relatedProductRequirement: 'PagerDuty Security Ops incident pipeline',
      relatedConflictId: null,
      claimNature: 'verbatim_statute',
    },
    {
      claimId: 'CLM-010',
      exactClaim: 'India DPDP Act requires breach intimation to both the Data Protection Board and each affected Data Principal.',
      statuteName: 'India Digital Personal Data Protection Act, 2023',
      frameworkCode: 'DPDP_2023',
      sectionOrArticle: 'Section 8(6)',
      verbatimExcerpt:
        'In the event of a personal data breach, the Data Fiduciary shall give the Board and each affected Data Principal, intimation of such breach in such form and manner as may be prescribed.',
      sourceFileId: 'India_DPDP_Act_2023_Reference_Corpus.txt',
      pageOrLocation: 'Chapter II, Section 8(6), p. 9',
      verificationStatus: 'VERIFIED',
      verificationNotes: 'Exact verbatim match confirmed against reference corpus.',
      relatedProductRequirement: 'PagerDuty Security Ops incident pipeline',
      relatedConflictId: null,
      claimNature: 'verbatim_statute',
    },
  ],
  obligations: [
    {
      obligationId: 'OBL-001',
      frameworkCode: 'GDPR',
      sectionOrArticle: 'Article 17(1)',
      category: 'Mandatory Right',
      regulatoryScope: 'EU/EEA Data Subjects',
      summary: 'Execute erasure of unnecessary or consent-withdrawn personal data without undue delay.',
      isNonWaivable: true,
      claimId: 'CLM-004',
      verificationStatus: 'VERIFIED',
    },
    {
      obligationId: 'OBL-002',
      frameworkCode: 'DPDP_2023',
      sectionOrArticle: 'Section 12(1)',
      category: 'Mandatory Right',
      regulatoryScope: 'Indian Data Principals',
      summary: 'Provide correction, updating, and erasure mechanisms for consent-based personal data.',
      isNonWaivable: true,
      claimId: 'CLM-006',
      verificationStatus: 'VERIFIED',
    },
    {
      obligationId: 'OBL-003',
      frameworkCode: 'GDPR',
      sectionOrArticle: 'Article 33(1)',
      category: 'Obligation',
      regulatoryScope: 'EU/EEA Controllers',
      summary: 'Notify competent supervisory authority within 72 hours of personal data breach awareness.',
      isNonWaivable: true,
      claimId: 'CLM-009',
      verificationStatus: 'VERIFIED',
    },
    {
      obligationId: 'OBL-004',
      frameworkCode: 'DPDP_2023',
      sectionOrArticle: 'Section 8(6)',
      category: 'Obligation',
      regulatoryScope: 'Data Fiduciaries handling Indian personal data',
      summary: 'Intimate personal data breaches to both the Data Protection Board and every affected individual.',
      isNonWaivable: true,
      claimId: 'CLM-010',
      verificationStatus: 'VERIFIED',
    },
    {
      obligationId: 'OBL-005',
      frameworkCode: 'GDPR',
      sectionOrArticle: 'Article 44 & 46(1)',
      category: 'Condition',
      regulatoryScope: 'Cross-border EU-to-US personal data transfers',
      summary: 'Enforce Chapter V transfer mechanism and supplementary encryption/access safeguards before replication.',
      isNonWaivable: false,
      claimId: 'CLM-001',
      verificationStatus: 'VERIFIED',
    },
    {
      obligationId: 'OBL-006',
      frameworkCode: 'DPDP_2023',
      sectionOrArticle: 'Section 16(2)',
      category: 'Condition',
      regulatoryScope: 'Indian financial & payment data transfers',
      summary: 'Preserve stricter sector-specific localisation laws (e.g. RBI payment system data localisation) over general transfer permissions.',
      isNonWaivable: false,
      claimId: 'CLM-003',
      verificationStatus: 'VERIFIED',
    },
    {
      obligationId: 'OBL-007',
      frameworkCode: 'CCPA_CPRA',
      sectionOrArticle: '§ 1798.100(c)',
      category: 'Obligation',
      regulatoryScope: 'California consumers',
      summary: 'Bound retention and telemetry sharing to reasonably necessary and proportionate purposes.',
      isNonWaivable: false,
      claimId: 'CLM-007',
      verificationStatus: 'VERIFIED',
    },
    {
      obligationId: 'OBL-008',
      frameworkCode: 'EU_AI_ACT',
      sectionOrArticle: 'Article 12(1)',
      category: 'Obligation',
      regulatoryScope: 'High-risk AI fraud/credit scoring modules',
      summary: 'Maintain automatic lifetime event logs and human oversight hooks without storing unredacted raw PII in log payloads.',
      isNonWaivable: true,
      claimId: 'CLM-008',
      verificationStatus: 'VERIFIED',
    },
  ],
  conflicts: [
    {
      conflictId: 'CNF-001',
      frameworkA: 'GDPR',
      sectionA: 'Article 44 & Article 46(1)',
      frameworkB: 'DPDP_2023',
      sectionB: 'Section 16(2)',
      verbatimProvisionA:
        'Any transfer of personal data which are undergoing processing or are intended for processing after transfer to a third country or to an international organisation shall take place only if, subject to the other provisions of this Regulation, the conditions laid down in this Chapter are complied with by the controller and processor, including for onward transfers of personal data from the third country or an international organisation to another third country or to another international organisation.',
      verbatimProvisionB:
        'Nothing contained in this section shall restrict the applicability of any law for the time being in force in India that provides for a higher degree of protection for or restriction on transfer of personal data by a Data Fiduciary outside India in relation to any personal data or Data Fiduciary or class thereof.',
      highlightPhraseA: 'shall take place only if... the conditions laid down in this Chapter are complied with',
      highlightPhraseB: 'higher degree of protection for or restriction on transfer of personal data by a Data Fiduciary outside India',
      sourceFileA: 'EU_2016_679_GDPR_Reference_Corpus.txt',
      sourceFileB: 'India_DPDP_Act_2023_Reference_Corpus.txt',
      pageA: 'Chapter V, Article 44, p. 60',
      pageB: 'Chapter IV, Section 16(2), p. 13',
      productRequirementAffected: 'Continuous unencrypted replication of EU and Indian KYC & payment records into central US-East audit warehouse',
      natureOfConflict:
        'Centralized global audit streaming treats EU and Indian raw KYC records as uniformly replicable to Virginia (us-east-1), violating both GDPR Chapter V transfer safeguards and Indian sectoral payment localisation preserved by DPDP Section 16(2).',
      classification: 'Conditional conflict',
      legalExplanation:
        'While GDPR Art. 44/46(1) allows transfers under approved safeguards (SCCs + EU-US DPF/TIA), DPDP Sec. 16(2) explicitly preserves stricter Indian sectoral localisation laws (such as RBI payment data storage mandates). A single uniform US-East raw replication pipeline cannot simultaneously satisfy strict domestic storage mandates and unrestricted central ingestion.',
      technicalImplications:
        'Must eliminate raw PII streaming from Mumbai and Frankfurt into us-east-1. Central audit warehouse may only ingest tokenized, aggregated, or pseudonymized audit proofs unless a verified regional gateway brokers scoped read-only queries.',
      proposedWorkaround:
        'Deploy Regional Processing Gateways in Frankfurt (eu-central-1) and Mumbai (ap-south-1) with local KMS encryption; expose a Federated Audit Interface that streams zero-PII cryptographic audit digests and scoped, audited view-only tokens to global compliance officers.',
      residualRisk: 'moderate',
      verificationStatus: 'VERIFIED',
      claimIds: ['CLM-001', 'CLM-002', 'CLM-003'],
      plainLanguageSummary:
        'You cannot automatically copy raw customer IDs and bank data from India and Europe into a single US database. Keep raw data inside regional vaults in Frankfurt and Mumbai and send only anonymized audit summaries to the US.',
    },
    {
      conflictId: 'CNF-002',
      frameworkA: 'GDPR',
      sectionA: 'Article 17(1) vs Article 17(3)(b)',
      frameworkB: 'DPDP_2023',
      sectionB: 'Section 12(1)',
      verbatimProvisionA:
        'The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her without undue delay and the controller shall have the obligation to erase personal data without undue delay where one of the grounds in paragraph 1 applies, including where the personal data are no longer necessary in relation to the purposes for which they were collected or otherwise processed.',
      verbatimProvisionB:
        'A Data Principal shall have the right to correction, completion, updating and erasure of her personal data for the processing of which she has previously given consent, in accordance with any requirement or procedure under any law for the time being in force.',
      highlightPhraseA: 'obligation to erase personal data without undue delay',
      highlightPhraseB: 'right to correction, completion, updating and erasure of her personal data',
      sourceFileA: 'EU_2016_679_GDPR_Reference_Corpus.txt',
      sourceFileB: 'India_DPDP_Act_2023_Reference_Corpus.txt',
      pageA: 'Chapter III, Section 3, Article 17(1), p. 43',
      pageB: 'Chapter III, Section 12(1), p. 11',
      productRequirementAffected: '7-year immutable append-only financial audit ledger containing raw KYC and device telemetry',
      natureOfConflict:
        'An append-only WORM (Write-Once-Read-Many) ledger storing raw personal identifiers makes technical erasure impossible, colliding with mandatory deletion rights for non-statutorily mandated fields (e.g., device fingerprints, behavioral fraud scores).',
      classification: 'Technical incompatibility',
      legalExplanation:
        'GDPR Art. 17(3)(b) and DPDP Sec. 12(1) carve out erasure exceptions ONLY where retention is strictly required by Union/Member State or Indian statutory banking law. However, device fingerprints, marketing consent logs, and raw third-party analytics fields bundled into the same immutable append-only row are NOT covered by statutory AML retention mandates and remain subject to mandatory erasure.',
      technicalImplications:
        'Cannot embed unencrypted personal data or non-statutory telemetry directly inside immutable append-only blocks.',
      proposedWorkaround:
        'Decouple the immutable ledger from personal identity using Per-Subject Crypto-Shredding Keys and tiered retention: store only salted cryptographic hashes inside the 7-year append-only audit log, and store erasable PII attributes in an encrypted regional vault whose subject DEK (Data Encryption Key) is destroyed upon verified erasure request (unless legal hold under Art. 17(3)(b) applies).',
      residualRisk: 'low',
      verificationStatus: 'VERIFIED',
      claimIds: ['CLM-004', 'CLM-005', 'CLM-006'],
      plainLanguageSummary:
        'Putting raw user names and device IDs into a permanent, un-editable 7-year log prevents you from deleting user data when legally required. Instead, store only scrambled reference IDs in the permanent log and keep personal details in an encrypted regional vault with a per-user key that can be wiped.',
    },
    {
      conflictId: 'CNF-003',
      frameworkA: 'EU_AI_ACT',
      sectionA: 'Article 12(1)',
      frameworkB: 'CCPA_CPRA',
      sectionB: '§ 1798.100(c)',
      verbatimProvisionA:
        'High-risk AI systems shall technically allow for the automatic recording of events (logs) over the lifetime of the system.',
      verbatimProvisionB:
        'A business collection, use, retention, and sharing of a consumer personal information shall be reasonably necessary and proportionate to achieve the purposes for which the personal information was collected or processed, or for another disclosed purpose that is compatible with the context in which the personal information was collected, and not further processed in a manner that is incompatible with those purposes.',
      highlightPhraseA: 'automatic recording of events (logs) over the lifetime of the system',
      highlightPhraseB: 'reasonably necessary and proportionate to achieve the purposes',
      sourceFileA: 'EU_2024_1689_AI_Act_Reference_Corpus.txt',
      sourceFileB: 'California_CCPA_CPRA_Reference_Corpus.txt',
      pageA: 'Chapter III, Section 2, Article 12(1), p. 56',
      pageB: 'Title 1.81.5, § 1798.100(c), p. 3',
      productRequirementAffected: 'Lifetime AI fraud scoring logs streamed to Snowflake US Analytics',
      natureOfConflict:
        'Apparent tension between EU AI Act lifetime automatic event logging and CCPA/CPRA proportionality & data minimization.',
      classification: 'Apparent conflict',
      legalExplanation:
        'These provisions do not legally contradict one another: EU AI Act Art. 12(1) mandates operational event traceability for high-risk AI decisions, not unbounded retention of raw consumer PII in external analytics warehouses. Streaming full raw customer payloads to Snowflake US Analytics violates CCPA § 1798.100(c) proportionality without being required by Art. 12(1).',
      technicalImplications:
        'Strip direct PII from AI telemetry streams before ingestion into Snowflake US Analytics; log model version, decision thresholds, and pseudonymous correlation tokens.',
      proposedWorkaround:
        'Implement an Edge Redaction & Minimization Filter inside Regional Gateways so EU AI Act Art. 12 logs record deterministic decision traces and human-oversight flags using rotating pseudonymous IDs.',
      residualRisk: 'low',
      verificationStatus: 'VERIFIED',
      claimIds: ['CLM-007', 'CLM-008'],
      plainLanguageSummary:
        'EU AI rules require logging AI fraud decisions over time, while California law limits storing unnecessary personal info. This is an apparent conflict that disappears when your AI logs store decision metadata and scrambled IDs instead of raw customer details.',
    },
  ],
  architectures: {
    current: {
      variantKey: 'current',
      title: 'Current Proposed Architecture (Non-Compliant)',
      summary:
        'Direct cross-border replication of raw EU, Indian, and US KYC and telemetry records into a centralized us-east-1 append-only warehouse and Snowflake analytics.',
      legalAssumptions: [
        'Assumes global raw data centralization is permitted without regional transfer safeguards.',
        'Assumes 7-year financial audit mandate overrides all erasure rights.',
      ],
      limitations: [
        'Violates GDPR Chapter V transfer restrictions and DPDP Section 16(2) sectoral localisation.',
        'Blocks erasure of non-statutory telemetry in WORM audit tables.',
      ],
      residualRisks: [
        'Critical regulatory enforcement risk in EU and India.',
        'Inability to fulfill DSAR deletion/correction workflows.',
      ],
      nodes: [
        {
          id: 'cur-app',
          label: 'Global Merchant App',
          category: 'application',
          x: 60,
          y: 160,
          regionTag: 'Global Edge',
          purpose: 'Collects KYC documents, IBANs, and payment payloads from EU, India, and US users.',
          applicableEvidence: [
            { claimId: 'CLM-001', statute: 'GDPR', section: 'Art. 44', verificationStatus: 'VERIFIED' },
          ],
          technicalControls: ['TLS 1.3 ingress'],
          relatedConflicts: ['CNF-001'],
          implementationRecommendations: ['Route traffic through jurisdiction-aware regional gateways.'],
          legalRequirementVsChoice: {
            legalMandates: ['Obtain affirmative, purpose-limited consent (DPDP Sec. 6(1))'],
            engineeringChoices: ['Unified React/API edge client'],
          },
          riskState: 'warning',
        },
        {
          id: 'cur-xb',
          label: 'Direct US-East Replication',
          category: 'cross_border',
          x: 310,
          y: 160,
          regionTag: 'EU/IN -> us-east-1',
          purpose: 'Streams unredacted personal and payment data across borders.',
          applicableEvidence: [
            { claimId: 'CLM-001', statute: 'GDPR', section: 'Art. 44', verificationStatus: 'VERIFIED' },
            { claimId: 'CLM-003', statute: 'DPDP_2023', section: 'Sec. 16(2)', verificationStatus: 'VERIFIED' },
          ],
          technicalControls: ['Basic transport encryption only'],
          relatedConflicts: ['CNF-001'],
          implementationRecommendations: ['Decommission raw cross-border streaming immediately.'],
          legalRequirementVsChoice: {
            legalMandates: ['Satisfy GDPR Ch. V & DPDP Sec. 16(2) before transfer'],
            engineeringChoices: ['Kafka cross-region mirror'],
          },
          riskState: 'conflict',
        },
        {
          id: 'cur-audit',
          label: 'Central WORM Audit Lake',
          category: 'audit',
          x: 560,
          y: 90,
          regionTag: 'us-east-1',
          purpose: 'Stores immutable 7-year raw KYC and transaction rows.',
          applicableEvidence: [
            { claimId: 'CLM-004', statute: 'GDPR', section: 'Art. 17(1)', verificationStatus: 'VERIFIED' },
            { claimId: 'CLM-006', statute: 'DPDP_2023', section: 'Sec. 12(1)', verificationStatus: 'VERIFIED' },
          ],
          technicalControls: ['S3 Object Lock (WORM)'],
          relatedConflicts: ['CNF-002'],
          implementationRecommendations: ['Replace raw PII columns with salted cryptographic references.'],
          legalRequirementVsChoice: {
            legalMandates: ['Honor mandatory erasure for non-statutory fields'],
            engineeringChoices: ['Single centralized WORM bucket'],
          },
          riskState: 'conflict',
        },
        {
          id: 'cur-3p',
          label: 'Snowflake US & Fraud AI',
          category: 'third_party',
          x: 560,
          y: 235,
          regionTag: 'us-east-1',
          purpose: 'Runs AI fraud scoring and analytics on unminimized payloads.',
          applicableEvidence: [
            { claimId: 'CLM-007', statute: 'CCPA_CPRA', section: '§ 1798.100(c)', verificationStatus: 'VERIFIED' },
            { claimId: 'CLM-008', statute: 'EU_AI_ACT', section: 'Art. 12(1)', verificationStatus: 'VERIFIED' },
          ],
          technicalControls: ['Role-based warehouse access'],
          relatedConflicts: ['CNF-003'],
          implementationRecommendations: ['Strip direct PII before external analytics export.'],
          legalRequirementVsChoice: {
            legalMandates: ['Limit retention to proportionate purpose (§ 1798.100(c))'],
            engineeringChoices: ['External Snowflake BI connector'],
          },
          riskState: 'conflict',
        },
      ],
      edges: [
        { id: 'ce-1', from: 'cur-app', to: 'cur-xb', label: 'Raw KYC + Telemetry', dataClass: 'PII / Financial', encrypted: true, crossBorder: true, hasConflict: true },
        { id: 'ce-2', from: 'cur-xb', to: 'cur-audit', label: 'Append Raw PII', dataClass: 'PII / KYC', encrypted: true, crossBorder: true, hasConflict: true },
        { id: 'ce-3', from: 'cur-xb', to: 'cur-3p', label: 'Unredacted AI Stream', dataClass: 'Behavioral PII', encrypted: true, crossBorder: true, hasConflict: true },
      ],
    },
    proposed: {
      variantKey: 'proposed',
      title: 'Proposed Compliant Architecture (Regional Federated + Crypto-Shredding)',
      summary:
        'Enforces regional data residency in Frankfurt, Mumbai, and Virginia with local KMS per-subject encryption keys, federated zero-PII audit digests, automated 72h breach escalation, and non-waivable erasure orchestration.',
      legalAssumptions: [
        'Indian payment & KYC data remains resident in Mumbai (ap-south-1) per DPDP Sec. 16(2) sectoral mandates.',
        'EU personal data stays in Frankfurt (eu-central-1) with only pseudonymized/aggregated audit proofs crossing borders under SCCs.',
      ],
      limitations: [
        'Cross-border fraud correlation requires federated model scoring rather than raw table joins.',
        'Requires maintaining regional KMS clusters in 3 jurisdictions.',
      ],
      residualRisks: [
        'Low residual risk: re-identification risk mitigated via per-subject key separation and strict RBAC.',
      ],
      nodes: [
        {
          id: 'prop-app',
          label: 'User Application & Consent',
          category: 'consent',
          x: 40,
          y: 165,
          regionTag: 'Global Edge',
          purpose: 'Captures granular, affirmative, purpose-bound consent before regional routing.',
          applicableEvidence: [
            { claimId: 'CLM-007', statute: 'CCPA_CPRA', section: '§ 1798.100(c)', verificationStatus: 'VERIFIED' },
          ],
          technicalControls: ['Jurisdiction Geo-Router', 'Consent Receipt Ledger', 'Purpose Tagging'],
          relatedConflicts: [],
          implementationRecommendations: ['Bind consent tokens to every downstream API call.'],
          legalRequirementVsChoice: {
            legalMandates: ['Free, specific, unambiguous affirmative consent (DPDP Sec. 6(1))'],
            engineeringChoices: ['Edge JWT consent claim propagation'],
          },
          riskState: 'nominal',
        },
        {
          id: 'prop-gw',
          label: 'Regional Processing Gateways',
          category: 'gateway',
          x: 245,
          y: 165,
          regionTag: 'EU / IN / US',
          purpose: 'Terminates regional traffic, enforces data minimization, and blocks raw cross-border PII egress.',
          applicableEvidence: [
            { claimId: 'CLM-001', statute: 'GDPR', section: 'Art. 44', verificationStatus: 'VERIFIED' },
            { claimId: 'CLM-003', statute: 'DPDP_2023', section: 'Sec. 16(2)', verificationStatus: 'VERIFIED' },
          ],
          technicalControls: ['PII Egress DLP Firewall', 'Field-Level Tokenization', 'mTLS Mesh'],
          relatedConflicts: ['CNF-001'],
          implementationRecommendations: ['Deploy identical gateway policy bundles in eu-central-1, ap-south-1, us-east-1.'],
          legalRequirementVsChoice: {
            legalMandates: ['Prevent unauthorized cross-border transfers'],
            engineeringChoices: ['Envoy/OPA regional policy gateway'],
          },
          riskState: 'nominal',
        },
        {
          id: 'prop-db',
          label: 'Local Regional Vaults',
          category: 'database',
          x: 465,
          y: 65,
          regionTag: 'Frankfurt / Mumbai / VA',
          purpose: 'Stores raw KYC and transaction data strictly within home jurisdiction boundaries.',
          applicableEvidence: [
            { claimId: 'CLM-003', statute: 'DPDP_2023', section: 'Sec. 16(2)', verificationStatus: 'VERIFIED' },
          ],
          technicalControls: ['Regional Cloud SQL Isolation', 'Row-Level Residency Locks'],
          relatedConflicts: ['CNF-001'],
          implementationRecommendations: ['Pin storage volumes and automated backups to local region only.'],
          legalRequirementVsChoice: {
            legalMandates: ['Comply with Indian sectoral residency & GDPR Art. 44'],
            engineeringChoices: ['Multi-region isolated Postgres clusters'],
          },
          riskState: 'nominal',
        },
        {
          id: 'prop-kms',
          label: 'Local KMS & Crypto-Shredding',
          category: 'encryption',
          x: 465,
          y: 165,
          regionTag: 'Regional HSM',
          purpose: 'Manages per-subject Data Encryption Keys (DEKs) enabling verifiable erasure without corrupting audit hashes.',
          applicableEvidence: [
            { claimId: 'CLM-004', statute: 'GDPR', section: 'Art. 17(1)', verificationStatus: 'VERIFIED' },
            { claimId: 'CLM-006', statute: 'DPDP_2023', section: 'Sec. 12(1)', verificationStatus: 'VERIFIED' },
          ],
          technicalControls: ['BYOK Regional HSM', 'Per-Subject Key Wrapping', 'Legal-Hold Override Guard'],
          relatedConflicts: ['CNF-002'],
          implementationRecommendations: ['Check statutory Art. 17(3)(b) legal-hold flag before destroying subject DEK.'],
          legalRequirementVsChoice: {
            legalMandates: ['Fulfill erasure without undue delay while honoring statutory holds'],
            engineeringChoices: ['Per-subject envelope encryption'],
          },
          riskState: 'nominal',
        },
        {
          id: 'prop-erasure',
          label: 'Erasure & Retention Engine',
          category: 'erasure',
          x: 465,
          y: 265,
          regionTag: 'Regional Orchestrator',
          purpose: 'Automates DSAR deletion, correction, and CCPA retention expiry across regional vaults and KMS.',
          applicableEvidence: [
            { claimId: 'CLM-004', statute: 'GDPR', section: 'Art. 17(1)', verificationStatus: 'VERIFIED' },
            { claimId: 'CLM-007', statute: 'CCPA_CPRA', section: '§ 1798.100(c)', verificationStatus: 'VERIFIED' },
          ],
          technicalControls: ['30-Day SLA Queue', 'TTL Telemetry Purge', 'Signed Erasure Receipts'],
          relatedConflicts: ['CNF-002', 'CNF-003'],
          implementationRecommendations: ['Never permit WORM retention policies to block non-statutory telemetry deletion.'],
          legalRequirementVsChoice: {
            legalMandates: ['Mandatory right to erasure & correction (non-waivable)'],
            engineeringChoices: ['Temporal workflow orchestrator'],
          },
          riskState: 'nominal',
        },
        {
          id: 'prop-fed',
          label: 'Federated Audit & AI Logs',
          category: 'cross_border',
          x: 695,
          y: 105,
          regionTag: 'Global Control Plane',
          purpose: 'Aggregates zero-PII cryptographic audit proofs and EU AI Act Art. 12 decision logs for global auditors.',
          applicableEvidence: [
            { claimId: 'CLM-008', statute: 'EU_AI_ACT', section: 'Art. 12(1)', verificationStatus: 'VERIFIED' },
          ],
          technicalControls: ['Zero-PII Merkle Audit Digests', 'Scoped Just-in-Time Read Tokens', 'Human Oversight Queue'],
          relatedConflicts: ['CNF-001', 'CNF-003'],
          implementationRecommendations: ['Expose regional inspection via federated query proxy without copying raw PII.'],
          legalRequirementVsChoice: {
            legalMandates: ['EU AI Act Art. 12 automatic logging & Art. 14 human oversight'],
            engineeringChoices: ['Federated GraphQL/gRPC audit query plane'],
          },
          riskState: 'nominal',
        },
        {
          id: 'prop-breach',
          label: 'Breach Notification Engine',
          category: 'breach',
          x: 695,
          y: 235,
          regionTag: 'Global SecOps',
          purpose: 'Enforces 72-hour GDPR supervisory notice and DPDP Board + Data Principal breach intimation.',
          applicableEvidence: [
            { claimId: 'CLM-009', statute: 'GDPR', section: 'Art. 33(1)', verificationStatus: 'VERIFIED' },
            { claimId: 'CLM-010', statute: 'DPDP_2023', section: 'Sec. 8(6)', verificationStatus: 'VERIFIED' },
          ],
          technicalControls: ['72h Countdown SLA Playbook', 'Automated Authority Filing Drafts', 'Affected User Registry'],
          relatedConflicts: [],
          implementationRecommendations: ['Route PagerDuty severity-1 alerts directly to DPO & Legal Counsel timers.'],
          legalRequirementVsChoice: {
            legalMandates: ['Non-waivable 72h GDPR Art. 33(1) & DPDP Sec. 8(6) notice deadlines'],
            engineeringChoices: ['PagerDuty + SOAR compliance webhook'],
          },
          riskState: 'nominal',
        },
      ],
      edges: [
        { id: 'pe-1', from: 'prop-app', to: 'prop-gw', label: 'Consent-Tagged Ingress', dataClass: 'Authenticated Payload', encrypted: true, crossBorder: false },
        { id: 'pe-2', from: 'prop-gw', to: 'prop-db', label: 'Local Residency Write', dataClass: 'Encrypted PII', encrypted: true, crossBorder: false },
        { id: 'pe-3', from: 'prop-gw', to: 'prop-kms', label: 'Wrap Subject DEK', dataClass: 'Key Material', encrypted: true, crossBorder: false },
        { id: 'pe-4', from: 'prop-erasure', to: 'prop-kms', label: 'Shred DEK (Non-Hold)', dataClass: 'Erasure Command', encrypted: true, crossBorder: false },
        { id: 'pe-5', from: 'prop-gw', to: 'prop-fed', label: 'Zero-PII Audit Digest', dataClass: 'Pseudonymous Proof', encrypted: true, crossBorder: true },
        { id: 'pe-6', from: 'prop-fed', to: 'prop-breach', label: 'Anomaly Trigger', dataClass: 'Security Telemetry', encrypted: true, crossBorder: false },
      ],
    },
    alternative: {
      variantKey: 'alternative',
      title: 'Alternative Architecture (Zero-Knowledge & On-Premise Enclave)',
      summary:
        'Replaces federated audit queries with confidential computing enclaves and zero-knowledge compliance proofs so no global auditor ever accesses regional plaintext.',
      legalAssumptions: [
        'Auditors accept cryptographically attested ZK compliance proofs instead of row-level inspection.',
      ],
      limitations: [
        'Higher engineering complexity and latency for ad-hoc regulatory audits.',
      ],
      residualRisks: [
        'Moderate operational risk if external financial regulators require raw transaction export.',
      ],
      nodes: [
        {
          id: 'alt-app',
          label: 'Regional Client Enclave',
          category: 'application',
          x: 70,
          y: 165,
          regionTag: 'EU / IN / US',
          purpose: 'Collects and encrypts financial payloads inside hardware-attested client session.',
          applicableEvidence: [
            { claimId: 'CLM-001', statute: 'GDPR', section: 'Art. 44', verificationStatus: 'VERIFIED' },
          ],
          technicalControls: ['Client-Side Envelope Encryption'],
          relatedConflicts: [],
          implementationRecommendations: ['Use WebCrypto + regional enclave attestation.'],
          legalRequirementVsChoice: {
            legalMandates: ['Strict data minimization'],
            engineeringChoices: ['Confidential compute ingress'],
          },
          riskState: 'nominal',
        },
        {
          id: 'alt-db',
          label: 'Air-Gapped Sovereign Vaults',
          category: 'database',
          x: 335,
          y: 110,
          regionTag: 'Sovereign Regions',
          purpose: 'Zero cross-border replication; completely isolated regional storage.',
          applicableEvidence: [
            { claimId: 'CLM-003', statute: 'DPDP_2023', section: 'Sec. 16(2)', verificationStatus: 'VERIFIED' },
          ],
          technicalControls: ['Air-Gapped VPC', 'No Egress Route'],
          relatedConflicts: ['CNF-001'],
          implementationRecommendations: ['Restrict cross-region peering entirely.'],
          legalRequirementVsChoice: {
            legalMandates: ['Full localisation compliance'],
            engineeringChoices: ['Zero-egress regional VPC'],
          },
          riskState: 'nominal',
        },
        {
          id: 'alt-zk',
          label: 'ZK Compliance Prover',
          category: 'audit',
          x: 335,
          y: 230,
          regionTag: 'Confidential TEE',
          purpose: 'Generates verifiable AML/audit assertions without revealing underlying PII.',
          applicableEvidence: [
            { claimId: 'CLM-008', statute: 'EU_AI_ACT', section: 'Art. 12(1)', verificationStatus: 'VERIFIED' },
          ],
          technicalControls: ['TEE Attestation', 'SNARK Audit Proofs'],
          relatedConflicts: ['CNF-002', 'CNF-003'],
          implementationRecommendations: ['Verify external auditor acceptance prior to rollout.'],
          legalRequirementVsChoice: {
            legalMandates: ['Auditability without unnecessary PII exposure'],
            engineeringChoices: ['Confidential TEE + ZK Prover'],
          },
          riskState: 'nominal',
        },
        {
          id: 'alt-global',
          label: 'Global Proof Verifier',
          category: 'cross_border',
          x: 615,
          y: 165,
          regionTag: 'us-east-1',
          purpose: 'Stores mathematical audit proofs only; contains zero personal data.',
          applicableEvidence: [
            { claimId: 'CLM-007', statute: 'CCPA_CPRA', section: '§ 1798.100(c)', verificationStatus: 'VERIFIED' },
          ],
          technicalControls: ['Immutable Proof Registry'],
          relatedConflicts: [],
          implementationRecommendations: ['Pair with regional breach notification webhook.'],
          legalRequirementVsChoice: {
            legalMandates: ['Zero personal data transferred across borders'],
            engineeringChoices: ['Cryptographic proof ledger'],
          },
          riskState: 'nominal',
        },
      ],
      edges: [
        { id: 'ae-1', from: 'alt-app', to: 'alt-db', label: 'Sovereign Storage', dataClass: 'Encrypted PII', encrypted: true, crossBorder: false },
        { id: 'ae-2', from: 'alt-db', to: 'alt-zk', label: 'Local Enclave Attestation', dataClass: 'Local Read Only', encrypted: true, crossBorder: false },
        { id: 'ae-3', from: 'alt-zk', to: 'alt-global', label: 'ZK Compliance Proof', dataClass: 'Zero-PII Proof', encrypted: true, crossBorder: true },
      ],
    },
  },
  mandatoryRightsAudit: [
    {
      checkId: 'MRP-001',
      rightName: 'Right to Erasure / Deletion',
      frameworkCode: 'GDPR / DPDP_2023 / CCPA_CPRA',
      sectionOrArticle: 'GDPR Art. 17(1); DPDP Sec. 12(1); CCPA § 1798.105(a)',
      evaluatedWorkaround: 'Retaining all raw KYC + device telemetry in 7-year immutable WORM logs without deletion capability',
      decision: 'WORKAROUND_REJECTED',
      rationale:
        'Mandatory rights guardrails prohibit bypassing erasure for behavioral/telemetry fields not strictly mandated by statutory AML retention law. Immutable WORM storage of raw PII blocks non-waivable statutory erasure.',
      verifiedEvidence: 'CLM-004 (GDPR Art. 17(1)), CLM-006 (DPDP Sec. 12(1))',
      compliantAlternative:
        'Separate statutory ledger hashes from encrypted PII vaults using Per-Subject KMS Crypto-Shredding with legal-hold verification.',
      requiresHumanReview: true,
    },
    {
      checkId: 'MRP-002',
      rightName: '72-Hour & Dual-Recipient Breach Notification',
      frameworkCode: 'GDPR / DPDP_2023',
      sectionOrArticle: 'GDPR Art. 33(1); DPDP Sec. 8(6)',
      evaluatedWorkaround: 'Batching security incident disclosures into quarterly compliance summaries',
      decision: 'WORKAROUND_REJECTED',
      rationale:
        'Delaying breach notification beyond 72 hours (GDPR) or omitting Data Principal intimation (DPDP) violates non-waivable statutory deadlines.',
      verifiedEvidence: 'CLM-009 (GDPR Art. 33(1)), CLM-010 (DPDP Sec. 8(6))',
      compliantAlternative:
        'Real-time SOAR PagerDuty escalation to DPO with automated 72h SLA timer and dual-recipient notification templates.',
      requiresHumanReview: true,
    },
    {
      checkId: 'MRP-003',
      rightName: 'Data Principal Access & Correction Rights',
      frameworkCode: 'DPDP_2023 / CCPA_CPRA',
      sectionOrArticle: 'DPDP Sec. 11(1), 12(1); CCPA § 1798.106(a)',
      evaluatedWorkaround: 'Federated read-only audit indexing with regional vault write-back for corrections',
      decision: 'PROTECTED',
      rationale:
        'Proposed federated architecture preserves direct regional correction and access workflows without weakening statutory turnaround or accuracy.',
      verifiedEvidence: 'CLM-006 (DPDP Sec. 12(1))',
      compliantAlternative: 'Maintain regional DSAR portal connected to local Postgres vaults.',
      requiresHumanReview: false,
    },
  ],
  policyDocument: [
    { sectionNumber: 1, title: 'Executive Summary', content: 'This draft compliance-engineering specification evaluates the AegisPay Cross-Border Treasury & Audit Ledger against GDPR, India DPDP Act 2023, CCPA/CPRA, HIPAA, and the EU AI Act. Direct raw replication into us-east-1 must be replaced with Regional Processing Gateways, Federated Audit Proofs, and Per-Subject KMS Crypto-Shredding.', citations: ['CLM-001', 'CLM-003', 'CLM-004'] },
    { sectionNumber: 2, title: 'Product Feature Description', content: 'AegisPay aggregates real-time payment settlement records, KYC identifiers, IBANs, and AI fraud risk telemetry across EU, Indian, and US merchant clusters for 7-year auditability and fraud monitoring.', citations: [] },
    { sectionNumber: 3, title: 'Applicable Regulatory Frameworks', content: 'Applies: GDPR (EU), India DPDP Act 2023, CCPA/CPRA (California). Conditionally Applies: EU AI Act (pending high-risk credit/access classification). Does Not Apply: HIPAA (no PHI processed).', citations: ['CLM-001', 'CLM-003', 'CLM-007', 'CLM-008'] },
    { sectionNumber: 4, title: 'Regulatory Applicability Assumptions', content: 'Applicability assumes AegisPay operates merchant onboarding in Germany, France, India, and California without processing healthcare claims or clinical PHI.', citations: [] },
    { sectionNumber: 5, title: 'Verified Statutory Obligations', content: 'Controllers must enforce purpose-limited collection, 72-hour breach reporting (GDPR Art. 33(1)), dual-recipient Indian breach notice (DPDP Sec. 8(6)), Chapter V transfer safeguards (GDPR Art. 44/46(1)), and sectoral Indian localisation (DPDP Sec. 16(2)).', citations: ['CLM-001', 'CLM-002', 'CLM-003', 'CLM-009', 'CLM-010'] },
    { sectionNumber: 6, title: 'Mandatory Rights Checklist', content: 'Non-waivable rights enforced: GDPR Art. 17(1) erasure, DPDP Sec. 11(1) & 12(1) access/correction/erasure, DPDP Sec. 6(1) affirmative consent, CCPA § 1798.105(a)/106(a) deletion/correction, and GDPR/DPDP breach notice.', citations: ['CLM-004', 'CLM-006', 'CLM-009', 'CLM-010'] },
    { sectionNumber: 7, title: 'Legal Conflict Matrix', content: 'Three cross-framework conflicts/tensions evaluated: CNF-001 (Conditional cross-border transfer vs sectoral localisation), CNF-002 (Technical incompatibility between WORM audit logs and erasure), CNF-003 (Apparent conflict between AI Act lifetime logging and CCPA minimization).', citations: ['CLM-001', 'CLM-003', 'CLM-004', 'CLM-007', 'CLM-008'] },
    { sectionNumber: 8, title: 'Conflict Explanations', content: 'Detailed legal and engineering reconciliation shows that decoupling identity from audit digests via regional KMS keys resolves WORM-vs-erasure incompatibility while preserving statutory AML retention.', citations: ['CLM-005', 'CLM-006'] },
    { sectionNumber: 9, title: 'Proposed Technical Architecture', content: 'Three-tier Regional Federated Architecture in eu-central-1, ap-south-1, and us-east-1 coordinated by an Envoy/OPA DLP Gateway and global zero-PII federated audit control plane.', citations: ['CLM-001', 'CLM-003'] },
    { sectionNumber: 10, title: 'Data-Flow Specification', content: 'Ingress traffic terminates in local region; raw KYC remains pinned to regional Cloud SQL; only salted cryptographic audit digests and rotating pseudonymous AI event logs traverse to global control plane.', citations: ['CLM-007', 'CLM-008'] },
    { sectionNumber: 11, title: 'Security and Privacy Controls', content: 'TLS 1.3 ingress, regional HSM BYOK envelope encryption, per-subject DEKs, mTLS service mesh, and RBAC just-in-time auditor tokens.', citations: ['CLM-002'] },
    { sectionNumber: 12, title: 'Data Retention and Erasure Workflows', content: 'Non-statutory behavioral telemetry expires after 90 days; DSAR erasure triggers Art. 17(3)(b) legal-hold check followed by immediate subject DEK destruction.', citations: ['CLM-004', 'CLM-005', 'CLM-006'] },
    { sectionNumber: 13, title: 'Breach Notification Procedures', content: 'Automated SOAR escalation starts a 72-hour countdown under GDPR Art. 33(1) and prepares DPDP Sec. 8(6) Board + Data Principal notifications.', citations: ['CLM-009', 'CLM-010'] },
    { sectionNumber: 14, title: 'Cross-Border Data Transfer Controls', content: 'DLP egress gateways block raw PII replication out of Mumbai and Frankfurt; federated query proxies enforce scoped read-only audit views.', citations: ['CLM-001', 'CLM-002', 'CLM-003'] },
    { sectionNumber: 15, title: 'Policy Recommendations', content: 'Adopt regionalised DPA templates, document Transfer Impact Assessments (TIAs), and institute human-oversight checkpoints for AI fraud escalations.', citations: ['CLM-002', 'CLM-008'] },
    { sectionNumber: 16, title: 'Residual Risk Assessment', content: 'Moving from Current (Critical) to Proposed Federated Architecture lowers residual risk to Low-Moderate, conditioned on legal counsel sign-off on RBI payment localisation scope.', citations: ['CLM-003'] },
    { sectionNumber: 17, title: 'Unverified Issues', content: '1 assertion blocked by Agent 08: un-notified DPDP Section 16(1) country restriction lists cannot be treated as enacted bans until official Gazette notification is uploaded to corpus.', citations: [] },
    { sectionNumber: 18, title: 'Citation Index', content: 'All 10 primary statutory claims (CLM-001 through CLM-010) verified verbatim against official reference corpus documents.', citations: ['CLM-001', 'CLM-002', 'CLM-003', 'CLM-004', 'CLM-005', 'CLM-006', 'CLM-007', 'CLM-008', 'CLM-009', 'CLM-010'] },
    { sectionNumber: 19, title: 'Version History', content: 'v1.0 (Demo Baseline) — Initial multi-agent compliance-engineering evaluation.', citations: [] },
  ],
  unverifiedIssues: [
    {
      issueId: 'UNV-001',
      rejectedAssertion: 'India DPDP Section 16(1) prohibits all personal data transfers to the United States.',
      attemptedCitation: 'India DPDP Act 2023, Section 16(1) Gazette Negative List',
      rejectionReason:
        'Section 16(1) empowers the Central Government to notify restricted countries by notification; no specific country notification list exists in the provided corpus, so claiming a blanket US ban is UNVERIFIED.',
      agentSource: 'AGENT-08 (Independent Validation Agent)',
      requiredAction: 'Upload official Central Government Section 16(1) Gazette notification when published, or rely solely on Section 16(2) sectoral restrictions.',
    },
  ],
};

export const DEMO_AMENDMENT_SEED: {
  frameworkCode: string;
  targetProvision: string;
  originalText: string;
  simulatedText: string;
  effectiveDate: string;
  jurisdiction: string;
  affectedScope: string;
  impactReport: AmendmentImpactReport;
} = {
  frameworkCode: 'DPDP_2023',
  targetProvision: 'Section 16(1)',
  originalText:
    'The Central Government may, by notification, restrict the transfer of personal data by a Data Fiduciary for processing to such country or territory outside India as may be so notified.',
  simulatedText:
    '[SIMULATED AMENDMENT] The Central Government hereby prohibits the transfer or remote mirror replication of financial, KYC, and biometric personal data of Indian Data Principals to any non-whitelisted jurisdiction, including the United States, and mandates cryptographic key custody exclusively within India.',
  effectiveDate: '2027-04-01',
  jurisdiction: 'Republic of India',
  affectedScope: 'All financial KYC, biometric, and payment metadata of Indian Data Principals',
  impactReport: {
    affectedProvisions: [
      {
        provision: 'DPDP Act 2023, Section 16(1)',
        changeType: 'New Restriction',
        summary: 'Transforms permissive notification power into an explicit prohibition on US transfers + mandatory domestic key custody.',
      },
    ],
    affectedObligations: ['OBL-006 (Cross-border Indian data transfers)', 'OBL-002 (Domestic key custody & erasure)'],
    conflictDelta: {
      addedConflicts: ['CNF-004: Direct statutory prohibition against US-East key escrow or remote analytics replication'],
      escalatedConflicts: ['CNF-001 escalated from Conditional conflict to Direct statutory conflict for US-East flows'],
      resolvedConflicts: [],
    },
    obsoleteRecommendations: [
      'US-East central KMS key-escrow backup fallback is now obsolete and prohibited for Indian Data Principals.',
    ],
    updatedArchitectureSummary:
      'Proposed Federated Architecture remains largely viable ONLY if Mumbai (ap-south-1) HSM key custody is strictly air-gapped from US-East KMS replication and federated digests contain zero reversible identifiers.',
    previousRiskLevel: 'moderate',
    recalculatedRiskLevel: 'high',
    plainLanguageSummary:
      'Under this simulated Indian rule change, moving KYC or financial data—or even encryption keys—to the US is strictly banned. Your Mumbai cluster must keep all encryption keys completely inside India.',
  },
};
