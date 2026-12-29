'use client';

import { useRef, useState } from 'react';
import { Download, FileSpreadsheet, FolderOpen, Plus, RefreshCw } from 'lucide-react';
import { downloadBlob, readCsv, readWorkbook, rowsToCsv, rowsToHtml, rowsToXlsx, type SheetData } from '@/tools/spreadsheet/tabular';
import { columnLabel, type CellChange } from '@/tools/spreadsheet/editXlsx';

export type SpreadsheetUtilityMode =
  | 'csv-editor'
  | 'csv-viewer'
  | 'csv-to-xlsx'
  | 'xlsx-to-csv'
  | 'xlsx-editor'
  | 'xlsx-viewer'
  | 'xlsx-to-html'
  | 'xls-viewer'
  | 'spreadsheet-online';

const maxRows = 1000;
const maxColumns = 100;

function baseName(name: string) {
  return name.replace(/\.(?:csv|xlsx|xls)$/i, '') || 'spreadsheet';
}

function normalizedRows(rows: string[][]) {
  const width = rows.reduce((most, row) => Math.max(most, row.length), 1);
  return rows.map((row) => Array.from({ length: width }, (_, index) => row[index] ?? ''));
}

function blankRows() {
  return Array.from({ length: 20 }, () => Array(10).fill('')) as string[][];
}

function isXlsxMode(mode: SpreadsheetUtilityMode) {
  return mode === 'xlsx-to-csv' || mode === 'xlsx-editor' || mode === 'xlsx-viewer' || mode === 'xlsx-to-html' || mode === 'xls-viewer';
}

function modeCopy(mode: SpreadsheetUtilityMode) {
  if (mode === 'csv-editor') return { label: 'CSV editor', accept: '.csv,text/csv', action: 'Open CSV' };
  if (mode === 'csv-viewer') return { label: 'CSV viewer', accept: '.csv,text/csv', action: 'Open CSV' };
  if (mode === 'csv-to-xlsx') return { label: 'CSV to XLSX', accept: '.csv,text/csv', action: 'Choose CSV' };
  if (mode === 'xlsx-editor') return { label: 'XLSX editor', accept: '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', action: 'Open XLSX' };
  if (mode === 'xlsx-viewer') return { label: 'XLSX viewer', accept: '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', action: 'Open XLSX' };
  if (mode === 'xls-viewer') return { label: 'XLS viewer', accept: '.xls,application/vnd.ms-excel', action: 'Open XLS' };
  if (mode === 'xlsx-to-html') return { label: 'XLSX to HTML', accept: '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', action: 'Choose XLSX' };
  if (mode === 'spreadsheet-online') return { label: 'Spreadsheet Online', accept: '.csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', action: 'Open CSV/XLSX' };
  return { label: 'XLSX to CSV', accept: '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', action: 'Choose XLSX' };
}

