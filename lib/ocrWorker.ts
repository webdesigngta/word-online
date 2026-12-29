/** Where the text-recognition files live. English is served from this site; other languages come from the library's default host. */
export function ocrWorkerOptions(language = 'eng') {
  const base = `${window.location.origin}/vendor/ocr`;
  return {
    workerPath: `${base}/worker.min.js`,
    corePath: base,
    workerBlobURL: false,
    ...(language === 'eng' ? { langPath: base } : {}),
  };
}
