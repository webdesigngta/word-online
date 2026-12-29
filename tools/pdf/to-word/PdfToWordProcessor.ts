import type { PDFOperatorList, PDFPageProxy } from 'pdfjs-dist/types/src/display/api';
import { loadPdfJs } from '@/lib/pdfjs';
import type { DocumentProcessor, DocumentRegistry } from '../../../core/document-engine/registry/documentRegistry';
import type { File } from '../../../core/document-engine/types/File';
import { MAX_PDF_FILE_SIZE, validatePdfFile } from '../shared/pdfValidator';
import type { PdfFile } from '../shared/pdfTypes';
import { bodyTextSize, headingSizes, pageBlocks, type ImageBlock, type PositionedText, type TextRunData, type TextStyle } from './pdfLayout';
import type { PdfToWordOptions } from './PdfToWordOptions';
import type {
  PdfToWordError,
  PdfToWordOutput,
  PdfToWordResult,
  PdfToWordSource,
  PdfToWordWarning,
} from './PdfToWordResult';

const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' as const;

const MAX_IMAGES = 100;

interface ExtractedPage {
  items: PositionedText[];
  images: ImageBlock[];
  width: number;
  height: number;
}

type Matrix = [number, number, number, number, number, number];

function isPdfFile(file: File): file is PdfFile {
  return typeof (file as Partial<PdfFile>).arrayBuffer === 'function';
}

function sourceMetadata(file: File): PdfToWordSource {
  return {
    name: file.name,
    size: file.size,
    type: file.type,
    lastModified: file.lastModified,
  };
}

function failure(
  source: PdfToWordSource,
  originalPageCount: number | null,
  code: string,
  message: string,
  warnings: PdfToWordWarning[] = [],
): PdfToWordResult {
  return {
    success: false,
    source,
    originalPageCount,
    outputSize: 0,
    warnings,
    errors: [{ code, message }],
  };
}

function warning(code: string, message: string): PdfToWordWarning {
  return { code, message };
}

function error(code: string, message: string): PdfToWordError {
  return { code, message };
}

function outputName(sourceName: string, title?: string): string {
  const baseName = (title ?? sourceName.replace(/\.pdf$/i, '')).replace(/[\\/:*?"<>|]+/g, '').trim();
  return `${baseName || 'Untitled document'}.docx`;
}

const FONT_FAMILIES: Array<[RegExp, string]> = [
  [/calibri|carlito/i, 'Calibri'],
  [/cambria|caladea/i, 'Cambria'],
  [/georgia/i, 'Georgia'],
  [/verdana/i, 'Verdana'],
  [/tahoma/i, 'Tahoma'],
  [/garamond/i, 'Garamond'],
  [/courier|mono|consol/i, 'Courier New'],
  [/times|serif(?!.*sans)|roman|minion|cmr|cmbx/i, 'Times New Roman'],
];

function textStyle(fontName: string, fallbackFamily: string): TextStyle {
  const name = fontName.replace(/^[A-Z]{6}\+/, '');
  const described = /sans/i.test(name) ? name.replace(/serif/gi, '') : name;
  const family = FONT_FAMILIES.find(([pattern]) => pattern.test(described))?.[1]
    ?? (fallbackFamily === 'serif' && !name ? 'Times New Roman' : 'Arial');
  return { bold: /bold|black|heavy|semibold|cmbx/i.test(name), italic: /italic|oblique/i.test(name), font: family };
}

function multiply(a: Matrix, b: Matrix): Matrix {
  return [
    a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5],
  ];
}

async function bitmapToPng(bitmap: CanvasImageSource, width: number, height: number): Promise<Uint8Array | null> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  canvas.width = 0;
  canvas.height = 0;
  return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
}

function loadPdfObject(page: PDFPageProxy, name: string): Promise<unknown> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 5000);
    const store = name.startsWith('g_') ? page.commonObjs : page.objs;
    store.get(name, (value: unknown) => {
      clearTimeout(timer);
      resolve(value);
    });
  });
}

