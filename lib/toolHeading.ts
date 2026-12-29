import type { PlatformToolDefinition } from '@/tools/platform/catalog';
import { directoryGroupId, groupDefinition } from './toolDesign';

export function toolHeading(tool: PlatformToolDefinition | undefined, fallback: string) {
  if (tool && ['/word-online', '/powerpoint-online', '/spreadsheet-online'].includes(tool.route)) return tool.name;
  const name = (tool?.name || fallback).replace(/\s+online$/i, '').trim();
  if (/^(\S+|scan) to (word|excel|pdf\S*|\S+)$/i.test(name) && !/^(speech|text) to/i.test(name)) return `Convert ${name}`;
  return name;
}

/** The section a tool belongs to, used for breadcrumbs and "see more" links. */
export function toolSection(tool: PlatformToolDefinition | undefined) {
  if (tool?.kind === 'converter') return { label: 'Convert', href: '/convert' };
  if (tool?.kind === 'viewer') return { label: 'View', href: '/view' };
  if (tool?.kind === 'editor') return { label: 'Edit', href: '/edit' };
  if (tool?.kind === 'creator') return { label: 'Create', href: '/create' };
  if (!tool) return { label: 'Tools', href: '/tools' };
  const group = groupDefinition(directoryGroupId(tool));
  return { label: group.label, href: `/tools#tools-${group.id}` };
}
