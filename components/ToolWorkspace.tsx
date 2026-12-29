'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, FileText, RotateCcw, Upload } from 'lucide-react';
import type { UploadSpec } from '@/lib/uploadSpec';

export type NextTool = { name: string; route: string; note: string };
type Chosen = { label: string; size: string };

function formatBytes(value: number) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${Math.round(value / 1024)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

function accepts(input: HTMLInputElement, file: File) {
  const tokens = (input.accept || '').toLowerCase().split(',').map((item) => item.trim()).filter(Boolean);
  if (!tokens.length) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return tokens.some((token) => (token.startsWith('.') ? name.endsWith(token) : token.endsWith('/*') ? type.startsWith(token.slice(0, -1)) : type === token));
}

const pickAgain = /^(choose|open|select|convert|add) (again|other files|another\b.*|files?|pdf|docx|a file)$/i;
const resetLabel = /^(reset|clear|remove|close pdf)$/i;

/**
 * The bar above the tool already names the file and offers "Start over", so the tool's own
 * "Choose another" and "Reset" buttons, and rows that only repeat the file name, are hidden.
 */
function hideRepeats(body: HTMLElement, multiple: boolean) {
  const mark = (element: Element, repeated: boolean) => {
    if (element.hasAttribute('data-repeat') !== repeated) element.toggleAttribute('data-repeat', repeated);
  };
  body.querySelectorAll<HTMLElement>('button, label[for]').forEach((control) => {
    const text = (control.textContent ?? '').replace(/\s+/g, ' ').trim();
    mark(control, resetLabel.test(text) || (!multiple && pickAgain.test(text)));
  });
  if (multiple) return;
  body.querySelectorAll<HTMLElement>('[class$="-file"]').forEach((row) => {
    const controls = [...row.querySelectorAll('button, a, input, select')];
    mark(row, !row.querySelector('img, canvas') && controls.every((control) => control.hasAttribute('data-repeat')));
  });
}

/**
 * Gives every file tool the same three steps: choose a file, work on it, then save it and carry on.
 * The tool itself is untouched. Its own file input receives the file, so each processor keeps its own checks.
 */
export function ToolWorkspace({ upload, nextTools, children }: { upload: UploadSpec | null; nextTools: readonly NextTool[]; children: ReactNode }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const dragDepth = useRef(0);
  const [run, setRun] = useState(0);
  const [started, setStarted] = useState(!upload);
  const [done, setDone] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const [problem, setProblem] = useState('');

  function primaryInput() {
    return bodyRef.current?.querySelector<HTMLInputElement>('input[type="file"]') ?? null;
  }

  /** Large tools load a moment after the page. Wait for them if someone clicks straight away. */
  function openPicker(tries = 40) {
    const input = primaryInput();
    if (input) input.click();
    else if (tries) window.setTimeout(() => openPicker(tries - 1), 100);
  }

  function giveFiles(files: File[]) {
    const all = Array.from(bodyRef.current?.querySelectorAll<HTMLInputElement>('input[type="file"]') ?? []).filter((input) => !input.disabled);
    const input = all.find((item) => files.some((file) => accepts(item, file)) && (started || item === all[0]));
    if (!input) {
      setProblem(`That file type does not work here. Please use ${upload?.formats ?? 'a supported file'}.`);
      return;
    }
    const usable = files.filter((file) => accepts(input, file));
    const transfer = new DataTransfer();
    (input.multiple ? usable : usable.slice(0, 1)).forEach((file) => transfer.items.add(file));
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;

    // Runs before the tool reads the files, whichever button opened the picker.
    const onChange = (event: Event) => {
      const input = event.target as HTMLInputElement;
      if (input?.type !== 'file' || !input.files?.length) return;
      setProblem('');
      setDone(false);
      if (input !== primaryInput()) return;
      const files = Array.from(input.files);
      setChosen({
        label: files.length === 1 ? files[0].name : `${files.length} files`,
        size: formatBytes(files.reduce((total, file) => total + file.size, 0)),
      });
      setStarted(true);
    };
    const onDownload = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (target?.closest?.('a[download]')) setDone(true);
    };
    const onToolEvent = (event: Event) => {
      const name = (event as CustomEvent<{ event?: string }>).detail?.event ?? '';
      if (/tool_(success|download)$/.test(name)) setDone(true);
    };

    body.addEventListener('change', onChange, true);
    document.addEventListener('click', onDownload, true);
    window.addEventListener('word-online:analytics', onToolEvent);
    return () => {
      body.removeEventListener('change', onChange, true);
      document.removeEventListener('click', onDownload, true);
      window.removeEventListener('word-online:analytics', onToolEvent);
    };
  }, [run]);

  useEffect(() => {
    const body = bodyRef.current;
    if (!upload || !body) return;
    const refresh = () => {
      hideRepeats(body, upload.multiple);
      if (body.querySelector('a[download]')) setDone(true);
    };
    refresh();
    const observer = new MutationObserver(refresh);
    observer.observe(body, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [run, upload]);

  useEffect(() => {
    if (!upload || started) return;
    const onPaste = (event: ClipboardEvent) => {
      const files = Array.from(event.clipboardData?.files ?? []);
      if (!files.length) return;
      event.preventDefault();
      giveFiles(files);
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  });

  // Pages with a file input accept a drop anywhere on the card.
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const hasFiles = (event: DragEvent) => Boolean(event.dataTransfer?.types.includes('Files') && primaryInput());
    const onEnter = (event: DragEvent) => { if (!hasFiles(event)) return; event.preventDefault(); dragDepth.current += 1; setDragging(true); };
    const onOver = (event: DragEvent) => { if (hasFiles(event)) event.preventDefault(); };
    const onLeave = (event: DragEvent) => { if (!hasFiles(event)) return; dragDepth.current = Math.max(0, dragDepth.current - 1); if (!dragDepth.current) setDragging(false); };
    const onDrop = (event: DragEvent) => {
      dragDepth.current = 0;
      setDragging(false);
      const files = Array.from(event.dataTransfer?.files ?? []);
      // Some tools handle drops on their own upload box. Do not send the files twice.
      if (!files.length || event.defaultPrevented) return;
      event.preventDefault();
      giveFiles(files);
    };
    card.addEventListener('dragenter', onEnter);
    card.addEventListener('dragover', onOver);
    card.addEventListener('dragleave', onLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      card.removeEventListener('dragenter', onEnter);
      card.removeEventListener('dragover', onOver);
      card.removeEventListener('dragleave', onLeave);
      window.removeEventListener('drop', onDrop);
    };
  });

  /** Passes the language on to the tool's own list, which React only notices through the native setter. */
  function setToolSelect(value: string) {
    const select = bodyRef.current?.querySelector('select');
    if (!select) return;
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set?.call(select, value);
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function startOver() {
    setRun((value) => value + 1);
    setStarted(false);
    setDone(false);
    setChosen(null);
    setProblem('');
  }

  return (
    <div className="tw" ref={cardRef} data-stage={started ? (done ? 'done' : 'working') : 'choose'} data-single={upload && !upload.multiple ? 'true' : undefined}>
      {upload && !started ? (
        <div className={`tw-choose${dragging ? ' is-dragging' : ''}`}>
          <span className="tw-choose-icon" aria-hidden="true"><FileText size={30} /><b><Upload size={15} /></b></span>
          <button type="button" className="tw-choose-button" onClick={() => openPicker()}>{upload.button}</button>
          <p className="tw-choose-hint">{dragging ? 'Let go to add your file' : upload.hint}</p>
          {upload.scanLanguages ? (
            <label className="tw-choose-language">Language of scanned pages
              <select defaultValue="eng" onChange={(event) => setToolSelect(event.target.value)}>
                {upload.scanLanguages.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
              </select>
            </label>
          ) : null}
          {upload.skipLabel ? <button type="button" className="tw-choose-skip" onClick={() => setStarted(true)}>{upload.skipLabel}</button> : null}
          <p className="tw-choose-formats">Works with {upload.formats}</p>
          {problem ? <p className="tw-problem" role="alert">{problem}</p> : null}
        </div>
      ) : null}

      {upload && started ? (
        <div className="tw-file">
          <FileText size={20} aria-hidden="true" />
          <span className="tw-file-name">{chosen ? chosen.label : 'No file chosen'}</span>
          {chosen ? <span className="tw-file-size">{chosen.size}</span> : null}
          <button type="button" onClick={startOver}><RotateCcw size={16} aria-hidden="true" />Start over</button>
        </div>
      ) : null}
      {started && problem ? <p className="tw-problem" role="alert">{problem}</p> : null}

      <div className="tw-body platform-task-card" ref={bodyRef} key={run} hidden={!started}>{children}</div>

      {done && nextTools.length ? (
        <section className="tw-next" aria-label="Next steps">
          <h2>What would you like to do next?</h2>
          <div>
            {nextTools.map((tool) => (
              <Link href={tool.route} key={tool.route}><span><strong>{tool.name}</strong><small>{tool.note}</small></span><ArrowRight size={18} aria-hidden="true" /></Link>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
