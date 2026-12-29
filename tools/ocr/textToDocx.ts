import { joinLines } from '../pdf/shared/passages';

const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
/** Round list marks are often read as one of these letters or signs. */
const MARK = /^(?:[*•¢©°»«·▪\-–]|[eo])\s+(?=\p{Lu})/u;

function tidy(text: string): string[] {
  return text.replace(/\r\n?/g, '\n').split(/\n{2,}/).flatMap((part) => joinLines(part
    .split('\n')
    .map((line) => line.trim().replace(MARK, '• '))
    // Specks and picture edges turn into one or two stray signs.
    .filter((line) => /\d/.test(line) || /\p{L}{3}/u.test(line) || (/^\p{L}+$/u.test(line) && line.length === 2))
    .join('\n')));
}

/** Builds a Word file from text that was read from a picture. Lines of one paragraph are joined and lists stay lists. */
export async function textToDocx(text: string, title?: string): Promise<Blob> {
  const docx = await import('docx');
  const lines = tidy(text);
  const children = lines.map((line) => new docx.Paragraph({
    children: [new docx.TextRun({ text: line.replace(/^• /, '') })],
    bullet: line.startsWith('• ') ? { level: 0 } : undefined,
    spacing: { after: line.startsWith('• ') ? 60 : 140 },
  }));
  if (title?.trim()) children.unshift(new docx.Paragraph({ text: title.trim(), heading: docx.HeadingLevel.TITLE }));
  const document = new docx.Document({
    styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } },
    sections: [{ properties: {}, children: children.length ? children : [new docx.Paragraph('')] }],
  });
  const blob = await docx.Packer.toBlob(document);
  return new Blob([blob], { type: DOCX_TYPE });
}
