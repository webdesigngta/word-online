/**
 * Builds a small sRGB color profile. PDF/A files must carry one so that colors look the same everywhere.
 * The layout follows the ICC version 2 specification: a 128 byte header, a table of tags, then the tag data.
 */
const s15 = (value: number) => Math.round(value * 65536);

function text(view: DataView, offset: number, value: string) {
  [...value].forEach((letter, index) => view.setUint8(offset + index, letter.charCodeAt(0)));
}

function block(size: number, type: string, fill: (view: DataView) => void) {
  const data = new Uint8Array(size);
  const view = new DataView(data.buffer);
  text(view, 0, type);
  fill(view);
  return data;
}

const xyz = (x: number, y: number, z: number) => block(20, 'XYZ ', (view) => {
  [x, y, z].forEach((value, index) => view.setInt32(8 + index * 4, s15(value)));
});

const curvePoints = 1024;
const curve = () => block(12 + curvePoints * 2, 'curv', (view) => {
  view.setUint32(8, curvePoints);
  for (let index = 0; index < curvePoints; index += 1) {
    const value = index / (curvePoints - 1);
    const linear = value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    view.setUint16(12 + index * 2, Math.round(linear * 65535));
  }
});

const name = 'sRGB';
const description = () => block(90 + name.length + 1, 'desc', (view) => {
  view.setUint32(8, name.length + 1);
  text(view, 12, name);
});
const copyright = () => block(22, 'text', (view) => text(view, 8, 'Public domain'));

export function srgbProfile(): Uint8Array {
  const tone = curve();
  const tags: Array<[string, Uint8Array]> = [
    ['desc', description()], ['cprt', copyright()], ['wtpt', xyz(0.9642, 1, 0.8249)],
    ['rXYZ', xyz(0.4360747, 0.2225045, 0.0139322)], ['gXYZ', xyz(0.3850649, 0.7168786, 0.0971045)], ['bXYZ', xyz(0.1430804, 0.0606169, 0.7141733)],
    ['rTRC', tone], ['gTRC', tone], ['bTRC', tone],
  ];
  const offsets = new Map<Uint8Array, number>();
  let size = 128 + 4 + tags.length * 12;
  tags.forEach(([, data]) => {
    if (offsets.has(data)) return;
    offsets.set(data, size);
    size += Math.ceil(data.length / 4) * 4;
  });

  const profile = new Uint8Array(size);
  const view = new DataView(profile.buffer);
  view.setUint32(0, size);
  view.setUint32(8, 0x02100000);
  text(view, 12, 'mntrRGB XYZ ');
  [2026, 1, 1, 0, 0, 0].forEach((value, index) => view.setUint16(24 + index * 2, value));
  text(view, 36, 'acsp');
  [0.9642, 1, 0.8249].forEach((value, index) => view.setInt32(68 + index * 4, s15(value)));
  view.setUint32(128, tags.length);
  tags.forEach(([tag, data], index) => {
    const entry = 132 + index * 12;
    text(view, entry, tag);
    view.setUint32(entry + 4, offsets.get(data)!);
    view.setUint32(entry + 8, data.length);
    profile.set(data, offsets.get(data)!);
  });
  return profile;
}
