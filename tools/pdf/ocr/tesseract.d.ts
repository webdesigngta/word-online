declare module 'tesseract.js' {
  interface TesseractData {
    text: string;
    confidence: number;
    /** Filled only when recognize() is called with { blocks: true }. */
    blocks: unknown[] | null;
  }

  interface TesseractWorker {
    recognize(image: HTMLCanvasElement, options?: Record<string, unknown>, output?: { text?: boolean; blocks?: boolean }): Promise<{ data: TesseractData }>;
    terminate(): Promise<void>;
  }

  interface TesseractWorkerOptions {
    workerPath?: string;
    corePath?: string;
    langPath?: string;
    workerBlobURL?: boolean;
    logger?: (message: { status?: string; progress?: number }) => void;
  }

  function createWorker(
    language?: string,
    oem?: number,
    options?: TesseractWorkerOptions,
  ): Promise<TesseractWorker>;

  export { createWorker };
}