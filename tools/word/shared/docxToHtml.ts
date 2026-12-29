import { readFormatting } from './docxFormatting';

const ALIGNMENTS = ['center', 'right', 'both'];
const NAMED = [['Title', 'h1'], ['Subtitle', 'h2'], ...Array.from({ length: 6 }, (_, index) => [`heading ${index + 1}`, `h${index + 1}`])];

const STYLE_MAP = [
  "p[style-name='Title'] => h1:fresh",
  "p[style-name='Subtitle'] => h2:fresh",
  "p[style-name='Quote'] => blockquote > p:fresh",
  "p[style-name='Intense Quote'] => blockquote > p:fresh",
  'u => u',
  'strike => s',
  'highlight => mark',
  ...ALIGNMENTS.flatMap((side) => [
    `p[style-name='doc321 ${side}'] => p.doc321-${side}:fresh`,
    ...NAMED.map(([name, tag]) => `p[style-name='doc321 ${name} ${side}'] => ${tag}.doc321-${side}:fresh`),
  ]),
];

/** The size of each picture as it is shown in Word, in the order they appear. */
async function pictureWidths(data: ArrayBuffer): Promise<number[]> {
  const zip = await (await import('jszip')).default.loadAsync(data);
  const xml = await zip.file('word/document.xml')?.async('string');
  if (!xml) return [];
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  return Array.from(document.getElementsByTagNameNS('*', 'blip')).map((picture) => {
    let holder: Element | null = picture;
    while (holder && !/^(?:inline|anchor)$/.test(holder.localName)) holder = holder.parentElement;
    const extent = holder && Array.from(holder.children).find((item) => item.localName === 'extent');
    return Math.round(Number(extent?.getAttribute('cx') ?? 0) / 9525);
  });
}

interface MammothParagraph {
  type: string;
  alignment?: string | null;
  styleName?: string | null;
  numbering?: unknown;
  children?: MammothParagraph[];
}

export interface DocxHtml {
  html: string;
  messages: { type: string; message: string }[];
  /** Words at the top and bottom of each page. Only read for editing. */
  header: string;
  footer: string;
}

/**
 * Reads a Word document as clean HTML, keeping titles, alignment, colors, shading and the size of pictures.
 * For editing, the font, size and spacing of every paragraph is written out as well.
 */
