import type { Block, Paragraph, Piece } from './htmlBlocks';

import { SINGLE_LINE } from './docxFormatting';

const CONTROL_LETTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g;

export interface DocxLook {
  title?: string;
  font?: string;
  /** In points. */
  size?: number;
  color?: string;
  /** Space below a paragraph, in points. */
  after?: number;
  line?: number;
  /** Sizes of the six headings, in points. */
  headings?: readonly number[];
  /** In twentieths of a point. */
  page?: { width: number; height: number; margin: number };
  header?: readonly Block[];
  footer?: readonly Block[];
}

export async function blocksToDocx(blocks: readonly Block[], look: DocxLook = {}): Promise<Blob> {
  const docx = await import('docx');
  type Child = InstanceType<typeof docx.Paragraph> | InstanceType<typeof docx.Table>;
  const orderedLists = new Set<number>();
  const collect = (items: readonly Block[]) => items.forEach((block) => {
    if (block.kind === 'paragraph' && block.list?.ordered) orderedLists.add(block.list.id);
    if (block.kind === 'table') block.rows.flat().forEach((cell) => collect(cell.blocks));
  });
  collect(blocks);
  const page = look.page ?? { width: 12240, height: 15840, margin: 1440 };
  const twips = (points: number) => Math.round(points * 20);
  const lineOf = (line: number) => Math.round((line / SINGLE_LINE) * 240);

  const run = (piece: Piece) => {
    if (piece.kind === 'break') return new docx.TextRun({ break: 1 });
    if (piece.kind === 'picture') {
      return new docx.ImageRun({
        type: piece.type,
        data: piece.data,
        transformation: { width: piece.width, height: piece.height },
        altText: { name: piece.alt || 'Picture', description: piece.alt, title: piece.alt },
      });
    }
    return new docx.TextRun({
      text: piece.text.replace(CONTROL_LETTERS, ''),
      bold: piece.bold,
      italics: piece.italic,
      underline: piece.underline || piece.link ? {} : undefined,
      strike: piece.strike,
      superScript: piece.raised === 'super',
      subScript: piece.raised === 'sub',
      color: piece.color ?? (piece.link ? '0563C1' : undefined),
      shading: piece.background ? { type: docx.ShadingType.CLEAR, fill: piece.background, color: 'auto' } : undefined,
      size: piece.size ? Math.round(piece.size * 2) : undefined,
      font: piece.font,
    });
  };

  const alignments = { left: docx.AlignmentType.LEFT, center: docx.AlignmentType.CENTER, right: docx.AlignmentType.RIGHT, justify: docx.AlignmentType.JUSTIFIED };
  const headings = [docx.HeadingLevel.HEADING_1, docx.HeadingLevel.HEADING_2, docx.HeadingLevel.HEADING_3, docx.HeadingLevel.HEADING_4, docx.HeadingLevel.HEADING_5, docx.HeadingLevel.HEADING_6];

  const paragraph = (block: Paragraph, compact: boolean) => new docx.Paragraph({
    children: block.pieces.map((piece) => (piece.kind === 'text' && piece.link ? new docx.ExternalHyperlink({ link: piece.link, children: [run(piece)] }) : run(piece))),
    heading: block.heading ? headings[block.heading - 1] : undefined,
    alignment: block.align && alignments[block.align],
    numbering: block.list ? { reference: block.list.ordered ? `numbers-${block.list.id}` : 'bullets', level: block.list.level } : undefined,
    spacing: block.before !== undefined || block.after !== undefined || block.line ? {
      before: block.before === undefined ? undefined : twips(block.before),
      after: block.after === undefined ? (compact || block.list ? 40 : undefined) : twips(block.after),
      ...(block.line ? { line: lineOf(block.line), lineRule: docx.LineRuleType.AUTO } : {}),
    } : compact || block.list ? { after: 40 } : undefined,
    shading: block.background ? { type: docx.ShadingType.CLEAR, fill: block.background, color: 'auto' } : undefined,
    indent: block.list ? undefined : block.quote ? { left: 480, right: 480 } : block.indent || block.firstLine ? { left: twips(block.indent ?? 0), ...((block.firstLine ?? 0) < 0 ? { hanging: twips(-block.firstLine!) } : { firstLine: twips(block.firstLine ?? 0) }) } : undefined,
  });

  const convert = (items: readonly Block[], width: number, compact = false): Child[] => items.flatMap((block): Child[] => {
    if (block.kind === 'line') return [new docx.Paragraph({ border: { bottom: { style: docx.BorderStyle.SINGLE, size: 6, color: 'BFBFBF', space: 1 } } })];
    if (block.kind === 'page-break') return [new docx.Paragraph({ children: [new docx.PageBreak()] })];
    if (block.kind === 'paragraph') return [paragraph(block, compact)];
    const column = Math.floor(width / block.columns);
    const widths = Array.from({ length: block.columns }, (_, index) => (block.widths ? Math.floor(width * block.widths[index]) : column));
    const taken: number[] = [];
    const border = block.borderless ? { style: docx.BorderStyle.NONE, size: 0, color: 'auto' } : { style: docx.BorderStyle.SINGLE, size: 4, color: 'BFBFBF' };
    const table = new docx.Table({
      width: { size: widths.reduce((sum, part) => sum + part, 0), type: docx.WidthType.DXA },
      columnWidths: widths,
      borders: { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border },
      rows: block.rows.map((row, index) => { let place = 0; return new docx.TableRow({
        tableHeader: index === 0 && row.every((cell) => cell.header),
        cantSplit: true,
        children: row.map((cell) => {
          while ((taken[place] ?? 0) > index) place += 1;
          const size = widths.slice(place, place + cell.columns).reduce((sum, part) => sum + part, 0) || column * cell.columns;
          for (let step = 0; step < cell.columns; step += 1) taken[place + step] = index + cell.rows;
          place += cell.columns;
          const children = convert(cell.blocks, size - 200, true);
          return new docx.TableCell({
            children: children.length ? children : [new docx.Paragraph({})],
            columnSpan: cell.columns > 1 ? cell.columns : undefined,
            rowSpan: cell.rows > 1 ? cell.rows : undefined,
            width: { size, type: docx.WidthType.DXA },
            verticalAlign: cell.middle ? docx.VerticalAlign.CENTER : undefined,
            shading: cell.background ? { type: docx.ShadingType.CLEAR, fill: cell.background, color: 'auto' } : cell.header ? { type: docx.ShadingType.CLEAR, fill: 'F2F4F7', color: 'auto' } : undefined,
            margins: { top: 60, bottom: 60, left: 100, right: 100 },
          });
        }),
      }); }),
    });
    // Word joins two tables that touch, and a cell must end with a paragraph.
    return [table, new docx.Paragraph({ spacing: { after: 120 } })];
  });

  const levels = (ordered: boolean) => Array.from({ length: 9 }, (_, level) => ({
    level,
    format: ordered ? [docx.LevelFormat.DECIMAL, docx.LevelFormat.LOWER_LETTER, docx.LevelFormat.LOWER_ROMAN][level % 3] : docx.LevelFormat.BULLET,
    text: ordered ? `%${level + 1}.` : ['\u2022', '\u25e6', '\u25aa'][level % 3],
    alignment: docx.AlignmentType.LEFT,
    style: { paragraph: { indent: { left: 720 + level * 360, hanging: 360 } } },
  }));
  const font = look.font ?? 'Calibri';
  const headingStyle = (size: number, before: number, level: number) => ({ run: { size: look.headings ? look.headings[level] * 2 : size, bold: true, color: look.color ?? '1F2A44', font }, paragraph: { spacing: { before, after: 100 }, keepNext: true } });

  const children = convert(blocks, page.width - 2 * page.margin);
  const file = new docx.Document({
    title: look.title,
    creator: 'Doc321',
    styles: {
      default: {
        document: { run: { font, size: Math.round((look.size ?? 11) * 2), color: look.color }, paragraph: { spacing: { after: look.after === undefined ? 140 : twips(look.after), line: look.line ? lineOf(look.line) : 264, lineRule: docx.LineRuleType.AUTO } } },
        heading1: headingStyle(36, 280, 0), heading2: headingStyle(30, 240, 1), heading3: headingStyle(26, 200, 2), heading4: headingStyle(24, 180, 3), heading5: headingStyle(22, 160, 4), heading6: headingStyle(22, 160, 5),
      },
    },
    numbering: { config: [{ reference: 'bullets', levels: levels(false) }, ...[...orderedLists].map((id) => ({ reference: `numbers-${id}`, levels: levels(true) }))] },
    sections: [{ properties: { page: { size: { width: page.width, height: page.height }, margin: { top: page.margin, right: page.margin, bottom: page.margin, left: page.margin, header: Math.round(page.margin / 2), footer: Math.round(page.margin / 2) } } },
      headers: look.header?.length ? { default: new docx.Header({ children: convert(look.header, page.width - 2 * page.margin) }) } : undefined,
      footers: look.footer?.length ? { default: new docx.Footer({ children: convert(look.footer, page.width - 2 * page.margin) }) } : undefined,
      children: children.length ? children : [new docx.Paragraph({})] }],
  });
  return docx.Packer.toBlob(file);
}
