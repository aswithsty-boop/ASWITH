import { and, desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  amendments,
  analyses,
  projects,
  statuteDocuments,
  statuteProvisions,
  workspaces,
} from '../db/schema.ts';
import {
  BUILT_IN_STATUTE_CORPUS,
  DEMO_AMENDMENT_SEED,
  DEMO_ANALYSIS_SEED,
  DEMO_PROJECT_DATA,
  buildRawDocumentText,
} from './corpusSeed.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSystemAndDemoSeeded(): Promise<void> {
  if (seedPromise) {
    return seedPromise;
  }
  seedPromise = (async () => {
    try {
      const existingDocs = await db
        .select({ id: statuteDocuments.id })
        .from(statuteDocuments)
        .where(eq(statuteDocuments.ownerUid, 'SYSTEM_CORPUS'))
        .limit(1);

      if (existingDocs.length === 0) {
        for (const statute of BUILT_IN_STATUTE_CORPUS) {
          const { rawText, provisionsWithOffsets, fileHash } = buildRawDocumentText(statute);
          const [insertedDoc] = await db
            .insert(statuteDocuments)
            .values({
              workspaceId: null,
              ownerUid: 'SYSTEM_CORPUS',
              frameworkCode: statute.frameworkCode,
              frameworkName: statute.frameworkName,
              version: statute.version,
              jurisdiction: statute.jurisdiction,
              effectiveDate: statute.effectiveDate,
              sourceFile: statute.sourceFile,
              fileHash,
              isSuperseded: false,
              supersededBy: null,
              isSimulated: false,
              rawText,
              uploadedBy: 'JURISMIND Reference Corpus',
            })
            .returning();

          if (insertedDoc && provisionsWithOffsets.length > 0) {
            await db.insert(statuteProvisions).values(
              provisionsWithOffsets.map((p) => ({
                documentId: insertedDoc.id,
                frameworkCode: statute.frameworkCode,
                frameworkName: statute.frameworkName,
                articleOrSection: p.articleOrSection,
                title: p.title,
                verbatimText: p.verbatimText,
                pageOrLocation: p.pageOrLocation,
                charStart: p.charStart,
                charEnd: p.charEnd,
                obligationType: p.obligationType,
                isMandatoryRight: p.isMandatoryRight,
                isSimulated: false,
              })),
            );
          }
        }
      }

      const existingDemoWs = await db
        .select({ id: workspaces.id })
        .from(workspaces)
        .where(and(eq(workspaces.ownerUid, 'DEMO_SYSTEM'), eq(workspaces.isDemo, true)))
        .limit(1);

      if (existingDemoWs.length === 0) {
        const [demoWs] = await db
          .insert(workspaces)
          .values({
            ownerUid: 'DEMO_SYSTEM',
            name: 'AegisPay Compliance Workspace (Simulated Demo)',
            organization: 'AegisPay Financial Technologies (Fictional Demo Org)',
            defaultJurisdictions: ['European Union', 'India', 'United States (California)'],
            isDemo: true,
          })
          .returning();

        const [demoProj] = await db
          .insert(projects)
          .values({
            workspaceId: demoWs.id,
            ownerUid: 'DEMO_SYSTEM',
            productName: DEMO_PROJECT_DATA.productName,
            industry: DEMO_PROJECT_DATA.industry,
            countries: DEMO_PROJECT_DATA.countries,
            featureDescription: DEMO_PROJECT_DATA.featureDescription,
            dataTypes: DEMO_PROJECT_DATA.dataTypes,
            storageLocations: DEMO_PROJECT_DATA.storageLocations,
            thirdPartyIntegrations: DEMO_PROJECT_DATA.thirdPartyIntegrations,
            crossBorderTransfers: DEMO_PROJECT_DATA.crossBorderTransfers,
            auditRequirements: DEMO_PROJECT_DATA.auditRequirements,
            uploadedArtifacts: [
              {
                id: 'demo-art-1',
                filename: 'AegisPay_Treasury_PRD_v2.4_DEMO.txt',
                mimeType: 'text/plain',
                sizeBytes: 1842,
                extractedText: DEMO_PROJECT_DATA.featureDescription,
                uploadedAt: '2026-12-01T09:30:00Z',
              },
            ],
            selectedFrameworks: DEMO_PROJECT_DATA.selectedFrameworks,
            isDemo: true,
          })
          .returning();

        const [demoAnalysis] = await db
          .insert(analyses)
          .values({
            projectId: demoProj.id,
            ownerUid: 'DEMO_SYSTEM',
            versionNumber: 1,
            parentAnalysisId: null,
            triggerType: 'initial',
            triggerSummary: 'Initial multi-agent evaluation of AegisPay Cross-Border Treasury Ledger (Demo)',
            status: 'completed',
            isDemo: true,
            isSimulatedAmendment: false,
            overallRiskLevel: DEMO_ANALYSIS_SEED.overallRiskLevel,
            executiveSummary: DEMO_ANALYSIS_SEED.executiveSummary,
            applicabilityAssessments: DEMO_ANALYSIS_SEED.applicabilityAssessments,
            agentLogs: DEMO_ANALYSIS_SEED.agentLogs,
            claims: DEMO_ANALYSIS_SEED.claims,
            obligations: DEMO_ANALYSIS_SEED.obligations,
            conflicts: DEMO_ANALYSIS_SEED.conflicts,
            architectures: DEMO_ANALYSIS_SEED.architectures,
            mandatoryRightsAudit: DEMO_ANALYSIS_SEED.mandatoryRightsAudit,
            policyDocument: DEMO_ANALYSIS_SEED.policyDocument,
            unverifiedIssues: DEMO_ANALYSIS_SEED.unverifiedIssues,
          })
          .returning();

        await db.insert(amendments).values({
          analysisId: demoAnalysis.id,
          newAnalysisId: null,
          ownerUid: 'DEMO_SYSTEM',
          frameworkCode: DEMO_AMENDMENT_SEED.frameworkCode,
          targetProvision: DEMO_AMENDMENT_SEED.targetProvision,
          originalText: DEMO_AMENDMENT_SEED.originalText,
          simulatedText: DEMO_AMENDMENT_SEED.simulatedText,
          effectiveDate: DEMO_AMENDMENT_SEED.effectiveDate,
          jurisdiction: DEMO_AMENDMENT_SEED.jurisdiction,
          affectedScope: DEMO_AMENDMENT_SEED.affectedScope,
          impactReport: DEMO_AMENDMENT_SEED.impactReport,
        });
      }
    } catch (error) {
      seedPromise = null;
      throw error;
    }
  })();

  return seedPromise;
}

export async function getSystemAndUserCorpus(ownerUid?: string) {
  const docs = await db
    .select()
    .from(statuteDocuments)
    .orderBy(desc(statuteDocuments.createdAt));

  const filteredDocs = docs.filter(
    (d) => d.ownerUid === 'SYSTEM_CORPUS' || (ownerUid && d.ownerUid === ownerUid),
  );

  const allProvisions = await db.select().from(statuteProvisions);
  const docIds = new Set(filteredDocs.map((d) => d.id));
  const filteredProvisions = allProvisions.filter((p) => docIds.has(p.documentId));

  return {
    documents: filteredDocs,
    provisions: filteredProvisions,
  };
}
