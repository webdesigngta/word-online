import type { DocumentProcessor, DocumentRegistry } from '../../../core/document-engine/registry/documentRegistry';
import type { File } from '../../../core/document-engine/types/File';
import { asOutput, sourceOf, type WordOutput, type WordResult } from '../shared';
import { openDocx, outputDocxName, success } from '../shared/docxPackage';
import { allNamed, childOf, childrenOf, DOCX_TYPE, documentBody, headingLevels, readXml, saveDocx, wordValue, writeXml } from '../shared/docxXml';
import { caught, failed } from '../shared/wordErrors';

interface SplitOptions {
  mode?: 'heading' | 'paragraph';
  headingLevel?: number;
  ranges?: Array<{ start: number; end: number }>;
  filename?: string;
}

/** Works out which top level parts of the document belong in each new file. */
function sectionRanges(items: readonly Element[], options: SplitOptions, levels: ReadonlyMap<string, number>): Array<[number, number]> {
  if (options.mode === 'paragraph') return (options.ranges ?? []).map(({ start, end }) => [Math.max(0, start - 1), Math.min(items.length, end)] as [number, number]).filter(([start, end]) => end > start);
  const wanted = options.headingLevel ?? 1;
  const starts = items.flatMap((item, index) => {
    if (item.localName !== 'p') return [];
    const properties = childOf(item, 'pPr');
    const outline = childOf(properties, 'outlineLvl');
    const level = levels.get(wordValue(childOf(properties, 'pStyle'))) ?? (outline ? Number(wordValue(outline)) + 1 : 99);
    return level <= wanted && item.textContent?.trim() ? [index] : [];
  });
  const cuts = starts[0] === 0 ? starts : [0, ...starts];
  return cuts.map((start, index) => [start, cuts[index + 1] ?? items.length] as [number, number])
    .filter(([start, end]) => items.slice(start, end).some((item) => item.textContent?.trim() || allNamed(item, 'drawing').length || allNamed(item, 'pict').length));
}

export class DocxSplitProcessor implements DocumentProcessor<WordResult> {
  type = 'docx' as const;

  async process(input: File | readonly File[], rawOptions: Record<string, unknown> = {}): Promise<WordResult> {
    const file = 'size' in input ? input : input[0];
    if (!file) return failed({ name: '', size: 0 }, 'DOCX_FILE_REQUIRED', 'A DOCX file is required');
    try {
      const options = rawOptions as SplitOptions;
      const first = await openDocx(file);
      if ('success' in first) return first;
      const source = await readXml(first.zip, 'word/document.xml');
      if (!source) return failed(sourceOf(file), 'INVALID_DOCX', 'This file is not a complete Word document');
      const items = childrenOf(documentBody(source)).filter((item) => item.localName !== 'sectPr');
      const ranges = sectionRanges(items, options, headingLevels(await readXml(first.zip, 'word/styles.xml')));
      if (!ranges.length) return failed(sourceOf(file), 'SPLIT_EMPTY', 'The requested split produced no document sections');

      const { default: JSZip } = await import('jszip');
      const outputs: WordOutput[] = [];
      for (const [index, [start, end]] of ranges.entries()) {
        // Every new file starts as a full copy, so styles, headers and page setup stay the same.
        const zip = await JSZip.loadAsync(first.data);
        const document = source.cloneNode(true) as XMLDocument;
        const body = documentBody(document);
        const parts = childrenOf(body);
        const last = parts.filter((item) => item.localName !== 'sectPr');
        const ownSetup = last.slice(start, end).some((item) => allNamed(item, 'sectPr').length);
        const nextSetup = last.slice(end).flatMap((item) => allNamed(item, 'sectPr'))[0];
        const finalSetup = childrenOf(body, 'sectPr')[0];
        if (nextSetup && !(ownSetup && end === items.length)) {
          finalSetup?.remove();
          body.append(nextSetup.cloneNode(true));
        }
        last.forEach((item, position) => { if (position < start || position >= end) item.remove(); });

        const links = await readXml(zip, 'word/_rels/document.xml.rels');
        if (links) {
          const used = new Set(Array.from(document.getElementsByTagName('*')).flatMap((element) => Array.from(element.attributes).filter((attribute) => /relationships$/.test(attribute.namespaceURI ?? '')).map((attribute) => attribute.value)));
          const kept = new Set<string>();
          for (const link of childrenOf(links.documentElement)) {
            if (!/\/image$/.test(link.getAttribute('Type') ?? '') || link.getAttribute('TargetMode') === 'External') continue;
            const target = `word/${link.getAttribute('Target')}`;
            if (used.has(link.getAttribute('Id') ?? '')) kept.add(target);
          }
          const elsewhere = (await Promise.all(Object.keys(zip.files).filter((name) => /^word\/_rels\/(?!document).*\.rels$/.test(name)).map((name) => zip.file(name)!.async('string')))).join();
          for (const link of childrenOf(links.documentElement)) {
            const target = `word/${link.getAttribute('Target')}`;
            if (!/\/image$/.test(link.getAttribute('Type') ?? '') || link.getAttribute('TargetMode') === 'External' || used.has(link.getAttribute('Id') ?? '')) continue;
            link.remove();
            if (!kept.has(target) && !elsewhere.includes(link.getAttribute('Target') ?? '')) zip.remove(target);
          }
          writeXml(zip, 'word/_rels/document.xml.rels', links);
        }
        writeXml(zip, 'word/document.xml', document);
        const name = outputDocxName(file.name, `${options.filename ?? file.name.replace(/\.docx$/i, '')}-${index + 1}`);
        outputs.push(asOutput(name, await saveDocx(zip), DOCX_TYPE));
      }
      return success(sourceOf(file), outputs[0], [], { outputs, outputCount: outputs.length, splitMode: options.mode ?? 'heading' });
    } catch (error) {
      return caught(sourceOf(file), 'DOCX_SPLIT_FAILED', error);
    }
  }
}

export const docxSplitProcessor = new DocxSplitProcessor();
export function registerDocxSplitProcessor(registry: DocumentRegistry): DocxSplitProcessor {
  if (!registry.getAll(docxSplitProcessor.type).includes(docxSplitProcessor)) registry.register(docxSplitProcessor);
  return docxSplitProcessor;
}
