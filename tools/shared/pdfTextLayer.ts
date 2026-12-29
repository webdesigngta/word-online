import type { PDFDocument, PDFPage, PDFRef } from 'pdf-lib';

/** A tiny font whose letters draw nothing. It lets a PDF carry searchable text in any language without shipping large fonts. */
const BLANK_FONT = 'AAEAAAAKAIAAAwAgT1MvMkEXQVgAAAEoAAAAYGNtYXAADABzAAABkAAAADRnbHlmAAAAAAAAAcwAAAABaGVhZC3I3qoAAACsAAAANmhoZWEDIgEuAAAA5AAAACRobXR4AfQAAAAAAYgAAAAGbG9jYQAAAAAAAAHEAAAABm1heHAAAwACAAABCAAAACBuYW1ligOqfwAAAdAAAABscG9zdAADAAAAAAI8AAAAIAABAAAAAQAAqYEEyF8PPPUAAwPoAAAAAOdZTuUAAAAA51lO5QAAAAAAAAAAAAAAAwACAAAAAAAAAAEAAAMg/zgAAAH0AAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAEAAAACAAAAAAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAwH0AZAABQAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAPz8/PwAAACAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAB9AAAAAAAAAAAAAIAAAADAAAAFAADAAEAAAAUAAQAIAAAAAQABAABAAAAIP//AAAAIP///+EAAQAAAAAAAAAAAAAAAAAAAAAAAAAEADYAAQAAAAAAAQALAAAAAQAAAAAAAgAHAAsAAwABBAkAAQAWABIAAwABBAkAAgAOAChEb2MzMjFCbGFua1JlZ3VsYXIARABvAGMAMwAyADEAQgBsAGEAbgBrAFIAZQBnAHUAbABhAHIAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==';

const RIGHT_TO_LEFT = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
const byte = (value: number) => value.toString(16).padStart(2, '0');
// Each range may cover 256 codes at most, and each block may hold 100 ranges at most.
const UNICODE_BLOCKS = [0, 100, 200].map((start) => {
  const ranges = Array.from({ length: Math.min(100, 256 - start) }, (_, index) => `<${byte(start + index)}00> <${byte(start + index)}ff> <${byte(start + index)}00>`);
  return `${ranges.length} beginbfrange\n${ranges.join('\n')}\nendbfrange`;
}).join('\n');
const TO_UNICODE = `/CIDInit /ProcSet findresource begin
12 dict begin
begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /Adobe-Identity-UCS def
/CMapType 2 def
1 begincodespacerange
<0000> <FFFF>
endcodespacerange
${UNICODE_BLOCKS}
endcmap
CMapName currentdict /CMap defineresource pop
end
end`;

export interface HiddenText {
  text: string;
  /** Left end of the baseline, in points from the bottom left of the page. */
  x: number;
  y: number;
  width: number;
  size: number;
}

const fonts = new WeakMap<PDFDocument, PDFRef>();

async function blankFont(document: PDFDocument): Promise<PDFRef> {
  const known = fonts.get(document);
  if (known) return known;
  const { PDFString } = await import('pdf-lib');
  const { context } = document;
  const data = Uint8Array.from(atob(BLANK_FONT), (letter) => letter.charCodeAt(0));
  const file = context.register(context.flateStream(data, { Length1: data.length }));
  const descriptor = context.register(context.obj({
    Type: 'FontDescriptor', FontName: 'Doc321Blank', Flags: 4, FontBBox: [0, -200, 500, 800], ItalicAngle: 0, Ascent: 800, Descent: -200, CapHeight: 800, StemV: 80, FontFile2: file,
  }));
  // Every character code points at the same empty letter.
  const glyphs = new Uint8Array(131072);
  for (let index = 1; index < glyphs.length; index += 2) glyphs[index] = 1;
  const descendant = context.register(context.obj({
    Type: 'Font', Subtype: 'CIDFontType2', BaseFont: 'Doc321Blank',
    CIDSystemInfo: { Registry: PDFString.of('Adobe'), Ordering: PDFString.of('Identity'), Supplement: 0 },
    FontDescriptor: descriptor, DW: 500, CIDToGIDMap: context.register(context.flateStream(glyphs)),
  }));
  const font = context.register(context.obj({
    Type: 'Font', Subtype: 'Type0', BaseFont: 'Doc321Blank', Encoding: 'Identity-H', DescendantFonts: [descendant],
    ToUnicode: context.register(context.flateStream(TO_UNICODE)),
  }));
  fonts.set(document, font);
  return font;
}

