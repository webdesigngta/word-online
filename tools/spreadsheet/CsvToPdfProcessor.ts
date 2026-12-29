import type { DocumentProcessor, DocumentRegistry } from '../../core/document-engine/registry/documentRegistry';
import { renderHtmlToPdf } from '@/tools/shared/renderHtmlToPdf';
import type { File } from '../../core/document-engine/types/File';

export interface CsvToPdfResult {
  success: boolean;
  source?: { name: string; size: number; type?: string; lastModified?: number };
  outputSize: number;
  pageCount: number | null;
  rowCount: number;
  columnCount: number;
  output?: { name: string; blob: Blob; size: number; type: 'application/pdf'; pageCount: number | null };
  errors: Array<{ code: string; message: string }>;
}

function readable(file: File): file is File & { arrayBuffer(): Promise<ArrayBuffer> } {
  return typeof (file as File & { arrayBuffer?: unknown }).arrayBuffer === 'function';
}

function source(file: File) { return { name: file.name, size: file.size, type: file.type, lastModified: file.lastModified }; }
function safeName(name: string) { return `${name.replace(/\.csv$/i, '').replace(/[\\/:*?"<>|]+/g, '').trim() || 'table'}.pdf`; }
function escapeHtml(value: string) { return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char)); }

const TABLE_CSS = 'body{font-size:9pt;line-height:1.3}h2{font-size:14pt;margin:0 0 10px}table{width:100%}td,th{border:1px solid #c9ccd1;padding:5px 6px;text-align:left;vertical-align:top}th{background:#f3f4f6;font-weight:700}';

export class CsvToPdfProcessor implements DocumentProcessor<CsvToPdfResult> {
  type = 'csv' as const;

  async process(file: File | readonly File[], rawOptions: Record<string, unknown> = {}): Promise<CsvToPdfResult> {
    if (!('size' in file)) return { success: false, outputSize: 0, pageCount: null, rowCount: 0, columnCount: 0, errors: [{ code: 'CSV_FILE_REQUIRED', message: 'A single CSV file is required' }] };
    const base = { success: false, source: source(file), outputSize: 0, pageCount: null, rowCount: 0, columnCount: 0, errors: [] } as CsvToPdfResult;
    if (!readable(file)) return { ...base, errors: [{ code: 'CSV_FILE_UNREADABLE', message: 'The CSV file could not be read' }] };
    if (!(file.type === 'text/csv' || /\.csv$/i.test(file.name))) return { ...base, errors: [{ code: 'INVALID_CSV', message: 'Choose a CSV file' }] };
    if (file.size <= 0 || file.size > 20 * 1024 * 1024) return { ...base, errors: [{ code: 'INVALID_CSV_SIZE', message: 'CSV files must be between 1 byte and 20 MB' }] };

    try {
      const xlsx = await import('xlsx');
      const workbook = xlsx.read(new TextDecoder().decode(await file.arrayBuffer()), { type: 'string', raw: true });
      const firstSheet = workbook.SheetNames[0];
      if (!firstSheet) return { ...base, errors: [{ code: 'EMPTY_CSV', message: 'The CSV does not contain a readable table' }] };
      const rows = xlsx.utils.sheet_to_json<unknown[]>(workbook.Sheets[firstSheet], { header: 1, defval: '', raw: false });
      if (!rows.length) return { ...base, errors: [{ code: 'EMPTY_CSV', message: 'The CSV does not contain any rows' }] };
      const rowCount = rows.length;
      const columnCount = rows.reduce((max, row) => Math.max(max, Array.isArray(row) ? row.length : 0), 0);
      if (!columnCount) return { ...base, rowCount, errors: [{ code: 'EMPTY_CSV', message: 'The CSV does not contain any columns' }] };

      const options = rawOptions as { pageFormat?: 'a4' | 'letter'; orientation?: 'portrait' | 'landscape'; margin?: number };
      const cells = (row: unknown[], tag: 'th' | 'td') => Array.from({ length: columnCount }, (_, index) => `<${tag}>${escapeHtml(String(row[index] ?? ''))}</${tag}>`).join('');
      const body = rows.map((row, index) => `<tr>${cells(Array.isArray(row) ? row : [], index === 0 ? 'th' : 'td')}</tr>`).join('');
      const { blob, pageCount } = await renderHtmlToPdf(`<h2>${escapeHtml(file.name.replace(/\.csv$/i, ''))}</h2><table>${body}</table>`, {
        margin: options.margin ?? 8,
        pageFormat: options.pageFormat,
        orientation: options.orientation ?? (columnCount > 6 ? 'landscape' : 'portrait'),
        css: TABLE_CSS,
      });

      if (!blob.size) throw new Error('The CSV renderer did not produce a PDF');
      const output = { name: safeName(file.name), blob, size: blob.size, type: 'application/pdf' as const, pageCount };
      return { success: true, source: source(file), outputSize: blob.size, pageCount, rowCount, columnCount, output, errors: [] };
    } catch (error) {
      return { ...base, errors: [{ code: 'CSV_TO_PDF_FAILED', message: error instanceof Error ? error.message : 'CSV to PDF conversion failed' }] };
    }
  }
}

export const csvToPdfProcessor = new CsvToPdfProcessor();
export function registerCsvToPdfProcessor(registry: DocumentRegistry): CsvToPdfProcessor {
  if (!registry.getAll(csvToPdfProcessor.type).includes(csvToPdfProcessor)) registry.register(csvToPdfProcessor);
  return csvToPdfProcessor;
}
