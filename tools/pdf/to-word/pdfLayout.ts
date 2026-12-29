export interface TextStyle {
  bold: boolean;
  italic: boolean;
  font: string;
}

export interface TextRunData extends TextStyle {
  text: string;
  size: number;
}

export interface PositionedText extends TextRunData {
  x: number;
  y: number;
  width: number;
}

export interface ImageBlock {
  kind: 'image';
  x: number;
  /** Top edge, measured up from the bottom of the page like every PDF position. */
  top: number;
  width: number;
  height: number;
  png: Uint8Array;
}

export interface ParagraphBlock {
  kind: 'paragraph';
  top: number;
  runs: TextRunData[];
  size: number;
  heading: 0 | 1 | 2 | 3;
  bullet: boolean;
  centered: boolean;
}

export interface TableBlock {
  kind: 'table';
  top: number;
  rows: TextRunData[][][];
}

export type PageBlock = ParagraphBlock | TableBlock | ImageBlock;

interface Segment {
  runs: TextRunData[];
  left: number;
  right: number;
}

interface Line {
  segments: Segment[];
  y: number;
  size: number;
  left: number;
  right: number;
  bullet: boolean;
  numbered: boolean;
}

const BULLET = /^[\u2022\u25cf\u25aa\u25e6\u2023\u2043\u00b7\uf0b7\uf0a7o\u2013-]$/;
const BULLET_PREFIX = /^[\u2022\u25cf\u25aa\u25e6\u2023\u00b7\uf0b7\uf0a7]\s*/;
const NUMBER = /^(?:\d{1,3}|[a-zA-Z]|[ivx]{1,5})[.)]$/;

const textOf = (runs: readonly TextRunData[]) => runs.map((run) => run.text).join('');

function appendRun(runs: TextRunData[], item: TextRunData, separator = '') {
  const last = runs[runs.length - 1];
  if (last && last.bold === item.bold && last.italic === item.italic && last.font === item.font && Math.abs(last.size - item.size) < 0.6) {
    last.text += separator + item.text;
  } else {
    if (last) last.text += separator;
    runs.push({ text: item.text, bold: item.bold, italic: item.italic, font: item.font, size: item.size });
  }
}

function buildLine(items: readonly PositionedText[]): Line {
  const ordered = [...items].sort((a, b) => a.x - b.x);
  const size = Math.max(...ordered.map((item) => item.size));
  const segments: Segment[] = [];
  for (const item of ordered) {
    const segment = segments[segments.length - 1];
    const gap = segment ? item.x - segment.right : 0;
    if (!segment || gap > size) {
      segments.push({ runs: [{ ...item, text: item.text.trimStart() }], left: item.x, right: item.x + item.width });
      continue;
    }
    const current = textOf(segment.runs);
    const needsSpace = gap > size * 0.15 && !/\s$/.test(current) && !/^\s/.test(item.text);
    appendRun(segment.runs, item, needsSpace ? ' ' : '');
    segment.right = Math.max(segment.right, item.x + item.width);
  }

  let bullet = false;
  let numbered = false;
  const first = textOf(segments[0].runs).trim();
  if (segments.length > 1 && (BULLET.test(first) || NUMBER.test(first)) && segments[1].left - segments[0].right < size * 5) {
    // The marker and its text are one list item, not two table cells.
    const [marker, content] = segments;
    bullet = BULLET.test(first);
    numbered = !bullet;
    if (numbered) content.runs.unshift({ ...marker.runs[0], text: `${first} ` });
    segments.splice(0, 2, { ...content, right: content.right });
  } else if (BULLET_PREFIX.test(first) && first.length > 1) {
    bullet = true;
    segments[0].runs[0].text = segments[0].runs[0].text.replace(BULLET_PREFIX, '');
    if (!segments[0].runs[0].text && segments[0].runs.length > 1) segments[0].runs.shift();
  } else if (/^\d{1,3}[.)]\s/.test(first)) numbered = true;

  return { segments, y: ordered[0].y, size, left: segments[0].left, right: segments[segments.length - 1].right, bullet, numbered };
}

function buildLines(items: readonly PositionedText[]): Line[] {
  const lines: Line[] = [];
  let current: PositionedText[] = [];
  for (const item of items) {
    const previous = current[current.length - 1];
    if (previous && Math.abs(previous.y - item.y) > Math.max(previous.size, item.size) * 0.45) {
      lines.push(buildLine(current));
      current = [];
    }
    current.push(item);
  }
  if (current.length) lines.push(buildLine(current));
  return lines;
}

function mostCommon(weights: ReadonlyMap<number, number>, fallback: number): number {
  let best = fallback;
  let bestWeight = 0;
  weights.forEach((weight, value) => {
    if (weight > bestWeight) [best, bestWeight] = [value, weight];
  });
  return best;
}

/** The size used by most characters, which headings are compared with. */
export function bodyTextSize(pages: ReadonlyArray<readonly PositionedText[]>): number {
  const weights = new Map<number, number>();
  pages.forEach((page) => page.forEach((item) => {
    const size = Math.round(item.size * 2) / 2;
    weights.set(size, (weights.get(size) ?? 0) + item.text.length);
  }));
  return mostCommon(weights, 11);
}

/** Ranks sizes clearly larger than the body text as heading levels 1 to 3. */
export function headingSizes(pages: ReadonlyArray<readonly PositionedText[]>, bodySize: number): number[] {
  const sizes = new Set<number>();
  pages.forEach((page) => page.forEach((item) => {
    if (item.size >= bodySize * 1.15) sizes.add(Math.round(item.size));
  }));
  return Array.from(sizes).sort((a, b) => b - a);
}

