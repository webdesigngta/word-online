/** Where the text-recognition files live. English is served from this site; other languages come from the library's default host. */
export function ocrWorkerOptions(language = 'eng') {
  const base = `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/vendor/ocr`;
  return {
    workerPath: `${base}/worker.min.js`,
    corePath: base,
    workerBlobURL: false,
    ...(language === 'eng' ? { langPath: base } : {}),
  };
}

export type OcrWordBox = { text: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number } };
type OcrBlock = { paragraphs?: Array<{ lines?: Array<{ words?: OcrWordBox[] }> }> };

/** The library returns words nested inside blocks, paragraphs and lines, and only when blocks are asked for. */
export function ocrWords(blocks: unknown): OcrWordBox[] {
  if (!Array.isArray(blocks)) return [];
  return (blocks as OcrBlock[]).flatMap((block) => (block.paragraphs ?? []).flatMap((paragraph) => (paragraph.lines ?? []).flatMap((line) => line.words ?? [])));
}
