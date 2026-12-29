import type { PlatformToolDefinition } from '@/tools/platform/catalog';
import { toolPalette } from './toolDesign';

export type UploadSpec = { button: string; hint: string; formats: string; multiple: boolean; skipLabel?: string; scanLanguages?: ReadonlyArray<readonly [string, string]> };

/** These tools start with typing or a blank canvas, so they never show the upload step. */
const noUploadStep = new Set(['/word-count', '/spreadsheet-online', '/markdown-editor', '/online-notepad', '/powerpoint-online', '/presentation-maker', '/grammar-checker', '/spell-checker',
  '/speech-to-text-document', '/text-to-speech-document', '/docx-editor', '/word-online', '/create-word-document']);
const several = new Set([
  '/merge-pdf', '/merge-word-documents', '/compare-word-documents', '/jpg-to-pdf', '/png-to-pdf', '/scan-to-pdf',
  '/compress-docx', '/docx-to-html', '/docx-to-odt', '/docx-to-rtf', '/docx-to-txt', '/html-to-docx', '/odt-to-docx',
  '/tiff-to-pdf', '/eml-to-pdf', '/remove-word-metadata', '/repair-docx', '/rtf-to-docx', '/txt-to-docx',
]);
const formatNames: Record<string, string> = {
  '/scan-to-word': 'PDF, JPG or PNG', '/word-viewer': 'DOCX, RTF or ODT', '/ppt-to-pdf': 'PPT or PPTX', '/ppt-viewer': 'PPT or PPTX',
  '/image-to-word': 'JPG or PNG', '/image-to-excel': 'JPG, PNG or WEBP', '/scan-to-pdf': 'JPG or PNG', '/markdown-to-docx': 'MD or TXT',
  '/tiff-to-pdf': 'TIFF or TIF', '/eml-to-pdf': 'EML or MSG',
  '/document-viewer': 'DOCX, PDF, XLSX, CSV, RTF, TXT, HTML, JPG or PNG',
  '/document-converter': 'PDF, DOCX, XLSX, CSV, HTML, JPG or PNG', '/pdf-converter': 'PDF, DOCX, XLSX, CSV, HTML, JPG or PNG',
};
const nouns: Record<string, string> = { DOCX: 'Word', XLSX: 'Excel', PPTX: 'PowerPoint', MD: 'Markdown', IMG: 'image', SCAN: 'scan', EML: 'email', IPYNB: 'notebook' };

export function uploadSpec(tool: PlatformToolDefinition | undefined): UploadSpec | null {
  if (!tool || noUploadStep.has(tool.route) || ['creator', 'text', 'language', 'accessibility'].includes(tool.kind)) return null;
  const route = tool.route;
  const multiple = several.has(route);
  const source = toolPalette(tool).sourceLabel;
  const formats = formatNames[route] ?? source;
  const noun = /viewer|converter$/.test(route) && formats.split(/, | or /).length > 2 ? '' : nouns[source] ?? source;
  return {
    button: `Choose ${noun ? `${noun} ` : ''}${multiple ? 'files' : 'file'}`,
    hint: route === '/compare-word-documents' ? 'or drop two files here' : `or drop ${multiple ? 'them' : 'it'} here`,
    formats,
    multiple,
    scanLanguages: route === '/edit-pdf' ? [['eng', 'English'], ['fra', 'French'], ['spa', 'Spanish'], ['deu', 'German'], ['hin', 'Hindi']] : undefined,
    skipLabel: route === '/html-to-pdf' ? 'Paste HTML instead' : undefined,
  };
}
