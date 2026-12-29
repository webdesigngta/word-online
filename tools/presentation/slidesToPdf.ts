import { addHiddenText } from '@/tools/shared/pdfTextLayer';
import { drawFrameArea } from '@/tools/shared/drawFrame';
import { canvasJpeg, collectTextRuns, createFrame, pageText, savePdf, textNodes } from '@/tools/shared/renderHtmlToPdf';
import type { SlideDeck } from './pptxSlides';

const POINTS_PER_PIXEL = 72 / 96;

/** Saves drawn slides as a PDF with one slide on each page. */
export async function slidesToPdf(deck: SlideDeck): Promise<Blob> {
  const frame = await createFrame(deck.slides.join(''), 'body{line-height:1.2}table{max-width:none}p{overflow-wrap:break-word}', Math.ceil(deck.width));
  try {
    const { PDFDocument } = await import('pdf-lib');
    const pdf = await PDFDocument.create();
    const body = frame.contentDocument!.body;
    frame.style.height = `${Math.ceil(body.scrollHeight)}px`;
    // One slide at a time keeps large presentations from being drawn again for every page.
    const slides = Array.from(body.querySelectorAll<HTMLElement>(':scope > .deck-slide'));
    slides.forEach((slide) => { slide.style.display = 'none'; });
    for (const slide of slides) {
      slide.style.display = 'block';
      const canvas = await drawFrameArea(frame, { x: 0, y: 0, width: deck.width, height: deck.height }, 1.8);
      const page = pdf.addPage([deck.width * POINTS_PER_PIXEL, deck.height * POINTS_PER_PIXEL]);
      page.drawImage(await pdf.embedJpg(await canvasJpeg(canvas)), { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
      await addHiddenText(pdf, page, pageText(collectTextRuns(textNodes(slide)), { top: 0, bottom: deck.height }, 0, 0, page.getHeight(), POINTS_PER_PIXEL));
      canvas.width = 0;
      canvas.height = 0;
      slide.style.display = 'none';
    }
    return savePdf(pdf);
  } finally {
    frame.remove();
  }
}

const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Old .ppt files only give up their text, so their slides are drawn plainly. */
export function plainSlides(slides: readonly { title: string; body: string[] }[]): SlideDeck {
  return {
    width: 1280,
    height: 720,
    missing: [],
    slides: slides.map((slide) => {
      const size = slide.body.length > 14 ? 20 : slide.body.length > 9 ? 25 : 32;
      return `<div class="deck-slide" style="position:relative;overflow:hidden;box-sizing:border-box;width:1280px;height:720px;background:#fff;padding:64px 88px;font-family:Calibri,Carlito,Arial,sans-serif;color:#1f2933"><h2 style="margin:0 0 32px;font-size:52px;line-height:1.15;font-weight:700;color:#14213d">${escapeHtml(slide.title)}</h2><ul style="margin:0;padding-left:1.1em;font-size:${size}px;line-height:1.5">${slide.body.filter((line) => line.trim()).map((line) => `<li>${escapeHtml(line.replace(/^[-*\u2022]\s*/, ''))}</li>`).join('')}</ul></div>`;
    }),
  };
}
