'use client';

import { useEffect, useState } from 'react';

export type EditorIntentMode = 'docx-editor' | 'create-word-document';

function focusEditor() {
  document.querySelector<HTMLElement>('.editor-page')?.focus({ preventScroll: true });
}

function openDocumentPicker() {
  document.querySelector<HTMLInputElement>('.editor-route input.hidden-input[type="file"]')?.click();
}

function openTemplates() {
  const pageTools = document.querySelector<HTMLButtonElement>('.fwo-page-tools-trigger');
  pageTools?.click();
  window.setTimeout(() => {
    const templateButton = Array.from(document.querySelectorAll<HTMLButtonElement>('.fwo-page-popover button'))
      .find((button) => button.textContent?.includes('Templates'));
    templateButton?.click();
  }, 0);
}

export function EditorIntentPrompt({ mode }: { mode: EditorIntentMode }) {
  const [visible, setVisible] = useState(true);
  // The card has done its job once a file is chosen.
  useEffect(() => {
    const onChange = (event: Event) => {
      if ((event.target as HTMLElement | null)?.matches?.('.editor-route input.hidden-input[type="file"]')) setVisible(false);
    };
    document.addEventListener('change', onChange, true);
    return () => document.removeEventListener('change', onChange, true);
  }, []);

  if (!visible) return null;

  const isDocx = mode === 'docx-editor';

  return (
    <aside className="fwo-intent-prompt" aria-label={isDocx ? 'DOCX editor start options' : 'New document start options'}>
      <style>{`
        .fwo-intent-prompt{position:fixed;z-index:145;right:18px;bottom:18px;width:min(400px,calc(100vw - 28px));border:1px solid #d7e0ee;border-radius:16px;background:#fff;box-shadow:0 12px 34px rgba(60,64,67,.18);padding:20px;font-family:Inter,Arial,Helvetica,sans-serif;color:#202124}.fwo-intent-prompt-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.fwo-intent-prompt h2{font-size:20px;line-height:1.35;margin:0}.fwo-intent-prompt p{font-size:16px;line-height:1.5;color:#3c485e;margin:6px 0 14px}.fwo-intent-prompt-close{border:0;background:transparent;color:#5f6368;border-radius:999px;width:40px;height:40px;flex:none;margin:-6px -6px 0 0;cursor:pointer;font-size:24px}.fwo-intent-prompt-actions{display:flex;gap:8px;flex-wrap:wrap}.fwo-intent-prompt-actions button{border:0;border-radius:999px;min-height:44px;padding:9px 18px;font-weight:700;font-size:16px;cursor:pointer}.fwo-intent-primary{background:#0b62e4;color:#fff}.fwo-intent-secondary{background:#eef3fb;color:#174ea6}@media(max-width:620px){.fwo-intent-prompt{right:14px;left:14px;bottom:14px;width:auto}}
      `}</style>
      <div className="fwo-intent-prompt-head">
        <div>
          <h2>{isDocx ? 'Open a Word file' : 'Start a new document'}</h2>
          <p>{isDocx ? 'Choose a DOCX file from your device, make your changes, then download it.' : 'Begin with a blank page, or pick a template for a resume, letter, report, invoice or meeting notes.'}</p>
        </div>
        <button className="fwo-intent-prompt-close" type="button" aria-label="Dismiss start options" onClick={() => setVisible(false)}>×</button>
      </div>
      <div className="fwo-intent-prompt-actions">
        {isDocx ? (
          <>
            <button className="fwo-intent-primary" type="button" onClick={openDocumentPicker}>Open a file</button>
            <button className="fwo-intent-secondary" type="button" onClick={() => { setVisible(false); focusEditor(); }}>Start blank</button>
          </>
        ) : (
          <>
            <button className="fwo-intent-primary" type="button" onClick={openTemplates}>Choose a template</button>
            <button className="fwo-intent-secondary" type="button" onClick={() => { setVisible(false); focusEditor(); }}>Start blank</button>
          </>
        )}
      </div>
    </aside>
  );
}
