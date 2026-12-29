import type { ZipArchive } from '../shared/docxPackage';
import { allNamed, childOf, childrenOf, CONTENT_TYPES, documentBody, R, readXml, RELATIONSHIPS, saveDocx, W, wordValue, writeXml } from '../shared/docxXml';

/** Parts that every document shares. All other parts of an added document are copied next to them. */
const SHARED_PARTS = /^word\/(?:document|styles|stylesWithEffects|settings|webSettings|fontTable|numbering|footnotes|endnotes|comments\w*|people)\.xml$|^word\/(?:_rels\/document\.xml\.rels|theme\/|glossary\/)|^word\/_rels\/(?:settings|fontTable|footnotes|endnotes|comments|webSettings|numbering)\.xml\.rels$/;
const COPIED_LINKS = /\/(?:image|hyperlink|header|footer|chart\w*|oleObject|package|diagram\w+|control|aFChunk|subDocument|video|audio|media)$/i;
const NUMBERING_PART = { path: 'word/numbering.xml', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml', link: `${R}/numbering`, root: 'numbering' };
const NOTES = [
  { path: 'word/footnotes.xml', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.footnotes+xml', link: `${R}/footnotes`, root: 'footnotes', item: 'footnote', mark: 'footnoteReference' },
  { path: 'word/endnotes.xml', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.endnotes+xml', link: `${R}/endnotes`, root: 'endnotes', item: 'endnote', mark: 'endnoteReference' },
];

const newDocument = (root: string) => new DOMParser().parseFromString(`<w:${root} xmlns:w="${W}" xmlns:r="${R}"/>`, 'application/xml');
const text = (node: Element | undefined) => (node ? new XMLSerializer().serializeToString(node) : '');
const highest = (nodes: readonly Element[], name: string) => Math.max(0, ...nodes.map((node) => Number(wordValue(node, name)) || 0));

function addLink(links: XMLDocument, id: string, type: string, target: string, external = false) {
  const link = links.createElementNS(RELATIONSHIPS, 'Relationship');
  link.setAttribute('Id', id);
  link.setAttribute('Type', type);
  link.setAttribute('Target', target);
  if (external) link.setAttribute('TargetMode', 'External');
  links.documentElement.append(link);
}

function addType(types: XMLDocument, path: string, type: string) {
  const entry = types.createElementNS(CONTENT_TYPES, 'Override');
  entry.setAttribute('PartName', `/${path}`);
  entry.setAttribute('ContentType', type);
  types.documentElement.append(entry);
}

function ensurePart(links: XMLDocument, types: XMLDocument, part: { path: string; type: string; link: string }, id: string) {
  addLink(links, id, part.link, part.path.replace('word/', ''));
  addType(types, part.path, part.type);
}

function property(document: XMLDocument, paragraph: Element): Element {
  const known = childOf(paragraph, 'pPr');
  if (known) return known;
  const properties = document.createElementNS(W, 'w:pPr');
  paragraph.prepend(properties);
  return properties;
}

/** Adds the styles of one document to another. A style that shares a name but looks different is kept under a new name. */
function mergeStyles(base: XMLDocument, added: XMLDocument, tag: string): { names: Map<string, string>; plain: string } {
  const root = base.documentElement;
  const known = new Map(childrenOf(root, 'style').map((style) => [wordValue(style, 'styleId'), style]));
  const incoming = childrenOf(added.documentElement, 'style');
  const sameDefaults = text(childOf(base.documentElement, 'docDefaults')) === text(childOf(added.documentElement, 'docDefaults'));
  const names = new Map<string, string>();
  const isPlain = (style: Element) => wordValue(style, 'type') === 'paragraph' && wordValue(style, 'default') === '1';
  let plain = '';
  for (const style of incoming) {
    const id = wordValue(style, 'styleId');
    const match = known.get(id);
    const isDefault = /^(?:1|true)$/.test(wordValue(style, 'default'));
    if (match && isDefault && !isPlain(style)) continue;
    // A list style is kept apart even when it looks the same, or its numbers would carry on from the first document.
    const settings = childOf(style, 'pPr');
    const isList = Boolean(childOf(settings, 'numPr')) && !childOf(settings, 'outlineLvl');
    if (match && !isList && text(match) === text(style) && (sameDefaults || !isPlain(style))) continue;
    if (match) names.set(id, `${id}${tag}`);
  }
  // A style built on a renamed one has to follow it.
  for (let changed = true; changed;) {
    changed = false;
    for (const style of incoming) {
      const id = wordValue(style, 'styleId');
      if (known.has(id) && !names.has(id) && names.has(wordValue(childOf(style, 'basedOn'))) && !/^(?:1|true)$/.test(wordValue(style, 'default'))) {
        names.set(id, `${id}${tag}`);
        changed = true;
      }
    }
  }
  for (const style of incoming) {
    const id = wordValue(style, 'styleId');
    if (known.has(id) && !names.has(id)) continue;
    const copy = base.importNode(style, true);
    for (const link of ['basedOn', 'next', 'link']) {
      const target = childOf(copy, link);
      if (target && names.has(wordValue(target))) target.setAttributeNS(W, 'w:val', names.get(wordValue(target))!);
    }
    if (names.has(id)) {
      copy.setAttributeNS(W, 'w:styleId', names.get(id)!);
      const name = childOf(copy, 'name');
      name?.setAttributeNS(W, 'w:val', `${wordValue(name)}${tag}`);
      copy.setAttributeNS(W, 'w:customStyle', '1');
      copy.removeAttributeNS(W, 'default');
      if (isPlain(style)) {
        plain = names.get(id)!;
        if (!sameDefaults) {
          const defaults = childOf(added.documentElement, 'docDefaults');
          for (const [holder, kind] of [['pPrDefault', 'pPr'], ['rPrDefault', 'rPr']]) {
            const wanted = childOf(childOf(defaults, holder), kind);
            if (!wanted) continue;
            let own = childOf(copy, kind);
            if (!own) {
              own = base.createElementNS(W, `w:${kind}`);
              if (kind === 'pPr' && childOf(copy, 'rPr')) childOf(copy, 'rPr')!.before(own);
              else copy.append(own);
            }
            for (const setting of childrenOf(wanted)) if (!childOf(own, setting.localName)) own.append(base.importNode(setting, true));
          }
        }
      }
    }
    root.append(copy);
  }
  return { names, plain };
}

function mergeNumbering(base: XMLDocument, added: XMLDocument, styles: ReadonlyMap<string, string>): Map<string, string> {
  const root = base.documentElement;
  const firstList = highest(allNamed(base, 'abstractNum'), 'abstractNumId') + 1;
  const firstNumber = highest(allNamed(base, 'num'), 'numId') + 1;
  const numbers = new Map<string, string>();
  const firstNum = childOf(root, 'num');
  for (const list of childrenOf(added.documentElement, 'abstractNum')) {
    const copy = base.importNode(list, true);
    copy.setAttributeNS(W, 'w:abstractNumId', String(firstList + Number(wordValue(list, 'abstractNumId'))));
    // Word joins lists that carry the same mark, so an added list must not keep it.
    childOf(copy, 'nsid')?.remove();
    allNamed(copy, 'lvlPicBulletId').forEach((picture) => picture.remove());
    allNamed(copy, 'pStyle').forEach((style) => { if (styles.has(wordValue(style))) style.setAttributeNS(W, 'w:val', styles.get(wordValue(style))!); });
    if (firstNum) firstNum.before(copy);
    else root.append(copy);
  }
  for (const number of childrenOf(added.documentElement, 'num')) {
    const copy = base.importNode(number, true);
    const next = String(firstNumber + Number(wordValue(number, 'numId')));
    numbers.set(wordValue(number, 'numId'), next);
    copy.setAttributeNS(W, 'w:numId', next);
    const list = childOf(copy, 'abstractNumId');
    list?.setAttributeNS(W, 'w:val', String(firstList + Number(wordValue(list))));
    root.append(copy);
  }
  return numbers;
}

/** Points the content of an added document at its renamed styles, lists, pictures and notes. */
function updateContent(root: Element, maps: { styles: Map<string, string>; plain: string; numbers: Map<string, string>; links?: Map<string, string>; notes: Map<string, number> }, offset: number) {
  const document = root.ownerDocument as XMLDocument;
  for (const name of ['pStyle', 'rStyle', 'tblStyle']) {
    allNamed(root, name).forEach((style) => { if (maps.styles.has(wordValue(style))) style.setAttributeNS(W, 'w:val', maps.styles.get(wordValue(style))!); });
  }
  if (maps.plain) {
    for (const paragraph of allNamed(root, 'p')) {
      const properties = property(document, paragraph);
      if (childOf(properties, 'pStyle')) continue;
      const style = document.createElementNS(W, 'w:pStyle');
      style.setAttributeNS(W, 'w:val', maps.plain);
      properties.prepend(style);
    }
  }
  allNamed(root, 'numId').forEach((number) => { if (maps.numbers.has(wordValue(number))) number.setAttributeNS(W, 'w:val', maps.numbers.get(wordValue(number))!); });
  maps.notes.forEach((shift, mark) => allNamed(root, mark).forEach((note) => note.setAttributeNS(W, 'w:id', String(Number(wordValue(note, 'id')) + shift))));
  for (const name of ['commentRangeStart', 'commentRangeEnd', 'commentReference']) allNamed(root, name).forEach((comment) => comment.remove());
  for (const name of ['bookmarkStart', 'bookmarkEnd']) allNamed(root, name).forEach((mark) => mark.setAttributeNS(W, 'w:id', String(Number(wordValue(mark, 'id')) + offset)));
  for (const element of [root, ...Array.from(root.getElementsByTagName('*'))]) {
    if (element.localName === 'docPr' && element.hasAttribute('id')) element.setAttribute('id', String(Number(element.getAttribute('id')) + offset));
    if (!maps.links) continue;
    for (const attribute of Array.from(element.attributes)) {
      if (attribute.namespaceURI === R && maps.links.has(attribute.value)) attribute.value = maps.links.get(attribute.value)!;
    }
  }
}

/** Joins Word documents and keeps their pictures, tables, styles, lists, notes, headers, footers and page setup. */
export async function mergeDocxPackages(packages: readonly ZipArchive[]): Promise<Blob> {
  const [zip, ...others] = packages;
  const document = await readXml(zip, 'word/document.xml');
  const links = await readXml(zip, 'word/_rels/document.xml.rels');
  const types = await readXml(zip, '[Content_Types].xml');
  if (!document || !links || !types) throw new Error('The first file is not a complete Word document.');
  const styles = await readXml(zip, 'word/styles.xml');
  const body = documentBody(document);

  for (const [index, other] of others.entries()) {
    const tag = ` (${index + 2})`;
    const folder = `word/part${index + 2}/`;
    const offset = (index + 1) * 100000;
    const nextDocument = await readXml(other, 'word/document.xml');
    const nextLinks = await readXml(other, 'word/_rels/document.xml.rels');
    const nextTypes = await readXml(other, '[Content_Types].xml');
    if (!nextDocument || !nextLinks || !nextTypes) throw new Error('One of the files is not a complete Word document.');

    const nextStyles = await readXml(other, 'word/styles.xml');
    const merged = styles && nextStyles ? mergeStyles(styles, nextStyles, tag.replace(/[ ()]/g, (letter) => (letter === ' ' ? '-' : ''))) : { names: new Map<string, string>(), plain: '' };

    let numbers = new Map<string, string>();
    const nextNumbering = await readXml(other, NUMBERING_PART.path);
    if (nextNumbering) {
      let numbering = await readXml(zip, NUMBERING_PART.path);
      if (!numbering) {
        numbering = newDocument(NUMBERING_PART.root);
        ensurePart(links, types, NUMBERING_PART, `numbering${index + 2}`);
      }
      numbers = mergeNumbering(numbering, nextNumbering, merged.names);
      writeXml(zip, NUMBERING_PART.path, numbering);
    }
    if (styles) childrenOf(styles.documentElement, 'style').filter((style) => [...merged.names.values()].includes(wordValue(style, 'styleId'))).forEach((style) => {
      allNamed(style, 'numId').forEach((number) => { if (numbers.has(wordValue(number))) number.setAttributeNS(W, 'w:val', numbers.get(wordValue(number))!); });
    });

    // Pictures, charts, headers and footers move as one folder, so the links between them still work.
    const copied = Object.keys(other.files).filter((name) => name.startsWith('word/') && !other.files[name].dir && !SHARED_PARTS.test(name));
    for (const name of copied) zip.file(name.replace('word/', folder), await other.file(name)!.async('uint8array'));
    const defaults = new Set(childrenOf(types.documentElement, 'Default').map((entry) => entry.getAttribute('Extension')?.toLowerCase()));
    for (const entry of childrenOf(nextTypes.documentElement, 'Default')) {
      if (defaults.has(entry.getAttribute('Extension')?.toLowerCase())) continue;
      const first = childOf(types.documentElement, 'Override');
      const copy = types.importNode(entry, true);
      if (first) first.before(copy);
      else types.documentElement.append(copy);
    }
    for (const entry of childrenOf(nextTypes.documentElement, 'Override')) {
      const name = (entry.getAttribute('PartName') ?? '').slice(1);
      if (copied.includes(name)) addType(types, name.replace('word/', folder), entry.getAttribute('ContentType') ?? '');
    }
    const linkNames = new Map<string, string>();
    for (const link of childrenOf(nextLinks.documentElement, 'Relationship')) {
      const type = link.getAttribute('Type') ?? '';
      if (!COPIED_LINKS.test(type)) continue;
      const external = link.getAttribute('TargetMode') === 'External';
      const target = link.getAttribute('Target') ?? '';
      const id = `part${index + 2}${link.getAttribute('Id')}`;
      linkNames.set(link.getAttribute('Id') ?? '', id);
      addLink(links, id, type, external ? target : target.startsWith('/word/') ? `/${folder}${target.slice(6)}` : `part${index + 2}/${target}`, external);
    }

    const notes = new Map<string, number>();
    const maps = { styles: merged.names, plain: merged.plain, numbers, notes };
    for (const part of NOTES) {
      const nextNotes = await readXml(other, part.path);
      if (!nextNotes || !allNamed(nextDocument, part.mark).length) continue;
      let base = await readXml(zip, part.path);
      if (!base) {
        base = newDocument(part.root);
        ensurePart(links, types, part, `${part.root}${index + 2}`);
        // The first two entries draw the line above the notes.
        childrenOf(nextNotes.documentElement).filter((note) => wordValue(note, 'type')).forEach((note) => base!.documentElement.append(base!.importNode(note, true)));
      }
      const shift = highest(childrenOf(base.documentElement), 'id') + 1;
      notes.set(part.mark, shift);
      for (const note of childrenOf(nextNotes.documentElement).filter((item) => !wordValue(item, 'type'))) {
        const copy = base.importNode(note, true);
        copy.setAttributeNS(W, 'w:id', String(Number(wordValue(note, 'id')) + shift));
        updateContent(copy, { ...maps, notes: new Map() }, offset);
        base.documentElement.append(copy);
      }
      writeXml(zip, part.path, base);
    }
    for (const name of copied.filter((entry) => /^word\/(?:header|footer)\d*\.xml$/.test(entry))) {
      const part = await readXml(other, name);
      if (!part) continue;
      updateContent(part.documentElement, { ...maps, notes: new Map() }, offset);
      writeXml(zip, name.replace('word/', folder), part);
    }

    // Prefixes used by newer drawing features must stay declared at the top of the file.
    for (const attribute of Array.from(nextDocument.documentElement.attributes)) {
      if (attribute.name.startsWith('xmlns:') && !document.documentElement.hasAttribute(attribute.name)) document.documentElement.setAttributeNS('http://www.w3.org/2000/xmlns/', attribute.name, attribute.value);
    }

    // The page setup of the text so far moves into a paragraph, so the next document can have its own.
    const setup = childrenOf(body, 'sectPr').pop();
    const incoming = childrenOf(documentBody(nextDocument)).map((node) => document.importNode(node, true));
    const nextSetups = incoming.flatMap((node) => (node.localName === 'sectPr' ? [node] : allNamed(node, 'sectPr')));
    const last = childrenOf(body).filter((item) => item !== setup).pop();
    if (setup && last && last.localName === 'p' && !allNamed(last, 'sectPr').length) property(document, last).append(setup);
    else if (setup) {
      const ending = document.createElementNS(W, 'w:p');
      const properties = document.createElementNS(W, 'w:pPr');
      const spacing = document.createElementNS(W, 'w:spacing');
      for (const [name, value] of [['before', '0'], ['after', '0'], ['line', '20'], ['lineRule', 'exact']]) spacing.setAttributeNS(W, `w:${name}`, value);
      properties.append(spacing, setup);
      ending.append(properties);
      body.append(ending);
    }
    for (const node of incoming) {
      updateContent(node, { ...maps, links: linkNames }, offset);
      body.append(node);
    }
    // Without its own header, a section repeats the header of the section before it.
    const firstSetup = nextSetups[0];
    if (firstSetup && setup) {
      for (const kind of ['header', 'footer']) {
        if (!childOf(setup, `${kind}Reference`) || childOf(firstSetup, `${kind}Reference`)) continue;
        const path = `${folder}empty-${kind}.xml`;
        zip.file(path, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:${kind === 'header' ? 'hdr' : 'ftr'} xmlns:w="${W}"><w:p/></w:${kind === 'header' ? 'hdr' : 'ftr'}>`);
        addType(types, path, `application/vnd.openxmlformats-officedocument.wordprocessingml.${kind}+xml`);
        const id = `part${index + 2}empty${kind}`;
        addLink(links, id, `${R}/${kind}`, path.replace('word/', ''));
        const usedKinds = childrenOf(setup, `${kind}Reference`).map((reference) => wordValue(reference, 'type') || 'default');
        for (const type of new Set(usedKinds)) {
          const reference = document.createElementNS(W, `w:${kind}Reference`);
          reference.setAttributeNS(W, 'w:type', type);
          reference.setAttributeNS(R, 'r:id', id);
          firstSetup.prepend(reference);
        }
      }
    }
  }

  writeXml(zip, 'word/document.xml', document);
  writeXml(zip, 'word/_rels/document.xml.rels', links);
  writeXml(zip, '[Content_Types].xml', types);
  if (styles) writeXml(zip, 'word/styles.xml', styles);
  return saveDocx(zip);
}
