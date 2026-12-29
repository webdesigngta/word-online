import { loadPdfJs } from '@/lib/pdfjs';
import { cleanPdfText } from '@/tools/shared/pdfText';
import { addHiddenText } from '@/tools/shared/pdfTextLayer';
import { srgbProfile } from './srgbProfile';

const producer = 'Doc321';
const renderScale = 2;

const escapeXml = (value: string) => value.replace(/[&<>"']/g, (letter) => `&#${letter.charCodeAt(0)};`).replace(/[\u0000-\u001f\ufffe\uffff]/g, ' ');

/** The same title, dates and program name must appear here and in the PDF's own information, or validators reject the file. */
function xmpPacket(title: string, stamp: string) {
  return `<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"><pdfaid:part>2</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance></rdf:Description>
<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:format>application/pdf</dc:format><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${escapeXml(title)}</rdf:li></rdf:Alt></dc:title></rdf:Description>
<rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/"><xmp:CreatorTool>${producer}</xmp:CreatorTool><xmp:CreateDate>${stamp}</xmp:CreateDate><xmp:ModifyDate>${stamp}</xmp:ModifyDate></rdf:Description>
<rdf:Description rdf:about="" xmlns:pdf="http://ns.adobe.com/pdf/1.3/"><pdf:Producer>${producer}</pdf:Producer></rdf:Description>
</rdf:RDF></x:xmpmeta>
<?xpacket end="w"?>`;
}

function jpeg(canvas: HTMLCanvasElement) {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob.arrayBuffer()) : reject(new Error('This page is too large to convert.'))), 'image/jpeg', 0.92);
  });
}

/** Rebuilds a PDF as PDF/A-2b. Each page becomes a picture, which removes fonts, scripts and links that the standard does not allow. */
export async function pdfToPdfA(file: File, onPage: (page: number, total: number) => void): Promise<Uint8Array> {
  const pdfjs = await loadPdfJs();
  const { PDFDocument, PDFHexString, PDFName, PDFString } = await import('pdf-lib');
  const source = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const output = await PDFDocument.create({ updateMetadata: false });
  try {
    for (let number = 1; number <= source.numPages; number += 1) {
      onPage(number, source.numPages);
      const page = await source.getPage(number);
      const size = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: renderScale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({ canvas, viewport, background: '#ffffff' }).promise;
      const image = await output.embedJpg(await jpeg(canvas));
      const outputPage = output.addPage([size.width, size.height]);
      outputPage.drawImage(image, { x: 0, y: 0, width: size.width, height: size.height });
      // The words go back in as an invisible layer, so the file can still be searched and copied from.
      const { items } = await page.getTextContent();
      await addHiddenText(output, outputPage, items.flatMap((item) => {
        if (!('str' in item)) return [];
        const [a, b, c, d, x, y] = size.transform;
        const [ta, tb, , , tx, ty] = item.transform as number[];
        // Text printed at an angle is left out, because the layer can only hold level lines.
        if (Math.abs(b * ta + d * tb) > Math.abs(a * ta + c * tb) * 0.05) return [];
        return [{ text: `${cleanPdfText(item.str)}${item.hasEOL ? ' ' : ''}`, x: a * tx + c * ty + x, y: size.height - (b * tx + d * ty + y), width: item.width, size: item.height || 10 }];
      }));
      canvas.width = 0;
      canvas.height = 0;
    }
  } finally {
    await source.loadingTask.destroy();
  }

  const now = new Date();
  now.setMilliseconds(0);
  const title = file.name.replace(/\.pdf$/i, '') || 'Document';
  output.setTitle(title);
  output.setCreator(producer);
  output.setProducer(producer);
  output.setCreationDate(now);
  output.setModificationDate(now);

  const { context, catalog } = output;
  const packet = new TextEncoder().encode(xmpPacket(title, now.toISOString().replace('.000Z', 'Z')));
  // Validators read this block without decompressing it.
  catalog.set(PDFName.of('Metadata'), context.register(context.stream(packet, { Type: 'Metadata', Subtype: 'XML' })));
  const profile = context.register(context.flateStream(srgbProfile(), { N: 3 }));
  catalog.set(PDFName.of('OutputIntents'), context.obj([context.register(context.obj({
    Type: 'OutputIntent',
    S: 'GTS_PDFA1',
    OutputConditionIdentifier: PDFString.of('sRGB'),
    Info: PDFString.of('sRGB'),
    DestOutputProfile: profile,
  }))]));
  const id = PDFHexString.of([...crypto.getRandomValues(new Uint8Array(16))].map((value) => value.toString(16).padStart(2, '0')).join(''));
  context.trailerInfo.ID = context.obj([id, id]);
  return output.save();
}
