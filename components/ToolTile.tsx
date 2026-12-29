import Link from 'next/link';
import { ToolVisual } from '@/components/ToolVisual';
import { toolContent } from '@/lib/content';
import type { PlatformToolDefinition } from '@/tools/platform/catalog';

/** One tool in a grid: icon, name and what it does. Used on the home, tools and hub pages. */
export function ToolTile({ tool }: { tool: PlatformToolDefinition }) {
  return (
    <Link className="tile" href={tool.route} prefetch={false}>
      <ToolVisual tool={tool} />
      <span><strong>{tool.name}</strong><small>{toolContent(tool.route)?.tagline ?? tool.primaryIntent}</small></span>
    </Link>
  );
}
