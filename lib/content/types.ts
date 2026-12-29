export type ContentItem = { title: string; text: string };
export type ContentFaq = { question: string; answer: string };

/** Hand-written copy for one tool page. Anything left out falls back to the page's own copy. */
export type ToolContent = {
  /** One plain sentence shown under the H1 and used for the meta description. */
  tagline: string;
  steps: ContentItem[];
  details?: ContentItem[];
  faq?: ContentFaq[];
};

function items(rows: readonly string[]): ContentItem[] {
  return rows.map((row) => {
    const at = row.indexOf('|');
    return { title: row.slice(0, at).trim(), text: row.slice(at + 1).trim() };
  });
}

/** Rows are written as "Title|Text" to keep the copy easy to read and edit. */
export function copy(tagline: string, steps: readonly string[], details?: readonly string[], faq?: readonly string[]): ToolContent {
  return {
    tagline,
    steps: items(steps),
    details: details ? items(details) : undefined,
    faq: faq ? items(faq).map(({ title, text }) => ({ question: title, answer: text })) : undefined,
  };
}
