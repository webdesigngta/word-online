import { moreContent } from './more';
import { pdfContent } from './pdf';
import { wordContent } from './word';
import type { ToolContent } from './types';

export type { ToolContent } from './types';

const content: Record<string, ToolContent> = { ...pdfContent, ...wordContent, ...moreContent };

export function toolContent(route: string): ToolContent | undefined {
  return content[route.replace(/\/$/, '')];
}
