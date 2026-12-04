import crypto from 'crypto';
import mammoth from 'mammoth';

export interface ParsedDocumentResult {
  extractedText: string;
  fileHash: string;
  byteLength: number;
  pageCount?: number;
}

function cleanExtractedText(text: string): string {
  return text
    .replace(/\u0000/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function parseUploadedDocument(
  buffer: Buffer,
  filename: string,
  mimeType: string,
): Promise<ParsedDocumentResult> {
  const lower = filename.toLowerCase();
  let extractedText = '';
  let pageCount: number | undefined;

  if (lower.endsWith('.pdf') || mimeType === 'application/pdf') {
    const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
    });
    const pdfDoc = await loadingTask.promise;
    pageCount = pdfDoc.numPages;
    const pages: string[] = [];
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      const textContent = await page.getTextContent();
      const strings = textContent.items
        .map((item) => ('str' in item ? item.str : ''))
        .filter(Boolean);
      pages.push(`[Page ${pageNum}]\n${strings.join(' ')}`);
    }
    extractedText = cleanExtractedText(pages.join('\n\n'));
  } else if (
    lower.endsWith('.docx') ||
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const result = await mammoth.extractRawText({ buffer });
    extractedText = cleanExtractedText(result.value || '');
  } else {
    extractedText = cleanExtractedText(buffer.toString('utf-8'));
  }

  if (!extractedText) {
    throw new Error(`Could not extract readable text from "${filename}". Please upload a text-searchable PDF, DOCX, TXT, MD, or JSON file.`);
  }

  const fileHash = crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 16);
  return {
    extractedText,
    fileHash,
    byteLength: buffer.byteLength,
    pageCount,
  };
}
