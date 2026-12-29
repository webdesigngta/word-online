import { WordEditorExperience } from '@/components/WordEditorExperience';
import { ToolJsonLd } from '@/components/JsonLd';
import { pageMetadata } from '@/lib/seo';
import { wordToolSeo } from '@/tools/word';

const baseMetadata = pageMetadata(wordToolSeo);

export const metadata = {
  ...baseMetadata,
  title: { absolute: wordToolSeo.title },
};

export default function WordOnlinePage() {
  return (
    <>
      <WordEditorExperience interfaceId="word-online" heading="Word Online editor" />
      <ToolJsonLd name="Word Online" description="Write and edit Word documents in your browser and save them as DOCX." path="/word-online" />
    </>
  );
}
