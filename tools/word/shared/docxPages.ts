import { drawFrameArea } from '@/tools/shared/drawFrame';
import { addHiddenText, type HiddenText } from '@/tools/shared/pdfTextLayer';
import { canvasJpeg, collectTextRuns, pageSlices, pageText, savePdf, textNodes, unbreakableSpans, type RenderedPdf, type VerticalSpan } from '@/tools/shared/renderHtmlToPdf';
import { PAGE_NUMBER, PAGE_TOTAL, preparedPackage } from './docxPrepare';

const RENDER_SCALE = 2;
const PT_PER_PX = 72 / 96;

/** Word's own fonts are missing on many devices. These stand-ins keep the letters close to the original shape. */
const SANS = ['Carlito', 'Helvetica Neue', 'Arial', 'Liberation Sans'];
const SERIF = ['Caladea', 'Georgia', 'Times New Roman', 'Liberation Serif'];
const STAND_INS: Record<string, string[]> = {
  Calibri: SANS, 'Calibri Light': SANS, Aptos: SANS, 'Aptos Display': SANS, 'Segoe UI': SANS, Tahoma: SANS, Verdana: ['DejaVu Sans', ...SANS], Cambria: SERIF, Garamond: SERIF, 'Book Antiqua': SERIF,
};

const fontRules = Object.entries(STAND_INS).flatMap(([family, others]) => ['normal', 'bold'].map((weight) => {
  const names = [family, ...others].flatMap((name) => (weight === 'bold' ? [`local("${name} Bold")`, `local("${name}")`] : [`local("${name}")`]));
  return `@font-face{font-family:"${family}";font-weight:${weight};src:${names.join(',')}}`;
})).join('');

/** The slower drawing path reads fonts from the page itself, so they are added there too while it works. */
function addPageFonts(): () => void {
  const style = document.createElement('style');
  style.textContent = fontRules;
  document.head.append(style);
  return () => style.remove();
}

export interface DocxFrame {
  frame: HTMLIFrameElement;
  sections: HTMLElement[];
  close: () => void;
}

/** Lays a DOCX out with its own page size, styles, headers, footers and pictures. The frame is hidden unless a place to show it is given. */
export async function openDocxFrame(data: ArrayBuffer, host?: HTMLElement): Promise<DocxFrame> {
  const [{ renderAsync }, file] = await Promise.all([import('docx-preview'), preparedPackage(data)]);
  const frame = document.createElement('iframe');
  if (host) frame.title = 'Your document';
  else frame.setAttribute('aria-hidden', 'true');
  frame.setAttribute('sandbox', 'allow-same-origin');
  if (!host) frame.tabIndex = -1;
  frame.style.cssText = host ? 'position:absolute;left:0;top:0;width:1600px;height:1000px;border:0;transform-origin:0 0;' : 'position:fixed;left:-20000px;top:0;width:1600px;height:1000px;border:0;';
  const loaded = new Promise<void>((resolve) => frame.addEventListener('load', () => resolve(), { once: true }));
  frame.srcdoc = '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#fff"></body></html>';
  (host ?? document.body).appendChild(frame);
  await loaded;
  const removeFonts = addPageFonts();
  const close = () => { removeFonts(); frame.remove(); };
  try {
    const inner = frame.contentDocument!;
    await renderAsync(file, inner.body, inner.head, {
      className: 'docx', inWrapper: false, breakPages: true, ignoreLastRenderedPageBreak: !host, useBase64URL: true,
      renderHeaders: true, renderFooters: true, renderFootnotes: true, renderEndnotes: true, renderComments: false, renderChanges: false, renderAltChunks: false,
    });
    const style = inner.createElement('style');
    style.textContent = fontRules + 'section.docx{overflow:visible!important;margin:0!important;color:#000;box-shadow:none}section.docx table{overflow-wrap:break-word}';
    inner.head.append(style);
    await inner.fonts.ready;
    await Promise.all(Array.from(inner.images).map((image) => image.decode().catch(() => undefined)));
    const sections = Array.from(inner.body.querySelectorAll<HTMLElement>('section.docx'));
    if (!sections.length) throw new Error('The document has no printable content');
    frame.style.height = `${Math.ceil(inner.body.getBoundingClientRect().height)}px`;
    return { frame, sections, close };
  } catch (error) {
    close();
    throw error;
  }
}

