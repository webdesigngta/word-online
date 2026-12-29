import { Breadcrumbs } from '@/components/Breadcrumbs';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { ToolGroups } from '@/components/ToolGroups';
import { ToolSearch } from '@/components/ToolSearch';
import { searchIndex } from '@/lib/searchIndex';
import { pageMetadata } from '@/lib/seo';
import { allLivePlatformTools } from '@/tools/platform/allTools';

export const metadata = pageMetadata({
  title: 'All PDF, Word and Document Tools – Free and Online',
  description: `Browse all ${allLivePlatformTools.length} free tools for PDF, Word, Excel, PowerPoint, images and text. They run in your browser, with no account needed.`,
  path: '/tools',
});

export default function ToolsPage() {
  return (
    <>
      <SiteHeader />
      <main className="hub">
        <div className="hub-top">
          <div className="hub-wrap">
            <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Tools' }]} path="/tools" />
            <h1>All document tools</h1>
            <p>{allLivePlatformTools.length} free tools for PDF, Word, Excel, PowerPoint, images and text.</p>
            <ToolSearch tools={searchIndex} />
          </div>
        </div>
        <div className="hub-wrap"><ToolGroups tools={allLivePlatformTools} /></div>
      </main>
      <SiteFooter />
    </>
  );
}
