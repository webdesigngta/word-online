import type { CSSProperties, ReactNode } from 'react';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { FaqJsonLd, HowToJsonLd, ToolJsonLd } from '@/components/JsonLd';
import { PdfJsWorkerSetup } from '@/components/PdfJsWorkerSetup';
import { ToolFeatureStrip } from '@/components/ToolFeatureStrip';
import { ToolPageContent } from '@/components/ToolPageContent';
import { ToolViewAnalytics } from '@/components/ToolViewAnalytics';
import { ToolWorkspace } from '@/components/ToolWorkspace';
import { toolContent, type ToolContent } from '@/lib/content';
import { howToTitle } from '@/lib/howTo';
import { nextTools } from '@/lib/relatedTools';
import { toolPalette } from '@/lib/toolDesign';
import { toolHeading, toolSection } from '@/lib/toolHeading';
import { uploadSpec } from '@/lib/uploadSpec';
import { getAllPlatformToolByRoute } from '@/tools/platform/allTools';

export function PlatformTaskPage({
  route,
  title,
  description,
  tool,
  details,
  faq,
}: {
  route: string;
  title: string;
  description: string;
  tool: ReactNode;
  details: Array<{ title: string; text: string }>;
  faq: Array<{ question: string; answer: string }>;
}) {
  const current = getAllPlatformToolByRoute(route);
  const palette = current ? toolPalette(current) : undefined;
  const toolId = current?.id ?? route.replace(/^\/|\/$/g, '').replace(/[^a-z0-9]+/g, '-');
  const usesPdf = /pdf/i.test([route, ...(current?.input ?? []), ...(current?.output ?? [])].join(' '));
  const written = toolContent(route);
  const content: ToolContent = {
    tagline: written?.tagline ?? description,
    steps: written?.steps ?? [],
    details: written?.details ?? details,
    faq: written?.faq ?? faq,
  };
  const heading = toolHeading(current, title);
  const section = toolSection(current);
  const crumbs = [{ label: 'Home', href: '/' }, section, { label: heading }];

  return (
    <>
      <ToolViewAnalytics toolId={toolId} route={current?.route ?? route} />
      {usesPdf ? <PdfJsWorkerSetup /> : null}
      <SiteHeader />
      <main className="platform-task-page tp" style={palette ? { '--tool-primary': palette.primary, '--tool-soft': palette.soft, '--tool-ink': palette.ink } as CSSProperties : undefined}>
        <div className="tp-wrap">
          <Breadcrumbs items={crumbs} path={current?.route ?? route} />
          <div className="tp-head">
            <h1>{heading}</h1>
            <p>{content.tagline}</p>
          </div>
          <ToolWorkspace upload={uploadSpec(current)} nextTools={current ? nextTools(current) : []}>{tool}</ToolWorkspace>
          <ToolFeatureStrip route={route} />
          {current ? <ToolPageContent tool={current} content={content} /> : null}
        </div>
      </main>
      <SiteFooter />
      {content.faq?.length ? <FaqJsonLd items={content.faq} /> : null}
      {current && content.steps.length ? <HowToJsonLd name={howToTitle(current)} description={content.tagline} steps={content.steps} path={current.route} /> : null}
      {current ? <ToolJsonLd name={current.name} description={content.tagline} path={current.route} /> : null}
    </>
  );
}
