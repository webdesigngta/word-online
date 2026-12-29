import { DocumentHubPage } from '@/components/DocumentHubPage';
import { pageMetadata } from '@/lib/seo';
import { allLivePlatformTools } from '@/tools/platform/allTools';

export const metadata = pageMetadata({
  title: 'View Documents Online – Word, PDF, Excel & PowerPoint',
  description: 'Open supported Word, PDF, spreadsheet and presentation files in focused browser-based viewers.',
  path: '/view',
});

const tools = allLivePlatformTools.filter((tool) => tool.indexable && tool.kind === 'viewer');

const advice = [
  { need: 'Someone sent me a Word file', tool: 'DOCX Viewer', href: '/docx-viewer' },
  { need: 'I need to read a PDF', tool: 'PDF Reader', href: '/pdf-reader' },
  { need: 'I have a spreadsheet and no Excel', tool: 'XLSX Viewer', href: '/xlsx-viewer' },
  { need: 'I have a very old Word file', tool: 'DOC Viewer', href: '/doc-viewer' },
  { need: 'I need to see the text on some slides', tool: 'PPTX Viewer', href: '/pptx-viewer' },
  { need: 'I do not know what the file is', tool: 'Document Viewer', href: '/document-viewer' },
];

const faq = [
  { question: 'Can I damage a file by viewing it?', answer: 'No. The viewers only read the file and cannot save over it.' },
  { question: 'Is my document private?', answer: 'Yes. It opens in your browser and is not sent to our servers.' },
  { question: 'Why does a page look different from the original program?', answer: 'Viewers focus on content. Page breaks, special fonts and drawings can look different or be left out.' },
];

export default function ViewHubPage() {
  return <DocumentHubPage title="View documents online" description="Read a document, spreadsheet or presentation without the program it was made in. Your file is opened for reading only." path="/view" tools={tools} advice={advice} faq={faq} />;
}
