import type { DocumentProcessor, DocumentRegistry } from '../../core/document-engine/registry/documentRegistry';
import type { File } from '../../core/document-engine/types/File';
import { renderHtmlToPdf } from '@/tools/shared/renderHtmlToPdf';
import type { ExcelToPdfResult } from './ExcelToPdfResult';
import type { ExcelToPdfOptions } from './ExcelToPdfOptions';
import { isReadableSpreadsheetFile, validateSpreadsheetFile } from './shared/spreadsheetValidator';

const PDF_TYPE = 'application/pdf';
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

function nameFor(file: File, filename?: string): string {
  const base = (filename ?? file.name.replace(/\.xlsx$/i, '')).replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|]+/g, '').trim();
  return `${base || 'spreadsheet'}.pdf`;
}

function source(file: File) { return { name: file.name, size: file.size, type: file.type, lastModified: file.lastModified }; }

const SHEET_CSS = 'body{font-size:10pt;line-height:1.25}section{break-after:page}section:last-child{break-after:auto}h2{font-size:14pt;margin:0 0 8px}td,th{border:1px solid #c9ccd1;padding:4px 6px;vertical-align:top}';

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char));
}

async function render(workbook: import('xlsx').WorkBook, selected: string[], options: ExcelToPdfOptions) {
  const xlsx = await import('xlsx');
  const html = selected
    .map((name) => `<section><h2>${escapeHtml(name)}</h2>${xlsx.utils.sheet_to_html(workbook.Sheets[name], { header: '', footer: '' })}</section>`)
    .join('');
  return renderHtmlToPdf(html, { margin: options.margin, pageFormat: options.pageFormat, orientation: options.orientation, css: SHEET_CSS });
}

export class ExcelToPdfProcessor implements DocumentProcessor<ExcelToPdfResult> {
  type = 'xlsx' as const;
  async process(file: File | readonly File[], rawOptions: Record<string, unknown> = {}): Promise<ExcelToPdfResult> {
    if (!('size' in file)) return { success: false, outputSize: 0, pageCount: null, warnings: [], errors: [{ code: 'XLSX_FILE_REQUIRED', message: 'A single XLSX file is required' }] };
    const options = rawOptions as ExcelToPdfOptions;
    const base = { success: false, source: source(file), outputSize: 0, pageCount: null, warnings: [], errors: [] } as ExcelToPdfResult;
    const validationErrors = validateSpreadsheetFile(file);
    if (validationErrors.length) return { ...base, success: false, errors: validationErrors.map((message) => ({ code: 'INVALID_XLSX', message })) };
    if (!isReadableSpreadsheetFile(file)) return { ...base, success: false, errors: [{ code: 'XLSX_FILE_UNREADABLE', message: 'Spreadsheet file could not be read' }] };
    try {
      const xlsx = await import('xlsx');
      const workbook = xlsx.read(await file.arrayBuffer(), { type: 'array' });
      const selected = (options.sheetNames?.length ? [...options.sheetNames] : workbook.SheetNames).filter((name) => workbook.SheetNames.includes(name));
      const warnings = selected.length !== (options.sheetNames?.length ?? selected.length) ? [{ code: 'MISSING_SHEET', message: 'One or more requested sheets were not found' }] : [];
      if (!selected.length) return { ...base, success: false, warnings, errors: [{ code: 'NO_SHEETS', message: 'The workbook has no selected sheets to render' }] };
      const { blob, pageCount: count } = await render(workbook, selected, options);
      if (blob.type !== PDF_TYPE || !blob.size) return { ...base, success: false, warnings, errors: [{ code: 'INVALID_PDF_OUTPUT', message: 'The converter did not produce a valid PDF' }] };
      const output = { name: nameFor(file, options.filename), blob, size: blob.size, type: PDF_TYPE as 'application/pdf', pageCount: count, sheetNames: selected };
      return { success: true, source: source(file), outputSize: blob.size, pageCount: count, output, warnings, errors: [] };
    } catch (error) { return { ...base, success: false, errors: [{ code: 'XLSX_TO_PDF_FAILED', message: error instanceof Error ? error.message : 'XLSX to PDF conversion failed' }] }; }
  }
}

export const excelToPdfProcessor = new ExcelToPdfProcessor();
export function registerExcelToPdfProcessor(registry: DocumentRegistry): ExcelToPdfProcessor { if (!registry.getAll(excelToPdfProcessor.type).includes(excelToPdfProcessor)) registry.register(excelToPdfProcessor); return excelToPdfProcessor; }