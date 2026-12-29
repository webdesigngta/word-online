'use client';

import { useEffect } from 'react';

function plainTextPaste(editor: HTMLElement, event: ClipboardEvent) {
  const text = event.clipboardData?.getData('text/plain');
  if (text == null) return;
  event.preventDefault();
  event.stopPropagation();

  editor.focus({ preventScroll: true });
  const selection = window.getSelection();
  if (!selection?.rangeCount || !editor.contains(selection.getRangeAt(0).commonAncestorContainer)) {
    document.execCommand('insertText', false, text);
  } else {
    const range = selection.getRangeAt(0);
    range.deleteContents();
    const fragment = document.createDocumentFragment();
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    lines.forEach((line, index) => {
      if (index) fragment.appendChild(document.createElement('br'));
      if (line) fragment.appendChild(document.createTextNode(line));
    });
    const last = fragment.lastChild;
    range.insertNode(fragment);
    if (last) {
      const nextRange = document.createRange();
      nextRange.setStartAfter(last);
      nextRange.collapse(true);
      selection.removeAllRanges();
      selection.addRange(nextRange);
    }
  }

  editor.dispatchEvent(new Event('input', { bubbles: true }));
}

/** Pastes into the notepad as plain text, so copied web pages do not bring their styling along. */
export function NotepadPlainPaste() {
  useEffect(() => {
    const attach = () => {
      const editor = document.querySelector<HTMLElement>('.np-editor[contenteditable="true"]');
      if (!editor || editor.dataset.doc321PlainPaste === 'true') return;
      editor.dataset.doc321PlainPaste = 'true';
      const handler = (event: ClipboardEvent) => plainTextPaste(editor, event);
      editor.addEventListener('paste', handler, true);
      (editor as HTMLElement & { __doc321PasteCleanup?: () => void }).__doc321PasteCleanup = () => editor.removeEventListener('paste', handler, true);
    };

    attach();
    const observer = new MutationObserver(attach);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      const editor = document.querySelector<HTMLElement>('.np-editor[data-doc321-plain-paste="true"]') as (HTMLElement & { __doc321PasteCleanup?: () => void }) | null;
      editor?.__doc321PasteCleanup?.();
      editor?.removeAttribute('data-doc321-plain-paste');
    };
  }, []);

  return null;
}
