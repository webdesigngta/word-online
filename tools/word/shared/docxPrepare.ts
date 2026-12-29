type Zip = Awaited<ReturnType<(typeof import('jszip'))['loadAsync']>>;

export const PAGE_NUMBER = '\ue000';
export const PAGE_TOTAL = '\ue001';
const WORD = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

const all = (node: Document | Element, name: string) => Array.from(node.getElementsByTagNameNS(WORD, name));
const child = (node: Element, name: string) => Array.from(node.children).find((item) => item.localName === name);
const value = (node: Element | undefined, name = 'val') => node?.getAttributeNS(WORD, name) ?? '';
const isOn = (node: Element | undefined) => Boolean(node) && !/^(?:0|false|off)$/.test(value(node));

async function rewrite(zip: Zip, name: string, change: (document: XMLDocument) => unknown) {
  const xml = await zip.file(name)?.async('string');
  if (!xml) return;
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  if (document.querySelector('parsererror')) return;
  change(document);
  zip.file(name, new XMLSerializer().serializeToString(document));
}

/** Word draws list marks with symbol fonts that browsers do not have. */
function plainBullets(document: XMLDocument) {
  const marks: Record<string, string> = { '\uf0b7': '\u2022', '\uf0a7': '\u25aa', '\uf0d8': '\u27a2', '\uf0fc': '\u2713', '\uf0a8': '\u25a1', '\uf076': '\u2756', o: '\u25e6' };
  for (const level of all(document, 'lvl')) {
    if (value(child(level, 'numFmt')) !== 'bullet') continue;
    const text = child(level, 'lvlText');
    if (!text) continue;
    const mark = value(text);
    text.setAttributeNS(WORD, 'w:val', marks[mark] ?? (/[\ue000-\uf8ff]/.test(mark) ? '\u2022' : mark));
    all(level, 'rFonts').forEach((font) => font.remove());
  }
}

/** Styles that ask for no space between paragraphs of the same style, as Word's lists do. */
function tightStyles(document: XMLDocument): Set<string> {
  const styles = new Map(all(document, 'style').map((style) => [value(style, 'styleId'), style]));
  const isTight = (id: string, depth = 0): boolean => {
    const style = styles.get(id);
    if (!style || depth > 10) return false;
    const setting = all(style, 'contextualSpacing')[0];
    return setting ? isOn(setting) : isTight(value(child(style, 'basedOn')), depth + 1);
  };
  return new Set([...styles.keys()].filter((id) => isTight(id)));
}

function closeListGaps(document: XMLDocument, tight: ReadonlySet<string>) {
  const setGap = (paragraph: Element, side: 'before' | 'after') => {
    const properties = child(paragraph, 'pPr')!;
    let spacing = child(properties, 'spacing');
    if (!spacing) {
      spacing = document.createElementNS(WORD, 'w:spacing');
      properties.append(spacing);
    }
    spacing.setAttributeNS(WORD, `w:${side}`, '0');
    spacing.removeAttributeNS(WORD, `${side}Autospacing`);
  };
  for (const paragraph of all(document, 'p')) {
    const next = paragraph.nextElementSibling;
    if (next?.localName !== 'p') continue;
    const [one, two] = [paragraph, next].map((item) => {
      const properties = child(item, 'pPr');
      const own = properties && child(properties, 'contextualSpacing');
      const style = value(properties && child(properties, 'pStyle'));
      return { style, tight: Boolean(properties) && (own ? isOn(own) : tight.has(style)) };
    });
    if (one.style !== two.style) continue;
    if (one.tight) setGap(paragraph, 'after');
    if (two.tight) setGap(next, 'before');
  }
}

