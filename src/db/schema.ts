import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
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
  UploadedArtifact,
  VerifiedClaim,
} from '../types/legal.ts';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  role: text('role').notNull().default('admin'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const workspaces = pgTable('workspaces', {
  id: serial('id').primaryKey(),
  ownerUid: text('owner_uid').notNull(),
  name: text('name').notNull(),
  organization: text('organization').notNull(),
  defaultJurisdictions: jsonb('default_jurisdictions').$type<string[]>().notNull().default([]),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const statuteDocuments = pgTable('statute_documents', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id').references(() => workspaces.id, { onDelete: 'set null' }),
  ownerUid: text('owner_uid').notNull(),
  frameworkCode: text('framework_code').notNull(),
  frameworkName: text('framework_name').notNull(),
  version: text('version').notNull(),
  jurisdiction: text('jurisdiction').notNull(),
  effectiveDate: text('effective_date').notNull(),
  sourceFile: text('source_file').notNull(),
  fileHash: text('file_hash').notNull(),
  isSuperseded: boolean('is_superseded').notNull().default(false),
  supersededBy: integer('superseded_by'),
  isSimulated: boolean('is_simulated').notNull().default(false),
  rawText: text('raw_text').notNull(),
  uploadedBy: text('uploaded_by').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const statuteProvisions = pgTable('statute_provisions', {
  id: serial('id').primaryKey(),
  documentId: integer('document_id')
    .references(() => statuteDocuments.id, { onDelete: 'cascade' })
    .notNull(),
  frameworkCode: text('framework_code').notNull(),
  frameworkName: text('framework_name').notNull(),
  articleOrSection: text('article_or_section').notNull(),
  title: text('title').notNull(),
  verbatimText: text('verbatim_text').notNull(),
  pageOrLocation: text('page_or_location').notNull(),
  charStart: integer('char_start').notNull().default(0),
  charEnd: integer('char_end').notNull().default(0),
  obligationType: text('obligation_type')
    .$type<'mandatory_right' | 'prohibition' | 'condition' | 'obligation' | 'exception'>()
    .notNull(),
  isMandatoryRight: boolean('is_mandatory_right').notNull().default(false),
  isSimulated: boolean('is_simulated').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  workspaceId: integer('workspace_id')
    .references(() => workspaces.id, { onDelete: 'cascade' })
    .notNull(),
  ownerUid: text('owner_uid').notNull(),
  productName: text('product_name').notNull(),
  industry: text('industry').notNull(),
  countries: jsonb('countries').$type<string[]>().notNull().default([]),
  featureDescription: text('feature_description').notNull(),
  dataTypes: jsonb('data_types').$type<string[]>().notNull().default([]),
  storageLocations: jsonb('storage_locations').$type<string[]>().notNull().default([]),
  thirdPartyIntegrations: jsonb('third_party_integrations').$type<string[]>().notNull().default([]),
  crossBorderTransfers: text('cross_border_transfers').notNull(),
  auditRequirements: text('audit_requirements').notNull(),
  uploadedArtifacts: jsonb('uploaded_artifacts').$type<UploadedArtifact[]>().notNull().default([]),
  selectedFrameworks: jsonb('selected_frameworks').$type<string[]>().notNull().default([]),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const analyses = pgTable('analyses', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  ownerUid: text('owner_uid').notNull(),
  versionNumber: integer('version_number').notNull().default(1),
  parentAnalysisId: integer('parent_analysis_id'),
  triggerType: text('trigger_type').notNull().default('initial'),
  triggerSummary: text('trigger_summary'),
  status: text('status').notNull().default('completed'),
  isDemo: boolean('is_demo').notNull().default(false),
  isSimulatedAmendment: boolean('is_simulated_amendment').notNull().default(false),
  overallRiskLevel: text('overall_risk_level').notNull().default('moderate'),
  executiveSummary: text('executive_summary').notNull(),
  applicabilityAssessments: jsonb('applicability_assessments')
    .$type<ApplicabilityAssessment[]>()
    .notNull()
    .default([]),
  agentLogs: jsonb('agent_logs').$type<AgentLogEntry[]>().notNull().default([]),
  claims: jsonb('claims').$type<VerifiedClaim[]>().notNull().default([]),
  obligations: jsonb('obligations').$type<MappedObligation[]>().notNull().default([]),
  conflicts: jsonb('conflicts').$type<ConflictMatrixRow[]>().notNull().default([]),
  architectures: jsonb('architectures')
    .$type<{
      current: ArchitectureVariant;
      proposed: ArchitectureVariant;
      alternative: ArchitectureVariant;
    }>()
    .notNull(),
  mandatoryRightsAudit: jsonb('mandatory_rights_audit')
    .$type<MandatoryRightsAuditItem[]>()
    .notNull()
    .default([]),
  policyDocument: jsonb('policy_document').$type<PolicySection[]>().notNull().default([]),
  unverifiedIssues: jsonb('unverified_issues').$type<UnverifiedIssue[]>().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow(),
});

export const amendments = pgTable('amendments', {
  id: serial('id').primaryKey(),
  analysisId: integer('analysis_id')
    .references(() => analyses.id, { onDelete: 'cascade' })
    .notNull(),
  newAnalysisId: integer('new_analysis_id'),
  ownerUid: text('owner_uid').notNull(),
  frameworkCode: text('framework_code').notNull(),
  targetProvision: text('target_provision').notNull(),
  originalText: text('original_text').notNull(),
  simulatedText: text('simulated_text').notNull(),
  effectiveDate: text('effective_date').notNull(),
  jurisdiction: text('jurisdiction').notNull(),
  affectedScope: text('affected_scope').notNull(),
  impactReport: jsonb('impact_report').$type<AmendmentImpactReport>().notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  ownerUid: text('owner_uid').notNull(),
  actorEmail: text('actor_email').notNull(),
  action: text('action').notNull(),
  resourceType: text('resource_type').notNull(),
  resourceId: text('resource_id').notNull(),
  details: jsonb('details').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at').defaultNow(),
});

export const statuteDocumentsRelations = relations(statuteDocuments, ({ many }) => ({
  provisions: many(statuteProvisions),
}));

export const statuteProvisionsRelations = relations(statuteProvisions, ({ one }) => ({
  document: one(statuteDocuments, {
    fields: [statuteProvisions.documentId],
    references: [statuteDocuments.id],
  }),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [projects.workspaceId],
    references: [workspaces.id],
  }),
  analyses: many(analyses),
}));

export const analysesRelations = relations(analyses, ({ one, many }) => ({
  project: one(projects, {
    fields: [analyses.projectId],
    references: [projects.id],
  }),
  amendments: many(amendments),
}));

export const amendmentsRelations = relations(amendments, ({ one }) => ({
  analysis: one(analyses, {
    fields: [amendments.analysisId],
    references: [analyses.id],
  }),
}));
