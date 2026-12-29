'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Download, FileSignature, FileUp, Hash, RefreshCw, Stamp } from 'lucide-react';
import { PdfPagePreview, usePdfPictures } from '@/components/PdfPagePictures';
import { SignatureMaker, type Signature } from '@/components/SignatureMaker';
import { trackToolEvent } from '@/lib/toolAnalytics';

export type PdfStampMode = 'sign-pdf' | 'watermark-pdf' | 'number-pdf-pages';
type PageSize = { width: number; height: number };
type DownloadState = { name: string; url: string; size: number } | null;
type Position = 'bottom-left' | 'bottom-center' | 'bottom-right' | 'top-left' | 'top-center' | 'top-right' | 'center';

function formatBytes(value: number) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function place(page: PageSize, objectWidth: number, objectHeight: number, position: Position, padding = 36) {
  const centerX = Math.max(padding, (page.width - objectWidth) / 2);
  const centerY = Math.max(padding, (page.height - objectHeight) / 2);
  const left = padding;
  const right = Math.max(padding, page.width - objectWidth - padding);
  const bottom = padding;
  const top = Math.max(padding, page.height - objectHeight - padding);
  switch (position) {
    case 'bottom-left': return { x: left, y: bottom };
    case 'bottom-center': return { x: centerX, y: bottom };
    case 'bottom-right': return { x: right, y: bottom };
    case 'top-left': return { x: left, y: top };
    case 'top-center': return { x: centerX, y: top };
    case 'top-right': return { x: right, y: top };
    default: return { x: centerX, y: centerY };
  }
}

function numberSpot(page: PageSize, position: Position, number: number) {
  const { x, y } = place(page, Math.max(8, String(number).length * 7), 12, position, 24);
  return { left: `${(x / page.width) * 100}%`, bottom: `${((y - 2) / page.height) * 100}%`, fontSize: `${(11 / page.width) * 100}cqw`, color: '#333' };
}

/** Where the signature sits: its left and top edges and its width, as parts of the page. */
type Spot = { x: number; y: number; width: number };