/** Marks header rows, first columns and striped rows, which table styles color but many files leave unsaid. */
function nameTableParts(document: XMLDocument) {
  for (const table of all(document, 'tbl')) {
    const properties = child(table, 'tblPr');
    const look = properties && child(properties, 'tblLook');
    if (!look) continue;
    const bits = parseInt(value(look) || '0', 16);
    const flag = (name: string, bit: number) => (look.hasAttributeNS(WORD, name) ? /^(?:1|true|on)$/.test(value(look, name)) : Boolean(bits & bit));
    const [firstRow, lastRow, firstColumn, lastColumn, noRowBands] = [flag('firstRow', 0x20), flag('lastRow', 0x40), flag('firstColumn', 0x80), flag('lastColumn', 0x100), flag('noHBand', 0x200)];
    const rows = Array.from(table.children).filter((item) => item.localName === 'tr');
    const mark = (owner: Element, name: 'trPr' | 'tcPr', code: string) => {
      let holder = child(owner, name);
      if (!holder) {
        holder = document.createElementNS(WORD, `w:${name}`);
        owner.prepend(holder);
      }
      if (child(holder, 'cnfStyle')) return;
      const style = document.createElementNS(WORD, 'w:cnfStyle');
      style.setAttributeNS(WORD, 'w:val', code);
      holder.prepend(style);
    };
    rows.forEach((row, rowIndex) => {
      const isFirst = firstRow && rowIndex === 0;
      const isLast = lastRow && rowIndex === rows.length - 1;
      const band = !noRowBands && !isFirst && !isLast ? ((rowIndex - (firstRow ? 1 : 0)) % 2 ? '01' : '10') : '00';
      const rowCode = `${isFirst ? 1 : 0}${isLast ? 1 : 0}`;
      mark(row, 'trPr', `${rowCode}0000${band}0000`);
      const cells = Array.from(row.children).filter((item) => item.localName === 'tc');
      cells.forEach((cell, index) => mark(cell, 'tcPr', `${rowCode}${firstColumn && index === 0 ? 1 : 0}${lastColumn && index === cells.length - 1 ? 1 : 0}00${band}0000`));
    });
  }
}

/** Replaces page number fields with markers that are filled in once the real page is known. */
function markPageFields(document: XMLDocument): boolean {
  let found = false;
  const marker = (code: string) => (/^\s*PAGE\b/i.test(code) ? PAGE_NUMBER : /^\s*(?:NUMPAGES|SECTIONPAGES)\b/i.test(code) ? PAGE_TOTAL : '');
  const fill = (texts: Element[], value: string) => {
    if (!texts.length) return;
    found = true;
    texts.forEach((text, index) => { text.textContent = index ? '' : value; });
  };
  for (const field of Array.from(document.getElementsByTagNameNS(WORD, 'fldSimple'))) {
    const value = marker(field.getAttributeNS(WORD, 'instr') ?? '');
    if (value) fill(Array.from(field.getElementsByTagNameNS(WORD, 't')), value);
  }
  for (const paragraph of Array.from(document.getElementsByTagNameNS(WORD, 'p'))) {
    let code = '';
    let part: 'none' | 'code' | 'result' = 'none';
    let result: Element[] = [];
    for (const run of Array.from(paragraph.getElementsByTagNameNS(WORD, 'r'))) {
      for (const child of Array.from(run.children)) {
        if (child.localName === 'fldChar') {
          const type = child.getAttributeNS(WORD, 'fldCharType');
          if (type === 'begin') { code = ''; result = []; part = 'code'; }
          else if (type === 'separate') part = 'result';
          else if (type === 'end') {
            const value = marker(code);
            if (value && !result.length) {
              const text = document.createElementNS(WORD, 'w:t');
              run.after(document.createElementNS(WORD, 'w:r'));
              run.nextElementSibling!.append(text);
              result = [text];
            }
            if (value) fill(result, value);
            part = 'none';
          }
        } else if (child.localName === 'instrText' && part === 'code') code += child.textContent ?? '';
        else if (child.localName === 't' && part === 'result') result.push(child);
      }
    }
  }
  return found;
}

export async function preparedPackage(data: ArrayBuffer): Promise<Blob> {
  const zip = await (await import('jszip')).default.loadAsync(data);
  for (const name of Object.keys(zip.files).filter((entry) => /^word\/(?:header|footer)\d*\.xml$/i.test(entry))) {
    const document = new DOMParser().parseFromString(await zip.file(name)!.async('string'), 'application/xml');
    if (!document.querySelector('parsererror') && markPageFields(document)) zip.file(name, new XMLSerializer().serializeToString(document));
  }
  await rewrite(zip, 'word/numbering.xml', plainBullets);
  const styles = await zip.file('word/styles.xml')?.async('string');
  const tight = styles ? tightStyles(new DOMParser().parseFromString(styles, 'application/xml')) : new Set<string>();
  await rewrite(zip, 'word/document.xml', (document) => {
    nameTableParts(document);
    closeListGaps(document, tight);
  });
  return zip.generateAsync({ type: 'blob' });
}

