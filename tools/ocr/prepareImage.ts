/** Gets a picture ready for reading: straight, large enough, dark text on white, and without table lines. */
export interface PreparedImage {
  canvas: HTMLCanvasElement;
  /** Edges of the table rows and columns, when the picture shows a table with lines. */
  grid: { rows: number[]; columns: number[] } | null;
}

interface Box { left: number; right: number; top: number; bottom: number }

const WORKING_SIZE = 2200;

function drawn(source: HTMLCanvasElement, scale: number, angle = 0): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  const context = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  if (!context) throw new Error('This browser could not prepare the picture.');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = 'high';
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate(angle);
  context.drawImage(source, -canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height);
  return canvas;
}

function grayOf(canvas: HTMLCanvasElement): Uint8Array {
  const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
  const gray = new Uint8Array(canvas.width * canvas.height);
  for (let index = 0; index < gray.length; index += 1) gray[index] = (data[index * 4] * 77 + data[index * 4 + 1] * 150 + data[index * 4 + 2] * 29) >> 8;
  return gray;
}

/** The slant of the text lines, in radians. A straight page has the sharpest change between lines and gaps. */
function slant(canvas: HTMLCanvasElement): number {
  const small = drawn(canvas, Math.min(1, 700 / Math.max(canvas.width, canvas.height)));
  const { width, height } = small;
  const gray = grayOf(small);
  const points: number[] = [];
  for (let y = 1; y < height; y += 1) for (let x = 0; x < width; x += 1) if (gray[(y - 1) * width + x] - gray[y * width + x] > 40) points.push(x - width / 2, y);
  if (points.length < 200) return 0;
  const score = (degrees: number) => {
    const slope = Math.tan((degrees * Math.PI) / 180);
    const rows = new Float64Array(height * 2);
    for (let index = 0; index < points.length; index += 2) rows[Math.round(points[index + 1] - points[index] * slope + height / 2)] += 1;
    return rows.reduce((sum, value) => sum + value * value, 0);
  };
  let best = 0;
  let bestScore = score(0) * 1.03;
  for (let degrees = -5; degrees <= 5; degrees += 0.25) {
    const value = score(degrees);
    if (value > bestScore) { best = degrees; bestScore = value; }
  }
  return (best * Math.PI) / 180;
}

/** Joins nearby positions, and keeps those that enough of the line covers. */
function edgesOf(runs: { at: number; from: number; to: number }[], needed: number): { at: number; from: number; to: number }[] {
  const groups: { at: number; weight: number; from: number; to: number }[] = [];
  [...runs].sort((a, b) => a.at - b.at).forEach((run) => {
    const last = groups[groups.length - 1];
    const length = run.to - run.from;
    if (last && run.at - last.at / last.weight <= 14) {
      last.at += run.at * length;
      last.weight += length;
      last.from = Math.min(last.from, run.from);
      last.to = Math.max(last.to, run.to);
    } else groups.push({ at: run.at * length, weight: length, from: run.from, to: run.to });
  });
  const longest = Math.max(0, ...groups.map((group) => group.to - group.from));
  return groups.filter((group) => group.to - group.from >= Math.max(needed, longest * 0.5)).map((group) => ({ at: group.at / group.weight, from: group.from, to: group.to }));
}