export async function docxToHtml(data: ArrayBuffer, { forEditing = false } = {}): Promise<DocxHtml> {
  const mammoth = await import('mammoth');
  const zip = await (await import('jszip')).default.loadAsync(data);
  const look = await readFormatting(zip, forEditing).catch(() => null);
  const source = look ? await zip.generateAsync({ type: 'arraybuffer' }) : data;
  const align = (element: MammothParagraph): MammothParagraph => {
    const children = element.children?.map(align);
    const next = children ? { ...element, children } : element;
    if (element.type !== 'paragraph' || element.numbering || !ALIGNMENTS.includes(element.alignment ?? '')) return next;
    const known = NAMED.find(([name]) => name.toLowerCase() === element.styleName?.toLowerCase());
    if (element.styleName && !known && !/^(?:normal|body text|caption|no spacing)$/i.test(element.styleName)) return next;
    return { ...next, styleName: known ? `doc321 ${known[0]} ${element.alignment}` : `doc321 ${element.alignment}` };
  };
  const options = { styleMap: [...(look?.styleMap ?? []), "br[type='page'] => hr.doc321-page:fresh", ...STYLE_MAP], transformDocument: align } as unknown as Parameters<typeof mammoth.convertToHtml>[1];
  const [converted, widths] = await Promise.all([mammoth.convertToHtml({ arrayBuffer: source }, options), pictureWidths(data).catch(() => [])]);
  const root = new DOMParser().parseFromString(converted.value, 'text/html').body;
  const pictures = Array.from(root.querySelectorAll('img'));
  if (pictures.length === widths.length) pictures.forEach((picture, index) => { if (widths[index] > 0) picture.setAttribute('width', String(widths[index])); });
  ALIGNMENTS.forEach((side) => root.querySelectorAll<HTMLElement>(`.doc321-${side}`).forEach((element) => {
    element.removeAttribute('class');
    element.style.textAlign = side === 'both' ? 'justify' : side;
  }));
  look?.runs.forEach((css, index) => root.querySelectorAll<HTMLElement>(`.doc321-look-${index}`).forEach((element) => {
    element.removeAttribute('class');
    element.style.cssText = css;
  }));
  const cells = Array.from(root.querySelectorAll<HTMLElement>('td,th'));
  const tables = Array.from(root.querySelectorAll('table'));
  if (look && cells.length === look.cells.length) cells.forEach((cell, index) => {
    const { fill, valign } = look.cells[index];
    if (fill) cell.style.backgroundColor = `#${fill}`;
    if (valign === 'center' || valign === 'bottom') cell.style.verticalAlign = valign === 'center' ? 'middle' : valign;
  });
  if (look && tables.length === look.tables.length) tables.forEach((table, index) => {
    const { columns, borderless } = look.tables[index];
    const total = columns.reduce((sum, width) => sum + width, 0);
    if (total > 0) {
      const group = root.ownerDocument.createElement('colgroup');
      columns.forEach((width) => { const column = root.ownerDocument.createElement('col'); column.style.width = `${Math.round((width / total) * 1000) / 10}%`; group.append(column); });
      table.prepend(group);
    }
    if (borderless) cells.filter((cell) => cell.closest('table') === table).forEach((cell) => { cell.style.border = 'none'; });
  });
  root.querySelectorAll<HTMLElement>('a[id^="doc321p"]').forEach((mark) => {
    const block = mark.closest<HTMLElement>('p,li,h1,h2,h3,h4,h5,h6');
    const css = look?.paragraphs[Number(mark.id.slice(7))];
    mark.remove();
    if (!block) return;
    if (css) block.style.cssText = `${css};${block.style.cssText}`;
    if (!block.textContent && !block.querySelector('img,hr,br')) block.append(root.ownerDocument.createElement('br'));
  });
  // A page break sits inside a paragraph in Word. Here it belongs to the paragraph that starts the new page.
  root.querySelectorAll<HTMLElement>('hr.doc321-page').forEach((mark) => {
    let block: HTMLElement = mark;
    while (block.parentElement && block.parentElement !== root) block = block.parentElement;
    const inside = block !== mark;
    const tail = root.ownerDocument.createRange();
    tail.setStartAfter(mark);
    tail.setEnd(block, block.childNodes.length);
    const rest = inside && !block.matches('table,ul,ol') ? tail.extractContents() : null;
    let next = block.nextElementSibling as HTMLElement | null;
    if (rest?.textContent?.trim() || rest?.querySelector?.('img')) {
      next = block.cloneNode(false) as HTMLElement;
      next.append(rest!);
      block.after(next);
    }
    mark.remove();
    if (inside && !block.textContent?.trim() && !block.querySelector('img,table')) block.remove();
    if (next) next.style.breakBefore = 'page';
  });
  // Empty link targets are Word bookmarks, which only add clutter.
  root.querySelectorAll('a[id]:not([href])').forEach((anchor) => { if (!anchor.textContent) anchor.remove(); });
  return { html: root.innerHTML, messages: converted.messages, header: look?.header ?? '', footer: look?.footer ?? '' };
}

/** Wraps page content so it opens correctly in a browser, with the right letters and readable tables. */
export function completeHtml(html: string, title: string): string {
  const safe = title.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safe}</title>
<style>
body{max-width:760px;margin:40px auto;padding:0 20px;font:16px/1.6 Calibri,Carlito,Arial,sans-serif;color:#1f1f1f}
img{max-width:100%;height:auto}
table{border-collapse:collapse;margin:16px 0}
td,th{border:1px solid #bfbfbf;padding:6px 10px;text-align:left;vertical-align:top}
td p,th p{margin:0}
</style>
</head>
<body>
${html}
</body>
</html>
`;
}
