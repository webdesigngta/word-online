import type { WordWarning } from './wordTypes';

interface CharacterState {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  raised: '' | 'sup' | 'sub';
  /** Positions in the document's color table. */
  color: number;
  highlight: number;
  /** In half points, as RTF counts. */
  size: number;
  font: number;
  link: string;
  /** Text of a list marker or a field code, which is read but not shown. */
  capture: '' | 'marker' | 'field';
  hidden: boolean;
  skip: boolean;
  /** Fallback characters to ignore after each \u escape. */
  unicodeSkip: number;
}

interface Picture {
  depth: number;
  mime: string;
  hex: string;
  width: number;
  scale: number;
}

const MAX_INPUT = 25 * 1024 * 1024;
/** Groups that hold document settings, not text the reader would see. */
const HIDDEN_DESTINATIONS = new Set([
  'fonttbl', 'colortbl', 'stylesheet', 'info', 'listtable', 'listoverridetable', 'revtbl', 'rsidtbl', 'generator',
  'ftnsep', 'ftnsepc', 'aftnsep', 'aftnsepc', 'header', 'headerl', 'headerr', 'headerf', 'footer', 'footerl', 'footerr', 'footerf', 'nonshppict',
  'object', 'themedata', 'colorschememapping', 'datastore', 'latentstyles', 'xmlnstbl', 'filetbl', 'template', 'bkmkstart', 'bkmkend',
]);
const SPECIAL_CHARACTERS: Record<string, string> = {
  tab: '\t', emdash: '\u2014', endash: '\u2013', lquote: '\u2018', rquote: '\u2019', ldblquote: '\u201c', rdblquote: '\u201d',
  bullet: '\u2022', emspace: '\u2003', enspace: '\u2002',
};

/** Character sets by the number RTF gives them. */
const CHARSETS: Record<number, string> = { 77: 'macintosh', 128: 'shift_jis', 129: 'euc-kr', 134: 'gbk', 136: 'big5', 161: 'windows-1253', 162: 'windows-1254', 163: 'windows-1258', 177: 'windows-1255', 178: 'windows-1256', 186: 'windows-1257', 204: 'windows-1251', 222: 'windows-874', 238: 'windows-1250' };
const PLAIN = { bold: false, italic: false, underline: false, strike: false, hidden: false, raised: '', color: 0, highlight: 0, size: 24 } as const;

interface ListItem {
  html: string;
  ordered: boolean;
  level: number;
}

function listHtml(items: readonly ListItem[]): string {
  let html = '';
  const open: string[] = [];
  for (const item of items) {
    const tag = item.ordered ? 'ol' : 'ul';
    while (open.length > item.level + 1) html += `</li></${open.pop()}>`;
    if (open.length === item.level + 1) {
      if (open[open.length - 1] === tag) html += '</li>';
      else {
        html += `</li></${open.pop()}><${tag}>`;
        open.push(tag);
      }
    }
    while (open.length < item.level + 1) {
      html += open.length + 1 < item.level + 1 ? `<${tag}><li>` : `<${tag}>`;
      open.push(tag);
    }
    html += `<li>${item.html}`;
  }
  while (open.length) html += `</li></${open.pop()}>`;
  return html;
}

