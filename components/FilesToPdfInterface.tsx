'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Download, FileOutput, FileUp, X } from 'lucide-react';
import { trackToolEvent } from '@/lib/toolAnalytics';
import './quickTools.css';

export type FilesToPdfMode = 'tiff' | 'email' | 'notebook';
type Output = { name: string; url: string; note: string };

const setup: Record<FilesToPdfMode, { accept: string; several: boolean; waiting: string }> = {
  tiff: { accept: '.tif,.tiff,image/tiff', several: true, waiting: 'Choose a TIFF file to begin.' },
  email: { accept: '.eml,.msg,message/rfc822,application/vnd.ms-outlook', several: true, waiting: 'Choose an email file to begin.' },
  notebook: { accept: '.ipynb', several: false, waiting: 'Choose a notebook to begin.' },
};
const MAX_FILE_SIZE = 200 * 1024 * 1024;

const pagesLabel = (count: number) => `${count} ${count === 1 ? 'page' : 'pages'}`;
const pdfName = (value: string) => `${value.replace(/\.(tiff?|eml|msg|ipynb)$/i, '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim().slice(0, 120) || 'document'}.pdf`;

export function FilesToPdfInterface({ mode, toolId }: { mode: FilesToPdfMode; toolId: string }) {
  const { accept, several, waiting } = setup[mode];
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [pageSize, setPageSize] = useState(mode === 'tiff' ? 'image' : 'letter');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [together, setTogether] = useState(true);
  const [showCode, setShowCode] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(waiting);
  const [problem, setProblem] = useState('');
  const [notes, setNotes] = useState<string[]>([]);
  const [outputs, setOutputs] = useState<Output[]>([]);

  useEffect(() => () => outputs.forEach((output) => URL.revokeObjectURL(output.url)), [outputs]);

  /** Any change to the files or settings makes an earlier result out of date. */
  function change(update: () => void) {
    update();
    setOutputs([]);
    setNotes([]);
    setProblem('');
    setStatus('Ready to convert.');
  }

  function choose(list: FileList | null) {
    const next = Array.from(list ?? []);
    if (!next.length) return;
    change(() => setFiles(several ? next : next.slice(0, 1)));
    trackToolEvent('tool_start', { toolId, fileType: mode, metadata: { fileCount: next.length } });
  }

  function move(index: number, step: -1 | 1) {
    change(() => setFiles((current) => {
      const next = [...current];
      [next[index], next[index + step]] = [next[index + step], next[index]];
      return next;
    }));
  }

  async function convert() {
    setBusy(true);
    setProblem('');
    setNotes([]);
    setOutputs([]);
    setStatus('Converting in your browser…');
    try {
      const large = files.find((file) => file.size > MAX_FILE_SIZE);
      if (large) throw new Error(`${large.name} is larger than 200 MB.`);
      const page = { pageFormat: pageSize as 'a4' | 'letter', orientation, margin: 14 };
      const made: Output[] = [];
      const add = (name: string, blob: Blob, pages: number) => made.push({ name, url: URL.createObjectURL(blob), note: pagesLabel(pages) });

      if (mode === 'tiff') {
        const { tiffToPdf } = await import('@/tools/image/tiff/tiffToPdf');
        const result = await tiffToPdf(files, { pageSize: pageSize as 'image' | 'a4' | 'letter' }, setStatus);
        add(files.length === 1 ? pdfName(files[0].name) : 'tiff-files.pdf', result.blob, result.pageCount);
      } else if (mode === 'notebook') {
        const { notebookToPdf } = await import('@/tools/notebook/notebookToPdf');
        const result = await notebookToPdf(files[0], { ...page, showCode });
        add(pdfName(files[0].name), result.blob, result.pageCount);
        if (result.missedFormulas) setNotes([`${result.missedFormulas} ${result.missedFormulas === 1 ? 'formula' : 'formulas'} could not be drawn, so the LaTeX is shown instead.`]);
      } else {
        const { emailToPdf } = await import('@/tools/email/emailToPdf');
        const messages = [];
        for (const [index, file] of files.entries()) {
          if (files.length > 1) setStatus(`Converting email ${index + 1} of ${files.length}…`);
          try {
            messages.push({ file, ...await emailToPdf(file, page) });
          } catch (error) {
            throw new Error(`${file.name}: ${error instanceof Error ? error.message : 'This email could not be read.'}`);
          }
        }
        if (messages.length > 1 && together) {
          const { PDFDocument } = await import('pdf-lib');
          const all = await PDFDocument.create();
          for (const message of messages) {
            const source = await PDFDocument.load(await message.blob.arrayBuffer());
            (await all.copyPages(source, source.getPageIndices())).forEach((copied) => all.addPage(copied));
          }
          add('emails.pdf', new Blob([await all.save() as unknown as BlobPart], { type: 'application/pdf' }), all.getPageCount());
        } else {
          messages.forEach((message) => add(pdfName(message.file.name), message.blob, message.pageCount));
        }
        if (messages.some((message) => message.hiddenImages)) setNotes(['Some pictures in this email are kept on the sender’s website. They were left out, so the sender is not told that you opened it.']);
      }
      setOutputs(made);
      setStatus(made.length === 1 ? 'Your PDF is ready.' : `${made.length} PDFs are ready.`);
      trackToolEvent('tool_success', { toolId, outputType: 'pdf', metadata: { fileCount: files.length } });
    } catch (error) {
      const message = error instanceof Error && error.message ? error.message : 'This file could not be converted.';
      setProblem(message);
      setStatus('');
      trackToolEvent('tool_error', { toolId, metadata: { message } });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="qt">
      <input ref={inputRef} hidden type="file" accept={accept} multiple={several} onChange={(event) => { choose(event.target.files); event.target.value = ''; }} />
      {several && files.length > 1 ? (
        <ol className="qt-list" aria-label="Files in order">
          {files.map((file, index) => (
            <li key={`${file.name}-${file.lastModified}-${index}`}>
              <span>{file.name}</span>
              <span className="qt-moves">
                <button type="button" disabled={busy || index === 0} onClick={() => move(index, -1)} aria-label={`Move ${file.name} up`}><ArrowUp size={18} /></button>
                <button type="button" disabled={busy || index === files.length - 1} onClick={() => move(index, 1)} aria-label={`Move ${file.name} down`}><ArrowDown size={18} /></button>
                <button type="button" disabled={busy} onClick={() => change(() => setFiles((current) => current.filter((_, at) => at !== index)))} aria-label={`Take out ${file.name}`}><X size={18} /></button>
              </span>
            </li>
          ))}
        </ol>
      ) : null}

      <div className="qt-controls">
        <label htmlFor={`${toolId}-page`}>Page size</label>
        <select id={`${toolId}-page`} value={pageSize} disabled={busy} onChange={(event) => change(() => setPageSize(event.target.value))}>
          {mode === 'tiff' ? <option value="image">Same as the picture</option> : null}
          <option value="letter">Letter</option>
          <option value="a4">A4</option>
        </select>
        {mode !== 'tiff' ? (
          <>
            <label htmlFor={`${toolId}-turn`}>Direction</label>
            <select id={`${toolId}-turn`} value={orientation} disabled={busy} onChange={(event) => change(() => setOrientation(event.target.value as 'portrait' | 'landscape'))}>
              <option value="portrait">Upright</option>
              <option value="landscape">Sideways</option>
            </select>
          </>
        ) : null}
        {mode === 'notebook' ? <label className="qt-check"><input type="checkbox" checked={showCode} disabled={busy} onChange={(event) => change(() => setShowCode(event.target.checked))} />Include the code cells</label> : null}
        {mode === 'email' && files.length > 1 ? <label className="qt-check"><input type="checkbox" checked={together} disabled={busy} onChange={(event) => change(() => setTogether(event.target.checked))} />Put all emails in one PDF</label> : null}
      </div>

      <div className="qt-actions">
        <button type="button" className="qt-btn primary" disabled={busy || !files.length} onClick={() => void convert()}><FileOutput size={18} />{busy ? 'Converting…' : 'Convert to PDF'}</button>
        {several ? <button type="button" className="qt-btn" disabled={busy} onClick={() => inputRef.current?.click()}><FileUp size={18} />Choose different files</button> : null}
        <span className="qt-status" aria-live="polite">{status}</span>
      </div>

      {problem ? <p className="qt-error" role="alert">{problem}</p> : null}
      {notes.map((note) => <p className="qt-note" key={note}>{note}</p>)}
      {outputs.length ? (
        <div className="qt-results">
          {outputs.map((output) => (
            <div className="qt-output" key={output.url}>
              <div><strong>{output.name}</strong><span>{output.note}</span></div>
              <a className="qt-btn success" href={output.url} download={output.name} onClick={() => trackToolEvent('tool_download', { toolId, outputType: 'pdf' })}><Download size={18} />Download PDF</a>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
