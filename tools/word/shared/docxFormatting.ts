import { W, allNamed, childOf, childrenOf, readXml, wordValue, writeXml } from './docxXml';
import type { ZipArchive } from './docxPackage';

/** CSS line height that looks like Word's single line spacing. */
export const SINGLE_LINE = 1.2;

export interface CellLook { fill?: string; valign?: string }
export interface TableLook { columns: number[]; borderless: boolean }

export interface DocumentFormatting {
  /** Style rules for mammoth, one for each look that a run of text can have. */
  styleMap: string[];
  /** CSS for each of those looks. */
  runs: string[];
  /** CSS for each paragraph, by the number in its bookmark. */
  paragraphs: string[];
  cells: CellLook[];
  tables: TableLook[];
  header: string;
  footer: string;
}

type Props = Map<string, Element>;

const HEX = /^[0-9a-f]{6}$/i;
const isOn = (node?: Element) => Boolean(node) && !/^(?:0|false|off|none)$/.test(wordValue(node));

function collect(into: Props, holder?: Element) {
  if (holder) for (const item of childrenOf(holder)) into.set(item.localName, item);
  return into;
}

/** Reads the colors, fonts, sizes and spacing of a document, also when they come from its styles, and marks each run and paragraph. */
export async function readFormatting(zip: ZipArchive, everything: boolean): Promise<DocumentFormatting | null> {
  const document = await readXml(zip, 'word/document.xml');
  const styles = await readXml(zip, 'word/styles.xml');
  if (!document || !styles) return null;
  const theme = await readXml(zip, 'word/theme/theme1.xml').catch(() => null);

  const themeFont = (name: string) => {
    const holder = theme?.getElementsByTagNameNS('*', /^major/.test(name) ? 'majorFont' : 'minorFont')[0];
    return holder && Array.from(holder.children).find((item) => item.localName === 'latin')?.getAttribute('typeface');
  };
  const byId = new Map(allNamed(styles, 'style').map((style) => [wordValue(style, 'styleId'), style]));
  const normal = allNamed(styles, 'style').find((style) => wordValue(style, 'type') === 'paragraph' && /^(?:1|true|on)$/.test(wordValue(style, 'default')));
  const defaults = allNamed(styles, 'docDefaults')[0];
  const chain = (id: string) => {
    const list: Element[] = [];
    for (let style = byId.get(id); style && !list.includes(style); style = byId.get(wordValue(childOf(style, 'basedOn')))) list.unshift(style);
    return list;
  };
  const cache = new Map<string, Props>();
  const fromStyle = (id: string, part: 'rPr' | 'pPr') => {
    const key = `${part} ${id}`;
    let props = cache.get(key);
    if (!props) {
      props = new Map();
      for (const style of chain(id)) collect(props, childOf(style, part));
      cache.set(key, props);
    }
    return props;
  };
  const merge = (...parts: Props[]): Props => new Map(parts.flatMap((part) => [...part]));
  const baseRun = collect(new Map(), childOf(childOf(defaults, 'rPrDefault'), 'rPr'));
  const baseParagraph = collect(new Map(), childOf(childOf(defaults, 'pPrDefault'), 'pPr'));
  const normalId = normal ? wordValue(normal, 'styleId') : '';

  const fontOf = (props: Props) => {
    const fonts = props.get('rFonts');
    if (!fonts) return '';
    const named = wordValue(fonts, 'asciiTheme');
    return (named && themeFont(named)) || wordValue(fonts, 'ascii') || wordValue(fonts, 'hAnsi');
  };
  const look = (props: Props) => {
    const color = wordValue(props.get('color'));
    const fill = wordValue(props.get('shd'), 'fill');
    const size = Number(wordValue(props.get('sz'))) / 2;
    return { color: HEX.test(color) && !/^000000$/.test(color) ? color : '', fill: HEX.test(fill) ? fill : '', size: size > 0 ? size : 10, font: fontOf(props).replace(/["'<>;]/g, '') };
  };
  const plain = look(merge(baseRun, fromStyle(normalId, 'rPr')));

  // Tables: shading, column widths and borders, which can also come from the table's style.
  const cellLooks: CellLook[] = [];
  const cellText = new Map<Element, Props>();
  const cellFills = new Map<Element, string>();
  const tables = allNamed(document, 'tbl').map((table): TableLook => {
    const settings = childOf(table, 'tblPr');
    const styleList = chain(wordValue(childOf(settings, 'tblStyle')));
    const shown = childOf(settings, 'tblLook');
    const flag = (name: string, bit: number) => {
      const direct = wordValue(shown, name);
      return direct ? /^(?:1|true|on)$/.test(direct) : shown ? Boolean(parseInt(wordValue(shown) || '0', 16) & bit) : true;
    };
    const parts = (type: string) => styleList.flatMap((style) => childrenOf(style, 'tblStylePr').filter((part) => wordValue(part, 'type') === type));
    const bordersOf = (holder?: Element) => Boolean(holder) && childrenOf(holder!).some((side) => !/^(?:nil|none)$/.test(wordValue(side)));
    const direct = childOf(settings, 'tblBorders');
    let bordered = direct ? bordersOf(direct) : styleList.some((style) => bordersOf(childOf(childOf(style, 'tblPr'), 'tblBorders')));
    const rows = childrenOf(table, 'tr');
    rows.forEach((row, rowIndex) => {
      const cells = childrenOf(row, 'tc');
      cells.forEach((cell, cellIndex) => {
        const own = childOf(cell, 'tcPr');
        const looks = [
          ...styleList.filter((style) => childOf(style, 'tcPr') || childOf(style, 'rPr')),
          ...(flag('noHBand', 0x200) ? [] : parts((rowIndex - (flag('firstRow', 0x20) ? 1 : 0)) % 2 === 0 ? 'band1Horz' : 'band2Horz')),
          ...(flag('lastColumn', 0x100) && cellIndex === cells.length - 1 ? parts('lastCol') : []),
          ...(flag('firstColumn', 0x80) && cellIndex === 0 ? parts('firstCol') : []),
          ...(flag('lastRow', 0x40) && rowIndex === rows.length - 1 ? parts('lastRow') : []),
          ...(flag('firstRow', 0x20) && rowIndex === 0 ? parts('firstRow') : []),
        ];
        const text: Props = new Map();
        let fill = '';
        for (const part of looks) {
          collect(text, childOf(part, 'rPr'));
          const shade = wordValue(childOf(childOf(part, 'tcPr'), 'shd'), 'fill');
          if (HEX.test(shade)) fill = shade;
          if (bordersOf(childOf(childOf(part, 'tcPr'), 'tcBorders')) && !direct) bordered = true;
        }
        if (fill) cellFills.set(cell, fill);
        if (bordersOf(childOf(own, 'tcBorders'))) bordered = true;
        cellText.set(cell, text);
      });
    });
    const grid = childOf(table, 'tblGrid');
    return { columns: grid ? childrenOf(grid, 'gridCol').map((column) => Number(wordValue(column, 'w')) || 0) : [], borderless: !bordered };
  });
  for (const cell of allNamed(document, 'tc')) {
    const own = childOf(cell, 'tcPr');
    const joined = childOf(own, 'vMerge');
    // A cell that carries on from the one above it is not written out on its own.
    if (joined && !/^restart$/.test(wordValue(joined))) continue;
    cellLooks.push({ fill: fillOf(cell), valign: wordValue(childOf(own, 'vAlign')) });
  }
  function fillOf(cell: Element): string | undefined {
    const shade = childOf(childOf(cell, 'tcPr'), 'shd');
    if (shade) return HEX.test(wordValue(shade, 'fill')) ? wordValue(shade, 'fill') : undefined;
    return cellFills.get(cell);
  }

  const looks = new Map<string, number>();
  const paragraphs: string[] = [];
  const styleRoot = styles.documentElement;
  const make = (name: string, attributes: Record<string, string> = {}) => {
    const element = document.createElementNS(W, `w:${name}`);
    for (const [key, value] of Object.entries(attributes)) element.setAttributeNS(W, `w:${key}`, value);
    return element;
  };

  for (const paragraph of allNamed(document, 'p')) {
    let settings = childOf(paragraph, 'pPr');
    const styleId = wordValue(childOf(settings, 'pStyle')) || normalId;
    const paragraphProps = merge(baseParagraph, fromStyle(styleId, 'pPr'), collect(new Map(), settings));
    let holder: Element | null = paragraph.parentElement;
    while (holder && holder.localName !== 'tc') holder = holder.parentElement;
    const tableText = holder ? cellText.get(holder) : undefined;
    const level = Number(wordValue(paragraphProps.get('outlineLvl')) || 9);
    const heading = level < 6 || /^(?:title|subtitle)$/i.test(wordValue(childOf(byId.get(styleId), 'name')));

    // Alignment set by a style is written on the paragraph itself, where the converter looks for it.
    const side = paragraphProps.get('jc');
    if (side && !childOf(settings, 'jc')) {
      if (!settings) { settings = make('pPr'); paragraph.insertBefore(settings, paragraph.firstChild); }
      settings.append(make('jc', { val: wordValue(side) }));
    }

    for (const run of allNamed(paragraph, 'r')) {
      let own = childOf(run, 'rPr');
      if (!Array.from(run.children).some((item) => item.localName === 't')) continue;
      const characterStyle = wordValue(childOf(own, 'rStyle'));
      const linked = (() => { let parent = run.parentElement; while (parent && parent !== paragraph) { if (parent.localName === 'hyperlink') return true; parent = parent.parentElement; } return /hyperlink/i.test(characterStyle); })();
      const props = merge(baseRun, tableText ?? new Map(), fromStyle(styleId, 'rPr'), fromStyle(characterStyle, 'rPr'), collect(new Map(), own));
      const { color, fill, size, font } = look(props);
      const bold = isOn(props.get('b'));
      const css = [
        color && !linked ? `color:#${color}` : '',
        fill ? `background-color:#${fill}` : '',
        everything || size !== plain.size ? `font-size:${size}pt` : '',
        font && (everything || font !== plain.font) ? `font-family:'${font}'` : '',
        heading && !bold ? 'font-weight:400' : '',
      ].filter(Boolean).join(';');
      if (!own) { own = make('rPr'); run.insertBefore(own, run.firstChild); }
      const set = (name: string, on: boolean) => { if (on && !childOf(own, name)) own!.append(make(name)); };
      if (!heading) set('b', bold);
      set('i', isOn(props.get('i')));
      set('strike', isOn(props.get('strike')));
      if (!css) continue;
      if (!looks.has(css)) looks.set(css, looks.size);
      const name = `Doc321R${looks.get(css)}`;
      childOf(own, 'rStyle')?.remove();
      own.insertBefore(make('rStyle', { val: name }), own.firstChild);
    }

    if (!everything) continue;
    const spacing = merge(baseParagraph, fromStyle(styleId, 'pPr')).get('spacing');
    const ownSpacing = childOf(settings, 'spacing');
    const read = (name: string) => wordValue(ownSpacing, name) || wordValue(spacing, name) || chain(styleId).reverse().map((style) => wordValue(childOf(childOf(style, 'pPr'), 'spacing'), name)).find(Boolean) || wordValue(baseParagraph.get('spacing'), name);
    const indent = paragraphProps.get('ind');
    const list = paragraphProps.has('numPr');
    const line = Number(read('line'));
    const points = (value: string) => Math.round((Number(value) || 0) / 2) / 10;
    const rule = read('lineRule');
    const fill = wordValue(paragraphProps.get('shd'), 'fill');
    paragraphs.push([
      `margin-top:${points(read('before'))}pt`,
      `margin-bottom:${list && isOn(paragraphProps.get('contextualSpacing')) ? 2 : points(read('after'))}pt`,
      `line-height:${line > 0 ? (rule === 'exact' || rule === 'atLeast' ? `${line / 20}pt` : Math.round((line / 240) * SINGLE_LINE * 100) / 100) : SINGLE_LINE}`,
      !list && indent ? `margin-left:${points(wordValue(indent, 'left') || wordValue(indent, 'start'))}pt` : '',
      !list && indent && (wordValue(indent, 'firstLine') || wordValue(indent, 'hanging')) ? `text-indent:${points(wordValue(indent, 'firstLine')) - points(wordValue(indent, 'hanging'))}pt` : '',
      HEX.test(fill) ? `background-color:#${fill}` : '',
      isOn(paragraphProps.get('pageBreakBefore')) ? 'break-before:page' : '',
    ].filter((item) => item && !/^(?:margin-left|text-indent):0pt$/.test(item)).join(';'));
    const mark = `doc321p${paragraphs.length - 1}`;
    const start = make('bookmarkStart', { id: String(900000 + paragraphs.length), name: mark });
    if (settings) settings.after(start); else paragraph.insertBefore(start, paragraph.firstChild);
    start.after(make('bookmarkEnd', { id: String(900000 + paragraphs.length) }));
  }

  for (const index of looks.values()) {
    const style = styles.createElementNS(W, 'w:style');
    style.setAttributeNS(W, 'w:type', 'character');
    style.setAttributeNS(W, 'w:styleId', `Doc321R${index}`);
    const name = styles.createElementNS(W, 'w:name');
    name.setAttributeNS(W, 'w:val', `doc321 look ${index}`);
    style.append(name);
    styleRoot.append(style);
  }

  /** The words at the top or bottom of each page, without page numbers. */
  const region = async (kind: 'header' | 'footer') => {
    if (!everything) return '';
    const section = allNamed(document, 'sectPr').pop();
    const references = section ? childrenOf(section, `${kind}Reference`) : [];
    const reference = references.find((item) => wordValue(item, 'type') === 'default') ?? references[0];
    if (!reference) return '';
    const links = await readXml(zip, 'word/_rels/document.xml.rels');
    const id = reference.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    const target = links && Array.from(links.documentElement.children).find((link) => link.getAttribute('Id') === id)?.getAttribute('Target');
    const part = target ? await readXml(zip, target.startsWith('/') ? target.slice(1) : `word/${target}`) : null;
    if (!part) return '';
    return allNamed(part, 'p').map((paragraph) => {
      let depth = 0;
      return allNamed(paragraph, 'r').map((run) => {
        const field = childOf(run, 'fldChar');
        if (field) { depth += wordValue(field, 'fldCharType') === 'begin' ? 1 : wordValue(field, 'fldCharType') === 'end' ? -1 : 0; return ''; }
        if (depth > 0 || run.parentElement?.localName === 'fldSimple') return '';
        return Array.from(run.children).map((item) => (item.localName === 't' ? item.textContent ?? '' : item.localName === 'tab' ? ' ' : '')).join('');
      }).join('').trim();
    }).filter(Boolean).join('\n');
  };
  const [header, footer] = [await region('header'), await region('footer')];

  writeXml(zip, 'word/document.xml', document);
  writeXml(zip, 'word/styles.xml', styles);
  return {
    styleMap: [...looks.values()].map((index) => `r[style-name='doc321 look ${index}'] => span.doc321-look-${index}`),
    runs: [...looks.keys()],
    paragraphs,
    cells: cellLooks,
    tables,
    header,
    footer,
  };
}
