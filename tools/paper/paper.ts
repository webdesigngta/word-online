export type PaperStyle = 'lined' | 'handwriting' | 'graph' | 'dots';
export type PaperSize = 'letter' | 'a4' | 'legal' | 'a5';

export interface PaperOptions {
  style: PaperStyle;
  /** Distance between lines, squares or dots in millimeters. */
  spacing: number;
  size: PaperSize;
  orientation: 'portrait' | 'landscape';
  color: string;
  marginLine: boolean;
  nameLine: boolean;
}

export type PaperMark =
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; color: string; width: number; dashed?: boolean }
  | { kind: 'dot'; x: number; y: number; r: number; color: string }
  | { kind: 'text'; x: number; y: number; text: string; color: string };

export const PAPER_SIZES: Record<PaperSize, { label: string; mm: readonly [number, number] }> = {
  letter: { label: 'Letter (8.5 × 11 in)', mm: [215.9, 279.4] },
  a4: { label: 'A4 (210 × 297 mm)', mm: [210, 297] },
  legal: { label: 'Legal (8.5 × 14 in)', mm: [215.9, 355.6] },
  a5: { label: 'A5 (148 × 210 mm)', mm: [148, 210] },
};

export const PAPER_SPACINGS: Record<PaperStyle, ReadonlyArray<{ label: string; mm: number }>> = {
  lined: [
    { label: 'College ruled (7.1 mm)', mm: 7.14 },
    { label: 'Wide ruled (8.7 mm)', mm: 8.73 },
    { label: 'Narrow ruled (6.4 mm)', mm: 6.35 },
    { label: 'Extra wide (12 mm)', mm: 12 },
  ],
  handwriting: [
    { label: 'Large, for beginners (18 mm)', mm: 18 },
    { label: 'Medium (14 mm)', mm: 14 },
    { label: 'Small (10 mm)', mm: 10 },
  ],
  graph: [
    { label: '1/4 inch squares', mm: 6.35 },
    { label: '5 mm squares', mm: 5 },
    { label: '1 cm squares', mm: 10 },
    { label: '1/2 inch squares', mm: 12.7 },
  ],
  dots: [
    { label: '5 mm apart', mm: 5 },
    { label: '1/4 inch apart', mm: 6.35 },
    { label: '1 cm apart', mm: 10 },
  ],
};

export const PAPER_COLORS = [
  { label: 'Blue', value: '#8fb4e3' },
  { label: 'Gray', value: '#aab2bd' },
  { label: 'Black', value: '#33383f' },
  { label: 'Green', value: '#8cc3a0' },
] as const;

export function paperDimensions({ size, orientation }: Pick<PaperOptions, 'size' | 'orientation'>): [number, number] {
  const [short, long] = PAPER_SIZES[size].mm;
  return orientation === 'portrait' ? [short, long] : [long, short];
}

/** Everything drawn on one sheet, in millimeters. The preview and the PDF both use this list. */
export function paperMarks(options: PaperOptions): PaperMark[] {
  const [width, height] = paperDimensions(options);
  const { style, spacing, color } = options;
  const marks: PaperMark[] = [];
  const line = (x1: number, y1: number, x2: number, y2: number, extra: { color?: string; width?: number; dashed?: boolean } = {}) =>
    marks.push({ kind: 'line', x1, y1, x2, y2, color: extra.color ?? color, width: extra.width ?? 0.25, dashed: extra.dashed });

  if (options.nameLine) {
    const ink = '#5b6472';
    marks.push({ kind: 'text', x: 14, y: 14, text: 'Name', color: ink });
    line(27, 14.6, width * 0.62, 14.6, { color: ink });
    marks.push({ kind: 'text', x: width * 0.62 + 6, y: 14, text: 'Date', color: ink });
    line(width * 0.62 + 17, 14.6, width - 14, 14.6, { color: ink });
  }

  if (style === 'graph' || style === 'dots') {
    const top = options.nameLine ? 20 : 8;
    const columns = Math.floor((width - 16) / spacing + 1e-6);
    const rows = Math.floor((height - top - 8) / spacing + 1e-6);
    const left = (width - columns * spacing) / 2;
    const start = top + (height - top - 8 - rows * spacing) / 2;
    for (let row = 0; row <= rows; row += 1) {
      const y = start + row * spacing;
      if (style === 'graph') line(left, y, left + columns * spacing, y, { width: 0.2 });
      else for (let column = 0; column <= columns; column += 1) marks.push({ kind: 'dot', x: left + column * spacing, y, r: 0.32, color });
    }
    if (style === 'graph') for (let column = 0; column <= columns; column += 1) line(left + column * spacing, start, left + column * spacing, start + rows * spacing, { width: 0.2 });
    return marks;
  }

  if (style === 'handwriting') {
    const gap = spacing * 0.4;
    for (let top = options.nameLine ? 24 : 16; top + spacing <= height - 12; top += spacing + gap) {
      line(12, top, width - 12, top);
      line(12, top + spacing / 2, width - 12, top + spacing / 2, { dashed: true });
      line(12, top + spacing, width - 12, top + spacing, { width: 0.4 });
    }
  } else {
    for (let y = options.nameLine ? 28 : 25; y <= height - 10; y += spacing) line(0, y, width, y);
  }
  if (options.marginLine && style === 'lined') line(31.75, 0, 31.75, height, { color: '#e58a8a', width: 0.3 });
  return marks;
}

export async function paperPdf(options: PaperOptions, pages: number): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const [width, height] = paperDimensions(options);
  const pdf = new jsPDF({ unit: 'mm', format: [width, height], orientation: options.orientation, compress: true });
  const marks = paperMarks(options);
  pdf.setFont('helvetica').setFontSize(11);
  for (let page = 0; page < pages; page += 1) {
    if (page) pdf.addPage([width, height], options.orientation);
    for (const mark of marks) {
      if (mark.kind === 'line') {
        pdf.setDrawColor(mark.color).setLineWidth(mark.width);
        pdf.setLineDashPattern(mark.dashed ? [2, 2] : [], 0);
        pdf.line(mark.x1, mark.y1, mark.x2, mark.y2);
      } else if (mark.kind === 'dot') {
        pdf.setFillColor(mark.color).circle(mark.x, mark.y, mark.r, 'F');
      } else {
        pdf.setTextColor(mark.color).text(mark.text, mark.x, mark.y);
      }
    }
  }
  return pdf.output('blob');
}
