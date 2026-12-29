import { NotepadPlainPaste } from '@/components/NotepadPlainPaste';
import { NotepadInterface } from '@/components/NotepadInterface';
import { NativeToolEditorial } from '@/components/NativeToolEditorial';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { ToolViewAnalytics } from '@/components/ToolViewAnalytics';
import { pageMetadata } from '@/lib/seo';
import { getPlatformToolByRoute } from '@/tools/platform/catalog';

const route = '/online-notepad';
const tool = getPlatformToolByRoute(route)!;

export const metadata = pageMetadata({
  title: tool.title,
  description: tool.description,
  path: tool.route,
});

export default function Page() {
  return (
    <>
      <ToolViewAnalytics toolId={tool.id} route={route} />
      <SiteHeader />
      <NotepadPlainPaste />
      <main className="notepad-native-page">
        <div className="notepad-native-wrap">
          <NotepadInterface toolId={tool.id} />
        </div>
      </main>
      <NativeToolEditorial route={route} showHeading />
      <SiteFooter />
    </>
  );
}
