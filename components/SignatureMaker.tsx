'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Eraser, ImageUp, PenLine, Type } from 'lucide-react';

export interface Signature { data: Uint8Array; url: string; ratio: number }

const INKS = [['Blue ink', '#1a3fa8'], ['Black ink', '#111827']] as const;
const STYLES = [['Doc321 Caveat', 'caveat'], ['Doc321 Dancing', 'dancing-script']] as const;

async function loadStyles() {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
  await Promise.all(STYLES.map(async ([family, file]) => {
    if ([...document.fonts].some((font) => font.family.replace(/"/g, '') === family)) return;
    document.fonts.add(await new FontFace(family, `url(${base}/fonts/${file}.woff2)`).load());
  }));
}

/** Cuts the empty space from around the ink. */
async function trimmed(canvas: HTMLCanvasElement): Promise<Signature | null> {
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context || !canvas.width || !canvas.height) return null;
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  let left = canvas.width, right = -1, top = canvas.height, bottom = -1;
  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      if (data[(y * canvas.width + x) * 4 + 3] < 8) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  if (right < 0) return null;
  const output = document.createElement('canvas');
  output.width = right - left + 9;
  output.height = bottom - top + 9;
  output.getContext('2d')?.drawImage(canvas, 4 - left, 4 - top);
  const blob = await new Promise<Blob | null>((resolve) => output.toBlob(resolve, 'image/png'));
  return blob ? { data: new Uint8Array(await blob.arrayBuffer()), url: output.toDataURL('image/png'), ratio: output.width / output.height } : null;
}

type Point = { x: number; y: number };

/** Lets people draw, type or upload their signature. */
export function SignatureMaker({ onChange, onProblem }: { onChange: (signature: Signature | null) => void; onProblem: (message: string) => void }) {
  const [way, setWay] = useState<'draw' | 'type' | 'upload'>('draw');
  const [ink, setInk] = useState<string>(INKS[0][1]);
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const [name, setName] = useState('');
  const [style, setStyle] = useState(0);
  const [picture, setPicture] = useState<Signature | null>(null);
  const pad = useRef<HTMLCanvasElement>(null);
  const current = useRef<Point[] | null>(null);
  const upload = useRef<HTMLInputElement>(null);
  const latest = useRef(onChange);
  useEffect(() => { latest.current = onChange; });

  useEffect(() => { void loadStyles().catch(() => undefined); }, []);

  function paint(list: readonly Point[][]) {
    const canvas = pad.current;
    if (!canvas) return;
    const scale = 3;
    const width = canvas.clientWidth * scale, height = canvas.clientHeight * scale;
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return;
    context.clearRect(0, 0, width, height);
    Object.assign(context, { lineWidth: 2.6 * scale, lineCap: 'round', lineJoin: 'round', strokeStyle: ink, fillStyle: ink });
    for (const stroke of list) {
      const points = stroke.map((point) => ({ x: point.x * scale, y: point.y * scale }));
      context.beginPath();
      if (points.length < 3) { context.arc(points[0].x, points[0].y, 1.6 * scale, 0, Math.PI * 2); context.fill(); continue; }
      context.moveTo(points[0].x, points[0].y);
      for (let index = 1; index < points.length - 1; index += 1) {
        const next = points[index + 1];
        context.quadraticCurveTo(points[index].x, points[index].y, (points[index].x + next.x) / 2, (points[index].y + next.y) / 2);
      }
      context.stroke();
    }
  }

  useEffect(() => {
    let stopped = false;
    const give = (signature: Signature | null) => { if (!stopped) latest.current(signature); };
    if (way === 'upload') give(picture);
    else if (way === 'draw') {
      paint(strokes);
      if (strokes.length && pad.current) void trimmed(pad.current).then(give);
      else give(null);
    } else if (!name.trim()) give(null);
    else {
      void loadStyles().catch(() => undefined).then(() => {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) return null;
        const font = `150px "${STYLES[style][0]}", cursive`;
        context.font = font;
        canvas.width = Math.min(6000, Math.ceil(context.measureText(name.trim()).width) + 120);
        canvas.height = 330;
        Object.assign(context, { font, fillStyle: ink });
        context.fillText(name.trim(), 60, 200);
        return trimmed(canvas);
      }).then(give);
    }
    return () => { stopped = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [way, ink, strokes, name, style, picture]);

  const at = (event: PointerEvent<HTMLCanvasElement>): Point => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  async function choose(file?: File) {
    if (!file) return;
    try {
      if (!/^image\/(png|jpeg)$/.test(file.type) && !/\.(png|jpe?g)$/i.test(file.name)) throw new Error('Choose a PNG or JPG picture of your signature.');
      const image = await createImageBitmap(file);
      // A white sheet of paper turns see-through, so the signature does not cover the text behind it.
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error('This picture could not be read.');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      const { data } = pixels;
      const light = new Uint32Array(256);
      let clear = false;
      for (let index = 0; index < data.length; index += 4) {
        if (data[index + 3] < 200) clear = true;
        light[Math.round(data[index] * 0.3 + data[index + 1] * 0.59 + data[index + 2] * 0.11)] += 1;
      }
      if (!clear) {
        let paper = 255;
        for (let level = 128; level < 256; level += 1) if (light[level] > light[paper]) paper = level;
        if (light.slice(128).reduce((sum, count) => sum + count, 0) > (data.length / 4) * 0.6) {
          for (let index = 0; index < data.length; index += 4) {
            const shade = Math.round(data[index] * 0.3 + data[index + 1] * 0.59 + data[index + 2] * 0.11);
            data[index + 3] = Math.max(0, Math.min(255, Math.round(((paper - 28 - shade) / 60) * 255)));
          }
          context.putImageData(pixels, 0, 0);
        }
      }
      const result = await trimmed(canvas);
      if (!result) throw new Error('This picture looks empty. Try another one.');
      setPicture(result);
    } catch (error) {
      setPicture(null);
      onProblem(error instanceof Error ? error.message : 'This picture could not be read.');
    }
  }

  return (
    <div className="sgn">
      <div className="sgn-tabs" role="group" aria-label="How to add your signature">
        <button type="button" aria-pressed={way === 'draw'} onClick={() => setWay('draw')}><PenLine size={18} />Draw</button>
        <button type="button" aria-pressed={way === 'type'} onClick={() => setWay('type')}><Type size={18} />Type</button>
        <button type="button" aria-pressed={way === 'upload'} onClick={() => setWay('upload')}><ImageUp size={18} />Upload</button>
      </div>

      {way === 'draw' ? (
        <div className="sgn-pad">
          <canvas
            ref={pad}
            role="img"
            aria-label="Box to draw your signature in. You can also choose Type."
            onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); current.current = [at(event)]; paint([...strokes, current.current]); }}
            onPointerMove={(event) => { if (!current.current) return; current.current.push(at(event)); paint([...strokes, current.current]); }}
            onPointerUp={() => { if (!current.current) return; const stroke = current.current; current.current = null; setStrokes((list) => [...list, stroke]); }}
            onPointerCancel={() => { current.current = null; paint(strokes); }}
          />
          {strokes.length ? null : <span>Sign here with your mouse, finger or pen</span>}
        </div>
      ) : null}

      {way === 'type' ? (
        <>
          <div className="sgn-row"><input type="text" value={name} maxLength={60} placeholder="Type your name" aria-label="Your name" autoComplete="name" onChange={(event) => setName(event.target.value)} /></div>
          <div className="sgn-styles" role="group" aria-label="Handwriting style">
            {STYLES.map(([family], index) => (
              <button type="button" key={family} aria-label={`Handwriting style ${index + 1}`} aria-pressed={style === index} onClick={() => setStyle(index)} style={{ fontFamily: `"${family}",cursive`, color: ink }}>{name.trim() || 'Your name'}</button>
            ))}
          </div>
        </>
      ) : null}

      {way === 'upload' ? (
        <div className="sgn-row sgn-upload">
          <input ref={upload} hidden type="file" accept="image/png,image/jpeg,.png,.jpg,.jpeg" onChange={(event) => { void choose(event.target.files?.[0]); event.target.value = ''; }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {picture ? <img src={picture.url} alt="Your signature" /> : null}
          <button type="button" onClick={() => upload.current?.click()}><ImageUp size={18} />{picture ? 'Use another picture' : 'Upload a picture of your signature'}</button>
        </div>
      ) : (
        <div className="sgn-row">
          {INKS.map(([label, color]) => <button type="button" className="sgn-ink" key={color} aria-label={label} aria-pressed={ink === color} onClick={() => setInk(color)}><i style={{ background: color }} /></button>)}
          {way === 'draw' && strokes.length ? <button type="button" onClick={() => setStrokes([])}><Eraser size={18} />Clear drawing</button> : null}
        </div>
      )}
    </div>
  );
}
