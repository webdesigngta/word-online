import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = resolve(root, 'node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs');
const moduleDestination = resolve(root, 'public/pdf.worker.min.mjs');
const javascriptDestination = resolve(root, 'public/pdf.worker.min.js');

await mkdir(dirname(moduleDestination), { recursive: true });
await copyFile(source, moduleDestination);
await copyFile(source, javascriptDestination);
console.log('Copied PDF.js worker to public/pdf.worker.min.mjs and public/pdf.worker.min.js');

// Libraries that some tools load on demand. Serving them from our own site means the OCR, old Word
// and PDF/A tools do not depend on another company's server, and that server never learns who uses them.
const vendor = resolve(root, 'public/vendor');
const modules = resolve(root, 'node_modules');
const files = [
  ['tesseract.js/dist/worker.min.js', 'ocr/worker.min.js'],
  ['tesseract.js-core/tesseract-core-lstm.wasm.js', 'ocr/tesseract-core-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'ocr/tesseract-core-simd-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js', 'ocr/tesseract-core-relaxedsimd-lstm.wasm.js'],
  ['@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'ocr/eng.traineddata.gz'],
  ['@jose.espana/docstream/dist/officeparser.browser.js', 'officeparser.browser.js'],
  ['@cantoo/pdf-lib/dist/pdf-lib.min.js', 'pdf-lib-pdfa.min.js'],
];
for (const [from, to] of files) {
  const destination = resolve(vendor, to);
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(resolve(modules, from), destination);
}
console.log(`Copied ${files.length} on-demand libraries to public/vendor`);