export function SpreadsheetUtilityInterface({ mode }: { mode: SpreadsheetUtilityMode }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const startsBlank = mode === 'spreadsheet-online';
  const [rows, setRows] = useState<string[][]>(() => startsBlank ? blankRows() : []);
  const [fileName, setFileName] = useState(startsBlank ? 'Untitled spreadsheet' : '');
  const [sheetName, setSheetName] = useState('Sheet1');
  const [sheets, setSheets] = useState<SheetData[]>([]);
  const [source, setSource] = useState<{ data: ArrayBuffer; before: SheetData[] } | null>(null);
  const [status, setStatus] = useState(startsBlank ? 'Start typing in the grid or open a CSV/XLSX file.' : 'Choose a file to begin.');
  const [busy, setBusy] = useState(false);
  const copy = modeCopy(mode);
  const editable = mode === 'csv-editor' || mode === 'xlsx-editor' || mode === 'spreadsheet-online';
  const tableMode = editable || mode === 'csv-viewer' || mode === 'xlsx-viewer' || mode === 'xls-viewer';

  async function open(file?: File) {
    if (!file) return;
    setBusy(true);
    setStatus(`Opening ${file.name}…`);
    try {
      let xlsx = isXlsxMode(mode);
      if (mode === 'spreadsheet-online') {
        if (/\.csv$/i.test(file.name)) xlsx = false;
        else if (/\.xlsx$/i.test(file.name)) xlsx = true;
        else throw new Error('Choose a CSV or XLSX file.');
      } else if (mode === 'xls-viewer') {
        if (!/\.xls$/i.test(file.name)) throw new Error('Choose an XLS file.');
      } else if (xlsx && !/\.xlsx$/i.test(file.name)) throw new Error('Choose an XLSX file.');
      else if (!xlsx && !/\.csv$/i.test(file.name)) throw new Error('Choose a CSV file.');
      if (file.size <= 0 || file.size > 20 * 1024 * 1024) throw new Error('Files must be between 1 byte and 20 MB.');
      const found = xlsx ? (await readWorkbook(file)).map((sheet) => ({ name: sheet.name, rows: sheet.rows.length ? normalizedRows(sheet.rows) : [['']] })) : [];
      if (xlsx && !found.length) throw new Error('This workbook has no sheets that can be read.');
      const next = xlsx ? found[0].rows : normalizedRows((await readCsv(file)).rows);
      setSheets(found);
      setSource(xlsx && editable ? { data: await file.arrayBuffer(), before: found } : null);
      setRows(next.length ? next : [['']]);
      setSheetName(found[0]?.name || 'Sheet1');
      setFileName(file.name);
      const baseStatus = `${next.length || 1} row${next.length === 1 ? '' : 's'} loaded`;
      setStatus(xlsx ? `${baseStatus} from ${found[0].name}${found.length > 1 ? `, the first of ${found.length} sheets` : ''}.` : `${baseStatus}.`);
    } catch (error) {
      if (!startsBlank) {
        setRows([]);
        setFileName('');
      }
      setStatus(error instanceof Error ? error.message : 'Could not open this file.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  function showSheet(name: string) {
    const kept = sheets.map((sheet) => (sheet.name === sheetName ? { ...sheet, rows } : sheet));
    setSheets(kept);
    setSheetName(name);
    setRows(kept.find((sheet) => sheet.name === name)?.rows ?? [['']]);
  }

  function setCell(rowIndex: number, columnIndex: number, value: string) {
    setRows((current) => current.map((row, r) => r === rowIndex ? row.map((cell, c) => c === columnIndex ? value : cell) : row));
  }

  function addRow() {
    setRows((current) => [...current, Array(current[0]?.length || 1).fill('')]);
  }

  function addColumn() {
    setRows((current) => {
      const width = current[0]?.length || 1;
      if (width >= maxColumns) return current;
      return (current.length ? current : [['']]).map((row) => [...row, '']);
    });
  }

  function downloadCsv() {
    if (!rows.length) return;
    const csv = rowsToCsv(rows);
    downloadBlob(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }), `${baseName(fileName)}${sheets.length > 1 ? `-${sheetName.replace(/[\\/:*?"<>|]+/g, '')}` : ''}.csv`);
  }

  async function downloadXlsx() {
    if (!rows.length) return;
    if (source) {
      const changes = new Map<string, CellChange[]>();
      sheets.forEach((sheet, index) => {
        const now = sheet.name === sheetName ? rows : sheet.rows;
        const before = source.before[index].rows;
        changes.set(sheet.name, now.flatMap((row, r) => (row === before[r] ? [] : row.flatMap((value, column) => (value === (before[r]?.[column] ?? '') ? [] : [{ row: r, column, value }])))));
      });
      try {
        const { editXlsx } = await import('@/tools/spreadsheet/editXlsx');
        downloadBlob(await editXlsx(source.data, changes), `${baseName(fileName)}-edited.xlsx`);
      } catch (error) {
        setStatus(error instanceof Error ? error.message : 'This workbook could not be saved.');
      }
      return;
    }
    downloadBlob(rowsToXlsx(rows, sheetName), `${baseName(fileName)}.xlsx`);
  }

  function downloadHtml() {
    if (!rows.length) return;
    const html = rowsToHtml(rows, `${baseName(fileName)} - ${sheetName}`);
    downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), `${baseName(fileName)}.html`);
  }

  function convert() {
    if (mode === 'csv-to-xlsx') void downloadXlsx();
    else if (mode === 'xlsx-to-csv') downloadCsv();
    else if (mode === 'xlsx-to-html') downloadHtml();
  }

  function resetBlank() {
    setSheets([]);
    setSource(null);
    setRows(blankRows());
    setFileName('Untitled spreadsheet');
    setSheetName('Sheet1');
    setStatus('Blank spreadsheet ready.');
  }

  const columnCount = rows[0]?.length || 0;
  const sheetTabs = sheets.length > 1 ? (
    <div className="fwo-sheet-tabs" role="group" aria-label="Sheets in this workbook">
      {sheets.map((sheet) => <button className={`fwo-sheet-btn${sheet.name === sheetName ? ' primary' : ''}`} aria-pressed={sheet.name === sheetName} key={sheet.name} type="button" onClick={() => showSheet(sheet.name)}>{sheet.name}</button>)}
    </div>
  ) : null;
  const convertLabel = mode === 'csv-to-xlsx' ? 'Download XLSX' : mode === 'xlsx-to-html' ? 'Download HTML' : 'Download CSV';

  return (
    <div className="fwo-sheet-tool">
      <style>{`
        .fwo-sheet-tool{display:grid;gap:16px}.fwo-sheet-top{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}.fwo-sheet-file{display:flex;align-items:center;gap:10px;min-width:0}.fwo-sheet-icon{width:42px;height:42px;border-radius:12px;background:#e6f4ea;color:#137333;display:grid;place-items:center}.fwo-sheet-icon svg{width:21px}.fwo-sheet-copy{min-width:0}.fwo-sheet-copy strong{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:520px}.fwo-sheet-copy span{display:block;color:#5f6368;font-size:12px;margin-top:3px}.fwo-sheet-actions{display:flex;gap:8px;flex-wrap:wrap}.fwo-sheet-btn{border:1px solid #dadce0;border-radius:20px;background:#fff;color:#202124;padding:9px 14px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:7px}.fwo-sheet-btn.primary{background:#0b57d0;color:#fff;border-color:#0b57d0}.fwo-sheet-btn:disabled{opacity:.55;cursor:not-allowed}.fwo-sheet-btn svg{width:16px}.fwo-sheet-empty{min-height:320px;border:2px dashed #d5dae2;border-radius:16px;background:#fbfcfe;display:grid;place-items:center;text-align:center;padding:32px;color:#5f6368}.fwo-sheet-empty svg{width:42px;height:42px;color:#137333;margin-bottom:10px}.fwo-sheet-wrap{border:1px solid #dadce0;border-radius:14px;overflow:auto;max-height:62vh;background:#fff}.fwo-sheet-table{border-collapse:separate;border-spacing:0;min-width:100%;font-size:13px}.fwo-sheet-table th,.fwo-sheet-table td{border-right:1px solid #e0e3e7;border-bottom:1px solid #e0e3e7;min-width:120px;padding:0}.fwo-sheet-table th{position:sticky;top:0;background:#f1f3f4;color:#5f6368;padding:8px;text-align:center;z-index:2;min-width:48px}.fwo-sheet-table th:first-child{left:0;z-index:3}.fwo-sheet-rowhead{position:sticky;left:0;background:#f1f3f4!important;color:#5f6368;text-align:center!important;min-width:48px!important;width:48px;padding:8px!important;z-index:1}.fwo-sheet-tabs{display:flex;flex-wrap:wrap;gap:8px}.fwo-sheet-cell{width:100%;border:0;background:transparent;padding:8px 10px;font:inherit;color:#202124;outline:none;min-width:120px}.fwo-sheet-cell:focus{box-shadow:inset 0 0 0 2px #0b57d0}.fwo-sheet-read{padding:8px 10px;white-space:pre-wrap;min-height:34px}.fwo-sheet-summary{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;color:#5f6368;font-size:12px}.fwo-sheet-warning{padding:10px 12px;border-radius:10px;background:#fef7e0;color:#5f4b00;font-size:12px}.fwo-sheet-convert{padding:28px;border:1px solid #e0e3e7;border-radius:14px;background:#f8fafd;text-align:center}.fwo-sheet-convert strong{display:block;font-size:18px;margin-bottom:6px}.fwo-sheet-convert p{margin:0 0 16px;color:#5f6368}@media(max-width:700px){.fwo-sheet-copy strong{max-width:240px}.fwo-sheet-btn{padding:8px 11px}.fwo-sheet-wrap{max-height:56vh}}
      `}</style>
      <input ref={inputRef} type="file" accept={copy.accept} hidden onChange={(event) => void open(event.target.files?.[0])} />
      <div className="fwo-sheet-top">
        <div className="fwo-sheet-file">
          <div className="fwo-sheet-icon"><FileSpreadsheet /></div>
          <div className="fwo-sheet-copy"><strong>{fileName || copy.label}</strong><span>{status}</span></div>
        </div>
        <div className="fwo-sheet-actions">
          {editable && rows.length ? <><button className="fwo-sheet-btn" type="button" onClick={addRow}><Plus />Row</button><button className="fwo-sheet-btn" type="button" onClick={addColumn}><Plus />Column</button></> : null}
          {mode === 'spreadsheet-online' ? <button className="fwo-sheet-btn" type="button" onClick={resetBlank} disabled={busy}>New blank</button> : null}
          <button className="fwo-sheet-btn primary" type="button" disabled={busy} onClick={() => inputRef.current?.click()}>{busy ? <RefreshCw /> : <FolderOpen />}{busy ? 'Opening…' : fileName && mode !== 'spreadsheet-online' ? 'Open another' : copy.action}</button>
        </div>
      </div>

      {!rows.length ? (
        <div className="fwo-sheet-empty"><div><FileSpreadsheet /><strong>{copy.label}</strong><div>{tableMode ? 'Open a spreadsheet to view it in this browser.' : 'Choose a file and convert it locally in your browser.'}</div></div></div>
      ) : tableMode ? (
        <>
          {mode === 'xlsx-editor' ? <div className="fwo-sheet-warning">Only the cells you change are updated. Formulas, colors, charts and other sheets stay as they are in your file.</div> : null}
          {mode === 'spreadsheet-online' ? <div className="fwo-sheet-warning">This sheet holds values only. For formulas and charts, download it and open it in Excel.</div> : null}
          {sheetTabs}
          {rows.length > maxRows || columnCount > maxColumns ? <div className="fwo-sheet-warning">The first {maxRows.toLocaleString('en')} rows and {maxColumns} columns are shown.{editable ? ' The rest is kept in your download.' : ''}</div> : null}
          <div className="fwo-sheet-wrap">
            <table className="fwo-sheet-table">
              <thead><tr><th>#</th>{Array.from({ length: Math.min(maxColumns, columnCount) }, (_, index) => <th key={index}>{columnLabel(index)}</th>)}</tr></thead>
              <tbody>{rows.slice(0, maxRows).map((row, rowIndex) => <tr key={rowIndex}><td className="fwo-sheet-rowhead">{rowIndex + 1}</td>{row.slice(0, maxColumns).map((cell, columnIndex) => <td key={columnIndex}>{editable ? <input className="fwo-sheet-cell" aria-label={`${columnLabel(columnIndex)}${rowIndex + 1}`} value={cell} onChange={(event) => setCell(rowIndex, columnIndex, event.target.value)} /> : <div className="fwo-sheet-read">{cell}</div>}</td>)}</tr>)}</tbody>
            </table>
          </div>
          <div className="fwo-sheet-summary"><span>{rows.length} {rows.length === 1 ? 'row' : 'rows'} · {columnCount} {columnCount === 1 ? 'column' : 'columns'} · {sheetName}</span>{editable ? <span className="fwo-sheet-actions"><button className="fwo-sheet-btn" type="button" onClick={downloadCsv}><Download />Download CSV</button><button className="fwo-sheet-btn primary" type="button" onClick={() => void downloadXlsx()}><Download />Download XLSX</button></span> : null}</div>
        </>
      ) : (
        <>{sheetTabs}<div className="fwo-sheet-convert"><strong>{rows.length} {rows.length === 1 ? 'row' : 'rows'} ready</strong><p>{columnCount} {columnCount === 1 ? 'column' : 'columns'} found{sheets.length ? ` in ${sheetName}` : ''}.</p><button className="fwo-sheet-btn primary" type="button" onClick={convert}><Download />{convertLabel}</button></div></>
      )}
    </div>
  );
}
