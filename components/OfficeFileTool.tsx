'use client';

import { useEffect, useRef, useState } from 'react';
import { Download, FileText, FileUp, Presentation, RefreshCw } from 'lucide-react';
import { trackToolEvent } from '@/lib/toolAnalytics';
import { HtmlSurface, SlidePicture } from '@/components/HtmlSurface';
import type { SlideDeck } from '@/tools/presentation/pptxSlides';
import type { LegacyDocument, LegacyNode } from '@/tools/office/legacyOffice';

export type OfficeFileMode = 'doc-to-pdf' | 'doc-viewer' | 'doc-to-docx' | 'pptx-editor' | 'pptx-viewer' | 'ppt-viewer' | 'ppt-to-pdf';
type DownloadState = { name: string; url: string; label: string } | null;

const LABELS: Record<OfficeFileMode, string> = {
  'doc-to-pdf': 'DOC to PDF', 'doc-viewer': 'DOC Viewer', 'doc-to-docx': 'DOC to DOCX', 'pptx-editor': 'PPTX Editor', 'pptx-viewer': 'PPTX Viewer', 'ppt-viewer': 'PPT Viewer', 'ppt-to-pdf': 'PowerPoint to PDF',
};
const NOTES: Record<OfficeFileMode, string> = {
  'doc-to-pdf': 'Headings, lists, tables and links are kept. Pictures inside old .doc files are not included.',
  'doc-to-docx': 'Headings, lists, tables and links are kept. Pictures inside old .doc files are not included.',
  'doc-viewer': 'Headings, lists, tables and links are shown. Pictures inside old .doc files are not.',
  'pptx-editor': 'Change the words on any slide. The design, pictures and charts stay as they are in your file.',
  'pptx-viewer': 'Slides are drawn in your browser. Animations do not play, and charts may be missing.',
  'ppt-viewer': 'PPTX slides show their full design. Older .ppt files show the text of each slide.',
  'ppt-to-pdf': 'PPTX slides keep their design. Older .ppt files give a plain PDF with the text of each slide.',
};
const PAPER_CSS = '.paper{font:16px/1.6 Calibri,Carlito,Arial,sans-serif;color:#1f1f1f;overflow-wrap:anywhere}p{margin:0 0 .8em}h1,h2,h3,h4,h5,h6{line-height:1.25;margin:1.1em 0 .5em}h1:first-child{margin-top:0}table{border-collapse:collapse;margin:0 0 1em}td,th{border:1px solid #bfc5ce;padding:6px 10px;vertical-align:top;text-align:left}a{color:#0b57d0}img{max-width:100%}';

const baseName = (name: string) => name.replace(/\.[^.]+$/, '') || 'document';

function legacySlides(document: LegacyDocument, text: string) {
  const words = (node: LegacyNode): string => node.text || (node.children ?? []).map(words).join(' ');
  const slides = (document.content ?? []).filter((node) => node.type === 'slide').map((node, index) => {
    const lines = (node.children ?? []).flatMap((child) => words(child).split('\n')).map((line) => line.trim()).filter(Boolean);
    return { title: lines[0] || `Slide ${index + 1}`, body: lines.slice(1) };
  });
  if (slides.length) return slides;
  return text.split(/\n\s*\n|\f/).map((part) => part.split('\n').map((line) => line.trim()).filter(Boolean)).filter((lines) => lines.length).map(([title, ...body]) => ({ title, body }));
}

