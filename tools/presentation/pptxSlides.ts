import type JSZip from 'jszip';

const PX = 9525;
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const IMAGE_TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', bmp: 'image/bmp' };

export interface SlideDeck {
  width: number;
  height: number;
  /** One complete picture of each slide, as HTML with fixed positions. */
  slides: string[];
  /** Kinds of content that could not be drawn. */
  missing: string[];
}

interface Part {
  path: string;
  xml: Element;
  links: Map<string, { type: string; target: string }>;
}

interface Context {
  slide: Part;
  layout: Part | null;
  master: Part | null;
  colors: Map<string, string>;
  map: Map<string, string>;
  fonts: { major: string; minor: string };
  defaults: Element | undefined;
}

interface Box { x: number; y: number; width: number; height: number; turn: number; flipX: boolean; flipY: boolean }

const kids = (node: Element | null | undefined, name?: string) => (node ? Array.from(node.children).filter((item) => !name || item.localName === name) : []);
const kid = (node: Element | null | undefined, ...names: string[]) => names.reduce<Element | undefined>((item, name) => (item ? kids(item, name)[0] : undefined), node ?? undefined);
const num = (node: Element | null | undefined, name: string, fallback = 0) => { const value = node?.getAttribute(name); return value === null || value === undefined || value === '' ? fallback : Number(value) || 0; };
const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const on = (value: string | null | undefined) => value === '1' || value === 'true';

function resolvePath(from: string, target: string): string {
  if (target.startsWith('/')) return target.slice(1);
  const parts = from.split('/').slice(0, -1);
  target.split('/').forEach((part) => { if (part === '..') parts.pop(); else if (part !== '.') parts.push(part); });
  return parts.join('/');
}

async function readPart(zip: JSZip, path: string): Promise<Part | null> {
  const text = await zip.file(path)?.async('string');
  if (!text) return null;
  const document = new DOMParser().parseFromString(text, 'application/xml');
  if (document.querySelector('parsererror')) return null;
  const links = new Map<string, { type: string; target: string }>();
  const relations = await zip.file(path.replace(/([^/]+)$/, '_rels/$1.rels'))?.async('string');
  if (relations) {
    kids(new DOMParser().parseFromString(relations, 'application/xml').documentElement).forEach((link) => {
      const external = link.getAttribute('TargetMode') === 'External';
      const target = link.getAttribute('Target') ?? '';
      links.set(link.getAttribute('Id') ?? '', { type: (link.getAttribute('Type') ?? '').split('/').pop() ?? '', target: external ? target : resolvePath(path, target) });
    });
  }
  return { path, xml: document.documentElement, links };
}

const linked = (part: Part | null, type: string) => [...(part?.links.values() ?? [])].find((link) => link.type === type)?.target;

/** Slide files in the order they are shown, which is not always the order of their names. */
export async function slidePaths(zip: JSZip): Promise<string[]> {
  const presentation = await readPart(zip, 'ppt/presentation.xml');
  const listed = kids(kid(presentation?.xml, 'sldIdLst')).map((item) => presentation!.links.get(item.getAttributeNS(R, 'id') ?? '')?.target ?? '').filter((path) => zip.file(path));
  if (listed.length) return listed;
  return Object.keys(zip.files).filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name)).sort((a, b) => Number(/(\d+)\.xml$/.exec(a)?.[1]) - Number(/(\d+)\.xml$/.exec(b)?.[1]));
}

function toHsl(hex: string): [number, number, number] {
  const [r, g, b] = [0, 2, 4].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const light = (max + min) / 2;
  const spread = max - min;
  if (!spread) return [0, 0, light];
  const hue = max === r ? ((g - b) / spread + 6) % 6 : max === g ? (b - r) / spread + 2 : (r - g) / spread + 4;
  return [hue * 60, spread / (1 - Math.abs(2 * light - 1)), light];
}

function fromHsl(hue: number, saturation: number, light: number): string {
  const spread = saturation * Math.min(light, 1 - light);
  return [0, 8, 4].map((offset) => {
    const step = (offset + hue / 30) % 12;
    return Math.round((light - spread * Math.max(-1, Math.min(step - 3, 9 - step, 1))) * 255).toString(16).padStart(2, '0');
  }).join('');
}

