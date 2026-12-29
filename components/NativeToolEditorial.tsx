import { FaqJsonLd, HowToJsonLd, ToolJsonLd } from '@/components/JsonLd';
import { ToolPageContent } from '@/components/ToolPageContent';
import { toolContent } from '@/lib/content';
import { toolHeading } from '@/lib/toolHeading';
import { getAllPlatformToolByRoute } from '@/tools/platform/allTools';

/** The written part of pages where the editor itself fills the top of the screen. */
export function NativeToolEditorial({ route, showHeading = false }: { route: string; showHeading?: boolean }) {
  const tool = getAllPlatformToolByRoute(route);
  const content = toolContent(route);
  if (!tool || !content) return null;
  const heading = toolHeading(tool, tool.name);

  return (
    <>
      <div className="tp tp-below-editor">
        <div className="tp-wrap">
          {showHeading ? <div className="tp-head"><h1>{tool.name}</h1><p>{content.tagline}</p></div> : null}
          <ToolPageContent tool={tool} content={content} />
        </div>
      </div>
      {content.faq?.length ? <FaqJsonLd items={content.faq} /> : null}
      <HowToJsonLd name={`How to use ${heading}`} description={content.tagline} steps={content.steps} path={tool.route} />
      <ToolJsonLd name={tool.name} description={content.tagline} path={tool.route} />
    </>
  );
}
