import { PDFDocument } from 'pdf-lib';

export interface TiffToPdfOptions { pageSize: 'image' | 'a4' | 'letter' }
export interface TiffToPdfResult { blob: Blob; pageCount: number }

const PAGE_SIZES = { a4: [595.28, 841.89], letter: [612, 792] } as const;
const MARGIN = 24;

function numberTag(ifd: Record<string, unknown>, tag: number): number | undefined {
  const value = ifd[`t${tag}`];
  const first = Array.isArray(value) || ArrayBuffer.isView(value) ? (value as unknown as ArrayLike<number>)[0] : value;
  return typeof first === 'number' && Number.isFinite(first) ? first : undefined;
}

/** Applies the TIFF orientation tag, so photos and scans saved sideways come out upright. */
function drawUpright(source: HTMLCanvasElement, orientation: number): HTMLCanvasElement {
  if (orientation < 2 || orientation > 8) return source;
  const { width: w, height: h } = source;
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = orientation > 4 ? [h, w] : [w, h];
  const context = canvas.getContext('2d')!;
  const matrix: Record<number, [number, number, number, number, number, number]> = {
    2: [-1, 0, 0, 1, w, 0], 3: [-1, 0, 0, -1, w, h], 4: [1, 0, 0, -1, 0, h],
    5: [0, 1, 1, 0, 0, 0], 6: [0, 1, -1, 0, h, 0], 7: [0, -1, -1, 0, h, w], 8: [0, -1, 1, 0, 0, w],
  };
  context.setTransform(...matrix[orientation]);
  context.drawImage(source, 0, 0);
  return canvas;
}

function canvasBytes(canvas: HTMLCanvasElement, type: 'image/png' | 'image/jpeg'): Promise<Uint8Array> {
  return new Promise((resolve, reject) => canvas.toBlob((blob) => {
    if (!blob) reject(new Error('This picture is too large for your browser to convert.'));
    else blob.arrayBuffer().then((buffer) => resolve(new Uint8Array(buffer)), reject);
  }, type, 0.92));
}

export async function tiffToPdf(files: readonly File[], options: TiffToPdfOptions, onProgress?: (message: string) => void): Promise<TiffToPdfResult> {
  const UTIF = await import('utif2');
  const pdf = await PDFDocument.create();
  for (const file of files) {
    const buffer = await file.arrayBuffer();
    const signature = new Uint8Array(buffer, 0, Math.min(4, buffer.byteLength));
    const isTiff = (signature[0] === 0x49 && signature[1] === 0x49) || (signature[0] === 0x4d && signature[1] === 0x4d);
    if (!isTiff) throw new Error(`${file.name} is not a TIFF picture.`);
    const pages = UTIF.decode(buffer).filter((ifd) => {
      const tags = ifd as unknown as Record<string, unknown>;
      // Skips entries without a picture and the small preview some scanners save.
      return numberTag(tags, 256) && !((numberTag(tags, 254) ?? 0) & 1);
    });
    if (!pages.length) throw new Error(`No picture was found in ${file.name}.`);
    for (const [index, ifd] of pages.entries()) {
      onProgress?.(`Converting ${file.name}, page ${index + 1} of ${pages.length}`);
      await new Promise((resolve) => setTimeout(resolve, 0));
      const tags = ifd as unknown as Record<string, unknown>;
      UTIF.decodeImage(buffer, ifd);
      const rgba = UTIF.toRGBA8(ifd);
      const { width, height } = ifd;
      if (!width || !height || rgba.length < width * height * 4) throw new Error(`Page ${index + 1} of ${file.name} uses a TIFF type this tool cannot read.`);
      const raw = document.createElement('canvas');
      raw.width = width;
      raw.height = height;
      const pixels = new ImageData(width, height);
      pixels.data.set(rgba.subarray(0, width * height * 4));
      const context = raw.getContext('2d');
      if (!context) throw new Error('This picture is too large for your browser to convert.');
      context.putImageData(pixels, 0, 0);
      const orientation = numberTag(tags, 274) ?? 1;
      const upright = drawUpright(raw, orientation);
      const flat = document.createElement('canvas');
      flat.width = upright.width;
      flat.height = upright.height;
      const flatContext = flat.getContext('2d')!;
      flatContext.fillStyle = '#ffffff';
      flatContext.fillRect(0, 0, flat.width, flat.height);
      flatContext.drawImage(upright, 0, 0);

      // Black and white scans stay sharp, and smaller, as PNG.
      const lineArt = (numberTag(tags, 258) ?? 1) === 1;
      const bytes = await canvasBytes(flat, lineArt ? 'image/png' : 'image/jpeg');
      const image = lineArt ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
      const perInch = (numberTag(tags, 296) ?? 2) === 3 ? 2.54 : 1;
      const known = (numberTag(tags, 296) ?? 2) !== 1;
      let dpiX = known ? (numberTag(tags, 282) ?? 0) * perInch : 0;
      let dpiY = known ? (numberTag(tags, 283) ?? 0) * perInch : 0;
      if (orientation > 4) [dpiX, dpiY] = [dpiY, dpiX];
      if (dpiX < 50 || dpiX > 2400) dpiX = 0;
      if (dpiY < 50 || dpiY > 2400) dpiY = 0;
      const widthPt = (flat.width * 72) / (dpiX || dpiY || 96);
      const heightPt = (flat.height * 72) / (dpiY || dpiX || 96);
      if (options.pageSize === 'image') {
        pdf.addPage([widthPt, heightPt]).drawImage(image, { x: 0, y: 0, width: widthPt, height: heightPt });
      } else {
        const [short, long] = PAGE_SIZES[options.pageSize];
        const [pageWidth, pageHeight] = widthPt > heightPt ? [long, short] : [short, long];
        const scale = Math.min((pageWidth - MARGIN * 2) / widthPt, (pageHeight - MARGIN * 2) / heightPt);
        const drawn = { width: widthPt * scale, height: heightPt * scale };
        pdf.addPage([pageWidth, pageHeight]).drawImage(image, { x: (pageWidth - drawn.width) / 2, y: (pageHeight - drawn.height) / 2, ...drawn });
      }
      [raw, upright, flat].forEach((canvas) => { canvas.width = 0; canvas.height = 0; });
      (ifd as unknown as { data?: unknown }).data = undefined;
    }
  }
  const bytes = await pdf.save();
  return { blob: new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' }), pageCount: pdf.getPageCount() };
}