/** Reads a color with the changes PowerPoint applies to theme colors, such as "lighter 40%". */
function readColor(holder: Element | null | undefined, context: Context, inherited = ''): string {
  const node = kids(holder).find((item) => /Clr$/.test(item.localName));
  if (!node) return '';
  let hex = '';
  const value = node.getAttribute('val') ?? '';
  if (node.localName === 'srgbClr') hex = value;
  else if (node.localName === 'sysClr') hex = node.getAttribute('lastClr') ?? (value === 'window' ? 'ffffff' : '000000');
  else if (node.localName === 'schemeClr') {
    if (value === 'phClr') return inherited;
    hex = context.colors.get(context.map.get(value) ?? value) ?? '';
  } else if (node.localName === 'prstClr') hex = { black: '000000', white: 'ffffff', red: 'ff0000', green: '008000', blue: '0000ff', yellow: 'ffff00', gray: '808080' }[value] ?? '000000';
  if (!/^[0-9a-f]{6}$/i.test(hex)) return '';
  let alpha = 1;
  for (const change of kids(node)) {
    const amount = num(change, 'val') / 100000;
    let [hue, saturation, light] = toHsl(hex);
    if (change.localName === 'alpha') { alpha = amount; continue; }
    if (change.localName === 'lumMod') light *= amount;
    else if (change.localName === 'lumOff') light += amount;
    else if (change.localName === 'satMod') saturation *= amount;
    else if (change.localName === 'shade' || change.localName === 'tint') {
      // These two mix with black or white by the amount of light, not by the color number.
      const target = change.localName === 'shade' ? 0 : 1;
      hex = [0, 2, 4].map((index) => {
        const light = (parseInt(hex.slice(index, index + 2), 16) / 255) ** 2.2 * amount + target * (1 - amount);
        return Math.round(light ** (1 / 2.2) * 255).toString(16).padStart(2, '0');
      }).join('');
      continue;
    } else continue;
    hex = fromHsl(hue, Math.min(1, Math.max(0, saturation)), Math.min(1, Math.max(0, light)));
  }
  return alpha >= 1 ? `#${hex}` : `rgba(${[0, 2, 4].map((index) => parseInt(hex.slice(index, index + 2), 16)).join(',')},${alpha})`;
}

