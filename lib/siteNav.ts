export type NavLink = readonly [label: string, href: string];
export type NavSection = { title: string; links: readonly NavLink[] };
export type NavGroup = { label: string; href: string; hrefLabel: string; about: string; sections: readonly NavSection[] };

/** The four menus in the header. Every link goes straight to a tool. `about` shows on phones. */
export const headerMenu: readonly NavGroup[] = [
  {
    label: 'Convert', href: '/convert', hrefLabel: 'All converters', about: 'Change files to another type',
    sections: [
      { title: 'From PDF', links: [['PDF to Word', '/pdf-to-word'], ['PDF to Excel', '/pdf-to-excel'], ['PDF to PowerPoint', '/pdf-to-ppt'], ['PDF to JPG', '/pdf-to-jpg'], ['PDF to Text', '/pdf-to-text']] },
      { title: 'To PDF', links: [['Word to PDF', '/word-to-pdf'], ['Excel to PDF', '/excel-to-pdf'], ['PowerPoint to PDF', '/ppt-to-pdf'], ['JPG to PDF', '/jpg-to-pdf'], ['PNG to PDF', '/png-to-pdf']] },
      { title: 'More to PDF', links: [['HTML to PDF', '/html-to-pdf'], ['TIFF to PDF', '/tiff-to-pdf'], ['Email to PDF', '/eml-to-pdf'], ['Jupyter to PDF', '/ipynb-to-pdf']] },
      { title: 'From a picture', links: [['Image to Word', '/image-to-word'], ['Image to Excel', '/image-to-excel'], ['Scan to Word', '/scan-to-word']] },
    ],
  },
  {
    label: 'PDF tools', href: '/tools#tools-pdf', hrefLabel: 'All PDF tools', about: 'Edit, sign, merge and compress',
    sections: [
      { title: 'Edit and sign', links: [['Edit PDF', '/edit-pdf'], ['Sign PDF', '/sign-pdf'], ['Fill PDF Forms', '/pdf-form-filler'], ['Watermark PDF', '/watermark-pdf']] },
      { title: 'Pages', links: [['Merge PDF', '/merge-pdf'], ['Split PDF', '/split-pdf'], ['Rotate PDF', '/rotate-pdf'], ['Organize PDF', '/organize-pdf']] },
      { title: 'Size and scans', links: [['Compress PDF', '/compress-pdf'], ['PDF OCR', '/pdf-ocr'], ['Repair PDF', '/repair-pdf']] },
      { title: 'Passwords', links: [['Protect PDF', '/protect-pdf'], ['Unlock PDF', '/unlock-pdf']] },
    ],
  },
  {
    label: 'Word tools', href: '/tools#tools-word', hrefLabel: 'All Word tools', about: 'Write, open and fix Word files',
    sections: [
      { title: 'Write and read', links: [['Word Online', '/word-online'], ['DOCX Editor', '/docx-editor'], ['Word Viewer', '/word-viewer'], ['Word Count', '/word-count'], ['Sentence Counter', '/sentence-counter']] },
      { title: 'Combine and split', links: [['Merge Word Files', '/merge-word-documents'], ['Split Word Files', '/split-word-document'], ['Compare Word Files', '/compare-word-documents']] },
      { title: 'Add to a file', links: [['Add Page Numbers', '/add-page-numbers-word'], ['Add a Watermark', '/add-watermark-word'], ['Add a Signature', '/add-signature-to-word']] },
      { title: 'Fix and protect', links: [['Compress DOCX', '/compress-docx'], ['Repair DOCX', '/repair-docx'], ['Redact Word Files', '/redact-word-document']] },
    ],
  },
  {
    label: 'Create', href: '/create', hrefLabel: 'All document makers', about: 'Resumes, invoices and letters',
    sections: [
      { title: 'Start blank', links: [['New Word Document', '/create-word-document'], ['Spreadsheet', '/spreadsheet-online'], ['Presentation', '/presentation-maker'], ['Notepad', '/online-notepad']] },
      { title: 'For work', links: [['Invoice', '/invoice-maker'], ['Proposal', '/proposal-maker'], ['Meeting Agenda', '/agenda-maker'], ['Meeting Minutes', '/meeting-minutes-maker']] },
      { title: 'Jobs and letters', links: [['Resume', '/resume-maker'], ['Cover Letter', '/cover-letter-maker'], ['Letter', '/write-letter-online']] },
      { title: 'Print at home', links: [['Checklist', '/checklist-maker'], ['Lined Paper', '/lined-paper']] },
    ],
  },
];

/** Shown first in the phone menu. */
export const popularLinks: readonly NavLink[] = [['PDF to Word', '/pdf-to-word'], ['Compress PDF', '/compress-pdf'], ['Merge PDF', '/merge-pdf'], ['Word Online', '/word-online']];

export const footerColumns: readonly { title: string; links: readonly NavLink[] }[] = [
  { title: 'PDF', links: [['PDF to Word', '/pdf-to-word'], ['Compress PDF', '/compress-pdf'], ['Merge PDF', '/merge-pdf'], ['Split PDF', '/split-pdf'], ['Edit PDF', '/edit-pdf'], ['Fill PDF Forms', '/pdf-form-filler'], ['Repair PDF', '/repair-pdf']] },
  { title: 'Word', links: [['Word Online', '/word-online'], ['DOCX Editor', '/docx-editor'], ['Word to PDF', '/word-to-pdf'], ['Merge Word Files', '/merge-word-documents'], ['Compare Word Files', '/compare-word-documents'], ['Word Count', '/word-count'], ['Redact Word Files', '/redact-word-document']] },
  { title: 'More tools', links: [['Excel to PDF', '/excel-to-pdf'], ['XLSX Editor', '/xlsx-editor'], ['JPG to PDF', '/jpg-to-pdf'], ['Image to Word', '/image-to-word'], ['Resume Maker', '/resume-maker'], ['Invoice Maker', '/invoice-maker'], ['Online Notepad', '/online-notepad']] },
  { title: 'Doc321', links: [['All tools', '/tools'], ['Convert', '/convert'], ['Edit', '/edit'], ['View', '/view'], ['Create', '/create'], ['Security and privacy', '/security'], ['Supported formats', '/supported-formats']] },
];
