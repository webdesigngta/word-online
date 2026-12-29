'use client';

import { useEffect, useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { trackToolEvent } from '@/lib/toolAnalytics';
import { PAPER_COLORS, PAPER_SIZES, PAPER_SPACINGS, paperDimensions, paperMarks, paperPdf, type PaperOptions, type PaperSize, type PaperStyle } from '@/tools/paper/paper';
import './quickTools.css';

const styles: Array<[PaperStyle, string]> = [['lined', 'Lined paper'], ['graph', 'Graph paper'], ['dots', 'Dot grid paper'], ['handwriting', 'Handwriting paper']];

export function LinedPaperInterface({ toolId }: { toolId: string }) {
  const [options, setOptions] = useState<PaperOptions>({ style: 'lined', spacing: PAPER_SPACINGS.lined[0].mm, size: 'letter', orientation: 'portrait', color: PAPER_COLORS[0].value, marginLine: true, nameLine: false });
  const [pages, setPages] = useState('1');
  const [url, setUrl] = useState('');
  const [problem, setProblem] = useState('');
  const count = Math.min(100, Math.max(1, Math.floor(Number(pages)) || 1));
  const [width, height] = paperDimensions(options);
  const marks = useMemo(() => paperMarks(options), [options]);
  const set = (next: Partial<PaperOptions>) => setOptions((current) => ({ ...current, ...next }));

  // The PDF is always ready, so Download works on the first click.
  useEffect(() => {
    let current = true;
    let made = '';
    setUrl('');
    const timer = window.setTimeout(() => {
      paperPdf(options, count).then((blob) => {
        if (!current) return;
        made = URL.createObjectURL(blob);
        setUrl(made);
        setProblem('');
      }).catch(() => { if (current) setProblem('The PDF could not be made. Reload the page and try again.'); });
    }, 150);
    return () => { current = false; window.clearTimeout(timer); if (made) URL.revokeObjectURL(made); };
  }, [options, count]);

  const name = `${styles.find(([value]) => value === options.style)![1].toLowerCase().replace(/ /g, '-')}.pdf`;

  return (
    <div className="qt">
      <div className="qt-paper">
        <div className="qt-fields">
          <label>Paper type
            <select value={options.style} onChange={(event) => { const style = event.target.value as PaperStyle; set({ style, spacing: PAPER_SPACINGS[style][0].mm }); }}>
              {styles.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
          </label>
          <label>{options.style === 'graph' ? 'Square size' : options.style === 'dots' ? 'Dot spacing' : 'Line spacing'}
            <select value={options.spacing} onChange={(event) => set({ spacing: Number(event.target.value) })}>
              {PAPER_SPACINGS[options.style].map((item) => <option value={item.mm} key={item.mm}>{item.label}</option>)}
            </select>
          </label>
          <label>Page size
            <select value={options.size} onChange={(event) => set({ size: event.target.value as PaperSize })}>
              {Object.entries(PAPER_SIZES).map(([value, item]) => <option value={value} key={value}>{item.label}</option>)}
            </select>
          </label>
          <label>Direction
            <select value={options.orientation} onChange={(event) => set({ orientation: event.target.value as 'portrait' | 'landscape' })}>
              <option value="portrait">Upright</option>
              <option value="landscape">Sideways</option>
            </select>
          </label>
          <label>Line color
            <select value={options.color} onChange={(event) => set({ color: event.target.value })}>
              {PAPER_COLORS.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}
            </select>
          </label>
          <label>Number of pages
            <input type="number" min={1} max={100} value={pages} onChange={(event) => setPages(event.target.value)} onBlur={() => setPages(String(count))} />
          </label>
          {options.style === 'lined' ? <label className="qt-check"><input type="checkbox" checked={options.marginLine} onChange={(event) => set({ marginLine: event.target.checked })} />Red margin line</label> : null}
          <label className="qt-check"><input type="checkbox" checked={options.nameLine} onChange={(event) => set({ nameLine: event.target.checked })} />Name and date line</label>
          <div className="qt-actions">
            <a className="qt-btn success" href={url || undefined} aria-disabled={!url} download={name} onClick={(event) => { if (!url) { event.preventDefault(); return; } trackToolEvent('tool_download', { toolId, outputType: 'pdf' }); }}><Download size={18} />Download PDF</a>
            <button type="button" className="qt-btn" disabled={!url} onClick={() => window.open(url, '_blank')}><Printer size={18} />Open to print</button>
          </div>
        </div>
        <div className="qt-preview">
          <svg viewBox={`0 0 ${width} ${height}`} width={width * 2} height={height * 2} role="img" aria-label="Preview of your paper">
            {marks.map((mark, index) => mark.kind === 'line'
              ? <line key={index} x1={mark.x1} y1={mark.y1} x2={mark.x2} y2={mark.y2} stroke={mark.color} strokeWidth={Math.max(0.4, mark.width)} strokeDasharray={mark.dashed ? '2 2' : undefined} />
              : mark.kind === 'dot' ? <circle key={index} cx={mark.x} cy={mark.y} r={mark.r * 1.4} fill={mark.color} />
                : <text key={index} x={mark.x} y={mark.y} fill={mark.color} fontSize={3.9}>{mark.text}</text>)}
          </svg>
        </div>
      </div>
      {problem ? <p className="qt-error" role="alert">{problem}</p> : null}
    </div>
  );
}