interface PagePlan {
  section: HTMLElement;
  slice: VerticalSpan;
  /** For text in columns, how far to the right this page's columns sit. */
  shift: number;
}

interface SectionPlan {
  width: number;
  height: number;
  /** Where the text area starts and ends on a page. */
  top: number;
  bottom: number;
  pages: PagePlan[];
}

function planSection(section: HTMLElement, view: Window): SectionPlan {
  const style = view.getComputedStyle(section);
  const box = section.getBoundingClientRect();
  const width = box.width;
  const height = parseFloat(style.minHeight) || 1056;
  const article = section.querySelector<HTMLElement>(':scope > article') ?? section;
  const footer = section.querySelector<HTMLElement>(':scope > footer');
  const top = article.getBoundingClientRect().top - box.top;
  const footerSpace = footer ? box.bottom - footer.getBoundingClientRect().top : 0;
  const bottom = height - Math.max(parseFloat(style.paddingBottom) || 0, footerSpace);
  const available = Math.max(120, bottom - top);
  const columns = Number(view.getComputedStyle(article).columnCount) || 1;
  if (columns > 1 && article.getBoundingClientRect().height > available) {
    article.style.height = `${available}px`;
    article.style.columnFill = 'auto';
    const gap = parseFloat(view.getComputedStyle(article).columnGap) || 0;
    const step = article.clientWidth + gap;
    const count = Math.max(1, Math.ceil((article.scrollWidth + gap - 1) / step));
    const start = article.getBoundingClientRect().top;
    return { width, height, top, bottom, pages: Array.from({ length: count }, (_, index) => ({ section, slice: { top: start, bottom: start + available }, shift: index * step })) };
  }
  const area = article.getBoundingClientRect();
  const notes = Array.from(section.querySelectorAll<HTMLElement>(':scope > ol'));
  const end = Math.max(area.bottom, ...notes.map((note) => note.getBoundingClientRect().bottom));
  const spans = unbreakableSpans(section, textNodes(article), available).map((span) => ({ top: span.top - area.top, bottom: span.bottom - area.top }));
  const slices = pageSlices(spans, [], Math.max(1, Math.ceil(end - area.top)), available);
  return { width, height, top, bottom, pages: slices.map((slice) => ({ section, slice: { top: slice.top + area.top, bottom: slice.bottom + area.top }, shift: 0 })) };
}

/** Shows a DOCX as pages of paper, scaled to the width of the place it is shown in. Returns a function that takes it away. */
export async function showDocx(data: ArrayBuffer, host: HTMLElement): Promise<{ pages: number; close: () => void }> {
  const { frame, sections, close } = await openDocxFrame(data, host);
  const inner = frame.contentDocument!;
  sections.forEach((section, index) => fillPageNumbers(section)?.(index + 1, sections.length));
  const style = inner.createElement('style');
  style.textContent = 'html{overflow:hidden}body{background:#eef1f5!important;padding:16px;box-sizing:border-box;width:max-content}section.docx{background:#fff!important;margin:0 auto 16px!important;box-shadow:0 1px 6px rgba(15,23,42,.18)!important}section.docx:last-of-type{margin-bottom:0!important}';
  inner.head.append(style);
  const width = Math.max(...sections.map((section) => section.offsetWidth)) + 32;
  frame.style.width = `${width}px`;
  const fit = () => {
    const height = inner.body.scrollHeight;
    const scale = Math.min(1.25, host.clientWidth / width);
    frame.style.height = `${height}px`;
    frame.style.transform = `scale(${scale})`;
    frame.style.left = `${Math.max(0, (host.clientWidth - width * scale) / 2)}px`;
    host.style.height = `${Math.ceil(height * scale)}px`;
  };
  fit();
  const observer = new ResizeObserver(fit);
  observer.observe(host);
  return { pages: sections.length, close: () => { observer.disconnect(); close(); } };
}

function fillPageNumbers(area: HTMLElement | null): ((page: number, total: number) => void) | null {
  if (!area) return null;
  const marked = textNodes(area).filter((node) => node.data.includes(PAGE_NUMBER) || node.data.includes(PAGE_TOTAL)).map((node) => ({ node, text: node.data }));
  if (!marked.length) return null;
  return (page, total) => marked.forEach(({ node, text }) => { node.data = text.replaceAll(PAGE_NUMBER, String(page)).replaceAll(PAGE_TOTAL, String(total)); });
}

