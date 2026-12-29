import type { PDFDocument } from 'pdf-lib';
import { drawFrameArea } from './drawFrame';
import { addHiddenText, type HiddenText } from './pdfTextLayer';

export interface RenderHtmlToPdfOptions {
  /** Page margin in millimetres. */
  margin?: number;
  pageFormat?: 'a4' | 'letter';
  orientation?: 'portrait' | 'landscape';
  /** CSS applied before any <style> blocks inside the document HTML. */
  css?: string;
}

export interface RenderedPdf {
  blob: Blob;
  pageCount: number;
}

export interface VerticalSpan {
  top: number;
  bottom: number;
}

export interface TextRun {
  text: string;
  left: number;
  top: number;
  width: number;
  height: number;
  fontSize: number;
}

const PX_PER_MM = 96 / 25.4;
const PT_PER_PX = 72 / 96;
const PT_PER_MM = 72 / 25.4;
const RIGHT_TO_LEFT = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
const RENDER_SCALE = 2;
const PAGE_MM = { a4: [210, 297], letter: [215.9, 279.4] } as const;

const BASE_CSS = `
  html,body{margin:0;padding:0;background:#fff;color:#111}
  body{font-family:Arial,Helvetica,sans-serif;font-size:11pt;line-height:1.4;overflow-wrap:break-word}
  img{max-width:100%;height:auto}
  table{border-collapse:collapse;max-width:100%}
  pre{white-space:pre-wrap}
`;

/** Paragraphs and tables the way a word processor shows them. */
export const DOCUMENT_CSS = 'body{color:#000;font-size:11pt}p{margin:0 0 8pt}table{margin:0 0 10pt}td,th{border:1px solid #9aa0a6;padding:4px 6px;vertical-align:top;text-align:left}td p,th p{margin:0}a{color:#0563c1}';

