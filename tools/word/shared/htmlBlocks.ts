/** Text styles that every document format on the site can store. */
export interface InlineStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  raised?: 'super' | 'sub';
  /** Six hex digits, without the leading #. */
  color?: string;
  background?: string;
  /** In points. */
  size?: number;
  font?: string;
  link?: string;
}

export interface TextPiece extends InlineStyle {
  kind: 'text';
  text: string;
}

export interface PicturePiece {
  kind: 'picture';
  data: Uint8Array;
  type: 'png' | 'jpg' | 'gif';
  /** In CSS pixels, already fitted to the page. */
  width: number;
  height: number;
  alt: string;
}

export type Piece = TextPiece | { kind: 'break' } | PicturePiece;
export type Alignment = 'left' | 'center' | 'right' | 'justify';

export interface Paragraph {
  kind: 'paragraph';
  pieces: Piece[];
  heading?: number;
  align?: Alignment;
  code?: boolean;
  quote?: boolean;
  /** `id` is shared by the items of one list, so numbering starts again in the next list. */
  /** In points. */
  before?: number;
  after?: number;
  indent?: number;
  firstLine?: number;
  /** Line height as a multiple of the text size. */
  line?: number;
  background?: string;
  list?: { ordered: boolean; level: number; id: number };
}

export interface TableCell {
  blocks: Block[];
  columns: number;
  rows: number;
  header: boolean;
  background?: string;
  middle?: boolean;
}

export interface Table {
  kind: 'table';
  rows: TableCell[][];
  columns: number;
  /** How much of the table each column takes, adding up to 1. */
  widths?: number[];
  borderless?: boolean;
}

export type Block = Paragraph | Table | { kind: 'line' } | { kind: 'page-break' };

/** The text area of a letter page with one inch margins, in CSS pixels. */
export const PAGE_WIDTH = 624;
const BLOCKS = /^(?:address|article|aside|blockquote|body|center|dd|details|div|dl|dt|fieldset|figcaption|figure|footer|form|h[1-6]|header|hr|li|main|nav|ol|p|pre|section|summary|table|tbody|td|tfoot|th|thead|tr|ul)$/;
const SKIPPED = /^(?:script|style|template|title|head|meta|link|noscript|iframe|object|embed|video|audio|input|button|select|textarea)$/;

function hexColor(value: string): string | undefined {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (hex) return (hex[1].length === 3 ? hex[1].replace(/./g, '$&$&') : hex[1]).toUpperCase();
  const rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,/]+([\d.]+))?/i.exec(value);
  if (!rgb || (rgb[4] !== undefined && Number(rgb[4]) === 0)) return undefined;
  return [rgb[1], rgb[2], rgb[3]].map((part) => Math.min(255, Number(part)).toString(16).padStart(2, '0')).join('').toUpperCase();
}

function points(value: string): number | undefined {
  const match = /^([\d.]+)(pt|px)$/i.exec(value.trim());
  if (!match) return undefined;
  const size = Number(match[1]) * (match[2].toLowerCase() === 'px' ? 0.75 : 1);
  return size >= 4 && size <= 200 ? Math.round(size * 2) / 2 : undefined;
}

