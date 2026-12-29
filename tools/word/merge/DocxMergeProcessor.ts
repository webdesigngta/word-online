import type { DocumentProcessor, DocumentRegistry } from '../../../core/document-engine/registry/documentRegistry';
import type { File } from '../../../core/document-engine/types/File';
import { asOutput, sourceOf, type WordResult } from '../shared';
import { filesFrom, openDocx, outputDocxName, success, type ZipArchive } from '../shared/docxPackage';
import { DOCX_TYPE } from '../shared/docxXml';
import { caught, failed } from '../shared/wordErrors';
import { mergeDocxPackages } from './mergeDocx';

export class DocxMergeProcessor implements DocumentProcessor<WordResult> {
  type = 'docx' as const;

  async process(input: File | readonly File[], rawOptions: Record<string, unknown> = {}): Promise<WordResult> {
    const files = filesFrom(input);
    if (files.length < 2) return failed({ name: '', size: 0 }, 'DOCX_FILES_REQUIRED', 'At least two DOCX files are required');
    try {
      const packages: ZipArchive[] = [];
      for (const file of files) {
        const opened = await openDocx(file);
        if ('success' in opened) return opened;
        packages.push(opened.zip);
      }
      const blob = await mergeDocxPackages(packages);
      const metadata = { inputCount: files.length };
      const name = outputDocxName(files[0].name, (rawOptions.filename as string | undefined) ?? `${files[0].name.replace(/\.docx$/i, '')}-merged`);
      return success(sourceOf(files[0]), asOutput(name, blob, DOCX_TYPE, metadata), [], metadata);
    } catch (error) {
      return caught(sourceOf(files[0]), 'DOCX_MERGE_FAILED', error);
    }
  }
}

export const docxMergeProcessor = new DocxMergeProcessor();
export function registerDocxMergeProcessor(registry: DocumentRegistry): DocxMergeProcessor {
  if (!registry.getAll(docxMergeProcessor.type).includes(docxMergeProcessor)) registry.register(docxMergeProcessor);
  return docxMergeProcessor;
}
