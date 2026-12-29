import * as XLSX from 'xlsx';

export type TabularData = { rows: string[][]; sheetName?: string };

function normalize(value: unknown) {
  if (value == null) return '';
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char));
}

export async function readCsv(file: File): Promise<TabularData> {
  const text = await file.text();
  const workbook = XLSX.read(text, { type: 'string', raw: true });
  const sheetName = workbook.SheetNames[0] || 'Sheet1';
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return { rows: [], sheetName };
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false, defval: '' }).map((row) => row.map(normalize));
  return { rows, sheetName };
}

export type SheetData = { name: string; rows: string[][] };

/** Reads every visible sheet, starting from cell A1 so that row and column numbers match Excel. */
export async function readWorkbook(file: File): Promise<SheetData[]> {
  const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' });
  const hidden = new Set((workbook.Workbook?.Sheets ?? []).flatMap((sheet, index) => (sheet.Hidden ? [workbook.SheetNames[index]] : [])));
  return workbook.SheetNames.filter((name) => !hidden.has(name) && workbook.Sheets[name]).map((name) => {
    const sheet = workbook.Sheets[name];
    if (!sheet['!ref']) return { name, rows: [] };
    const { e } = XLSX.utils.decode_range(sheet['!ref']);
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false, defval: '', range: { s: { r: 0, c: 0 }, e } });
    return { name, rows: rows.map((row) => row.map(normalize)) };
  });
}

export function rowsToCsv(rows: string[][]) {
  return XLSX.utils.sheet_to_csv(XLSX.utils.aoa_to_sheet(rows));
}

/** Plain numbers become numbers in Excel. Codes such as 00123 and long card or account numbers stay as text. */
function cellValue(value: string) {
  return /^-?(0|[1-9]\d*)(\.\d+)?$/.test(value) && value.replace(/\D/g, '').length <= 15 ? Number(value) : value;
}

export function rowsToXlsx(rows: string[][], sheetName = 'Sheet1') {
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet(rows.map((row) => row.map(cellValue)));
  const widths: number[] = [];
  for (const row of rows) row.forEach((cell, column) => { widths[column] = Math.min(60, Math.max(widths[column] ?? 9, cell.length + 2)); });
  sheet['!cols'] = Array.from(widths, (wch) => ({ wch: wch ?? 9 }));
  XLSX.utils.book_append_sheet(workbook, sheet, sheetName.slice(0, 31) || 'Sheet1');
  const bytes = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  return new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

export function rowsToHtml(rows: string[][], title = 'Spreadsheet') {
  const safeTitle = escapeHtml(title || 'Spreadsheet');
  const body = rows
    .map((row, rowIndex) => `<tr>${row.map((cell) => `<${rowIndex === 0 ? 'th' : 'td'}>${escapeHtml(cell)}</${rowIndex === 0 ? 'th' : 'td'}>`).join('')}</tr>`)
    .join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safeTitle}</title><style>body{font-family:Arial,sans-serif;margin:24px;color:#202124}table{border-collapse:collapse;width:100%;max-width:100%;overflow:auto}th,td{border:1px solid #dadce0;padding:8px 10px;text-align:left;vertical-align:top}th{background:#f1f3f4;font-weight:600}</style></head><body><table>${body}</table></body></html>`;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
