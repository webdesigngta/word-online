'use client';

import { useEffect, useRef, useState } from 'react';
import { loadPdfJs } from '@/lib/pdfjs';

const maxPages = 60;

/** Draws every page of a PDF. Phones often cannot show a PDF inside a frame, so the pages are drawn here instead. */
export function PdfPages({ url }: { url: string }) {
  const holder = useRef<HTMLDivElement>(null);
  const [note, setNote] = useState('Opening your PDF…');

  useEffect(() => {
    let stopped = false;
    const target = holder.current;
    if (!target) return;
    target.replaceChildren();
    void (async () => {
      try {
        const pdfjs = await loadPdfJs();
        const pdf = await pdfjs.getDocument({ url }).promise;
        const count = Math.min(pdf.numPages, maxPages);
        for (let number = 1; number <= count && !stopped; number += 1) {
          const page = await pdf.getPage(number);
          const base = page.getViewport({ scale: 1 });
          const width = Math.min(target.clientWidth || 800, 900);
          const viewport = page.getViewport({ scale: (width / base.width) * Math.min(window.devicePixelRatio || 1, 2) });
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(viewport.width);
          canvas.height = Math.round(viewport.height);
          canvas.setAttribute('role', 'img');
          canvas.setAttribute('aria-label', `Page ${number} of ${pdf.numPages}`);
          await page.render({ canvas, viewport }).promise;
          if (stopped) break;
          target.append(canvas);
          setNote(`Page ${number} of ${pdf.numPages} shown`);
        }
        if (!stopped) setNote(pdf.numPages > maxPages ? `Showing the first ${maxPages} of ${pdf.numPages} pages. Open the PDF Reader to see the rest.` : '');
        await pdf.loadingTask.destroy();
      } catch (error) {
        if (stopped) return;
        const locked = error instanceof Error && error.name === 'PasswordException';
        setNote(locked ? 'This PDF is locked with a password. Unlock it first with the Unlock PDF tool.' : 'This PDF could not be opened. The file may be damaged.');
      }
    })();
    return () => { stopped = true; };
  }, [url]);

  return <div className="pdf-pages">{note ? <p role="status">{note}</p> : null}<div ref={holder} /></div>;
}
