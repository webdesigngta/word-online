import { joinedDocument } from '../shared/editorContent';

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function sanitizeWordFilename(value: string): string {
  const clean = value.replace(/[\\/:*?"<>|]+/g, '').trim();
  return clean || 'Untitled document';
}

/** The editor's page is A4 with margins of 19 mm, and these are the looks its style sheet gives to plain text. */
const EDITOR_LOOK = { font: 'Arial', size: 11, color: '202124', after: 7.5, line: 1.55, headings: [28, 22, 18, 15, 13, 11], page: { width: 11906, height: 16838, margin: 1080 } } as const;

export async function buildWordDocumentDocxBlob(root: HTMLElement, title?: string): Promise<Blob> {
  const [{ htmlToBlocks }, { blocksToDocx }] = await Promise.all([import('../shared/htmlBlocks'), import('../shared/blocksToDocx')]);
  const content = joinedDocument(root);
  const take = (name: string) => {
    const nodes = Array.from(content.querySelectorAll<HTMLElement>(`[data-fwo-${name}]`));
    nodes.forEach((node) => node.remove());
    return nodes[0] ? `<p style="text-align:${nodes[0].style.textAlign || 'left'};color:#5f6368;font-size:10pt">${nodes[0].innerHTML}</p>` : '';
  };
  const [header, footer] = [take('header'), take('footer')];
  // Word has no tick boxes in its lists, so each one is written as a character.
  content.querySelectorAll<HTMLElement>('ul.fwo-checklist, ul[data-fwo-checklist]').forEach((list) => {
    list.replaceWith(...Array.from(list.children).map((item) => {
      const line = content.ownerDocument.createElement('p');
      line.append(`${(item as HTMLElement).dataset.checked === 'true' ? '\u2611' : '\u2610'}\u00a0`, ...Array.from(item.childNodes));
      return line;
    }));
  });
  // An empty paragraph is an empty line, and htmlToBlocks leaves out paragraphs with nothing in them.
  content.querySelectorAll<HTMLElement>('p,h1,h2,h3,h4,h5,h6').forEach((block) => { if (!block.textContent?.trim() && !block.querySelector('img,table')) block.textContent = '\u00a0'; });
  return blocksToDocx(await htmlToBlocks(content.innerHTML), {
    ...EDITOR_LOOK,
    title,
    header: header ? await htmlToBlocks(header) : undefined,
    footer: footer ? await htmlToBlocks(footer) : undefined,
  });
}

export async function exportWordDocumentDocx(root: HTMLElement, title: string): Promise<void> {
  const blob = await buildWordDocumentDocxBlob(root, title);
  downloadBlob(blob, `${sanitizeWordFilename(title)}.docx`);
}

export function exportWordDocumentHtml(html: string, title: string): void {
  const safeTitle = sanitizeWordFilename(title);
  const documentHtml = `<!doctype html><html><head><meta charset="utf-8"><title>${safeTitle}</title></head><body>${html}</body></html>`;
  downloadBlob(
    new Blob([documentHtml], { type: 'text/html;charset=utf-8' }),
    `${safeTitle}.html`,
  );
}
