import { WordEditorExperience } from '@/components/WordEditorExperience';
import { NativeToolEditorial } from '@/components/NativeToolEditorial';
import { SiteFooter } from '@/components/SiteFooter';
import { pageMetadata } from '@/lib/seo';
import { wordToolSeo } from '@/tools/word';

export const metadata = pageMetadata(wordToolSeo);

export default function WordOnlinePage() {
  return (
    <>
      <WordEditorExperience interfaceId="word-online" heading="Word Online editor" />
      <NativeToolEditorial route="/word-online" />
      <SiteFooter />
    </>
  );
}
