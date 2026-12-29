import { DocumentHubPage } from '@/components/DocumentHubPage';
import { pageMetadata } from '@/lib/seo';
import { allLivePlatformTools } from '@/tools/platform/allTools';

export const metadata = pageMetadata({
  title: 'Edit Documents Online – Word, PDF, Spreadsheets & More',
  description: 'Browse live document editors for Word, DOCX, PDF, spreadsheets, Markdown and other supported formats.',
  path: '/edit',
});

const tools = allLivePlatformTools.filter((tool) => tool.indexable && tool.kind === 'editor');

const advice = [
  { need: 'I need to change a Word document', tool: 'DOCX Editor', href: '/docx-editor' },
  { need: 'I need to fix text in a PDF', tool: 'Edit PDF', href: '/edit-pdf' },
  { need: 'I need to update an Excel table', tool: 'XLSX Editor', href: '/xlsx-editor' },
  { need: 'I need to correct a CSV export', tool: 'CSV Editor', href: '/csv-editor' },
  { need: 'I need to change slide text', tool: 'PPTX Editor', href: '/pptx-editor' },
  { need: 'I need to check my writing', tool: 'Grammar Checker', href: '/grammar-checker' },
];

const faq = [
  { question: 'Does editing change my original file?', answer: 'No. You download a new copy, and the file on your device stays as it was.' },
  { question: 'Will advanced formatting survive?', answer: 'Not always. The editors handle text, tables and common formatting. Each tool page says what may be simplified.' },
  { question: 'Do I need an account?', answer: 'No. Open an editor and start working.' },
];

export default function EditHubPage() {
  return <DocumentHubPage title="Edit documents online" description="Change text, tables and slides without installing an office suite. Open your file, make your changes and save a new copy." path="/edit" tools={tools} advice={advice} faq={faq} />;
}
