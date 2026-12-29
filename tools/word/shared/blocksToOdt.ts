import type { Block, InlineStyle, Paragraph, Piece, Table, TableCell } from './htmlBlocks';

const ODT_TYPE = 'application/vnd.oasis.opendocument.text';
const CONTROL_LETTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g;
const NAMESPACES = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0" xmlns:dc="http://purl.org/dc/elements/1.1/" office:version="1.2"';
const HEADING_SIZES = [18, 15, 13, 12, 11, 11];

const escapeXml = (value: string) => value.replace(CONTROL_LETTERS, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
/** ODT joins repeated spaces unless they are written as their own mark. */
const escapeText = (value: string) => escapeXml(value).replace(/\t/g, '<text:tab/>').replace(/ {2,}/g, (spaces) => ` <text:s text:c="${spaces.length - 1}"/>`);

export async function blocksToOdt(blocks: readonly Block[]): Promise<Blob> {
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  const manifest = [`<manifest:file-entry manifest:full-path="/" manifest:version="1.2" manifest:media-type="${ODT_TYPE}"/>`];
  const automatic: string[] = [];
  const known = new Map<string, string>();
  const styleName = (family: 'text' | 'paragraph' | 'table-cell' | 'table-column', properties: string, parent = '') => {
    const key = `${family}|${parent}|${properties}`;
    let name = known.get(key);
    if (!name) {
      name = `${{ text: 'T', paragraph: 'P', 'table-cell': 'C', 'table-column': 'W' }[family]}${known.size + 1}`;
      known.set(key, name);
      automatic.push(`<style:style style:name="${name}" style:family="${family}"${parent ? ` style:parent-style-name="${parent}"` : ''}>${properties}</style:style>`);
    }
    return name;
  };
  let pictures = 0;
  let tables = 0;

  const textProperties = (style: InlineStyle) => [
    style.bold && 'fo:font-weight="bold"', style.italic && 'fo:font-style="italic"',
    (style.underline || style.link) && 'style:text-underline-style="solid" style:text-underline-width="auto" style:text-underline-color="font-color"',
    style.strike && 'style:text-line-through-style="solid"',
    style.raised && `style:text-position="${style.raised} 58%"`,
    (style.color || style.link) && `fo:color="#${style.color ?? '0563C1'}"`,
    style.background && `fo:background-color="#${style.background}"`,
    style.size && `fo:font-size="${style.size}pt"`,
    style.font && `fo:font-family="${escapeXml(style.font)}"`,
  ].filter(Boolean).join(' ');

  const piece = (item: Piece): string => {
    if (item.kind === 'break') return '<text:line-break/>';
    if (item.kind === 'picture') {
      pictures += 1;
      const path = `Pictures/picture${pictures}.${item.type}`;
      zip.file(path, item.data);
      manifest.push(`<manifest:file-entry manifest:full-path="${path}" manifest:media-type="image/${item.type === 'jpg' ? 'jpeg' : item.type}"/>`);
      return `<draw:frame draw:name="Picture ${pictures}" text:anchor-type="as-char" svg:width="${(item.width / 96).toFixed(3)}in" svg:height="${(item.height / 96).toFixed(3)}in"><draw:image xlink:href="${path}" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad"/>${item.alt ? `<svg:desc>${escapeXml(item.alt)}</svg:desc>` : ''}</draw:frame>`;
    }
    const properties = textProperties(item);
    const text = escapeText(item.text);
    const span = properties ? `<text:span text:style-name="${styleName('text', `<style:text-properties ${properties}/>`)}">${text}</text:span>` : text;
    return item.link ? `<text:a xlink:type="simple" xlink:href="${escapeXml(item.link)}">${span}</text:a>` : span;
  };

  const paragraph = (block: Paragraph): string => {
    const layout = [block.align && `fo:text-align="${{ left: 'start', center: 'center', right: 'end', justify: 'justify' }[block.align]}"`, block.quote && 'fo:margin-left="0.35in" fo:margin-right="0.35in"'].filter(Boolean).join(' ');
    const parent = block.heading ? `Heading_20_${block.heading}` : 'Standard';
    const name = layout ? styleName('paragraph', `<style:paragraph-properties ${layout}/>`, parent) : parent;
    const content = block.pieces.map(piece).join('');
    return block.heading ? `<text:h text:style-name="${name}" text:outline-level="${block.heading}">${content}</text:h>` : `<text:p text:style-name="${name}">${content}</text:p>`;
  };

  const cellStyle = (cell: TableCell | undefined, borderless?: boolean) => {
    if (!borderless && !cell?.background) return cell?.header ? 'HeadCell' : 'Cell';
    const properties = `fo:padding="0.05in" fo:border="${borderless ? 'none' : '0.5pt solid #bfbfbf'}"${cell?.background ? ` fo:background-color="#${cell.background}"` : ''}`;
    return styleName('table-cell', `<style:table-cell-properties ${properties}/>`);
  };
  const tableColumns = (block: Table) => (block.widths?.length === block.columns
    ? block.widths.map((width) => `<table:table-column table:style-name="${styleName('table-column', `<style:table-column-properties style:column-width="${(width * 6.5).toFixed(3)}in"/>`)}"/>`).join('')
    : `<table:table-column table:number-columns-repeated="${block.columns}"/>`);

  const convert = (items: readonly Block[]): string => {
    const parts: string[] = [];
    for (let index = 0; index < items.length; index += 1) {
      const block = items[index];
      if (block.kind === 'line') parts.push(`<text:p text:style-name="${styleName('paragraph', '<style:paragraph-properties fo:border-bottom="0.75pt solid #bfbfbf"/>', 'Standard')}"/>`);
      else if (block.kind === 'page-break') parts.push(`<text:p text:style-name="${styleName('paragraph', '<style:paragraph-properties fo:break-before="page"/>', 'Standard')}"/>`);
      else if (block.kind === 'table') {
        tables += 1;
        const covered = new Map<number, number>();
        const rows = block.rows.map((row) => {
          let position = 0;
          let content = '';
          const cells = [...row];
          while (position < block.columns) {
            const left = covered.get(position) ?? 0;
            if (left > 0) {
              covered.set(position, left - 1);
              content += '<table:covered-table-cell/>';
              position += 1;
              continue;
            }
            const cell = cells.shift();
            const span = Math.min(cell?.columns ?? 1, block.columns - position);
            const attributes = `${span > 1 ? ` table:number-columns-spanned="${span}"` : ''}${cell && cell.rows > 1 ? ` table:number-rows-spanned="${cell.rows}"` : ''}`;
            content += `<table:table-cell table:style-name="${cellStyle(cell, block.borderless)}" office:value-type="string"${attributes}>${(cell && convert(cell.blocks)) || '<text:p text:style-name="Standard"/>'}</table:table-cell>`;
            for (let offset = 0; offset < span; offset += 1) {
              if (cell && cell.rows > 1) covered.set(position + offset, cell.rows - 1);
              if (offset) content += '<table:covered-table-cell/>';
            }
            position += span;
          }
          return `<table:table-row>${content}</table:table-row>`;
        });
        parts.push(`<table:table table:name="Table${tables}" table:style-name="Table">${tableColumns(block)}${rows.join('')}</table:table><text:p text:style-name="Standard"/>`);
      } else if (block.list) {
        // Neighbouring items of one list go together, or numbering would start again at every item.
        const run: Paragraph[] = [];
        while (index < items.length) {
          const next = items[index];
          if (next.kind !== 'paragraph' || !next.list || next.list.id !== block.list.id) break;
          run.push(next);
          index += 1;
        }
        index -= 1;
        const nest = (from: number, level: number): [string, number] => {
          let body = '';
          let at = from;
          while (at < run.length && run[at].list!.level >= level) {
            let item = '';
            if (run[at].list!.level === level) { item = paragraph(run[at]); at += 1; }
            while (at < run.length && run[at].list!.level > level) {
              const [inner, end] = nest(at, level + 1);
              item += inner;
              at = end;
            }
            body += `<text:list-item>${item}</text:list-item>`;
          }
          return [`<text:list${level === 0 ? ` text:style-name="${run[0].list!.ordered ? 'Numbers' : 'Bullets'}"` : ''}>${body}</text:list>`, at];
        };
        parts.push(nest(0, 0)[0]);
      } else parts.push(paragraph(block));
    }
    return parts.join('');
  };

  const body = convert(blocks);
  const level = (index: number, ordered: boolean) => {
    const layout = `<style:list-level-properties text:list-level-position-and-space-mode="label-alignment"><style:list-level-label-alignment text:label-followed-by="listtab" fo:text-indent="-0.25in" fo:margin-left="${(0.5 + index * 0.25).toFixed(2)}in"/></style:list-level-properties>`;
    return ordered
      ? `<text:list-level-style-number text:level="${index + 1}" style:num-suffix="." style:num-format="${['1', 'a', 'i'][index % 3]}">${layout}</text:list-level-style-number>`
      : `<text:list-level-style-bullet text:level="${index + 1}" text:bullet-char="${['\u2022', '\u25e6', '\u25aa'][index % 3]}">${layout}</text:list-level-style-bullet>`;
  };
  const lists = [false, true].map((ordered) => `<text:list-style style:name="${ordered ? 'Numbers' : 'Bullets'}">${Array.from({ length: 9 }, (_, index) => level(index, ordered)).join('')}</text:list-style>`).join('');
  const cell = (name: string, extra = '') => `<style:style style:name="${name}" style:family="table-cell"><style:table-cell-properties fo:padding="0.05in" fo:border="0.5pt solid #bfbfbf"${extra}/></style:style>`;

  const content = `<?xml version="1.0" encoding="UTF-8"?><office:document-content ${NAMESPACES}><office:automatic-styles>${lists}${cell('Cell')}${cell('HeadCell', ' fo:background-color="#f2f4f7"')}<style:style style:name="Table" style:family="table"><style:table-properties style:width="6.5in" table:align="left"/></style:style>${automatic.join('')}</office:automatic-styles><office:body><office:text>${body}</office:text></office:body></office:document-content>`;
  const headings = HEADING_SIZES.map((size, index) => `<style:style style:name="Heading_20_${index + 1}" style:display-name="Heading ${index + 1}" style:family="paragraph" style:parent-style-name="Standard" style:next-style-name="Standard" style:default-outline-level="${index + 1}"><style:paragraph-properties fo:margin-top="0.14in" fo:margin-bottom="0.06in" fo:keep-with-next="always"/><style:text-properties fo:font-size="${size}pt" fo:font-weight="bold" fo:color="#1f2a44"/></style:style>`).join('');
  const styles = `<?xml version="1.0" encoding="UTF-8"?><office:document-styles ${NAMESPACES}><office:styles><style:default-style style:family="paragraph"><style:text-properties fo:font-family="Calibri, Carlito, Arial" fo:font-size="11pt"/></style:default-style><style:style style:name="Standard" style:family="paragraph" style:class="text"><style:paragraph-properties fo:margin-bottom="0.08in" fo:line-height="115%"/></style:style>${headings}</office:styles><office:automatic-styles><style:page-layout style:name="Page"><style:page-layout-properties fo:page-width="8.5in" fo:page-height="11in" fo:margin="1in"/></style:page-layout></office:automatic-styles><office:master-styles><style:master-page style:name="Standard" style:page-layout-name="Page"/></office:master-styles></office:document-styles>`;
  const meta = `<?xml version="1.0" encoding="UTF-8"?><office:document-meta ${NAMESPACES}><office:meta><meta:generator>Doc321</meta:generator></office:meta></office:document-meta>`;
  for (const name of ['content.xml', 'styles.xml', 'meta.xml']) manifest.push(`<manifest:file-entry manifest:full-path="${name}" manifest:media-type="text/xml"/>`);

  // The format asks for this entry first and uncompressed. JSZip writes files in the order they were added.
  const output = new JSZip();
  output.file('mimetype', ODT_TYPE, { compression: 'STORE' });
  const add = (name: string, data: string) => output.file(name, data, { createFolders: false });
  add('content.xml', content);
  add('styles.xml', styles);
  add('meta.xml', meta);
  for (const name of Object.keys(zip.files).filter((entry) => !zip.files[entry].dir)) output.file(name, await zip.file(name)!.async('uint8array'), { createFolders: false });
  add('META-INF/manifest.xml', `<?xml version="1.0" encoding="UTF-8"?><manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">${manifest.join('')}</manifest:manifest>`);
  return output.generateAsync({ type: 'blob', mimeType: ODT_TYPE, compression: 'DEFLATE' });
}
