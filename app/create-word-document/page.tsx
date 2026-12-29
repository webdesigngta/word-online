import { pageMetadata } from '@/lib/seo';
import { getWordInterface } from '@/tools/word/interfaces/config';
import { WordEditorExperience } from '@/components/WordEditorExperience';
import { SiteFooter } from '@/components/SiteFooter';
import { ToolJsonLd } from '@/components/JsonLd';

const tool = getWordInterface('create-word-document');
export const metadata = pageMetadata({ title: tool.title, description: tool.description, path: tool.route });

export default function CreateWordDocumentPage() {
  return (
    <>
      <WordEditorExperience
        interfaceId="create-word-document"
        heading="Create a Word Document Online"
        runtimeOptions={{ documentId: 'create-word-document', initialContent: '<p><br></p>' }}
        intentPrompt="create-word-document"
      />
      <SiteFooter />
      <ToolJsonLd name="Create a Word Document" description="Start a new Word document in your browser and download it as DOCX." path="/create-word-document" />
    </>
  );
}
