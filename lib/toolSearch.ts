export type SearchTool = { route: string; name: string; words: string };

/** Ranks tools for the header, home page and tools page search boxes. */
export function rankTools<T extends SearchTool>(tools: readonly T[], query: string, limit: number): T[] {
  const text = query.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!text) return [];
  const tokens = text.split(' ').filter((token) => token !== 'to' && token !== 'a' && token !== 'the');
  return tools
    .map((tool) => {
      const name = tool.name.toLowerCase();
      let score = 0;
      if (name === text) score = 120;
      else if (name.startsWith(text)) score = 100;
      else if (name.includes(text)) score = 80;
      else if (tool.words.includes(text)) score = 50;
      else if (tokens.length) {
        const hits = tokens.filter((token) => name.includes(token) || tool.words.includes(token)).length;
        if (hits === tokens.length) score = 40;
      }
      return { tool, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.tool.name.length - b.tool.name.length || a.tool.name.localeCompare(b.tool.name))
    .slice(0, limit)
    .map((entry) => entry.tool);
}
