/**
 * The editor shows a document on separate sheets, and a long paragraph or list can be cut in two at the foot of a sheet.
 * This gives back the document as one piece.
 */
export function joinedDocument(root: HTMLElement): HTMLElement {
  const copy = root.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[data-fwo-page-break]').forEach((marker) => marker.remove());
  copy.querySelectorAll<HTMLElement>(':scope > .fwo-page-sheet').forEach((page) => page.replaceWith(...Array.from(page.childNodes)));
  copy.querySelectorAll<HTMLElement>('[data-fwo-block-continuation],[data-fwo-list-continuation]').forEach((part) => {
    let before = part.previousElementSibling;
    while (before?.matches('[data-fwo-header],[data-fwo-footer]')) before = before.previousElementSibling;
    const wholeItems = part.hasAttribute('data-fwo-list-continuation');
    part.removeAttribute('data-fwo-block-continuation');
    part.removeAttribute('data-fwo-list-continuation');
    if (!before || before.tagName !== part.tagName) return;
    if (!wholeItems && /^(?:UL|OL)$/.test(part.tagName) && before.lastElementChild && part.firstElementChild) {
      before.lastElementChild.append(...Array.from(part.firstElementChild.childNodes));
      part.firstElementChild.remove();
    }
    before.append(...Array.from(part.childNodes));
    part.remove();
  });
  // The editor uses an empty mark to hold a text size before anything is typed.
  const walker = copy.ownerDocument.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) { const text = walker.currentNode as Text; if (text.data.includes('\u200b')) text.data = text.data.replaceAll('\u200b', ''); }
  return copy;
}
