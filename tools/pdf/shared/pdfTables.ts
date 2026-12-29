import { cleanPdfText } from '@/tools/shared/pdfText';

export interface PdfTextItem { str?: string; transform?: number[]; width?: number; height?: number }
interface Cell { left: number; right: number; text: string }

/** Rebuilds rows and columns from the places where words sit on a PDF page. */
export function pageRows(items: readonly PdfTextItem[]): string[][] {
  const lines: { y: number; size: number; items: Cell[] }[] = [];
  items.forEach((item) => {
    const text = cleanPdfText(item.str ?? '').trim();
    if (!text || !item.transform) return;
    const [, , c, d, left, y] = item.transform;
    const size = Math.hypot(c, d) || item.height || 10;
    let line = lines.find((candidate) => Math.abs(candidate.y - y) <= Math.max(2, size * 0.35));
    if (!line) { line = { y, size, items: [] }; lines.push(line); }
    line.items.push({ left, right: left + (item.width ?? text.length * size * 0.5), text });
  });

  const rows = lines.sort((a, b) => b.y - a.y).map((line) => {
    const cells: Cell[] = [];
    line.items.sort((a, b) => a.left - b.left).forEach((item) => {
      const last = cells.at(-1);
      const gap = last ? item.left - last.right : Infinity;
      const afterBullet = last && /^(?:\u2022|\d{1,3}[.)])$/.test(last.text) && gap < line.size * 5;
      if (last && (gap < line.size * 1.3 || afterBullet)) {
        last.text += `${gap > line.size * 0.12 && !/\s$/.test(last.text) ? ' ' : ''}${item.text}`;
        last.right = Math.max(last.right, item.right);
      } else cells.push({ ...item });
    });
    return cells;
  });

  const output: string[][] = [];
  for (let start = 0; start < rows.length;) {
    if (rows[start].length < 2) {
      output.push([rows[start][0].text]);
      start += 1;
      continue;
    }
    let end = start;
    // One short line inside a table, such as a wrapped cell, does not end it.
    while (end < rows.length && (rows[end].length > 1 || (rows[end + 1]?.length > 1 && rows[end][0].right - rows[end][0].left < 180))) end += 1;
    const table = rows.slice(start, end);
    const columns: { left: number; right: number }[] = [];
    table.flat().sort((a, b) => (a.right - a.left) - (b.right - b.left)).forEach((cell) => {
      const under = columns.filter((column) => cell.left < column.right && cell.right > column.left);
      if (under.length > 1) return;
      if (under[0]) { under[0].left = Math.min(under[0].left, cell.left); under[0].right = Math.max(under[0].right, cell.right); } else columns.push({ left: cell.left, right: cell.right });
    });
    columns.sort((a, b) => a.left - b.left);
    table.forEach((cells) => {
      const row: string[] = columns.map(() => '');
      cells.forEach((cell) => {
        const index = Math.max(0, columns.findIndex((column) => cell.left < column.right && cell.right > column.left));
        row[index] = row[index] ? `${row[index]} ${cell.text}` : cell.text;
      });
      output.push(row);
    });
    start = end;
  }
  return output;
}

/** Turns "1,240", "$5,760.00" and "12%" into numbers that a spreadsheet can add up. Codes such as 00123 stay as text. */
export function cellValue(text: string): string | { t: 'n'; v: number; z: string } {
  const match = /^([-\u2212(]?)([$\u20ac\u00a3]?)(\d{1,3}(?:,\d{3})+|\d{1,12})(\.\d{1,6})?(%?)(\)?)$/.exec(text);
  if (!match || (match[1] === '(') !== (match[6] === ')') || /^0\d/.test(match[3])) return text;
  const [, sign, currency, whole, decimals = '', percent] = match;
  const value = Number(`${whole.replace(/,/g, '')}${decimals}`) * (sign ? -1 : 1);
  const places = decimals ? `.${'0'.repeat(decimals.length - 1)}` : '';
  return { t: 'n', v: percent ? value / 100 : value, z: `${currency ? `"${currency}"` : ''}${whole.includes(',') || currency ? '#,##0' : '0'}${places}${percent}` };
}
