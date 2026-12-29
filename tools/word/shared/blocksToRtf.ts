import { PAGE_WIDTH, type Block, type InlineStyle, type Paragraph, type Piece } from './htmlBlocks';

const TWIPS_PER_PIXEL = 15;
const HEADING_SIZES = [36, 30, 26, 24, 22, 22];
const ALIGN = { left: '\\ql', center: '\\qc', right: '\\qr', justify: '\\qj' };

export function escapeRtf(value: string): string {
  return value.replace(/[\\{}]/g, '\\$&').replace(/\t/g, '\\tab ').replace(/[^\x20-\x7e]/g, (letter) => {
    const code = letter.charCodeAt(0);
    return `\\u${code > 32767 ? code - 65536 : code}?`;
  });
}

export function blocksToRtf(blocks: readonly Block[]): string {
  const fonts = ['Calibri', 'Courier New', 'Symbol'];
  const colors = ['0563C1'];
  const indexOf = (list: string[], value: string) => {
    const known = list.indexOf(value);
    return known < 0 ? list.push(value) - 1 : known;
  };
  const counters = new Map<string, number>();

  const styled = (style: InlineStyle, text: string) => {
    const codes = [
      style.bold && '\\b', style.italic && '\\i', (style.underline || style.link) && '\\ul', style.strike && '\\strike',
      style.raised && `\\${style.raised}`,
      style.font && `\\f${indexOf(fonts, style.font.replace(/[;{}\\]/g, ''))}`,
      style.size && `\\fs${Math.round(style.size * 2)}`,
      (style.color || style.link) && `\\cf${indexOf(colors, style.color ?? '0563C1') + 1}`,
      style.background && `\\chcbpat${indexOf(colors, style.background) + 1}\\highlight${indexOf(colors, style.background) + 1}`,
    ].filter(Boolean).join('');
    const body = codes ? `{${codes} ${text}}` : text;
    return style.link ? `{\\field{\\*\\fldinst HYPERLINK "${escapeRtf(style.link)}"}{\\fldrslt ${body}}}` : body;
  };

  const piece = (item: Piece): string => {
    if (item.kind === 'break') return '\\line ';
    if (item.kind === 'text') return styled(item, escapeRtf(item.text));
    if (item.type === 'gif') return '';
    const hex = Array.from(item.data, (byte) => byte.toString(16).padStart(2, '0')).join('').replace(/.{1,128}/g, '$&\n');
    return `{\\*\\shppict{\\pict\\${item.type === 'png' ? 'png' : 'jpeg'}blip\\picwgoal${item.width * TWIPS_PER_PIXEL}\\pichgoal${item.height * TWIPS_PER_PIXEL}\n${hex}}}`;
  };

  const paragraph = (block: Paragraph, inTable: boolean, end: string): string => {
    let codes = '\\pard\\plain\\f0\\fs22';
    if (inTable) codes += '\\intbl';
    codes += inTable || block.list ? '\\sa40' : '\\sa140';
    if (block.align) codes += ALIGN[block.align];
    let marker = '';
    if (block.heading) codes += `\\s${block.heading}\\outlinelevel${block.heading - 1}\\sb200\\keepn\\b\\fs${HEADING_SIZES[block.heading - 1]}`;
    if (block.quote) codes += '\\li480\\ri480';
    if (block.list) {
      const { ordered, level, id } = block.list;
      codes += `\\fi-360\\li${720 + level * 360}`;
      if (ordered) {
        const key = `${id}-${level}`;
        const number = (counters.get(key) ?? 0) + 1;
        counters.set(key, number);
        [...counters.keys()].filter((name) => name.startsWith(`${id}-`) && Number(name.split('-')[1]) > level).forEach((name) => counters.delete(name));
        const text = level % 3 === 1 ? String.fromCharCode(96 + ((number - 1) % 26) + 1) : String(number);
        marker = `{\\pntext ${text}.\\tab}{\\*\\pn\\pnlvlbody\\pn${level % 3 === 1 ? 'lcltr' : 'dec'}\\pnstart1{\\pntxta .}}`;
      } else marker = '{\\pntext\\u8226?\\tab}{\\*\\pn\\pnlvlblt\\pnf2{\\pntxtb \\\'b7}}';
    }
    return `${codes} ${marker}${block.pieces.map(piece).join('')}${end}`;
  };

  const flat = (items: readonly Block[]): Paragraph[] => items.flatMap((block): Paragraph[] => {
    if (block.kind === 'paragraph') return [block];
    // RTF readers disagree about tables inside tables, so inner rows become lines of text.
    if (block.kind === 'table') return block.rows.map((row) => ({ kind: 'paragraph', pieces: row.flatMap((cell, index): Piece[] => [...(index ? [{ kind: 'text', text: '\t' } as Piece] : []), ...flat(cell.blocks).flatMap((inner) => inner.pieces)]) }));
    return [];
  });

  const parts = blocks.map((block): string => {
    if (block.kind === 'line') return '\\pard\\brdrb\\brdrs\\brdrw10\\brsp20\\sa140\\par';
    if (block.kind === 'page-break') return '\\page';
    if (block.kind === 'paragraph') return paragraph(block, false, '\\par');
    const shares = block.widths?.length === block.columns ? block.widths : Array.from({ length: block.columns }, () => 1 / block.columns);
    const rightEdge = (count: number) => Math.round(shares.slice(0, count).reduce((sum, share) => sum + share, 0) * PAGE_WIDTH * TWIPS_PER_PIXEL);
    const edge = block.borderless ? '' : ['t', 'l', 'b', 'r'].map((side) => `\\clbrdr${side}\\brdrs\\brdrw10`).join('');
    // Cells that reach down over several rows, by column.
    const reaching = new Map<number, number>();
    const rows = block.rows.map((row) => {
      let position = 0;
      let layout = '';
      let content = '';
      const cells = [...row];
      while (position < block.columns) {
        const left = reaching.get(position) ?? 0;
        let span = 1;
        if (left > 0) {
          reaching.set(position, left - 1);
          layout += `\\clvmrg${edge}`;
          content += '\\pard\\intbl\\cell';
        } else {
          const cell = cells.shift();
          span = Math.min(cell?.columns ?? 1, block.columns - position);
          if (cell && cell.rows > 1) {
            for (let offset = 0; offset < span; offset += 1) reaching.set(position + offset, cell.rows - 1);
            layout += '\\clvmgf';
          }
          layout += edge;
          const fill = cell?.background ?? (cell?.header && !block.borderless ? 'F2F4F7' : undefined);
          if (fill) layout += `\\clcbpat${indexOf(colors, fill) + 1}`;
          const inside = cell ? flat(cell.blocks) : [];
          content += inside.length ? inside.map((item, index) => paragraph(item, true, index === inside.length - 1 ? '\\cell' : '\\par')).join('\n') : '\\pard\\intbl\\cell';
        }
        position += span;
        layout += `\\cellx${rightEdge(position)}`;
      }
      return `\\trowd\\trgaph100\\trleft0${layout}\n${content}\\row`;
    });
    return `${rows.join('\n')}\n\\pard\\sa140\\par`;
  });

  const color = (hex: string) => `\\red${parseInt(hex.slice(0, 2), 16)}\\green${parseInt(hex.slice(2, 4), 16)}\\blue${parseInt(hex.slice(4), 16)};`;
  const styles = HEADING_SIZES.map((size, index) => `{\\s${index + 1}\\outlinelevel${index}\\sb200\\b\\fs${size} heading ${index + 1};}`).join('');
  return `{\\rtf1\\ansi\\ansicpg1252\\uc1\\deff0{\\fonttbl${fonts.map((font, index) => `{\\f${index}${font === 'Symbol' ? '\\fcharset2' : '\\fcharset0'} ${font};}`).join('')}}\n{\\colortbl;${colors.map(color).join('')}}\n{\\stylesheet{\\s0 Normal;}${styles}}\n\\paperw12240\\paperh15840\\margl1440\\margr1440\\margt1440\\margb1440\n${parts.join('\n')}}`;
}