/** Loads the HTML in a hidden frame so site styles cannot leak into the PDF, or the reverse. */
export async function createFrame(html: string, css: string, width: number): Promise<HTMLIFrameElement> {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.setAttribute('sandbox', 'allow-same-origin');
  frame.tabIndex = -1;
  frame.style.cssText = `position:fixed;left:-20000px;top:0;width:${width}px;height:1000px;border:0;`;
  const loaded = new Promise<void>((resolve) => frame.addEventListener('load', () => resolve(), { once: true }));
  frame.srcdoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${BASE_CSS}${css}</style></head><body></body></html>`;
  document.body.appendChild(frame);
  await loaded;
  const body = frame.contentDocument?.body;
  if (!body) {
    frame.remove();
    throw new Error('The browser could not prepare the document for rendering');
  }
  body.innerHTML = html;
  await Promise.all(Array.from(body.querySelectorAll('img')).map((image) => image.decode().catch(() => undefined)));
  return frame;
}

export function textNodes(root: HTMLElement): Text[] {
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const parent = node.parentElement;
    if (node.data.trim() && parent && !/^(style|script|title)$/i.test(parent.tagName)) nodes.push(node);
  }
  return nodes;
}

/** Areas that should stay whole: text lines, images, table rows, and headings with the line after them. */
export function unbreakableSpans(body: HTMLElement, nodes: readonly Text[], pageHeight: number): VerticalSpan[] {
  const spans: VerticalSpan[] = [];
  const add = (top: number, bottom: number) => {
    if (bottom - top > 1 && bottom - top < pageHeight) spans.push({ top, bottom });
  };
  const range = body.ownerDocument.createRange();
  for (const node of nodes) {
    range.selectNodeContents(node);
    for (const rect of Array.from(range.getClientRects())) add(rect.top, rect.bottom);
  }
  body.querySelectorAll('img,svg,canvas').forEach((element) => {
    const rect = element.getBoundingClientRect();
    add(rect.top, rect.bottom);
  });
  body.querySelectorAll('tr').forEach((element) => {
    const rect = element.getBoundingClientRect();
    if (rect.height < pageHeight / 2) add(rect.top, rect.bottom);
  });
  body.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((element) => {
    const rect = element.getBoundingClientRect();
    if (element.nextElementSibling) add(rect.top, rect.bottom + 44);
  });
  return spans.sort((a, b) => b.top - a.top);
}

export function forcedBreaks(body: HTMLElement, contentHeight: number): number[] {
  const view = body.ownerDocument.defaultView as Window;
  const breaks = new Set<number>();
  body.querySelectorAll('*').forEach((element) => {
    const style = view.getComputedStyle(element);
    const before = /^(page|left|right|always)$/.test(style.breakBefore);
    const after = /^(page|left|right|always)$/.test(style.breakAfter);
    if (!before && !after) return;
    const rect = element.getBoundingClientRect();
    if (before) breaks.add(Math.round(rect.top));
    if (after) breaks.add(Math.round(rect.bottom));
  });
  return Array.from(breaks).filter((value) => value > 1 && value < contentHeight - 1).sort((a, b) => a - b);
}

export function pageSlices(spans: readonly VerticalSpan[], forced: readonly number[], contentHeight: number, pageHeight: number): VerticalSpan[] {
  const slices: VerticalSpan[] = [];
  let top = 0;
  while (top < contentHeight - 1) {
    const limit = top + pageHeight;
    const forcedBreak = forced.find((value) => value > top + 1 && value <= limit);
    let bottom = forcedBreak ?? Math.min(limit, contentHeight);
    if (forcedBreak === undefined && contentHeight > limit) {
      // Spans run from the bottom up, so one pass settles on the lowest clean break.
      for (const span of spans) {
        if (span.top > top + 1 && span.top < bottom - 0.5 && span.bottom > bottom + 0.5) bottom = span.top;
      }
    }
    slices.push({ top, bottom });
    top = bottom;
  }
  return slices.length ? slices : [{ top: 0, bottom: Math.max(1, contentHeight) }];
}

/** Groups words by line so the PDF gets an invisible, selectable copy of the rendered text. */
export function collectTextRuns(nodes: readonly Text[]): TextRun[] {
  const runs: TextRun[] = [];
  for (const node of nodes) {
    const range = node.ownerDocument.createRange();
    const fontSize = parseFloat(node.ownerDocument.defaultView!.getComputedStyle(node.parentElement!).fontSize) || 14;
    let current: TextRun | null = null;
    for (const match of node.data.matchAll(/\S+/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const rect = range.getClientRects()[0];
      if (!rect || !rect.width) continue;
      const word = match[0];
      // Words that read right to left are placed one by one, because the order on the page is the other way round.
      if (RIGHT_TO_LEFT.test(word)) {
        runs.push({ text: word, left: rect.left, top: rect.top, width: rect.width, height: rect.height, fontSize });
        current = null;
        continue;
      }
      if (current && Math.abs(current.top - rect.top) < 2 && rect.left >= current.left) {
        current.text += ` ${word}`;
        current.width = rect.right - current.left;
      } else {
        current = { text: word, left: rect.left, top: rect.top, width: rect.width, height: rect.height, fontSize };
        runs.push(current);
      }
    }
  }
  return runs;
}

/** Turns text positions on screen into positions on a PDF page. */
export function pageText(runs: readonly TextRun[], slice: VerticalSpan, left: number, top: number, pageHeight: number, pointsPerPixel: number): HiddenText[] {
  return runs.flatMap((run) => {
    const middle = run.top + run.height / 2;
    if (middle < slice.top || middle >= slice.bottom) return [];
    const baseline = middle + run.fontSize * 0.35 - slice.top;
    return [{
      text: run.text,
      x: left + run.left * pointsPerPixel,
      y: pageHeight - top - baseline * pointsPerPixel,
      width: run.width * pointsPerPixel,
      size: run.fontSize * pointsPerPixel,
    }];
  });
}

export async function canvasJpeg(canvas: HTMLCanvasElement): Promise<ArrayBuffer> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  if (!blob) throw new Error('This page is too large to draw.');
  return blob.arrayBuffer();
}

export async function savePdf(pdf: PDFDocument): Promise<Blob> {
  pdf.setProducer('Doc321');
  pdf.setCreator('Doc321');
  const bytes = await pdf.save();
  return new Blob([bytes as unknown as ArrayBuffer], { type: 'application/pdf' });
}

/**
 * Renders already sanitized HTML to a paginated PDF.
 *
 * Pages are drawn one at a time, so long documents stay below the browser's
 * canvas size limit, and breaks fall between lines instead of through them.
 */
export async function renderHtmlToPdf(html: string, options: RenderHtmlToPdfOptions = {}): Promise<RenderedPdf> {
  const { PDFDocument } = await import('pdf-lib');
  const format = options.pageFormat ?? 'a4';
  const orientation = options.orientation ?? 'portrait';
  const margin = Math.max(0, options.margin ?? 12);
  const [shortSide, longSide] = PAGE_MM[format];
  const contentWidthMm = (orientation === 'portrait' ? shortSide : longSide) - margin * 2;
  const contentHeightMm = (orientation === 'portrait' ? longSide : shortSide) - margin * 2;
  const baseWidth = Math.floor(contentWidthMm * PX_PER_MM);

  const frame = await createFrame(html, options.css ?? '', baseWidth);
  try {
    const body = frame.contentDocument!.body;
    // Keeps the first and last margins inside the measured area.
    body.style.display = 'flow-root';
    // Wide tables are laid out at their natural width, then scaled down to fit the page.
    const layoutWidth = Math.max(baseWidth, body.scrollWidth);
    if (layoutWidth > baseWidth) frame.style.width = `${layoutWidth}px`;
    const scale = (contentWidthMm * PX_PER_MM) / layoutWidth;
    const pageHeight = Math.floor((contentHeightMm * PX_PER_MM) / scale);
    // Without this, the measurements below shift when the frame shows a scroll bar.
    frame.style.height = `${Math.ceil(body.getBoundingClientRect().height)}px`;
    const contentHeight = Math.ceil(body.getBoundingClientRect().height);

    const nodes = textNodes(body);
    if (!nodes.length && !body.querySelector('img,svg,canvas,table')) throw new Error('The document has no printable content');
    const slices = pageSlices(unbreakableSpans(body, nodes, pageHeight), forcedBreaks(body, contentHeight), contentHeight, pageHeight);
    const runs = collectTextRuns(nodes);

    const pdf = await PDFDocument.create();
    const pageSize: [number, number] = orientation === 'portrait' ? [shortSide * PT_PER_MM, longSide * PT_PER_MM] : [longSide * PT_PER_MM, shortSide * PT_PER_MM];
    const marginPoints = margin * PT_PER_MM;
    for (let index = 0; index < slices.length; index += 1) {
      const slice = slices[index];
      const height = Math.max(1, slice.bottom - slice.top);
      const canvas = await drawFrameArea(frame, { x: 0, y: slice.top, width: layoutWidth, height }, RENDER_SCALE * Math.min(1, Math.max(0.5, scale)));
      const page = pdf.addPage(pageSize);
      const drawnHeight = height * scale * PT_PER_PX;
      page.drawImage(await pdf.embedJpg(await canvasJpeg(canvas)), { x: marginPoints, y: pageSize[1] - marginPoints - drawnHeight, width: contentWidthMm * PT_PER_MM, height: drawnHeight });
      await addHiddenText(pdf, page, pageText(runs, slice, marginPoints, marginPoints, pageSize[1], scale * PT_PER_PX));
      canvas.width = 0;
      canvas.height = 0;
    }
    return { blob: await savePdf(pdf), pageCount: slices.length };
  } finally {
    frame.remove();
  }
}