export function OfficeFileTool({ mode, toolId }: { mode: OfficeFileMode; toolId: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Choose a file to begin.');
  const [html, setHtml] = useState('');
  const [deck, setDeck] = useState<SlideDeck | null>(null);
  const [source, setSource] = useState<ArrayBuffer | null>(null);
  const [texts, setTexts] = useState<string[][]>([]);
  const [download, setDownload] = useState<DownloadState>(null);
  const isDoc = mode.startsWith('doc-');
  const isEditor = mode === 'pptx-editor';
  const onlyPptx = isEditor || mode === 'pptx-viewer';
  const accept = isDoc ? '.doc,application/msword' : onlyPptx ? '.pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation' : '.ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation';

  useEffect(() => () => { if (download) URL.revokeObjectURL(download.url); }, [download]);

  const offer = (blob: Blob, name: string) => setDownload({ name, url: URL.createObjectURL(blob), label: `Download ${name.split('.').pop()!.toUpperCase()}` });

  async function openDoc(file: File) {
    if (!/\.doc$/i.test(file.name)) throw new Error('Choose an older Word file that ends in .doc.');
    const { legacyDocHtml } = await import('@/tools/office/legacyOffice');
    const content = await legacyDocHtml(file);
    if (mode === 'doc-to-docx') {
      const { htmlToDocx } = await import('@/tools/word/shared/batchHelpers');
      offer(await htmlToDocx(content), `${baseName(file.name)}.docx`);
      setStatus('Your Word document is ready.');
    } else if (mode === 'doc-to-pdf') {
      const { DOCUMENT_CSS, renderHtmlToPdf } = await import('@/tools/shared/renderHtmlToPdf');
      offer((await renderHtmlToPdf(content, { css: DOCUMENT_CSS, margin: 20 })).blob, `${baseName(file.name)}.pdf`);
      setStatus('Your PDF is ready.');
    } else setStatus('Your document is open.');
    setHtml(content);
  }

  async function openSlides(file: File) {
    let next: SlideDeck;
    if (/\.pptx$/i.test(file.name)) {
      const data = await file.arrayBuffer();
      const { drawPptx, readSlideTexts } = await import('@/tools/presentation/pptxSlides');
      next = await drawPptx(data);
      if (isEditor) {
        setTexts(await readSlideTexts(data));
        setSource(data);
      }
    } else if (/\.ppt$/i.test(file.name) && !onlyPptx) {
      const [{ parseLegacyOffice }, { plainSlides }] = await Promise.all([import('@/tools/office/legacyOffice'), import('@/tools/presentation/slidesToPdf')]);
      const parsed = await parseLegacyOffice(file);
      next = plainSlides(legacySlides(parsed.document, parsed.text));
    } else throw new Error(onlyPptx ? 'Choose a PowerPoint file that ends in .pptx.' : 'Choose a PPT or PPTX presentation file.');
    setDeck(next);
    const count = `${next.slides.length} ${next.slides.length === 1 ? 'slide' : 'slides'}`;
    const missing = next.missing.length ? ` This file has ${next.missing.join(' and ')} that could not be drawn.` : '';
    if (mode === 'ppt-to-pdf') {
      setStatus(`Making a PDF with ${count}…`);
      const { slidesToPdf } = await import('@/tools/presentation/slidesToPdf');
      offer(await slidesToPdf(next), `${baseName(file.name)}.pdf`);
      setStatus(`Your PDF is ready, with ${count}.${missing}`);
    } else setStatus(`Opened ${count}.${missing}`);
  }

  async function open(file?: File) {
    if (!file) return;
    const fileType = file.name.split('.').pop() || file.type;
    setBusy(true);
    setDownload(null);
    setHtml('');
    setDeck(null);
    setTexts([]);
    setSource(null);
    setFileName(file.name);
    setStatus(`Opening ${file.name}…`);
    trackToolEvent('tool_start', { toolId, fileType });
    try {
      if (file.size <= 0 || file.size > 50 * 1024 * 1024) throw new Error('Files must be between 1 byte and 50 MB.');
      await (isDoc ? openDoc(file) : openSlides(file));
      trackToolEvent('tool_success', { toolId, fileType });
    } catch (error) {
      setHtml('');
      setDeck(null);
      setStatus(error instanceof Error ? error.message : 'Could not open this file.');
      trackToolEvent('tool_error', { toolId, fileType });
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  function changeText(slide: number, line: number, value: string) {
    setDownload(null);
    setTexts((current) => current.map((lines, index) => (index === slide ? lines.map((text, position) => (position === line ? value : text)) : lines)));
  }

  async function save() {
    if (!source) return;
    setBusy(true);
    setStatus('Saving your PowerPoint file…');
    try {
      const { drawPptx, saveSlideTexts } = await import('@/tools/presentation/pptxSlides');
      const blob = await saveSlideTexts(source, texts);
      setDeck(await drawPptx(await blob.arrayBuffer()));
      offer(blob, `${baseName(fileName)}-edited.pptx`);
      setStatus('Your PowerPoint file is ready.');
      trackToolEvent('tool_success', { toolId, outputType: 'pptx' });
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not save this presentation.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rfi-tool">
      <input hidden ref={inputRef} type="file" accept={accept} onChange={(event) => void open(event.target.files?.[0])} />
      <div className="rfi-head">
        <div className="rfi-title">
          <div className="rfi-icon">{isDoc ? <FileText /> : <Presentation />}</div>
          <div><strong>{fileName || LABELS[mode]}</strong><span aria-live="polite">{status}</span></div>
        </div>
        <div className="rfi-actions">
          {isEditor && deck ? <button className="rfi-btn primary" type="button" disabled={busy} onClick={() => void save()}><Download size={16} />Save as PPTX</button> : null}
          <button className={`rfi-btn${isEditor && deck ? '' : ' primary'}`} type="button" disabled={busy} onClick={() => inputRef.current?.click()}>
            {busy ? <RefreshCw size={16} /> : <FileUp size={16} />} {busy ? 'Working…' : fileName ? 'Open another' : 'Choose file'}
          </button>
        </div>
      </div>
      <div className="rfi-note">{NOTES[mode]}</div>
      {download ? (
        <div className="rfi-download">
          <div><strong>{download.name}</strong><span>Your original file is not changed.</span></div>
          <a href={download.url} download={download.name} className="rfi-btn success" onClick={() => trackToolEvent('tool_download', { toolId, outputType: download.name.split('.').pop() })}><Download size={16} />{download.label}</a>
        </div>
      ) : null}
      {html ? <div className="rfi-paper"><HtmlSurface html={`<div class="paper">${html}</div>`} css={PAPER_CSS} label="Your document" /></div> : null}
      {deck ? (
        <div className={`rfi-slide-grid${isEditor ? ' editing' : ''}`}>
          {deck.slides.map((slide, index) => (
            <div className="rfi-slide-wrap" key={index}>
              <span>Slide {index + 1}</span>
              <div className="rfi-slide"><SlidePicture html={slide} width={deck.width} height={deck.height} label={`Slide ${index + 1}`} /></div>
              {isEditor ? (
                <div className="rfi-slide-fields">
                  {(texts[index] ?? []).map((text, line) => (
                    <textarea key={line} rows={Math.min(4, Math.ceil(Math.max(1, text.length) / 60))} aria-label={`Slide ${index + 1}, text ${line + 1}`} value={text} onChange={(event) => changeText(index, line, event.target.value)} />
                  ))}
                  {texts[index]?.length ? null : <em>This slide has no text to change.</em>}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
      {!html && !deck ? (
        <button className="rfi-empty" type="button" onClick={() => inputRef.current?.click()}>
          {isDoc ? <FileText /> : <Presentation />}<strong>{LABELS[mode]}</strong><span>Processing happens in your browser.</span>
        </button>
      ) : null}
    </div>
  );
}
