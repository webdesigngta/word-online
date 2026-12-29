import type { ZipArchive } from './docxPackage';

export const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
export const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
export const RELATIONSHIPS = 'http://schemas.openxmlformats.org/package/2006/relationships';
export const CONTENT_TYPES = 'http://schemas.openxmlformats.org/package/2006/content-types';
export const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export async function readXml(zip: ZipArchive, name: string): Promise<XMLDocument | null> {
  const xml = await zip.file(name)?.async('string');
  if (!xml) return null;
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  if (document.querySelector('parsererror')) throw new Error('This Word document is damaged. Try Repair DOCX first.');
  return document;
}

export function writeXml(zip: ZipArchive, name: string, document: XMLDocument) {
  const xml = new XMLSerializer().serializeToString(document);
  zip.file(name, xml.startsWith('<?xml') ? xml : `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n${xml}`);
}

export const childrenOf = (node: Element, name?: string) => Array.from(node.children).filter((item) => !name || item.localName === name);
export const childOf = (node: Element | undefined, name: string) => (node ? childrenOf(node, name)[0] : undefined);
export const wordValue = (node: Element | undefined, name = 'val') => node?.getAttributeNS(W, name) ?? '';
export const allNamed = (node: Document | Element, name: string, namespace = W) => Array.from(node.getElementsByTagNameNS(namespace, name));
export const saveDocx = (zip: ZipArchive) => zip.generateAsync({ type: 'blob', mimeType: DOCX_TYPE, compression: 'DEFLATE' });

export function documentBody(document: XMLDocument): Element {
  const body = allNamed(document, 'body')[0];
  if (!body) throw new Error('This file is not a complete Word document.');
  return body;
}

/** Heading level by style id. */
export function headingLevels(styles: XMLDocument | null): Map<string, number> {
  const levels = new Map<string, number>();
  if (!styles) return levels;
  for (const style of allNamed(styles, 'style')) {
    const level = /^heading ([1-9])$/i.exec(wordValue(childOf(style, 'name')))?.[1];
    if (level) levels.set(wordValue(style, 'styleId'), Number(level));
  }
  return levels;
}
