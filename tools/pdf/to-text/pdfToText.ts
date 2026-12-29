import { loadPdfJs } from '@/lib/pdfjs';

export type TextLayout = 'reading' | 'paragraphs' | 'columns';

export interface PdfTextResult {
  pages: string[];
  /** Page numbers that hold no text, which usually means they are scans. */
  emptyPages: number[];
}

interface Piece { text: string; x: number; y: number; width: number; size: number }
interface Line { text: string; x: number; right: number; y: number; size: number }

function joinPieces(pieces: readonly Piece[]): Line[] {
  const lines: Line[] = [];
  let line: Line | null = null;
  for (const piece of pieces) {
    const same: boolean = line !== null && Math.abs(line.y - piece.y) < Math.max(line.size, piece.size) * 0.5 && piece.x >= line.x - 1;
    if (!line || !same) {
      line = { text: piece.text, x: piece.x, right: piece.x + piece.width, y: piece.y, size: piece.size };
      lines.push(line);
      continue;
    }
    // The PDF engine reports a wide gap between table cells as one wide space.
    if (!piece.text.trim() && piece.width > piece.size * 2) {
      line.text = `${line.text.trimEnd()}    `;
      line.right = piece.x + piece.width;
      continue;
    }
    const gap = piece.x - line.right;
    const spaced = /\s$/.test(line.text) || /^\s/.test(piece.text);
    line.text += `${!spaced && gap > piece.size * 0.15 ? (gap > piece.size * 2 ? '    ' : ' ') : ''}${piece.text}`;
    line.right = Math.max(line.right, piece.x + piece.width);
    line.size = Math.max(line.size, piece.size);
  }
  return lines.filter((item) => item.text.trim());
}

function linesToText(lines: readonly Line[], paragraphs: boolean): string {
  let text = '';
  const breaks = (line: Line, previous: Line) => line.y < previous.y || line.y - previous.y > Math.max(line.size, previous.size) * 1.75;
  /** The right edge of the block each line sits in, so narrow columns join up too. */
  const edges: number[] = [];
  let start = 0;
  for (let index = 1; index <= lines.length; index += 1) {
    if (index < lines.length && !breaks(lines[index], lines[index - 1])) continue;
    const right = Math.max(...lines.slice(start, index).map((line) => line.right));
    while (start < index) { edges.push(right); start += 1; }
  }
  lines.forEach((line, index) => {
    const value = line.text.replace(/\s+$/, '');
    const previous = lines[index - 1];
    if (!previous) { text = value; return; }
    // A jump up means a new column. A large step down means a new block.
    if (breaks(line, previous)) { text += `\n\n${value}`; return; }
    const listItem = /^\s*(?:[•◦▪●–-]\s|\(?\d{1,3}[.)]\s)/.test(value);
    const wrapped = previous.right - previous.x > (edges[index] - previous.x) * 0.82;
    const table = / {4}\S/.test(value.trimStart()) || / {4}\S/.test(previous.text.trimStart());
    if (!paragraphs || !wrapped || listItem || table || Math.abs(line.size - previous.size) > 1) { text += `\n${value}`; return; }
    text = /\p{Ll}-$/u.test(text) && /^\p{Ll}/u.test(value) ? `${text.slice(0, -1)}${value}` : `${text} ${value.trimStart()}`;
  });
  return text;
}

/** Places words on a character grid, so tables and columns keep their shape in a fixed-width font. */
function gridText(pieces: readonly Piece[]): string {
  const visible = pieces.filter((piece) => piece.text.trim());
  const widths = visible.filter((piece) => piece.text.length > 2).map((piece) => piece.width / piece.text.length).sort((a, b) => a - b);
  const unit = Math.max(1, widths[Math.floor(widths.length / 2)] ?? 5);
  const left = Math.min(...visible.map((piece) => piece.x));
  const rows: Piece[][] = [];
  for (const piece of [...visible].sort((a, b) => a.y - b.y)) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(row[0].y - piece.y) < Math.min(row[0].size, piece.size) * 0.5) row.push(piece);
    else rows.push([piece]);
  }
  let previous: Piece[] | null = null;
  const out: string[] = [];
  for (const row of rows) {
    if (previous && row[0].y - previous[0].y > Math.max(row[0].size, previous[0].size) * 1.9) out.push('');
    let text = '';
    let end = 0;
    for (const piece of row.sort((a, b) => a.x - b.x)) {
      const column = Math.round((piece.x - left) / unit);
      const touching = text && piece.x - end < piece.size * 0.15;
      if (!touching) text = text.padEnd(Math.max(column, text ? text.trimEnd().length + 1 : 0));
      text += piece.text;
      end = piece.x + piece.width;
    }
    out.push(text.trimEnd());
    previous = row;
  }
  return out.join('\n');
}

export async function pdfToText(file: File, layout: TextLayout, onProgress?: (page: number, total: number) => void): Promise<PdfTextResult> {
  const pdfjs = await loadPdfJs();
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const pdf = await task.promise;
    const pages: string[] = [];
    const emptyPages: number[] = [];
    for (let number = 1; number <= pdf.numPages; number += 1) {
      onProgress?.(number, pdf.numPages);
      const page = await pdf.getPage(number);
      const view = page.getViewport({ scale: 1 });
      const { items } = await page.getTextContent();
      const pieces: Piece[] = [];
      for (const item of items) {
        if (!('str' in item) || !item.str) continue;
        const [, , c, d, x, y] = pdfjs.Util.transform(view.transform, item.transform) as number[];
        pieces.push({ text: item.str, x, y, width: item.width, size: Math.hypot(c, d) || 10 });
      }
      if (!pieces.some((piece) => piece.text.trim())) emptyPages.push(number);
      const text = !pieces.some((piece) => piece.text.trim()) ? '' : layout === 'columns' ? gridText(pieces) : linesToText(joinPieces(pieces), layout === 'paragraphs');
      pages.push(text.replace(/\u0000/g, '').replace(/\u00a0/g, ' ').normalize('NFC'));
      page.cleanup();
    }
    return { pages, emptyPages };
  } catch (error) {
    const name = error instanceof Error ? error.name : '';
    if (name === 'PasswordException') throw new Error('This PDF has a password. Remove it with Unlock PDF first, then try again.');
    if (name === 'InvalidPDFException') throw new Error('This file could not be read as a PDF. It may be damaged.');
    throw error;
  } finally {
    await task.destroy();
  }
}