export function PdfStampInterface({ mode, toolId }: { mode: PdfStampMode; toolId: string }) {
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const stageDrag = useRef<{ x: number; y: number; spot: Spot; resize: boolean; box: DOMRect } | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageSize[]>([]);
  const [signature, setSignature] = useState<Signature | null>(null);
  const [spot, setSpot] = useState<Spot>({ x: 0.58, y: 0.78, width: 0.3 });
  const [everyPage, setEveryPage] = useState(false);
  const [shownPage, setShownPage] = useState(1);
  const pictures = usePdfPictures(file);
  const [watermark, setWatermark] = useState('CONFIDENTIAL');
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.24);
  const [watermarkSlant, setWatermarkSlant] = useState(true);
  const [watermarkSize, setWatermarkSize] = useState(64);
  const [numberPosition, setNumberPosition] = useState<Position>('bottom-center');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Choose a PDF file to begin.');
  const [download, setDownload] = useState<DownloadState>(null);

  useEffect(() => () => { if (download) URL.revokeObjectURL(download.url); }, [download]);

  function setOutput(name: string, blob: Blob) {
    if (download) URL.revokeObjectURL(download.url);
    setDownload({ name, url: URL.createObjectURL(blob), size: blob.size });
  }

  async function choosePdf(list: FileList | null) {
    const next = list?.[0];
    if (!next) return;
    if (!(next.type === 'application/pdf' || /\.pdf$/i.test(next.name))) { setStatus('Please choose a PDF file.'); return; }
    setBusy(true); setStatus('Reading PDF pages…');
    if (download) { URL.revokeObjectURL(download.url); setDownload(null); }
    try {
      const pdfLib = await import('pdf-lib');
      const document = await pdfLib.PDFDocument.load(await next.arrayBuffer());
      const pageSizes = document.getPages().map((page) => {
        const { width, height } = page.getCropBox();
        return page.getRotation().angle % 180 ? { width: height, height: width } : { width, height };
      });
      if (!pageSizes.length) throw new Error('The PDF has no pages.');
      setFile(next); setPages(pageSizes); setShownPage(1);
      setStatus(`${pageSizes.length} ${pageSizes.length === 1 ? 'page' : 'pages'} ready.`);
      trackToolEvent('tool_start', { toolId, fileType: 'pdf', metadata: { pageCount: pageSizes.length } });
    } catch (error) {
      setFile(null); setPages([]); setStatus(error instanceof Error ? error.message : 'Could not read this PDF.');
    } finally { setBusy(false); }
  }

  const page = pages[Math.min(shownPage, pages.length) - 1];

  function clearDownload() {
    if (download) { URL.revokeObjectURL(download.url); setDownload(null); }
  }

  /** The signature's height as a part of the page. */
  const spotHeight = (width: number, size: PageSize) => (signature ? (width * size.width) / signature.ratio / size.height : 0);

  function placeSpot(next: Spot) {
    if (!page || !signature) return;
    const most = Math.min(0.95, (0.95 * page.height * signature.ratio) / page.width);
    const width = Math.min(most, Math.max(0.05, next.width));
    clearDownload();
    setSpot({ width, x: Math.min(1 - width, Math.max(0, next.x)), y: Math.min(1 - spotHeight(width, page), Math.max(0, next.y)) });
  }

  function startDrag(event: PointerEvent<HTMLElement>, resize: boolean) {
    const stage = event.currentTarget.closest('.pgs-stage');
    if (!stage) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    stageDrag.current = { x: event.clientX, y: event.clientY, spot, resize, box: stage.getBoundingClientRect() };
  }

  function drag(event: PointerEvent<HTMLElement>) {
    const start = stageDrag.current;
    if (!start) return;
    event.stopPropagation();
    const across = (event.clientX - start.x) / start.box.width, down = (event.clientY - start.y) / start.box.height;
    placeSpot(start.resize ? { ...start.spot, width: Math.min(1 - start.spot.x, start.spot.width + across) } : { ...start.spot, x: start.spot.x + across, y: start.spot.y + down });
  }

  function nudge(event: KeyboardEvent) {
    const step = event.shiftKey ? 0.05 : 0.01;
    const moves: Record<string, Partial<Spot>> = { ArrowLeft: { x: spot.x - step }, ArrowRight: { x: spot.x + step }, ArrowUp: { y: spot.y - step }, ArrowDown: { y: spot.y + step }, '+': { width: spot.width + step }, '=': { width: spot.width + step }, '-': { width: spot.width - step } };
    const next = moves[event.key];
    if (!next) return;
    event.preventDefault();
    placeSpot({ ...spot, ...next });
  }

  function reset() {
    if (download) URL.revokeObjectURL(download.url);
    setDownload(null); setFile(null); setPages([]); setSignature(null); setShownPage(1); setStatus('Choose a PDF file to begin.');
    if (pdfInputRef.current) pdfInputRef.current.value = '';
  }

  async function run() {
    if (!file || !pages.length || busy) return;
    if (mode === 'sign-pdf' && !signature) { setStatus('Draw, type or upload your signature first.'); return; }
    if (mode === 'watermark-pdf' && !watermark.trim()) { setStatus('Enter watermark text first.'); return; }
    setBusy(true); setStatus('Making your new PDF…');
    if (download) { URL.revokeObjectURL(download.url); setDownload(null); }
    try {
      const { pdfEditorProcessor } = await import('@/tools/pdf');
      let operations: any[] = [];
      let suffix = 'updated';
      if (mode === 'sign-pdf' && signature) {
        const chosen = everyPage ? pages.map((_, index) => index) : [Math.min(pages.length, shownPage) - 1];
        operations = chosen.map((index) => {
          const size = pages[index];
          const height = Math.min(0.95, spotHeight(spot.width, size));
          const top = Math.min(1 - height, spot.y);
          return { type: 'add-signature', page: index + 1, data: signature.data, x: spot.x * size.width, y: (1 - top - height) * size.height, width: spot.width * size.width, height: height * size.height, opacity: 1, seen: true };
        });
        suffix = 'signed';
      } else if (mode === 'watermark-pdf') {
        operations = pages.map((page, index) => {
          return { type: 'add-text', page: index + 1, x: page.width / 2, y: page.height / 2, text: watermark.trim(), fontSize: watermarkSize, opacity: watermarkOpacity, color: { r: 0.35, g: 0.35, b: 0.35 }, angle: watermarkSlant ? (Math.atan2(page.height, page.width) * 180) / Math.PI : 0, seen: true };
        });
        suffix = 'watermarked';
      } else {
        operations = pages.map((page, index) => {
          const text = String(index + 1);
          const estimatedWidth = Math.max(8, text.length * 7);
          const point = place(page, estimatedWidth, 12, numberPosition, 24);
          return { type: 'add-text', page: index + 1, x: point.x, y: point.y, text, fontSize: 11, opacity: 1, color: { r: 0.2, g: 0.2, b: 0.2 }, seen: true };
        });
        suffix = 'numbered';
      }
      const result = await pdfEditorProcessor.process(file as never, { operations });
      if (!result.success || !result.output) throw new Error(result.errors[0]?.message || 'PDF update failed.');
      const name = `${file.name.replace(/\.pdf$/i, '') || 'document'}-${suffix}.pdf`;
      setOutput(name, result.output.blob);
      setStatus(`Done. Updated ${result.pageCount ?? pages.length} ${pages.length === 1 ? 'page' : 'pages'}.`);
      trackToolEvent('tool_success', { toolId, fileType: 'pdf', outputType: 'pdf', metadata: { mode, pageCount: pages.length } });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'PDF update failed.';
      setStatus(message); trackToolEvent('tool_error', { toolId, fileType: 'pdf', metadata: { mode, message } });
    } finally { setBusy(false); }
  }

  const icon = mode === 'sign-pdf' ? <FileSignature /> : mode === 'watermark-pdf' ? <Stamp /> : <Hash />;
  const actionLabel = mode === 'sign-pdf' ? 'Sign PDF' : mode === 'watermark-pdf' ? 'Add watermark' : 'Add page numbers';

  return <div className="pdf-stamp-tool">
    <style>{`
      .pdf-stamp-tool{display:grid;gap:15px}.pst-drop{border:2px dashed #d4d9e1;border-radius:18px;padding:26px;text-align:center;background:#f8fafd}.pst-drop>svg{width:44px;height:44px;color:#0b57d0}.pst-drop h2{margin:9px 0 5px;font-size:21px}.pst-drop p{margin:0 0 14px;color:#5f6368}.pst-btn{border:1px solid #d4d9e1;background:#fff;color:#202124;border-radius:22px;padding:10px 15px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:7px;text-decoration:none}.pst-btn.primary{background:#0b57d0;border-color:#0b57d0;color:#fff}.pst-btn.success{background:#137333;border-color:#137333;color:#fff}.pst-btn:disabled{opacity:.45;cursor:not-allowed}.pst-file,.pst-output{display:flex;align-items:center;justify-content:space-between;gap:12px;border:1px solid #e0e3e7;border-radius:13px;padding:12px 14px;background:#fff}.pst-file span,.pst-output span{display:block;color:#5f6368;font-size:12px;margin-top:3px}.pst-controls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;border:1px solid #e0e3e7;border-radius:14px;padding:14px}.pst-field label{display:block;font-size:12px;font-weight:700;margin-bottom:5px}.pst-field input,.pst-field select{width:100%;box-sizing:border-box;border:1px solid #d4d9e1;border-radius:10px;padding:9px 11px;background:#fff}.pst-field.full{grid-column:1/-1}.pst-status{color:#5f6368;font-size:13px;line-height:1.5}.pst-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.pst-output{border-color:#cde3d3;background:#f4faf6}@media(max-width:650px){.pst-drop{padding:20px 12px}.pst-controls{grid-template-columns:1fr}.pst-field.full{grid-column:auto}.pst-file,.pst-output{align-items:flex-start;flex-direction:column}}
    `}</style>
    <input ref={pdfInputRef} hidden type="file" accept="application/pdf,.pdf" onChange={(event)=>void choosePdf(event.target.files)}/>
    <div className="pst-drop">{icon}<h2>{actionLabel}</h2><p>Choose a PDF and create a new updated copy in your browser without changing the original.</p><button className="pst-btn primary" type="button" onClick={()=>pdfInputRef.current?.click()} disabled={busy}><FileUp size={16}/>{file?'Choose another PDF':'Choose PDF'}</button></div>
    {file?<div className="pst-file"><div><strong>{file.name}</strong><span>{formatBytes(file.size)} · {pages.length} {pages.length===1?'page':'pages'}</span></div><button className="pst-btn" type="button" onClick={reset} disabled={busy}><RefreshCw size={15}/>Reset</button></div>:null}
    {file && mode === 'sign-pdf' ? <SignatureMaker onChange={(next) => { clearDownload(); setSignature(next); }} onProblem={setStatus} /> : null}
    {file&&mode==='watermark-pdf'?<div className="pst-controls"><div className="pst-field full"><label htmlFor={`${toolId}-text`}>Watermark text</label><input id={`${toolId}-text`} value={watermark} maxLength={80} onChange={(event)=>setWatermark(event.target.value)}/></div><div className="pst-field"><label htmlFor={`${toolId}-opacity`}>Opacity: {Math.round(watermarkOpacity*100)}%</label><input id={`${toolId}-opacity`} type="range" min={0.08} max={0.5} step={0.02} value={watermarkOpacity} onChange={(event)=>setWatermarkOpacity(Number(event.target.value))}/></div><div className="pst-field"><label htmlFor={`${toolId}-size`}>Text size: {watermarkSize}</label><input id={`${toolId}-size`} type="range" min={20} max={120} value={watermarkSize} onChange={(event)=>setWatermarkSize(Number(event.target.value))}/></div><div className="pst-field"><label htmlFor={`${toolId}-angle`}>Direction</label><select id={`${toolId}-angle`} value={watermarkSlant?'slanted':'level'} onChange={(event)=>setWatermarkSlant(event.target.value==='slanted')}><option value="slanted">Corner to corner</option><option value="level">Straight across</option></select></div></div>:null}
    {file&&mode==='number-pdf-pages'?<div className="pst-controls"><div className="pst-field full"><label htmlFor={`${toolId}-number-position`}>Page number position</label><select id={`${toolId}-number-position`} value={numberPosition} onChange={(event)=>setNumberPosition(event.target.value as Position)}><option value="bottom-center">Bottom center</option><option value="bottom-right">Bottom right</option><option value="bottom-left">Bottom left</option><option value="top-center">Top center</option><option value="top-right">Top right</option><option value="top-left">Top left</option></select></div></div>:null}
    {file && pictures && page ? <PdfPagePreview pdf={pictures} page={Math.min(shownPage, pages.length)} onPage={setShownPage}>
      {mode === 'sign-pdf' && signature ? <div className="sgn-place" tabIndex={0} role="group" aria-label="Your signature. Use the arrow keys to move it, and plus or minus to change its size." style={{ left: `${spot.x * 100}%`, top: `${Math.min(1 - spotHeight(spot.width, page), spot.y) * 100}%`, width: `${spot.width * 100}%`, height: `${spotHeight(spot.width, page) * 100}%` }} onKeyDown={nudge} onPointerDown={(event) => startDrag(event, false)} onPointerMove={drag} onPointerUp={() => { stageDrag.current = null; }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={signature.url} alt="" draggable={false} />
        <span className="sgn-size" onPointerDown={(event) => startDrag(event, true)} onPointerMove={drag} onPointerUp={() => { stageDrag.current = null; }} />
      </div> : null}
      {mode === 'watermark-pdf' ? <span className="pgs-mark" style={{ left: '50%', top: '50%', color: '#595959', opacity: watermarkOpacity, fontSize: `${(watermarkSize / page.width) * 100}cqw`, transform: `translate(-50%,-50%) rotate(${watermarkSlant ? (-Math.atan2(page.height, page.width) * 180) / Math.PI : 0}deg)` }}>{watermark}</span> : null}
      {mode === 'number-pdf-pages' ? <span className="pgs-mark" style={numberSpot(page, numberPosition, shownPage)}>{shownPage}</span> : null}
    </PdfPagePreview> : null}
    {file && mode === 'sign-pdf' && signature ? <div className="pgs-tools"><p>Drag your signature to where it belongs. Pull the blue dot to change its size.</p>{pages.length > 1 ? <label><input type="checkbox" checked={everyPage} onChange={(event) => { clearDownload(); setEveryPage(event.target.checked); }} /> Sign every page</label> : null}</div> : null}
    <div className="pst-actions"><button className="pst-btn primary" type="button" onClick={()=>void run()} disabled={!file||busy||(mode==='sign-pdf'&&!signature)}>{busy?'Processing…':actionLabel}</button><span className="pst-status" aria-live="polite">{status}</span></div>
    {download?<div className="pst-output"><div><strong>{download.name}</strong><span>{formatBytes(download.size)}</span></div><a className="pst-btn success" href={download.url} download={download.name} onClick={()=>trackToolEvent('tool_download',{toolId,outputType:'pdf'})}><Download size={16}/>Download PDF</a></div>:null}
  </div>;
}
