import Link from 'next/link';
import { HeaderNav } from '@/components/HeaderNav';
import { ToolVisual } from '@/components/ToolVisual';
import { searchIndex } from '@/lib/searchIndex';
import { headerMenu, popularLinks } from '@/lib/siteNav';
import { allLivePlatformTools } from '@/tools/platform/allTools';

const menuRoutes = new Set([...popularLinks, ...headerMenu.flatMap((group) => group.sections.flatMap((section) => section.links))].map(([, href]) => href));

export function SiteHeader() {
  const icons = Object.fromEntries(allLivePlatformTools.filter((tool) => menuRoutes.has(tool.route)).map((tool) => [tool.route, <ToolVisual tool={tool} size="sm" key={tool.id} />]));
  return (
    <header className="sh">
      <div className="sh-inner">
        <div className="sh-brand">
          <Link href="/" className="sh-logo" aria-label="DOC321 home">
            <img src="/doc321-logo.svg?v=2" width="274" height="58" alt="DOC321" decoding="async" fetchPriority="high" />
          </Link>
        </div>
        <HeaderNav groups={headerMenu} popular={popularLinks} icons={icons} tools={searchIndex} />
      </div>
    </header>
  );
}
