import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import { jsPDF } from 'jspdf';
import type { AnalysisRecord, ProjectRecord } from '../types/legal.ts';

export const LEGAL_DISCLAIMER =
  'JURISMIND AI produces compliance-engineering drafts, technical architecture recommendations, and preliminary regulatory analyses. Its outputs are not formal legal advice or a substitute for qualified legal counsel. All statutory interpretations, regulatory applicability assessments, and compliance decisions require review by appropriately qualified legal professionals.';

export function exportPolicyAsPdf(analysis: AnalysisRecord, project?: ProjectRecord) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  const maxLineWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed = 24) => {
    if (y + needed > doc.internal.pageSize.getHeight() - 50) {
      doc.addPage();
      y = 52;
    }
  };

  const writeWrapped = (text: string, fontSize = 10, bold = false, color: [number, number, number] = [30, 34, 53]) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, maxLineWidth) as string[];
    for (const line of lines) {
      ensureSpace(fontSize + 6);
      doc.text(line, margin, y);
      y += fontSize + 5;
    }
  };

  // Title Block
  writeWrapped('JURISMIND AI — COMPLIANCE ENGINEERING & POLICY SPECIFICATION', 14, true, [16, 20, 38]);
  writeWrapped(
    `Product: ${project?.productName || `Project #${analysis.projectId}`}  |  Version: v${analysis.versionNumber}.0  |  Risk: ${analysis.overallRiskLevel.toUpperCase()}`,
    10,
    false,
    [80, 86, 115],
  );
  if (analysis.isDemo || analysis.isSimulatedAmendment) {
    writeWrapped(
      analysis.isSimulatedAmendment
        ? 'NOTICE: CONTAINS SIMULATED REGULATORY AMENDMENT RE-EVALUATION (NOT ENACTED LAW).'
        : 'NOTICE: SIMULATED DEMO WORKSPACE OUTPUT.',
      9,
      true,
      [180, 90, 20],
    );
  }
  y += 10;

  // Disclaimer Box
  writeWrapped('MANDATORY LEGAL DISCLAIMER', 10, true, [160, 40, 50]);
  writeWrapped(LEGAL_DISCLAIMER, 9, false, [70, 75, 95]);
  y += 14;

  // 19 Policy Sections
  for (const section of analysis.policyDocument) {
    ensureSpace(40);
    writeWrapped(`${section.sectionNumber}. ${section.title}`, 12, true, [16, 20, 38]);
    writeWrapped(section.content, 10, false, [40, 45, 65]);
    if (section.citations.length > 0) {
      writeWrapped(`Verified Evidence IDs: ${section.citations.join(', ')}`, 9, false, [100, 90, 180]);
    }
    y += 8;
  }

  // Conflict Matrix Summary
  if (analysis.conflicts.length > 0) {
    ensureSpace(50);
    writeWrapped('APPENDIX A — FORMAL LEGAL CONFLICT MATRIX', 12, true, [16, 20, 38]);
    for (const c of analysis.conflicts) {
      ensureSpace(70);
      writeWrapped(
        `${c.conflictId} [${c.classification} · ${c.verificationStatus} · Residual Risk: ${c.residualRisk.toUpperCase()}]`,
        10,
        true,
        [45, 50, 80],
      );
      writeWrapped(`${c.frameworkA} (${c.sectionA}) vs. ${c.frameworkB} (${c.sectionB})`, 9, true, [90, 95, 120]);
      writeWrapped(`Requirement Affected: ${c.productRequirementAffected}`, 9);
      writeWrapped(`Legal Explanation: ${c.legalExplanation}`, 9);
      writeWrapped(`Proposed Engineering Workaround: ${c.proposedWorkaround}`, 9);
      y += 6;
    }
  }

  // Citation Index
  if (analysis.claims.length > 0) {
    ensureSpace(50);
    writeWrapped('APPENDIX B — VERIFIED STATUTORY CITATION INDEX', 12, true, [16, 20, 38]);
    for (const clm of analysis.claims) {
      ensureSpace(45);
      writeWrapped(
        `${clm.claimId} [${clm.verificationStatus}] — ${clm.statuteName} (${clm.sectionOrArticle})`,
        9,
        true,
      );
      writeWrapped(`Source: ${clm.sourceFileId} (${clm.pageOrLocation})`, 8, false, [95, 100, 125]);
      writeWrapped(`"${clm.verbatimExcerpt}"`, 8.5, false, [55, 60, 80]);
      y += 4;
    }
  }

  const slug = (project?.productName || 'jurismind_policy')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .slice(0, 40);
  doc.save(`${slug}_v${analysis.versionNumber}_specification.pdf`);
}

