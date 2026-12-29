import { pageMetadata } from '@/lib/seo';
import { getWordInterface } from '@/tools/word/interfaces/config';
import { WordEditorExperience } from '@/components/WordEditorExperience';
import { NativeToolEditorial } from '@/components/NativeToolEditorial';
import { SiteFooter } from '@/components/SiteFooter';

const tool = getWordInterface('docx-editor');
export const metadata = pageMetadata({ title: tool.title, description: tool.description, path: tool.route });

export default function DocxEditorPage() {
  return (
    <>
      <WordEditorExperience interfaceId="docx-editor" heading="DOCX Editor Online" runtimeOptions={{ documentId: 'docx-editor' }} intentPrompt="docx-editor" />
      <NativeToolEditorial route={tool.route} />
      <SiteFooter />
    </>
  );
}
