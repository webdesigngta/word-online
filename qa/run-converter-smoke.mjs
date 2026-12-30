// Runs real files through the file converters in a browser and checks what comes out.
// Usage: serve the built site, then run: node qa/run-converter-smoke.mjs [base URL]
import { readFile } from 'node:fs/promises';
import { Document, Packer, Paragraph } from 'docx';
import JSZip from 'jszip';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { chromium } from 'playwright';
import UTIF from 'utif2';

const base = (process.argv[2] || 'http://127.0.0.1:4173').replace(/\/$/, '');
const PHRASE = 'Converter check';

async function samplePdf(lines) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  lines.forEach((line, index) => page.drawText(line, { x: 60, y: 760 - index * 14, size: 11, font }));
  return Buffer.from(await pdf.save());
}

const wrapped = [
  `${PHRASE} paragraph that is long enough to wrap onto a second line of the`,
  'page, which the Word file should hold as one paragraph.',
];
const docx = await Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph(PHRASE)] }] }));
const text = (name, mimeType, value) => ({ name, mimeType, buffer: Buffer.from(value) });
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const word = { name: 'sample.docx', mimeType: DOCX, buffer: docx };
const pdf = { name: 'sample.pdf', mimeType: 'application/pdf', buffer: await samplePdf(wrapped) };
const pdf2 = { name: 'second.pdf', mimeType: 'application/pdf', buffer: await samplePdf(['Second file']) };
const rtf = `{\\rtf1\\ansi{\\fonttbl{\\f0 Hidden Font;}}\\f0 ${PHRASE}\\par}`;

const notebook = JSON.stringify({ nbformat: 4, nbformat_minor: 5, metadata: {}, cells: [{ cell_type: 'markdown', metadata: {}, source: [`# ${PHRASE}\n`, 'Formula $x^2$'] }] });
const eml = `From: Ana <ana@example.com>\r\nTo: sam@example.com\r\nSubject: ${PHRASE}\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nHello`;
const tiff = { name: 'sample.tiff', mimeType: 'image/tiff', buffer: Buffer.from(UTIF.encodeImage(new Uint8Array(200 * 200 * 4).map((_, index) => (index % 4 === 3 ? 255 : 20)), 200, 200)) };

const cases = [
  { route: 'tiff-to-pdf', files: [tiff], button: 'Convert to PDF', check: 'pdf' },
  { route: 'eml-to-pdf', files: [text('sample.eml', 'message/rfc822', eml)], button: 'Convert to PDF', check: 'pdf' },
  { route: 'ipynb-to-pdf', files: [text('sample.ipynb', 'application/json', notebook)], button: 'Convert to PDF', check: 'pdf' },
  { route: 'pdf-to-text', files: [pdf], check: 'text' },
  { route: 'word-to-pdf', files: [word], check: 'pdf' },
  { route: 'txt-to-pdf', files: [text('sample.txt', 'text/plain', PHRASE)], button: 'Convert TXT to PDF', check: 'pdf' },
  { route: 'rtf-to-pdf', files: [text('sample.rtf', 'application/rtf', rtf)], button: 'Convert RTF to PDF', check: 'pdf' },
  { route: 'html-to-pdf', files: [text('sample.html', 'text/html', `<p>${PHRASE}</p>`)], button: 'Convert to PDF', check: 'pdf' },
  { route: 'csv-to-pdf', files: [text('sample.csv', 'text/csv', `Name,Note\nA,${PHRASE}`)], button: 'Convert to PDF', check: 'pdf' },
  { route: 'word-to-png', files: [word], button: 'Convert to PNG', check: 'image' },
  { route: 'merge-pdf', files: [pdf, pdf2], button: 'Merge PDFs', check: 'merge' },
  { route: 'pdf-to-word', files: [pdf], button: 'Convert to Word', check: 'docx' },
  { route: 'pdf-to-pdfa', files: [pdf], button: 'Create PDF/A-2B', check: 'pdfa' },
];

