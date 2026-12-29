import { copy, type ToolContent } from './types';

export const quickContent: Record<string, ToolContent> = {
  '/lined-paper': copy('Make printable lined, graph, dot grid or handwriting paper as a free PDF.', [
    'Pick a paper type|Choose lined, graph, dot grid or handwriting paper.',
    'Set the details|Change the spacing, page size, line color and number of pages. The preview shows each change.',
    'Download or print|Save the PDF, or open it and print.',
  ], [
    'Which ruling to choose|College ruled has 7.1 mm between lines and suits most notes. Wide ruled has 8.7 mm and is easier for children. Narrow ruled fits more on a page.',
    'Print at the right size|In the print window, set the scale to 100% or Actual size. Fit to page shrinks the lines a little.',
    'Handwriting practice|This paper has a top line, a dashed middle line and a base line, so learners can see how tall each letter should be.',
  ], [
    'How do I print graph paper?|Choose Graph paper, pick the square size, then select Download PDF or Open to print.',
    'Can I print more than one sheet?|Yes. Set the number of pages, up to 100, and they all go into one PDF.',
    'Can I remove the red margin line?|Yes. Untick Red margin line.',
    'Which page sizes can I use?|Letter, A4, Legal and A5, upright or sideways.',
  ]),
  '/sentence-counter': copy('Count the sentences in your text and see which ones are too long.', [
    'Type or paste your text|The count updates as you write.',
    'Read the totals|See sentences, words, paragraphs and the average sentence length.',
    'Find long sentences|Every sentence is listed, and those over 25 words are marked.',
  ], [
    'What counts as a sentence|Text that ends with a period, question mark or exclamation mark. A heading or list item on its own line counts too.',
    'Short forms are understood|A period after Dr., Mr. or e.g. does not end a sentence.',
    'Make text easier to read|Sentences of 15 to 20 words on average are comfortable for most readers. Split the marked ones first.',
  ], [
    'How many sentences are in a paragraph?|There is no fixed rule. Three to six sentences is common in essays and articles.',
    'Does it count words too?|Yes. It also counts characters and paragraphs, and shows your longest and shortest sentence.',
    'Can I check a Word file?|Open the file, copy the text and paste it here. Word Count can also read a DOCX file directly.',
    'Is my text saved?|No. It stays in this page and is gone when you close it.',
  ]),
  '/pdf-to-text': copy('Copy the text out of a PDF, or save it as a TXT file.', [
    'Choose your PDF|The text appears in a box right away.',
    'Pick a layout|Keep the line breaks, join lines into paragraphs, or keep columns lined up.',
    'Copy or download|Copy the text or save a TXT file.',
  ], [
    'Joined paragraphs|This layout removes the line breaks inside each paragraph, which helps when you paste into Word or an email.',
    'Tables and columns|Keep columns and spacing lines up words the way they sit on the page.',
    'Text only|Pictures, fonts and colors are left out. Use PDF to Word if you want to keep the look.',
  ], [
    'Can it read a scanned PDF?|Not here. A scan is a picture, so use PDF OCR, which reads the words from the image.',
    'Why is some text in an odd order?|A PDF stores pieces of text by position, not as a flowing document. Try another layout if the order looks wrong.',
    'Does it work with a locked PDF?|Remove the password with Unlock PDF first. You need to know the password.',
    'Can I edit the text before saving?|Yes. Change it in the box, then download.',
  ]),
  '/tiff-to-pdf': copy('Turn TIFF scans and pictures into one PDF, with every page included.', [
    'Choose your TIFF files|Add one or more TIF or TIFF files.',
    'Set the order and page size|Move files up or down. Keep the picture size, or use Letter or A4.',
    'Download the PDF|All pages are saved in one file.',
  ], [
    'Multi-page files|Scanners and fax programs often store many pages in one TIFF. Each one becomes a PDF page.',
    'Sharp scans|Black and white pages are saved without quality loss, so small print stays clear.',
    'Color pictures|Color and gray pictures are saved as high-quality JPG inside the PDF to keep the file small.',
  ], [
    'Is there a difference between TIF and TIFF?|No. They are two spellings of the same file type, and both work here.',
    'Can I combine several TIFF files?|Yes. Choose them together and put them in the order you want.',
    'Can I search the text afterwards?|Not yet, because the pages are pictures. Run the new PDF through PDF OCR to make it searchable.',
    'What size will the pages be?|By default, the size stored in the TIFF. You can choose Letter or A4 instead.',
  ]),
  '/eml-to-pdf': copy('Save EML and Outlook MSG emails as PDF files you can print, share or keep.', [
    'Choose your emails|Add one or more EML or MSG files.',
    'Set up the page|Choose Letter or A4, and one PDF or a separate PDF for each email.',
    'Download the PDF|The sender, recipients, date and subject are at the top.',
  ], [
    'Get an email as a file|In Gmail, open the email, select the three dots and choose Download message. In Outlook on a computer, drag the email to your desktop.',
    'Attachments are listed|The PDF shows the name and size of each attached file. The files themselves are not added.',
    'Online pictures stay off|Many emails load pictures from the sender’s website. They are left out, so the sender cannot see that you opened the message.',
  ], [
    'How do I save an Outlook email as a PDF?|Drag the email from Outlook to your desktop to get an MSG file, choose it here and select Convert to PDF.',
    'Can I convert several emails at once?|Yes. Put them in one PDF in the order you choose, or make one PDF for each.',
    'Is my email uploaded?|No. It is opened and converted in your browser.',
    'Will the PDF look exactly like my inbox?|It will be close. Some Outlook emails store only plain text, and those are shown without colors or fonts.',
  ]),
  '/ipynb-to-pdf': copy('Turn a Jupyter notebook into a PDF with its notes, code, charts and formulas.', [
    'Choose your notebook|Pick an IPYNB file from Jupyter, Google Colab, Kaggle or VS Code.',
    'Set up the page|Choose the page size, and keep or hide the code cells.',
    'Download the PDF|Text, code, tables, charts and formulas are included.',
  ], [
    'No LaTeX or Python setup|Jupyter needs extra programs to export a PDF. This page needs only your browser.',
    'Hide the code|Untick Include the code cells to make a report with only your notes and results.',
    'Run it first|The PDF shows the results saved in the file. Run all cells and save the notebook before you convert it.',
  ], [
    'How do I convert a Google Colab notebook to PDF?|In Colab, choose File, Download, Download .ipynb. Then choose that file here.',
    'Are formulas included?|Yes. LaTeX formulas between dollar signs are drawn as formulas. If one cannot be drawn, its LaTeX is shown.',
    'What happens to interactive charts?|Charts that need JavaScript, such as Plotly, cannot be drawn in a PDF. Save them as a picture in the notebook first.',
    'Does it run my code?|No. It only reads what is saved in the file.',
  ]),
};
