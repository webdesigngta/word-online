export type NavLink = readonly [label: string, href: string];
export type NavGroup = { label: string; href: string; hrefLabel: string; links: readonly NavLink[] };

/** The four menus in the header. Every link goes straight to a tool. */
export const headerMenu: readonly NavGroup[] = [
  {
    label: 'Convert', href: '/convert', hrefLabel: 'All converters',
    links: [
      ['PDF to Word', '/pdf-to-word'], ['PDF to Excel', '/pdf-to-excel'], ['PDF to PowerPoint', '/pdf-to-ppt'], ['PDF to JPG', '/pdf-to-jpg'],
      ['Word to PDF', '/word-to-pdf'], ['Excel to PDF', '/excel-to-pdf'], ['PowerPoint to PDF', '/ppt-to-pdf'], ['JPG to PDF', '/jpg-to-pdf'],
      ['PNG to PDF', '/png-to-pdf'], ['HTML to PDF', '/html-to-pdf'], ['Image to Word', '/image-to-word'], ['Image to Excel', '/image-to-excel'],
    ],
  },
  {
    label: 'PDF tools', href: '/tools#tools-pdf', hrefLabel: 'All PDF tools',
    links: [
      ['Compress PDF', '/compress-pdf'], ['Merge PDF', '/merge-pdf'], ['Split PDF', '/split-pdf'], ['Edit PDF', '/edit-pdf'],
      ['Sign PDF', '/sign-pdf'], ['Fill PDF forms', '/pdf-form-filler'], ['Rotate PDF', '/rotate-pdf'], ['Organize PDF', '/organize-pdf'],
      ['Protect PDF', '/protect-pdf'], ['Unlock PDF', '/unlock-pdf'], ['Watermark PDF', '/watermark-pdf'], ['PDF OCR', '/pdf-ocr'],
    ],
  },
  {
    label: 'Word tools', href: '/tools#tools-word', hrefLabel: 'All Word tools',
    links: [
      ['Word Online', '/word-online'], ['DOCX Editor', '/docx-editor'], ['Word Viewer', '/word-viewer'], ['Merge Word files', '/merge-word-documents'],
      ['Split Word files', '/split-word-document'], ['Compare documents', '/compare-word-documents'], ['Compress DOCX', '/compress-docx'], ['Repair DOCX', '/repair-docx'],
      ['Add page numbers', '/add-page-numbers-word'], ['Add a watermark', '/add-watermark-word'], ['Redact text', '/redact-word-document'], ['Word count', '/word-count'],
    ],
  },
  {
    label: 'Create', href: '/create', hrefLabel: 'All document makers',
    links: [
      ['New Word document', '/create-word-document'], ['Resume', '/resume-maker'], ['Cover letter', '/cover-letter-maker'], ['Letter', '/write-letter-online'],
      ['Invoice', '/invoice-maker'], ['Proposal', '/proposal-maker'], ['Meeting agenda', '/agenda-maker'], ['Meeting minutes', '/meeting-minutes-maker'],
      ['Checklist', '/checklist-maker'], ['Spreadsheet', '/spreadsheet-online'], ['Presentation', '/presentation-maker'], ['Notepad', '/online-notepad'],
    ],
  },
];

export const footerColumns: readonly { title: string; links: readonly NavLink[] }[] = [
  { title: 'PDF', links: [['PDF to Word', '/pdf-to-word'], ['Compress PDF', '/compress-pdf'], ['Merge PDF', '/merge-pdf'], ['Split PDF', '/split-pdf'], ['Edit PDF', '/edit-pdf'], ['Fill PDF forms', '/pdf-form-filler'], ['Repair PDF', '/repair-pdf']] },
  { title: 'Word', links: [['Word Online', '/word-online'], ['DOCX Editor', '/docx-editor'], ['Word to PDF', '/word-to-pdf'], ['Merge Word files', '/merge-word-documents'], ['Compare documents', '/compare-word-documents'], ['Word count', '/word-count'], ['Redact a document', '/redact-word-document']] },
  { title: 'More tools', links: [['Excel to PDF', '/excel-to-pdf'], ['XLSX Editor', '/xlsx-editor'], ['JPG to PDF', '/jpg-to-pdf'], ['Image to Word', '/image-to-word'], ['Resume Maker', '/resume-maker'], ['Invoice Maker', '/invoice-maker'], ['Online Notepad', '/online-notepad']] },
  { title: 'Doc321', links: [['All tools', '/tools'], ['Convert', '/convert'], ['Edit', '/edit'], ['View', '/view'], ['Create', '/create'], ['Security and privacy', '/security'], ['Supported formats', '/supported-formats']] },
];
