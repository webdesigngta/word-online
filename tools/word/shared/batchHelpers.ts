import type { File } from '../../../core/document-engine/types/File';
import { asOutput, isDocxArchive, mammothWarnings, outputName, readFile } from './docxHelpers';
import { isReadableFile, validateDocxFile } from './wordValidator';
import type { WordResult, WordWarning } from './wordTypes';
import { caught, failed } from './wordErrors';
import { sourceOf } from './wordTypes';
import { odtContentToHtml } from './odtToHtml';
import { docxToHtml } from './docxToHtml';
import { htmlToBlocks } from './htmlBlocks';
import { blocksToDocx } from './blocksToDocx';
import { blocksToOdt } from './blocksToOdt';
import { blocksToRtf } from './blocksToRtf';

export { rtfToHtml } from './rtfToHtml';

export const RTF_TYPE = 'application/rtf';
export const ODT_TYPE = 'application/vnd.oasis.opendocument.text';
const MAX_ARCHIVE_ENTRIES = 5000;

export async function docxHtml(file: File): Promise<{ html: string; warnings: WordWarning[]; data: ArrayBuffer } | WordResult> {
  const source = sourceOf(file); const invalid = validateDocxFile(file); if (invalid.length) return failed(source, 'INVALID_DOCX', invalid.join('. '));
  try { const data = await readFile(file); if (!isDocxArchive(data)) return failed(source, 'CORRUPT_DOCX', 'The file is not a valid DOCX archive'); const converted = await docxToHtml(data); const warnings = mammothWarnings(converted.messages); if (!converted.html.trim()) return failed(source, 'EMPTY_DOCUMENT', 'The DOCX contains no printable content', warnings); return { html: converted.html, warnings, data }; } catch (error) { return caught(source, 'DOCX_READ_FAILED', error); }
}

export async function htmlToRtf(html: string): Promise<{ text: string; warnings: WordWarning[] }> {
  return { text: blocksToRtf(await htmlToBlocks(html)), warnings: [] };
}

export async function htmlToOdt(html: string): Promise<{ blob: Blob; warnings: WordWarning[] }> {
  return { blob: await blocksToOdt(await htmlToBlocks(html)), warnings: [] };
}

export async function htmlToDocx(html: string): Promise<Blob> {
  return blocksToDocx(await htmlToBlocks(html));
}

export async function odtHtml(file: File): Promise<{ html: string; warnings: WordWarning[] } | WordResult> { const source = sourceOf(file); if (!isReadableFile(file) || !/\.odt$/i.test(file.name) || file.size <= 0) return failed(source, 'INVALID_ODT', 'A readable, non-empty ODT file is required'); try { const zip = await (await import('jszip')).default.loadAsync(await readFile(file)); if (Object.keys(zip.files).length > MAX_ARCHIVE_ENTRIES) return failed(source, 'ODT_TOO_MANY_ENTRIES', 'The ODT archive contains too many entries'); if ((await zip.file('mimetype')?.async('string'))?.trim() !== ODT_TYPE) return failed(source, 'INVALID_ODT', 'The archive is not a valid ODT package'); const content = await zip.file('content.xml')?.async('string'); if (!content) return failed(source, 'INVALID_ODT', 'The ODT package has no content.xml'); const doc = new DOMParser().parseFromString(content, 'application/xml'); if (doc.querySelector('parsererror')) return failed(source, 'CORRUPT_ODT', 'The ODT content.xml is not valid XML'); const styles = await zip.file('styles.xml')?.async('string'); const pictures = new Map<string, string>(); for (const name of Object.keys(zip.files).filter((entry) => /^Pictures\/.+\.(?:png|jpe?g|gif|webp|svg)$/i.test(entry))) { const extension = name.split('.').pop()!.toLowerCase(); pictures.set(name, `data:image/${extension === 'jpg' ? 'jpeg' : extension === 'svg' ? 'svg+xml' : extension};base64,${await zip.file(name)!.async('base64')}`); } const { html, warnings } = odtContentToHtml(doc, { styles: styles ? new DOMParser().parseFromString(styles, 'application/xml') : undefined, pictures }); return html.trim() ? { html, warnings } : failed(source, 'EMPTY_DOCUMENT', 'The ODT contains no printable content'); } catch (error) { return caught(source, 'ODT_READ_FAILED', error); } }

