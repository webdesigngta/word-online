import { PlatformTaskPage } from '@/components/PlatformTaskPage';
import { PdfToTextInterface } from '@/components/PdfToTextInterface';
import { toolRouteMetadata } from '@/lib/toolRouteMetadata';
import { getAllPlatformToolByRoute } from '@/tools/platform/allTools';

const tool = getAllPlatformToolByRoute('/pdf-to-text')!;

export const metadata = toolRouteMetadata(tool.route);

export default function Page() {
  return <PlatformTaskPage route={tool.route} title={tool.title} description={tool.description} tool={<PdfToTextInterface toolId={tool.id} />} details={[]} faq={[]} />;
}
