import type { Block, Paragraph, Piece } from './htmlBlocks';

const TWIPS_PER_PIXEL = 15;
const CONTROL_LETTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g;

export async function blocksToDocx(blocks: readonly Block[], title?: string): Promise<Blob> {
  const docx = await import('docx');
  type Child = InstanceType<typeof docx.Paragraph> | InstanceType<typeof docx.Table>;
  const orderedLists = new Set<number>();
  const collect = (items: readonly Block[]) => items.forEach((block) => {
    if (block.kind === 'paragraph' && block.list?.ordered) orderedLists.add(block.list.id);
    if (block.kind === 'table') block.rows.flat().forEach((cell) => collect(cell.blocks));
  });
  collect(blocks);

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
    spacing: compact || block.list ? { after: 40 } : undefined,
    indent: block.quote && !block.list ? { left: 480, right: 480 } : undefined,
  });

  const convert = (items: readonly Block[], width: number, compact = false): Child[] => items.flatMap((block): Child[] => {
    if (block.kind === 'line') return [new docx.Paragraph({ border: { bottom: { style: docx.BorderStyle.SINGLE, size: 6, color: 'BFBFBF', space: 1 } } })];
    if (block.kind === 'page-break') return [new docx.Paragraph({ children: [new docx.PageBreak()] })];
    if (block.kind === 'paragraph') return [paragraph(block, compact)];
    const column = Math.floor(width / block.columns);
    const border = { style: docx.BorderStyle.SINGLE, size: 4, color: 'BFBFBF' };
    const table = new docx.Table({
      width: { size: column * block.columns, type: docx.WidthType.DXA },
      columnWidths: Array.from({ length: block.columns }, () => column),
      borders: { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border },
      rows: block.rows.map((row, index) => new docx.TableRow({
        tableHeader: index === 0 && row.every((cell) => cell.header),
        cantSplit: true,
        children: row.map((cell) => {
          const children = convert(cell.blocks, column * cell.columns - 200, true);
          return new docx.TableCell({
            children: children.length ? children : [new docx.Paragraph({})],
            columnSpan: cell.columns > 1 ? cell.columns : undefined,
            rowSpan: cell.rows > 1 ? cell.rows : undefined,
            width: { size: column * cell.columns, type: docx.WidthType.DXA },
            shading: cell.header ? { type: docx.ShadingType.CLEAR, fill: 'F2F4F7', color: 'auto' } : undefined,
            margins: { top: 60, bottom: 60, left: 100, right: 100 },
          });
        }),
      })),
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
  const headingStyle = (size: number, before: number) => ({ run: { size, bold: true, color: '1F2A44', font: 'Calibri' }, paragraph: { spacing: { before, after: 100 }, keepNext: true } });

  const children = convert(blocks, 624 * TWIPS_PER_PIXEL);
  const file = new docx.Document({
    title,
    creator: 'Doc321',
    styles: {
      default: {
        document: { run: { font: 'Calibri', size: 22 }, paragraph: { spacing: { after: 140, line: 264, lineRule: docx.LineRuleType.AUTO } } },
        heading1: headingStyle(36, 280), heading2: headingStyle(30, 240), heading3: headingStyle(26, 200), heading4: headingStyle(24, 180), heading5: headingStyle(22, 160), heading6: headingStyle(22, 160),
      },
    },
    numbering: { config: [{ reference: 'bullets', levels: levels(false) }, ...[...orderedLists].map((id) => ({ reference: `numbers-${id}`, levels: levels(true) }))] },
    sections: [{ properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } } }, children: children.length ? children : [new docx.Paragraph({})] }],
  });
  return docx.Packer.toBlob(file);
}
