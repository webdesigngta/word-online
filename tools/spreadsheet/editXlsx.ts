const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export interface CellChange { row: number; column: number; value: string }

export function columnLabel(index: number): string {
  let label = '';
  for (let value = index + 1; value > 0; value = Math.floor((value - 1) / 26)) label = String.fromCharCode(65 + ((value - 1) % 26)) + label;
  return label;
}

function columnIndex(reference: string): number {
  return [...reference.replace(/\d+$/, '')].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1;
}

/** Reads "1,240", "$5.50" and "12%" as numbers. Codes such as 00123 stay as text. */
function numberIn(value: string): number | null {
  const match = /^(-?)[$\u20ac\u00a3]?(-?)((?:\d{1,3}(?:,\d{3})+|\d{1,15})(?:\.\d+)?)(%?)$/.exec(value.trim());
  if (!match || /^0\d/.test(match[3])) return null;
  const number = Number(match[3].replace(/,/g, '')) * (match[1] || match[2] ? -1 : 1);
  return match[4] ? Number((number / 100).toPrecision(15)) : number;
}

/** Changes cells inside the original workbook, so its other sheets, formulas, colors and charts stay as they were. */
export async function editXlsx(data: ArrayBuffer, changes: ReadonlyMap<string, readonly CellChange[]>): Promise<Blob> {
  const zip = await (await import('jszip')).default.loadAsync(data);
  const parse = async (path: string) => {
    const text = await zip.file(path)?.async('string');
    if (!text) throw new Error('This workbook could not be read.');
    return new DOMParser().parseFromString(text, 'application/xml');
  };
  const write = (path: string, document: XMLDocument) => {
    const xml = new XMLSerializer().serializeToString(document);
    zip.file(path, xml.startsWith('<?xml') ? xml : `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n${xml}`);
  };
  const workbook = await parse('xl/workbook.xml');
  const links = await parse('xl/_rels/workbook.xml.rels');
  const targets = new Map(Array.from(links.documentElement.children).map((link) => [link.getAttribute('Id'), link.getAttribute('Target') ?? '']));

  for (const sheet of Array.from(workbook.getElementsByTagNameNS(MAIN, 'sheet'))) {
    const list = changes.get(sheet.getAttribute('name') ?? '');
    if (!list?.length) continue;
    const target = targets.get(sheet.getAttributeNS(R, 'id')) ?? '';
    const path = target.startsWith('/') ? target.slice(1) : `xl/${target}`;
    const document = await parse(path);
    const body = document.getElementsByTagNameNS(MAIN, 'sheetData')[0];
    const rows = new Map(Array.from(body.children).map((row) => [Number(row.getAttribute('r')), row]));
    for (const change of [...list].sort((a, b) => a.row - b.row || a.column - b.column)) {
      const number = change.row + 1;
      let row = rows.get(number);
      if (!row) {
        row = document.createElementNS(MAIN, 'row');
        row.setAttribute('r', String(number));
        const next = Array.from(body.children).find((item) => Number(item.getAttribute('r')) > number) ?? null;
        body.insertBefore(row, next);
        rows.set(number, row);
      }
      row.removeAttribute('spans');
      const reference = `${columnLabel(change.column)}${number}`;
      let cell = Array.from(row.children).find((item) => item.getAttribute('r') === reference);
      if (!cell) {
        cell = document.createElementNS(MAIN, 'c');
        cell.setAttribute('r', reference);
        const next = Array.from(row.children).find((item) => columnIndex(item.getAttribute('r') ?? '') > change.column) ?? null;
        row.insertBefore(cell, next);
      }
      cell.replaceChildren();
      cell.removeAttribute('t');
      if (!change.value) continue;
      const amount = numberIn(change.value);
      if (amount !== null) {
        const value = document.createElementNS(MAIN, 'v');
        value.textContent = String(amount);
        cell.append(value);
      } else {
        cell.setAttribute('t', 'inlineStr');
        const holder = document.createElementNS(MAIN, 'is');
        const text = document.createElementNS(MAIN, 't');
        text.setAttribute('xml:space', 'preserve');
        text.textContent = change.value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
        holder.append(text);
        cell.append(holder);
      }
    }
    document.getElementsByTagNameNS(MAIN, 'dimension')[0]?.remove();
    write(path, document);
  }

  // Excel works the formulas out again when it opens the file.
  let calculation = workbook.getElementsByTagNameNS(MAIN, 'calcPr')[0];
  if (!calculation) {
    calculation = workbook.createElementNS(MAIN, 'calcPr');
    const before = ['definedNames', 'externalReferences', 'functionGroups', 'sheets'].map((name) => workbook.getElementsByTagNameNS(MAIN, name)[0]).find(Boolean);
    before?.after(calculation);
  }
  calculation.setAttribute('fullCalcOnLoad', '1');
  write('xl/workbook.xml', workbook);
  const chain = Array.from(links.documentElement.children).find((link) => /\/calcChain$/.test(link.getAttribute('Type') ?? ''));
  if (chain) {
    zip.remove('xl/calcChain.xml');
    chain.remove();
    write('xl/_rels/workbook.xml.rels', links);
    const types = await parse('[Content_Types].xml');
    Array.from(types.documentElement.children).filter((entry) => entry.getAttribute('PartName') === '/xl/calcChain.xml').forEach((entry) => entry.remove());
    write('[Content_Types].xml', types);
  }
  return zip.generateAsync({ type: 'blob', mimeType: XLSX_TYPE, compression: 'DEFLATE' });
}
