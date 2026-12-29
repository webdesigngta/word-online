const PAGE_WIDTH = 624;

const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Word reads a web page saved as .doc. It ignores max-width, so wide pictures need their size written out. */
export function htmlToDoc(html: string, title: string, look: { font: string; css?: string } = { font: 'Calibri' }): Blob {
  const body = new DOMParser().parseFromString(html, 'text/html').body;
  body.querySelectorAll('img').forEach((image) => {
    const probe = document.createElement('img');
    probe.src = image.src;
    const width = parseFloat(image.style.width) || Number(image.getAttribute('width')) || probe.naturalWidth;
    if (!width) return;
    const shown = Math.min(PAGE_WIDTH, width);
    image.setAttribute('width', String(Math.round(shown)));
    if (probe.naturalWidth) image.setAttribute('height', String(Math.round((shown * probe.naturalHeight) / probe.naturalWidth)));
    image.removeAttribute('style');
  });
  body.querySelectorAll('table').forEach((table) => { table.setAttribute('border', '1'); table.setAttribute('cellspacing', '0'); table.setAttribute('cellpadding', '5'); });
  const page = `<!DOCTYPE html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><meta name="ProgId" content="Word.Document"><title>${escapeHtml(title)}</title><style>@page{size:8.5in 11in;margin:1in}body{font-family:${look.font},Arial,sans-serif;font-size:11pt;line-height:1.4}p,li,td,th,h1,h2,h3,h4,h5,h6{font-family:${look.font},Arial,sans-serif}h1{font-size:20pt}h2{font-size:15pt}h3{font-size:12.5pt}h1,h2,h3{margin:14pt 0 5pt}p{margin:0 0 8pt}td p,th p{margin:0}table{border-collapse:collapse}td,th{border:1px solid #bbb;padding:4px 6px}${look.css ?? ''}</style></head><body>${body.innerHTML}</body></html>`;
  return new Blob(['\ufeff', page], { type: 'application/msword;charset=utf-8' });
}
