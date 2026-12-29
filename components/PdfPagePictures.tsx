'use client';

import { useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, RotateCw } from 'lucide-react';
import { loadPdfJs } from '@/lib/pdfjs';
import './pdfPages.css';

/** Opens a PDF for showing its pages. Gives null while it opens, or when it cannot be shown. */
export function usePdfPictures(file: File | null): PDFDocumentProxy | null {
  const [open, setOpen] = useState<{ file: File; pdf: PDFDocumentProxy } | null>(null);
  useEffect(() => {
    if (!file) return;
    let stopped = false;
    let task: { destroy: () => Promise<void> } | undefined;
    void (async () => {
      try {
        const pdfjs = await loadPdfJs();
        const data = new Uint8Array(await file.arrayBuffer());
        if (stopped) return;
        const loading = pdfjs.getDocument({ data });
        task = loading;
        const pdf = await loading.promise;
        if (!stopped) setOpen({ file, pdf });
      } catch {
        // The page numbers still work when the pictures cannot be drawn.
      }
    })();
    return () => { stopped = true; void task?.destroy(); };
  }, [file]);
  return open && open.file === file ? open.pdf : null;
}

/** One page drawn to fill the width it is given. It waits until it is near the screen. */
export function PdfPagePicture({ pdf, page, turn = 0 }: { pdf: PDFDocumentProxy; page: number; turn?: number }) {
  const holder = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState(false);
  const [ratio, setRatio] = useState(0);

  useEffect(() => {
    if (!holder.current) return;
    const watcher = new IntersectionObserver((entries) => { if (entries.some((entry) => entry.isIntersecting)) { setNear(true); watcher.disconnect(); } }, { rootMargin: '400px' });
    watcher.observe(holder.current);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    let stopped = false;
    let task: { cancel: () => void } | undefined;
    void (async () => {
      try {
        const source = await pdf.getPage(page);
        const size = source.getViewport({ scale: 1 });
        if (stopped || !holder.current || !canvas.current) return;
        setRatio(size.width / size.height);
        const width = Math.max(120, holder.current.clientWidth) * Math.min(2, window.devicePixelRatio || 1);
        const viewport = source.getViewport({ scale: width / size.width });
        canvas.current.width = Math.round(viewport.width);
        canvas.current.height = Math.round(viewport.height);
        const drawing = source.render({ canvas: canvas.current, viewport });
        task = drawing;
        await drawing.promise;
      } catch {
        // A page that cannot be drawn stays blank.
      }
    })();
    return () => { stopped = true; task?.cancel(); };
  }, [near, pdf, page]);

  const sideways = turn % 180 !== 0;
  return (
    <div className="pgs-picture" ref={holder} style={{ aspectRatio: ratio || 0.77 }}>
      <canvas ref={canvas} aria-hidden="true" style={turn ? { transform: `rotate(${turn}deg)${sideways ? ` scale(${Math.min(ratio || 1, 1 / (ratio || 1))})` : ''}` } : undefined} />
    </div>
  );
}

type GridProps = {
  pdf: PDFDocumentProxy;
  disabled?: boolean;
} & (
  | { kind: 'pick'; picked: readonly number[]; onPick: (page: number) => void; tone?: 'keep' | 'remove' }
  | { kind: 'turn'; turns: Readonly<Record<number, number>>; onTurn: (page: number) => void }
  | { kind: 'order'; order: readonly number[]; onOrder: (order: number[]) => void }
);

/** Every page of a PDF as a small picture. Pages can be picked, turned, or put in a new order. */
export function PdfPageGrid(props: GridProps) {
  const { pdf, disabled } = props;
  const [dragged, setDragged] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const pages = props.kind === 'order' ? props.order : Array.from({ length: pdf.numPages }, (_, index) => index + 1);

  function move(from: number, to: number) {
    if (props.kind !== 'order' || from === to || to < 0 || to >= props.order.length) return;
    const next = [...props.order];
    next.splice(to, 0, ...next.splice(from, 1));
    props.onOrder(next);
  }

  return (
    <ol className="pgs-grid" data-tone={props.kind === 'pick' ? props.tone ?? 'keep' : undefined}>
      {pages.map((page, index) => {
        if (props.kind === 'pick') {
          const picked = props.picked.includes(page);
          return (
            <li key={page}>
              <button type="button" className="pgs-card" aria-pressed={picked} disabled={disabled} onClick={() => props.onPick(page)}>
                <PdfPagePicture pdf={pdf} page={page} />
                <span className="pgs-label">Page {page}</span>
                <span className="pgs-tick" aria-hidden="true"><Check size={16} /></span>
              </button>
            </li>
          );
        }
        if (props.kind === 'turn') {
          return (
            <li key={page}>
              <button type="button" className="pgs-card" disabled={disabled} onClick={() => props.onTurn(page)} aria-label={`Turn page ${page} clockwise`}>
                <PdfPagePicture pdf={pdf} page={page} turn={props.turns[page] ?? 0} />
                <span className="pgs-label">Page {page}</span>
                <span className="pgs-tick" aria-hidden="true"><RotateCw size={16} /></span>
              </button>
            </li>
          );
        }
        const drag = {
          draggable: !disabled,
          onDragStart: (event: DragEvent) => { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', String(page)); setDragged(index); },
          onDragOver: (event: DragEvent) => { if (dragged === null) return; event.preventDefault(); event.stopPropagation(); setOver(index); },
          onDrop: (event: DragEvent) => { if (dragged === null) return; event.preventDefault(); event.stopPropagation(); move(dragged, index); setDragged(null); setOver(null); },
          onDragEnd: () => { setDragged(null); setOver(null); },
        };
        return (
          <li key={page} {...drag} data-moving={dragged === index || undefined} data-over={over === index && dragged !== index ? (dragged! < index ? 'after' : 'before') : undefined}>
            <div className="pgs-card">
              <PdfPagePicture pdf={pdf} page={page} />
              <div className="pgs-move">
                <button type="button" disabled={disabled || index === 0} onClick={() => move(index, index - 1)} aria-label={`Move page ${page} earlier`}><ArrowLeft size={18} /></button>
                <span className="pgs-label">Page {page}</span>
                <button type="button" disabled={disabled || index === pages.length - 1} onClick={() => move(index, index + 1)} aria-label={`Move page ${page} later`}><ArrowRight size={18} /></button>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** One large page with something shown on top of it, and buttons to change page. */
export function PdfPagePreview({ pdf, page, onPage, children }: { pdf: PDFDocumentProxy; page: number; onPage: (page: number) => void; children?: ReactNode }) {
  return (
    <div className="pgs-preview">
      <div className="pgs-stage">
        <PdfPagePicture key={page} pdf={pdf} page={page} />
        {children}
      </div>
      {pdf.numPages > 1 ? (
        <div className="pgs-turner">
          <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft size={20} /></button>
          <span>Page {page} of {pdf.numPages}</span>
          <button type="button" disabled={page >= pdf.numPages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight size={20} /></button>
        </div>
      ) : null}
    </div>
  );
}
