'use client';

import { useEffect, useRef } from 'react';

/** Shows HTML made from a person's file apart from the page, so the site's own styles cannot change how it looks. */
export function HtmlSurface({ html, css = '', className, label }: { html: string; css?: string; className?: string; label?: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!host.current) return;
    const root = host.current.shadowRoot ?? host.current.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>:host{all:initial;display:block}${css}</style>${html}`;
  }, [html, css]);
  return <div className={className} ref={host} role="group" aria-label={label} />;
}

/** One slide, scaled to the space it has. */
export function SlidePicture({ html, width, height, label }: { html: string; width: number; height: number; label: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!frame.current) return;
    const fit = () => { if (frame.current && inner.current) inner.current.style.transform = `scale(${frame.current.clientWidth / width})`; };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, [width]);
  return (
    <div ref={frame} style={{ position: 'relative', overflow: 'hidden', aspectRatio: `${width} / ${height}`, background: '#fff' }}>
      <div ref={inner} style={{ position: 'absolute', left: 0, top: 0, width, height, transformOrigin: '0 0' }}>
        <HtmlSurface html={html} css="p{margin:0;overflow-wrap:break-word}.deck-slide{font:18px/1.2 Calibri,Carlito,Arial,sans-serif;color:#111}" label={label} />
      </div>
    </div>
  );
}
