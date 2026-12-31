'use client';

import { ChangeEvent, useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import {
  AlignCenter, AlignLeft, AlignRight, Bold, CalendarDays, Check, ChevronDown, CircleHelp, CloudCheck, Copy, Download, FileCode2, FilePlus2, FileText, FileType2,
  FolderOpen, ImagePlus, Italic, LayoutGrid, Link2, List, ListOrdered, Maximize2, Mic, MicOff, Minimize2, Moon, Plus, Redo2, Rows3, Share2, Strikethrough, Sun, Table2,
  Trash2, Underline, Undo2, ZoomIn, ZoomOut,
} from 'lucide-react';
import './notepad.css';
import { trackToolEvent } from '@/lib/toolAnalytics';

const STORAGE_KEY = 'fwo:online-notepad:rich:v1';
const STORAGE_META_KEY = 'fwo:online-notepad:rich:meta:v1';
const DEFAULT_ZOOM = 100;
const SAVE_IDLE_MS = 260;

type MenuItem = { label: string; icon: ReactNode; run: () => void; disabled?: boolean; on?: boolean } | null;

const TOGGLES = ['bold', 'italic', 'underline', 'strikeThrough', 'insertUnorderedList', 'insertOrderedList', 'justifyCenter', 'justifyRight'];

type NoteStats = { words: number; characters: number; lines: number };

interface SpeechRecognitionEventLike extends Event {
  results: ArrayLike<{ 0: { transcript: string }; isFinal?: boolean }>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function sanitizeImportedHtml(input: string) {
  const doc = new DOMParser().parseFromString(input, 'text/html');
  doc.querySelectorAll('script,style,iframe,object,embed,form,meta,link').forEach((node) => node.remove());
  doc.querySelectorAll('*').forEach((node) => {
    [...node.attributes].forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      const value = attribute.value.trim().toLowerCase();
      if (name.startsWith('on') || value.startsWith('javascript:')) node.removeAttribute(attribute.name);
    });
  });
  return doc.body.innerHTML;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function formatSavedTime(date: Date | null) {
  if (!date) return 'Saves as you type';
  return `Saved ${date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
}

function normalizeText(value: string) {
  return value.replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trimEnd();
}

function noteStats(text: string): NoteStats {
  const trimmed = text.trim();
  return {
    words: trimmed ? trimmed.split(/\s+/u).length : 0,
    characters: text.length,
    lines: text ? text.split(/\r?\n/u).length : 0,
  };
}

function hasMeaningfulContent(editor: HTMLElement, text?: string) {
  const currentText = text ?? editor.innerText ?? '';
  return Boolean(currentText.trim() || editor.querySelector('img,table,hr'));
}

export function NotepadInterface({ toolId }: { toolId: string }) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const speechRef = useRef<SpeechRecognitionLike | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const startedRef = useRef(false);
  const contentPresentRef = useRef(false);
  const readyRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [hasContent, setHasContent] = useState(false);
  const [stats, setStats] = useState<NoteStats>({ words: 0, characters: 0, lines: 0 });
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [lined, setLined] = useState(false);
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState('');
  const [fontFamily, setFontFamily] = useState('Inter, Arial, sans-serif');
  const [blockType, setBlockType] = useState('p');
  const [textColor, setTextColor] = useState('#202124');
  const [active, setActive] = useState<Record<string, boolean>>({});
  const [menu, setMenu] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const [cleared, setCleared] = useState('');
  const [title, setTitle] = useState('');
  const clearedTitleRef = useRef('');

  // Lights up the buttons that match the text the cursor is in.
  function syncButtons() {
    const editor = editorRef.current;
    const node = window.getSelection()?.anchorNode;
    if (!editor || !node || !editor.contains(node)) return;
    const next: Record<string, boolean> = {};
    for (const command of TOGGLES) next[command] = document.queryCommandState(command);
    setActive((before) => (TOGGLES.every((command) => Boolean(before[command]) === next[command]) ? before : next));
    const block = String(document.queryCommandValue('formatBlock') || '').toLowerCase();
    setBlockType(/^h[1-6]$/.test(block) ? block : 'p');
  }

  useEffect(() => {
    document.addEventListener('selectionchange', syncButtons);
    return () => document.removeEventListener('selectionchange', syncButtons);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const onPointer = (event: PointerEvent) => { if (!(event.target as Element).closest?.('.np-pop')) setMenu(''); };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenu(''); };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onPointer); document.removeEventListener('keydown', onKey); };
  }, [menu]);

  // Messages go away by themselves. The one offering to bring a cleared note back stays longer.
  useEffect(() => {
    if (!status || listening) return;
    const timer = window.setTimeout(() => { setStatus(''); setCleared(''); }, cleared ? 12000 : 3500);
    return () => window.clearTimeout(timer);
  }, [status, cleared, listening]);

  useEffect(() => {
    if (!fullscreen) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setFullscreen(false); };
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = before; document.removeEventListener('keydown', onKey); };
  }, [fullscreen]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) ?? '';
      const metaRaw = window.localStorage.getItem(STORAGE_META_KEY);
      const meta = metaRaw ? JSON.parse(metaRaw) as { darkMode?: boolean; zoom?: number; lined?: boolean; title?: string } : {};

      setDarkMode(Boolean(meta.darkMode));
      if (typeof meta.zoom === 'number') setZoom(Math.min(200, Math.max(75, meta.zoom)));
      setLined(Boolean(meta.lined));
      if (typeof meta.title === 'string') setTitle(meta.title);

      const editor = editorRef.current;
      if (editor) {
        editor.innerHTML = saved;
        const text = editor.innerText ?? '';
        const present = hasMeaningfulContent(editor, text);
        contentPresentRef.current = present;
        startedRef.current = present;
        setHasContent(present);
        setStats(noteStats(text));
      }
    } catch {
      const editor = editorRef.current;
      if (editor) editor.innerHTML = '';
    } finally {
      readyRef.current = true;
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_META_KEY, JSON.stringify({ darkMode, zoom, lined, title }));
    } catch {
      // Preferences are optional; editing remains fully usable if storage is unavailable.
    }
  }, [darkMode, lined, ready, title, zoom]);

  useEffect(() => {
    return () => {
      speechRef.current?.stop();
      if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
      const editor = editorRef.current;
      if (editor && readyRef.current) {
        try {
          window.localStorage.setItem(STORAGE_KEY, editor.innerHTML);
        } catch {
          // Do not block navigation if browser storage is unavailable/full.
        }
      }
    };
  }, []);

  function updateContentState(present: boolean) {
    if (contentPresentRef.current === present) return;
    contentPresentRef.current = present;
    setHasContent(present);
  }

  function persistEditor() {
    if (!readyRef.current) return;
    const editor = editorRef.current;
    if (!editor) return;

    const text = editor.innerText ?? '';
    const present = hasMeaningfulContent(editor, text);
    updateContentState(present);
    setStats(noteStats(text));

    try {
      window.localStorage.setItem(STORAGE_KEY, editor.innerHTML);
      const now = new Date();
      setSavedAt(now);
    } catch {
      setStatus('Autosave storage is full - download a copy');
    }
  }

  function scheduleEditorSync() {
    const editor = editorRef.current;
    if (!editor) return;

    if (!startedRef.current) {
      const text = editor.textContent ?? '';
      if (text.trim() || editor.querySelector('img,table,hr')) {
        startedRef.current = true;
        updateContentState(true);
        trackToolEvent('tool_start', { toolId, fileType: 'text' });
      }
    }

    if (status) { setStatus(''); setCleared(''); }
    if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      persistEditor();
    }, SAVE_IDLE_MS);
  }

  function flushEditor() {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    persistEditor();
  }

  function focusEditor() {
    editorRef.current?.focus();
  }

  function runCommand(command: string, value?: string) {
    focusEditor();
    document.execCommand(command, false, value);
    // Turning bold on before typing does not move the cursor, so no selection event follows.
    syncButtons();
    scheduleEditorSync();
  }

  function setHeading(value: string) {
    setBlockType(value);
    runCommand('formatBlock', value === 'p' ? 'p' : value);
  }

  function setFont(value: string) {
    setFontFamily(value);
    runCommand('fontName', value);
  }

  function setColor(value: string) {
    setTextColor(value);
    runCommand('foreColor', value);
  }

  function newNote() {
    clearEditor();
    setTitle('');
  }

  function clearEditor() {
    const editor = editorRef.current;
    if (!editor) return;
    setCleared(editor.innerHTML);
    clearedTitleRef.current = title;
    editor.innerHTML = '';
    updateContentState(false);
    setStats({ words: 0, characters: 0, lines: 0 });
    setStatus('Note cleared');
    if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    try {
      window.localStorage.setItem(STORAGE_KEY, '');
      setSavedAt(new Date());
    } catch {
      // Clearing the editor itself still succeeds.
    }
    focusEditor();
  }

  function restoreCleared() {
    const editor = editorRef.current;
    if (!editor || !cleared) return;
    editor.innerHTML = cleared;
    setTitle(clearedTitleRef.current);
    setCleared('');
    setStatus('Note restored');
    flushEditor();
  }

  function fileName(extension: string) {
    return `${title.replace(/[\s\\/:*?"<>|]+/g, ' ').trim() || 'Untitled note'}.${extension}`;
  }

  function currentPlainText() {
    return editorRef.current?.innerText ?? '';
  }

  async function copyText() {
    await navigator.clipboard.writeText(normalizeText(currentPlainText()));
    setStatus('Copied to clipboard');
    trackToolEvent('tool_download', { toolId, outputType: 'clipboard' });
  }

  function downloadTxt() {
    downloadBlob(new Blob([normalizeText(currentPlainText())], { type: 'text/plain;charset=utf-8' }), fileName('txt'));
    setStatus('TXT downloaded');
    trackToolEvent('tool_download', { toolId, outputType: 'txt' });
  }

  function downloadHtml() {
    const html = editorRef.current?.innerHTML ?? '';
    const documentHtml = `<!doctype html><html><head><meta charset="utf-8"><title>${fileName('').slice(0, -1).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</title></head><body>${html}</body></html>`;
    downloadBlob(new Blob([documentHtml], { type: 'text/html;charset=utf-8' }), fileName('html'));
    setStatus('HTML downloaded');
    trackToolEvent('tool_download', { toolId, outputType: 'html' });
  }

  async function downloadPdf() {
    const editor = editorRef.current;
    if (!editor) return;
    const [{ renderHtmlToPdf }, { sanitizeHtml }] = await Promise.all([
      import('@/tools/shared/renderHtmlToPdf'),
      import('@/tools/html/HtmlToPdfProcessor'),
    ]);
    const { blob } = await renderHtmlToPdf(sanitizeHtml(editor.innerHTML).html, { css: 'body{font-size:12pt;line-height:1.65;color:#202124}' });
    downloadBlob(blob, fileName('pdf'));
    setStatus('PDF downloaded');
    trackToolEvent('tool_download', { toolId, outputType: 'pdf' });
  }

  async function shareNote() {
    const text = normalizeText(currentPlainText());
    if (navigator.share) {
      await navigator.share({ title: title.trim() || 'Untitled note', text });
      setStatus('Share sheet opened');
      return;
    }
    await navigator.clipboard.writeText(text);
    setStatus('Note copied - ready to share');
  }

  function insertLink() {
    const href = window.prompt('Paste a link');
    if (href) runCommand('createLink', href);
  }

  function insertTable() {
    runCommand('insertHTML', '<table><tbody><tr><td>Cell</td><td>Cell</td></tr><tr><td>Cell</td><td>Cell</td></tr></tbody></table><p><br></p>');
  }

  function insertDate() {
    runCommand('insertText', new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }));
  }

  function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      const nextHtml = /\.html?$/i.test(file.name)
        ? sanitizeImportedHtml(result)
        : result.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
      if (editorRef.current) {
        editorRef.current.innerHTML = nextHtml;
        startedRef.current = true;
        flushEditor();
      }
      setTitle(file.name.replace(/\.[^.]+$/, ''));
      setStatus(`${file.name} opened`);
      trackToolEvent('tool_success', { toolId, metadata: { action: 'upload-note' } });
    };
    reader.readAsText(file);
    event.target.value = '';
  }

  function handleImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => runCommand('insertImage', String(reader.result ?? ''));
    reader.readAsDataURL(file);
    event.target.value = '';
  }

  function showHelp() {
    setFullscreen(false);
    window.setTimeout(() => document.querySelector('.notepad-native-page')?.nextElementSibling?.scrollIntoView({ behavior: 'smooth' }), 50);
  }

  function toggleFullscreen() {
    setFullscreen((value) => !value);
    window.setTimeout(focusEditor, 0);
  }

  function changeZoom(delta: number) {
    setZoom((value) => Math.min(200, Math.max(75, value + delta)));
  }

  function toggleSpeech() {
    if (listening) {
      speechRef.current?.stop();
      setListening(false);
      return;
    }
    const speechWindow = window as typeof window & {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setStatus('Speech-to-text is not supported in this browser');
      return;
    }
    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = navigator.language || 'en-US';
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results).map((result) => result[0]?.transcript ?? '').join(' ');
      if (transcript.trim()) runCommand('insertText', `${transcript.trim()} `);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => {
      setListening(false);
      setStatus('Speech-to-text stopped');
    };
    speechRef.current = recognition;
    recognition.start();
    setListening(true);
    setStatus('Listening…');
  }

  function choose(action: () => void) {
    setMenu('');
    action();
  }

  const tool = (title: string, icon: ReactNode, onClick: () => void, command?: string, more = false) => (
    <button className={`np-btn${more ? ' is-more' : ''}${command && active[command] ? ' is-on' : ''}`} type="button" title={title} aria-label={title} aria-pressed={command ? Boolean(active[command]) : undefined} onClick={onClick}>{icon}</button>
  );

  const downloads: MenuItem[] = [
    { label: 'PDF', icon: <FileType2 />, run: () => void downloadPdf(), disabled: !hasContent },
    { label: 'Text file', icon: <FileText />, run: downloadTxt, disabled: !hasContent },
    { label: 'Web page (HTML)', icon: <FileCode2 />, run: downloadHtml, disabled: !hasContent },
  ];
  const copyItem: MenuItem = { label: 'Copy all text', icon: <Copy />, run: () => void copyText().catch(() => setStatus('Your browser did not allow copying')), disabled: !hasContent };
  const inserts: MenuItem[] = [
    { label: 'Picture', icon: <ImagePlus />, run: () => imageInputRef.current?.click() },
    { label: 'Link', icon: <Link2 />, run: insertLink },
    { label: 'Table', icon: <Table2 />, run: insertTable },
    { label: "Today's date", icon: <CalendarDays />, run: insertDate },
  ];
  const menus: [string, MenuItem[]][] = [
    ['File', [{ label: 'New note', icon: <FilePlus2 />, run: newNote }, { label: 'Open', icon: <FolderOpen />, run: () => fileInputRef.current?.click() }, { label: 'Share', icon: <Share2 />, run: () => void shareNote().catch(() => undefined), disabled: !hasContent }, null, ...downloads.map((item) => item && { ...item, label: `Download ${item.label === 'PDF' ? 'PDF' : item.label.toLowerCase().replace('html', 'HTML')}` })]],
    ['Edit', [{ label: 'Undo', icon: <Undo2 />, run: () => runCommand('undo') }, { label: 'Redo', icon: <Redo2 />, run: () => runCommand('redo') }, null, copyItem, { label: 'Clear note', icon: <Trash2 />, run: clearEditor, disabled: !hasContent }]],
    ['View', [{ label: 'Lined paper', icon: <Rows3 />, run: () => setLined((value) => !value), on: lined }, { label: 'Dark mode', icon: <Moon />, run: () => setDarkMode((value) => !value), on: darkMode }, { label: 'Full screen', icon: <Maximize2 />, run: toggleFullscreen, on: fullscreen }, null, { label: 'Zoom in', icon: <ZoomIn />, run: () => changeZoom(25), disabled: zoom >= 200 }, { label: 'Zoom out', icon: <ZoomOut />, run: () => changeZoom(-25), disabled: zoom <= 75 }]],
    ['Insert', inserts],
    ['Format', [{ label: 'Bold', icon: <Bold />, run: () => runCommand('bold'), on: active.bold }, { label: 'Italic', icon: <Italic />, run: () => runCommand('italic'), on: active.italic }, { label: 'Underline', icon: <Underline />, run: () => runCommand('underline'), on: active.underline }, { label: 'Strikethrough', icon: <Strikethrough />, run: () => runCommand('strikeThrough'), on: active.strikeThrough }, null, { label: 'Bulleted list', icon: <List />, run: () => runCommand('insertUnorderedList'), on: active.insertUnorderedList }, { label: 'Numbered list', icon: <ListOrdered />, run: () => runCommand('insertOrderedList'), on: active.insertOrderedList }, null, { label: 'Align left', icon: <AlignLeft />, run: () => runCommand('justifyLeft') }, { label: 'Align center', icon: <AlignCenter />, run: () => runCommand('justifyCenter'), on: active.justifyCenter }, { label: 'Align right', icon: <AlignRight />, run: () => runCommand('justifyRight'), on: active.justifyRight }]],
    ['Tools', [{ label: listening ? 'Stop speech to text' : 'Speech to text', icon: listening ? <MicOff /> : <Mic />, run: toggleSpeech }, { label: 'Word count', icon: <FileText />, run: () => setStatus(`${stats.words} words, ${stats.characters} characters`) }]],
    ['Help', [{ label: 'How to use the Notepad', icon: <CircleHelp />, run: showHelp }, { label: 'All tools', icon: <LayoutGrid />, run: () => window.location.assign('/tools/') }]],
  ];
  const menuList = (label: string, items: MenuItem[]) => (
    <div className="np-menu" role="menu" aria-label={label}>
      {items.map((item, index) => item
        ? <button key={item.label} type="button" role={item.on === undefined ? 'menuitem' : 'menuitemcheckbox'} aria-checked={item.on} disabled={item.disabled} onClick={() => choose(item.run)}>{item.icon}<span>{item.label}</span>{item.on ? <Check className="np-tick" /> : null}</button>
        : <hr key={index} />)}
    </div>
  );
  // Keeps the cursor and the selected words in the note while a menu or button is pressed.
  const keepSelection = (event: MouseEvent<HTMLElement>) => { if ((event.target as HTMLElement).closest('button')) event.preventDefault(); };

  return (
    <div className={`notepad-is-shell${darkMode ? ' is-dark' : ''}${fullscreen ? ' is-fullscreen' : ''}${lined ? ' is-lined' : ''}${moreOpen ? ' is-more-open' : ''}`}>
      <input ref={fileInputRef} hidden type="file" accept=".txt,.md,.html,.htm,text/plain,text/markdown,text/html" onChange={handleFileUpload} />
      <input ref={imageInputRef} hidden type="file" accept="image/*" onChange={handleImageUpload} />

      <div className="np-bar">
        <div className="np-head" onMouseDown={keepSelection}>
          <a className="np-logo" href="/" aria-label="Doc321 home"><img src="/doc321-logo.svg?v=2" width="274" height="58" alt="Doc321" decoding="async" fetchPriority="high" /></a>
          <nav className="np-nav" aria-label="Note menus">
            {menus.map(([label, items]) => (
              <div className="np-pop" key={label}>
                <button className="np-nav-item" type="button" aria-haspopup="menu" aria-expanded={menu === label} onClick={() => setMenu((value) => (value === label ? '' : label))} onPointerEnter={(event) => { if (event.pointerType === 'mouse') setMenu((value) => (menus.some(([name]) => name === value) ? label : value)); }}>{label}</button>
                {menu === label ? menuList(label, items) : null}
              </div>
            ))}
          </nav>
          <div className="np-name">
            <input className="np-title" value={title} placeholder="Untitled note" aria-label="Note name" spellCheck={false} style={{ '--title-length': Math.max(10, title.length || 13) } as CSSProperties} onChange={(event) => setTitle(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); focusEditor(); } }} />
            <span className="np-save" title={formatSavedTime(savedAt)}><CloudCheck aria-hidden="true" /><span>{formatSavedTime(savedAt)}</span></span>
          </div>
          <div className="np-actions">
            <button className="np-action is-quiet" type="button" onClick={() => fileInputRef.current?.click()} aria-label="Open a text, Markdown or HTML file"><FolderOpen aria-hidden="true" /><span>Open</span></button>
            <a className="np-action is-tools" href="/tools/" aria-label="View all Doc321 tools"><LayoutGrid aria-hidden="true" /><span>All Tools</span></a>
            <div className="np-pop">
              <button className="np-action is-main" type="button" aria-haspopup="menu" aria-expanded={menu === 'download'} aria-label="Download" onClick={() => setMenu((value) => (value === 'download' ? '' : 'download'))}><Download aria-hidden="true" /><span>Download</span><ChevronDown className="np-caret" aria-hidden="true" /></button>
              {menu === 'download' ? menuList('Download note', [...downloads, null, copyItem]) : null}
            </div>
          </div>
        </div>

        <div className="np-toolrow">
        <div className="np-toolbar" role="toolbar" aria-label="Notepad toolbar" onMouseDown={keepSelection}>
          <div className="np-toolgroup is-history">{tool('Undo', <Undo2 />, () => runCommand('undo'))}{tool('Redo', <Redo2 />, () => runCommand('redo'))}</div>
          <div className="np-toolgroup">
            <select className="np-select is-more np-heading" value={blockType} onChange={(event) => setHeading(event.target.value)} aria-label="Text style"><option value="p">Normal text</option><option value="h1">Heading 1</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option><option value="h4">Heading 4</option><option value="h5">Heading 5</option><option value="h6">Heading 6</option></select>
            <select className="np-select is-more np-font" value={fontFamily} onChange={(event) => setFont(event.target.value)} aria-label="Font family"><option value="Inter, Arial, sans-serif">Inter</option><option>Arial</option><option>Georgia</option><option>Verdana</option><option>Tahoma</option><option>Trebuchet MS</option><option>Times New Roman</option><option>Courier New</option></select>
          </div>
          <div className="np-toolgroup">{tool('Bold', <Bold />, () => runCommand('bold'), 'bold')}{tool('Italic', <Italic />, () => runCommand('italic'), 'italic')}{tool('Underline', <Underline />, () => runCommand('underline'), 'underline')}{tool('Strikethrough', <Strikethrough />, () => runCommand('strikeThrough'), 'strikeThrough', true)}
            <label className="np-color is-more" title="Text color"><span aria-hidden="true">A</span><i style={{ background: textColor }} aria-hidden="true" /><input type="color" value={textColor} onChange={(event) => setColor(event.target.value)} aria-label="Text color" /></label>
          </div>
          <div className="np-toolgroup">{tool('Bulleted list', <List />, () => runCommand('insertUnorderedList'), 'insertUnorderedList')}{tool('Numbered list', <ListOrdered />, () => runCommand('insertOrderedList'), 'insertOrderedList', true)}</div>
          <div className="np-toolgroup">{tool('Align left', <AlignLeft />, () => runCommand('justifyLeft'), undefined, true)}{tool('Align center', <AlignCenter />, () => runCommand('justifyCenter'), 'justifyCenter', true)}{tool('Align right', <AlignRight />, () => runCommand('justifyRight'), 'justifyRight', true)}</div>
          <div className="np-toolgroup"><div className="np-pop np-insert">
            <button className={`np-btn${menu === 'insert' ? ' is-on' : ''}`} type="button" title="Insert" aria-label="Insert" aria-haspopup="menu" aria-expanded={menu === 'insert'} onClick={() => setMenu((value) => (value === 'insert' ? '' : 'insert'))}><Plus /><span>Insert</span></button>
            {menu === 'insert' ? menuList('Insert', inserts) : null}
          </div></div>
          <div className="np-toolgroup">
            <button className={`np-btn is-more${listening ? ' is-recording' : ''}`} type="button" onClick={toggleSpeech} title="Speech to text" aria-label="Speech to text" aria-pressed={listening}>{listening ? <MicOff /> : <Mic />}</button>
            <button className="np-btn is-more" type="button" disabled={!hasContent} onClick={clearEditor} title="Clear note" aria-label="Clear note"><Trash2 /></button>
          </div>
          <button className={`np-btn np-more${moreOpen ? ' is-on' : ''}`} type="button" title={moreOpen ? 'Fewer tools' : 'More tools'} aria-label={moreOpen ? 'Fewer tools' : 'More tools'} aria-expanded={moreOpen} onClick={() => setMoreOpen((value) => !value)}><ChevronDown /></button>
        </div>
        </div>
      </div>

      <div className="np-workspace">
        <div className="np-paper" style={{ zoom: zoom / 100 }}>
          <div ref={editorRef} className="np-editor" contentEditable suppressContentEditableWarning data-placeholder="Start writing here…" onInput={scheduleEditorSync} onBlur={flushEditor} spellCheck role="textbox" aria-multiline="true" aria-label="Online notepad editor" />
        </div>
      </div>

      {status ? <div className="np-toast" role="status"><Check aria-hidden="true" />{status}{cleared ? <button type="button" onClick={restoreCleared}>Undo</button> : null}</div> : null}

      <div className="np-statusbar">
        <div className="np-stats"><span><b>{stats.words}</b> words</span><span><b>{stats.characters}</b> characters</span></div>
        <div className="np-view">
          <button className={`np-btn np-lines${lined ? ' is-on' : ''}`} type="button" title="Lined paper" aria-label="Lined paper" aria-pressed={lined} onClick={() => setLined((value) => !value)}><Rows3 /><span>Lines</span></button>
          <div className="np-zoom"><button className="np-btn" type="button" onClick={() => changeZoom(-25)} disabled={zoom <= 75} aria-label="Zoom out"><ZoomOut /></button><span>{zoom}%</span><button className="np-btn" type="button" onClick={() => changeZoom(25)} disabled={zoom >= 200} aria-label="Zoom in"><ZoomIn /></button></div>
          <button className="np-btn" type="button" onClick={() => setDarkMode((value) => !value)} title={darkMode ? 'Light mode' : 'Dark mode'} aria-label={darkMode ? 'Light mode' : 'Dark mode'}>{darkMode ? <Sun /> : <Moon />}</button>
          <button className="np-btn" type="button" onClick={toggleFullscreen} title={fullscreen ? 'Exit full screen' : 'Full screen'} aria-label={fullscreen ? 'Exit full screen' : 'Full screen'}>{fullscreen ? <Minimize2 /> : <Maximize2 />}</button>
        </div>
      </div>
    </div>
  );
}
