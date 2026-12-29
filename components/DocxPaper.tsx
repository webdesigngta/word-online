'use client';

import { useEffect, useRef } from 'react';

/** Shows a Word file with its own pages, fonts, tables, pictures, headers and footers. */
export function DocxPaper({ data, onError }: { data: ArrayBuffer; onError: (message: string) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const report = useRef(onError);
  useEffect(() => { report.current = onError; }, [onError]);
  useEffect(() => {
    let stopped = false;
    let close: (() => void) | null = null;
    // The copy keeps the original usable if this view is opened again.
    void import('@/tools/word/shared/docxPages')
      .then(({ showDocx }) => showDocx(data.slice(0), host.current!))
      .then((view) => { if (stopped) view.close(); else close = view.close; })
      .catch(() => { if (!stopped) report.current('This file could not be shown with its page layout.'); });
    return () => { stopped = true; close?.(); };
  }, [data]);
  return <div ref={host} style={{ position: 'relative', overflow: 'hidden', minHeight: 320 }} />;
}