function styleOf(element: HTMLElement, inherited: InlineStyle): InlineStyle {
  const style: InlineStyle = { ...inherited };
  const tag = element.tagName.toLowerCase();
  if (tag === 'b' || tag === 'strong' || tag === 'th') style.bold = true;
  if (tag === 'i' || tag === 'em' || tag === 'cite') style.italic = true;
  if (tag === 'u' || tag === 'ins') style.underline = true;
  if (tag === 's' || tag === 'del' || tag === 'strike') style.strike = true;
  if (tag === 'sup') style.raised = 'super';
  if (tag === 'sub') style.raised = 'sub';
  if (tag === 'code' || tag === 'pre' || tag === 'kbd') style.font = 'Courier New';
  if (tag === 'mark') style.background = 'FFFF00';
  if (tag === 'a') {
    const link = element.getAttribute('href')?.trim() ?? '';
    if (/^(?:https?:|mailto:|tel:)/i.test(link)) style.link = link;
  }
  const css = element.style;
  if (css.fontWeight) style.bold = css.fontWeight === 'bold' || Number(css.fontWeight) >= 600;
  if (css.fontStyle) style.italic = css.fontStyle === 'italic' || css.fontStyle === 'oblique';
  const line = css.textDecorationLine || css.textDecoration;
  if (/underline/.test(line)) style.underline = true;
  if (/line-through/.test(line)) style.strike = true;
  if (css.verticalAlign === 'super') style.raised = 'super';
  if (css.verticalAlign === 'sub') style.raised = 'sub';
  style.color = hexColor(css.color || element.getAttribute('color') || '') ?? style.color;
  if (!BLOCKS.test(tag)) style.background = hexColor(css.backgroundColor) ?? style.background;
  style.size = points(css.fontSize) ?? style.size;
  const font = (css.fontFamily || element.getAttribute('face') || '').split(',')[0].replace(/["']/g, '').trim();
  if (font && !/^(?:serif|sans-serif|monospace|system-ui|inherit|initial)$/i.test(font)) style.font = font;
  return style;
}

function spacingOf(element: HTMLElement): Pick<Paragraph, 'before' | 'after' | 'indent' | 'firstLine' | 'line' | 'background'> {
  const css = element.style;
  const size = (value: string) => {
    const match = /^(-?[\d.]+)(pt|px)$/.exec(value);
    return match ? Number(match[1]) * (match[2] === 'px' ? 0.75 : 1) : undefined;
  };
  const line = /^[\d.]+$/.test(css.lineHeight) ? Number(css.lineHeight) : /%$/.test(css.lineHeight) ? parseFloat(css.lineHeight) / 100 : 0;
  const found = {
    before: size(css.marginTop), after: size(css.marginBottom), indent: size(css.marginLeft) || undefined, firstLine: size(css.textIndent) || undefined,
    line: line > 0.5 && line < 6 ? line : undefined, background: hexColor(css.backgroundColor),
  };
  return Object.fromEntries(Object.entries(found).filter(([, value]) => value !== undefined));
}

async function readPicture(element: HTMLImageElement): Promise<PicturePiece | null> {
  const source = element.getAttribute('src') ?? '';
  const match = /^data:image\/(png|jpe?g|gif|webp|bmp|svg\+xml)[^,]*,/i.exec(source);
  if (!match) return null;
  const image = new Image();
  image.src = source;
  try {
    await image.decode();
  } catch {
    return null;
  }
  const naturalWidth = image.naturalWidth || 300;
  const naturalHeight = image.naturalHeight || 200;
  const asked = (side: 'width' | 'height') => parseFloat(/px$/.test(element.style[side]) ? element.style[side] : element.getAttribute(side) ?? '') || 0;
  let width = asked('width') || (asked('height') ? (asked('height') * naturalWidth) / naturalHeight : naturalWidth);
  let height = asked('width') && asked('height') ? asked('height') : (width * naturalHeight) / naturalWidth;
  const fit = Math.min(1, PAGE_WIDTH / width, 820 / height);
  width = Math.max(1, Math.round(width * fit));
  height = Math.max(1, Math.round(height * fit));
  const kind = match[1].toLowerCase();
  let type: PicturePiece['type'] = kind === 'png' ? 'png' : kind === 'gif' ? 'gif' : 'jpg';
  let blob: Blob | null;
  if (/png|gif|jpe?g/.test(kind) && /;base64,/i.test(source)) blob = await (await fetch(source)).blob();
  else {
    // Older versions of Word cannot open WebP and SVG pictures.
    const canvas = document.createElement('canvas');
    canvas.width = naturalWidth;
    canvas.height = naturalHeight;
    canvas.getContext('2d')?.drawImage(image, 0, 0);
    blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    type = 'png';
  }
  return blob && { kind: 'picture', data: new Uint8Array(await blob.arrayBuffer()), type, width, height, alt: element.alt };
}

/** Removes the spaces that a browser would not show, and says whether anything is left. */
function tidy(pieces: Piece[]): Piece[] {
  const result: Piece[] = [];
  for (const piece of pieces) {
    if (piece.kind !== 'text') {
      result.push(piece);
      continue;
    }
    const previous = result[result.length - 1];
    const afterSpace = !previous || previous.kind === 'break' || (previous.kind === 'text' && previous.text.endsWith(' '));
    const text = afterSpace ? piece.text.replace(/^ +/, '') : piece.text;
    if (text) result.push({ ...piece, text });
  }
  const last = result[result.length - 1];
  if (last?.kind === 'text') last.text = last.text.replace(/ +$/, '');
  while (result.length && result[result.length - 1].kind === 'break') result.pop();
  return result.filter((piece) => piece.kind !== 'text' || piece.text);
}

/** Reads HTML into a simple list of paragraphs, lists, tables and pictures. */
export async function htmlToBlocks(html: string): Promise<Block[]> {
  const root = new DOMParser().parseFromString(html, 'text/html').body;
  let lists = 0;

  type Context = Pick<Paragraph, 'heading' | 'align' | 'code' | 'quote' | 'list' | 'before' | 'after' | 'indent' | 'firstLine' | 'line' | 'background'>;

  const readBlocks = async (parent: HTMLElement, context: Context, inherited: InlineStyle): Promise<Block[]> => {
    const blocks: Block[] = [];
    let pieces: Piece[] = [];
    let itemStarted = false;
    const flush = () => {
      const ready = context.code ? pieces : tidy(pieces);
      pieces = [];
      if (!ready.length) return;
      // Only the first paragraph of a list item gets a bullet or number.
      blocks.push({ kind: 'paragraph', ...context, pieces: ready, list: itemStarted ? undefined : context.list });
      if (context.list) itemStarted = true;
    };

    const readNode = async (node: Node, style: InlineStyle): Promise<void> => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent ?? '';
        if (context.code) {
          text.split('\n').forEach((line, index) => {
            if (index) pieces.push({ kind: 'break' });
            if (line) pieces.push({ kind: 'text', text: line, ...style });
          });
        } else {
          const value = text.replace(/[ \n\r\f]+/g, ' ');
          if (value) pieces.push({ kind: 'text', text: value, ...style });
        }
        return;
      }
      if (!(node instanceof HTMLElement) && !(node.nodeType === Node.ELEMENT_NODE)) return;
      const element = node as HTMLElement;
      const tag = element.tagName.toLowerCase();
      if (SKIPPED.test(tag)) return;
      if (tag === 'br') { pieces.push({ kind: 'break' }); return; }
      if (tag === 'img') {
        const picture = await readPicture(element as HTMLImageElement);
        if (picture) pieces.push(picture);
        return;
      }
      const next = styleOf(element, style);
      if (!BLOCKS.test(tag)) {
        for (const child of Array.from(element.childNodes)) await readNode(child, next);
        return;
      }
      flush();
      if (tag === 'hr') { blocks.push({ kind: 'line' }); return; }
      if (/^(?:page|always)$/.test(element.style.breakBefore || element.style.pageBreakBefore)) blocks.push({ kind: 'page-break' });
      if (tag === 'table') blocks.push(...await readTable(element, next));
      else if (tag === 'ul' || tag === 'ol') blocks.push(...await readList(element, next, context.list));
      else {
        const align = element.style.textAlign || element.getAttribute('align') || (tag === 'center' ? 'center' : '');
        const inner: Context = { ...context, list: context.list && !itemStarted ? context.list : undefined };
        if (/^(?:left|center|right|justify)$/.test(align)) inner.align = align as Alignment;
        const heading = /^h([1-6])$/.exec(tag);
        if (heading) inner.heading = Number(heading[1]);
        Object.assign(inner, spacingOf(element));
        if (tag === 'pre') inner.code = true;
        if (tag === 'blockquote') inner.quote = true;
        const found = await readBlocks(element, inner, next);
        if (context.list && found.length) itemStarted = true;
        blocks.push(...found);
      }
      if (/^(?:page|always)$/.test(element.style.breakAfter || element.style.pageBreakAfter)) blocks.push({ kind: 'page-break' });
    };

    for (const child of Array.from(parent.childNodes)) await readNode(child, inherited);
    flush();
    return blocks;
  };

  const readList = async (element: HTMLElement, style: InlineStyle, outer?: Paragraph['list']): Promise<Block[]> => {
    lists += 1;
    const list = { ordered: element.tagName === 'OL', level: outer ? Math.min(8, outer.level + 1) : 0, id: outer ? outer.id : lists };
    // Mixed lists inside each other need their own numbering.
    if (outer && outer.ordered !== list.ordered) list.id = lists;
    const blocks: Block[] = [];
    for (const item of Array.from(element.children) as HTMLElement[]) {
      if (/^(?:UL|OL)$/.test(item.tagName)) blocks.push(...await readList(item, style, list));
      else blocks.push(...await readBlocks(item, { list, ...spacingOf(item) }, styleOf(item, style)));
    }
    return blocks;
  };

  const readTable = async (element: HTMLElement, style: InlineStyle): Promise<Block[]> => {
    const caption = element.querySelector<HTMLElement>(':scope > caption');
    const rows: TableCell[][] = [];
    for (const row of Array.from(element.querySelectorAll<HTMLTableRowElement>(':scope > tr, :scope > thead > tr, :scope > tbody > tr, :scope > tfoot > tr'))) {
      const cells: TableCell[] = [];
      for (const cell of Array.from(row.children).filter((item): item is HTMLTableCellElement => /^T[DH]$/.test(item.tagName))) {
        const header = cell.tagName === 'TH';
        const align = cell.style.textAlign || cell.getAttribute('align') || '';
        cells.push({
          header,
          background: hexColor(cell.style.backgroundColor || cell.getAttribute('bgcolor') || ''),
          middle: cell.style.verticalAlign === 'middle',
          columns: Math.max(1, Math.min(60, cell.colSpan || 1)),
          rows: Math.max(1, Math.min(1000, cell.rowSpan || 1)),
          blocks: await readBlocks(cell, /^(?:left|center|right|justify)$/.test(align) ? { align: align as Alignment } : {}, styleOf(cell, style)),
        });
      }
      if (cells.length) rows.push(cells);
    }
    const before = caption ? await readBlocks(caption, {}, style) : [];
    if (!rows.length) return before;
    const columns = Math.max(...rows.map((row) => row.reduce((sum, cell) => sum + cell.columns, 0)));
    const parts = Array.from(element.querySelectorAll<HTMLElement>(':scope > colgroup > col')).map((column) => (/%$/.test(column.style.width) ? parseFloat(column.style.width) : 0));
    const total = parts.reduce((sum, part) => sum + part, 0);
    const widths = parts.length === columns && parts.every((part) => part > 0) ? parts.map((part) => part / total) : undefined;
    const first = element.querySelector<HTMLElement>('td,th');
    return [...before, { kind: 'table', rows, columns, widths, borderless: first?.style.borderStyle === 'none' || undefined }];
  };

  return readBlocks(root, {}, {});
}

export function plainText(blocks: readonly Block[]): string {
  return blocks.map((block) => {
    if (block.kind === 'paragraph') return block.pieces.map((piece) => (piece.kind === 'text' ? piece.text : piece.kind === 'break' ? '\n' : '')).join('');
    if (block.kind === 'table') return block.rows.map((row) => row.map((cell) => plainText(cell.blocks)).join('\t')).join('\n');
    return '';
  }).join('\n');
}
