import type { WordWarning } from './wordTypes';

const IGNORED = new Set(['sequence-decls', 'forms', 'tracked-changes', 'variable-decls', 'user-field-decls', 'annotation', 'bookmark', 'bookmark-start', 'bookmark-end', 'soft-page-break', 'table-column', 'table-columns']);

export interface OdtParts {
  /** The package's styles.xml, which holds the styles that content.xml builds on. */
  styles?: Document;
  /** Picture data by its path in the package. */
  pictures?: ReadonlyMap<string, string>;
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Lengths such as 6.5in or 16.51cm, in CSS pixels. */
function pixels(value: string | null | undefined): number {
  const match = /^([\d.]+)(in|cm|mm|pt|px)$/.exec(value ?? '');
  return match ? Math.round(Number(match[1]) * { in: 96, cm: 96 / 2.54, mm: 96 / 25.4, pt: 96 / 72, px: 1 }[match[2] as 'in']) : 0;
}

export function odtContentToHtml(doc: Document, { styles, pictures = new Map() }: OdtParts = {}): { html: string; warnings: WordWarning[] } {
  const unsupported = new Set<string>();
  const sources = styles ? [styles, doc] : [doc];
  const byName = new Map<string, Element>();
  const lists = new Map<string, Element>();
  sources.forEach((source) => {
    Array.from(source.getElementsByTagName('style:style')).forEach((style) => byName.set(`${style.getAttribute('style:family')}|${style.getAttribute('style:name')}`, style));
    Array.from(source.getElementsByTagName('text:list-style')).forEach((style) => lists.set(style.getAttribute('style:name') ?? '', style));
  });
  /** Looks a setting up in a style, then in the styles it is based on. */
  const setting = (family: string, name: string | null, part: 'text' | 'paragraph' | 'table-cell' | 'table-column', key: string): string => {
    for (let depth = 0, next = name; next && depth < 10; depth += 1) {
      const style = byName.get(`${family}|${next}`);
      const value = style?.getElementsByTagName(`style:${part}-properties`)[0]?.getAttribute(key);
      if (value) return value;
      next = style?.getAttribute('style:parent-style-name') ?? null;
    }
    return '';
  };
  const isTitle = (name: string | null): boolean => {
    for (let depth = 0, next = name; next && depth < 10; depth += 1) {
      if (next === 'Title') return true;
      next = byName.get(`paragraph|${next}`)?.getAttribute('style:parent-style-name') ?? null;
    }
    return false;
  };

  const inline = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return escapeHtml(node.textContent ?? '');
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const element = node as Element;
    const name = element.localName;
    if (IGNORED.has(name)) return '';
    if (name === 's') return '\u00a0'.repeat(Math.min(200, Number(element.getAttribute('text:c')) || 1));
    if (name === 'tab') return '\t';
    if (name === 'line-break') return '<br>';
    if (name === 'frame') {
      const picture = Array.from(element.children).map((item) => pictures.get((item.getAttribute('xlink:href') ?? '').replace(/^\.\//, ''))).find(Boolean);
      const box = element.getElementsByTagName('draw:text-box')[0];
      if (box) return Array.from(box.children).map((item) => Array.from(item.childNodes).map(inline).join('')).join('<br>');
      if (!picture) {
        unsupported.add('image');
        return '';
      }
      const width = pixels(element.getAttribute('svg:width'));
      const alt = element.getElementsByTagName('svg:desc')[0]?.textContent ?? element.getElementsByTagName('svg:title')[0]?.textContent ?? '';
      return `<img src="${picture}" alt="${escapeHtml(alt)}"${width ? ` width="${width}"` : ''}>`;
    }
    let content = Array.from(element.childNodes).map(inline).join('');
    if (!content) return '';
    if (name === 'a') {
      const link = element.getAttribute('xlink:href') ?? '';
      return /^(?:https?:|mailto:)/i.test(link) ? `<a href="${escapeHtml(link)}">${content}</a>` : content;
    }
    if (name !== 'span') return content;
    const style = element.getAttribute('text:style-name');
    const get = (key: string) => setting('text', style, 'text', key);
    if (/^(?:bold|[6-9]00)$/.test(get('fo:font-weight'))) content = `<strong>${content}</strong>`;
    if (/italic|oblique/.test(get('fo:font-style'))) content = `<em>${content}</em>`;
    if (!/^(?:none)?$/.test(get('style:text-underline-style'))) content = `<u>${content}</u>`;
    if (!/^(?:none)?$/.test(get('style:text-line-through-style'))) content = `<s>${content}</s>`;
    const position = get('style:text-position');
    if (/^(?:super|[1-9])/.test(position)) content = `<sup>${content}</sup>`;
    if (/^(?:sub|-)/.test(position)) content = `<sub>${content}</sub>`;
    const css = [
      /^#[0-9a-f]{6}$/i.test(get('fo:color')) && !/^#000000$/.test(get('fo:color')) && `color:${get('fo:color')}`,
      /^#[0-9a-f]{6}$/i.test(get('fo:background-color')) && `background-color:${get('fo:background-color')}`,
      /^[\d.]+pt$/.test(get('fo:font-size')) && `font-size:${get('fo:font-size')}`,
    ].filter(Boolean).join(';');
    return css ? `<span style="${css}">${content}</span>` : content;
  };
  const inlineChildren = (element: Element) => Array.from(element.childNodes).map(inline).join('');

  const isOrdered = (name: string | null, level: number) => {
    const style = lists.get(name ?? '');
    const entry = style && Array.from(style.children).find((item) => Number(item.getAttribute('text:level')) === level);
    return entry?.localName === 'list-level-style-number' && Boolean(entry.getAttribute('style:num-format'));
  };

  const block = (element: Element, listStyle: string | null = null, level = 1): string => {
    const name = element.localName;
    if (IGNORED.has(name)) return '';
    const style = element.getAttribute('text:style-name');
    if (name === 'h' || name === 'p') {
      const align = setting('paragraph', style, 'paragraph', 'fo:text-align').replace('end', 'right');
      const outline = Math.min(6, Math.max(1, Number(element.getAttribute('text:outline-level')) || 1));
      const tag = name === 'h' ? `h${outline}` : isTitle(style) ? 'h1' : 'p';
      const pageBreak = setting('paragraph', style, 'paragraph', 'fo:break-before') === 'page' ? 'break-before:page;' : '';
      const color = setting('paragraph', style, 'text', 'fo:color');
      const css = `${pageBreak}${/^#[0-9a-f]{6}$/i.test(color) && color !== '#000000' ? `color:${color};` : ''}${/^(?:center|right|justify)$/.test(align) ? `text-align:${align}` : ''}`;
      return `<${tag}${css ? ` style="${css}"` : ''}>${inlineChildren(element)}</${tag}>`;
    }
    if (name === 'list') {
      const own = style ?? listStyle;
      const tag = isOrdered(own, level) ? 'ol' : 'ul';
      const items = Array.from(element.children).map((item) => {
        const parts = Array.from(item.children).map((child) => (child.localName === 'list' ? block(child, own, level + 1) : inlineChildren(child)));
        return `<li>${parts.join(' ')}</li>`;
      });
      return `<${tag}>${items.join('')}</${tag}>`;
    }
    if (name === 'table') {
      const rows = Array.from(element.getElementsByTagName('table:table-row')).map((row) => {
        const cells = Array.from(row.children)
          .filter((cell) => cell.localName === 'table-cell')
          .map((cell) => {
            const columns = Number(cell.getAttribute('table:number-columns-spanned')) || 1;
            const down = Number(cell.getAttribute('table:number-rows-spanned')) || 1;
            const fill = setting('table-cell', cell.getAttribute('table:style-name'), 'table-cell', 'fo:background-color');
            const css = /^#[0-9a-f]{6}$/i.test(fill) && fill.toLowerCase() !== '#ffffff' ? ` style="background-color:${fill}"` : '';
            const head = row.parentElement?.localName === 'table-header-rows';
            return `<t${head ? 'h' : 'd'}${columns > 1 ? ` colspan="${columns}"` : ''}${down > 1 ? ` rowspan="${down}"` : ''}${css}>${Array.from(cell.children).map((child) => block(child)).join('')}</t${head ? 'h' : 'd'}>`;
          });
        return `<tr>${cells.join('')}</tr>`;
      });
      const widths = Array.from(element.getElementsByTagName('table:table-column')).flatMap((column) => {
        const width = pixels(setting('table-column', column.getAttribute('table:style-name'), 'table-column', 'style:column-width'));
        return Array<number>(Math.min(64, Number(column.getAttribute('table:number-columns-repeated')) || 1)).fill(width);
      });
      const total = widths.reduce((sum, width) => sum + width, 0);
      const columns = total && widths.every(Boolean) ? `<colgroup>${widths.map((width) => `<col style="width:${((width / total) * 100).toFixed(2)}%">`).join('')}</colgroup>` : '';
      return `<table${columns ? ' style="width:100%"' : ''}>${columns}<tbody>${rows.join('')}</tbody></table>`;
    }
    if (name === 'section' || name === 'index-body' || name === 'table-of-content') return Array.from(element.children).map((child) => block(child)).join('');
    if (name === 'frame') return `<p>${inline(element)}</p>`;
    unsupported.add(name);
    return '';
  };

  const text = doc.getElementsByTagName('office:text')[0];
  const html = Array.from(text?.children ?? []).map((element) => block(element)).join('');
  const warnings = Array.from(unsupported).map((name) => ({ code: 'UNSUPPORTED_ODT_FEATURE', message: `${({ image: 'Some pictures', frame: 'Text frames' } as Record<string, string>)[name] ?? `Items of type "${name}"`} in this file were left out.` }));
  return { html, warnings };
}
