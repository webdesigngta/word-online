/** Phones store photos sideways with a note that says which way is up. This reads that note (1 means upright). */
export function jpegTurn(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return 1;
  let offset = 2;
  while (offset + 4 < view.byteLength) {
    const marker = view.getUint16(offset);
    const length = view.getUint16(offset + 2);
    if (marker === 0xffda || (marker & 0xff00) !== 0xff00) return 1;
    if (marker === 0xffe1 && offset + 18 < view.byteLength && view.getUint32(offset + 4) === 0x45786966) {
      const start = offset + 10;
      const little = view.getUint16(start) === 0x4949;
      const directory = start + view.getUint32(start + 4, little);
      if (directory + 2 > view.byteLength) return 1;
      const entries = view.getUint16(directory, little);
      for (let index = 0; index < entries; index += 1) {
        const entry = directory + 2 + index * 12;
        if (entry + 10 > view.byteLength) return 1;
        if (view.getUint16(entry, little) === 0x0112) return view.getUint16(entry + 8, little) || 1;
      }
    }
    offset += 2 + length;
  }
  return 1;
}

/** Returns the same JPEG when it is already upright, or a turned copy when it is not. */
export async function uprightJpeg(bytes: Uint8Array): Promise<Uint8Array> {
  let turn = 1;
  try { turn = jpegTurn(bytes); } catch { /* A damaged note is the same as no note. */ }
  if (turn < 2 || turn > 8 || typeof document === 'undefined') return bytes;
  const url = URL.createObjectURL(new Blob([bytes.slice().buffer], { type: 'image/jpeg' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    canvas.getContext('2d')?.drawImage(image, 0, 0);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.95));
    return blob ? new Uint8Array(await blob.arrayBuffer()) : bytes;
  } catch {
    return bytes;
  } finally {
    URL.revokeObjectURL(url);
  }
}