export function prepareImage(source: HTMLCanvasElement): PreparedImage {
  const grow = Math.min(3, Math.max(1, WORKING_SIZE / Math.max(source.width, source.height)));
  const upright = -slant(source);
  const canvas = drawn(source, grow, Math.abs(upright) < 0.004 ? 0 : upright);
  const { width, height } = canvas;
  const gray = grayOf(canvas);

  // Dark bands with light text, such as the first row of a table, are turned into dark text on white.
  const longRow = Math.max(90, Math.round(width / 14));
  const done = new Uint8Array(gray.length);
  const bands: Box[] = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const start = x;
      while (x < width && gray[y * width + x] < 130 && !done[y * width + x]) x += 1;
      if (x - start < longRow) continue;
      let bottom = y;
      for (let row = y; row < height; row += 1) {
        let dark = 0;
        for (let column = start; column < x; column += 1) if (gray[row * width + column] < 130) dark += 1;
        if (dark < (x - start) * 0.5) break;
        bottom = row;
      }
      for (let row = y; row <= bottom; row += 1) done.fill(1, row * width + start, row * width + x);
      if (bottom - y >= 16 && bottom - y <= height * 0.2) bands.push({ left: start, right: x, top: y, bottom });
    }
  }
  bands.forEach((band) => {
    for (let y = band.top; y <= band.bottom; y += 1) for (let x = band.left; x < band.right; x += 1) gray[y * width + x] = 255 - gray[y * width + x];
  });

  // A table line is a thin mark that is darker than the paper on both of its sides.
  const reach = 7;
  const rowRuns: { at: number; from: number; to: number }[] = [];
  const columnRuns: { at: number; from: number; to: number }[] = [];
  const erase: Box[] = [];
  const scan = (length: number, across: number, step: number, side: number, minimum: number, runs: typeof rowRuns, vertical: boolean) => {
    for (let line = reach; line < across - reach; line += 1) {
      let from = -1;
      let missed = 0;
      for (let at = 0; at <= length; at += 1) {
        const index = line * side + at * step;
        const value = at < length ? gray[index] : 255;
        const marked = at < length && gray[index - reach * side] - value > 14 && gray[index + reach * side] - value > 14;
        if (marked) {
          if (from < 0) from = at;
          missed = 0;
        } else if (from >= 0) {
          missed += 1;
          if (missed > 6 || at === length) {
            const to = at - missed + 1;
            if (to - from >= minimum) {
              runs.push({ at: line, from, to });
              erase.push(vertical ? { left: line - 1, right: line + 2, top: from, bottom: to } : { left: from, right: to, top: line - 1, bottom: line + 1 });
            }
            from = -1;
            missed = 0;
          }
        }
      }
    }
  };
  scan(width, height, 1, width, longRow, rowRuns, false);
  scan(height, width, width, 1, Math.max(100, Math.round(height / 22)), columnRuns, true);
  erase.forEach((box) => {
    for (let y = Math.max(0, box.top); y <= Math.min(height - 1, box.bottom); y += 1) gray.fill(255, y * width + Math.max(0, box.left), y * width + Math.min(width, box.right));
  });

  // Lines of a table touch each other. Lines elsewhere on the page do not belong to it.
  const upLines = edgesOf(columnRuns, height * 0.04);
  const tableTop = Math.min(...upLines.map((line) => line.from)) - 12;
  const tableBottom = Math.max(...upLines.map((line) => line.to)) + 12;
  const rows = edgesOf(rowRuns.filter((run) => run.at >= tableTop && run.at <= tableBottom), width * 0.12).map((line) => line.at);
  const columns = upLines.map((line) => line.at);
  let grid: PreparedImage['grid'] = null;
  if (rows.length >= 2 && columns.length >= 2) {
    const inside = rowRuns.filter((run) => run.at >= tableTop && run.at <= tableBottom);
    const left = Math.min(...inside.map((run) => run.from));
    const right = Math.max(...inside.map((run) => run.to));
    const add = (list: number[], value: number, gap: number) => { if (list.every((item) => Math.abs(item - value) > gap)) list.push(value); };
    [left, right].forEach((edge) => add(columns, edge, 40));
    bands.filter((band) => band.right - band.left > (right - left) * 0.1 && band.top < tableBottom && band.bottom > tableTop - 24).forEach((band) => { add(rows, band.top, 14); add(rows, band.bottom, 14); });
    [rows, columns].forEach((list) => list.sort((a, b) => a - b));
    if (rows.length >= 3) grid = { rows, columns };
  }

  const context = canvas.getContext('2d')!;
  const clean = context.createImageData(width, height);
  for (let index = 0; index < gray.length; index += 1) {
    clean.data[index * 4] = clean.data[index * 4 + 1] = clean.data[index * 4 + 2] = gray[index];
    clean.data[index * 4 + 3] = 255;
  }
  context.putImageData(clean, 0, 0);
  return { canvas, grid };
}

/** One table cell on its own, enlarged, with space around it. Empty cells give null. */
export function cellImage(canvas: HTMLCanvasElement, box: { left: number; top: number; right: number; bottom: number }): HTMLCanvasElement | null {
  const inset = 5;
  const width = Math.round(box.right - box.left) - inset * 2;
  const height = Math.round(box.bottom - box.top) - inset * 2;
  if (width < 8 || height < 8) return null;
  const { data } = canvas.getContext('2d')!.getImageData(Math.round(box.left) + inset, Math.round(box.top) + inset, width, height);
  let left = width, right = 0, top = height, bottom = 0, ink = 0;
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
    if (data[(y * width + x) * 4] > 130) continue;
    ink += 1;
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  if (ink < 25 || bottom - top < 8) return null;
  const margin = 28;
  const cell = document.createElement('canvas');
  cell.width = right - left + 1 + margin * 2;
  cell.height = bottom - top + 1 + margin * 2;
  const context = cell.getContext('2d', { alpha: false })!;
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, cell.width, cell.height);
  context.drawImage(canvas, Math.round(box.left) + inset + left, Math.round(box.top) + inset + top, right - left + 1, bottom - top + 1, margin, margin, right - left + 1, bottom - top + 1);
  return cell;
}
