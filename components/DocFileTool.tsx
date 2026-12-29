'use client';

import { useEffect, useRef, useState } from 'react';
import { Bold, Download, FileText, FileUp, Heading2, Italic, List, ListOrdered, Redo2, Underline, Undo2 } from 'lucide-react';
import { htmlToDoc } from '@/tools/word/shared/htmlToDoc';
import { trackToolEvent } from '@/lib/toolAnalytics';

type Mode = 'doc-editor' | 'docx-to-doc';

const COMMANDS = [
  ['bold', '', 'Bold', Bold], ['italic', '', 'Italic', Italic], ['underline', '', 'Underline', Underline], ['formatBlock', 'h2', 'Heading', Heading2],
  ['insertUnorderedList', '', 'Bullet list', List], ['insertOrderedList', '', 'Numbered list', ListOrdered], ['undo', '', 'Undo', Undo2], ['redo', '', 'Redo', Redo2],
] as const;
export function DocFileTool({ mode, toolId }: { mode: Mode; toolId: string }) {
  const input = useRef<HTMLInputElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const editor = mode === 'doc-editor';
  const [name, setName] = useState('');
  const [html, setHtml] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Choose a document to begin.');
  const [download, setDownload] = useState<{ name: string; url: string } | null>(null);
  const title = name.replace(/\.[^.]+$/, '') || 'document';

  useEffect(() => () => { if (download) URL.revokeObjectURL(download.url); }, [download]);
  // The page is filled once for each file. After that the person's own typing is what counts.
  useEffect(() => { if (paper.current) paper.current.innerHTML = html; }, [html]);

  async function open(file?: File) {
    if (!file) return;
    setBusy(true);
    setDownload(null);
    setHtml('');
    setName(file.name);
    setStatus(`Opening ${file.name}…`);
    trackToolEvent('tool_start', { toolId, fileType: editor ? 'doc' : 'docx' });
    try {
      if (editor) {
        if (!/\.doc$/i.test(file.name)) throw new Error('Choose a .doc file.');
        const { legacyDocHtml } = await import('@/tools/office/legacyOffice');
        setHtml(await legacyDocHtml(file));
        setStatus('Click in the page to change it, then save.');
      } else {
        if (!/\.docx$/i.test(file.name)) throw new Error('Choose a .docx file.');
        const { docxToHtml } = await import('@/tools/word/shared/docxToHtml');
        const content = (await docxToHtml(await file.arrayBuffer())).html;
        if (!content.trim()) throw new Error('No readable content was found in this DOCX file.');
        setHtml(content);
        setStatus('Check the preview, then convert it.');
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not open this document.');
      trackToolEvent('tool_error', { toolId, fileType: editor ? 'doc' : 'docx' });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  function save() {
    const blob = htmlToDoc(editor ? paper.current?.innerHTML ?? html : html, title);
    setDownload({ name: `${title}${editor ? '-edited' : ''}.doc`, url: URL.createObjectURL(blob) });
    setStatus('Your .doc file is ready.');
    trackToolEvent('tool_success', { toolId, outputType: 'doc' });
  }

  return (
    <div className="rr-tool">
      <input hidden ref={input} type="file" accept={editor ? '.doc,application/msword' : '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document'} onChange={(event) => void open(event.target.files?.[0])} />
      <div className="rr-head"><div className="rr-title"><div className="rr-icon"><FileText /></div><div><strong>{name || (editor ? 'DOC Editor' : 'DOCX to DOC')}</strong><span aria-live="polite">{status}</span></div></div></div>
      <div className="rr-actions">
        {html ? <button className="rr-btn primary" type="button" onClick={save}><Download size={16} />{editor ? 'Save as DOC' : 'Convert to DOC'}</button> : null}
        <button className={`rr-btn${html ? '' : ' primary'}`} type="button" disabled={busy} onClick={() => input.current?.click()}><FileUp size={16} />{busy ? 'Working…' : name ? 'Open another' : 'Choose file'}</button>
      </div>
      <div className="rr-note">{editor ? 'Headings, lists, tables and links are kept. Pictures inside the .doc file are not included.' : 'The .doc file opens in Word with your text, pictures, tables and links. Headers and footers are left out.'}</div>
      {download ? <div className="rr-download"><div><strong>{download.name}</strong><span>Your original file is not changed.</span></div><a className="rr-btn success" href={download.url} download={download.name} onClick={() => trackToolEvent('tool_download', { toolId, outputType: 'doc' })}><Download size={16} />Download DOC</a></div> : null}
      {html && editor ? (
        <div className="rr-format" role="toolbar" aria-label="Text formatting">
          {COMMANDS.map(([command, value, label, Icon]) => <button key={label} type="button" aria-label={label} title={label} onMouseDown={(event) => event.preventDefault()} onClick={() => { paper.current?.focus(); document.execCommand(command, false, value); }}><Icon size={18} /></button>)}
        </div>
      ) : null}
      {html ? <div className="rr-paper" ref={paper} contentEditable={editor} suppressContentEditableWarning role={editor ? 'textbox' : undefined} aria-multiline={editor || undefined} aria-label={editor ? 'Document text' : 'Preview of your document'} onInput={() => setDownload(null)} /> : (
        <button className="rr-empty" type="button" onClick={() => input.current?.click()}><FileText /><strong>{editor ? 'Open a DOC to edit' : 'Choose a DOCX to convert'}</strong><span>Files are opened in your browser.</span></button>
      )}
    </div>
  );
}
