import { DocumentHubPage } from '@/components/DocumentHubPage';
import { pageMetadata } from '@/lib/seo';
import { allLivePlatformTools } from '@/tools/platform/allTools';

export const metadata = pageMetadata({
  title: 'Convert Documents Online – PDF, Word, Excel & More',
  description: 'Browse live converters for PDF, Word, DOCX, images, spreadsheets, presentations, HTML, text and other document formats.',
  path: '/convert',
});

const tools = allLivePlatformTools.filter((tool) => tool.indexable && tool.kind === 'converter');

const advice = [
  { need: 'I need to edit a PDF in Word', tool: 'PDF to Word', href: '/pdf-to-word' },
  { need: 'I need a PDF that is ready to send', tool: 'Word to PDF', href: '/word-to-pdf' },
  { need: 'I need the numbers from a PDF table', tool: 'PDF to Excel', href: '/pdf-to-excel' },
  { need: 'I have photos of paper pages', tool: 'Scan to PDF', href: '/scan-to-pdf' },
  { need: 'I need the text in a photo', tool: 'Image to Word', href: '/image-to-word' },
  { need: 'I have an old .doc file', tool: 'DOC to DOCX', href: '/doc-to-docx' },
];

const faq = [
  { question: 'Will my file look the same after converting?', answer: 'Simple documents usually come out very close. Complex layouts, unusual fonts and special features can shift, so check the result before you send it.' },
  { question: 'Which format should I send to someone?', answer: 'Send a PDF when the layout matters and nobody needs to edit the file. Send Word or Excel when they need to make changes.' },
  { question: 'Are my files uploaded?', answer: 'No. The converters work in your browser, so your file stays on your device.' },
];

export default function ConvertHubPage() {
  return <DocumentHubPage title="Convert files online" description="Change a document, spreadsheet, presentation or image into the format you need. Choose a converter, add your file and download the result." path="/convert" tools={tools} advice={advice} faq={faq} />;
}
