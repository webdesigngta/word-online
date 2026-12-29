import { PlatformTaskPage } from '@/components/PlatformTaskPage';
import { SentenceCounterInterface } from '@/components/SentenceCounterInterface';
import { toolRouteMetadata } from '@/lib/toolRouteMetadata';
import { getAllPlatformToolByRoute } from '@/tools/platform/allTools';

const tool = getAllPlatformToolByRoute('/sentence-counter')!;

export const metadata = toolRouteMetadata(tool.route);

export default function Page() {
  return <PlatformTaskPage route={tool.route} title={tool.title} description={tool.description} tool={<SentenceCounterInterface toolId={tool.id} />} details={[]} faq={[]} />;
}