/** Turns a DOCX into PDF pages that look like the Word document. */
export async function renderDocxToPdf(data: ArrayBuffer): Promise<RenderedPdf> {
  const { frame, sections, close } = await openDocxFrame(data);
  try {
    const { PDFDocument } = await import('pdf-lib');
    const view = frame.contentWindow as Window;
    const plans = sections.map((section) => planSection(section, view));
    frame.style.height = `${Math.ceil(frame.contentDocument!.body.getBoundingClientRect().height)}px`;
    const total = plans.reduce((sum, plan) => sum + plan.pages.length, 0);
    const pdf = await PDFDocument.create();
    let pageNumber = 0;
    for (const [index, plan] of plans.entries()) {
      const section = sections[index];
      const box = section.getBoundingClientRect();
      const header = section.querySelector<HTMLElement>(':scope > header');
      const footer = section.querySelector<HTMLElement>(':scope > footer');
      const fills = [fillPageNumbers(header), fillPageNumbers(footer)];
      const article = section.querySelector<HTMLElement>(':scope > article') ?? section;
      const others = Array.from(section.children) as HTMLElement[];
      // Only one part shows at a time, because a long section runs underneath its own footer.
      const draw = async (part: 'body' | HTMLElement, x: number, y: number, width: number, height: number) => {
        sections.forEach((item) => { item.style.visibility = 'hidden'; });
        others.forEach((item) => { item.style.visibility = (part === 'body' ? item !== header && item !== footer : item === part) ? 'visible' : 'hidden'; });
        return drawFrameArea(frame, { x, y, width, height }, RENDER_SCALE);
      };
      const still: Array<HTMLCanvasElement | null> = [null, null];
      // Laying out columns in an earlier section can move this one, so its pages are measured from where it is now.
      const articleShift = article.getBoundingClientRect().top - plan.pages[0].slice.top;
      for (const { slice, shift } of plan.pages) {
        pageNumber += 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(plan.width * RENDER_SCALE);
        canvas.height = Math.round(plan.height * RENDER_SCALE);
        const context = canvas.getContext('2d')!;
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        const hidden: HiddenText[] = [];
        const pageHeight = plan.height * PT_PER_PX;
        const place = (picture: HTMLCanvasElement, top: number) => context.drawImage(picture, 0, Math.round(top * RENDER_SCALE));

        const bodyTop = slice.top + articleShift;
        const bodyHeight = Math.max(1, slice.bottom - slice.top);
        const body = await draw('body', box.left + shift, bodyTop, plan.width, bodyHeight);
        place(body, plan.top);
        const texts = textNodes(article);
        const runs = collectTextRuns(texts).map((run) => ({ ...run, left: run.left - box.left - shift })).filter((run) => run.left > -1 && run.left < plan.width);
        hidden.push(...pageText(runs, { top: bodyTop, bottom: bodyTop + bodyHeight }, 0, plan.top * PT_PER_PX, pageHeight, PT_PER_PX));

        for (const [slot, area] of [header, footer].entries()) {
          if (!area || !area.getBoundingClientRect().height) continue;
          fills[slot]?.(pageNumber, total);
          const rect = area.getBoundingClientRect();
          const top = slot === 0 ? rect.top - box.top : plan.height - (box.bottom - rect.top);
          const picture = (fills[slot] ? null : still[slot]) ?? await draw(area, box.left, rect.top, plan.width, Math.max(1, rect.height));
          still[slot] = picture;
          // Multiplying keeps text from the page visible where a tall header picture reaches over it.
          context.globalCompositeOperation = 'multiply';
          place(picture, top);
          context.globalCompositeOperation = 'source-over';
          const areaRuns = collectTextRuns(textNodes(area)).map((run) => ({ ...run, left: run.left - box.left }));
          hidden.push(...pageText(areaRuns, { top: rect.top, bottom: rect.bottom }, 0, top * PT_PER_PX, pageHeight, PT_PER_PX));
        }

        const page = pdf.addPage([plan.width * PT_PER_PX, pageHeight]);
        page.drawImage(await pdf.embedJpg(await canvasJpeg(canvas)), { x: 0, y: 0, width: plan.width * PT_PER_PX, height: pageHeight });
        await addHiddenText(pdf, page, hidden);
        canvas.width = 0;
        canvas.height = 0;
      }
    }
    return { blob: await savePdf(pdf), pageCount: pageNumber };
  } finally {
    close();
  }
}