/** A PDF whose page is only a picture, like the output of a scanner. */
async function scannedPdf(browser) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 300 } });
  await page.setContent(`<p style="font:60px Arial;margin:80px">${PHRASE}</p>`);
  const image = await page.screenshot();
  await page.close();
  const scan = await PDFDocument.create();
  scan.addPage([500, 150]).drawImage(await scan.embedPng(image), { x: 0, y: 0, width: 500, height: 150 });
  return { name: 'scan.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await scan.save()) };
}

/** Opens the PDF with the site's own PDF engine, so both text and visible ink can be checked. */
async function inspectPdf(browser, data) {
  const page = await browser.newPage();
  try {
    await page.goto(`${base}/pdf-reader/`);
    // A file chosen before the page is ready is ignored, which would look like a blank PDF.
    await page.waitForLoadState('networkidle');
    await page.locator('main input[type=file]').first().setInputFiles({ name: 'result.pdf', mimeType: 'application/pdf', buffer: data });
    await page.waitForFunction(() => {
      const canvas = document.querySelector('main canvas');
      if (!canvas?.width) return false;
      const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      for (let index = 0; index < pixels.length; index += 4) if (pixels[index + 3] > 0 && pixels[index] < 100) return true;
      return false;
    }, undefined, { timeout: 10000 });
  } catch {
    throw new Error('the PDF is blank or could not be opened');
  } finally {
    await page.close();
  }
}

async function run(browser, item) {
  const page = await browser.newPage();
  try {
    await page.goto(`${base}/${item.route}/`);
    const input = page.locator('main input[type=file]').first();
    await input.waitFor({ state: 'attached' });
    await page.waitForLoadState('networkidle');
    await input.setInputFiles(item.files);
    if (item.button) await page.getByRole('button', { name: item.button }).click({ timeout: 10000 });
    const link = page.locator('main a[download]').first();
    await link.waitFor({ timeout: 30000 });
    const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
    const data = await readFile(await download.path());

    if (item.check === 'pdf') await inspectPdf(browser, data);
    if (item.check === 'pdfa') {
      await inspectPdf(browser, data);
      if (!data.includes('<pdfaid:part>2</pdfaid:part>')) throw new Error('the PDF/A label is missing');
    }
    if (item.check === 'scan') {
      const xml = await (await JSZip.loadAsync(data)).file('word/document.xml').async('string');
      if (!xml.includes(PHRASE)) throw new Error('the scanned words were not read');
    }
    if (item.check === 'text' && !data.toString('utf8').includes(PHRASE)) throw new Error('the text is missing');
    if (item.check === 'merge') {
      const count = (await PDFDocument.load(data)).getPageCount();
      if (count !== 2) throw new Error(`expected 2 pages, got ${count}`);
    }
    if (item.check === 'image' && data.length < 5000) throw new Error('the image looks blank');
    if (item.check === 'docx') {
      const xml = await (await JSZip.loadAsync(data)).file('word/document.xml').async('string');
      const paragraphs = xml.split('</w:p>').map((part) => part.replace(/<[^>]+>/g, '')).filter((part) => part.trim());
      if (paragraphs.length !== 1 || !paragraphs[0].includes('of the page, which')) throw new Error(`lines were not joined: ${JSON.stringify(paragraphs)}`);
    }
    return null;
  } catch (error) {
    return error.message.split('\n')[0];
  } finally {
    await page.close();
  }
}

const browser = await chromium.launch();
const results = [];
const queue = [...cases, { route: 'scan-to-word', files: [await scannedPdf(browser)], button: 'Convert scan to Word', check: 'scan' }];
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let item = queue.shift(); item; item = queue.shift()) results.push({ route: item.route, problem: await run(browser, item) });
}));
await browser.close();

results.forEach(({ route, problem }) => console.log(`${problem ? 'FAIL' : 'PASS'} /${route}/${problem ? `: ${problem}` : ''}`));
if (results.some((result) => result.problem)) process.exit(1);
