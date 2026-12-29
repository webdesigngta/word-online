'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Copy, Download } from 'lucide-react';
import { trackToolEvent } from '@/lib/toolAnalytics';
import type { PdfTextResult, TextLayout } from '@/tools/pdf/to-text/pdfToText';
import './quickTools.css';

export function PdfToTextInterface({ toolId }: { toolId: string }) {
  const job = useRef(0);
  const [file, setFile] = useState<File | null>(null);
  const [layout, setLayout] = useState<TextLayout>('reading');
  const [pageLabels, setPageLabels] = useState(false);
  const [result, setResult] = useState<PdfTextResult | null>(null);
  const [text, setText] = useState('');
  const [status, setStatus] = useState('Choose a PDF to begin.');
  const [problem, setProblem] = useState('');

  const url = useMemo(() => (text ? URL.createObjectURL(new Blob([text.replace(/\r?\n/g, '\r\n')], { type: 'text/plain;charset=utf-8' })) : ''), [text]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  useEffect(() => {
    if (!result) return;
    setText(result.pages.map((page, index) => (pageLabels ? `--- Page ${index + 1} ---\n\n${page}` : page)).filter((page) => page.trim()).join('\n\n'));
  }, [result, pageLabels]);

  async function read(source: File, style: TextLayout) {
    const current = ++job.current;
    setProblem('');
    setResult(null);
    setText('');
    setStatus('Reading your PDF…');
    try {
      const { pdfToText } = await import('@/tools/pdf/to-text/pdfToText');
      const next = await pdfToText(source, style, (page, total) => { if (current === job.current && total > 1) setStatus(`Reading page ${page} of ${total}…`); });
      if (current !== job.current) return;
      setResult(next);
      const found = next.emptyPages.length < next.pages.length;
      setStatus(found ? `Text from ${next.pages.length} ${next.pages.length === 1 ? 'page' : 'pages'} is ready.` : '');
      trackToolEvent(found ? 'tool_success' : 'tool_error', { toolId, outputType: 'txt' });
    } catch (error) {
      if (current !== job.current) return;
      const message = error instanceof Error && error.message ? error.message : 'This PDF could not be read.';
      setProblem(message);
      setStatus('');
      trackToolEvent('tool_error', { toolId, metadata: { message } });
    }
  }

  function choose(list: FileList | null) {
    const next = list?.[0];
    if (!next) return;
    setFile(next);
    trackToolEvent('tool_start', { toolId, fileType: 'pdf' });
    void read(next, layout);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied.');
    } catch {
      setStatus('Your browser blocked copying. Select the text and copy it instead.');
    }
  }

  const empty = result?.emptyPages ?? [];
  const allEmpty = Boolean(result) && empty.length === result?.pages.length;

  return (
    <div className="qt">
      <input hidden type="file" accept="application/pdf,.pdf" onChange={(event) => { choose(event.target.files); event.target.value = ''; }} />
      <div className="qt-controls">
        <label htmlFor={`${toolId}-layout`}>Layout</label>
        <select id={`${toolId}-layout`} value={layout} onChange={(event) => { const next = event.target.value as TextLayout; setLayout(next); if (file) void read(file, next); }}>
          <option value="reading">Same line breaks as the PDF</option>
          <option value="paragraphs">Join lines into paragraphs</option>
          <option value="columns">Keep columns and spacing</option>
        </select>
        <label className="qt-check"><input type="checkbox" checked={pageLabels} onChange={(event) => setPageLabels(event.target.checked)} />Show page numbers</label>
      </div>
      <span className="qt-status" aria-live="polite">{status}</span>
      {problem ? <p className="qt-error" role="alert">{problem}</p> : null}
      {empty.length ? (
        <p className="qt-note">
          {allEmpty ? 'This PDF has no text to copy. It is probably a scan.' : `No text was found on ${empty.length === 1 ? 'page' : 'pages'} ${empty.slice(0, 12).join(', ')}${empty.length > 12 ? ' and others' : ''}.`}{' '}
          <Link href="/pdf-ocr">Read scanned pages with PDF OCR</Link>
        </p>
      ) : null}
      {result && !allEmpty ? (
        <>
          <div className="qt-actions">
            <a className="qt-btn success" href={url} download={`${file?.name.replace(/\.pdf$/i, '') || 'document'}.txt`} onClick={() => trackToolEvent('tool_download', { toolId, outputType: 'txt' })}><Download size={18} />Download TXT</a>
            <button type="button" className="qt-btn" onClick={() => void copy()}><Copy size={18} />Copy text</button>
          </div>
          <textarea className={`qt-text is-tall${layout === 'columns' ? ' is-grid' : ''}`} value={text} onChange={(event) => setText(event.target.value)} aria-label="Text from the PDF" spellCheck={false} />
        </>
      ) : null}
    </div>
  );
}
