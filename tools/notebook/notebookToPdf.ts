import { sanitizeHtml } from '@/tools/html/HtmlToPdfProcessor';
import { renderHtmlToPdf, type RenderedPdf, type RenderHtmlToPdfOptions } from '@/tools/shared/renderHtmlToPdf';

type Multiline = string | string[];
interface Output { output_type: string; name?: string; text?: Multiline; data?: Record<string, unknown>; ename?: string; evalue?: string; traceback?: string[]; [legacy: string]: unknown }
interface Cell { cell_type: string; source?: Multiline; input?: Multiline; level?: number; execution_count?: number | null; prompt_number?: number | null; outputs?: Output[]; attachments?: Record<string, Record<string, Multiline>>; metadata?: { tags?: string[] } }
interface Notebook { cells?: Cell[]; worksheets?: Array<{ cells?: Cell[] }>; metadata?: { language_info?: { name?: string }; kernelspec?: { language?: string } } }

export interface NotebookOptions extends RenderHtmlToPdfOptions { showCode: boolean }

const CSS = `
  body{font:11pt/1.5 Arial,Helvetica,sans-serif;color:#1c2430}
  h1{font-size:20pt;margin:14px 0 8px}h2{font-size:16pt;margin:14px 0 8px}h3{font-size:13pt;margin:12px 0 6px}h4,h5,h6{font-size:11.5pt;margin:10px 0 6px}
  p{margin:0 0 9px}ul,ol{margin:0 0 9px;padding-left:26px}blockquote{margin:0 0 9px;padding-left:12px;border-left:3px solid #ccd3dd;color:#4a5463}
  .cell{margin:0 0 12px}.label{margin:0 0 3px;font:8.5pt/1.3 "Courier New",monospace;color:#5a6b86}
  pre,code{font-family:"DejaVu Sans Mono",Menlo,Consolas,"Courier New",monospace;font-size:9pt;line-height:1.45}
  pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
  .source,.md pre{padding:9px 11px;border:1px solid #dde2ea;background:#f6f8fa}.md pre{margin:0 0 9px}
  .md :not(pre)>code{padding:0 3px;background:#eef1f5}
  .out{margin-top:7px;padding-left:11px}.error{padding:8px 11px;background:#fdf0ef;color:#8f1d14}
  table{margin:4px 0 9px;font-size:9.5pt}th,td{padding:4px 8px;border:1px solid #d5dbe4;text-align:left}th{background:#f1f4f8}
  img{max-height:225mm;object-fit:contain;object-position:left top}
  .k{color:#7b1fa2}.s{color:#1b6e35}.c{color:#67707c;font-style:italic}.n{color:#0b57b0}
`;

const KEYWORDS = /^(?:False|None|True|and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield|function|end|using|let|const|var|new|repeat|next|library|TRUE|FALSE|NULL|begin|struct|module|do|then)$/;
const TOKENS = /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b)|([A-Za-z_]\w*)/g;

const text = (value: unknown): string => (Array.isArray(value) ? value.join('') : typeof value === 'string' ? value : '');
const escapeHtml = (value: string) => value.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]!);

/** Removes terminal color codes, and keeps only the last state of lines a progress bar rewrote. */
function terminalText(value: string): string {
  return value.replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, '').replace(/\r\n/g, '\n').split('\n')
    .map((line) => line.replace(/\r+$/, '').split('\r').pop()).join('\n').trimEnd();
}

function highlight(code: string): string {
  let html = '';
  let last = 0;
  for (const match of code.matchAll(TOKENS)) {
    const [value, comment, string, number, word] = match;
    const kind = comment ? 'c' : string ? 's' : number ? 'n' : word && KEYWORDS.test(word) ? 'k' : '';
    if (!kind) continue;
    html += `${escapeHtml(code.slice(last, match.index))}<span class="${kind}">${escapeHtml(value)}</span>`;
    last = match.index + value.length;
  }
  return html + escapeHtml(code.slice(last));
}

