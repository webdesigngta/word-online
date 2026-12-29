import { getAllPlatformToolByRoute } from '@/tools/platform/allTools';

/**
 * Titles shown in search results. Keep each under 52 characters, because " | DOC321" is added
 * and Google cuts titles at about 60. Start with the words people search for.
 */
const titles: Record<string, string> = {
  '/word-online': 'Word Online Free: Write and Edit DOCX Files',
  '/docx-editor': 'DOCX Editor: Edit Word Files Online Free',
  '/create-word-document': 'Create a Word Document Online Free',
  '/merge-word-documents': 'Merge Word Documents into One DOCX Free',
  '/compress-docx': 'Compress DOCX: Make Word Files Smaller Free',
  '/repair-docx': 'Repair DOCX: Fix a Word File That Will Not Open',
  '/compare-word-documents': 'Compare Two Word Documents Online Free',
  '/split-word-document': 'Split a Word Document into Separate Files',
  '/extract-docx-images': 'Extract Images from a Word Document Free',
  '/word-document-info': 'Word Document Info: Author, Dates and Counts',
  '/remove-word-metadata': 'Remove Metadata from Word Documents Free',
  '/add-page-numbers-word': 'Add Page Numbers to a Word Document Free',
  '/add-signature-to-word': 'Add a Signature to a Word Document Free',
  '/add-watermark-word': 'Add a Watermark to a Word Document Free',
  '/add-header-footer-word': 'Add a Header and Footer to Word Free',
  '/redact-word-document': 'Redact a Word Document Online Free',
  '/protect-word-document': 'Protect a Word Document from Editing',
  '/unlock-word-document': 'Unlock a Read-only Word Document Free',
  '/word-viewer': 'Word Viewer: Open DOCX, RTF and ODT Free',
  '/document-viewer': 'Document Viewer: Open Files Online Free',
  '/document-converter': 'Document Converter: PDF, Word, Excel and More',
  '/word-count': 'Word Counter: Count Words and Characters',
  '/character-count': 'Character Counter: Count Letters Online Free',

  '/compress-pdf': 'Compress PDF: Reduce PDF File Size Free',
  '/merge-pdf': 'Merge PDF: Combine PDF Files Online Free',
  '/split-pdf': 'Split PDF: Separate PDF Pages Online Free',
  '/edit-pdf': 'Edit PDF Online Free: Change Text in a PDF',
  '/sign-pdf': 'Sign PDF Online Free: Add Your Signature',
  '/protect-pdf': 'Protect PDF: Add a Password Online Free',
  '/unlock-pdf': 'Unlock PDF: Remove a Password You Know',
  '/rotate-pdf': 'Rotate PDF Pages Online Free',
  '/delete-pdf-pages': 'Delete Pages from a PDF Online Free',
  '/extract-pdf-pages': 'Extract Pages from a PDF Online Free',
  '/organize-pdf': 'Organize PDF: Reorder PDF Pages Free',
  '/watermark-pdf': 'Add a Watermark to a PDF Online Free',
  '/number-pdf-pages': 'Add Page Numbers to a PDF Online Free',
  '/repair-pdf': 'Repair PDF: Fix a Damaged PDF File Free',
  '/crop-pdf': 'Crop PDF: Trim PDF Margins Online Free',
  '/flatten-pdf': 'Flatten PDF: Lock Form Answers in Place',
  '/pdf-form-filler': 'PDF Form Filler: Fill In PDF Forms Free',
  '/pdf-annotator': 'PDF Annotator: Highlight and Mark Up PDFs',
  '/pdf-ocr': 'PDF OCR: Make a Scanned PDF Searchable Free',
  '/pdf-reader': 'PDF Reader: Open and Read PDFs Online Free',
  '/pdf-summarizer': 'PDF Summarizer: Get the Key Sentences Free',
  '/chat-with-pdf': 'Chat with PDF: Ask Questions About a PDF',
  '/translate-pdf': 'Translate PDF Text Online Free',
  '/pdf-converter': 'PDF Converter: Convert to and from PDF Free',
  '/scan-to-word': 'Scan to Word: Turn Scans into Editable Text',

  '/image-to-word': 'Image to Word: Get Text from a Picture Free',
  '/image-to-excel': 'Image to Excel: Turn a Table Photo into XLSX',
  '/jpg-to-word': 'JPG to Word Converter: Free Online OCR',
  '/png-to-word': 'PNG to Word Converter: Free Online OCR',
  '/scan-to-pdf': 'Scan to PDF: Turn Photos into One PDF Free',

  '/spreadsheet-online': 'Spreadsheet Online Free: Save as Excel or CSV',
  '/powerpoint-online': 'PowerPoint Online Free: Make Simple Slides',
  '/presentation-maker': 'Presentation Maker: Turn an Outline into Slides',
  '/markdown-editor': 'Markdown Editor with Live Preview, Free',

  '/spell-checker': 'Spell Checker: Check Spelling Online Free',
  '/grammar-checker': 'Grammar Checker: Fix Common Mistakes Free',
  '/change-text-case': 'Change Text Case: Upper, Lower and Title Case',
  '/remove-formatting': 'Remove Formatting: Get Clean Plain Text',
  '/remove-duplicate-lines': 'Remove Duplicate Lines from Text Free',
  '/sort-text': 'Sort Text: Put Lines in Alphabetical Order',
  '/find-and-replace': 'Find and Replace Text Online Free',
  '/online-notepad': 'Online Notepad: Write Notes That Save Free',
  '/speech-to-text-document': 'Speech to Text: Dictate a Document Free',
  '/text-to-speech-document': 'Text to Speech: Listen to Your Text Free',

  '/lined-paper': 'Lined Paper: Print Ruled or Graph Paper PDF',
  '/sentence-counter': 'Sentence Counter: Count Sentences Online Free',
  '/pdf-to-text': 'PDF to Text: Convert PDF to TXT Online Free',
  '/tiff-to-pdf': 'TIFF to PDF: Convert TIF Files Online Free',
  '/eml-to-pdf': 'EML to PDF: Convert EML and MSG Emails Free',
  '/ipynb-to-pdf': 'IPYNB to PDF: Convert Jupyter Notebooks Free',

  '/resume-maker': 'Resume Maker: Free Resume in Word or PDF',
  '/cover-letter-maker': 'Cover Letter Maker: Free Word or PDF Letter',
  '/invoice-maker': 'Invoice Maker: Create a Free Invoice PDF',
  '/agenda-maker': 'Agenda Maker: Create a Meeting Agenda Free',
  '/meeting-minutes-maker': 'Meeting Minutes Maker: Free Word or PDF',
  '/checklist-maker': 'Checklist Maker: Printable Checklists Free',
  '/proposal-maker': 'Proposal Maker: Write a Business Proposal Free',
  '/business-plan-maker': 'Business Plan Maker: Free Word or PDF Plan',
  '/memo-maker': 'Memo Maker: Write a Professional Memo Free',
  '/write-letter-online': 'Write a Letter Online Free: Word or PDF',
};

export function searchTitle(route: string): string | undefined {
  if (titles[route]) return titles[route];
  const tool = getAllPlatformToolByRoute(route);
  if (!tool) return undefined;
  if (tool.kind === 'converter') return `${tool.name} Converter: Free and Online`;
  if (tool.kind === 'editor') return `${tool.name}: Edit ${tool.name.replace(/ editor$/i, '')} Files Online Free`;
  if (tool.kind === 'viewer') return `${tool.name}: Open ${tool.name.replace(/ viewer$/i, '')} Files Online Free`;
  return `${tool.name} Online Free`;
}
