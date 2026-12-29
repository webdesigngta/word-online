'use client';

import { useEffect } from 'react';
import { joinedDocument } from '@/tools/word/shared/editorContent';
import { htmlToDoc } from '@/tools/word/shared/htmlToDoc';

function editorElement() {
  return document.querySelector<HTMLElement>('.editor-page');
}

function documentTitle() {
  const input = document.querySelector<HTMLInputElement>('.docs-document-title');
  const clean = (input?.value || 'Untitled document').replace(/[\\/:*?"<>|]+/g, '').trim();
  return clean || 'Untitled document';
}

/** Saves the open document as a .doc file for older versions of Word. */
export function downloadLegacyDoc() {
  const editor = editorElement();
  if (!editor) return;
  const content = joinedDocument(editor);
  content.querySelectorAll('[data-fwo-header],[data-fwo-footer]').forEach((region) => region.remove());
  content.querySelectorAll<HTMLElement>('.fwo-checklist > li').forEach((item) => item.prepend(item.dataset.checked === 'true' ? '\u2611\u00a0' : '\u2610\u00a0'));
  const title = documentTitle();
  const blob = htmlToDoc(content.innerHTML, title, { font: 'Arial', css: 'h1{font-size:28pt}h2{font-size:22pt}h3{font-size:18pt}.fwo-checklist{list-style:none}' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${title}.doc`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function makeMenuItem() {
  const wrap = document.createElement('div');
  wrap.className = 'fwo-doc-download-wrap';

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'fwo-main-menu-item fwo-doc-download';
  button.setAttribute('role', 'menuitem');
  button.setAttribute('aria-label', 'Download Word 97–2003 DOC');
  button.innerHTML = '<span class="fwo-menu-empty-icon" aria-hidden="true"></span><span>Word 97–2003 (.doc)</span><span class="fwo-menu-shortcut"></span>';
  button.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    downloadLegacyDoc();
    document.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
  });

  wrap.appendChild(button);
  return wrap;
}

export function LegacyDocDownload() {
  useEffect(() => {
    let scheduled = false;

    const enhance = () => {
      scheduled = false;
      const submenus = Array.from(document.querySelectorAll<HTMLElement>('.fwo-submenu[role="menu"]'));
      for (const submenu of submenus) {
        if (submenu.querySelector('.fwo-doc-download')) continue;

        const docxButton = Array.from(submenu.querySelectorAll<HTMLButtonElement>('.fwo-main-menu-item'))
          .find((button) => button.textContent?.trim() === 'Word (.docx)');
        if (!docxButton) continue;

        const docxWrap = docxButton.parentElement;
        const item = makeMenuItem();
        if (docxWrap?.parentElement === submenu) docxWrap.insertAdjacentElement('afterend', item);
        else submenu.insertBefore(item, submenu.children[1] || null);
      }
    };

    const scheduleEnhance = () => {
      if (scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(enhance);
    };

    const observer = new MutationObserver(scheduleEnhance);
    observer.observe(document.body, { childList: true, subtree: true });

    const onMenuInteraction = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('.fwo-main-menu-row')) scheduleEnhance();
    };
    document.addEventListener('click', onMenuInteraction, true);
    document.addEventListener('mouseover', onMenuInteraction, true);
    scheduleEnhance();

    return () => {
      observer.disconnect();
      document.removeEventListener('click', onMenuInteraction, true);
      document.removeEventListener('mouseover', onMenuInteraction, true);
    };
  }, []);

  return null;
}
