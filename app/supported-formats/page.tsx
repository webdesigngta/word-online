import { InformationPage } from '@/components/InformationPage';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Supported File Formats: PDF, Word, Excel and More',
  description: 'Every file type Doc321 can open, edit or convert: PDF, DOCX, DOC, XLSX, CSV, PPTX, RTF, ODT, HTML, images and more, with what is kept in each.',
  path: '/supported-formats',
});

export default function SupportedFormatsPage() {
  return (
    <InformationPage
      path="/supported-formats"
      eyebrow="Supported formats"
      title="File formats you can use"
      description="Find your file type below to see what you can do with it and what to expect in the result."
      sections={[
        {
          title: 'PDF',
          body: 'PDF has the most tools on Doc321. You can edit, merge, split, compress, sign and protect a PDF, or turn it into another format.',
          items: [
            'Scanned PDFs are pictures of pages. Run PDF OCR or Scan to Word first to get real text.',
            'A PDF locked with a password has to be unlocked with that password before other tools can open it.',
          ],
          links: [['Edit PDF', '/edit-pdf'], ['PDF to Word', '/pdf-to-word'], ['Merge PDF', '/merge-pdf'], ['Compress PDF', '/compress-pdf'], ['PDF OCR', '/pdf-ocr']],
        },
        {
          title: 'Word: DOCX and DOC',
          body: 'Open a DOCX in the editor, or convert it to PDF, HTML, ODT, RTF, plain text or pictures. Older DOC files open as text.',
          items: [
            'Headings, lists, links, tables and pictures are supported in DOCX.',
            'Macros, tracked changes and some advanced layout are not kept.',
            'DOC tools keep headings, lists, tables and links. Pictures and exact layout are left out.',
          ],
          links: [['DOCX Editor', '/docx-editor'], ['Word to PDF', '/word-to-pdf'], ['DOC to DOCX', '/doc-to-docx'], ['Merge Word Documents', '/merge-word-documents']],
        },
        {
          title: 'Excel and CSV: XLSX, XLS and CSV',
          body: 'View and edit the values in a sheet, or convert between Excel, CSV, HTML and PDF.',
          items: ['Every sheet in a workbook can be opened. The XLSX Editor keeps your formulas, colors and charts.', 'Leading zeros in CSV files, such as 00123, are kept.'],
          links: [['XLSX Editor', '/xlsx-editor'], ['Excel to PDF', '/excel-to-pdf'], ['CSV to XLSX', '/csv-to-xlsx'], ['PDF to Excel', '/pdf-to-excel']],
        },
        {
          title: 'PowerPoint: PPTX and PPT',
          body: 'Look through a presentation, change its words, or save it as a PDF.',
          items: ['PPTX slides are shown with their pictures, tables and colors. Charts may be missing, and animations do not play.', 'Older PPT files show the text of each slide.'],
          links: [['PowerPoint to PDF', '/ppt-to-pdf'], ['PPTX Editor', '/pptx-editor'], ['PDF to PowerPoint', '/pdf-to-ppt']],
        },
        {
          title: 'OpenDocument and RTF: ODT and RTF',
          body: 'Open files from LibreOffice, OpenOffice, WordPad and TextEdit, and convert them to Word or PDF.',
          links: [['ODT to DOCX', '/odt-to-docx'], ['ODT to PDF', '/odt-to-pdf'], ['RTF to DOCX', '/rtf-to-docx'], ['RTF to PDF', '/rtf-to-pdf']],
        },
        {
          title: 'Pictures: JPG, PNG and TIFF',
          body: 'Combine photos into a PDF, or read the text in a picture and put it into Word or Excel.',
          items: ['Sharp, straight photos of printed text give the best results. Handwriting is not reliable.'],
          links: [['JPG to PDF', '/jpg-to-pdf'], ['PNG to PDF', '/png-to-pdf'], ['TIFF to PDF', '/tiff-to-pdf'], ['Image to Word', '/image-to-word'], ['Image to Excel', '/image-to-excel']],
        },
        {
          title: 'Emails and notebooks: EML, MSG and IPYNB',
          body: 'Save emails from Outlook, Gmail and Apple Mail, or Jupyter notebooks, as PDF files.',
          links: [['Email to PDF', '/eml-to-pdf'], ['Jupyter Notebook to PDF', '/ipynb-to-pdf']],
        },
        {
          title: 'Text and web: TXT, Markdown, HTML and EPUB',
          body: 'Turn plain text, web pages, Markdown notes and EPUB books into documents you can share.',
          links: [['TXT to PDF', '/txt-to-pdf'], ['HTML to PDF', '/html-to-pdf'], ['Markdown to DOCX', '/markdown-to-docx'], ['EPUB to PDF', '/epub-to-pdf']],
        },
      ]}
      related={[
        { label: 'See all tools', href: '/tools' },
        { label: 'Security and privacy', href: '/security' },
      ]}
    />
  );
}