/** Matches a line's segments to table columns, or returns null when it does not fit. */
function matchColumns(line: Line, columns: ReadonlyArray<{ left: number; right: number }>): number[] | null {
  const matches: number[] = [];
  for (const segment of line.segments) {
    const hits = columns.flatMap((column, index) => (segment.left < column.right && segment.right > column.left ? [index] : []));
    if (hits.length !== 1 || matches.includes(hits[0])) return null;
    matches.push(hits[0]);
  }
  return matches;
}

function readTable(lines: readonly Line[], start: number): { rows: TextRunData[][][]; end: number } | null {
  const first = lines[start];
  if (first.segments.length < 2 || first.bullet) return null;
  const columns = first.segments.map(({ left, right }) => ({ left, right }));
  const rows: TextRunData[][][] = [];
  let end = start;
  for (; end < lines.length; end += 1) {
    const line = lines[end];
    const previous = lines[end - 1];
    if (line.segments.length < 2 || line.bullet) break;
    if (end > start && (previous.y - line.y <= 0 || previous.y - line.y > line.size * 4)) break;
    const matches = matchColumns(line, columns);
    if (!matches) break;
    const row: TextRunData[][] = columns.map(() => []);
    matches.forEach((column, index) => {
      const segment = line.segments[index];
      row[column] = segment.runs;
      columns[column].left = Math.min(columns[column].left, segment.left);
      columns[column].right = Math.max(columns[column].right, segment.right);
    });
    rows.push(row);
  }
  if (rows.length < 2) return null;
  // Long cells on every row usually mean side-by-side columns of prose.
  const cells = rows.flat().filter((cell) => cell.length);
  if (cells.reduce((total, cell) => total + textOf(cell).length, 0) / cells.length > 60) return null;
  return { rows, end };
}

function typicalLeading(lines: readonly Line[]): number {
  const weights = new Map<number, number>();
  for (let index = 1; index < lines.length; index += 1) {
    const ratio = (lines[index - 1].y - lines[index].y) / lines[index].size;
    if (Math.abs(lines[index - 1].size - lines[index].size) < 0.6 && ratio >= 0.9 && ratio <= 2.3) {
      const rounded = Math.round(ratio * 20) / 20;
      weights.set(rounded, (weights.get(rounded) ?? 0) + 1);
    }
  }
  return mostCommon(weights, 1.2);
}

function lineRuns(line: Line): TextRunData[] {
  const runs: TextRunData[] = [];
  line.segments.forEach((segment, index) => segment.runs.forEach((run, runIndex) => appendRun(runs, run, index > 0 && runIndex === 0 ? '\t' : '')));
  return runs;
}

export function pageBlocks(items: readonly PositionedText[], images: readonly ImageBlock[], pageWidth: number, bodySize: number, headings: readonly number[]): PageBlock[] {
  const lines = buildLines(items);
  const leading = typicalLeading(lines);
  const textRight = Math.max(0, ...lines.map((line) => line.right));
  const textLeft = Math.min(pageWidth, ...lines.map((line) => line.left));
  const blocks: PageBlock[] = [];

  let paragraph: ParagraphBlock | null = null;
  let last: Line | null = null;
  let listItem = false;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const table = readTable(lines, index);
    if (table) {
      blocks.push({ kind: 'table', top: line.y + line.size, rows: table.rows });
      index = table.end - 1;
      paragraph = null;
      last = null;
      continue;
    }

    const runs = lineRuns(line);
    const centered = line.left > textLeft + 20 && Math.abs((line.left + line.right) / 2 - pageWidth / 2) < 4;
    const gap = last ? last.y - line.y : 0;
    const firstWord = textOf(runs).trimStart().split(/\s/)[0]?.length ?? 0;
    const lastWasFull = last !== null && last.right + firstWord * line.size * 0.5 + line.size > textRight - (textRight - textLeft) * 0.06;
    const continues = paragraph !== null && last !== null
      && !line.bullet && !line.numbered
      && Math.abs(last.size - line.size) < 0.6
      && gap > 0 && gap <= line.size * leading * 1.18
      && centered === paragraph.centered
      && (lastWasFull || centered)
      // Wrapped list items line up with the text after the marker.
      && line.left <= last.left + (listItem ? line.size * 4 : 2);

    if (continues && paragraph) {
      const tail = paragraph.runs[paragraph.runs.length - 1];
      const splitWord = /[a-z]-$/.test(tail.text) && /^[a-z]/.test(textOf(runs));
      if (splitWord) tail.text = tail.text.slice(0, -1);
      else tail.text = tail.text.trimEnd();
      runs.forEach((run, runIndex) => appendRun(paragraph!.runs, run, runIndex === 0 && !splitWord ? ' ' : ''));
    } else {
      const rank = headings.indexOf(Math.round(line.size));
      const isHeading = rank >= 0 && line.size >= bodySize * 1.15 && textOf(runs).length <= 150 && !line.bullet;
      paragraph = {
        kind: 'paragraph',
        top: line.y + line.size,
        runs,
        size: line.size,
        heading: isHeading ? (Math.min(rank + 1, 3) as 1 | 2 | 3) : 0,
        bullet: line.bullet,
        centered,
      };
      listItem = line.bullet || line.numbered;
      blocks.push(paragraph);
    }
    last = line;
  }

  // Text keeps its reading order. Each image goes before the first block that starts below it.
  [...images].sort((a, b) => b.top - a.top).forEach((image) => {
    const position = blocks.findIndex((block) => block.kind !== 'image' && block.top <= image.top - image.height / 2);
    blocks.splice(position < 0 ? blocks.length : position, 0, image);
  });
  return blocks;
}
