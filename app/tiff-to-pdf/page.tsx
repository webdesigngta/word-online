import { PlatformTaskPage } from '@/components/PlatformTaskPage';
import { FilesToPdfInterface } from '@/components/FilesToPdfInterface';
import { toolRouteMetadata } from '@/lib/toolRouteMetadata';
import { getAllPlatformToolByRoute } from '@/tools/platform/allTools';

const tool = getAllPlatformToolByRoute('/tiff-to-pdf')!;

export const metadata = toolRouteMetadata(tool.route);

export default function Page() {
  return <PlatformTaskPage route={tool.route} title={tool.title} description={tool.description} tool={<FilesToPdfInterface mode="tiff" toolId={tool.id} />} details={[]} faq={[]} />;
}
