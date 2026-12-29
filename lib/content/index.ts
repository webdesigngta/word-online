import { pageFaq } from './faq';
import { moreContent } from './more';
import { pdfContent } from './pdf';
import { quickContent } from './quick';
import { wordContent } from './word';
import type { ToolContent } from './types';

export type { ToolContent } from './types';

const content: Record<string, ToolContent> = { ...pdfContent, ...wordContent, ...moreContent, ...quickContent };

export function toolContent(route: string): ToolContent | undefined {
  const key = route.replace(/\/$/, '');
  const page = content[key];
  return page && { ...page, faq: page.faq ?? pageFaq[key] };
}
