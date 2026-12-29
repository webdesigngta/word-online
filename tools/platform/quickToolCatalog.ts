import type { PlatformToolDefinition } from './catalog';

const shared = { stage: 'Quick tools', launchState: 'live', indexable: true } as const;

export const liveQuickTools: readonly PlatformToolDefinition[] = [
  {
    ...shared, id: 'lined-paper', route: '/lined-paper', name: 'Lined Paper Maker', title: 'Lined Paper Maker', eyebrow: 'LINED PAPER',
    description: 'Make printable lined, graph, dot grid or handwriting paper as a free PDF.',
    primaryIntent: 'Make printable lined or graph paper', kind: 'creator', cluster: 'Create', priority: 'P1',
    secondaryKeywords: ['printable lined paper', 'graph paper', 'grid paper', 'ruled paper', 'dot grid paper', 'notebook paper', 'handwriting paper', 'college ruled'],
    input: ['blank'], output: ['pdf'],
  },
  {
    ...shared, id: 'sentence-counter', route: '/sentence-counter', name: 'Sentence Counter', title: 'Sentence Counter', eyebrow: 'SENTENCE COUNTER',
    description: 'Count the sentences in your text and see which ones are too long.',
    primaryIntent: 'Count sentences in text', kind: 'text', cluster: 'Text Utility', priority: 'P1',
    secondaryKeywords: ['count sentences', 'sentence count', 'sentence length checker', 'average sentence length'],
    input: ['text'], output: ['statistics'],
  },
  {
    ...shared, id: 'pdf-to-text', route: '/pdf-to-text', name: 'PDF to Text', title: 'PDF to Text', eyebrow: 'PDF TO TEXT',
    description: 'Copy the text out of a PDF, or save it as a TXT file.',
    primaryIntent: 'Extract text from a PDF', kind: 'converter', cluster: 'PDF', priority: 'P1',
    secondaryKeywords: ['pdf to txt', 'convert pdf to text', 'extract text from pdf', 'copy text from pdf'],
    input: ['pdf'], output: ['txt'], processor: 'pdfToText',
  },
  {
    ...shared, id: 'tiff-to-pdf', route: '/tiff-to-pdf', name: 'TIFF to PDF', title: 'TIFF to PDF', eyebrow: 'TIFF TO PDF',
    description: 'Turn TIFF scans and pictures into one PDF, with every page included.',
    primaryIntent: 'Convert TIFF images to PDF', kind: 'converter', cluster: 'PDF', priority: 'P2',
    secondaryKeywords: ['tif to pdf', 'convert tiff to pdf', 'multipage tiff to pdf', 'fax to pdf'],
    input: ['tiff', 'tif'], output: ['pdf'], processor: 'tiffToPdf',
  },
  {
    ...shared, id: 'eml-to-pdf', route: '/eml-to-pdf', name: 'Email to PDF', title: 'Email to PDF', eyebrow: 'EMAIL TO PDF',
    description: 'Save EML and Outlook MSG emails as PDF files you can print, share or keep.',
    primaryIntent: 'Convert EML and MSG emails to PDF', kind: 'converter', cluster: 'Converter', priority: 'P2',
    secondaryKeywords: ['eml to pdf', 'msg to pdf', 'save outlook email as pdf', 'convert email to pdf'],
    input: ['eml', 'msg'], output: ['pdf'], processor: 'emailToPdf',
  },
  {
    ...shared, id: 'ipynb-to-pdf', route: '/ipynb-to-pdf', name: 'Jupyter Notebook to PDF', title: 'Jupyter Notebook to PDF', eyebrow: 'IPYNB TO PDF',
    description: 'Turn a Jupyter notebook into a PDF with its notes, code, charts and formulas.',
    primaryIntent: 'Convert an IPYNB notebook to PDF', kind: 'converter', cluster: 'Converter', priority: 'P2',
    secondaryKeywords: ['ipynb to pdf', 'convert ipynb to pdf', 'jupyter to pdf', 'colab notebook to pdf'],
    input: ['ipynb'], output: ['pdf'], processor: 'notebookToPdf',
  },
];
