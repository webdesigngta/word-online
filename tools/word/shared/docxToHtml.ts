const ALIGNMENTS = ['center', 'right', 'both'];
const NAMED = [['Title', 'h1'], ['Subtitle', 'h2'], ...Array.from({ length: 6 }, (_, index) => [`heading ${index + 1}`, `h${index + 1}`])];

const STYLE_MAP = [
  "p[style-name='Title'] => h1:fresh",
  "p[style-name='Subtitle'] => h2:fresh",
  "p[style-name='Quote'] => blockquote > p:fresh",
  "p[style-name='Intense Quote'] => blockquote > p:fresh",
  'u => u',
  'strike => s',
  'highlight => mark',
  ...ALIGNMENTS.flatMap((side) => [
    `p[style-name='doc321 ${side}'] => p.doc321-${side}:fresh`,
    ...NAMED.map(([name, tag]) => `p[style-name='doc321 ${name} ${side}'] => ${tag}.doc321-${side}:fresh`),
  ]),
];

/** The size of each picture as it is shown in Word, in the order they appear. */
async function pictureWidths(data: ArrayBuffer): Promise<number[]> {
  const zip = await (await import('jszip')).default.loadAsync(data);
  const xml = await zip.file('word/document.xml')?.async('string');
  if (!xml) return [];
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  return Array.from(document.getElementsByTagNameNS('*', 'blip')).map((picture) => {
    let holder: Element | null = picture;
    while (holder && !/^(?:inline|anchor)$/.test(holder.localName)) holder = holder.parentElement;
    const extent = holder && Array.from(holder.children).find((item) => item.localName === 'extent');
    return Math.round(Number(extent?.getAttribute('cx') ?? 0) / 9525);
  });
}

interface MammothParagraph {
  type: string;
  alignment?: string | null;
  styleName?: string | null;
  numbering?: unknown;
  children?: MammothParagraph[];
}

/** Reads a Word document as clean HTML, keeping titles, alignment and the size of pictures. */
export async function docxToHtml(data: ArrayBuffer): Promise<{ html: string; messages: { type: string; message: string }[] }> {
  const mammoth = await import('mammoth');
  const align = (element: MammothParagraph): MammothParagraph => {
    const children = element.children?.map(align);
    const next = children ? { ...element, children } : element;
    if (element.type !== 'paragraph' || element.numbering || !ALIGNMENTS.includes(element.alignment ?? '')) return next;
    const known = NAMED.find(([name]) => name.toLowerCase() === element.styleName?.toLowerCase());
    if (element.styleName && !known && !/^(?:normal|body text|caption|no spacing)$/i.test(element.styleName)) return next;
    return { ...next, styleName: known ? `doc321 ${known[0]} ${element.alignment}` : `doc321 ${element.alignment}` };
  };
  const options = { styleMap: STYLE_MAP, transformDocument: align } as unknown as Parameters<typeof mammoth.convertToHtml>[1];
  const [converted, widths] = await Promise.all([mammoth.convertToHtml({ arrayBuffer: data }, options), pictureWidths(data).catch(() => [])]);
  const root = new DOMParser().parseFromString(converted.value, 'text/html').body;
  const pictures = Array.from(root.querySelectorAll('img'));
  if (pictures.length === widths.length) pictures.forEach((picture, index) => { if (widths[index] > 0) picture.setAttribute('width', String(widths[index])); });
  ALIGNMENTS.forEach((side) => root.querySelectorAll<HTMLElement>(`.doc321-${side}`).forEach((element) => {
    element.removeAttribute('class');
    element.style.textAlign = side === 'both' ? 'justify' : side;
  }));
  // Empty link targets are Word bookmarks, which only add clutter.
  root.querySelectorAll('a[id]:not([href])').forEach((anchor) => { if (!anchor.textContent) anchor.remove(); });
  return { html: root.innerHTML, messages: converted.messages };
}

/** Wraps page content so it opens correctly in a browser, with the right letters and readable tables. */
export function completeHtml(html: string, title: string): string {
  const safe = title.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safe}</title>
<style>
body{max-width:760px;margin:40px auto;padding:0 20px;font:16px/1.6 Calibri,Carlito,Arial,sans-serif;color:#1f1f1f}
img{max-width:100%;height:auto}
table{border-collapse:collapse;margin:16px 0}
td,th{border:1px solid #bfbfbf;padding:6px 10px;text-align:left;vertical-align:top}
td p,th p{margin:0}
</style>
</head>
<body>
${html}
</body>
</html>
`;
}
