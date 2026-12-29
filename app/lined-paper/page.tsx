import { PlatformTaskPage } from '@/components/PlatformTaskPage';
import { LinedPaperInterface } from '@/components/LinedPaperInterface';
import { toolRouteMetadata } from '@/lib/toolRouteMetadata';
import { getAllPlatformToolByRoute } from '@/tools/platform/allTools';

const tool = getAllPlatformToolByRoute('/lined-paper')!;

export const metadata = toolRouteMetadata(tool.route);

export default function Page() {
  return <PlatformTaskPage route={tool.route} title={tool.title} description={tool.description} tool={<LinedPaperInterface toolId={tool.id} />} details={[]} faq={[]} />;
}