/** Adds an invisible copy of the text over a page that is a picture, so people can search it and copy from it. */
export async function addHiddenText(document: PDFDocument, page: PDFPage, items: readonly HiddenText[], matrix?: readonly number[]): Promise<void> {
  const usable = items.filter((item) => item.text.trim() && item.width > 0 && item.size > 0);
  if (!usable.length) return;
  const { PDFOperator, PDFOperatorNames: Op } = await import('pdf-lib');
  const key = page.node.newFontDictionary('Doc321Blank', await blankFont(document)).toString();
  const number = (value: number) => value.toFixed(3);
  const operators = usable.flatMap((item) => {
    const units = Array.from({ length: item.text.length }, (_, index) => item.text.charCodeAt(index));
    if (RIGHT_TO_LEFT.test(item.text)) units.reverse();
    const code = units.map((unit) => unit.toString(16).padStart(4, '0')).join('');
    const stretch = (item.width / (units.length * 0.5 * item.size)) * 100;
    return [
      PDFOperator.of(Op.SetFontAndSize, [key, number(item.size)]),
      PDFOperator.of(Op.SetTextHorizontalScaling, [number(stretch)]),
      PDFOperator.of(Op.SetTextMatrix, ['1', '0', '0', '1', number(item.x), number(item.y)]),
      PDFOperator.of(Op.ShowText, [`<${code}>`]),
    ];
  });
  page.pushOperators(
    PDFOperator.of(Op.PushGraphicsState),
    ...(matrix ? [PDFOperator.of(Op.ConcatTransformationMatrix, matrix.map(number))] : []),
    PDFOperator.of(Op.BeginText),
    PDFOperator.of(Op.SetTextRenderingMode, ['3']),
    ...operators,
    PDFOperator.of(Op.EndText),
    PDFOperator.of(Op.PopGraphicsState),
  );
}

/** Turns places on the page as it is seen into places on the page as it is stored, for pages saved sideways. */
export function seenPageMatrix(page: PDFPage): number[] {
  const { x, y, width, height } = page.getCropBox();
  const turn = ((page.getRotation().angle % 360) + 360) % 360;
  if (turn === 90) return [0, 1, -1, 0, x + width, y];
  if (turn === 180) return [-1, 0, 0, -1, x + width, y + height];
  if (turn === 270) return [0, -1, 1, 0, x, y + height];
  return [1, 0, 0, 1, x, y];
}

/** True when the built-in PDF fonts can draw this text. */
export function isPlainLatin(text: string): boolean {
  return /^[\x20-\x7e\u00a0-\u00ff\u20ac\u2018-\u201a\u201c-\u201e\u2013\u2014\u2022\u2026\u2122\n]*$/.test(text);
}

export interface PictureText {
  png: Uint8Array;
  width: number;
  height: number;
  /** Distance from the top of the picture to the baseline. */
  ascent: number;
}

/** Draws one line of text in any language with the fonts on this device. Sizes are in points. */
export async function textPicture(text: string, size: number, color = '#000000', style = ''): Promise<PictureText> {
  const scale = Math.min(6, Math.max(2, 160 / size));
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not draw this text.');
  const font = `${style} ${size * scale}px Arial, "Noto Sans", "Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif`.trim();
  context.font = font;
  const width = Math.max(1, context.measureText(text).width / scale);
  const ascent = size * 1.1;
  const height = size * 1.5;
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  context.font = font;
  context.fillStyle = color;
  context.textBaseline = 'alphabetic';
  if (RIGHT_TO_LEFT.test(text)) {
    context.direction = 'rtl';
    context.textAlign = 'right';
    context.fillText(text, canvas.width, ascent * scale);
  } else context.fillText(text, 0, ascent * scale);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not draw this text.');
  return { png: new Uint8Array(await blob.arrayBuffer()), width, height, ascent };
}