export async function drawPptx(data: ArrayBuffer): Promise<SlideDeck> {
  const zip = await (await import('jszip')).default.loadAsync(data);
  const presentation = await readPart(zip, 'ppt/presentation.xml');
  const paths = await slidePaths(zip);
  if (!presentation || !paths.length) throw new Error('This file does not contain readable PowerPoint slides.');
  const size = kid(presentation.xml, 'sldSz');
  const width = num(size, 'cx', 12192000) / PX;
  const height = num(size, 'cy', 6858000) / PX;
  const missing = new Set<string>();
  const parts = new Map<string, Part | null>();
  const open = async (path: string | undefined) => {
    if (!path) return null;
    if (!parts.has(path)) parts.set(path, await readPart(zip, path));
    return parts.get(path) ?? null;
  };
  const pictures = new Map<string, string>();
  const picture = async (part: Part, id: string | null | undefined): Promise<string> => {
    const link = part.links.get(id ?? '');
    const type = IMAGE_TYPES[link?.target.split('.').pop()?.toLowerCase() ?? ''];
    if (!link || !type || !zip.file(link.target)) {
      if (link) missing.add('some pictures');
      return '';
    }
    if (!pictures.has(link.target)) pictures.set(link.target, `data:${type};base64,${await zip.file(link.target)!.async('base64')}`);
    return pictures.get(link.target)!;
  };

  const readFill = async (properties: Element | undefined, part: Part, context: Context, inherited = ''): Promise<string | null> => {
    for (const fill of kids(properties)) {
      if (fill.localName === 'noFill') return '';
      if (fill.localName === 'solidFill') return readColor(fill, context, inherited);
      if (fill.localName === 'gradFill') {
        const stops = kids(kid(fill, 'gsLst')).map((stop) => `${readColor(stop, context, inherited) || 'transparent'} ${num(stop, 'pos') / 1000}%`);
        const angle = num(kid(fill, 'lin'), 'ang') / 60000 + 90;
        return kid(fill, 'path') ? `radial-gradient(circle,${stops.join(',')})` : `linear-gradient(${angle}deg,${stops.join(',')})`;
      }
      if (fill.localName === 'blipFill') {
        const source = await picture(part, kid(fill, 'blip')?.getAttributeNS(R, 'embed'));
        return source ? `center/100% 100% no-repeat url(${source})` : '';
      }
      if (fill.localName === 'pattFill') return readColor(kid(fill, 'bgClr'), context) || readColor(kid(fill, 'fgClr'), context);
    }
    return null;
  };

  const readLine = (line: Element | undefined, context: Context, style: Element | undefined): { color: string; width: number; dash: string } | null => {
    if (kid(line, 'noFill')) return null;
    const reference = kid(style, 'lnRef');
    const color = readColor(kid(line, 'solidFill'), context) || (reference && num(reference, 'idx') ? readColor(reference, context) : '');
    if (!color) return null;
    const thickness = Math.max(0.75, num(line, 'w', 9525) / PX);
    const dash = kid(line, 'prstDash')?.getAttribute('val') ?? 'solid';
    return { color, width: thickness, dash: dash === 'solid' ? '' : /dot/i.test(dash) && !/dash/i.test(dash) ? `${thickness} ${thickness * 2}` : `${thickness * 4} ${thickness * 3}` };
  };

  const readBox = (transform: Element | undefined): Box | null => {
    const offset = kid(transform, 'off');
    const extent = kid(transform, 'ext');
    if (!offset || !extent) return null;
    return { x: num(offset, 'x') / PX, y: num(offset, 'y') / PX, width: num(extent, 'cx') / PX, height: num(extent, 'cy') / PX, turn: num(transform, 'rot') / 60000, flipX: on(transform?.getAttribute('flipH')), flipY: on(transform?.getAttribute('flipV')) };
  };

  const placeholder = (shape: Element) => kid(kids(shape).find((item) => /^nv/.test(item.localName)), 'nvPr', 'ph');
  /** A placeholder takes its place and text styles from the layout, then from the master slide. */
  const parents = (shape: Element, context: Context): Element[] => {
    const mark = placeholder(shape);
    if (!mark) return [];
    const type = mark.getAttribute('type') ?? 'body';
    const index = mark.getAttribute('idx');
    const plain = (value: string) => (value === 'ctrTitle' ? 'title' : /^(?:subTitle|obj|body)$/.test(value) ? 'body' : value);
    const find = (part: Part | null, byIndex: boolean) => {
      const shapes = kids(kid(part?.xml, 'cSld', 'spTree'), 'sp').filter(placeholder);
      return (byIndex && index !== null ? shapes.find((item) => placeholder(item)!.getAttribute('idx') === index) : undefined)
        ?? shapes.find((item) => plain(placeholder(item)!.getAttribute('type') ?? 'body') === plain(type));
    };
    const layout = find(context.layout, true);
    const master = find(context.master, false);
    return [layout, master].filter((item): item is Element => Boolean(item));
  };

  const drawText = (body: Element | undefined, shape: Element, context: Context, table?: { color: string; bold: boolean }): { html: string; anchor: string; insets: number[]; vertical: string } => {
    const above = parents(shape, context);
    const type = placeholder(shape)?.getAttribute('type') ?? (placeholder(shape) ? 'body' : '');
    const kind = /title/i.test(type) ? 'titleStyle' : type && !/^(?:dt|ftr|sldNum)$/.test(type) ? 'bodyStyle' : 'otherStyle';
    const bodies = [body, ...above.map((item) => kid(item, 'txBody'))].filter((item): item is Element => Boolean(item));
    const bodyValue = (name: string) => bodies.map((item) => kid(item, 'bodyPr')?.getAttribute(name)).find((value) => value !== null && value !== undefined);
    const lists = [...bodies.map((item) => kid(item, 'lstStyle')), kid(context.master?.xml, 'txStyles', kind), context.defaults];
    const autofit = kid(bodies[0], 'bodyPr', 'normAutofit');
    const fontScale = num(autofit, 'fontScale', 100000) / 100000;
    const spaceCut = num(autofit, 'lnSpcReduction') / 100000;
    const styleColor = readColor(kid(shape, 'style', 'fontRef'), context);
    const counters: number[] = [];

    const paragraphs = kids(body, 'p').map((paragraph) => {
      const own = kid(paragraph, 'pPr');
      const level = Math.min(8, num(own, 'lvl'));
      const levels = [own, ...lists.map((list) => kid(list, `lvl${level + 1}pPr`) ?? undefined)].filter((item): item is Element => Boolean(item));
      const value = (name: string) => levels.map((item) => item.getAttribute(name)).find((item) => item !== null) ?? null;
      const setting = (...names: string[]) => levels.map((item) => kids(item).find((child) => names.includes(child.localName))).find(Boolean);
      const runDefaults = levels.map((item) => kid(item, 'defRPr')).filter((item): item is Element => Boolean(item));

      const styled = (properties: Element | undefined) => {
        const chain = [properties, ...runDefaults].filter((item): item is Element => Boolean(item));
        const get = (name: string) => chain.map((item) => item.getAttribute(name)).find((item) => item !== null) ?? null;
        const fontSize = (Number(get('sz') ?? 1800) / 100) * fontScale * (96 / 72);
        const face = chain.map((item) => kid(item, 'latin')?.getAttribute('typeface')).find(Boolean) ?? (kind === 'titleStyle' ? '+mj-lt' : '+mn-lt');
        const font = face.startsWith('+mj') ? context.fonts.major : face.startsWith('+mn') ? context.fonts.minor : face;
        const link = kid(properties, 'hlinkClick') ? context.colors.get('hlink') : '';
        const direct = readColor(kid(properties, 'solidFill'), context);
        const inherited = runDefaults.map((item) => readColor(kid(item, 'solidFill'), context)).find(Boolean);
        const color = direct || (link ? `#${link}` : '') || table?.color || styleColor || inherited || `#${context.colors.get(context.map.get('tx1') ?? 'dk1') ?? '000000'}`;
        const baseline = Number(get('baseline') ?? 0);
        const underline = link || (get('u') && get('u') !== 'none');
        const strike = get('strike') && get('strike') !== 'noStrike';
        const css = [
          `font-size:${(baseline ? fontSize * 0.65 : fontSize).toFixed(2)}px`, `color:${color}`, `font-family:${escapeHtml(`'${font.replace(/['";]/g, '')}'`)},Calibri,Carlito,Arial,sans-serif`,
          (on(get('b')) || table?.bold) && 'font-weight:700', on(get('i')) && 'font-style:italic',
          (underline || strike) && `text-decoration:${[underline && 'underline', strike && 'line-through'].filter(Boolean).join(' ')}`,
          baseline && `position:relative;top:${(-baseline / 100000 * fontSize).toFixed(1)}px`,
          get('cap') === 'all' && 'text-transform:uppercase',
        ].filter(Boolean).join(';');
        return { css, fontSize, color };
      };

      let visible = false;
      let first: ReturnType<typeof styled> | undefined;
      const runs = kids(paragraph).map((run) => {
        if (run.localName === 'br') return '<br>';
        if (run.localName !== 'r' && run.localName !== 'fld') return '';
        const text = kid(run, 't')?.textContent ?? '';
        const look = styled(kid(run, 'rPr'));
        first ??= look;
        if (text) visible = true;
        return `<span style="${look.css}">${escapeHtml(text)}</span>`;
      }).join('');
      first ??= styled(kid(paragraph, 'endParaRPr'));

      const left = Number(value('marL') ?? 0) / PX;
      const indent = Number(value('indent') ?? 0) / PX;
      const bullet = setting('buNone', 'buChar', 'buAutoNum', 'buBlip');
      let mark = '';
      if (visible && bullet && bullet.localName !== 'buNone') {
        let sign = '\u2022';
        if (bullet.localName === 'buAutoNum') {
          counters.length = level + 1;
          counters[level] = (counters[level] ?? num(bullet, 'startAt', 1) - 1) + 1;
          const style = bullet.getAttribute('type') ?? '';
          const text = /^alpha/i.test(style) ? String.fromCharCode((/^alphaUc/.test(style) ? 65 : 97) + ((counters[level] - 1) % 26)) : String(counters[level]);
          sign = /ParenR$/.test(style) ? `${text})` : /ParenBoth$/.test(style) ? `(${text})` : `${text}.`;
        } else if (bullet.localName === 'buChar') {
          const character = bullet.getAttribute('char') ?? '\u2022';
          const symbolFont = /wingdings|symbol|webdings/i.test(setting('buFont')?.getAttribute('typeface') ?? '');
          sign = /[\uf000-\uf0ff]/.test(character) || (symbolFont && character !== '\u2022') ? '\u25aa' : character;
        }
        const color = readColor(setting('buClr'), context) || first.color;
        mark = `<span style="display:inline-block;width:${Math.max(0, -indent).toFixed(1)}px;${indent >= 0 ? 'margin-right:.4em;' : ''}font-size:${first.fontSize.toFixed(2)}px;color:${color};text-indent:0">${escapeHtml(sign)}</span>`;
      } else if (visible) counters.length = Math.min(counters.length, level);

      const space = (name: string) => {
        const points = kid(setting(name), 'spcPts');
        const percent = kid(setting(name), 'spcPct');
        return points ? (num(points, 'val') / 100) * (96 / 72) * fontScale : percent ? (num(percent, 'val') / 100000) * first!.fontSize * 1.2 : 0;
      };
      const lines = setting('lnSpc');
      const lineHeight = kid(lines, 'spcPts') ? `${(num(kid(lines, 'spcPts'), 'val') / 100) * (96 / 72)}px` : String((((num(kid(lines, 'spcPct'), 'val', 100000) / 100000) - spaceCut) * 1.2).toFixed(3));
      const align = { ctr: 'center', r: 'right', just: 'justify' }[value('algn') ?? ''] ?? 'left';
      return `<p style="margin:${space('spcBef').toFixed(1)}px 0 ${space('spcAft').toFixed(1)}px;padding-left:${left.toFixed(1)}px;text-indent:${mark ? indent.toFixed(1) : visible && indent > 0 ? indent.toFixed(1) : 0}px;text-align:${align};line-height:${lineHeight};min-height:${(first.fontSize * 1.2).toFixed(1)}px"${on(value('rtl')) ? ' dir="rtl"' : ''}>${mark}${runs}</p>`;
    });
    const inset = (name: string, fallback: number) => Number(bodyValue(name) ?? fallback) / PX;
    return {
      html: paragraphs.join(''),
      anchor: { ctr: 'center', b: 'flex-end' }[bodyValue('anchor') ?? ''] ?? 'flex-start',
      insets: [inset('tIns', 45720), inset('rIns', 91440), inset('bIns', 45720), inset('lIns', 91440)],
      vertical: bodyValue('vert') ?? 'horz',
    };
  };

  /** Outline of a shape as an SVG path in its own size, or '' when a plain box is right. */
  const outline = (properties: Element | undefined, box: Box): string => {
    const { width: w, height: h } = box;
    const custom = kid(properties, 'custGeom', 'pathLst');
    if (custom) {
      return kids(custom, 'path').map((path) => {
        const scaleX = w / (num(path, 'w') || w * PX);
        const scaleY = h / (num(path, 'h') || h * PX);
        return kids(path).map((step) => {
          const points = kids(step, 'pt').map((point) => `${(num(point, 'x') * scaleX).toFixed(2)} ${(num(point, 'y') * scaleY).toFixed(2)}`).join(' ');
          return { moveTo: `M${points}`, lnTo: `L${points}`, cubicBezTo: `C${points}`, quadBezTo: `Q${points}`, close: 'Z' }[step.localName] ?? '';
        }).join('');
      }).join('');
    }
    const geometry = kid(properties, 'prstGeom');
    const adjust = (index: number, fallback: number) => { const guide = kids(kid(geometry, 'avLst'), 'gd')[index]?.getAttribute('fmla'); return guide ? Number(guide.replace('val ', '')) / 100000 : fallback; };
    const small = Math.min(w, h);
    switch (geometry?.getAttribute('prst')) {
      case 'ellipse': return `M0 ${h / 2}A${w / 2} ${h / 2} 0 1 1 ${w} ${h / 2}A${w / 2} ${h / 2} 0 1 1 0 ${h / 2}Z`;
      case 'roundRect': { const r = small * Math.min(0.5, adjust(0, 0.16667)); return `M${r} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${r}A${r} ${r} 0 0 1 0 ${h - r}V${r}A${r} ${r} 0 0 1 ${r} 0Z`; }
      case 'triangle': return `M${w * adjust(0, 0.5)} 0L${w} ${h}L0 ${h}Z`;
      case 'rtTriangle': return `M0 0L${w} ${h}L0 ${h}Z`;
      case 'diamond': return `M${w / 2} 0L${w} ${h / 2}L${w / 2} ${h}L0 ${h / 2}Z`;
      case 'parallelogram': { const d = small * adjust(0, 0.25); return `M${d} 0H${w}L${w - d} ${h}H0Z`; }
      case 'hexagon': { const d = small * adjust(0, 0.25); return `M${d} 0H${w - d}L${w} ${h / 2}L${w - d} ${h}H${d}L0 ${h / 2}Z`; }
      case 'chevron': { const d = small * adjust(0, 0.5); return `M0 0H${w - d}L${w} ${h / 2}L${w - d} ${h}H0L${d} ${h / 2}Z`; }
      case 'homePlate': { const d = small * adjust(0, 0.5); return `M0 0H${w - d}L${w} ${h / 2}L${w - d} ${h}H0Z`; }
      case 'rightArrow': { const d = small * adjust(1, 0.5); const t = (h * (1 - adjust(0, 0.5))) / 2; return `M0 ${t}H${w - d}V0L${w} ${h / 2}L${w - d} ${h}V${h - t}H0Z`; }
      case 'leftArrow': { const d = small * adjust(1, 0.5); const t = (h * (1 - adjust(0, 0.5))) / 2; return `M${w} ${t}H${d}V0L0 ${h / 2}L${d} ${h}V${h - t}H${w}Z`; }
      case 'downArrow': { const d = small * adjust(1, 0.5); const t = (w * (1 - adjust(0, 0.5))) / 2; return `M${t} 0V${h - d}H0L${w / 2} ${h}L${w} ${h - d}H${w - t}V0Z`; }
      case 'line': case 'straightConnector1': return `M0 0L${w} ${h}`;
      default: return '';
    }
  };

  const place = (box: Box, extra = '') => {
    const turns = [box.turn && `rotate(${box.turn}deg)`].filter(Boolean).join(' ');
    return `position:absolute;left:${box.x.toFixed(2)}px;top:${box.y.toFixed(2)}px;width:${box.width.toFixed(2)}px;height:${box.height.toFixed(2)}px;${turns ? `transform:${turns};` : ''}${extra}`;
  };

  const drawTable = async (table: Element, frame: Box, shape: Element, part: Part, context: Context): Promise<string> => {
    const columns = kids(kid(table, 'tblGrid'), 'gridCol').map((column) => num(column, 'w') / PX);
    const properties = kid(table, 'tblPr');
    const styleId = kid(properties, 'tableStyleId')?.textContent ?? '';
    // These two built-in styles have no colors. The others are close to the default one.
    const colored = Boolean(styleId) && !/^\{(?:5940675A|2D5ABB26)/i.test(styleId);
    const accent = context.colors.get('accent1') ?? '4472c4';
    const [hue, saturation] = toHsl(accent);
    const rows = await Promise.all(kids(table, 'tr').map(async (row, rowIndex) => {
      const header = on(properties?.getAttribute('firstRow')) && rowIndex === 0;
      const band = on(properties?.getAttribute('bandRow')) && (rowIndex - (on(properties?.getAttribute('firstRow')) ? 1 : 0)) % 2 === 0;
      const cells = await Promise.all(kids(row, 'tc').map(async (cell, index) => {
        if (on(cell.getAttribute('hMerge')) || on(cell.getAttribute('vMerge'))) return '';
        const cellProperties = kid(cell, 'tcPr');
        const own = await readFill(cellProperties, part, context);
        const fill = own ?? (colored ? (header ? `#${accent}` : `#${fromHsl(hue, saturation, band ? 0.87 : 0.94)}`) : '');
        const bold = header && colored;
        const text = drawText(kid(cell, 'txBody'), shape, context, { color: bold ? '#ffffff' : '', bold });
        const border = ['lnT', 'lnR', 'lnB', 'lnL'].map((side, position) => {
          const line = kid(cellProperties, side) ? readLine(kid(cellProperties, side), context, undefined) : null;
          const color = line?.color ?? (colored ? '#ffffff' : styleId && /^\{5940675A/i.test(styleId) ? '#000000' : '');
          return color ? `border-${['top', 'right', 'bottom', 'left'][position]}:${(line?.width ?? 1).toFixed(1)}px solid ${color};` : '';
        }).join('');
        const span = num(cell, 'gridSpan', 1);
        const down = num(cell, 'rowSpan', 1);
        const align = { ctr: 'middle', b: 'bottom' }[cellProperties?.getAttribute('anchor') ?? ''] ?? 'top';
        const cellWidth = columns.slice(index, index + span).reduce((sum, value) => sum + value, 0);
        const inset = (name: string, fallback: number) => (num(cellProperties, name, fallback) / PX).toFixed(1);
        return `<td${span > 1 ? ` colspan="${span}"` : ''}${down > 1 ? ` rowspan="${down}"` : ''} style="box-sizing:border-box;width:${cellWidth.toFixed(1)}px;padding:${inset('marT', 45720)}px ${inset('marR', 91440)}px ${inset('marB', 45720)}px ${inset('marL', 91440)}px;vertical-align:${align};${fill ? `background:${fill};` : ''}${border}">${text.html}</td>`;
      }));
      return `<tr style="height:${(num(row, 'h') / PX).toFixed(1)}px">${cells.join('')}</tr>`;
    }));
    return `<div style="${place(frame)}"><table style="border-collapse:collapse;table-layout:fixed;width:${columns.reduce((sum, value) => sum + value, 0).toFixed(1)}px">${rows.join('')}</table></div>`;
  };

  const drawShapes = async (tree: Element | undefined, part: Part, context: Context, isSlide: boolean): Promise<string> => {
    const drawn: string[] = [];
    for (const original of kids(tree)) {
      let shape = original;
      if (shape.localName === 'AlternateContent') {
        const choice = kids(kid(shape, 'Fallback'))[0] ?? kids(kid(shape, 'Choice'))[0];
        if (!choice) continue;
        shape = choice;
      }
      const hidden = kid(kids(shape).find((item) => /^nv/.test(item.localName)), 'cNvPr')?.getAttribute('hidden');
      if (on(hidden) || (!isSlide && placeholder(shape))) continue;
      const properties = kid(shape, 'spPr') ?? kid(shape, 'grpSpPr');

      if (shape.localName === 'grpSp') {
        const transform = kid(properties, 'xfrm');
        const box = readBox(transform);
        const inside = await drawShapes(shape, part, context, isSlide);
        if (!box) { drawn.push(inside); continue; }
        const childOffset = kid(transform, 'chOff');
        const childSize = kid(transform, 'chExt');
        const scaleX = box.width / (num(childSize, 'cx') / PX || box.width);
        const scaleY = box.height / (num(childSize, 'cy') / PX || box.height);
        drawn.push(`<div style="${place(box)}"><div style="position:absolute;left:0;top:0;transform-origin:0 0;transform:scale(${scaleX},${scaleY}) translate(${-num(childOffset, 'x') / PX}px,${-num(childOffset, 'y') / PX}px)">${inside}</div></div>`);
        continue;
      }

      const above = parents(shape, context);
      const box = readBox(kid(shape, 'xfrm') ?? kid(properties, 'xfrm')) ?? above.map((item) => readBox(kid(item, 'spPr', 'xfrm'))).find(Boolean);
      if (!box) continue;
      if (shape.localName === 'graphicFrame') {
        const graphic = kid(shape, 'graphic', 'graphicData');
        const table = kid(graphic, 'tbl');
        if (table) drawn.push(await drawTable(table, box, shape, part, context));
        else {
          const fallback = graphic && Array.from(graphic.getElementsByTagName('*')).find((item) => item.localName === 'blip');
          const source = fallback ? await picture(part, fallback.getAttributeNS(R, 'embed')) : '';
          if (source) drawn.push(`<img alt="" src="${source}" style="${place(box)}">`);
          else missing.add('charts and diagrams');
        }
        continue;
      }

      const flip = box.flipX || box.flipY ? `transform:scale(${box.flipX ? -1 : 1},${box.flipY ? -1 : 1});` : '';
      if (shape.localName === 'pic') {
        const fill = kid(shape, 'blipFill');
        const source = await picture(part, kid(fill, 'blip')?.getAttributeNS(R, 'embed'));
        if (!source) continue;
        const crop = kid(fill, 'srcRect');
        const [left, top, right, bottom] = ['l', 't', 'r', 'b'].map((side) => num(crop, side) / 100000);
        const across = 1 / Math.max(0.01, 1 - left - right);
        const down = 1 / Math.max(0.01, 1 - top - bottom);
        const round = /^(?:ellipse|roundRect)$/.exec(kid(properties, 'prstGeom')?.getAttribute('prst') ?? '')?.[0];
        const alt = kid(shape, 'nvPicPr', 'cNvPr')?.getAttribute('descr') ?? '';
        drawn.push(`<div style="${place(box, `overflow:hidden;${round === 'ellipse' ? 'border-radius:50%;' : round ? `border-radius:${Math.min(box.width, box.height) * 0.16}px;` : ''}`)}"><img alt="${escapeHtml(alt)}" src="${source}" style="position:absolute;max-width:none;left:${(-left * across * 100).toFixed(2)}%;top:${(-top * down * 100).toFixed(2)}%;width:${(across * 100).toFixed(2)}%;height:${(down * 100).toFixed(2)}%;${flip}"></div>`);
        continue;
      }
      if (shape.localName !== 'sp' && shape.localName !== 'cxnSp') continue;

      const style = kid(shape, 'style');
      const reference = kid(style, 'fillRef');
      const fill = await readFill(properties, part, context)
        ?? (await Promise.all(above.map((item) => readFill(kid(item, 'spPr'), context.layout ?? part, context)))).find((item) => item !== null)
        ?? (reference && num(reference, 'idx') ? readColor(reference, context) : '');
      const line = readLine(kid(properties, 'ln') ?? above.map((item) => kid(item, 'spPr', 'ln')).find(Boolean), context, style);
      const path = outline(properties, box) || (line || fill ? `M0 0H${box.width}V${box.height}H0Z` : '');
      let shapeHtml = '';
      if (path && (fill || line)) {
        const isLine = /^M0 0L[^Z]*$/.test(path) || shape.localName === 'cxnSp';
        const flat = !fill || /^(?:#|rgba)/.test(fill);
        const stroke = line ? ` stroke="${line.color}" stroke-width="${line.width.toFixed(2)}"${line.dash ? ` stroke-dasharray="${line.dash}"` : ''}` : '';
        if (!flat && !isLine) shapeHtml += `<div style="position:absolute;inset:0;background:${fill};clip-path:path('${path}');${flip}"></div>`;
        shapeHtml += `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.max(1, box.width).toFixed(2)}" height="${Math.max(1, box.height).toFixed(2)}" style="position:absolute;left:0;top:0;overflow:visible;${flip}"><path d="${path}" fill="${flat && fill && !isLine ? fill : 'none'}"${stroke}/></svg>`;
      }
      const body = kid(shape, 'txBody');
      if (body && Array.from(body.getElementsByTagName('*')).some((item) => item.localName === 't' && item.textContent)) {
        const text = drawText(body, shape, context);
        const sideways = text.vertical === 'vert270' ? 'writing-mode:vertical-rl;transform:rotate(180deg);' : /^vert/.test(text.vertical) ? 'writing-mode:vertical-rl;' : '';
        shapeHtml += `<div style="position:absolute;inset:0;box-sizing:border-box;padding:${text.insets.map((value) => `${value.toFixed(1)}px`).join(' ')};display:flex;flex-direction:column;justify-content:${text.anchor};${sideways}"><div style="${kid(body, 'bodyPr')?.getAttribute('wrap') === 'none' ? 'white-space:nowrap;' : ''}">${text.html}</div></div>`;
      }
      if (shapeHtml) drawn.push(`<div style="${place(box)}">${shapeHtml}</div>`);
    }
    return drawn.join('');
  };

  const slides: string[] = [];
  for (const path of paths) {
    const slide = await open(path);
    if (!slide) continue;
    const layout = await open(linked(slide, 'slideLayout'));
    const master = await open(linked(layout, 'slideMaster'));
    const theme = await open(linked(master, 'theme'));
    const elements = kid(theme?.xml, 'themeElements');
    const colors = new Map(kids(kid(elements, 'clrScheme')).map((entry) => [entry.localName, (kids(entry)[0]?.getAttribute('lastClr') ?? kids(entry)[0]?.getAttribute('val') ?? '000000').toLowerCase()]));
    const override = kid(slide.xml, 'clrMapOvr', 'overrideClrMapping') ?? kid(layout?.xml, 'clrMapOvr', 'overrideClrMapping') ?? kid(master?.xml, 'clrMap');
    const map = new Map(Array.from(override?.attributes ?? []).map((attribute) => [attribute.name, attribute.value]));
    const font = (name: string) => kid(elements, 'fontScheme', name, 'latin')?.getAttribute('typeface') || 'Calibri';
    const context: Context = { slide, layout, master, colors, map, fonts: { major: font('majorFont'), minor: font('minorFont') }, defaults: kid(presentation.xml, 'defaultTextStyle') };

    let background = '#ffffff';
    for (const part of [slide, layout, master]) {
      const holder = kid(part?.xml, 'cSld', 'bg');
      if (!part || !holder) continue;
      const reference = kid(holder, 'bgRef');
      background = (reference ? readColor(reference, context) : await readFill(kid(holder, 'bgPr'), part, context)) || '#ffffff';
      break;
    }
    const shows = (part: Part | null) => part?.xml.getAttribute('showMasterSp') !== '0';
    const layers = [
      master && shows(slide) && shows(layout) ? await drawShapes(kid(master.xml, 'cSld', 'spTree'), master, context, false) : '',
      layout && shows(slide) ? await drawShapes(kid(layout.xml, 'cSld', 'spTree'), layout, context, false) : '',
      await drawShapes(kid(slide.xml, 'cSld', 'spTree'), slide, context, true),
    ];
    slides.push(`<div class="deck-slide" style="position:relative;overflow:hidden;width:${width.toFixed(2)}px;height:${height.toFixed(2)}px;background:${background}">${layers.join('')}</div>`);
  }
  if (!slides.length) throw new Error('This file does not contain readable PowerPoint slides.');
  return { width, height, slides, missing: [...missing] };
}

export interface SlideText {
  title: string;
  /** Every paragraph with text on the slide, in reading order. */
  paragraphs: string[];
}

const textParagraphs = (xml: Document) => Array.from(xml.getElementsByTagNameNS('http://schemas.openxmlformats.org/drawingml/2006/main', 'p')).filter((paragraph) => kids(paragraph, 'r').some((run) => kid(run, 't')?.textContent?.trim()));

export async function readSlideTexts(data: ArrayBuffer): Promise<string[][]> {
  const zip = await (await import('jszip')).default.loadAsync(data);
  const texts: string[][] = [];
  for (const path of await slidePaths(zip)) {
    const xml = new DOMParser().parseFromString(await zip.file(path)!.async('string'), 'application/xml');
    texts.push(textParagraphs(xml).map((paragraph) => kids(paragraph).map((run) => (run.localName === 'br' ? ' ' : kid(run, 't')?.textContent ?? '')).join('')));
  }
  return texts;
}

/** Writes changed words back into the original file, so its design, pictures and charts stay as they were. */
export async function saveSlideTexts(data: ArrayBuffer, texts: readonly (readonly string[])[]): Promise<Blob> {
  const zip = await (await import('jszip')).default.loadAsync(data);
  for (const [slide, path] of (await slidePaths(zip)).entries()) {
    const xml = new DOMParser().parseFromString(await zip.file(path)!.async('string'), 'application/xml');
    let changed = false;
    textParagraphs(xml).forEach((paragraph, index) => {
      const next = texts[slide]?.[index];
      const before = kids(paragraph).map((run) => (run.localName === 'br' ? ' ' : kid(run, 't')?.textContent ?? '')).join('');
      if (next === undefined || next === before) return;
      changed = true;
      kids(paragraph, 'br').forEach((mark) => mark.remove());
      kids(paragraph, 'fld').forEach((field) => field.remove());
      const runs = kids(paragraph, 'r');
      // The new words take the look of the longest part of the old line.
      const main = runs.reduce((best, run) => ((kid(run, 't')?.textContent?.length ?? 0) > (kid(best, 't')?.textContent?.length ?? 0) ? run : best), runs[0]);
      kid(main, 't')!.textContent = next;
      runs.forEach((run) => { if (run !== main) run.remove(); });
    });
    if (changed) zip.file(path, new XMLSerializer().serializeToString(xml));
  }
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
}