export async function notebookToPdf(file: File, options: NotebookOptions): Promise<RenderedPdf & { missedFormulas: number }> {
  let notebook: Notebook;
  try { notebook = JSON.parse((await file.text()).replace(/^\uFEFF/, '')) as Notebook; } catch { throw new Error('This file could not be read as a notebook. It may be damaged.'); }
  const cells = notebook?.cells ?? notebook?.worksheets?.flatMap((sheet) => sheet.cells ?? []);
  if (!Array.isArray(cells)) throw new Error('This file is not a Jupyter notebook.');
  if (!cells.length) throw new Error('This notebook is empty.');

  const { Marked } = await import('marked');
  const marked = new Marked({ gfm: true });
  const formulas = cells.some((cell) => (cell.cell_type === 'markdown' && /\$|\\[([]|\\begin\{/.test(text(cell.source))) || cell.outputs?.some((output) => output.data?.['text/latex']));
  const math = formulas ? await import('./mathToSvg') : null;
  // Pictures and formulas made here are safe, but the sanitizer removes them, so they are added after it.
  const pictures: string[] = [];
  const hold = (html: string) => `DOC321PICTURE${pictures.push(html) - 1}X`;
  let missedFormulas = 0;
  const formula = (tex: string, display: boolean) => {
    try { return hold(math!.mathImage(tex, display)); } catch { missedFormulas += 1; return hold(`<code>${escapeHtml(tex)}</code>`); }
  };
  const image = (type: string, data: string) => type === 'image/svg+xml'
    ? hold(`<img alt="" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(data)}">`)
    : hold(`<img alt="" src="data:${type};base64,${data.replace(/[^A-Za-z0-9+/=]/g, '')}">`);

  const markdown = (cell: Cell) => {
    let source = text(cell.source);
    for (const [name, versions] of Object.entries(cell.attachments ?? {})) {
      const [type, data] = Object.entries(versions)[0] ?? [];
      if (type && /^image\/(png|jpeg|gif|webp)$/.test(type)) source = source.replaceAll(`attachment:${name}`, `data:${type};base64,${text(data).replace(/\s/g, '')}`);
    }
    // Code is left alone, so a dollar sign inside it is not read as a formula.
    source = source.replace(/(```[\s\S]*?(?:```|$)|~~~[\s\S]*?(?:~~~|$)|`[^`\n]+`)|\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|(\\begin\{([a-zA-Z]+\*?)\}[\s\S]+?\\end\{\5\})|\\\((.+?)\\\)|(?<![\\$\w])\$(?!\s)([^$\n]+?)(?<![\s\\])\$(?![\d$])/g,
      (whole, code, block, bracket, environment, _name, round, inline) => {
        if (code !== undefined || !math) return whole;
        const display = block ?? bracket ?? environment;
        return display !== undefined ? formula(display, true) : formula(round ?? inline, false);
      });
    return `<div class="cell md">${marked.parse(source, { async: false })}</div>`;
  };

  const rich = (data: Record<string, unknown>): string => {
    for (const type of ['image/png', 'image/jpeg', 'image/svg+xml']) if (data[type]) return image(type, text(data[type]));
    const latex = text(data['text/latex']);
    if (data['text/html']) {
      const html = text(data['text/html']);
      // Interactive charts are only scripts. Show their plain text instead of a blank space.
      const template = document.createElement('template');
      template.innerHTML = html;
      template.content.querySelectorAll('script').forEach((node) => node.remove());
      const kept = template.innerHTML;
      template.content.querySelectorAll('style').forEach((node) => node.remove());
      if (template.content.textContent?.trim() || template.content.querySelector('img,svg')) return kept;
    }
    if (latex && math) return formula(latex.trim().replace(/^\$\$?|\$\$?$/g, '').replace(/^\\displaystyle\s*/, ''), true);
    if (data['text/markdown']) return `<div class="md">${marked.parse(text(data['text/markdown']), { async: false })}</div>`;
    const plain = text(data['text/plain']);
    return plain ? `<pre>${escapeHtml(terminalText(plain))}</pre>` : '';
  };

  const legacy: Record<string, string> = { png: 'image/png', jpeg: 'image/jpeg', svg: 'image/svg+xml', html: 'text/html', latex: 'text/latex', text: 'text/plain' };
  const output = (item: Output): string => {
    if (item.output_type === 'stream') return `<pre>${escapeHtml(terminalText(text(item.text)))}</pre>`;
    if (item.output_type === 'error' || item.output_type === 'pyerr') return `<pre class="error">${escapeHtml(terminalText(item.traceback?.join('\n') || `${item.ename}: ${item.evalue}`))}</pre>`;
    return rich(item.data ?? Object.fromEntries(Object.entries(legacy).filter(([key]) => item[key]).map(([key, type]) => [type, item[key]])));
  };

  const body = cells.map((cell) => {
    if (cell.cell_type === 'heading') return `<h${cell.level ?? 1}>${escapeHtml(text(cell.source))}</h${cell.level ?? 1}>`;
    if (cell.cell_type === 'markdown') return markdown(cell);
    const source = text(cell.source ?? cell.input).trimEnd();
    if (cell.cell_type === 'raw') return source ? `<div class="cell"><pre>${escapeHtml(source)}</pre></div>` : '';
    const outputs = (cell.outputs ?? []).map(output).filter(Boolean).map((html) => `<div class="out">${html}</div>`).join('');
    const code = options.showCode && source ? `<div class="label">In [${cell.execution_count ?? cell.prompt_number ?? ' '}]:</div><pre class="source">${highlight(source)}</pre>` : '';
    return code || outputs ? `<div class="cell">${code}${outputs}</div>` : '';
  }).join('');
  if (!body.trim()) throw new Error(options.showCode ? 'This notebook is empty.' : 'This notebook has no notes or results to print. Turn on the code cells and try again.');

  const html = sanitizeHtml(body).html.replace(/DOC321PICTURE(\d+)X/g, (_, index) => pictures[Number(index)]);
  return { ...await renderHtmlToPdf(html, { ...options, css: CSS }), missedFormulas };
}
