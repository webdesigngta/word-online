import { allLivePlatformTools } from '@/tools/platform/allTools';
import type { SearchTool } from './toolSearch';

/** Small index sent to the browser: only what the search box needs. */
export const searchIndex: readonly SearchTool[] = allLivePlatformTools.map((tool) => {
  const name = tool.name.toLowerCase();
  const words = [...tool.input, ...tool.output, ...tool.secondaryKeywords]
    .join(' ').toLowerCase().split(/[^a-z0-9/]+/)
    .filter((word, index, list) => word.length > 1 && !['online', 'free', 'to', 'the', 'and'].includes(word) && !name.includes(word) && list.indexOf(word) === index)
    .join(' ');
  return { route: tool.route, name: tool.name, words };
});
