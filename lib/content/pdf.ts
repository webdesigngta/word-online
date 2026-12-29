import { copy, type ToolContent } from './types';

export const pdfContent: Record<string, ToolContent> = {
  '/pdf-to-word': copy('Turn a PDF into a Word document you can edit, with paragraphs, headings, lists, tables and pictures kept in place.', [
    'Choose your PDF|Pick a PDF from your device or drop it onto the page.',
    'Convert it|Decide whether to keep page breaks, then select Convert. The text is joined back into full paragraphs.',
    'Download the DOCX|Save the Word file and open it in Microsoft Word, Google Docs or LibreOffice.',
  ], [
    'Paragraphs, not loose lines|Many converters leave a line break after every line. This one joins lines back into paragraphs, so the text reflows when you edit it.',
    'Headings, lists, tables and pictures|Headings, bold and italic text, colors, links, bullet lists, tables, pictures and the page size carry over to the Word file. Repeated headers, footers and page numbers become real ones.',
    'What may need tidying|Multi-column pages, forms, charts drawn as shapes and tables with merged cells may need some clean-up in Word.',
  ]),
  '/compress-pdf': copy('Make a PDF smaller so it is easier to email, upload or store. Pages are not turned into low-quality images.', [
    'Choose your PDF|Pick the file you want to shrink.',
    'Pick a compression level|Low, medium or high. Higher levels work harder on the data inside the file and take a little longer.',
    'Download the smaller PDF|Compare the old and new size, then save the result.',
  ], [
    'Text stays sharp|The tool repacks the data inside the PDF. It does not flatten your pages into pictures, so text stays crisp and searchable.',
    'Three levels to choose from|Start with medium. Try high if you need every kilobyte, or low if you want the quickest result.',
    'An honest result|Some PDFs are already packed tightly. If the file cannot get smaller, the tool tells you instead of handing back a bigger one.',
  ], [
    'How do I reduce the size of a PDF?|Choose the PDF, pick a compression level and select Compress PDF. You can download the result when it is smaller than the original.',
    'Will compression make my PDF blurry?|No. Pages are not converted into low-resolution images, so text and pictures keep their quality.',
    'Why did my PDF only shrink a little?|PDFs made mostly of photos, or saved by modern software, are often compressed already. There is less left to remove.',
  ]),
  '/merge-pdf': copy('Combine several PDFs into one file, in the order you want.', [
    'Choose your PDFs|Select two or more files, or drop them in together.',
    'Put them in order|Move files up or down until the list matches the order you need.',
    'Merge and download|Select Merge PDFs and save the combined file.',
  ], [
    'You control the order|The merged file follows the list on screen from top to bottom. Rearrange it as often as you like before merging.',
    'Pages stay as they are|Pages are copied across whole, so text stays selectable and pictures keep their quality.',
    'Your originals are safe|The tool makes a new PDF. The files you picked are never changed.',
  ]),
  '/split-pdf': copy('Take the pages you need out of a PDF, or save every page as its own file.', [
    'Choose your PDF|Pick the document you want to split.',
    'Click the pages you want|They are saved together as one new PDF. Or choose to save every page as its own PDF.',
    'Download your files|A single PDF downloads directly. Several files arrive together in a ZIP.',
  ]),
  '/edit-pdf': copy('Click text in a PDF and change it on the page, then download the edited copy.', [
    'Open your PDF|Text in the file is detected and outlined on each page.',
    'Click the text you want to change|Edit the words, font, size, weight or color in place.',
    'Download the new PDF|Your edits are saved to a separate copy. The original is not touched.',
  ], [
    'Edit text where it sits|Click any detected text on the page, change the wording and see it in position straight away.',
    'Match the original look|For normal PDFs the tool reads the real font size and position. You can still adjust font, size, weight and color yourself.',
    'Works with scans too|If a page is only a picture, text recognition finds the words so you can edit them. Check fonts and sizes on scans, because those are estimates.',
  ], [
    'Can I edit text that is already in a PDF?|Yes. Existing text becomes editable on top of the page. Normal PDFs use the text stored in the file, and scanned pages use text recognition.',
    'Will the font match?|On normal PDFs the size and position come from the file itself, so the match is close. On scans the font is a visual estimate that you can correct.',
    'Does this change my original PDF?|No. You download a new, edited copy.',
  ]),
  '/rotate-pdf': copy('Turn sideways or upside-down PDF pages the right way up.', [
    'Choose your PDF|Pick the file with pages that need turning.',
    'Click the pages to turn|Each click turns a page by a quarter. You can also turn every page at once.',
    'Download the result|Save the corrected PDF.',
  ], [
    'See it before you save|Every page is shown as a picture, so you know which way up it will be.',
    'Each page on its own|Turn one page left and another upside down in the same go.',
    'Nothing else changes|The text and pictures keep their full quality. Only the direction of the page is different.',
  ]),
  '/crop-pdf': copy('Trim the margins of a PDF, on every page or only the ones you choose.', [
    'Choose your PDF|Pick the document you want to trim.',
    'Set the margins|Enter how many millimeters to trim from each side. The page shows what will be left.',
    'Download the cropped PDF|Save the new copy and check the edges.',
  ], [
    'All pages or just a few|Use the word all, single pages such as 1,3,5, or a range such as 2-6.',
    'Exact measurements|Margins are set in millimeters, so you can trim the same amount from every page.',
    'Cropped parts are hidden, not erased|Cropping changes the visible area. Content outside it can still be in the file, so do not use cropping to remove private information.',
  ]),
  '/organize-pdf': copy('Change the order of the pages in a PDF.', [
    'Choose your PDF|Every page appears as a small picture.',
    'Drag the pages into order|Move a page with your mouse, use the arrows, or type the order, for example 3,1,2.',
    'Download the reordered PDF|Save the new file and check the sequence.',
  ], [
    'See every page|You move pictures of the pages, so you do not have to remember which number is which.',
    'No page gets lost|The tool checks that every original page appears exactly once before it creates the file.',
    'Need fewer pages?|Use Extract PDF Pages to keep a selection, or Delete PDF Pages to remove some.',
  ], [
    'How do I reorder PDF pages?|Open the PDF, drag the pages into the order you want and select Save new order.',
    'Can I leave out a page here?|No. Use Delete PDF Pages or Extract PDF Pages when you want fewer pages.',
    'Can I repeat a page?|No. Each page has to appear exactly once.',
  ]),
  '/delete-pdf-pages': copy('Remove the pages you do not need from a PDF and keep the rest.', [
    'Choose your PDF|Pick the document with pages to remove.',
    'Click the pages to delete|They turn red. You can also type page numbers, for example 2,4-6.',
    'Download the shorter PDF|Save a new copy without those pages.',
  ]),
  '/extract-pdf-pages': copy('Save only the pages you want from a PDF as a new file.', [
    'Choose your PDF|Pick the document that holds the pages you need.',
    'Click the pages to keep|You can also type page numbers, for example 1,4,8-10.',
    'Download the new PDF|It holds only the pages you picked.',
  ]),
  '/number-pdf-pages': copy('Add page numbers to every page of a PDF.', [
    'Choose your PDF|Pick the document that needs numbers.',
    'Pick a position|Top or bottom, on the left, in the center or on the right.',
    'Download the numbered PDF|Save the new copy.',
  ], [
    'Six positions|Place the numbers wherever they clear your existing headers and footers.',
    'Numbered from 1|Numbers start at 1 on the first page and run through to the last.',
    'Tip for reports|Merge your files first, then number the combined PDF so the count runs straight through.',
  ], [
    'Can I choose where the numbers go?|Yes. Pick top or bottom, then left, center or right.',
    'Can I start from a number other than 1?|Not at the moment. Numbering always starts at 1 on the first page.',
    'Does this change my original file?|No. You download a separate numbered copy.',
  ]),
  '/watermark-pdf': copy('Put a word such as DRAFT or CONFIDENTIAL across every page of a PDF.', [
    'Choose your PDF|Pick the document you want to mark.',
    'Write your watermark|Enter the text, then set its size, its direction and how see-through it is.',
    'Download the marked PDF|The watermark appears on every page of the new copy.',
  ], [
    'The same mark on every page|One setting applies to the whole document, so nothing is missed.',
    'As light or bold as you like|Lower the opacity to keep the page readable, or raise it to make the mark hard to miss.',
    'Slanted or straight|Run the text from corner to corner, or straight across the middle of the page. Any language works.',
  ], [
    'Is the watermark added to every page?|Yes. It appears in the same place on each page.',
    'Can I make it lighter?|Yes. Use the opacity setting before you create the file.',
    'Can I use a diagonal watermark?|Yes. Corner to corner is the usual setting, and you can switch to straight across.',
  ]),
  '/sign-pdf': copy('Draw, type or upload your signature, place it on the page and download the signed PDF.', [
    'Choose your PDF|Pick the document you need to sign.',
    'Add your signature|Draw it, type your name or upload a picture. Then drag it to the right place.',
    'Download the signed PDF|Save the new copy and send it.',
  ], [
    'Use your own handwriting|Sign with your mouse, finger or pen. You can also sign white paper, take a photo and upload it, and the paper color is removed.',
    'Exactly where you put it|You see the page while you place your signature. Drag it anywhere, change its size, or add it to every page.',
    'A visible signature|This adds your signature as an image. It is not a certificate-based digital signature.',
  ]),
  '/protect-pdf': copy('Lock a PDF with a password so only people who know it can open the file.', [
    'Choose your PDF|Pick the document you want to protect.',
    'Set a password|Type it twice to make sure it is right.',
    'Download the locked PDF|Share the file and send the password separately.',
  ], [
    'Strong encryption|The new file uses 256-bit encryption, and a password is needed to open it.',
    'Your password stays with you|The file is locked in your browser. We never receive the PDF or the password.',
    'Keep the password safe|Nobody can recover it for you. Save it in a password manager before you close the page.',
  ]),
  '/unlock-pdf': copy('Remove the password from a PDF when you know it, so it opens without asking.', [
    'Choose your locked PDF|Pick the password-protected file.',
    'Enter its password|You need the current password to unlock the file.',
    'Download the unlocked PDF|Save a copy that opens normally.',
  ], [
    'For files you can already open|Handy for bank statements, pay slips and reports that ask for a password every time.',
    'It does not guess passwords|If you do not know the password, this tool cannot open the file.',
    'The locked file stays locked|You get a separate unlocked copy, and the original keeps its password.',
  ]),
  '/repair-pdf': copy('Try to fix a PDF that will not open or shows errors.', [
    'Choose the damaged PDF|Pick the file that gives you trouble.',
    'Start the repair|The tool rebuilds the internal structure of the file.',
    'Check and download|Look through the repaired copy before you rely on it.',
  ], [
    'What it can fix|Broken internal tables and similar faults, which often come from interrupted downloads or faulty exports.',
    'What it cannot fix|Pages missing from the file cannot be brought back. Badly cut-off files may still fail.',
    'You are told about problems|If the repair finds issues along the way, you see a warning so you know to check the result.',
  ], [
    'Can every damaged PDF be repaired?|No. Faults in the structure can often be fixed, but missing content cannot be restored.',
    'Will my pages look different?|They should look the same. Compare the repaired file with what you expect before you use it.',
    'My PDF has a password. Can I repair it?|Unlock it first with Unlock PDF, then run the repair.',
  ]),
  '/flatten-pdf': copy('Lock in the answers on a filled PDF form so they can no longer be edited.', [
    'Choose your filled form|Pick a PDF that has form fields.',
    'Flatten it|Each answer becomes part of the page.',
    'Download the flat PDF|Send or print it. The fields are gone and the answers stay.',
  ], [
    'Stops accidental changes|After flattening, people see your answers but cannot type over them.',
    'Prints more reliably|Some printers and viewers skip form fields. Flattened answers print like normal text.',
    'Keep a copy|Flattening cannot be undone in the new file. Hold on to the original if you may need to edit it.',
  ]),
  '/pdf-form-filler': copy('Fill in a PDF form on screen and save it. No printing needed.', [
    'Choose your PDF form|Fields that can be filled are listed for you.',
    'Enter your answers|Type text, tick boxes and choose from lists.',
    'Download the filled form|Keep it editable, or lock the answers in before you save.',
  ], [
    'Finds the fields for you|Text boxes, checkboxes, option buttons, dropdowns and lists are picked up automatically.',
    'Lock it when you are done|Turn on flattening if you do not want anyone to change your answers.',
    'No fields found?|The PDF may be a scan or a plain document. Use the PDF Annotator or Edit PDF to add text instead.',
  ], [
    'Which forms work?|PDFs with standard interactive fields: text boxes, checkboxes, option buttons, dropdowns and lists.',
    'Why does my form show no fields?|It may be a scan, or use the older XFA format, which is not supported.',
    'Can I change my answers later?|Yes, if you leave flattening off when you download.',
  ]),
  '/pdf-annotator': copy('Highlight, box and add notes to a PDF, then save the marked-up copy.', [
    'Open your PDF|Move to the page you want to mark.',
    'Add your marks|Drag to highlight or draw a box, or click to place a note.',
    'Download the marked-up PDF|Undo anything you do not want, then save.',
  ], [
    'Three simple tools|Highlight a passage, box an area or leave a short text note.',
    'Mark several pages in one go|Move between pages and keep adding marks before you download.',
    'Shows up everywhere|Marks are drawn onto the page, so they appear in any PDF viewer. They are not clickable comments.',
  ]),
  '/pdf-reader': copy('Open and read a PDF in your browser, with page and zoom controls.', [
    'Choose your PDF|It opens on this page.',
    'Read at your own size|Move between pages and zoom in or out.',
    'Close the page when done|Nothing is saved and the file is not changed.',
  ], [
    'No app to install|Useful on a shared or work computer without a PDF reader.',
    'Zoom in on small print|Enlarge contracts, plans and footnotes without changing the file.',
    'Reading only|To mark up the file use the PDF Annotator. To change the text use Edit PDF.',
  ]),
  '/pdf-to-jpg': copy('Save the pages of a PDF as JPG pictures.', [
    'Choose your PDF|Pick the document you want as images.',
    'Choose pages and quality|Convert every page or only some, and set the picture quality and resolution.',
    'Download your JPGs|One page saves as a JPG. Several pages arrive in a ZIP.',
  ]),
  '/jpg-to-pdf': copy('Turn one or more JPG photos into a single PDF.', [
    'Choose your JPGs|Select one photo or several at once.',
    'Arrange and set the page|Put the photos in order, then choose page size, direction and fit.',
    'Download the PDF|Each photo becomes one page.',
  ]),
  '/png-to-pdf': copy('Turn PNG images and screenshots into a single PDF.', [
    'Choose your PNGs|Select one image or several.',
    'Arrange and set the page|Order the images, then pick page size, direction and fit.',
    'Download the PDF|Each image gets its own page.',
  ], [
    'Good for screenshots|Collect receipts, chats or error messages in one file that is easy to send.',
    'See-through images|Clear areas of a PNG show the white page behind them.',
    'Fit to the page|Show the whole image with margins, or let it fill the page.',
  ]),
  '/scan-to-pdf': copy('Combine photos and scans of paper pages into one PDF.', [
    'Choose your scans|Mix JPG and PNG files if you need to.',
    'Put the pages in order|Move scans up or down, then choose the page size and fit.',
    'Download the PDF|Every scan becomes one page.',
  ], [
    'Mix photos and scans|JPG and PNG images can go in the same document.',
    'Match the paper order|Move pages up or down so the PDF reads like the original.',
    'Sideways photos are turned|Pictures from a phone are placed the right way up. To search or copy the text later, run the finished file through PDF OCR.',
  ]),
  '/pdf-to-excel': copy('Pull tables out of a PDF into an Excel workbook.', [
    'Choose your PDF|Files with clear tables and selectable text work best.',
    'Convert it|Text is placed in rows and columns based on where it sits on the page. Amounts become numbers you can add up.',
    'Download the XLSX|Each PDF page becomes its own worksheet.',
  ], [
    'One sheet per page|Page 1 goes to the first worksheet, page 2 to the next, so it is easy to check against the PDF.',
    'Best with clean tables|Statements, price lists and exports with clear columns convert well. Merged cells may need tidying.',
    'Scanned PDF?|Run PDF OCR first so there is text for the converter to read.',
  ]),
  '/pdf-to-ppt': copy('Turn each page of a PDF into a PowerPoint slide.', [
    'Choose your PDF|Pick the document you want to present.',
    'Convert it|Every page is placed on its own slide, in the same shape as the page.',
    'Download the PPTX|Open it in PowerPoint, Keynote or Google Slides.',
  ], [
    'Looks like the original|Each page is placed on the slide as a sharp picture, so fonts and layout do not shift.',
    'Text is part of the picture|You can add new text and shapes on top, but the PDF text itself is not editable on the slide.',
    'Need editable text?|Use PDF to Word instead, then copy what you need into your slides.',
  ]),
  '/pdf-to-pdfa': copy('Save a PDF in the PDF/A-2B format used for long-term storage.', [
    'Choose your PDF|Pick the document you want to archive.',
    'Convert it|Each page is rebuilt as a fixed image with the PDF/A information added.',
    'Download and check|For legal or official use, test the file with a PDF/A validator.',
  ], [
    'What PDF/A is for|It is a version of PDF meant to look the same many years from now, without relying on outside fonts or scripts.',
    'Pages become images|Forms, scripts and layers are removed. The words stay behind each page, so you can still search and copy them.',
    'Check official files|If a court, bank or government office needs PDF/A, run the result through a validator such as veraPDF first.',
  ], [
    'Can I still search the text?|Yes. Pages are stored as images so they always look the same, with a hidden copy of the text behind them. Scans need PDF OCR first.',
    'Is the file guaranteed to pass validation?|No. The file is built as PDF/A-2B, but you should validate it before any official use.',
    'Should I keep the original?|Yes. Keep it for editing, because the archive copy is made of page images.',
  ]),
  '/pdf-ocr': copy('Make a scanned PDF searchable and copy the text out of it.', [
    'Choose your scanned PDF|Pick a file made of page images.',
    'Read the text|English text recognition goes through each page.',
    'Copy or download|Copy the text, or save a PDF you can search.',
  ], [
    'Search inside scans|The searchable PDF looks the same but has text behind each page, so Find works.',
    'See how sure it is|A confidence score shows how clearly the page was read. Low scores mean you should proofread.',
    'Better scans, better text|Straight, sharp pages with dark print on a light background give the best result.',
  ], [
    'What does OCR mean?|Optical character recognition. It reads the words in a picture and turns them into text.',
    'Does the PDF look different afterwards?|No. The page images stay the same and an invisible text layer is added.',
    'Which languages work?|English for now.',
  ]),
  '/pdf-summarizer': copy('Pull the most important sentences out of a long PDF, with page numbers.', [
    'Choose your PDF|It needs text you can select.',
    'Create the summary|Key sentences are picked out and kept in their original order.',
    'Check and copy|Use the page numbers to find each point in the document.',
  ], [
    'Real sentences from your file|The summary quotes the PDF itself. Nothing is reworded or made up.',
    'Page numbers included|Each sentence shows its page, so you can read it in context.',
    'Your file stays private|The PDF is read in your browser and is not sent to an AI service.',
  ], [
    'Does this use AI?|No. It ranks the sentences already in the PDF and shows the strongest ones.',
    'Can it summarize a scan?|Run the file through PDF OCR first so it has text to read.',
    'Can I rely on it for legal documents?|Use it to find the important parts, then read those pages in full.',
  ]),
  '/chat-with-pdf': copy('Ask a question about a PDF and see the passages that answer it, with page numbers.', [
    'Choose your PDF|It needs text you can select.',
    'Ask a question|Use words that are likely to appear in the document.',
    'Read the matching passages|Each result shows its page so you can check the source.',
  ], [
    'Answers come from your file|Results are passages quoted from the PDF, never text written by a chatbot.',
    'How to ask|Specific words work best. Try "termination notice period" rather than "tell me about the contract".',
    'Your file stays private|The PDF is searched in your browser and is not sent to an AI service.',
  ], [
    'Is this an AI chatbot?|No. It finds the passages that best match your question and shows them with page numbers.',
    'Why did I get no useful answer?|Try different words, ideally ones used in the document itself.',
    'Can I use a scanned PDF?|Run it through PDF OCR first so there is text to search.',
  ]),
  '/translate-pdf': copy('Translate the text of a PDF without uploading the file.', [
    'Choose your PDF|It needs text you can select.',
    'Pick the languages|Choose the language of the document and the one you want.',
    'Download the translation|Save it as a text file or a clean new PDF.',
  ], [
    'Translated on your device|Your browser does the translating. The first use may need to download a language model.',
    'Languages depend on your browser|Browsers with a built-in translator offer more. Others can translate between English and French, Spanish or German.',
    'Text only|You get clean translated text. The original layout and pictures are not copied over.',
  ], [
    'Is my PDF uploaded?|No. The text is read and translated in your browser.',
    'Will the translated PDF look like the original?|No. It is a clean text version without the original design.',
    'Is it good enough for official use?|It helps you understand a document. Use a professional translator for legal or medical papers.',
  ]),
  '/word-to-pdf': copy('Turn a Word document into a PDF that looks the same on every device.', [
    'Choose your Word file|Pick a DOCX document.',
    'Let it convert|Your document is laid out as PDF pages.',
    'Download the PDF|Save it, then print or share it.',
  ], [
    'Ready to share|A PDF keeps its layout on phones, tablets and computers, and it is harder to change by accident.',
    'Looks like your document|Fonts, colors, tables, pictures, headers, footers and page numbers are placed as they are in Word. Readers can still search and copy the text, in any language.',
    'Check complex layouts|Text boxes, unusual fonts and detailed designs can shift a little. Look the PDF over before you send it.',
  ], [
    'How do I convert Word to PDF?|Choose your DOCX file, wait a moment and download the PDF.',
    'Do I need Microsoft Word?|No. The document is read and converted in your browser.',
    'Can I convert old .doc files?|Use the DOC to PDF tool for files from Word 97 to 2003.',
    'Will it look exactly like Word?|Most letters, reports and essays come out very close. Complex designs can differ slightly.',
  ]),
  '/docx-to-pdf': copy('Convert a DOCX file to PDF without opening Word.', [
    'Choose your DOCX|Drop it in or pick it from your device.',
    'Let it convert|Headings, lists, tables and pictures are placed on PDF pages.',
    'Download the PDF|The page count and file size are shown with the result.',
  ], [
    'Made for DOCX files|DOCX is the format Word has used since 2007. Google Docs and LibreOffice can save it too.',
    'Your DOCX is not changed|Keep editing the original and make a new PDF whenever you need one.',
    'Changed your mind?|PDF to Word turns the PDF back into a document you can edit.',
  ], [
    'Can I make a PDF from a Google Doc?|Yes. Download it from Google Docs as a Word file, then convert it here.',
    'Is this different from Word to PDF?|Both give you the same PDF. Use whichever page you find first.',
    'What happens to unusual fonts?|If a font is not available in your browser, a similar one is used.',
  ]),
  '/excel-to-pdf': copy('Turn an Excel workbook into a PDF you can print or send.', [
    'Choose your XLSX|Pick the workbook you want to share.',
    'Set up the page|Choose A4 or Letter, upright or sideways.',
    'Download the PDF|All sheets are included, in order.',
  ], [
    'Every sheet included|Worksheets are added one after another in the same order as the workbook.',
    'Wide table? Go sideways|Landscape gives columns more room and keeps rows easier to read.',
    'Numbers cannot be changed|The PDF shows the values and leaves the formulas behind, which suits quotes and reports.',
  ], [
    'Can I convert .xls files?|Not directly. Save the file as XLSX first, then convert it here.',
    'Are formulas included?|The PDF shows the saved results, not the formulas.',
    'Are all my sheets converted?|Yes, every worksheet in the workbook is added.',
  ]),
  '/csv-to-pdf': copy('Turn a CSV file into a neat table in a PDF.', [
    'Choose your CSV|Pick an export from your bank, shop or app.',
    'Set up the page|Choose A4 or Letter, upright or sideways.',
    'Download the PDF|The first row becomes the table heading.',
  ], [
    'Easy to read|Rows and columns get borders, and long text wraps inside its cell.',
    'Heading row included|The first line of the CSV is styled as the table heading.',
    'Lots of columns?|Choose landscape so each column has more room.',
  ]),
  '/html-to-pdf': copy('Turn an HTML file, or HTML code you paste, into a PDF.', [
    'Add your HTML|Choose a file or paste the code.',
    'Set up the page|Choose A4 or Letter, upright or sideways.',
    'Download the PDF|Save it, print it or send it.',
  ], [
    'File or pasted code|Both work, so you can test a snippet without saving it first.',
    'Scripts are removed|Scripts, forms and embedded content are taken out before the page is drawn.',
    'Keep it self-contained|Images and styles loaded from other sites are left out. Put styles in the file and embed your images.',
  ], [
    'Can I enter a web address?|No. Save the page as an HTML file, or paste its code.',
    'Why are my images missing?|Images hosted on other sites are not loaded. Embed them in the HTML instead.',
    'Does it run JavaScript?|No. Scripts are removed before the PDF is made.',
  ]),
  '/txt-to-pdf': copy('Turn a plain text file into a clean PDF.', [
    'Choose your TXT file|Notes, logs and code all work.',
    'Set up the page|Choose A4 or Letter, upright or sideways.',
    'Download the PDF|Line breaks and spacing are kept.',
  ]),
  '/rtf-to-pdf': copy('Turn an RTF document into a PDF.', [
    'Choose your RTF|Files from WordPad, TextEdit and older programs work.',
    'Set up the page|Choose A4 or Letter, upright or sideways.',
    'Download the PDF|Save a copy anyone can open.',
  ], [
    'Common formatting is kept|Headings, lists, tables, links, colors and bold, italic or underlined text carry over to the PDF.',
    'Good for old files|RTF can look different in each program. A PDF fixes the layout so everyone sees the same page.',
    'What may be left out|Headers, footers, drawings and advanced layout inside the RTF can be simplified.',
  ], [
    'Does it keep my formatting?|Common formatting is kept, with lists and tables. Advanced layout may be simplified.',
    'Do I need Microsoft Word?|No. The file is read in your browser.',
    'Can I convert a .doc file here?|Use DOC to PDF for old Word files.',
  ]),
  '/odt-to-pdf': copy('Turn an ODT document from LibreOffice or OpenOffice into a PDF.', [
    'Choose your ODT|Pick an OpenDocument text file.',
    'Let it convert|Text, headings, lists and tables are placed on PDF pages.',
    'Download the PDF|Share it with people who do not have LibreOffice.',
  ], [
    'No LibreOffice needed|Handy when someone sends you an ODT and your computer cannot open it.',
    'Keeps your content|Headings, paragraphs, lists, tables, links and pictures are kept.',
    'Complex pages may change|Frames, columns and special styles can be simplified, so check the result.',
  ], [
    'Can I convert ODT to PDF without LibreOffice?|Yes. Everything happens in your browser.',
    'Will it match LibreOffice exactly?|Simple documents come out close. Complex layouts may break across pages differently.',
    'Can I get a Word file instead?|Yes. Use ODT to DOCX.',
  ]),
  '/doc-to-pdf': copy('Turn an old Word .doc file into a PDF.', [
    'Choose your DOC|Files from Word 97 to 2003 are supported.',
    'Let it convert|Text, headings, lists, tables and links are read and laid out on pages.',
    'Download the PDF|Save a copy that opens anywhere.',
  ], [
    'Open files from old computers|Useful when current software refuses to open a .doc file.',
    'Structure is kept|Headings, lists, tables, links, bold text and colors go into a clean PDF. Pictures and exact page layout do not carry over.',
    'Macros never run|Code stored in old Word files is ignored.',
  ], [
    'Which files can I use?|Word 97 to 2003 documents that end in .doc.',
    'Will it keep the layout?|Not fully. The text, headings, lists and tables are kept. Pictures, headers and footers are not.',
    'Can I edit the text instead?|Yes. Convert it with DOC to DOCX, then open it in Word.',
  ]),
  '/ppt-to-pdf': copy('Turn a PowerPoint file into a PDF, one page per slide.', [
    'Choose your presentation|PPT and PPTX files both work.',
    'Let it convert|Each slide is drawn on its own page, in the same shape as the slide.',
    'Download the PDF|Share it as a handout, print it or keep it as notes.',
  ], [
    'Keeps your design|PPTX slides keep their text, pictures, tables, shapes, colors and background.',
    'Old and new files|Use .pptx files, or .ppt files from PowerPoint 97 to 2003. The older .ppt files give plain pages with the text only.',
    'What may be missing|Charts, SmartArt diagrams and videos may be left out. You are told when something could not be drawn.',
  ], [
    'Will my slides look the same?|PPTX slides come out very close. Special effects and fonts missing on your device can look a little different. Old .ppt files keep the text only.',
    'Can I convert old .ppt files?|Yes, when their text can be read.',
    'Are animations kept?|No. A PDF cannot play animations.',
  ]),
  '/epub-to-pdf': copy('Turn an EPUB book into a PDF you can print or read anywhere.', [
    'Choose your EPUB|Pick a book without copy protection.',
    'Let it convert|Chapters are added in reading order, with their pictures.',
    'Download the PDF|Long books take a little longer.',
  ], [
    'Chapters in the right order|The book follows the reading order set by its publisher.',
    'Pictures included|Images stored in the book are placed in the PDF.',
    'Protected books will not work|Books with DRM from online stores cannot be opened here.',
  ]),
  '/pdf-converter': copy('Convert files to PDF, or a PDF to Word or JPG, on one page.', [
    'Choose your file|Use a PDF, or a Word, Excel, CSV, HTML, JPG or PNG file.',
    'Pick the new format|Only formats that work for your file are shown.',
    'Download the result|Several images arrive together in a ZIP.',
  ], [
    'To PDF|Word (DOCX), Excel (XLSX), CSV, HTML, JPG and PNG files can all become PDFs.',
    'From PDF|Turn a PDF into an editable Word document, or into JPG pictures of its pages.',
    'Need more control?|Pages such as PDF to JPG and JPG to PDF have extra settings for quality, size and order.',
  ], [
    'What can I convert to PDF?|DOCX, XLSX, CSV, HTML, JPG and PNG files.',
    'What can I convert a PDF to?|Word (DOCX) or JPG images here. Separate tools handle Excel and PowerPoint.',
    'Can I convert a scanned PDF to Word?|Use Scan to Word, which reads the text in the page images.',
  ]),
};
