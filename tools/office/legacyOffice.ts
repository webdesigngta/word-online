interface OfficeParser {
  parseOffice: (input: ArrayBuffer, options?: Record<string, unknown>) => Promise<LegacyDocument>;
}

export interface LegacyNode {
  type?: string;
  text?: string;
  children?: LegacyNode[];
  formatting?: { bold?: boolean; italic?: boolean; underline?: boolean; strikethrough?: boolean; subscript?: boolean; superscript?: boolean; color?: string; backgroundColor?: string; size?: string };
  metadata?: { level?: number; alignment?: string; listType?: string; indentation?: number; listId?: string; colSpan?: number; rowSpan?: number };
}

export interface LegacyDocument {
  content?: LegacyNode[];
  toText: () => string;
}

const SOURCE = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/vendor/officeparser.browser.js`;
let loading: Promise<OfficeParser> | null = null;

/** Loads the reader for old .doc and .ppt files. It is large, so it only loads when one is opened. */
function loadParser(): Promise<OfficeParser> {
  loading ??= new Promise<OfficeParser>((resolve, reject) => {
    const parser = () => (window as unknown as { officeParser?: OfficeParser }).officeParser;
    const ready = parser();
    if (ready) { resolve(ready); return; }
    const script = document.createElement('script');
    script.src = SOURCE;
    script.async = true;
    script.addEventListener('load', () => {
      const loaded = parser();
      if (loaded) resolve(loaded);
      else reject(new Error('This tool could not load. Please refresh the page and try again.'));
    }, { once: true });
    script.addEventListener('error', () => reject(new Error('This tool could not load. Check your connection and try again.')), { once: true });
    document.head.appendChild(script);
  }).catch((error) => {
    loading = null;
    throw error;
  });
  return loading;
}

export function cleanText(value: string): string {
  return value.replace(/\r/g, '').replace(/[\t ]+\n/g, '\n').replace(/\n{4,}/g, '\n\n\n').trim();
}

export async function parseLegacyOffice(file: File): Promise<{ document: LegacyDocument; text: string }> {
  const parser = await loadParser();
  const document = await parser.parseOffice(await file.arrayBuffer(), { ocr: false, extractAttachments: false, outputErrorToConsole: false });
  const text = cleanText(document.toText?.() || '');
  if (!text) throw new Error('We could not find any readable text in this file.');
  return { document, text };
}

const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inlineHtml(nodes: readonly LegacyNode[]): string {
  let link = '';
  return nodes.map((node) => {
    if (node.children?.length && !node.formatting && node.type !== 'text') return inlineHtml(node.children);
    let value = node.text ?? '';
    // The old format keeps a link's address inside the text, in front of the words it belongs to.
    const field = /\s?HYPERLINK\s+(?:\\l\s+)?"([^"]*)"(?:\s+\\[a-z]+(?:\s+"[^"]*")?)*\s?/i.exec(value);
    let before = '';
    if (field) {
      before = escapeHtml(`${value.slice(0, field.index)}${field.index ? ' ' : ''}`);
      value = value.slice(field.index + field[0].length);
      link = /^(?:https?:|mailto:)/i.test(field[1]) ? field[1] : '';
    }
    value = value.replace(/\s?\b(?:PAGEREF|TOC|REF|SEQ|INCLUDEPICTURE|MERGEFORMAT)\b\s+(?:\\?[*\w"]+\s*)*/g, (match) => (/\\/.test(match) ? '' : match));
    if (!value) return before;
    const style = node.formatting ?? {};
    const color = /^#[0-9a-f]{6}$/i.test(style.color ?? '') && !/^#000000$/.test(style.color!) && !(!style.backgroundColor && /^#f[0-9a-f]f[0-9a-f]f[0-9a-f]$/i.test(style.color!)) ? style.color : ''; // White words are for a dark cell, which old files do not pass on.
    const size = parseFloat(style.size ?? '');
    let html = escapeHtml(value).replace(/\n/g, '<br>');
    if (style.superscript) html = `<sup>${html}</sup>`;
    if (style.subscript) html = `<sub>${html}</sub>`;
    if (style.strikethrough) html = `<s>${html}</s>`;
    if (style.underline) html = `<u>${html}</u>`;
    if (style.italic) html = `<em>${html}</em>`;
    if (style.bold) html = `<strong>${html}</strong>`;
    const css = [color && `color:${color}`, size >= 14 && `font-size:${size}pt`].filter(Boolean).join(';');
    if (css) html = `<span style="${css}">${html}</span>`;
    if (link && (style.underline || color || field)) {
      const [, words, rest] = /^([\s\S]*?)([.,;:!?)]*\s*)$/.exec(value)!;
      return `${before}<a href="${escapeHtml(link)}">${escapeHtml(words)}</a>${escapeHtml(rest)}`;
    }
    link = '';
    return before + html;
  }).join('').replace(/<\/a><a href="[^"]*">/g, '');
}

function blockHtml(nodes: readonly LegacyNode[]): string {
  const parts: string[] = [];
  for (let index = 0; index < nodes.length; index += 1) {
    const node = nodes[index];
    const children = node.children?.length ? node.children : [{ type: 'text', text: node.text ?? '' }];
    const align = /^(?:center|right|justify)$/.test(node.metadata?.alignment ?? '') ? ` style="text-align:${node.metadata!.alignment}"` : '';
    if (node.type === 'heading') {
      const level = Math.min(6, Math.max(1, node.metadata?.level ?? 1));
      parts.push(`<h${level}${align}>${inlineHtml(children)}</h${level}>`);
    } else if (node.type === 'list') {
      const ordered = node.metadata?.listType === 'ordered';
      const items: string[] = [];
      while (index < nodes.length && nodes[index].type === 'list' && (nodes[index].metadata?.listType === 'ordered') === ordered && (!ordered || nodes[index].metadata?.listId === node.metadata?.listId)) {
        const item = nodes[index];
        const indent = Math.min(8, item.metadata?.indentation ?? 0);
        const tag = ordered ? 'ol' : 'ul';
        items.push(`${`<${tag}>`.repeat(indent)}<li>${inlineHtml(item.children ?? [{ text: item.text }])}</li>${`</${tag}>`.repeat(indent)}`);
        index += 1;
      }
      index -= 1;
      parts.push(`<${ordered ? 'ol' : 'ul'}>${items.join('')}</${ordered ? 'ol' : 'ul'}>`);
    } else if (node.type === 'table') {
      const rows = (node.children ?? []).map((row) => {
        const cells = (row.children ?? []).map((cell) => {
          const inner = cell.children ?? [];
          const content = inner.some((item) => item.type !== 'text') ? blockHtml(inner) : inlineHtml(inner);
          const span = cell.metadata?.colSpan ?? 1;
          return `<td${span > 1 ? ` colspan="${span}"` : ''}>${content}</td>`;
        });
        return `<tr>${cells.join('')}</tr>`;
      });
      parts.push(`<table><tbody>${rows.join('')}</tbody></table>`);
    } else {
      const html = inlineHtml(children);
      if (html.replace(/<[^>]+>/g, '').trim()) parts.push(`<p${align}>${html}</p>`);
    }
  }
  return parts.join('');
}

/** Reads an old .doc file as HTML, with its headings, lists, tables, links and text styles. */
export async function legacyDocHtml(file: File): Promise<string> {
  const { document, text } = await parseLegacyOffice(file);
  const html = blockHtml(document.content ?? []);
  // Some very old files only give up their plain text.
  return html.replace(/<[^>]+>/g, '').trim() ? html : text.split(/\n{2,}/).map((part) => `<p>${escapeHtml(part).replace(/\n/g, '<br>')}</p>`).join('');
}
