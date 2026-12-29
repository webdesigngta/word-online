import type { ContentFaq } from './types';

function qa(rows: readonly string[]): ContentFaq[] {
  return rows.map((row) => {
    const at = row.indexOf('|');
    return { question: row.slice(0, at), answer: row.slice(at + 1) };
  });
}

/** Questions and answers for pages whose copy does not list its own. Written as "Question|Answer". */
export const pageFaq: Record<string, ContentFaq[]> = {
  '/add-header-footer-word': qa([
    'Can I add a header and footer to Word online?|Yes. Type the header, the footer or both, choose the alignment and download the new DOCX.',
    'Will it delete my current header?|No. Your text is added to the header or footer that is already there.',
    'Can I add a logo?|Not yet. This tool adds text only.',
  ]),
  '/add-page-numbers-word': qa([
    'Can I add page numbers to a Word document online?|Yes. Choose a DOCX, pick left, center or right, and download a numbered copy.',
    'Do the numbers update in Word?|Yes. They are real Word page numbers, so they change when you add or remove pages.',
    'Does it replace my footer?|No. The page number is added to the footer you already have.',
  ]),
  '/add-watermark-word': qa([
    'Can I add a watermark to Word online?|Yes. Type a word such as DRAFT or CONFIDENTIAL and download a new copy.',
    'Will the watermark cover my text?|No. It is light and sits behind the text.',
    'Is my Word file uploaded?|No. The watermark is added in your browser.',
  ]),
  '/change-text-case': qa([
    'Which cases can I choose?|UPPERCASE, lowercase, Title Case and Sentence case.',
    'How do I fix text typed in caps lock?|Paste it in and choose Sentence case, then check names and abbreviations.',
    'Can I copy the result?|Yes. Select Copy when the text looks right.',
  ]),
  '/character-count': qa([
    'Does the count include spaces?|You see both totals: characters with spaces and characters without.',
    'Does it count words too?|Yes. Words, lines and paragraphs are shown next to the character totals.',
    'Do I need to upload a document?|No. Type or paste your text into the box.',
  ]),
  '/crop-pdf': qa([
    'Does cropping delete the hidden parts?|No. It changes the area you can see. The rest can still be inside the file, so do not use cropping to hide private details.',
    'Can I crop only some pages?|Yes. Type page numbers such as 1,3,5 or a range such as 2-6.',
    'What units are the margins in?|Millimeters.',
  ]),
  '/csv-editor': qa([
    'Can I edit a CSV file online?|Yes. Open the file, change the cells, add rows or columns and download the result.',
    'Can I save it as an Excel file?|Yes. Download CSV or XLSX.',
    'Can I use formulas?|No. CSV files hold values only. Download an XLSX and add formulas in Excel.',
  ]),
  '/csv-to-pdf': qa([
    'Can I convert a CSV file to PDF?|Yes. Choose the file, set the page and download a PDF with your data in a table.',
    'Will a wide table fit on the page?|Choose landscape for tables with many columns. Very wide tables use smaller columns and wrapped text.',
    'Does this change my CSV file?|No. You get a separate PDF.',
  ]),
  '/csv-viewer': qa([
    'Can I open a CSV file without Excel?|Yes. Choose the file and it opens as a table on this page.',
    'Can I change the data here?|No. Use the CSV Editor to make changes.',
    'How much data is shown?|Up to 1,000 rows and 100 columns.',
  ]),
  '/delete-pdf-pages': qa([
    'How do I delete pages from a PDF?|Choose the PDF, click the pages you want to remove and select Delete pages.',
    'Can I delete several pages at once?|Yes. Click each one, or type single pages and ranges, for example 2,4-6,9.',
    'Can I delete every page?|No. At least one page has to stay in the PDF.',
  ]),
  '/doc-to-docx': qa([
    'Can I convert DOC to DOCX online?|Yes. The text of your old document is moved into a new DOCX you can edit.',
    'Are pictures carried over?|They may not be. Keep the original .doc file if the pictures matter.',
    'Are macros carried over?|No. Macros are left behind and never run.',
  ]),
  '/doc-viewer': qa([
    'Can I open a DOC file without Microsoft Word?|Yes. Files from Word 97 to 2003 open as text in your browser.',
    'Why do I not see the pictures?|The viewer recovers the text of old files. Pictures and exact layout may be missing.',
    'Can a macro in the file harm my computer?|Macros are never run here.',
  ]),
  '/document-converter': qa([
    'Which formats can I convert?|Word, Excel, CSV, HTML, JPG and PNG files to PDF, and PDF files to Word or JPG.',
    'Can I convert any format to any other?|No. After you choose a file, you see only the conversions that work for it.',
    'What do I get from a PDF with several pages?|If you choose JPG, each page becomes a picture and they arrive together in a ZIP.',
  ]),
  '/epub-to-pdf': qa([
    'Can I convert EPUB to PDF online?|Yes. Choose an EPUB without copy protection and download the PDF.',
    'Does it work with protected ebooks?|No. Books bought with copy protection cannot be converted.',
    'Will the PDF look like my ebook reader?|Not exactly. Ebooks change to fit the screen, while a PDF has fixed pages, so fonts and page breaks can differ.',
  ]),
  '/extract-docx-images': qa([
    'Do I get the original images?|Yes. Each picture is saved exactly as it is stored in the document.',
    'Are these screenshots of my pages?|No. They are the image files that were placed in the document.',
    'Which image formats can it find?|PNG, JPG, GIF, WebP, BMP and TIFF.',
  ]),
  '/extract-pdf-pages': qa([
    'Can I save only certain pages of a PDF?|Yes. Click the pages you want and download them as a new PDF.',
    'Can I pick pages that are not next to each other?|Yes. Click any pages you like, or type them, for example 1,4,8-10.',
    'Are the pages removed from my original?|No. Your original PDF is not changed.',
  ]),
  '/find-and-replace': qa([
    'Can I replace every copy of a word at once?|Yes. Enter the word and its replacement, then select Replace all.',
    'Do capital letters matter?|Yes. "Word" and "word" are treated as different.',
    'Is my text uploaded?|No. The search runs in your browser.',
  ]),
  '/flatten-pdf': qa([
    'What does it mean to flatten a PDF?|The answers in a form become part of the page, so nobody can type in the fields any more.',
    'Can I edit the fields afterwards?|No. Keep your original in case you need to change an answer.',
    'Does it flatten comments too?|No. Only form fields are flattened.',
  ]),
  '/image-to-excel': qa([
    'How do I convert an image to Excel?|Choose or paste a picture of a table, convert it, check the cells and download an XLSX or CSV file.',
    'Can I use a screenshot?|Yes. Paste it with Ctrl+V or choose the saved file.',
    'Does it work with photos of tables?|Yes, if the photo is sharp, straight and well lit. Blurry photos and handwriting usually need corrections.',
    'Can I fix mistakes before I download?|Yes. The table opens in a grid where you can change cells and add rows or columns.',
  ]),
  '/image-to-word': qa([
    'Can I turn an image into a Word document?|Yes. Choose a JPG or PNG with readable text and you get a DOCX you can edit.',
    'Will it keep the layout?|No. You get the words. Columns, pictures and exact positions are not copied.',
    'How do I get the best result?|Use a sharp, upright picture with dark text on a light background.',
  ]),
  '/jpg-to-pdf': qa([
    'Can I put several JPGs in one PDF?|Yes. Choose them all, put them in order and convert.',
    'Can I choose the page size?|Yes. Pick A4 or Letter, upright or sideways.',
    'Are my photos changed?|No. You get a new PDF and your photos stay as they are.',
  ]),
  '/jpg-to-word': qa([
    'How do I convert JPG to Word?|Choose a JPG, select Convert to Word and download the DOCX.',
    'Can I edit the text afterwards?|Yes. It is normal text in a Word document.',
    'Does it read handwriting?|Not reliably. Printed text works best, so check the result with care.',
  ]),
  '/markdown-editor': qa([
    'Can I see a preview while I write?|Yes. The formatted version sits next to your text and updates as you type.',
    'Can I save my Markdown as a Word file?|Yes. Select Download DOCX.',
    'Does it run HTML or scripts in my text?|No. They are shown as plain text.',
  ]),
  '/merge-pdf': qa([
    'How do I combine PDF files into one?|Choose two or more PDFs, put them in order and select Merge PDFs.',
    'Does the order matter?|Yes. The new PDF follows the list from top to bottom.',
    'Are my original PDFs changed?|No. You download a new, combined file.',
  ]),
  '/merge-word-documents': qa([
    'How many Word documents can I merge?|Two or more. Very large files depend on how much memory your device has.',
    'What order are they joined in?|The same order as the list on the page.',
    'Will all my formatting stay the same?|Text and common formatting are kept. Headers, footers, comments and tracked changes can be simplified.',
  ]),
  '/odt-editor': qa([
    'Can I edit an ODT file without LibreOffice?|Yes. Open it here, change the text and common formatting, and download a new ODT.',
    'Is everything in the file kept?|No. Pictures, tracked changes and complex layout may be lost, so keep your original.',
    'Is my original file changed?|No. You download a new copy.',
  ]),
  '/odt-viewer': qa([
    'Can I view an ODT file online?|Yes. Choose the file and it opens on this page.',
    'Can I edit it here?|No. Use the ODT Editor to make changes.',
    'Will it look the same as in LibreOffice?|Simple documents will be close. Frames, columns and special styles may look plainer.',
  ]),
  '/pdf-annotator': qa([
    'Can I mark up a PDF online?|Yes. Open the PDF, add highlights, boxes or notes, and download the marked-up copy.',
    'Are these PDF comments I can click?|No. The marks are drawn onto the page, so everyone sees them in any viewer.',
    'Can I mark more than one page?|Yes. Move between pages and keep adding marks before you download.',
  ]),
  '/pdf-reader': qa([
    'Can I read a PDF without installing anything?|Yes. Choose the PDF and it opens in your browser.',
    'Does this change my PDF?|No. It is for reading only.',
    'Can I make the text bigger?|Yes. Use the zoom buttons above the page.',
  ]),
  '/pdf-to-excel': qa([
    'Can I convert PDF to Excel online?|Yes. Text is placed in rows and columns, with one worksheet for each PDF page.',
    'Will every table convert perfectly?|No. A PDF does not store real tables, so merged cells and unusual spacing may need tidying in Excel.',
    'Does it work with scanned PDFs?|Not directly. Run the file through PDF OCR first.',
  ]),
  '/pdf-to-jpg': qa([
    'How do I convert PDF to JPG?|Choose a PDF, pick the pages and quality, then select Convert to JPG.',
    'Can I convert just one page?|Yes. Type its number in the Pages box.',
    'What do I get from several pages?|One JPG for each page, together in a ZIP.',
  ]),
  '/pdf-to-ppt': qa([
    'Can I convert a PDF to PowerPoint?|Yes. Every page of the PDF becomes one slide.',
    'Can I edit the text on the slides?|No. Each page is placed as a picture. You can add your own text and shapes on top.',
    'Is my PDF uploaded?|No. The slides are made in your browser.',
  ]),
  '/pdf-to-word': qa([
    'Can I convert PDF to Word online?|Yes. Choose your PDF, select Convert to Word and download the DOCX. There is nothing to install.',
    'Will the Word file look exactly like the PDF?|It will be close for reports, letters and other simple layouts. The converter puts editable text first, so complex designs will not match exactly.',
    'Does the converter keep tables and images?|Yes, for simple tables with clear columns and for pictures placed in the PDF. Charts drawn as shapes are not included.',
    'Is my PDF uploaded to a server?|No. The conversion runs in your browser, so the file stays on your device.',
    'What about a scanned PDF?|Use Scan to Word. It reads the text from the page images first.',
  ]),
  '/png-to-pdf': qa([
    'Can I convert PNG to PDF online?|Yes. Choose one or more PNG images and download the PDF.',
    'Can several PNG files go into one PDF?|Yes. Each image gets its own page.',
    'Can I change the order?|Yes. Move the images up or down before you convert.',
  ]),
  '/png-to-word': qa([
    'Can I convert PNG to Word online?|Yes. Choose a PNG with readable text and you get a DOCX you can edit.',
    'Can I convert a screenshot?|Yes. Screenshots usually read very well because the text is sharp.',
    'Is my image changed?|No. You get a new document and the picture stays as it is.',
  ]),
  '/ppt-viewer': qa([
    'Can I open an old .ppt file online?|Yes. The text of files from PowerPoint 97 to 2003 is shown slide by slide.',
    'Will the slides look the same as in PowerPoint?|PPTX files are shown with their pictures, tables and colors. Old .ppt files show the text only.',
    'Can I save what I see?|Yes. Use PowerPoint to PDF to keep a copy.',
  ]),
  '/pptx-viewer': qa([
    'Can I open a PPTX without PowerPoint?|Yes. Every slide is shown in your browser.',
    'Will I see pictures and animations?|Pictures, tables, shapes and colors are shown. Animations do not play, and charts may be missing.',
    'Can I change the text?|Not here. Use the PPTX Editor.',
  ]),
  '/presentation-maker': qa([
    'Can I create a presentation online?|Yes. Write an outline, check the slides and download a PPTX.',
    'Does it use AI to write my slides?|No. It lays out the text you type.',
    'Can I open the file in PowerPoint?|Yes. It also opens in Keynote and Google Slides.',
  ]),
  '/protect-pdf': qa([
    'How do I put a password on a PDF?|Choose the PDF, type a password twice and download the locked copy.',
    'How strong is the protection?|The file is locked with 256-bit encryption. A long password that is hard to guess matters most.',
    'Can you recover my password?|No. We never see it, so keep it somewhere safe.',
  ]),
  '/redact-word-document': qa([
    'Is the text really removed?|Yes. The words you list are replaced with black blocks in the file itself, so they cannot be copied or searched.',
    'Can I redact several phrases at once?|Yes. Put each one on its own line.',
    'Should I check the result?|Always. Search the new file for names and numbers before you share it, and look at any pictures, which are not checked.',
  ]),
  '/remove-duplicate-lines': qa([
    'Does it keep the order of my list?|Yes. The first copy of each line stays where it is and the repeats are removed.',
    'Do capital letters matter?|Yes. "Apple" and "apple" are kept as two lines.',
    'What is it good for?|Lists of names, emails, keywords or product codes with one item per line.',
  ]),
  '/remove-formatting': qa([
    'What does it remove?|Fonts, sizes, colors, bold and italic styling, and links.',
    'Are my words changed?|No. Only the styling is removed.',
    'Can I download the clean text?|Yes. Copy it or save it as a TXT file.',
  ]),
  '/rotate-pdf': qa([
    'Can I rotate just one page?|Yes. Click that page until it is the right way up.',
    'Can I rotate every page at once?|Yes. Use Turn all left or Turn all right.',
    'Does this change my original PDF?|No. You download a new copy.',
  ]),
  '/rtf-editor': qa([
    'Can I edit an RTF file online?|Yes. Open it, change the text and download a new RTF.',
    'Are pictures kept?|They may not be. The editor works with text and common formatting.',
    'Is my original file changed?|No. You download a new copy.',
  ]),
  '/rtf-viewer': qa([
    'Can I open an RTF without Microsoft Word?|Yes. Choose the file and it opens in your browser.',
    'Can I edit it here?|No. Use the RTF Editor to make changes.',
    'Will everything in the file be shown?|Text and common formatting are. Advanced layout may be simplified.',
  ]),
  '/scan-to-pdf': qa([
    'Can I combine photos and scans in one PDF?|Yes. Choose JPG and PNG files together and put them in order.',
    'Does each scan get its own page?|Yes, in the order shown on the page.',
    'Can I search the text afterwards?|Not yet. Run the PDF through PDF OCR to make it searchable.',
  ]),
  '/sign-pdf': qa([
    'How do I add my signature to a PDF?|Choose the PDF, draw, type or upload your signature, drag it into place and download the signed copy.',
    'Is this a digital signature?|No. It is a picture of your signature, without a certificate behind it. Some organizations ask for a certified signature.',
    'Can I choose where it goes?|Yes. Go to the right page, drag the signature into place and pull its corner to change the size.',
  ]),
  '/sort-text': qa([
    'Can I sort a list alphabetically?|Yes. Choose A to Z, or Z to A for the reverse.',
    'How does it split my list?|Each line counts as one item.',
    'Can I copy the sorted list?|Yes. Select Copy when it is done.',
  ]),
  '/speech-to-text-document': qa([
    'Why does it ask for my microphone?|Your browser needs permission to listen before it can turn speech into text.',
    'Can I edit the text afterwards?|Yes. Fix it in the box, then copy or download it.',
    'Who hears my recording?|Doc321 does not receive it. Your browser does the work and may use its own online service, as Chrome does.',
  ]),
  '/spell-checker': qa([
    'Does it catch every mistake?|No. It lists common English mistakes, and your browser underlines other words it does not know.',
    'Can I fix everything at once?|Yes. Select Apply safe fixes, or apply them one at a time.',
    'Is my text uploaded?|No. The check runs in your browser.',
  ]),
  '/split-pdf': qa([
    'How do I split a PDF?|Choose the PDF, click the pages you want and select Split PDF. You can also save every page as its own file.',
    'Can I take out pages 1, 3 and 5 to 7?|Yes. Click them, or type 1,3,5-7.',
    'What happens when I save every page as its own PDF?|You get one PDF for each page, together in a ZIP.',
  ]),
  '/split-word-document': qa([
    'Where does the document split?|A new file starts at each heading of the level you choose.',
    'Can I split at Heading 2 or Heading 3?|Yes. Choose Heading 1 only, down to Heading 2, or down to Heading 3.',
    'What do I get?|A separate Word document for each section.',
  ]),
  '/spreadsheet-online': qa([
    'Can I make a spreadsheet online for free?|Yes. Type into the blank grid and download it as XLSX or CSV.',
    'Can I open a spreadsheet I already have?|Yes. Open a CSV or XLSX file. Its values load into the grid.',
    'Does it support formulas and charts?|Not yet. Download the file and add them in Excel or Google Sheets.',
  ]),
  '/text-to-speech-document': qa([
    'Can it read a document aloud?|Yes. Paste the text and select Read aloud.',
    'Can I change the speed?|Yes, from half speed to double speed.',
    'Can I save it as an audio file?|No. It plays through your browser only.',
  ]),
  '/txt-to-pdf': qa([
    'Can I convert a TXT file to PDF?|Yes. Choose the file, set the page and download the PDF.',
    'Are my line breaks kept?|Yes. Line breaks and spacing stay as they are, and long lines wrap.',
    'Can I use Letter paper?|Yes. Pick A4 or Letter, upright or sideways.',
  ]),
  '/unlock-pdf': qa([
    'Can I remove the password from a PDF?|Yes, if you know it. Enter the password and download a copy that opens without it.',
    'Can it open a PDF if I forgot the password?|No. It does not guess or break passwords.',
    'Is my original file changed?|No. The original keeps its password.',
  ]),
  '/word-count': qa([
    'Can I count words without uploading a file?|Yes. Paste or type your text and the count appears right away.',
    'Can I count the words in a Word document?|Yes. Open a DOCX file. It is read on your device and not uploaded.',
    'How is reading time worked out?|At about 200 words a minute, rounded up to a full minute.',
  ]),
  '/word-document-info': qa([
    'What can I see?|The author, dates, title and keywords stored in the file, plus counts of words, paragraphs, headings, tables and images.',
    'Does looking at a file change it?|No. The file is only read.',
    'Can I save the details?|Yes. Download them as a JSON file.',
  ]),
  '/word-to-jpg': qa([
    'Can I convert a Word document to JPG?|Yes. Every page of the DOCX becomes a picture.',
    'What do I get from several pages?|One JPG for each page, together in a ZIP.',
    'Will it look exactly like Word?|Most documents come out close. Complex layouts can differ a little.',
  ]),
  '/word-to-png': qa([
    'Can I convert Word to PNG online?|Yes. Every page of the DOCX becomes a PNG image.',
    'Why is there no quality setting?|PNG images do not lose quality. Choose the resolution instead.',
    'Is my Word file changed?|No. You download new images.',
  ]),
  '/xls-viewer': qa([
    'Can I open an XLS file without Excel?|Yes. It opens as a table in your browser.',
    'Does it change my file?|No. It is for reading only.',
    'Will I see charts and colors?|No. You see the values in the cells.',
  ]),
  '/xlsx-editor': qa([
    'Can I edit an Excel file online?|Yes. Change the values on any sheet and download a new copy.',
    'Are formulas and formatting kept?|Yes. Only the cells you change are updated. If you type over a formula, your value replaces it.',
    'What happens to the other sheets?|They stay in the file. You can switch between sheets and edit each one.',
  ]),
  '/xlsx-to-csv': qa([
    'Can I convert Excel to CSV online?|Yes. Choose an XLSX file, pick a sheet and download it as CSV.',
    'What if my workbook has several sheets?|Choose the sheet you need. A CSV file can hold only one, so download each sheet on its own.',
    'Is formatting kept?|No. A CSV holds values only, without colors, formulas or charts.',
  ]),
  '/xlsx-to-html': qa([
    'Can I convert Excel to HTML?|Yes. The sheet you pick becomes an HTML table you can download.',
    'Are colors and formulas kept?|No. You get a plain table with the values.',
    'Can special characters break the page?|No. They are converted so the browser shows them as text.',
  ]),
  '/xlsx-viewer': qa([
    'Can I open an XLSX file without Excel?|Yes. It opens as a table in your browser.',
    'Does it change my workbook?|No. It is for reading only.',
    'Can I see every sheet?|Yes. Use the buttons above the table to switch between sheets.',
  ]),
};