/** Follows the page's drawing commands to find each picture and where it sits. */
async function extractImages(
  page: PDFPageProxy,
  operators: PDFOperatorList,
  ops: Record<string, number>,
  origin: { x: number; y: number },
  limit: number,
): Promise<{ images: ImageBlock[]; skipped: number }> {
  const images: ImageBlock[] = [];
  let skipped = 0;
  let matrix: Matrix = [1, 0, 0, 1, 0, 0];
  const stack: Matrix[] = [];
  for (let index = 0; index < operators.fnArray.length; index += 1) {
    const operation = operators.fnArray[index];
    const args = operators.argsArray[index];
    if (operation === ops.save) stack.push(matrix);
    else if (operation === ops.restore || operation === ops.paintFormXObjectEnd) matrix = stack.pop() ?? matrix;
    else if (operation === ops.transform) matrix = multiply(matrix, Array.from(args as ArrayLike<number>) as Matrix);
    else if (operation === ops.paintFormXObjectBegin) {
      stack.push(matrix);
      if (args?.[0]) matrix = multiply(matrix, Array.from(args[0] as ArrayLike<number>) as Matrix);
    } else if (operation === ops.paintImageXObject) {
      const width = Math.hypot(matrix[0], matrix[1]);
      const height = Math.hypot(matrix[2], matrix[3]);
      if (width < 12 || height < 12) continue;
      if (images.length >= limit) {
        skipped += 1;
        continue;
      }
      const image = await loadPdfObject(page, String(args[0])) as { bitmap?: ImageBitmap; width: number; height: number } | null;
      const png = image?.bitmap ? await bitmapToPng(image.bitmap, image.width, image.height) : null;
      if (!png) {
        skipped += 1;
        continue;
      }
      const left = Math.min(matrix[4], matrix[4] + matrix[0], matrix[4] + matrix[2]) - origin.x;
      const top = Math.max(matrix[5], matrix[5] + matrix[3], matrix[5] + matrix[1]) - origin.y;
      images.push({ kind: 'image', x: left, top, width, height, png });
    }
  }
  return { images, skipped };
}

async function extractPdf(data: Uint8Array): Promise<{ pages: ExtractedPage[]; pageCount: number; skippedImages: number }> {
  const pdfjs = await loadPdfJs();
  const document = await pdfjs.getDocument({ data }).promise;
  const pages: ExtractedPage[] = [];
  let imageCount = 0;
  let skippedImages = 0;
  try {
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const [left, bottom, right, top] = page.view;
      // Reading the drawing commands also loads the real font names, which carry bold and italic.
      const [content, operators] = await Promise.all([page.getTextContent(), page.getOperatorList()]);
      const styles = new Map<string, TextStyle>();
      const items: PositionedText[] = [];
      for (const item of content.items) {
        if (!('str' in item) || !item.str.trim()) continue;
        let style = styles.get(item.fontName);
        if (!style) {
          const font = page.commonObjs.has(item.fontName) ? page.commonObjs.get(item.fontName) as { name?: string } : null;
          style = textStyle(font?.name ?? '', content.styles[item.fontName]?.fontFamily ?? '');
          styles.set(item.fontName, style);
        }
        const size = Math.hypot(item.transform[2], item.transform[3]) || item.height || 11;
        items.push({ ...style, text: item.str.replace(/\s+/g, ' '), size, x: item.transform[4] - left, y: item.transform[5] - bottom, width: item.width });
      }
      const found = await extractImages(page, operators, pdfjs.OPS, { x: left, y: bottom }, MAX_IMAGES - imageCount);
      const area = (right - left) * (top - bottom);
      // A picture covering a page that also has text is a background, not content.
      const images = found.images.filter((image) => !(items.length && image.width * image.height > area * 0.85));
      imageCount += images.length;
      skippedImages += found.skipped;
      pages.push({ items, images, width: right - left, height: top - bottom });
      page.cleanup();
    }
    return { pages, pageCount: document.numPages, skippedImages };
  } finally {
    await document.loadingTask.destroy();
  }
}

const TWIPS_PER_POINT = 20;
const PIXELS_PER_POINT = 96 / 72;
const BULLET_LIST = 'pdf-bullets';

