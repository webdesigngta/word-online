export interface TextStyle {
  bold: boolean;
  italic: boolean;
  font: string;
  /** Six-digit hex, without the #. */
  color: string;
  /** Color behind the text when it is not the page's own, such as a highlight or a shaded cell. */
  shade?: string;
  link?: string;
  script?: 'super' | 'sub';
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
  /** Baseline of the last line. */
  bottom: number;
  left: number;
  runs: TextRunData[];
  size: number;
  heading: 0 | 1 | 2 | 3;
  bullet: boolean;
  centered: boolean;
}

export interface TableBlock {
  kind: 'table';
  top: number;
  bottom: number;
  rows: TextRunData[][][];
  /** Column widths in points. */
  widths: number[];
  /** Columns whose text lines up on the right, such as prices. */
  right: boolean[];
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

const sameLook = (a: TextRunData, b: TextRunData) => a.bold === b.bold && a.italic === b.italic && a.font === b.font && a.color === b.color && a.shade === b.shade && a.link === b.link && a.script === b.script && Math.abs(a.size - b.size) < 0.6;

function appendRun(runs: TextRunData[], item: TextRunData, separator = '') {
  const last = runs[runs.length - 1];
  if (last && sameLook(last, item)) {
    last.text += separator + item.text;
  } else {
    if (last) last.text += separator;
    const { text, bold, italic, font, size, color, shade, link, script } = item;
    runs.push({ text, bold, italic, font, size, color, shade, link, script });
  }
}

function buildLine(items: readonly PositionedText[]): Line {
  const ordered = [...items].sort((a, b) => a.x - b.x);
  const size = Math.max(...ordered.map((item) => item.size));
  const baseline = ordered.find((item) => item.size === size)!.y;
  const segments: Segment[] = [];
  for (const placed of ordered) {
    const rise = (placed.y - baseline) / size;
    const small = placed.size < size * 0.8 && ordered.some((item) => item.size > placed.size * 1.25 && Math.abs(item.x + item.width - placed.x) < size);
    // Raised and lowered figures keep the size of the words next to them, as Word expects.
    const item: PositionedText = small && rise > 0.12 && placed.size < 16 ? { ...placed, script: 'super', size: placed.size / 0.58 } : small && rise < -0.05 && placed.size < 16 ? { ...placed, script: 'sub', size: placed.size / 0.58 } : placed;
    const segment = segments[segments.length - 1];
    const gap = segment ? item.x - segment.right : 0;
    if (!segment || gap > size) {
      segments.push({ runs: [{ ...item, text: item.text.trimStart() }], left: item.x, right: item.x + item.width });
      continue;
    }
    const current = textOf(segment.runs);
    const needsSpace = gap > Math.min(item.size, segment.runs[segment.runs.length - 1].size) * 0.12 && !/\s$/.test(current) && !/^\s/.test(item.text);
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

  return { segments, y: baseline, size, left: segments[0].left, right: segments[segments.length - 1].right, bullet, numbered };
}

function buildLines(items: readonly PositionedText[]): Line[] {
  const groups: PositionedText[][] = [];
  for (const item of items) {
    const current = groups[groups.length - 1];
    const previous = current?.[current.length - 1];
    if (previous && Math.abs(previous.y - item.y) <= Math.max(previous.size, item.size) * 0.45) {
      current.push(item);
      continue;
    }
    // A table is often stored cell by cell, so a cell can belong to a row that was started a few lines back.
    const row = previous && item.y > previous.y && item.y - previous.y < item.size * 10
      ? groups.slice(-8).find((group) => Math.abs(group[0].y - item.y) <= item.size * 0.45 && group.every((other) => other.x + other.width <= item.x + 1))
      : undefined;
    if (row) row.push(item);
    else groups.push([item]);
  }
  return groups.map(buildLine);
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

function readTable(lines: readonly Line[], start: number): { rows: TextRunData[][][]; end: number; columns: { left: number; right: number; toRight: boolean }[] } | null {
  const first = lines[start];
  if (first.segments.length < 2 || first.bullet) return null;
  const columns = first.segments.map(({ left, right }) => ({ left, right }));
  const rows: TextRunData[][][] = [];
  const spans: { left: number; right: number }[][] = columns.map(() => []);
  let end = start;
  for (; end < lines.length; end += 1) {
    const line = lines[end];
    const previous = lines[end - 1];
    if (line.bullet) break;
    if (line.segments.length < 2) {
      // The second line of a cell sits close under the first one, inside the same column.
      const [segment] = line.segments;
      const column = columns.findIndex((item, index) => segment.left >= item.left - 3 && segment.right <= (columns[index + 1]?.left ?? Infinity));
      const above = rows[rows.length - 1]?.[column];
      if (!above?.length || previous.y - line.y <= 0 || previous.y - line.y > line.size * 1.5) break;
      segment.runs.forEach((run, index) => appendRun(above, run, index ? '' : ' '));
      columns[column].right = Math.max(columns[column].right, segment.right);
      continue;
    }
    if (end > start && (previous.y - line.y <= 0 || previous.y - line.y > line.size * 4)) break;
    const matches = matchColumns(line, columns);
    if (!matches) break;
    const row: TextRunData[][] = columns.map(() => []);
    matches.forEach((column, index) => {
      const segment = line.segments[index];
      row[column] = segment.runs;
      spans[column].push({ left: segment.left, right: segment.right });
      columns[column].left = Math.min(columns[column].left, segment.left);
      columns[column].right = Math.max(columns[column].right, segment.right);
    });
    rows.push(row);
  }
  if (rows.length < 2) return null;
  // Long cells on every row usually mean side-by-side columns of prose.
  const cells = rows.flat().filter((cell) => cell.length);
  if (cells.reduce((total, cell) => total + textOf(cell).length, 0) / cells.length > 60) return null;
  const spread = (values: number[]) => Math.max(...values) - Math.min(...values);
  return {
    rows,
    end,
    columns: columns.map((column, index) => ({
      ...column,
      toRight: spans[index].length > 1 && spread(spans[index].map((span) => span.right)) < 1.5 && spread(spans[index].map((span) => span.left)) > 3,
    })),
  };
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
      // Column edges sit in the space between two columns, so every cell has room for its text and margins.
      const edges = table.columns.map((column, position) => {
        const previous = table.columns[position - 1];
        return previous ? Math.max(previous.right + (column.left - previous.right) / 2, column.left - 12) : column.left - 6;
      }).concat(Math.max(textRight, table.columns[table.columns.length - 1].right) + 6);
      blocks.push({ kind: 'table', top: line.y + line.size, bottom: lines[table.end - 1].y, rows: table.rows, widths: table.columns.map((_, column) => edges[column + 1] - edges[column]), right: table.columns.map((column) => column.toRight) });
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
      paragraph.bottom = line.y;
    } else {
      const rank = headings.indexOf(Math.round(line.size));
      const isHeading = rank >= 0 && line.size >= bodySize * 1.15 && textOf(runs).length <= 150 && !line.bullet;
      paragraph = {
        kind: 'paragraph',
        top: line.y + line.size,
        bottom: line.y,
        left: line.left,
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

export interface RepeatedText {
  /** Text at the top and bottom of the pages. A number that follows the page count is marked as "page". */
  header: (TextRunData | 'page' | '\t')[][];
  footer: (TextRunData | 'page' | '\t')[][];
}

/** Finds lines that repeat at the top or bottom of most pages and takes them out of the page text. */
export function takeRepeatedText(pages: readonly { items: PositionedText[]; height: number }[]): RepeatedText {
  const result: RepeatedText = { header: [], footer: [] };
  if (pages.length < 2) return result;
  const seen = new Map<string, { page: number; items: PositionedText[]; line: Line; place: 'header' | 'footer' }[]>();
  pages.forEach((page, index) => {
    const rows = new Map<number, PositionedText[]>();
    page.items.filter((item) => item.y > page.height * 0.91 || item.y < page.height * 0.09).forEach((item) => {
      const y = [...rows.keys()].find((value) => Math.abs(value - item.y) < 3) ?? item.y;
      rows.set(y, [...(rows.get(y) ?? []), item]);
    });
    rows.forEach((items, y) => {
      const line = buildLine(items);
      const text = line.segments.map((segment) => textOf(segment.runs).trim()).join('|').replace(/\d+/g, '#');
      const place = y > page.height / 2 ? 'header' : 'footer';
      const key = `${place} ${Math.round((place === 'header' ? page.height - y : y) / 4)} ${text}`;
      seen.set(key, [...(seen.get(key) ?? []), { page: index, items, line, place }]);
    });
  });
  const found = [...seen.values()].filter((matches) => new Set(matches.map((match) => match.page)).size >= Math.max(2, pages.length * 0.6));
  found.sort((a, b) => b[0].line.y - a[0].line.y).forEach((matches) => {
    const [first, second] = matches;
    const numbers = (line: Line) => textOf(lineRuns(line)).match(/\d+/g) ?? [];
    const next = numbers(second.line);
    let position = -1;
    const counts = numbers(first.line).map((value, index) => Number(next[index]) - Number(value) === second.page - first.page && Number(value) === first.page + 1);
    const parts: (TextRunData | 'page' | '\t')[] = [];
    first.line.segments.forEach((segment, index) => {
      if (index) parts.push('\t');
      segment.runs.forEach((run) => run.text.split(/(\d+)/).forEach((text) => {
        if (!text) return;
        if (/^\d+$/.test(text) && counts[(position += 1)]) parts.push('page');
        else parts.push({ ...run, text });
      }));
    });
    result[first.place].push(parts);
    matches.forEach(({ page, items }) => { pages[page].items = pages[page].items.filter((item) => !items.includes(item)); });
  });
  return result;
}
