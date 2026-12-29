import { sanitizeHtml } from '@/tools/html/HtmlToPdfProcessor';
import { renderHtmlToPdf, type RenderHtmlToPdfOptions } from '@/tools/shared/renderHtmlToPdf';

interface Email {
  subject: string;
  from: string;
  to: string;
  cc: string;
  date: string;
  html: string;
  text: string;
  attachments: string[];
  /** Pictures placed inside the message, by content ID. */
  inline: Map<string, string>;
}

export interface EmailPdf { blob: Blob; pageCount: number; subject: string; hiddenImages: boolean }

const escapeHtml = (value: string) => value.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]!);

function dataUrl(type: string, content: Uint8Array | ArrayBuffer): string {
  const bytes = content instanceof Uint8Array ? content : new Uint8Array(content);
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return `data:${type};base64,${btoa(binary)}`;
}

function person(name?: string, address?: string): string {
  if (!address || address === name) return name || address || '';
  return name ? `${name} <${address}>` : address;
}

function formatDate(value?: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, { weekday: 'short', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(date);
}

function fileSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const imageType = (name: string) => ({ png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' })[name.split('.').pop()?.toLowerCase() ?? ''];

async function readEml(buffer: ArrayBuffer): Promise<Email> {
  const { default: PostalMime } = await import('postal-mime');
  const mail = await PostalMime.parse(buffer, { attachmentEncoding: 'arraybuffer' });
  if (!mail.from && !mail.subject && !mail.date && !mail.to?.length) throw new Error('No email was found in this file.');
  type Address = NonNullable<typeof mail.from>;
  const people = (list?: Address[]) => (list ?? []).flatMap((entry) => (entry.group ? entry.group : [entry])).map((entry) => person(entry.name, entry.address)).join(', ');
  const inline = new Map<string, string>();
  const attachments: string[] = [];
  const html = mail.html ?? '';
  for (const item of mail.attachments) {
    const content = item.content as ArrayBuffer;
    const id = item.contentId?.replace(/^<|>$/g, '');
    if (id && /^image\/(png|jpe?g|gif|webp)$/i.test(item.mimeType) && html.includes(`cid:${id}`)) inline.set(id, dataUrl(item.mimeType, content));
    else attachments.push(`${item.filename || 'Unnamed file'} (${fileSize(content.byteLength)})`);
  }
  return { subject: mail.subject ?? '', from: mail.from ? people([mail.from]) : '', to: people(mail.to), cc: people(mail.cc), date: formatDate(mail.date), html, text: mail.text ?? '', attachments, inline };
}

async function readMsg(buffer: ArrayBuffer): Promise<Email> {
  const { default: MsgReader } = await import('@kenjiuno/msgreader');
  const reader = new MsgReader(buffer);
  const mail = reader.getFileData();
  if (mail.error) throw new Error('This Outlook file could not be read. It may be damaged.');
  let html = mail.bodyHtml ?? '';
  if (!html && mail.html) {
    const head = new TextDecoder('latin1').decode(mail.html.subarray(0, 2048));
    const charset = /charset\s*=\s*["']?([\w-]+)/i.exec(head)?.[1] ?? (mail.internetCodepage === 65001 || !mail.internetCodepage ? 'utf-8' : `windows-${mail.internetCodepage}`);
    let decoder: TextDecoder;
    try { decoder = new TextDecoder(charset); } catch { decoder = new TextDecoder(); }
    html = decoder.decode(mail.html);
  }
  const people = (type: string) => (mail.recipients ?? []).filter((entry) => (entry.recipType ?? 'to') === type)
    .map((entry) => person(entry.name, entry.smtpAddress ?? (entry.email?.includes('@') ? entry.email : undefined))).join(', ');
  const inline = new Map<string, string>();
  const attachments: string[] = [];
  for (const item of mail.attachments ?? []) {
    const name = item.fileName || item.fileNameShort || item.name || 'Unnamed file';
    const id = item.pidContentId;
    const type = imageType(name);
    if (id && type && html.includes(`cid:${id}`)) inline.set(id, dataUrl(type, reader.getAttachment(item).content));
    else if (!item.attachmentHidden) attachments.push(item.contentLength ? `${name} (${fileSize(item.contentLength)})` : name);
  }
  const address = mail.senderSmtpAddress ?? (mail.senderEmail?.includes('@') ? mail.senderEmail : undefined);
  return { subject: mail.subject ?? '', from: person(mail.senderName, address), to: people('to'), cc: people('cc'), date: formatDate(mail.messageDeliveryTime ?? mail.clientSubmitTime ?? mail.creationTime), html, text: mail.body ?? '', attachments, inline };
}

function header(email: Email): string {
  const rows = [['From', email.from], ['To', email.to], ['Cc', email.cc], ['Date', email.date], ['Files', email.attachments.join(', ')]].filter(([, value]) => value);
  const cell = 'padding:2px 0;border:0;vertical-align:top;font:10.5pt/1.45 Arial,Helvetica,sans-serif;color:#222;text-align:left;background:none;overflow-wrap:anywhere';
  return `<div style="margin:0 0 16px;padding:0 0 12px;border-bottom:1px solid #c5ccd6;background:#fff">
    <div style="margin:0 0 8px;font:bold 15pt/1.3 Arial,Helvetica,sans-serif;color:#111">${escapeHtml(email.subject || '(No subject)')}</div>
    <table style="width:100%;border:0;border-collapse:collapse;table-layout:fixed"><colgroup><col style="width:58px"><col></colgroup>${rows.map(([label, value]) => `<tr><td style="${cell};color:#5b6472">${label}</td><td style="${cell}">${escapeHtml(value)}</td></tr>`).join('')}</table>
  </div>`;
}

/** Turns one EML or MSG file into a PDF. Pictures kept on other servers are never loaded. */
export async function emailToPdf(file: File, options: RenderHtmlToPdfOptions): Promise<EmailPdf> {
  const buffer = await file.arrayBuffer();
  const start = new Uint8Array(buffer, 0, Math.min(8, buffer.byteLength));
  const isMsg = start[0] === 0xd0 && start[1] === 0xcf && start[2] === 0x11 && start[3] === 0xe0;
  const email = isMsg ? await readMsg(buffer) : await readEml(buffer);
  let hiddenImages = false;
  let body = '';
  if (email.html.trim()) {
    const template = document.createElement('template');
    template.innerHTML = email.html;
    template.content.querySelectorAll('img').forEach((image) => {
      const source = image.getAttribute('src') ?? '';
      const id = /^cid:(.+)$/i.exec(source.trim())?.[1];
      const found = id ? email.inline.get(id) ?? email.inline.get(decodeURIComponent(id)) : undefined;
      if (found) { image.src = found; return; }
      if (/^data:image\/(?:png|jpe?g|gif|webp);base64,/i.test(source)) return;
      const tracker = Number(image.getAttribute('width') ?? 99) <= 2 || Number(image.getAttribute('height') ?? 99) <= 2;
      if (!tracker) hiddenImages = true;
      const label = image.getAttribute('alt')?.trim();
      image.replaceWith(label && !tracker ? document.createTextNode(`[${label}]`) : '');
    });
    body = sanitizeHtml(template.innerHTML).html;
  } else {
    body = `<div style="white-space:pre-wrap;font:11pt/1.5 Arial,Helvetica,sans-serif">${escapeHtml(email.text.trim() || '(This email has no text)')}</div>`;
  }
  const { blob, pageCount } = await renderHtmlToPdf(`${header(email)}<div>${body}</div>`, options);
  return { blob, pageCount, subject: email.subject, hiddenImages };
}