export async function exportPolicyAsDocx(analysis: AnalysisRecord, project?: ProjectRecord) {
  const children: Paragraph[] = [
    new Paragraph({
      text: 'JURISMIND AI — COMPLIANCE ENGINEERING & POLICY SPECIFICATION',
      heading: HeadingLevel.TITLE,
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `Product: ${project?.productName || `Project #${analysis.projectId}`}  |  Version: v${analysis.versionNumber}.0  |  Overall Risk: ${analysis.overallRiskLevel.toUpperCase()}`,
          bold: true,
        }),
      ],
    }),
    new Paragraph({
      text: '',
    }),
    new Paragraph({
      text: 'LEGAL DISCLAIMER',
      heading: HeadingLevel.HEADING_2,
    }),
    new Paragraph({
      text: LEGAL_DISCLAIMER,
    }),
    new Paragraph({ text: '' }),
  ];

  for (const sec of analysis.policyDocument) {
    children.push(
      new Paragraph({
        text: `${sec.sectionNumber}. ${sec.title}`,
        heading: HeadingLevel.HEADING_2,
      }),
      new Paragraph({
        text: sec.content,
      }),
    );
    if (sec.citations.length > 0) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: `Verified Evidence References: ${sec.citations.join(', ')}`,
              italics: true,
            }),
          ],
        }),
      );
    }
    children.push(new Paragraph({ text: '' }));
  }

  if (analysis.conflicts.length > 0) {
    children.push(
      new Paragraph({
        text: 'Appendix A: Formal Legal Conflict Matrix',
        heading: HeadingLevel.HEADING_1,
      }),
    );
    for (const c of analysis.conflicts) {
      children.push(
        new Paragraph({
          text: `${c.conflictId}: ${c.frameworkA} (${c.sectionA}) vs. ${c.frameworkB} (${c.sectionB}) [${c.classification}]`,
          heading: HeadingLevel.HEADING_3,
        }),
        new Paragraph({ text: `Status: ${c.verificationStatus} | Residual Risk: ${c.residualRisk}` }),
        new Paragraph({ text: `Product Requirement Affected: ${c.productRequirementAffected}` }),
        new Paragraph({ text: `Legal Explanation: ${c.legalExplanation}` }),
        new Paragraph({ text: `Technical Implications: ${c.technicalImplications}` }),
        new Paragraph({ text: `Proposed Engineering Workaround: ${c.proposedWorkaround}` }),
        new Paragraph({ text: '' }),
      );
    }
  }

  if (analysis.claims.length > 0) {
    children.push(
      new Paragraph({
        text: 'Appendix B: Zero-Fabrication Citation Index',
        heading: HeadingLevel.HEADING_1,
      }),
    );
    for (const clm of analysis.claims) {
      children.push(
        new Paragraph({
          text: `${clm.claimId} [${clm.verificationStatus}] — ${clm.statuteName} · ${clm.sectionOrArticle}`,
          heading: HeadingLevel.HEADING_3,
        }),
        new Paragraph({ text: `Source: ${clm.sourceFileId} (${clm.pageOrLocation})` }),
        new Paragraph({ text: `Verbatim Statutory Text: "${clm.verbatimExcerpt}"` }),
        new Paragraph({ text: '' }),
      );
    }
  }

  const wordDoc = new Document({
    sections: [{ children }],
  });

  const blob = await Packer.toBlob(wordDoc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = (project?.productName || 'jurismind_policy')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .slice(0, 40);
  a.href = url;
  a.download = `${slug}_v${analysis.versionNumber}_specification.docx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
