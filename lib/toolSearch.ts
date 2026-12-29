export type SearchTool = { route: string; name: string; words: string };

const ignored = new Set(['to', 'a', 'an', 'the', 'my', 'i', 'in', 'into', 'of', 'from', 'for', 'with', 'and', 'or', 'on', 'it', 'is', 'how', 'do', 'can', 'want', 'need', 'make', 'file', 'files', 'free', 'online', 'tool', 'please']);

/** Everyday words people type, matched to the words used in tool names. */
const sameAs: Record<string, string> = {
  smaller: 'compress', small: 'compress', shrink: 'compress', reduce: 'compress', size: 'compress', resize: 'compress', combine: 'merge', join: 'merge', together: 'merge',
  separate: 'split', divide: 'split', remove: 'delete', turn: 'rotate', reorder: 'organize', rearrange: 'organize', order: 'organize', arrange: 'organize',
  password: 'protect', lock: 'protect', encrypt: 'protect', open: 'viewer', read: 'viewer', view: 'viewer', see: 'viewer', change: 'edit', modify: 'edit', type: 'edit',
  photo: 'jpg', photos: 'jpg', picture: 'image', pictures: 'image', jpeg: 'jpg', spreadsheet: 'excel', sheet: 'excel', table: 'excel', slides: 'powerpoint', slideshow: 'powerpoint',
  scanned: 'scan', searchable: 'ocr', recognize: 'ocr', fix: 'repair', broken: 'repair', damaged: 'repair', corrupted: 'repair', cv: 'resume', bill: 'invoice', receipt: 'invoice', fill: 'filler', word: 'docx',
  mail: 'email', emails: 'email', outlook: 'email', ruled: 'lined', grid: 'lined', graph: 'lined', jupyter: 'jupyter', colab: 'jupyter', txt: 'text', form: 'filler', forms: 'filler', highlight: 'annotator', annotate: 'annotator', comment: 'annotator', trim: 'crop', dictate: 'speech', voice: 'speech', diff: 'compare', differences: 'compare', signature: 'sign', notes: 'notepad', translate: 'translate', summary: 'summarizer', summarize: 'summarizer', blackout: 'redact', hide: 'redact',
};

/** Ranks tools for the header, home page and tools page search boxes. */
export function rankTools<T extends SearchTool>(tools: readonly T[], query: string, limit: number): T[] {
  const text = query.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!text) return [];
  const spoken = text.split(/[^a-z0-9/]+/).filter(Boolean).map((token) => (token.length > 3 && token.endsWith('s') && !token.endsWith('ss') && !sameAs[token] ? token.slice(0, -1) : token));
  const useful = spoken.filter((token) => !ignored.has(token));
  const tokens = useful.length ? useful : spoken;
  return tools
    .map((tool) => {
      const name = tool.name.toLowerCase();
      let score = 0;
      if (name === text) score = 120;
      else if (name.startsWith(text)) score = 100;
      else if (name.includes(text)) score = 80;
      else if (tool.words.includes(text)) score = 50;
      else if (tokens.length) {
        let points = 0;
        let hits = 0;
        let last = -1;
        for (const token of tokens) {
          const alias = sameAs[token];
          const place = name.indexOf(token) >= 0 ? name.indexOf(token) : alias ? name.indexOf(alias) : -1;
          // "PDF into Excel" should offer PDF to Excel before Excel to PDF.
          if (place > last && last >= 0) points += 3;
          if (place >= 0) last = place;
          if (name.includes(token)) points += 10;
          else if (alias && name.includes(alias)) points += 9;
          else if (tool.words.includes(token)) points += 5;
          else continue;
          hits += 1;
        }
        // Every word matching is best. Otherwise more than half is enough to offer the tool.
        if (hits === tokens.length) score = 30 + points / tokens.length;
        else if (hits * 2 > tokens.length) score = points / tokens.length;
      }
      return { tool, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.tool.name.length - b.tool.name.length || a.tool.name.localeCompare(b.tool.name))
    .slice(0, limit)
    .map((entry) => entry.tool);
}
