import { copy, type ToolContent } from './types';

export const wordContent: Record<string, ToolContent> = {
  '/docx-viewer': copy('Open a DOCX file and read it without Microsoft Word.', [
    'Choose your DOCX|It opens on this page.',
    'Read the document|Pages appear with their fonts, colors, tables, pictures, headers and footers.',
    'Close the page when done|Your file is not changed or saved.',
  ], [
    'No Word needed|Open attachments on a computer that does not have Office.',
    'Safe to look|This is a read-only view, so you cannot change the file by accident.',
    'Want to edit it?|Open the same file in the DOCX Editor.',
  ], [
    'Can I open a DOCX without Word?|Yes. Choose the file and it appears in your browser.',
    'Can I edit the file here?|No. Use the DOCX Editor to make changes.',
    'Will it look exactly like Word?|Very close. Fonts, tables, pictures, headers and footers are shown. Page breaks can differ a little.',
  ]),
  '/word-viewer': copy('Read DOCX, RTF and ODT documents in your browser.', [
    'Choose your document|DOCX, RTF and ODT files work.',
    'Read it on the page|No other software is needed.',
    'Close the page when done|The file stays as it was.',
  ], [
    'Three formats, one viewer|Open files from Word, WordPad, LibreOffice and similar programs.',
    'Read-only|You can look through a document without any risk of changing it.',
    'Have an old .doc file?|Open it with the DOC Viewer instead.',
  ], [
    'Which files can I open?|DOCX, RTF and ODT.',
    'Can I open old .doc files?|Not here. Use the DOC Viewer.',
    'Does viewing change my file?|No. It is only read.',
  ]),
  '/document-viewer': copy('Open almost any everyday file in one place: Word, PDF, Excel, CSV, text and images.', [
    'Choose a file|The viewer works out the format for you.',
    'Look through it|Documents, tables and pictures each get a view that suits them.',
    'Open another|Swap to the next file without leaving the page.',
  ], [
    'Nine kinds of file|DOCX, PDF, TXT, HTML, RTF, JPG, PNG, CSV and XLSX.',
    'Tables look like tables|Spreadsheets open as rows and columns, with every sheet of the workbook.',
    'View only|Use one of the editors when you need to change something.',
  ], [
    'Which formats can I open?|DOCX, PDF, TXT, HTML, RTF, JPG, PNG, CSV and XLSX.',
    'Can I edit files here?|No. This page is for reading.',
    'Can I see every sheet of a workbook?|Yes. The sheets are shown one below the other.',
  ]),
  '/doc-viewer': copy('Read an old Word .doc file without Microsoft Word.', [
    'Choose your DOC|Files from Word 97 to 2003 work.',
    'Read the text|The readable content appears on the page.',
    'Convert it if you need to|Use DOC to DOCX or DOC to PDF to keep a modern copy.',
  ], [
    'For Word 97 to 2003 files|Many phones and newer programs no longer open these files.',
    'Easy to read|Headings, lists, tables and links are shown. Pictures and exact layout are not.',
    'Macros never run|You can look at old files without running any code inside them.',
  ]),
  '/doc-editor': copy('Open an old .doc file, change the text and save it again.', [
    'Choose your DOC|Text, headings, lists and tables are read from the file.',
    'Edit the page|Change the words, make text bold, or add headings and lists.',
    'Download the file|It is saved as a .doc that Word can open.',
  ], [
    'Edit without old software|Change a Word 97 to 2003 document on any computer.',
    'About the saved file|The download is a Word-compatible .doc. It is not a copy of the old binary format.',
    'What is kept|Headings, lists, tables, links and text styles. Pictures, macros and complex layout are not. For long-term use, convert to DOCX.',
  ], [
    'Can I edit an old .doc file online?|Yes. The text is recovered so you can edit and download it.',
    'Are pictures and macros kept?|No. The editor keeps the text, headings, lists, tables and links.',
    'Should I use DOCX instead?|If you can, yes. DOC to DOCX gives you a modern file.',
  ]),
  '/doc-to-docx': copy('Turn an old Word .doc file into a modern DOCX you can edit.', [
    'Choose your DOC|Files from Word 97 to 2003 work.',
    'Let it convert|The text, headings, lists and tables are moved into a new document.',
    'Download the DOCX|Open it in Word, Google Docs or LibreOffice.',
  ], [
    'Bring old files up to date|DOCX opens in all current versions of Word and most other editors.',
    'Ready to edit|Headings, lists, tables, links and text styles go into a normal Word document.',
    'What is left behind|Pictures, macros, embedded objects and exact layout are not carried over.',
  ]),
  '/docx-to-doc': copy('Save a DOCX as a .doc file for people using older software.', [
    'Choose your DOCX|Pick the document you need to share.',
    'Let it convert|Text and common formatting are carried over.',
    'Download the DOC|Open it in Word to check it before sending.',
  ], [
    'For older systems|Some offices and upload forms still ask for a .doc file.',
    'How the file is made|The result is a Word-compatible document with a .doc ending. Word opens it, but very old programs may not.',
    'Keep the DOCX|It holds features that the older format cannot store.',
  ], [
    'Will Microsoft Word open the file?|Yes. Word may show a short format notice first.',
    'Is it a true Word 97 file?|No. It is a Word-compatible version saved with the .doc ending.',
    'Is my formatting kept?|Common formatting is. Complex layouts may be simplified.',
  ]),
  '/docx-to-txt': copy('Pull the plain text out of a Word document.', [
    'Choose your DOCX files|Add one, or up to 50 at a time.',
    'Let them convert|Fonts, pictures and layout are removed.',
    'Download the TXT|Each document gets its own text file.',
  ], [
    'Just the words|Useful for pasting into forms, code, translation software or a website.',
    'Convert a batch|Add up to 50 documents in one go.',
    'What is left out|Pictures, colors, tables as grids and page layout are removed. Only text remains.',
  ], [
    'Can I convert several documents at once?|Yes, up to 50 at a time.',
    'What happens to tables?|Their text is kept, but not the grid.',
    'Which programs open TXT files?|All of them. Notepad, TextEdit and every text editor can read them.',
  ]),
  '/txt-to-docx': copy('Turn a plain text file into a Word document you can format.', [
    'Choose your TXT files|Add one, or up to 50 at a time.',
    'Let them convert|Your lines become editable paragraphs.',
    'Download the DOCX|Open it in Word and add your styling.',
  ], [
    'From notes to a document|Start with rough notes and finish with headings, fonts and page numbers in Word.',
    'Convert a batch|Add up to 50 text files in one go.',
    'A plain starting point|Text files hold no fonts or colors, so the Word file starts simple.',
  ], [
    'Can I convert several files at once?|Yes, up to 50 at a time.',
    'Are my line breaks kept?|Yes. Lines and paragraphs carry over.',
    'Can I convert to PDF instead?|Yes. Use TXT to PDF.',
  ]),
  '/docx-to-rtf': copy('Save a Word document as RTF, which almost any word processor can open.', [
    'Choose your DOCX files|Add one, or up to 50 at a time.',
    'Let them convert|Text and common formatting are kept.',
    'Download the RTF|Open it in WordPad, TextEdit and many older programs.',
  ], [
    'Opens nearly anywhere|RTF is a good choice when you do not know what software the other person has.',
    'Keeps common formatting|Headings, bold, italic, underline, lists, tables, links and pictures carry over.',
    'What may be simplified|Headers and footers, table colors and advanced layout.',
  ], [
    'Why use RTF?|Nearly every word processor can open it, including WordPad and TextEdit.',
    'Can I convert several files at once?|Yes, up to 50 at a time.',
    'Can I turn it back into DOCX?|Yes. Use RTF to DOCX.',
  ]),
  '/rtf-to-docx': copy('Turn an RTF file into a Word document.', [
    'Choose your RTF files|Add one, or up to 50 at a time.',
    'Let them convert|Formatting such as bold, lists and tables is carried over.',
    'Download the DOCX|Open it in Word and keep working.',
  ], [
    'Move on from WordPad|Bring older RTF files into a format every modern editor uses.',
    'Convert a batch|Add up to 50 files in one go.',
    'What may be simplified|Unusual RTF codes and advanced page layout.',
  ], [
    'Is my formatting kept?|Bold, italic, underline, lists and simple tables are. Rare features may be simplified.',
    'Can I convert several files at once?|Yes, up to 50 at a time.',
    'Can I get a PDF instead?|Yes. Use RTF to PDF.',
  ]),
  '/docx-to-odt': copy('Turn a Word document into ODT for LibreOffice or OpenOffice.', [
    'Choose your DOCX files|Add one, or up to 50 at a time.',
    'Let them convert|Text and common formatting are kept.',
    'Download the ODT|Open it in LibreOffice Writer or OpenOffice.',
  ], [
    'For schools and public offices|Many of them ask for ODT because it is an open standard.',
    'Convert a batch|Add up to 50 documents in one go.',
    'What may be simplified|Advanced Word layout, tracked changes and special fields.',
  ], [
    'What opens ODT files?|LibreOffice, OpenOffice, Google Docs and recent versions of Word.',
    'Can I convert several files at once?|Yes, up to 50 at a time.',
    'Can I change it back to Word later?|Yes. Use ODT to DOCX.',
  ]),
  '/odt-to-docx': copy('Turn an ODT document into a Word file you can edit.', [
    'Choose your ODT files|Add one, or up to 50 at a time.',
    'Let them convert|Text, headings, lists and tables are kept.',
    'Download the DOCX|Open it in Microsoft Word or Google Docs.',
  ], [
    'Share with Word users|Send a DOCX when the other person does not use LibreOffice.',
    'Convert a batch|Add up to 50 documents in one go.',
    'What may be simplified|Frames, special styles and complex page layout.',
  ], [
    'Do I need LibreOffice?|No. The file is converted in your browser.',
    'Can I convert several files at once?|Yes, up to 50 at a time.',
    'Can I make a PDF instead?|Yes. Use ODT to PDF.',
  ]),
  '/html-to-docx': copy('Turn an HTML page into a Word document you can edit.', [
    'Choose your HTML files|Add one, or up to 50 at a time.',
    'Let them convert|Headings, lists, tables and links become Word content.',
    'Download the DOCX|Open it in Word and finish the layout.',
  ], [
    'From web page to document|Use it for help pages, exports and email templates you need to edit in Word.',
    'Structure is kept|Headings, paragraphs, lists, links and tables carry over.',
    'Design is simplified|Web layouts, menus and scripts do not translate to Word.',
  ], [
    'Can I convert a live website?|Save the page as an HTML file first, then choose that file.',
    'Can I convert several files at once?|Yes, up to 50 at a time.',
    'Will it look like the web page?|The text and structure will match. The web design will not.',
  ]),
  '/docx-to-markdown': copy('Turn a Word document into Markdown for a website, wiki or README.', [
    'Choose your DOCX|Pick the document you want to convert.',
    'Check the Markdown|A preview shows the converted text.',
    'Download the MD file|Use it in GitHub, Notion, Obsidian or your site.',
  ], [
    'Clean Markdown|Headings, bold and italic, lists, links, quotes and simple tables become standard Markdown.',
    'See it before you save|The result is shown on the page, so you can check it first.',
    'Layout is left behind|Markdown has no page design, so columns, colors and text boxes are dropped.',
  ], [
    'Can I convert Word to Markdown?|Yes. Choose a DOCX file and download the result as an MD file.',
    'Is all my formatting kept?|Structure is kept. Fonts, colors and page layout have no Markdown equivalent.',
    'Can I edit the Markdown?|Yes. Open the file in our Markdown Editor.',
  ]),
  '/markdown-to-docx': copy('Turn a Markdown file into a formatted Word document.', [
    'Choose your Markdown file|MD, MARKDOWN and TXT files work.',
    'Check the preview|See how headings, lists and tables will look.',
    'Download the DOCX|Open it in Word and share it.',
  ], [
    'Write in Markdown, share in Word|Keep your own workflow and still send colleagues a normal document.',
    'What is converted|Headings, paragraphs, bold and italic, lists, links, code, quotes and simple tables.',
    'Extras may be skipped|Special additions such as diagrams, footnotes or math are not supported.',
  ], [
    'Can I convert Markdown to Word?|Yes. Choose your file and download a DOCX.',
    'Which Markdown is supported?|Common Markdown: headings, lists, links, code, quotes and simple tables.',
    'Can I type Markdown instead?|Yes. Use the Markdown Editor, which also saves to DOCX.',
  ]),
  '/markdown-editor': copy('Write Markdown and see the result next to it as you type.', [
    'Type or open a file|Start fresh, or open an existing Markdown file.',
    'Watch the preview|The formatted version updates as you write.',
    'Save your work|Download it as Markdown or as a Word document.',
  ], [
    'Write and preview side by side|See mistakes in lists, links and tables straight away.',
    'Save as MD or DOCX|Keep the Markdown for your project and send others a Word file.',
    'Safe preview|Scripts and raw HTML in your text are shown as text and never run.',
  ]),
  '/odt-viewer': copy('Open and read an ODT document without LibreOffice.', [
    'Choose your ODT|It opens on this page.',
    'Read the document|Text, headings and lists are shown.',
    'Convert it if you need to|Use ODT to DOCX or ODT to PDF.',
  ], [
    'No LibreOffice needed|Read OpenDocument files on any computer.',
    'Safe to look|The view is read-only, so nothing in the file changes.',
    'Simple layout|Complex frames and styles may look plainer than in LibreOffice.',
  ]),
  '/odt-editor': copy('Edit an ODT document in your browser and save it as ODT.', [
    'Choose your ODT|The text opens in an editor on this page.',
    'Make your changes|Edit the words and common formatting.',
    'Download the ODT|Open it again in LibreOffice or OpenOffice.',
  ], [
    'Quick fixes without LibreOffice|Correct a name, date or paragraph from any computer.',
    'Saved as a real ODT|You get a new OpenDocument file, ready to open anywhere.',
    'Best for simple documents|Pictures, tracked changes and complex layout may not survive. Keep your original.',
  ]),
  '/rtf-viewer': copy('Open and read an RTF file in your browser.', [
    'Choose your RTF|It opens on this page.',
    'Read the document|Bold, italic and underlined text is shown.',
    'Convert it if you need to|Use RTF to DOCX or RTF to PDF.',
  ], [
    'No Word or WordPad needed|Read RTF files on a phone, tablet or Chromebook.',
    'Safe to look|The view is read-only and your file is not changed.',
    'You are told what is missing|If something in the file cannot be shown, a note appears.',
  ]),
  '/rtf-editor': copy('Edit an RTF file in your browser and save it again.', [
    'Choose your RTF|The text opens in an editor on this page.',
    'Make your changes|Edit words and use bold, italic or underline.',
    'Download the RTF|Your original file is left alone.',
  ], [
    'Edit on any device|Change an RTF without WordPad or Word.',
    'Common formatting|Bold, italic and underlined text stay in place.',
    'Best for text|Pictures and advanced layout may be left out. Keep your original.',
  ]),
  '/merge-word-documents': copy('Combine two or more Word documents into one file.', [
    'Choose your DOCX files|Select them in the order you want.',
    'Check the order|The list shows how they will be joined.',
    'Merge and download|Save one combined Word document.',
  ], [
    'Join chapters or reports|Bring work from several people into one document.',
    'In the order you choose|Documents are added one after another, from the top of the list down.',
    'What may change|Comments are left out. Pictures, tables, styles, headers, footers and page setup stay with each document.',
  ]),
  '/split-word-document': copy('Break a long Word document into separate files at its headings.', [
    'Choose your DOCX|Pick a document that uses heading styles.',
    'Choose where to split|At Heading 1, or down to Heading 2 or 3.',
    'Download the parts|Each section is its own Word file.',
  ], [
    'One file per chapter|Great for handing out parts of a manual, thesis or handbook.',
    'Uses your headings|A new file starts at every heading of the level you pick.',
    'No headings yet?|Apply Heading 1 to your section titles in Word first. Bold text alone is not enough.',
  ]),
  '/compare-word-documents': copy('Find out what changed between two versions of a Word document.', [
    'Choose two DOCX files|Pick the old version and the new one.',
    'Compare them|Paragraphs are checked one by one.',
    'Read the differences|Added, removed and changed text is listed side by side.',
  ], [
    'Check what was edited|See if someone changed a contract, policy or essay after you sent it.',
    'Before and after|Changed paragraphs show the old and the new wording together.',
    'Text only|Changes to fonts, spacing or pictures are not reported.',
  ], [
    'How does the comparison work?|The text of both files is compared paragraph by paragraph, and the differences are shown.',
    'Do I get a file with tracked changes?|No. The differences are shown on screen.',
    'Does it notice layout changes?|No. It looks at headings and paragraph text.',
  ]),
  '/compress-docx': copy('Make a Word document smaller for email or upload.', [
    'Choose your DOCX files|Add one, or up to 50 at a time.',
    'Let them compress|The document is repacked more tightly.',
    'Download the smaller file|It is still a normal Word document.',
  ], [
    'Still a normal Word file|Text, formatting and pictures stay as they were.',
    'Compress a batch|Add up to 50 documents in one go.',
    'How much you save depends on the file|If large photos make up most of the size, resize the photos in Word first.',
  ], [
    'Will I lose quality?|No. The file is repacked. Your content is not changed.',
    'Why is my file almost the same size?|DOCX files are already compressed. Some have very little left to remove.',
    'Can I compress several documents at once?|Yes, up to 50 at a time.',
  ]),
  '/repair-docx': copy('Try to rescue a Word document that will not open.', [
    'Choose the damaged DOCX|Add one, or up to 50 at a time.',
    'Start the repair|The document is checked and rebuilt.',
    'Download and check|Open the new copy and look it over.',
  ], [
    'When Word says the file is corrupt|Rebuilding the document can clear faults that stop Word from opening it.',
    'Your damaged file is kept|You get a new copy, so you can still try other options.',
    'Not every file can be saved|If part of the file is missing, that content cannot be brought back.',
  ], [
    'Can every DOCX be repaired?|No. Badly damaged files may not be recoverable.',
    'What else can I try?|In Word, choose Open and Repair, or look for an earlier version in OneDrive or your backups.',
    'Can it fix old .doc files?|No, only DOCX.',
  ]),
  '/remove-word-metadata': copy('Remove your name, company and other hidden details from a Word file before you share it.', [
    'Choose your DOCX files|Add one, or up to 50 at a time.',
    'Let them clean|Author, company, title, dates and custom properties are cleared.',
    'Download the clean copy|The text of your document stays the same.',
  ], [
    'What gets removed|Author, last editor, company, title, keywords and other stored properties.',
    'What is not touched|Comments, tracked changes and the text itself. Review those in Word before you share.',
    'Check it yourself|Open the cleaned file in Word Document Info to see what is left.',
  ], [
    'What is Word metadata?|Details saved inside the file, such as who wrote it, their company and when it was edited.',
    'Are comments and tracked changes removed?|No. Accept or delete those in Word first.',
    'Can I clean several files at once?|Yes, up to 50 at a time.',
  ]),
  '/word-document-info': copy('See who wrote a Word file, when it was edited and how long it is.', [
    'Choose your DOCX|The file is read on your device.',
    'Look at the details|See the author, dates, word count, headings, tables and more.',
    'Save a report|Download the details as a JSON file if you need them.',
  ], [
    'Hidden details|Author, title, subject, keywords, program, and created and modified dates.',
    'Document counts|Words, characters, paragraphs, headings, tables and images.',
    'Do not want to share these?|Clear them with Remove Word Metadata.',
  ]),
  '/extract-docx-images': copy('Save the pictures from a Word document as separate files.', [
    'Choose your DOCX|Every picture in the file is found.',
    'Look at the gallery|Pick out the images you need.',
    'Download the originals|Each one is saved exactly as it was stored.',
  ], [
    'Original files, not screenshots|You get the same image that was placed in the document.',
    'Preview first|Images appear in a gallery so you can find the right one.',
    'Common formats|PNG, JPG, GIF, WebP, BMP and TIFF.',
  ]),
  '/add-page-numbers-word': copy('Add page numbers to the footer of a Word document.', [
    'Choose your DOCX|Pick the document that needs numbers.',
    'Pick a side|Left, center or right.',
    'Download the new copy|Numbers update by themselves when you edit in Word.',
  ], [
    'Real Word page numbers|They update when you add or remove pages, just like numbers added in Word.',
    'Keeps your footer|If the document has a footer, the number is added to it.',
    'All sections|Each section of the document gets numbers.',
  ]),
  '/add-header-footer-word': copy('Add a header, a footer or both to a Word document.', [
    'Choose your DOCX|Pick the document to update.',
    'Write your text|Fill in the header, the footer or both, and choose the alignment.',
    'Download the new copy|The text appears at the top or bottom of each page.',
  ], [
    'Good for names and titles|Add a company name, document title, class or reference number to every page.',
    'Keeps what is there|If the document already has a header or footer, your text is added to it.',
    'Text only|Logos and pictures cannot be added here yet.',
  ]),
  '/add-watermark-word': copy('Add a diagonal watermark such as DRAFT to a Word document.', [
    'Choose your DOCX|Pick the document to mark.',
    'Write your watermark|DRAFT, CONFIDENTIAL and COPY are common choices.',
    'Download the marked copy|The watermark sits behind the text on the pages.',
  ], [
    'Light and diagonal|The mark sits behind your text, so the page stays readable.',
    'Shows on the pages|It is added the way Word does it, through the page header.',
    'Easy to take out later|In Word, choose Design, Watermark, Remove. Or keep your original.',
  ]),
  '/add-signature-to-word': copy('Add a picture of your signature to a Word document.', [
    'Choose your DOCX|Pick the document you need to sign.',
    'Add your signature image|Upload a PNG or JPG, then set its width and alignment.',
    'Download the signed copy|The signature is placed at the end of the document.',
  ], [
    'Sign without printing|Take a photo of your signature on white paper and use that.',
    'Placed at the end|The signature goes after the last paragraph. You can move it in Word.',
    'A visible signature|This is an image, not a certificate-based digital signature.',
  ], [
    'Can I sign a Word document online?|Yes. Upload a picture of your signature and download the signed copy.',
    'Where does the signature go?|At the end of the document. Open the file in Word to move it.',
    'Is it a digital signature?|No. It is a picture of your signature without a certificate behind it.',
  ]),
  '/protect-word-document': copy('Mark a Word document as read-only so people do not edit it by accident.', [
    'Choose your DOCX|Pick the document to protect.',
    'Apply the restriction|The file is set to read-only.',
    'Download the protected copy|Your original stays editable.',
  ], [
    'Stops accidental edits|Word opens the file as read-only.',
    'Not a password|Anyone can still open and read it, and the setting can be removed. For private files, make a PDF and use Protect PDF.',
    'Undo it any time|Unlock Word Document removes the restriction.',
  ], [
    'Does this put a password on my file?|No. It only restricts editing. To require a password, convert to PDF and use Protect PDF.',
    'Can someone remove the restriction?|Yes. It prevents accidents. It is not strong security.',
    'Is my original changed?|No. You download a protected copy.',
  ]),
  '/unlock-word-document': copy('Remove the editing restriction from a read-only Word document.', [
    'Choose your DOCX|Pick a file that opens but will not let you type.',
    'Remove the restriction|The read-only setting is taken out.',
    'Download the editable copy|Open it in Word and start typing.',
  ], [
    'For files that open but will not edit|Templates and forms are often shared this way.',
    'Not for password-locked files|If Word asks for a password before the file opens, this tool cannot help.',
    'Only unlock what you may edit|Make sure you have permission to change the document.',
  ], [
    'Can it unlock a file I cannot open?|No. It removes editing restrictions only, not passwords needed to open a file.',
    'Will my document change?|Only the restriction is removed. The content stays the same.',
    'Can I lock it again?|Yes, with Protect Word Document.',
  ]),
  '/redact-word-document': copy('Permanently black out names, numbers and other private text in a Word document.', [
    'Choose your DOCX|Pick the document with private details.',
    'List what to hide|Enter names, account numbers or phrases, one per line.',
    'Download and check|Search the new file to make sure nothing was missed.',
  ], [
    'The text is really gone|Matching words are replaced in the file itself, not just covered with a black box.',
    'Looks beyond the page|Headers, footers, footnotes and comments are checked too.',
    'Matches what you type|Add each spelling and variation. Text inside pictures is not found.',
  ]),
  '/word-to-jpg': copy('Save the pages of a Word document as JPG pictures.', [
    'Choose your DOCX|Pick the document you want as images.',
    'Set the quality|Choose the resolution and JPG quality.',
    'Download your JPGs|Several pages arrive together in a ZIP.',
  ], [
    'One picture per page|Share a page in a chat, a post or a slide.',
    'Smaller or sharper|Lower quality gives small files. Very high suits printing.',
    'JPG or PNG?|JPG files are smaller. Use Word to PNG for the crispest text.',
  ]),
  '/word-to-png': copy('Save the pages of a Word document as crisp PNG images.', [
    'Choose your DOCX|Pick the document you want as images.',
    'Set the resolution|Standard, high or very high.',
    'Download your PNGs|Several pages arrive together in a ZIP.',
  ], [
    'Sharp text|PNG does not blur letters, so small print stays readable.',
    'Pick the size|Standard suits screens. Higher settings suit printing.',
    'Large files?|Word to JPG makes smaller pictures.',
  ]),
  '/image-to-word': copy('Turn a photo of a page into Word text you can edit.', [
    'Choose your image|JPG and PNG files work.',
    'Read the text|English text recognition finds the words.',
    'Download the DOCX|Check the text, then edit it in Word.',
  ], [
    'Skip the retyping|Get the words out of a letter, book page or handout in a few seconds.',
    'See how sure it is|A confidence score shows how clearly the image was read.',
    'For the best result|Use a sharp, straight photo in good light. Layout and pictures are not copied.',
  ]),
  '/jpg-to-word': copy('Turn the text in a JPG photo into a Word document.', [
    'Choose your JPG|A clear photo of printed text works best.',
    'Convert to Word|The words are read and placed in a document.',
    'Download or copy|Save the DOCX, or copy the plain text.',
  ], [
    'From phone photo to document|Snap a page, open this tool and keep editing in Word.',
    'Real, editable text|You get typed words, not the photo pasted into Word.',
    'Handwriting is hard|Printed text reads well. Handwriting often needs correcting.',
  ]),
  '/png-to-word': copy('Turn a screenshot or PNG image into Word text you can edit.', [
    'Choose your PNG|Screenshots and saved images work.',
    'Convert to Word|The words are read and placed in a document.',
    'Download DOCX or TXT|Pick Word for editing or plain text for quick use.',
  ], [
    'Made for screenshots|Text on a screen is sharp, so it usually reads very well.',
    'Two ways to save|Word for documents, or TXT when you only need the words.',
    'Zoom in first|Take the screenshot at a larger size when the text is tiny.',
  ]),
  '/scan-to-word': copy('Turn a scanned PDF or photo into a Word document you can edit.', [
    'Choose your scan|PDF, JPG and PNG files work.',
    'Read the text|Every page goes through text recognition.',
    'Download the DOCX|Check the text against the scan, then edit.',
  ], [
    'Works with PDFs and photos|Use the same tool for a scanner file or a phone picture.',
    'Check before you rely on it|The recognized text and a confidence score are shown, so you can spot mistakes.',
    'Text, not layout|Columns, stamps and pictures are not rebuilt in the Word file.',
  ]),
  '/document-converter': copy('Convert Word, PDF, Excel, CSV, HTML and image files on one page.', [
    'Choose your file|The format is detected for you.',
    'Pick the new format|Only conversions that work are listed.',
    'Download the result|Several images arrive together in a ZIP.',
  ], [
    'Many formats, one page|Use it for DOCX, PDF, JPG, PNG, HTML, XLSX and CSV files.',
    'What you can make|Turn documents, sheets and images into PDF, or a PDF into Word or JPG.',
    'More settings elsewhere|The page for each conversion has extra options such as page size, quality and page range.',
  ]),
  '/docx-to-html': copy('Turn a Word document into clean HTML for a website or email.', [
    'Choose your DOCX files|Add one, or up to 50 at a time.',
    'Let them convert|Headings, lists, links and tables become HTML.',
    'Download the HTML|Open it in a browser or paste the code into your site.',
  ], [
    'Tidy code|You get simple HTML tags without the extra code Word adds when it saves a web page.',
    'Takes on your site design|Fonts, colors and margins are left out, so your own styles apply.',
    'What may be simplified|Text boxes, columns, headers and footers do not carry over.',
  ], [
    'Can I paste the result into WordPress?|Yes. Open the HTML file, copy the code and paste it into a Custom HTML block.',
    'Are pictures included?|Pictures in the document are stored inside the HTML file.',
    'Can I convert several files at once?|Yes, up to 50 at a time.',
  ]),
  '/word-online': copy('Write, edit and download Word documents in your browser, with no account and nothing to install.', [
    'Start or open a document|Type on the blank page, pick a template, or open a DOCX, HTML or TXT file.',
    'Write and format|Use styles, fonts, lists, tables, pictures, links and page breaks.',
    'Save your copy|Download a DOCX, or print the page to PDF.',
  ], [
    'It works like the Word you know|The menus and toolbar follow the same layout, so there is little to learn.',
    'Your draft is kept|Work is saved in this browser as you type. Download anything you want to keep for good.',
    'Files up to 20 MB|Larger documents, macros and tracked changes are better handled in Microsoft Word.',
    'You see real pages|The document is laid out on A4 pages, so you can judge its length as you write.',
  ], [
    'Is this Microsoft Word?|No. It is a separate, free editor from Doc321 that opens and saves the same DOCX files.',
    'Is it really free?|Yes. There is no trial, no account and no daily limit.',
    'Can I open a file I made in Word?|Yes. Choose File, then Open, and pick your DOCX. Very complex layouts may look a little different.',
    'Are my documents uploaded?|No. They are opened and saved inside your browser.',
    'Can two people edit at once?|No. Send a copy to the other person and use Compare Word Documents to see what changed.',
  ]),
  '/create-word-document': copy('Start a new Word document in your browser and download it as DOCX.', [
    'Start with a clean page|Click the page and type, or choose a template from the menu.',
    'Shape the document|Add headings, lists, tables and pictures from the toolbar.',
    'Download it|Save a DOCX that opens in Word, Google Docs and LibreOffice.',
  ], [
    'Use heading styles|Headings give your document a clear outline, and other tools can split or navigate by them.',
    'Need a ready-made layout?|The resume, invoice, letter and proposal makers fill in the structure for you.',
    'Come back later|Your draft waits in this browser until you clear its data.',
  ], [
    'Can I make a Word document without Word?|Yes. Write it here and download a DOCX file.',
    'Can I save it as a PDF as well?|Yes. Use Print and choose Save as PDF, or put the finished DOCX through Word to PDF.',
    'Will it open on a phone?|Yes. Word, Google Docs and most phone viewers open DOCX files.',
  ]),
  '/docx-editor': copy('Open a Word document, edit it in your browser and download it as DOCX.', [
    'Open your DOCX|Choose a file, or start with a blank page.',
    'Make your changes|Edit text, styles, lists, tables, pictures and links.',
    'Download the DOCX|Save a new copy to your device.',
  ], [
    'Familiar tools|Fonts, headings, lists, tables, images and links are in the toolbar.',
    'Saves as you go|A draft is kept in this browser, so a refresh does not lose your work.',
    'Your formatting stays|Fonts, colors, headings, numbered lists, tables and pictures are kept when you open and save. Text boxes, charts and tracked changes are not.',
  ], [
    'Can I edit a DOCX without Microsoft Word?|Yes. Open the file here, make your changes and download it.',
    'Do I need an account?|No.',
    'Where is my draft kept?|In this browser on this device. Clearing your browser data removes it.',
  ]),
};
