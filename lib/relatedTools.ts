import type { PlatformToolDefinition } from '@/tools/platform/catalog';
import { allLivePlatformTools } from '@/tools/platform/allTools';
import { directoryGroupId, familyForType, relatedToolScore } from './toolDesign';
import { toolContent } from './content';

const nextByFamily: Record<string, readonly string[]> = {
  pdf: ['/compress-pdf', '/merge-pdf', '/sign-pdf', '/protect-pdf', '/edit-pdf', '/pdf-to-word'],
  word: ['/docx-editor', '/word-to-pdf', '/compress-docx', '/add-page-numbers-word', '/word-count'],
  sheet: ['/xlsx-editor', '/excel-to-pdf', '/xlsx-to-csv', '/csv-to-xlsx'],
  slides: ['/pptx-editor', '/ppt-to-pdf', '/presentation-maker'],
  image: ['/jpg-to-pdf', '/image-to-word', '/png-to-pdf'],
  text: ['/word-count', '/spell-checker', '/txt-to-docx', '/change-text-case'],
};

const byRoute = new Map(allLivePlatformTools.map((tool) => [tool.route, tool]));

/** The closest tools, plus two neighbours from the same family so no tool is left without links to it. */
export function relatedTools(current: PlatformToolDefinition, count = 8): PlatformToolDefinition[] {
  const family = allLivePlatformTools.filter((tool) => directoryGroupId(tool) === directoryGroupId(current));
  const at = family.findIndex((tool) => tool.route === current.route);
  const neighbours = [1, 2].map((step) => family[(at + step) % family.length]).filter((tool) => tool && tool.route !== current.route);
  const closest = [...allLivePlatformTools]
    .filter((tool) => tool.route !== current.route && !neighbours.includes(tool))
    .sort((a, b) => relatedToolScore(current, b) - relatedToolScore(current, a) || a.route.localeCompare(b.route))
    .slice(0, count - new Set(neighbours).size);
  return [...closest, ...new Set(neighbours)];
}

/** Useful follow-up tools for the kind of file this tool produces. */
export function nextTools(current: PlatformToolDefinition) {
  const family = [...current.output, ...current.input].map(familyForType).find((value) => nextByFamily[value]) ?? 'pdf';
  return nextByFamily[family]
    .filter((route) => route !== current.route)
    .map((route) => byRoute.get(route))
    .filter((tool): tool is PlatformToolDefinition => Boolean(tool))
    .slice(0, 3)
    .map((tool) => ({ name: tool.name, route: tool.route, note: toolContent(tool.route)?.tagline ?? tool.primaryIntent }));
}