/** One group of the file, from its opening brace to the matching closing one. */
function group(input: string, name: string): string {
  const start = input.search(new RegExp(`\\{(?:\\\\\\*)?\\\\${name}\\b`));
  if (start < 0) return '';
  let depth = 0;
  for (let index = start; index < input.length; index += 1) {
    if (input[index] === '\\') index += 1;
    else if (input[index] === '{') depth += 1;
    else if (input[index] === '}' && (depth -= 1) === 0) return input.slice(start, index + 1);
  }
  return '';
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function hexToBase64(hex: string): string {
  let binary = '';
  for (let index = 0; index + 1 < hex.length; index += 2) binary += String.fromCharCode(parseInt(hex.slice(index, index + 2), 16));
  return btoa(binary);
}

export function rtfToHtml(input: string): { html: string; warnings: WordWarning[] } {
  if (!/^\s*\{\\rtf[0-9]/i.test(input)) throw new Error('The input is not an RTF document');
  if (input.length > MAX_INPUT) throw new Error('RTF input exceeds the size limit');

  const warnings: WordWarning[] = [];
  const stack: CharacterState[] = [];
  const blocks: string[] = [];
  let state: CharacterState = { ...PLAIN, font: -1, link: '', capture: '', skip: false, unicodeSkip: 1 };
  let decoder = new TextDecoder('windows-1252');
  const fontDecoders = new Map<number, TextDecoder>();
  for (const [, font, charset] of group(input, 'fonttbl').matchAll(/\\f(\d+)[^{};]*?\\fcharset(\d+)/g)) {
    if (CHARSETS[Number(charset)]) fontDecoders.set(Number(font), new TextDecoder(CHARSETS[Number(charset)]));
  }
  const colors = group(input, 'colortbl').replace(/^\{\\colortbl/, '').split(';').map((entry) => {
    const [red, green, blue] = ['red', 'green', 'blue'].map((name) => Number(new RegExp(`\\\\${name}(\\d+)`).exec(entry)?.[1] ?? -1));
    return red < 0 ? '' : `#${[red, green, blue].map((part) => Math.min(255, Math.max(0, part)).toString(16).padStart(2, '0')).join('')}`;
  });
  const headingStyles = new Map<number, number>();
  for (const [, id, name] of group(input, 'stylesheet').matchAll(/\{\\s(\d+)\b[^{}]*? ([^\\{};]+);\}/g)) {
    const level = /^heading ([1-6])$/i.exec(name.trim())?.[1] ?? (/^title$/i.test(name.trim()) ? 1 : /^subtitle$/i.test(name.trim()) ? 2 : 0);
    if (level) headingStyles.set(Number(id), Number(level));
  }
  let paragraph = '';
  let headingLevel = 0;
  let inTable = false;
  let cells: string[] = [];
  let cellAligns: string[] = [];
  let fills: number[] = [];
  let fill = 0;
  let rows: { cells: string[]; aligns: string[]; fills: number[]; edges: number[] }[] = [];
  let edges: number[] = [];
  let align = '';
  let marker = '';
  let field = '';
  let level = 0;
  let list: ListItem[] = [];
  let picture: Picture | null = null;
  let pendingSkip = 0;
  let pendingBytes: number[] = [];

  const write = (value: string) => {
    if (!value || state.skip) return;
    // Word stores its own symbols in a private range that only its fonts can show.
    const clean = value.replace(/[\uf000-\uf0ff]/g, (letter) => ({ '\uf0b7': '\u2022', '\uf0a7': '\u25aa', '\uf0fc': '\u2713', '\uf0d8': '\u27a2' }[letter] ?? '\u2022'));
    if (state.capture === 'marker') { marker += clean; return; }
    if (state.capture === 'field') { field += clean; return; }
    if (state.hidden) return;
    let text = escapeHtml(clean);
    if (state.raised) text = `<${state.raised}>${text}</${state.raised}>`;
    if (state.strike) text = `<s>${text}</s>`;
    if (state.underline) text = `<u>${text}</u>`;
    if (state.italic) text = `<em>${text}</em>`;
    if (state.bold && !headingLevel) text = `<strong>${text}</strong>`;
    const color = colors[state.color];
    const css = [color && color !== '#000000' && `color:${color}`, state.highlight && colors[state.highlight] && `background-color:${colors[state.highlight]}`, !headingLevel && state.size >= 28 && `font-size:${state.size / 2}pt`].filter(Boolean).join(';');
    if (css) text = `<span style="${css}">${text}</span>`;
    if (state.link) text = `<a href="${escapeHtml(state.link).replace(/"/g, '&quot;')}">${text}</a>`;
    paragraph += text;
  };
  const flushBytes = () => {
    if (!pendingBytes.length) return;
    const bytes = new Uint8Array(pendingBytes);
    pendingBytes = [];
    write((fontDecoders.get(state.font) ?? decoder).decode(bytes));
  };
  const endList = () => {
    if (list.length) blocks.push(listHtml(list));
    list = [];
  };
  const endTable = () => {
    if (rows.length) {
      // Cells of different rows line up by the position of their right edge.
      const all = [...new Set(rows.flatMap((row) => row.edges))].sort((a, b) => a - b).filter((edge, index, list) => !index || edge - list[index - 1] > 40);
      const column = (edge: number) => all.findIndex((value) => Math.abs(value - edge) <= 40);
      const body = rows.map((row) => {
        let from = -1;
        return `<tr>${row.cells.map((cell, index) => {
          const to = row.edges.length === row.cells.length ? column(row.edges[index]) : -1;
          const span = to > from ? to - from : 1;
          from = to > from ? to : from + 1;
          const shade = colors[row.fills[index]];
          const css = [shade && shade !== '#ffffff' && `background-color:${shade}`, row.aligns[index] && `text-align:${row.aligns[index]}`].filter(Boolean).join(';');
          return `<td${span > 1 ? ` colspan="${span}"` : ''}${css ? ` style="${css}"` : ''}>${cell}</td>`;
        }).join('')}</tr>`;
      });
      const widths = all.map((edge, index) => edge - (index ? all[index - 1] : 0));
      const total = all[all.length - 1];
      const columns = widths.length > 1 && widths.every((width) => width > 0) ? `<colgroup>${widths.map((width) => `<col style="width:${((width / total) * 100).toFixed(2)}%">`).join('')}</colgroup>` : '';
      blocks.push(`<table${columns ? ' style="width:100%"' : ''}>${columns}<tbody>${body.join('')}</tbody></table>`);
    }
    rows = [];
  };
  const endParagraph = () => {
    const content = paragraph;
    paragraph = '';
    const mark = marker.trim();
    marker = '';
    if (!content.trim()) return;
    endTable();
    if (mark && !headingLevel) {
      list.push({ html: content, ordered: /[\p{L}\p{N}]/u.test(mark) && mark !== 'o', level: Math.min(8, level) });
      return;
    }
    endList();
    const tag = headingLevel ? `h${headingLevel}` : 'p';
    blocks.push(`<${tag}${align ? ` style="text-align:${align}"` : ''}>${content}</${tag}>`);
  };
  const endPicture = (finished: Picture) => {
    if (!finished.mime || !finished.hex) {
      if (!warnings.some((item) => item.code === 'RTF_PICTURE_OMITTED')) warnings.push({ code: 'RTF_PICTURE_OMITTED', message: 'Some pictures use a format browsers cannot show and were omitted.' });
      return;
    }
    const width = finished.width > 0 ? ` width="${Math.round(finished.width * finished.scale)}"` : '';
    paragraph += `<img alt=""${width} src="data:${finished.mime};base64,${hexToBase64(finished.hex)}">`;
  };

  const token = /\\'([0-9a-f]{2})|\\([a-z]+)(-?\d+)? ?|\\([^a-z])|([{}])|([^\\{}]+)/giy;
  for (let match = token.exec(input); match; match = token.exec(input)) {
    const [, hexByte, controlWord, parameter, symbol, brace, plain] = match;

    if (hexByte !== undefined) {
      if (pendingSkip > 0) pendingSkip -= 1;
      else if (!state.skip) pendingBytes.push(parseInt(hexByte, 16));
      continue;
    }
    flushBytes();

    if (brace === '{') {
      if (stack.length >= 100) throw new Error('RTF group nesting is too deep');
      stack.push({ ...state });
      pendingSkip = 0;
      continue;
    }
    if (brace === '}') {
      const previous = stack.pop();
      if (!previous) throw new Error('Unbalanced RTF group');
      if (picture && stack.length < picture.depth) {
        endPicture(picture);
        picture = null;
      }
      state = previous;
      pendingSkip = 0;
      if (!stack.length) break;
      continue;
    }

    if (plain !== undefined) {
      if (state.skip) continue;
      let text = plain.replace(/[\r\n]/g, '');
      if (picture) {
        picture.hex += text.replace(/[^0-9a-f]/gi, '');
        continue;
      }
      if (pendingSkip > 0) {
        const skipped = Math.min(pendingSkip, text.length);
        text = text.slice(skipped);
        pendingSkip -= skipped;
      }
      write(text);
      continue;
    }

    if (symbol !== undefined) {
      if (symbol === '*') {
        // Optional destinations are skipped, except the wrapper around modern pictures.
        if (!/^\\(?:shppict|fldinst)/i.test(input.slice(token.lastIndex, token.lastIndex + 10))) state.skip = true;
      } else if ('\\{}'.includes(symbol)) write(symbol);
      else if (symbol === '~') write('\u00a0');
      else if (symbol === '_') write('-');
      else if (symbol === '\n' || symbol === '\r') endParagraph();
      continue;
    }

    const word = controlWord.toLowerCase();
    const value = parameter === undefined ? undefined : Number(parameter);
    if (word === 'bin' && value && value > 0) {
      token.lastIndex += value;
      continue;
    }
    if (state.skip) continue;
    if (HIDDEN_DESTINATIONS.has(word)) state.skip = true;
    else if (word === 'listtext' || word === 'pntext') { state.capture = 'marker'; marker = ''; }
    else if (word === 'fldinst') { state.capture = 'field'; field = ''; }
    else if (word === 'fldrslt') {
      const link = /HYPERLINK\s+"([^"]+)"/i.exec(field)?.[1] ?? '';
      state.link = /^(?:https?:|mailto:)/i.test(link) ? link : '';
    } else if (word === 'pict') picture = { depth: stack.length, mime: '', hex: '', width: 0, scale: 1 };
    else if (picture) {
      if (word === 'picscalex' && value) picture.scale = value / 100;
      else if (word === 'pngblip') picture.mime = 'image/png';
      else if (word === 'jpegblip') picture.mime = 'image/jpeg';
      else if (word === 'picwgoal' && value) picture.width = value / 15;
    } else if (word === 'b') state.bold = value !== 0;
    else if (word === 'i') state.italic = value !== 0;
    else if (word === 'ul') state.underline = value !== 0;
    else if (word === 'ulnone') state.underline = false;
    else if (word === 'v') state.hidden = value !== 0;
    else if (word === 'strike') state.strike = value !== 0;
    else if (word === 'super') state.raised = 'sup';
    else if (word === 'sub') state.raised = 'sub';
    else if (word === 'nosupersub') state.raised = '';
    else if (word === 'cf') state.color = value ?? 0;
    else if (word === 'highlight') state.highlight = value ?? 0;
    else if (word === 'fs') state.size = value ?? 24;
    else if (word === 'f') state.font = value ?? -1;
    else if (word === 'plain') Object.assign(state, PLAIN);
    else if (word === 'qc') align = 'center';
    else if (word === 'qr') align = 'right';
    else if (word === 'qj') align = 'justify';
    else if (word === 'ql') align = '';
    else if (word === 'ilvl') level = Math.max(0, value ?? 0);
    else if (word === 's' && value !== undefined) headingLevel = headingStyles.get(value) ?? headingLevel;
    else if (word === 'cellx' && value !== undefined) { edges.push(value); fills.push(fill); fill = 0; }
    else if (word === 'clcbpat') fill = value ?? 0;
    else if (word === 'pard') {
      inTable = false;
      headingLevel = 0;
      align = '';
      level = 0;
    } else if (word === 'intbl') inTable = true;
    else if (word === 'trowd') {
      if (!cells.length && !paragraph) endList();
      inTable = true;
      edges = [];
      fills = [];
      fill = 0;
    }
    else if (word === 'outlinelevel' && value !== undefined && value < 6) headingLevel = value + 1;
    else if (word === 'par' || word === 'sect' || word === 'page') {
      if (inTable) paragraph += '<br>';
      else endParagraph();
    } else if (word === 'line') paragraph += '<br>';
    else if (word === 'cell') {
      cellAligns.push(align);
      cells.push(paragraph.replace(/(?:<br>)+$/, ''));
      paragraph = '';
      marker = '';
    } else if (word === 'row') {
      if (cells.length) rows.push({ cells, aligns: cellAligns, fills, edges });
      cells = [];
      cellAligns = [];
      inTable = false;
    } else if (word === 'uc') state.unicodeSkip = Math.max(0, value ?? 1);
    else if (word === 'u' && value !== undefined) {
      write(String.fromCharCode(value < 0 ? value + 65536 : value));
      pendingSkip = state.unicodeSkip;
    } else if (word === 'ansicpg' && value) {
      try {
        decoder = new TextDecoder(`windows-${value}`);
      } catch {
        warnings.push({ code: 'RTF_CODE_PAGE', message: `Text encoding ${value} is not supported, so some characters may be wrong.` });
      }
    } else if (SPECIAL_CHARACTERS[word]) write(SPECIAL_CHARACTERS[word]);
  }

  if (stack.length) throw new Error('Unbalanced RTF groups');
  if (cells.length) rows.push({ cells, aligns: cellAligns, fills, edges });
  endParagraph();
  endTable();
  endList();
  const html = blocks.join('');
  if (!/<img /.test(html) && !html.replace(/<[^>]+>/g, '').trim()) throw new Error('The RTF document is empty');
  return { html, warnings };
}
