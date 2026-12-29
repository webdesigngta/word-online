import { copy, type ToolContent } from './types';

export const moreContent: Record<string, ToolContent> = {
  '/csv-editor': copy('Open a CSV file as a table, change it and save it again.', [
    'Choose your CSV|Rows and columns appear in a grid.',
    'Edit the cells|Change values, or add rows and columns.',
    'Download CSV or XLSX|Pick the format the next program needs.',
  ], [
    'Safer than a text editor|You edit cells, so you will not break the commas and quotes by accident.',
    'Keeps leading zeros in view|You see the values stored in the file, not what a spreadsheet program thinks they mean.',
    'Save as Excel too|Download an XLSX file when you want to add formulas or formatting.',
  ]),
  '/csv-viewer': copy('Look inside a CSV file as a clean table.', [
    'Choose your CSV|It opens as rows and columns.',
    'Scroll through the data|Check headings and values.',
    'Open the editor if needed|Use the CSV Editor to change anything.',
  ], [
    'No Excel needed|Check an export quickly on any computer.',
    'Nothing changes|The view is read-only, so your file is safe.',
    'Large files|Up to 1,000 rows and 100 columns are shown.',
  ]),
  '/csv-to-xlsx': copy('Turn a CSV file into an Excel workbook.', [
    'Choose your CSV|Pick the file you exported.',
    'Check the table|Make sure the columns look right.',
    'Download the XLSX|Open it in Excel, Google Sheets or Numbers.',
  ], [
    'Opens cleanly in Excel|Columns are already separated, so there is no import step.',
    'One sheet|All rows go into a single worksheet.',
    'Add the rest in Excel|CSV files hold only values, so formulas, colors and charts are up to you.',
  ], [
    'Can I open a CSV in Excel without converting it?|Yes, but Excel sometimes puts everything in one column. An XLSX file avoids that.',
    'Is formatting included?|A CSV has no formatting, so the workbook starts plain.',
    'Can I go back to CSV?|Yes. Use XLSX to CSV.',
  ]),
  '/xlsx-to-csv': copy('Save an Excel sheet as a CSV file.', [
    'Choose your XLSX|Every sheet in the workbook is read.',
    'Check the table|Pick the sheet you want if there are several.',
    'Download the CSV|Import it into your shop, CRM or database.',
  ], [
    'Ready to import|Most apps and online services accept CSV.',
    'Any sheet|If the workbook has several sheets, choose which one to save. Each CSV file holds one sheet.',
    'Values only|Colors, formulas and charts are not part of a CSV file.',
  ]),
  '/xlsx-to-html': copy('Turn an Excel sheet into an HTML table for a web page.', [
    'Choose your XLSX|Every sheet in the workbook is read.',
    'Check the table|Make sure the values look right.',
    'Download the HTML|Open it in a browser or copy the table into your site.',
  ], [
    'Ready for a web page|You get a plain, tidy table that takes on the style of your site.',
    'Safe text|Special characters in your cells are handled, so they cannot break the page.',
    'Values only|Colors, formulas and charts are left out. Choose a sheet to save it on its own.',
  ]),
  '/xlsx-viewer': copy('Open an Excel file and read it without Excel.', [
    'Choose your XLSX|Your workbook opens as a table, with a button for each sheet.',
    'Scroll through the data|Move across rows and columns.',
    'Open the editor if needed|Use the XLSX Editor to change values.',
  ], [
    'No Excel needed|Check a price list or report on any device.',
    'Nothing changes|The view is read-only.',
    'What is shown|Values from every sheet, up to 1,000 rows and 100 columns at a time. Charts are not shown.',
  ]),
  '/xls-viewer': copy('Open an old Excel .xls file without Excel.', [
    'Choose your XLS|Files from Excel 97 to 2003 work.',
    'Scroll through the data|It opens as a table, with a button for each sheet.',
    'Close the page when done|The file is not changed.',
  ], [
    'For older workbooks|Read .xls files that newer apps and phones may refuse to open.',
    'Macros never run|Code inside old workbooks is ignored.',
    'What is shown|Values from every sheet. Charts and colors are left out.',
  ]),
  '/xlsx-editor': copy('Change values in an Excel file and save it, without Excel.', [
    'Choose your XLSX|It opens in a grid, with a button for each sheet.',
    'Edit the cells|Change values, or add rows and columns.',
    'Download XLSX or CSV|You get a copy of your file with your changes in it.',
  ], [
    'For quick corrections|Fix a price, name or date when Excel is not at hand.',
    'The rest stays the same|Only the cells you change are updated. Formulas, colors, charts and other sheets stay as they are.',
    'Sums are worked out again|Excel updates your formulas when it opens the file. The grid here shows their last results.',
  ]),
  '/spreadsheet-online': copy('Start a simple spreadsheet in your browser and save it as Excel or CSV.', [
    'Type into the grid|Start blank, or open a CSV or XLSX file.',
    'Add rows and columns|Grow the table as you need.',
    'Download your sheet|Save it as XLSX or CSV.',
  ], [
    'Start straight away|The grid is ready when the page opens.',
    'Good for simple lists|Budgets, contacts, stock lists and class rosters.',
    'No formulas yet|This is for entering and editing values. Open the file in Excel or Google Sheets for sums and charts.',
  ]),
  '/image-to-excel': copy('Turn a photo or screenshot of a table into an Excel file.', [
    'Add your image|Choose a JPG, PNG or WEBP file, or paste a screenshot with Ctrl+V.',
    'Check the cells|Fix any misread values in the grid.',
    'Download XLSX or CSV|Save the table and keep working on it.',
  ]),
  '/presentation-maker': copy('Turn an outline into PowerPoint slides.', [
    'Write your outline|The first line of each block is the slide title. The lines below it become bullet points.',
    'Check the slides|A preview shows every slide as you type.',
    'Download the PPTX|Open it in PowerPoint and add your design.',
  ], [
    'From outline to slides|Get the words right first, then worry about the look.',
    'You write it|The tool lays out your text. It does not invent content.',
    'A clean starting point|Slides have a title and bullets. Add pictures and a theme in PowerPoint.',
  ]),
  '/powerpoint-online': copy('Make simple PowerPoint slides in your browser.', [
    'Add your slides|Give each one a title and bullet points.',
    'Check the preview|See the slides as you build them.',
    'Download the PPTX|Open it in PowerPoint, Keynote or Google Slides.',
  ], [
    'No PowerPoint needed|Build a short deck on any computer.',
    'Focused on the words|Each slide has a title and bullet points.',
    'Finish it anywhere|Add pictures, themes and animations later in PowerPoint.',
  ], [
    'Can I make PowerPoint slides online?|Yes. Add titles and bullets, check the preview and download a PPTX.',
    'Can I open an existing presentation?|Not here. Use the PPTX Editor to change the text of an existing file.',
    'Can I add animations or charts?|No. Add those in PowerPoint after you download the file.',
  ]),
  '/pptx-viewer': copy('Open and look through a PowerPoint file without PowerPoint.', [
    'Choose your PPTX|The slides open on this page.',
    'Read slide by slide|Every slide is shown with its text, pictures, tables and colors.',
    'Close the page when done|The file is not changed.',
  ], [
    'Read the content quickly|See what a presentation says on any computer.',
    'See the real slides|Pictures, tables, shapes and backgrounds are shown. Animations do not play, and charts may be missing.',
    'Nothing changes|The view is read-only.',
  ]),
  '/ppt-viewer': copy('Read the text of an old PowerPoint .ppt file.', [
    'Choose your PPT|Files from PowerPoint 97 to 2003 work, and so does PPTX.',
    'Read slide by slide|The text that can be recovered is shown.',
    'Save it as a PDF if you like|Use PowerPoint to PDF to keep a copy.',
  ], [
    'For older presentations|Get to the text when newer apps will not open the file.',
    'Text view for .ppt files|Each slide is shown as plain text. PPTX files show their full design.',
    'Macros never run|Code inside old files is ignored.',
  ]),
  '/pptx-editor': copy('Change the text on PowerPoint slides without PowerPoint.', [
    'Choose your PPTX|Titles and text are read from each slide.',
    'Edit the words|Change titles and bullet points.',
    'Download the new PPTX|It is your own file with the new words in it.',
  ], [
    'For text changes|Update names, dates and bullet points from any computer.',
    'Your design stays|Only the words change. Pictures, charts, themes and animations stay as they are in your file.',
    'See it as you go|Each slide is shown next to its text, and the picture updates when you save.',
  ], [
    'Can I edit a PPTX online?|Yes, the text of it. Titles, bullet points and words in tables can be changed and saved.',
    'Will my design be kept?|Yes. The file you download is your own presentation with the words changed.',
    'Can I start a new presentation?|Yes. Use PowerPoint Online or the Presentation Maker.',
  ]),
  '/word-count': copy('Count the words in your text or Word document as you type.', [
    'Paste your text|Or open a DOCX file.',
    'See the counts|Words, characters, sentences, paragraphs and reading time.',
    'Keep editing|The numbers update as you type.',
  ], [
    'For essays and applications|Check that you are inside the limit before you submit.',
    'Reading time|Worked out at about 200 words a minute.',
    'More for Word files|A DOCX also shows how many headings, tables and images it has.',
  ]),
  '/character-count': copy('Count characters with and without spaces as you type.', [
    'Type or paste your text|The count starts right away.',
    'See the totals|Characters, words, lines and paragraphs.',
    'Trim to fit|Edit in the box until you reach your limit.',
  ], [
    'For strict limits|Useful for page titles, ads, text messages and online forms.',
    'With and without spaces|Both numbers are shown, because forms count in different ways.',
    'Private|Your text stays in the page.',
  ]),
  '/change-text-case': copy('Switch text between UPPERCASE, lowercase, Title Case and Sentence case.', [
    'Paste your text|It can be any length.',
    'Pick a case|Upper, lower, title or sentence.',
    'Copy the result|Paste it back where you need it.',
  ], [
    'Fix caps lock mistakes|Turn a paragraph typed in capitals into normal sentences with one click.',
    'Tidy headings|Title case makes a list of headings match.',
    'Check names|Sentence case lowers every other letter, so look over names and abbreviations.',
  ]),
  '/find-and-replace': copy('Replace a word or phrase everywhere in your text.', [
    'Paste your text|It can be any length.',
    'Enter what to find and replace|The number of matches is shown.',
    'Replace and copy|Change the first match or all of them.',
  ], [
    'Exact matches|Capital letters count, so "Word" and "word" are treated as different.',
    'See the count first|Check how many matches there are before you replace them.',
    'Delete a word|Leave the replacement empty to remove every match.',
  ]),
  '/remove-duplicate-lines': copy('Delete repeated lines from a list and keep the first of each.', [
    'Paste your list|One item per line.',
    'Remove the duplicates|The first copy of each line stays where it is.',
    'Copy the clean list|The order does not change.',
  ], [
    'Clean up lists|Good for emails, keywords, product codes and names.',
    'Order is kept|Only the repeats are removed.',
    'Exact matches|Lines that differ in capitals or spaces are kept as separate lines.',
  ]),
  '/remove-formatting': copy('Strip fonts, colors and links from text and keep only the words.', [
    'Paste your text|Formatting is dropped as you paste.',
    'Check the result|You see plain text only.',
    'Copy or download it|Save it as a TXT file if you like.',
  ], [
    'Paste without the mess|Move text from a website or email into your document without odd fonts and backgrounds.',
    'Words stay the same|Only the styling goes.',
    'Link addresses are removed|The link text stays, but the web address behind it does not.',
  ]),
  '/sort-text': copy('Put a list in alphabetical order, A to Z or Z to A.', [
    'Paste your list|One item per line.',
    'Pick an order|A to Z or Z to A.',
    'Copy the sorted list|Paste it back where you need it.',
  ], [
    'Any list|Names, references, keywords and shopping lists.',
    'Numbers in the right order|Item 2 comes before item 10.',
    'Then remove repeats|Remove Duplicate Lines clears any copies.',
  ]),
  '/spell-checker': copy('Find common English spelling mistakes and fix them with one click.', [
    'Paste or type your text|The check runs as you go.',
    'Look at the suggestions|Common mistakes are listed with a correction.',
    'Fix and save|Apply the fixes, then download your text.',
  ], [
    'Common mistakes|Catches errors such as "recieve" and "definately".',
    'Works with your browser|Your browser underlines other unknown words, so both checks help you.',
    'Read it once more|A real word in the wrong place, such as "form" for "from", will not be caught.',
  ]),
  '/grammar-checker': copy('Catch repeated words, spacing, punctuation and a/an mistakes in your text.', [
    'Paste or type your text|The check runs in your browser.',
    'Look at the suggestions|Each one explains what to change.',
    'Fix and save|Apply them one by one or all at once.',
  ], [
    'What it finds|Repeated words, double spaces, missing capitals, punctuation slips and mix-ups between a and an.',
    'Nothing is rewritten|It fixes small errors and leaves your style alone.',
    'What it misses|Tone, tense and complex grammar need a human reader.',
  ], [
    'Does it use AI?|No. It follows fixed rules for common mistakes.',
    'Will it find every mistake?|No. Read your text through once more before you send it.',
    'Is my text saved?|No. It is checked in your browser.',
  ]),
  '/speech-to-text-document': copy('Speak and watch your words appear as text.', [
    'Allow the microphone|Your browser asks the first time.',
    'Start talking|Your words appear in the box.',
    'Edit and save|Fix any mistakes, then copy the text or download it.',
  ], [
    'Faster than typing|Dictate notes, letters and first drafts.',
    'Works in some browsers|Chrome and Edge support it. Other browsers may not.',
    'How your voice is handled|Your browser turns speech into text and may use its own online service. Doc321 does not receive the audio.',
  ]),
  '/text-to-speech-document': copy('Listen to your text read aloud.', [
    'Paste your text|Any document or article will do.',
    'Set the speed|From half speed to double speed.',
    'Listen|Pause, continue or stop whenever you like.',
  ], [
    'Catch mistakes by ear|Hearing your own writing makes missing words easy to notice.',
    'Uses your device voices|The voices and languages depend on your browser and system.',
    'Plays only|It does not save an audio file.',
  ]),
  '/resume-maker': copy('Fill in a form and get a clean, professional resume in Word or PDF.', [
    'Enter your details|Contact details, summary, skills, experience and education.',
    'Check the preview|Your resume takes shape as you type.',
    'Download it|Save as DOCX to keep editing, or PDF to apply.',
  ], [
    'A simple layout recruiters can scan|Clear headings and one column, with no graphics to confuse application systems.',
    'Lead with results|Start each point with what you did and what changed, such as "Cut delivery time by two days".',
    'Keep the Word copy|Change the summary and skills for each job, then save a new PDF.',
  ], [
    'Which format should I send?|PDF keeps its layout. Send DOCX if the employer asks for it.',
    'Does it write my resume for me?|No. You write the content, and the tool lays it out.',
    'Is my information saved online?|No. What you type stays in your browser, so download your resume before you close the page.',
  ]),
  '/cover-letter-maker': copy('Write a cover letter for a job and download it in Word or PDF.', [
    'Enter the job details|Your name, the company, the role and the hiring manager.',
    'Write three short parts|An opening, why you fit, and a closing.',
    'Download it|Save as DOCX, PDF or TXT.',
  ], [
    'Set out like a proper letter|Date, greeting, paragraphs and sign-off are placed for you.',
    'Keep it to one page|Pick one or two achievements that match the job ad.',
    'Pasting into an online form?|Download the TXT version for clean text.',
  ], [
    'How long should a cover letter be?|About three or four short paragraphs on one page.',
    'What if I do not know the name of the hiring manager?|Use "Hiring Manager".',
    'Does it write the letter for me?|No. You write the words, and the tool lays them out.',
  ]),
  '/write-letter-online': copy('Write a formal or personal letter and download it ready to print.', [
    'Add the names and addresses|Yours and those of the person you are writing to.',
    'Write your letter|Add a subject, greeting, message and closing.',
    'Download it|Save as DOCX or PDF, then print and sign.',
  ], [
    'The right layout|Sender, date, recipient and subject go where people expect them.',
    'For many occasions|Complaints, requests, resignations, references and thank-you letters.',
    'Edit it later|Open the Word version and change anything you like.',
  ], [
    'How do I end a formal letter?|Use "Yours sincerely" when you know the name, and "Yours faithfully" when you do not. "Sincerely" is common in North America.',
    'Can I print it?|Yes. Download the PDF and print it.',
    'Is my letter saved online?|No. It stays in your browser, so download it before you leave.',
  ]),
  '/invoice-maker': copy('Make an invoice with tax and totals worked out for you.', [
    'Enter your details|Your business, your customer, the invoice number and the dates.',
    'List the items|One per line, with description, quantity and rate. The totals are added up for you.',
    'Download it|Save as PDF to send, or DOCX to edit.',
  ], [
    'Totals worked out for you|Enter quantities, rates and a tax percentage. Subtotal, tax and total are filled in.',
    'Any currency|Type the symbol you use.',
    'Get paid sooner|Add a due date and how to pay in the notes.',
  ], [
    'What should an invoice include?|Your details, the customer, an invoice number, dates, the items, tax and the total. Rules differ by country, so check what yours requires.',
    'Can I add a tax rate?|Yes. Enter a percentage and the tax is added to the total.',
    'Are my invoices stored?|No. Download each invoice and keep your own copy.',
  ]),
  '/agenda-maker': copy('Plan a meeting with topics, times and owners, and share the agenda.', [
    'Add the meeting details|Title, date, place, facilitator and who is coming.',
    'List the topics|One per line, with a time and an owner.',
    'Download it|Save as DOCX or PDF and send it around.',
  ], [
    'Keep meetings on time|A time and an owner for each topic shows people when they are up.',
    'Say why you are meeting|The objectives section tells people what should be decided.',
    'Afterwards|Write up the results with the Meeting Minutes Maker.',
  ], [
    'When should I send an agenda?|A day or two ahead gives people time to prepare.',
    'What should it include?|The goal, date and place, attendees, and topics with times and owners.',
    'Can I edit it later?|Yes. Download the Word version.',
  ]),
  '/meeting-minutes-maker': copy('Turn meeting notes into clear minutes with decisions and actions.', [
    'Add the meeting details|Title, date, place and who attended.',
    'Write up the notes|Add a summary, the discussion and the decisions.',
    'List the actions and download|Give each action an owner and a due date, then save as DOCX or PDF.',
  ], [
    'Decisions stand out|They have their own section, so nobody has to dig for them.',
    'Clear next steps|Each action has an owner and a due date.',
    'Record, do not transcribe|Note what was decided and why. Leave out who said what.',
  ], [
    'What should meeting minutes include?|Date, attendees, main points, decisions and actions with owners.',
    'How soon should I send them?|The same day or the next, while people remember.',
    'Can I edit them later?|Yes. Download the Word version.',
  ]),
  '/checklist-maker': copy('Turn a list into a neat checklist you can print.', [
    'Name your checklist|Add a short note about what it is for.',
    'Type the items|One per line.',
    'Download it|Print the PDF or keep the Word version to edit.',
  ], [
    'Boxes to tick|Every line gets its own checkbox.',
    'Use it again|Good for packing, cleaning, moving, events and staff training.',
    'Short items work best|Start each one with a verb, such as "Call the venue".',
  ], [
    'Can I print the checklist?|Yes. Download the PDF and print it.',
    'Can I change it later?|Yes. The Word version can be edited.',
    'Can I tick items on screen?|The download is made for printing or editing. It is not an interactive to-do app.',
  ]),
  '/proposal-maker': copy('Write a business proposal with scope, timeline and price.', [
    'Say who it is for|Add the title, the client and your name.',
    'Fill in the sections|Summary, scope, deliverables, timeline, pricing and terms.',
    'Download it|Send the PDF, or keep editing in Word.',
  ], [
    'Every section clients look for|What you will do, when, for how much and on what terms.',
    'Start with their problem|Use the summary to show you understand what the client needs.',
    'Avoid surprises|List what is not included in the scope, so there are no arguments later.',
  ], [
    'How long should a proposal be?|As short as it can be while covering scope, timing and price. Two to four pages suits most small projects.',
    'Is it a contract?|Not by itself. Ask a professional if you need a binding agreement.',
    'Can I add my logo?|Yes. Download the Word version and add it there.',
  ]),
  '/business-plan-maker': copy('Write a business plan section by section and download it.', [
    'Start with the basics|Business name, author and date.',
    'Fill in the sections|Market, products, marketing, operations, team, finances and milestones.',
    'Download it|Save as DOCX, PDF or TXT.',
  ], [
    'The sections lenders expect|An executive summary, market analysis, financial plan and more, already in order.',
    'Write the summary last|It is easier once the other sections are done.',
    'Add your numbers in Word|Open the DOCX to add tables, charts and forecasts.',
  ], [
    'What goes in a business plan?|What you sell, who buys it, how you will reach them, who runs it and the money behind it.',
    'Does it write the plan for me?|No. It gives you the structure, and you fill it in.',
    'Is my plan private?|Yes. What you type stays in your browser.',
  ]),
  '/memo-maker': copy('Write a clear office memo and download it in Word or PDF.', [
    'Fill in the heading|To, from, date and subject.',
    'Write the memo|Start with a short summary, then the details.',
    'Add the action and download|Say what people need to do and by when.',
  ], [
    'The point comes first|A summary at the top tells busy readers what matters.',
    'A clear request|The action section says what should happen next.',
    'Ready to share|Send a PDF, or paste the TXT version into an email.',
  ], [
    'What is a memo for?|Sharing a decision, update or request inside an organization.',
    'How long should it be?|One page is usually enough.',
    'Can I edit it later?|Yes. Download the Word version.',
  ]),
  '/online-notepad': copy('Write notes in your browser. They save by themselves as you type.', [
    'Start typing|Or open a text, Markdown or HTML file.',
    'Format if you like|Add headings, lists, links, pictures and tables.',
    'Copy or download|Save your note as TXT, HTML or PDF.',
  ], [
    'Your note is still there later|It is saved in this browser, so you can close the tab and come back.',
    'Only on this device|Notes are not sent to us or synced to your other devices. Download anything you want to keep.',
    'Talk instead of type|In browsers that support it, the microphone button turns speech into text.',
  ], [
    'Does the notepad save my notes?|Yes, in this browser as you type.',
    'Can I open my notes on another device?|Not automatically. Download the note and open it there.',
    'What happens if I clear my browser data?|The note is deleted. Download important notes first.',
  ]),
};
