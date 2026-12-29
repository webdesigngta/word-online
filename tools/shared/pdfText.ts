/**
 * Cleans text read from a PDF. Bullets drawn with symbol fonts arrive as control characters or private codes,
 * which show as boxes and make Office files that will not open.
 */
export function cleanPdfText(value: string): string {
  const text = value.replace(/\s+/g, ' ');
  if (/^ ?[\u0000-\u0008\u000b-\u001f\u007f-\u009f\ue000-\uf8ff] ?$/.test(text)) return '\u2022';
  return text
    .replace(/^( ?)[\uf0b7\uf0a7\uf0d8\uf076\uf06e\uf0fc]/, '$1\u2022')
    .replace(/[\u0000-\u001f\u007f-\u009f\ue000-\uf8ff\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, '');
}
