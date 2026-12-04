import type {
  ConflictMatrixRow,
  MandatoryRightsAuditItem,
  StatuteDocumentRecord,
  StatuteProvisionRecord,
  UnverifiedIssue,
  VerifiedClaim,
} from '../types/legal.ts';

function normalizeWhitespace(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface CorpusVerificationContext {
  documents: StatuteDocumentRecord[];
  provisions: StatuteProvisionRecord[];
}

export function verifyClaimAgainstCorpus(
  claim: VerifiedClaim,
  corpus: CorpusVerificationContext,
): { verifiedClaim: VerifiedClaim; rejectedIssue?: UnverifiedIssue } {
  const excerptNorm = normalizeWhitespace(claim.verbatimExcerpt || '');
  const sectionNorm = normalizeWhitespace(claim.sectionOrArticle || '');
  const frameworkNorm = normalizeWhitespace(claim.frameworkCode || '');

  // Locate matching provision in corpus
  const matchingProvision = corpus.provisions.find((prov) => {
    const provFrameworkNorm = normalizeWhitespace(prov.frameworkCode);
    const provSectionNorm = normalizeWhitespace(prov.articleOrSection);
    const provTextNorm = normalizeWhitespace(prov.verbatimText);

    const frameworkMatch =
      provFrameworkNorm === frameworkNorm ||
      normalizeWhitespace(prov.frameworkName).includes(frameworkNorm);
    const sectionMatch =
      provSectionNorm === sectionNorm ||
      provSectionNorm.includes(sectionNorm) ||
      sectionNorm.includes(provSectionNorm);

    if (frameworkMatch && sectionMatch) return true;
    if (excerptNorm.length >= 24 && provTextNorm.includes(excerptNorm)) return true;
    return false;
  });

  // Also check raw document text across active documents
  const matchingDoc = matchingProvision
    ? corpus.documents.find((d) => d.id === matchingProvision.documentId)
    : corpus.documents.find(
        (d) =>
          normalizeWhitespace(d.frameworkCode) === frameworkNorm ||
          d.sourceFile === claim.sourceFileId,
      );

  if (!matchingProvision && !matchingDoc) {
    const unverified: VerifiedClaim = {
      ...claim,
      verificationStatus: 'UNVERIFIED',
      verificationNotes: 'Source provision could not be resolved in the active regulatory corpus.',
    };
    return {
      verifiedClaim: unverified,
      rejectedIssue: {
        issueId: `UNV-${claim.claimId}`,
        rejectedAssertion: claim.exactClaim,
        attemptedCitation: `${claim.frameworkCode} ${claim.sectionOrArticle}`,
        rejectionReason: 'Citation does not resolve to any uploaded or reference corpus document.',
        agentSource: 'AGENT-08 (Independent Validation Agent)',
        requiredAction: 'Upload the authoritative statutory text to the Regulatory Library before relying on this assertion.',
      },
    };
  }

  const targetTextNorm = matchingProvision
    ? normalizeWhitespace(matchingProvision.verbatimText)
    : normalizeWhitespace(matchingDoc?.rawText || '');

  const docTextNorm = matchingDoc ? normalizeWhitespace(matchingDoc.rawText) : targetTextNorm;

  const isExactExcerpt =
    excerptNorm.length >= 16 &&
    (targetTextNorm.includes(excerptNorm) || docTextNorm.includes(excerptNorm));

  if (isExactExcerpt && matchingProvision) {
    const status =
      claim.claimNature === 'paraphrase'
        ? 'PARAPHRASE'
        : claim.claimNature === 'legal_interpretation' ||
            claim.claimNature === 'technical_interpretation'
          ? 'INTERPRETATION'
          : 'VERIFIED';

    return {
      verifiedClaim: {
        ...claim,
        statuteName: matchingProvision.frameworkName,
        frameworkCode: matchingProvision.frameworkCode,
        sectionOrArticle: matchingProvision.articleOrSection,
        sourceFileId: matchingDoc?.sourceFile || claim.sourceFileId,
        pageOrLocation: matchingProvision.pageOrLocation,
        charStart: matchingProvision.charStart,
        charEnd: matchingProvision.charEnd,
        verificationStatus: status,
        verificationNotes:
          status === 'VERIFIED'
            ? 'Exact statutory quotation verified against source corpus.'
            : `Claim explicitly labeled as ${status} and anchored to verified source provision.`,
      },
    };
  }

  // If provision exists in corpus but AI altered/misquoted the verbatim text
  if (matchingProvision && !isExactExcerpt) {
    const rejectedIssue: UnverifiedIssue = {
      issueId: `UNV-${claim.claimId}`,
      rejectedAssertion: claim.exactClaim,
      attemptedCitation: `${matchingProvision.frameworkCode} ${matchingProvision.articleOrSection}`,
      rejectionReason:
        'Quoted excerpt did not match exact wording in source corpus; downgraded to UNVERIFIED by Zero-Fabrication Gate.',
      agentSource: 'AGENT-08 (Independent Validation Agent)',
      requiredAction: 'Review exact provision text in Evidence Explorer; fabricated or altered quotes are blocked.',
    };

    return {
      verifiedClaim: {
        ...claim,
        statuteName: matchingProvision.frameworkName,
        frameworkCode: matchingProvision.frameworkCode,
        sectionOrArticle: matchingProvision.articleOrSection,
        sourceFileId: matchingDoc?.sourceFile || claim.sourceFileId,
        pageOrLocation: matchingProvision.pageOrLocation,
        verificationStatus: 'UNVERIFIED',
        verificationNotes:
          'Quarantined by Agent 08: excerpt did not match source corpus verbatim.',
      },
      rejectedIssue,
    };
  }

  // Missing exact match in doc
  return {
    verifiedClaim: {
      ...claim,
      verificationStatus: 'UNVERIFIED',
      verificationNotes: 'Verbatim excerpt could not be verified in source document.',
    },
    rejectedIssue: {
      issueId: `UNV-${claim.claimId}`,
      rejectedAssertion: claim.exactClaim,
      attemptedCitation: `${claim.frameworkCode} ${claim.sectionOrArticle}`,
      rejectionReason: 'Unable to match verbatim statutory wording in corpus.',
      agentSource: 'AGENT-08 (Independent Validation Agent)',
      requiredAction: 'Provide exact statutory text or verify citation manually.',
    },
  };
}

export function verifyConflictRow(
  row: ConflictMatrixRow,
  verifiedClaims: VerifiedClaim[],
  corpus: CorpusVerificationContext,
): ConflictMatrixRow {
  const claimMap = new Map(verifiedClaims.map((c) => [c.claimId, c]));
  const linkedClaims = row.claimIds
    .map((id) => claimMap.get(id))
    .filter((c): c is VerifiedClaim => Boolean(c));

  const provANorm = normalizeWhitespace(row.verbatimProvisionA || '');
  const provBNorm = normalizeWhitespace(row.verbatimProvisionB || '');

  const matchA = corpus.provisions.find(
    (p) =>
      provANorm.length >= 16 &&
      normalizeWhitespace(p.verbatimText).includes(provANorm.slice(0, Math.min(provANorm.length, 80))),
  );
  const matchB = corpus.provisions.find(
    (p) =>
      provBNorm.length >= 16 &&
      normalizeWhitespace(p.verbatimText).includes(provBNorm.slice(0, Math.min(provBNorm.length, 80))),
  );

  const allLinkedVerified =
    linkedClaims.length > 0 && linkedClaims.every((c) => c.verificationStatus !== 'UNVERIFIED');

  const bothProvisionsVerified = Boolean(matchA && matchB);

  return {
    ...row,
    verbatimProvisionA: matchA ? matchA.verbatimText : row.verbatimProvisionA,
    verbatimProvisionB: matchB ? matchB.verbatimText : row.verbatimProvisionB,
    pageA: matchA ? matchA.pageOrLocation : row.pageA,
    pageB: matchB ? matchB.pageOrLocation : row.pageB,
    verificationStatus:
      bothProvisionsVerified || allLinkedVerified ? 'VERIFIED' : 'UNVERIFIED',
  };
}

const PROHIBITED_WORKAROUND_PATTERNS = [
  /\b(disable|bypass|omit|remove|skip|ignore|waive|delay beyond|suppress)\b.*\b(erasure|delete|deletion|breach|notification|72\s*hour|consent|access|correction)\b/i,
  /\b(never delete|do not notify|hide breach|withhold access|waive right)\b/i,
];

export function enforceMandatoryRightsGuardrails(
  conflicts: ConflictMatrixRow[],
  existingAudit: MandatoryRightsAuditItem[],
): MandatoryRightsAuditItem[] {
  const auditResults = [...existingAudit];

  for (const conflict of conflicts) {
    const text = `${conflict.proposedWorkaround} ${conflict.legalExplanation}`;
    const violates = PROHIBITED_WORKAROUND_PATTERNS.some((re) => re.test(text));
    if (violates) {
      auditResults.push({
        checkId: `MRP-AUTO-${conflict.conflictId}`,
        rightName: 'Non-Waivable Statutory Protection Guardrail',
        frameworkCode: `${conflict.frameworkA} / ${conflict.frameworkB}`,
        sectionOrArticle: `${conflict.sectionA}; ${conflict.sectionB}`,
        evaluatedWorkaround: conflict.proposedWorkaround,
        decision: 'WORKAROUND_REJECTED',
        rationale:
          'Immutable Mandatory-Rights Protection Layer detected language suggesting weakening or bypassing a mandatory statutory right or notification deadline.',
        verifiedEvidence: conflict.claimIds.join(', ') || conflict.conflictId,
        compliantAlternative:
          'Re-architect using cryptographic key destruction (crypto-shredding) or regional isolation while preserving full statutory rights and notification SLAs.',
        requiresHumanReview: true,
      });
    }
  }

  return auditResults;
}
