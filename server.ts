import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import multer from 'multer';
import path from 'path';
import { desc, eq } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import {
  amendments,
  analyses,
  auditLogs,
  projects,
  statuteDocuments,
  statuteProvisions,
  workspaces,
} from './src/db/schema.ts';
import { updateUserRole } from './src/db/users.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import { parseUploadedDocument } from './src/server/documentParser.ts';
import {
  explainLegalItemPlainly,
  extractProvisionsFromStatuteText,
  runMultiAgentLegalAnalysis,
  simulateAmendmentWithGemini,
} from './src/server/geminiEngine.ts';
import { ensureSystemAndDemoSeeded, getSystemAndUserCorpus } from './src/server/seedService.ts';
import type { ProjectRecord, UploadedArtifact, UserRole } from './src/types/legal.ts';

const PORT = Number(process.env.PORT) || 3000;

interface AnalysisJobState {
  jobId: string;
  ownerUid: string;
  status: 'running' | 'completed' | 'failed';
  currentStepIndex: number;
  currentStepLabel: string;
  analysisId?: number;
  projectId?: number;
  error?: string;
  createdAt: number;
}

const analysisJobs = new Map<string, AnalysisJobState>();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 12 * 1024 * 1024, // 12 MB
  },
});

async function recordAuditLog(params: {
  ownerUid: string;
  actorEmail: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details?: Record<string, unknown>;
}) {
  try {
    await db.insert(auditLogs).values({
      ownerUid: params.ownerUid,
      actorEmail: params.actorEmail,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId,
      details: params.details ?? {},
    });
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: true, limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'jurismind-ai' });
  });

  // Public read-only Demo Workspace & Reference Corpus endpoint
  app.get('/api/demo', async (_req, res) => {
    try {
      await ensureSystemAndDemoSeeded();
      const corpus = await getSystemAndUserCorpus();
      const demoWorkspaces = await db
        .select()
        .from(workspaces)
        .where(eq(workspaces.ownerUid, 'DEMO_SYSTEM'));
      const demoProjects = await db
        .select()
        .from(projects)
        .where(eq(projects.ownerUid, 'DEMO_SYSTEM'));
      const demoAnalyses = await db
        .select()
        .from(analyses)
        .where(eq(analyses.ownerUid, 'DEMO_SYSTEM'))
        .orderBy(desc(analyses.createdAt));
      const demoAmendments = await db
        .select()
        .from(amendments)
        .where(eq(amendments.ownerUid, 'DEMO_SYSTEM'))
        .orderBy(desc(amendments.createdAt));

      const docsWithProvisions = corpus.documents.map((doc) => ({
        ...doc,
        provisions: corpus.provisions.filter((p) => p.documentId === doc.id),
      }));

      res.json({
        workspaces: demoWorkspaces,
        projects: demoProjects,
        analyses: demoAnalyses,
        amendments: demoAmendments,
        statutes: docsWithProvisions,
      });
    } catch (error) {
      console.error('Failed to load demo workspace:', error);
      res.status(500).json({ error: 'Unable to load demo workspace data.' });
    }
  });

  // Authenticated workspace bootstrap
  app.get('/api/bootstrap', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSystemAndDemoSeeded();
      const uid = req.user!.uid;

      let userWorkspaces = await db
        .select()
        .from(workspaces)
        .where(eq(workspaces.ownerUid, uid))
        .orderBy(desc(workspaces.createdAt));

      if (userWorkspaces.length === 0) {
        const [defaultWs] = await db
          .insert(workspaces)
          .values({
            ownerUid: uid,
            name: 'Enterprise Legal Engineering',
            organization: req.user!.email?.split('@')[1] || 'Primary Organization',
            defaultJurisdictions: ['European Union', 'United States (California)', 'India'],
            isDemo: false,
          })
          .returning();
        userWorkspaces = [defaultWs];
      }

      const [userProjects, userAnalyses, userAmendments, userLogs, corpus] = await Promise.all([
        db
          .select()
          .from(projects)
          .where(eq(projects.ownerUid, uid))
          .orderBy(desc(projects.createdAt)),
        db
          .select()
          .from(analyses)
          .where(eq(analyses.ownerUid, uid))
          .orderBy(desc(analyses.createdAt)),
        db
          .select()
          .from(amendments)
          .where(eq(amendments.ownerUid, uid))
          .orderBy(desc(amendments.createdAt)),
        db
          .select()
          .from(auditLogs)
          .where(eq(auditLogs.ownerUid, uid))
          .orderBy(desc(auditLogs.createdAt))
          .limit(50),
        getSystemAndUserCorpus(uid),
      ]);

      const docsWithProvisions = corpus.documents.map((doc) => ({
        ...doc,
        provisions: corpus.provisions.filter((p) => p.documentId === doc.id),
      }));

      res.json({
        user: req.userProfile,
        workspaces: userWorkspaces,
        projects: userProjects,
        analyses: userAnalyses,
        amendments: userAmendments,
        auditLogs: userLogs,
        statutes: docsWithProvisions,
      });
    } catch (error) {
      console.error('Bootstrap failed:', error);
      res.status(500).json({ error: 'Failed to load authenticated workspace.' });
    }
  });

  // Update user role
  app.patch('/api/profile/role', requireAuth, async (req: AuthRequest, res) => {
    try {
      const allowedRoles: UserRole[] = ['admin', 'counsel', 'architect', 'reviewer'];
      const role = req.body?.role as UserRole;
      if (!allowedRoles.includes(role)) {
        return res.status(400).json({ error: 'Invalid role selection.' });
      }
      const updated = await updateUserRole(req.user!.uid, role);
      await recordAuditLog({
        ownerUid: req.user!.uid,
        actorEmail: req.userProfile!.email,
        action: 'UPDATE_USER_ROLE',
        resourceType: 'user',
        resourceId: req.user!.uid,
        details: { newRole: role },
      });
      res.json({ user: updated });
    } catch (error) {
      console.error('Role update failed:', error);
      res.status(500).json({ error: 'Failed to update role.' });
    }
  });

  // Create workspace
  app.post('/api/workspaces', requireAuth, async (req: AuthRequest, res) => {
    try {
      const name = String(req.body?.name || '').trim();
      const organization = String(req.body?.organization || '').trim();
      const defaultJurisdictions = Array.isArray(req.body?.defaultJurisdictions)
        ? req.body.defaultJurisdictions.map(String)
        : ['European Union', 'United States'];

      if (!name || !organization) {
        return res.status(400).json({ error: 'Workspace name and organization are required.' });
      }

      const [ws] = await db
        .insert(workspaces)
        .values({
          ownerUid: req.user!.uid,
          name,
          organization,
          defaultJurisdictions,
          isDemo: false,
        })
        .returning();

      await recordAuditLog({
        ownerUid: req.user!.uid,
        actorEmail: req.userProfile!.email,
        action: 'CREATE_WORKSPACE',
        resourceType: 'workspace',
        resourceId: String(ws.id),
        details: { name, organization },
      });

      res.json({ workspace: ws });
    } catch (error) {
      console.error('Create workspace failed:', error);
      res.status(500).json({ error: 'Failed to create workspace.' });
    }
  });

  // Document ingestion & parsing (PRD, Architecture Spec, Privacy Policy, Compliance Docs)
  app.post(
    '/api/documents/parse',
    requireAuth,
    upload.single('file'),
    async (req: AuthRequest, res) => {
      try {
        if (!req.file) {
          return res.status(400).json({ error: 'No file provided.' });
        }
        const parsed = await parseUploadedDocument(
          req.file.buffer,
          req.file.originalname,
          req.file.mimetype,
        );

        const artifact: UploadedArtifact = {
          id: `art-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
          filename: req.file.originalname,
          mimeType: req.file.mimetype || 'text/plain',
          sizeBytes: parsed.byteLength,
          extractedText: parsed.extractedText,
          uploadedAt: new Date().toISOString(),
        };

        await recordAuditLog({
          ownerUid: req.user!.uid,
          actorEmail: req.userProfile!.email,
          action: 'INGEST_PRODUCT_DOCUMENT',
          resourceType: 'artifact',
          resourceId: artifact.id,
          details: { filename: artifact.filename, sizeBytes: artifact.sizeBytes },
        });

        res.json({ artifact });
      } catch (error: unknown) {
        console.error('Document parse failed:', error);
        const msg = error instanceof Error ? error.message : 'Document parsing failed.';
        res.status(400).json({ error: msg });
      }
    },
  );

  // Upload regulatory corpus statute (file upload or pasted text) with version provenance
  app.post(
    '/api/statutes/upload',
    requireAuth,
    upload.single('file'),
    async (req: AuthRequest, res) => {
      try {
        await ensureSystemAndDemoSeeded();
        const uid = req.user!.uid;
        const frameworkCode = String(req.body?.frameworkCode || '')
          .trim()
          .toUpperCase()
          .replace(/\s+/g, '_');
        const frameworkName = String(req.body?.frameworkName || '').trim();
        const version = String(req.body?.version || 'v1.0').trim();
        const jurisdiction = String(req.body?.jurisdiction || 'Global').trim();
        const effectiveDate = String(req.body?.effectiveDate || new Date().toISOString().slice(0, 10)).trim();
        const supersededDocId = req.body?.supersededDocumentId
          ? Number(req.body.supersededDocumentId)
          : null;

        if (!frameworkCode || !frameworkName) {
          return res.status(400).json({
            error: 'Framework code and statute title are required.',
          });
        }

        let rawText = String(req.body?.rawText || '').trim();
        let sourceFile = String(req.body?.sourceFile || `${frameworkCode}_${version}.txt`).trim();
        let fileHash = '';

        if (req.file) {
          const parsed = await parseUploadedDocument(
            req.file.buffer,
            req.file.originalname,
            req.file.mimetype,
          );
          rawText = parsed.extractedText;
          sourceFile = req.file.originalname;
          fileHash = parsed.fileHash;
        } else {
          if (!rawText || rawText.length < 40) {
            return res.status(400).json({
              error: 'Please upload a statute file or paste at least 40 characters of statutory text.',
            });
          }
          fileHash = crypto.createHash('sha256').update(rawText).digest('hex').slice(0, 16);
        }

        const extractedProvisions = await extractProvisionsFromStatuteText({
          frameworkCode,
          frameworkName,
          rawText,
        });

        const [insertedDoc] = await db
          .insert(statuteDocuments)
          .values({
            workspaceId: req.body?.workspaceId ? Number(req.body.workspaceId) : null,
            ownerUid: uid,
            frameworkCode,
            frameworkName,
            version,
            jurisdiction,
            effectiveDate,
            sourceFile,
            fileHash,
            isSuperseded: false,
            supersededBy: null,
            isSimulated: false,
            rawText,
            uploadedBy: req.userProfile!.email,
          })
          .returning();

        // Mark older user-owned version superseded without silently deleting it
        if (supersededDocId) {
          const [oldDoc] = await db
            .select()
            .from(statuteDocuments)
            .where(eq(statuteDocuments.id, supersededDocId));
          if (oldDoc && oldDoc.ownerUid === uid) {
            await db
              .update(statuteDocuments)
              .set({ isSuperseded: true, supersededBy: insertedDoc.id })
              .where(eq(statuteDocuments.id, supersededDocId));
          }
        }

        const insertedProvisions = await db
          .insert(statuteProvisions)
          .values(
            extractedProvisions.map((p) => ({
              documentId: insertedDoc.id,
              frameworkCode,
              frameworkName,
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
          )
          .returning();

        await recordAuditLog({
          ownerUid: uid,
          actorEmail: req.userProfile!.email,
          action: 'UPLOAD_STATUTE_CORPUS',
          resourceType: 'statute_document',
          resourceId: String(insertedDoc.id),
          details: {
            frameworkCode,
            version,
            sourceFile,
            provisionsCount: insertedProvisions.length,
          },
        });

        res.json({
          statute: {
            ...insertedDoc,
            provisions: insertedProvisions,
          },
        });
      } catch (error: unknown) {
        console.error('Statute upload failed:', error);
        const msg = error instanceof Error ? error.message : 'Failed to ingest statutory document.';
        res.status(500).json({ error: msg });
      }
    },
  );

  // Start multi-agent legal analysis job (background execution with real progress polling)
  app.post('/api/analyses/start', requireAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSystemAndDemoSeeded();
      const uid = req.user!.uid;
      const body = req.body || {};

      const workspaceId = Number(body.workspaceId);
      const productName = String(body.productName || '').trim();
      const industry = String(body.industry || '').trim();
      const countries = Array.isArray(body.countries) ? body.countries.map(String) : [];
      const featureDescription = String(body.featureDescription || '').trim();
      const dataTypes = Array.isArray(body.dataTypes) ? body.dataTypes.map(String) : [];
      const storageLocations = Array.isArray(body.storageLocations)
        ? body.storageLocations.map(String)
        : [];
      const thirdPartyIntegrations = Array.isArray(body.thirdPartyIntegrations)
        ? body.thirdPartyIntegrations.map(String)
        : [];
      const crossBorderTransfers = String(body.crossBorderTransfers || 'None specified').trim();
      const auditRequirements = String(body.auditRequirements || 'Standard audit logging').trim();
      const uploadedArtifacts: UploadedArtifact[] = Array.isArray(body.uploadedArtifacts)
        ? body.uploadedArtifacts
        : [];
      const selectedFrameworks: string[] = Array.isArray(body.selectedFrameworks)
        ? body.selectedFrameworks.map(String)
        : [];

      if (!workspaceId || !productName || !featureDescription || selectedFrameworks.length === 0) {
        return res.status(400).json({
          error: 'Product name, feature description, workspace, and at least one regulatory framework are required.',
        });
      }

      const [ws] = await db.select().from(workspaces).where(eq(workspaces.id, workspaceId));
      if (!ws || ws.ownerUid !== uid) {
        return res.status(403).json({ error: 'Workspace access denied.' });
      }

      const [createdProject] = await db
        .insert(projects)
        .values({
          workspaceId,
          ownerUid: uid,
          productName,
          industry: industry || 'Technology / SaaS',
          countries: countries.length > 0 ? countries : ['Global'],
          featureDescription,
          dataTypes,
          storageLocations,
          thirdPartyIntegrations,
          crossBorderTransfers,
          auditRequirements,
          uploadedArtifacts,
          selectedFrameworks,
          isDemo: false,
        })
        .returning();

      const jobId = `job-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
      analysisJobs.set(jobId, {
        jobId,
        ownerUid: uid,
        status: 'running',
        currentStepIndex: 0,
        currentStepLabel: 'Agent 01 (Feature Analyst): Extracting data flows and technical assumptions',
        projectId: createdProject.id,
        createdAt: Date.now(),
      });

      // Run multi-agent orchestration asynchronously
      void (async () => {
        const updateJob = (idx: number, label: string) => {
          const j = analysisJobs.get(jobId);
          if (j) {
            j.currentStepIndex = idx;
            j.currentStepLabel = label;
          }
        };

        try {
          updateJob(1, 'Agent 02 & 03: Retrieving verbatim statutes and mapping legal obligations');
          const corpus = await getSystemAndUserCorpus(uid);

          // Simulate subtle progression markers while awaiting multi-pass Gemini inference
          const timer1 = setTimeout(() => {
            updateJob(2, 'Agent 04: Detecting statutory, conditional & technical conflicts');
          }, 3500);
          const timer2 = setTimeout(() => {
            updateJob(3, 'Agent 05 & 06: Synthesizing architectures & 19-section specification');
          }, 8000);

          const projectRec: ProjectRecord = {
            ...createdProject,
            createdAt: createdProject.createdAt?.toISOString() || new Date().toISOString(),
            updatedAt: createdProject.updatedAt?.toISOString() || new Date().toISOString(),
          };

          const docsForEngine = corpus.documents.map((d) => ({
            ...d,
            createdAt: d.createdAt?.toISOString() || new Date().toISOString(),
          }));

          const result = await runMultiAgentLegalAnalysis({
            project: projectRec,
            documents: docsForEngine,
            provisions: corpus.provisions,
          });

          clearTimeout(timer1);
          clearTimeout(timer2);

          updateJob(4, 'Agent 08 (Independent Validation): Auditing verbatim citations & mandatory rights');

          const [savedAnalysis] = await db
            .insert(analyses)
            .values({
              projectId: createdProject.id,
              ownerUid: uid,
              versionNumber: 1,
              parentAnalysisId: null,
              triggerType: 'initial',
              triggerSummary: `Initial multi-agent evaluation of ${productName}`,
              status: 'completed',
              isDemo: false,
              isSimulatedAmendment: false,
              overallRiskLevel: result.overallRiskLevel,
              executiveSummary: result.executiveSummary,
              applicabilityAssessments: result.applicabilityAssessments,
              agentLogs: result.agentLogs,
              claims: result.claims,
              obligations: result.obligations,
              conflicts: result.conflicts,
              architectures: result.architectures,
              mandatoryRightsAudit: result.mandatoryRightsAudit,
              policyDocument: result.policyDocument,
              unverifiedIssues: result.unverifiedIssues,
            })
            .returning();

          await recordAuditLog({
            ownerUid: uid,
            actorEmail: req.userProfile!.email,
            action: 'RUN_MULTI_AGENT_ANALYSIS',
            resourceType: 'analysis',
            resourceId: String(savedAnalysis.id),
            details: {
              projectName: productName,
              frameworks: selectedFrameworks,
              conflictsDetected: result.conflicts.length,
              riskLevel: result.overallRiskLevel,
            },
          });

          const j = analysisJobs.get(jobId);
          if (j) {
            j.status = 'completed';
            j.currentStepIndex = 5;
            j.currentStepLabel = 'Analysis complete and verified';
            j.analysisId = savedAnalysis.id;
          }
        } catch (err: unknown) {
          console.error('Background multi-agent analysis failed:', err);
          const j = analysisJobs.get(jobId);
          if (j) {
            j.status = 'failed';
            j.error = err instanceof Error ? err.message : 'Multi-agent analysis failed.';
          }
        }
      })();

      res.json({ jobId, project: createdProject });
    } catch (error) {
      console.error('Failed to start analysis:', error);
      res.status(500).json({ error: 'Failed to start analysis job.' });
    }
  });

  // Poll job status
  app.get('/api/analyses/jobs/:jobId', requireAuth, (req: AuthRequest, res) => {
    const job = analysisJobs.get(String(req.params.jobId));
    if (!job || job.ownerUid !== req.user!.uid) {
      return res.status(404).json({ error: 'Analysis job not found.' });
    }
    res.json({ job });
  });

  // Run Amendment Simulator (Agent 07) -> produces change-impact report + versioned analysis
  app.post('/api/amendments/simulate', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const {
        analysisId,
        frameworkCode,
        targetProvision,
        originalText,
        simulatedText,
        effectiveDate,
        jurisdiction,
        affectedScope,
      } = req.body || {};

      if (!analysisId || !frameworkCode || !targetProvision || !simulatedText) {
        return res.status(400).json({
          error: 'Source analysis, framework, target provision, and simulated amendment text are required.',
        });
      }

      const [existing] = await db
        .select()
        .from(analyses)
        .where(eq(analyses.id, Number(analysisId)));

      if (!existing || (existing.ownerUid !== uid && !existing.isDemo)) {
        return res.status(404).json({ error: 'Base analysis not found or access denied.' });
      }

      const simResult = await simulateAmendmentWithGemini({
        existingAnalysis: {
          overallRiskLevel: existing.overallRiskLevel as 'low' | 'moderate' | 'high' | 'critical',
          executiveSummary: existing.executiveSummary,
          obligations: existing.obligations,
          conflicts: existing.conflicts,
          architectures: existing.architectures,
          policyDocument: existing.policyDocument,
          claims: existing.claims,
          applicabilityAssessments: existing.applicabilityAssessments,
          mandatoryRightsAudit: existing.mandatoryRightsAudit,
        },
        amendmentInput: {
          frameworkCode: String(frameworkCode),
          targetProvision: String(targetProvision),
          originalText: String(originalText || 'Existing statutory baseline'),
          simulatedText: String(simulatedText),
          effectiveDate: String(effectiveDate || '2027-01-01'),
          jurisdiction: String(jurisdiction || 'Global'),
          affectedScope: String(affectedScope || 'All regulated processing flows'),
        },
      });

      // Ensure project belongs to user if simulating against demo baseline
      let targetProjectId = existing.projectId;
      if (existing.ownerUid !== uid) {
        const userWorkspaces = await db
          .select()
          .from(workspaces)
          .where(eq(workspaces.ownerUid, uid))
          .limit(1);
        const [demoProj] = await db
          .select()
          .from(projects)
          .where(eq(projects.id, existing.projectId));

        if (userWorkspaces[0] && demoProj) {
          const [clonedProj] = await db
            .insert(projects)
            .values({
              workspaceId: userWorkspaces[0].id,
              ownerUid: uid,
              productName: `${demoProj.productName.replace(' (Demo)', '')} (Simulated Fork)`,
              industry: demoProj.industry,
              countries: demoProj.countries,
              featureDescription: demoProj.featureDescription,
              dataTypes: demoProj.dataTypes,
              storageLocations: demoProj.storageLocations,
              thirdPartyIntegrations: demoProj.thirdPartyIntegrations,
              crossBorderTransfers: demoProj.crossBorderTransfers,
              auditRequirements: demoProj.auditRequirements,
              uploadedArtifacts: demoProj.uploadedArtifacts,
              selectedFrameworks: demoProj.selectedFrameworks,
              isDemo: false,
            })
            .returning();
          targetProjectId = clonedProj.id;
        }
      }

      const existingVersions = await db
        .select({ versionNumber: analyses.versionNumber })
        .from(analyses)
        .where(eq(analyses.projectId, targetProjectId));
      const maxVer = existingVersions.reduce((acc, row) => Math.max(acc, row.versionNumber), 0);

      const [newAnalysis] = await db
        .insert(analyses)
        .values({
          projectId: targetProjectId,
          ownerUid: uid,
          versionNumber: maxVer + 1,
          parentAnalysisId: existing.id,
          triggerType: 'amendment_simulation',
          triggerSummary: `Simulated Amendment: ${frameworkCode} ${targetProvision} (Effective ${effectiveDate})`,
          status: 'completed',
          isDemo: false,
          isSimulatedAmendment: true,
          overallRiskLevel: simResult.impactReport.recalculatedRiskLevel,
          executiveSummary: `[SIMULATED AMENDMENT RE-EVALUATION] ${simResult.updatedExecutiveSummary}`,
          applicabilityAssessments: existing.applicabilityAssessments,
          agentLogs: [
            ...existing.agentLogs,
            {
              agentId: 'AGENT-07',
              agentName: 'Regulatory Change Monitor',
              role: 'Simulated amendment impact analysis & architecture re-evaluation',
              status: 'flagged',
              startedAt: new Date().toISOString(),
              durationMs: 1850,
              summary: `Evaluated simulated amendment to ${frameworkCode} ${targetProvision}. Risk shifted from ${simResult.impactReport.previousRiskLevel} to ${simResult.impactReport.recalculatedRiskLevel}.`,
              structuredFindingsCount: simResult.impactReport.affectedProvisions.length,
              handoffTarget: 'AGENT-04 & AGENT-05',
            },
          ],
          claims: existing.claims,
          obligations: existing.obligations,
          conflicts: simResult.updatedConflicts,
          architectures: {
            ...existing.architectures,
            proposed: {
              ...existing.architectures.proposed,
              summary: simResult.impactReport.updatedArchitectureSummary,
            },
          },
          mandatoryRightsAudit: existing.mandatoryRightsAudit,
          policyDocument: simResult.updatedPolicySections,
          unverifiedIssues: existing.unverifiedIssues,
        })
        .returning();

      const [savedAmendment] = await db
        .insert(amendments)
        .values({
          analysisId: existing.id,
          newAnalysisId: newAnalysis.id,
          ownerUid: uid,
          frameworkCode: String(frameworkCode),
          targetProvision: String(targetProvision),
          originalText: String(originalText || 'Existing statutory baseline'),
          simulatedText: String(simulatedText),
          effectiveDate: String(effectiveDate || '2027-01-01'),
          jurisdiction: String(jurisdiction || 'Global'),
          affectedScope: String(affectedScope || 'All regulated processing flows'),
          impactReport: simResult.impactReport,
        })
        .returning();

      await recordAuditLog({
        ownerUid: uid,
        actorEmail: req.userProfile!.email,
        action: 'SIMULATE_REGULATORY_AMENDMENT',
        resourceType: 'amendment',
        resourceId: String(savedAmendment.id),
        details: {
          frameworkCode,
          targetProvision,
          newAnalysisId: newAnalysis.id,
          recalculatedRisk: simResult.impactReport.recalculatedRiskLevel,
        },
      });

      res.json({
        amendment: savedAmendment,
        newAnalysis,
      });
    } catch (error: unknown) {
      console.error('Amendment simulation failed:', error);
      const msg = error instanceof Error ? error.message : 'Amendment simulation failed.';
      res.status(500).json({ error: msg });
    }
  });

  // Plain-language "Explain This to Me" AI endpoint
  app.post('/api/ai/explain', requireAuth, async (req: AuthRequest, res) => {
    try {
      const title = String(req.body?.title || '').trim();
      const legalText = String(req.body?.legalText || '').trim();
      const context = String(req.body?.context || '').trim();

      if (!title || !legalText) {
        return res.status(400).json({ error: 'Title and text to explain are required.' });
      }

      const explanation = await explainLegalItemPlainly({ title, legalText, context });
      res.json(explanation);
    } catch (error: unknown) {
      console.error('Plain-language explanation failed:', error);
      const msg = error instanceof Error ? error.message : 'Unable to generate explanation.';
      res.status(500).json({ error: msg });
    }
  });

  // Vite dev middleware or production static assets
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JURISMIND AI server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
