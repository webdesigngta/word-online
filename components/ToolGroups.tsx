import { ToolTile } from '@/components/ToolTile';
import { DIRECTORY_GROUPS, directoryGroupId } from '@/lib/toolDesign';
import type { PlatformToolDefinition } from '@/tools/platform/catalog';

const rank = { P0: 0, P1: 1, P2: 2, P3: 3 } as const;

/** Tools sorted into families, with links to jump between them. */
export function ToolGroups({ tools }: { tools: readonly PlatformToolDefinition[] }) {
  const groups = DIRECTORY_GROUPS
    .map((group) => ({
      ...group,
      tools: tools.filter((tool) => directoryGroupId(tool) === group.id).sort((a, b) => rank[a.priority] - rank[b.priority]),
    }))
    .filter((group) => group.tools.length);

  return (
    <>
      {groups.length > 1 ? (
        <nav className="tg-jump" aria-label="Jump to a section">
          {groups.map((group) => <a href={`#tools-${group.id}`} key={group.id}>{group.label}</a>)}
        </nav>
      ) : null}
      {groups.map((group) => (
        <section className="tg" id={`tools-${group.id}`} key={group.id}>
          <div className="tg-head"><h2>{group.label}</h2><p>{group.description}</p></div>
          <div className="tiles">{group.tools.map((tool) => <ToolTile tool={tool} key={tool.id} />)}</div>
        </section>
      ))}
    </>
  );
}
