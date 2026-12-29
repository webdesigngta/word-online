import { DocumentHubPage } from '@/components/DocumentHubPage';
import { pageMetadata } from '@/lib/seo';
import { allLivePlatformTools } from '@/tools/platform/allTools';

export const metadata = pageMetadata({
  title: 'Create Documents Online – Word, Presentations & Templates',
  description: 'Start a Word document, presentation, spreadsheet, resume, invoice, proposal and other practical documents in your browser.',
  path: '/create',
});

const createIds = new Set(['create-word-document', 'word-online', 'spreadsheet-online', 'presentation-maker', 'powerpoint-online']);
const tools = allLivePlatformTools.filter((tool) => tool.indexable && (tool.kind === 'creator' || createIds.has(tool.id)));

const advice = [
  { need: 'I am applying for a job', tool: 'Resume Maker', href: '/resume-maker' },
  { need: 'I need to bill a customer', tool: 'Invoice Maker', href: '/invoice-maker' },
  { need: 'I am planning a meeting', tool: 'Agenda Maker', href: '/agenda-maker' },
  { need: 'I am bidding for work', tool: 'Proposal Maker', href: '/proposal-maker' },
  { need: 'I just want to write', tool: 'Word Online', href: '/word-online' },
  { need: 'I need a few simple slides', tool: 'Presentation Maker', href: '/presentation-maker' },
];

const faq = [
  { question: 'Can I edit the document after I download it?', answer: 'Yes. Download the Word version and open it in Word, Google Docs or LibreOffice.' },
  { question: 'Do the makers write the text for me?', answer: 'No. You add the content, and the maker takes care of the layout.' },
  { question: 'Is what I type saved?', answer: 'The form makers do not store what you type, so download your document before you close the page. Word Online keeps a draft in your browser.' },
];

export default function CreateHubPage() {
  return <DocumentHubPage title="Create documents online" description="Start with a blank page or fill in a short form. Download your document as Word or PDF when it is ready." path="/create" tools={tools} advice={advice} faq={faq} />;
}