async function buildDocx(pages: readonly ExtractedPage[], preservePageBreaks: boolean): Promise<Blob> {
  const docx = await import('docx');
  const pageItems = pages.map((page) => page.items);
  const bodySize = bodyTextSize(pageItems);
  const headings = headingSizes(pageItems, bodySize);
  const { width, height } = pages[0];
  const leftEdges = pages.flatMap((page) => (page.items.length ? [Math.min(...page.items.map((item) => item.x))] : []));
  const margin = Math.min(90, Math.max(36, leftEdges.length ? Math.min(...leftEdges) : 72));
  const contentWidth = Math.max(72, width - margin * 2);

  const textRuns = (runs: readonly TextRunData[]) => runs.map((run) => new docx.TextRun({
    text: run.text,
    bold: run.bold,
    italics: run.italic,
    font: run.font,
    size: Math.max(2, Math.round(run.size * 2)),
    color: '000000',
  }));
  const headingLevels = [docx.HeadingLevel.HEADING_1, docx.HeadingLevel.HEADING_2, docx.HeadingLevel.HEADING_3];

  const children: Array<InstanceType<typeof docx.Paragraph> | InstanceType<typeof docx.Table>> = [];
  pages.forEach((page, pageIndex) => {
    const blocks = pageBlocks(page.items, page.images, page.width, bodySize, headings);
    let breakBefore = preservePageBreaks && pageIndex > 0;
    if (breakBefore && blocks[0]?.kind !== 'paragraph') {
      children.push(new docx.Paragraph({ pageBreakBefore: true, spacing: { after: 0 } }));
      breakBefore = false;
    }
    blocks.forEach((block) => {
      if (block.kind === 'table') {
        children.push(new docx.Table({
          width: { size: 100, type: docx.WidthType.PERCENTAGE },
          rows: block.rows.map((row) => new docx.TableRow({
            children: row.map((cell) => new docx.TableCell({
              margins: { top: 40, bottom: 40, left: 80, right: 80 },
              children: [new docx.Paragraph({ children: textRuns(cell) })],
            })),
          })),
        }));
        children.push(new docx.Paragraph({ spacing: { after: 60 } }));
      } else if (block.kind === 'image') {
        const scale = Math.min(1, contentWidth / block.width);
        children.push(new docx.Paragraph({
          spacing: { after: 120 },
          children: [new docx.ImageRun({
            type: 'png',
            data: block.png,
            transformation: { width: Math.round(block.width * scale * PIXELS_PER_POINT), height: Math.round(block.height * scale * PIXELS_PER_POINT) },
          })],
        }));
      } else {
        children.push(new docx.Paragraph({
          children: textRuns(block.runs),
          heading: block.heading ? headingLevels[block.heading - 1] : undefined,
          alignment: block.centered ? docx.AlignmentType.CENTER : undefined,
          numbering: block.bullet ? { reference: BULLET_LIST, level: 0 } : undefined,
          pageBreakBefore: breakBefore,
          spacing: { before: block.heading ? 160 : 0, after: block.bullet ? 40 : 120 },
        }));
        breakBefore = false;
      }
    });
  });

  if (!children.length) children.push(new docx.Paragraph(''));
  return docx.Packer.toBlob(new docx.Document({
    numbering: {
      config: [{
        reference: BULLET_LIST,
        levels: [{
          level: 0,
          format: docx.LevelFormat.BULLET,
          text: '\u2022',
          alignment: docx.AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 480, hanging: 240 } } },
        }],
      }],
    },
    sections: [{
      properties: {
        page: {
          size: { width: Math.round(width * TWIPS_PER_POINT), height: Math.round(height * TWIPS_PER_POINT) },
          margin: { top: 1080, bottom: 1080, left: Math.round(margin * TWIPS_PER_POINT), right: Math.round(margin * TWIPS_PER_POINT) },
        },
      },
      children,
    }],
  }));
}

export class PdfToWordProcessor implements DocumentProcessor<PdfToWordResult> {
  type = 'pdf' as const;

  async process(
    file: File | readonly File[],
    rawOptions: Record<string, unknown> = {},
  ): Promise<PdfToWordResult> {
    if (!('size' in file)) {
      return failure({ name: '', size: 0 }, null, 'PDF_FILE_REQUIRED', 'A single PDF file is required');
    }
    const source = sourceMetadata(file);
    if (!isPdfFile(file)) {
      return failure(source, null, 'PDF_FILE_UNREADABLE', 'The PDF file could not be read');
    }

    try {
      const validation = validatePdfFile(file, MAX_PDF_FILE_SIZE);
      if (!validation.valid) return failure(source, null, 'INVALID_PDF_FILE', validation.errors.join('. '));

      const data = new Uint8Array(await file.arrayBuffer());
      if (new TextDecoder().decode(data.subarray(0, 5)) !== '%PDF-') {
        return failure(source, null, 'CORRUPT_PDF_FILE', 'The file is not a valid PDF');
      }

      const extracted = await extractPdf(data);
      const meaningfulText = extracted.pages.some((page) => page.items.length);
      if (!meaningfulText) {
        return failure(
          source,
          extracted.pageCount,
          'OCR_REQUIRED',
          'This PDF does not contain extractable text. OCR is required for scanned PDFs.',
          [warning('OCR_REQUIRED', 'No meaningful text was found in the PDF; no DOCX was generated')],
        );
      }

      const options = rawOptions as PdfToWordOptions;
      const blob = await buildDocx(extracted.pages, options.preservePageBreaks !== false);
      const pageWarnings = extracted.pages
        .map((page, index) => page.items.length ? null : warning('PAGE_TEXT_UNAVAILABLE', `Page ${index + 1} contains no extractable text`))
        .filter((item): item is PdfToWordWarning => item !== null);
      if (extracted.skippedImages) pageWarnings.push(warning('IMAGES_OMITTED', `${extracted.skippedImages} ${extracted.skippedImages === 1 ? 'image was' : 'images were'} not included`));
      const output: PdfToWordOutput = {
        name: outputName(file.name, options.title),
        blob,
        size: blob.size,
        type: DOCX_TYPE,
      };
      return {
        success: true,
        source,
        originalPageCount: extracted.pageCount,
        outputSize: blob.size,
        output,
        warnings: pageWarnings,
        errors: [],
      };
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'PDF to Word conversion failed';
      return failure(source, null, 'PDF_TO_WORD_FAILED', message);
    }
  }
}

export const pdfToWordProcessor = new PdfToWordProcessor();

export function registerPdfToWordProcessor(registry: DocumentRegistry): PdfToWordProcessor {
  if (registry.getAll(pdfToWordProcessor.type).includes(pdfToWordProcessor)) return pdfToWordProcessor;
  registry.register(pdfToWordProcessor);
  return pdfToWordProcessor;
}