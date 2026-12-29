import type { WordWarning } from './wordTypes';

const IGNORED = new Set(['sequence-decls', 'forms', 'tracked-changes', 'variable-decls', 'user-field-decls', 'annotation', 'bookmark', 'bookmark-start', 'bookmark-end', 'soft-page-break', 'table-column', 'table-columns']);

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Finds the automatic text styles that mean bold, italic, or underline. */
function textStyles(doc: Document): Map<string, string[]> {
  const styles = new Map<string, string[]>();
  for (const style of Array.from(doc.getElementsByTagName('style:style'))) {
    const properties = style.getElementsByTagName('style:text-properties')[0];
    const name = style.getAttribute('style:name');
    if (!properties || !name || style.getAttribute('style:family') !== 'text') continue;
    const tags: string[] = [];
    if (properties.getAttribute('fo:font-weight') === 'bold') tags.push('strong');
    if (properties.getAttribute('fo:font-style') === 'italic') tags.push('em');
    const underline = properties.getAttribute('style:text-underline-style');
    if (underline && underline !== 'none') tags.push('u');
    styles.set(name, tags);
  }
  // DOCX to ODT on this site names its styles without defining them.
  if (!styles.has('T-Bold')) styles.set('T-Bold', ['strong']).set('T-Italic', ['em']).set('T-Underline', ['u']);
  return styles;
}

export function odtContentToHtml(doc: Document): { html: string; warnings: WordWarning[] } {
  const styles = textStyles(doc);
  const unsupported = new Set<string>();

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
      unsupported.add('image');
      return '';
    }
    const content = Array.from(element.childNodes).map(inline).join('');
    if (name !== 'span' || !content) return content;
    return (styles.get(element.getAttribute('text:style-name') ?? '') ?? []).reduce((html, tag) => `<${tag}>${html}</${tag}>`, content);
  };
  const inlineChildren = (element: Element) => Array.from(element.childNodes).map(inline).join('');

  const block = (element: Element): string => {
    const name = element.localName;
    if (IGNORED.has(name)) return '';
    if (name === 'h') {
      const level = Math.min(6, Math.max(1, Number(element.getAttribute('text:outline-level')) || 1));
      return `<h${level}>${inlineChildren(element)}</h${level}>`;
    }
    if (name === 'p') {
      const tag = element.getAttribute('text:style-name') === 'Title' ? 'h1' : 'p';
      return `<${tag}>${inlineChildren(element)}</${tag}>`;
    }
    if (name === 'list') {
      const items = Array.from(element.children).map((item) => {
        const parts = Array.from(item.children).map((child) => (child.localName === 'list' ? block(child) : inlineChildren(child)));
        return `<li>${parts.join(' ')}</li>`;
      });
      return `<ul>${items.join('')}</ul>`;
    }
    if (name === 'table') {
      const rows = Array.from(element.getElementsByTagName('table:table-row')).map((row) => {
        const cells = Array.from(row.children)
          .filter((cell) => cell.localName === 'table-cell')
          .map((cell) => {
            const span = Number(cell.getAttribute('table:number-columns-spanned')) || 1;
            return `<td${span > 1 ? ` colspan="${span}"` : ''}>${Array.from(cell.children).map(inlineChildren).join('<br>')}</td>`;
          });
        return `<tr>${cells.join('')}</tr>`;
      });
      return `<table><tbody>${rows.join('')}</tbody></table>`;
    }
    if (name === 'section' || name === 'index-body' || name === 'table-of-content') return Array.from(element.children).map(block).join('');
    unsupported.add(name);
    return '';
  };

  const text = doc.getElementsByTagName('office:text')[0];
  const html = Array.from(text?.children ?? []).map(block).join('');
  const warnings = Array.from(unsupported).map((name) => ({ code: 'UNSUPPORTED_ODT_FEATURE', message: `${({ image: "Pictures", frame: "Text frames" } as Record<string, string>)[name] ?? `Items of type "${name}"`} in this file were left out.` }));
  return { html, warnings };
}
