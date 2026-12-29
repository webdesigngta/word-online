export interface DrawArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

const CONTROL_LETTERS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g;

let nativeDrawing: Promise<boolean> | undefined;

async function drawSvg(xml: string, width: number, height: number): Promise<HTMLCanvasElement> {
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not draw this page.');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  return canvas;
}

/** Checks once that this browser can turn a page into a picture by itself. Safari cannot be relied on for pages with pictures. */
function canDrawNatively(): Promise<boolean> {
  nativeDrawing ??= (async () => {
    if (/apple/i.test(navigator.vendor)) return false;
    try {
      const canvas = await drawSvg('<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><foreignObject width="8" height="8"><div xmlns="http://www.w3.org/1999/xhtml" style="width:8px;height:8px;background:#f00"></div></foreignObject></svg>', 8, 8);
      const [red, green] = canvas.getContext('2d')!.getImageData(4, 4, 1, 1).data;
      return red > 200 && green < 60;
    } catch {
      return false;
    }
  })();
  return nativeDrawing;
}

/** Draws one area of a hidden frame. Positions are in the frame's own pixels. */
export async function drawFrameArea(frame: HTMLIFrameElement, area: DrawArea, scale: number): Promise<HTMLCanvasElement> {
  const inner = frame.contentDocument!;
  const width = Math.max(1, Math.round(area.width * scale));
  const height = Math.max(1, Math.round(area.height * scale));
  if (await canDrawNatively()) {
    try {
      const page = new XMLSerializer().serializeToString(inner.documentElement).replace(CONTROL_LETTERS, '');
      const fullWidth = frame.clientWidth;
      const fullHeight = Math.ceil(inner.documentElement.getBoundingClientRect().height) + 2;
      return await drawSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${area.x} ${area.y} ${area.width} ${area.height}" preserveAspectRatio="none"><foreignObject x="0" y="0" width="${fullWidth}" height="${fullHeight}">${page}</foreignObject></svg>`, width, height);
    } catch {
      // The slower way below still works.
    }
  }
  const { default: html2canvas } = await import('html2canvas');
  const box = inner.body.getBoundingClientRect();
  return html2canvas(inner.body, {
    scale, backgroundColor: '#ffffff', logging: false, useCORS: false,
    x: area.x - box.left, y: area.y - box.top, width: area.width, height: area.height,
    windowWidth: frame.clientWidth, windowHeight: Math.ceil(box.height), scrollX: 0, scrollY: 0,
  });
}
