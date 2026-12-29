import type { WordWarning } from './wordTypes';

interface CharacterState {
  bold: boolean;
  italic: boolean;
  underline: boolean;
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
}

const MAX_INPUT = 25 * 1024 * 1024;
/** Groups that hold document settings, not text the reader would see. */
const HIDDEN_DESTINATIONS = new Set([
  'fonttbl', 'colortbl', 'stylesheet', 'info', 'listtable', 'listoverridetable', 'revtbl', 'rsidtbl', 'generator',
  'header', 'headerl', 'headerr', 'headerf', 'footer', 'footerl', 'footerr', 'footerf', 'fldinst', 'nonshppict',
  'object', 'themedata', 'colorschememapping', 'datastore', 'latentstyles', 'xmlnstbl', 'filetbl', 'template', 'pntext', 'bkmkstart', 'bkmkend',
]);
const SPECIAL_CHARACTERS: Record<string, string> = {
  tab: '\t', emdash: '\u2014', endash: '\u2013', lquote: '\u2018', rquote: '\u2019', ldblquote: '\u201c', rdblquote: '\u201d',
  bullet: '\u2022', emspace: '\u2003', enspace: '\u2002',
};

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
  let state: CharacterState = { bold: false, italic: false, underline: false, hidden: false, skip: false, unicodeSkip: 1 };
  let decoder = new TextDecoder('windows-1252');
  let paragraph = '';
  let headingLevel = 0;
  let inTable = false;
  let cells: string[] = [];
  let rows: string[] = [];
  let picture: Picture | null = null;
  let pendingSkip = 0;
  let pendingBytes: number[] = [];

  const write = (value: string) => {
    if (!value || state.skip || state.hidden) return;
    let text = escapeHtml(value);
    if (state.underline) text = `<u>${text}</u>`;
    if (state.italic) text = `<em>${text}</em>`;
    if (state.bold) text = `<strong>${text}</strong>`;
    paragraph += text;
  };
  const flushBytes = () => {
    if (!pendingBytes.length) return;
    const bytes = new Uint8Array(pendingBytes);
    pendingBytes = [];
    write(decoder.decode(bytes));
  };
  const endTable = () => {
    if (rows.length) blocks.push(`<table><tbody>${rows.join('')}</tbody></table>`);
    rows = [];
  };
  const endParagraph = () => {
    const tag = headingLevel ? `h${headingLevel}` : 'p';
    if (paragraph.trim()) {
      endTable();
      blocks.push(`<${tag}>${paragraph}</${tag}>`);
    }
    paragraph = '';
  };
  const endPicture = (finished: Picture) => {
    if (!finished.mime || !finished.hex) {
      if (!warnings.some((item) => item.code === 'RTF_PICTURE_OMITTED')) warnings.push({ code: 'RTF_PICTURE_OMITTED', message: 'Some pictures use a format browsers cannot show and were omitted.' });
      return;
    }
    const width = finished.width > 0 ? ` width="${Math.round(finished.width)}"` : '';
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
        if (!/^\\shppict/i.test(input.slice(token.lastIndex, token.lastIndex + 10))) state.skip = true;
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
    else if (word === 'pict') picture = { depth: stack.length, mime: '', hex: '', width: 0 };
    else if (picture) {
      if (word === 'pngblip') picture.mime = 'image/png';
      else if (word === 'jpegblip') picture.mime = 'image/jpeg';
      else if (word === 'picwgoal' && value) picture.width = value / 15;
    } else if (word === 'b') state.bold = value !== 0;
    else if (word === 'i') state.italic = value !== 0;
    else if (word === 'ul') state.underline = value !== 0;
    else if (word === 'ulnone') state.underline = false;
    else if (word === 'v') state.hidden = value !== 0;
    else if (word === 'plain') Object.assign(state, { bold: false, italic: false, underline: false, hidden: false });
    else if (word === 'pard') {
      inTable = false;
      headingLevel = 0;
    } else if (word === 'intbl' || word === 'trowd') inTable = true;
    else if (word === 'outlinelevel' && value !== undefined && value < 6) headingLevel = value + 1;
    else if (word === 'par' || word === 'sect' || word === 'page') {
      if (inTable) paragraph += '<br>';
      else endParagraph();
    } else if (word === 'line') paragraph += '<br>';
    else if (word === 'cell') {
      cells.push(`<td>${paragraph.replace(/(?:<br>)+$/, '')}</td>`);
      paragraph = '';
    } else if (word === 'row') {
      if (cells.length) rows.push(`<tr>${cells.join('')}</tr>`);
      cells = [];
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
  if (cells.length) rows.push(`<tr>${cells.join('')}</tr>`);
  endParagraph();
  endTable();
  const html = blocks.join('');
  if (!/<img /.test(html) && !html.replace(/<[^>]+>/g, '').trim()) throw new Error('The RTF document is empty');
  return { html, warnings };
}
