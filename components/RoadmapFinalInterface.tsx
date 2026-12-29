'use client';

import { useMemo, useRef, useState } from 'react';
import { CheckCircle2, Download, FileUp, Search, Sparkles } from 'lucide-react';
import { trackToolEvent } from '@/lib/toolAnalytics';
import { OfficeFileTool } from '@/components/OfficeFileTool';
import { cleanPdfText } from '@/tools/shared/pdfText';

export type RoadmapFinalMode =
  | 'doc-to-pdf' | 'doc-viewer' | 'doc-to-docx'
  | 'spell-checker' | 'grammar-checker'
  | 'pptx-editor' | 'pptx-viewer' | 'ppt-viewer' | 'ppt-to-pdf'
  | 'pdf-summarizer';


function baseName(name: string) { return name.replace(/\.[^.]+$/, '') || 'document'; }
const SPELLING_FIXES: Record<string, string> = {
  teh:'the', hte:'the', taht:'that', adn:'and', recieve:'receive', recieved:'received', seperate:'separate', occured:'occurred', definately:'definitely',
  accomodate:'accommodate', untill:'until', wierd:'weird', thier:'their', becuase:'because', goverment:'government', enviroment:'environment', adress:'address',
  begining:'beginning', sucessful:'successful', calender:'calendar', grammer:'grammar', tommorow:'tomorrow', writting:'writing', runing:'running', documant:'document',
  langauge:'language', sentance:'sentence', dowload:'download', freind:'friend', acheive:'achieve', acheived:'achieved', neccessary:'necessary', occurance:'occurrence',
  priviledge:'privilege', recomend:'recommend', recomendation:'recommendation', responsability:'responsibility', similiar:'similar', succesful:'successful', truely:'truly',
  independant:'independent', maintainance:'maintenance'
};

type LanguageIssue = { id: string; found: string; replacement: string; message: string };
function spellingIssues(text: string): LanguageIssue[] {
  const seen = new Set<string>();
  const issues: LanguageIssue[] = [];
  for (const match of text.matchAll(/\b[A-Za-z][A-Za-z'-]{2,}\b/g)) {
    const key = match[0].toLowerCase(), replacement = SPELLING_FIXES[key];
    if (replacement && !seen.has(key)) { seen.add(key); issues.push({ id:`spell-${key}`, found:match[0], replacement, message:`Common misspelling: “${match[0]}”` }); }
  }
  return issues;
}
function escapeRegex(value: string) { return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function applyWordFix(text: string, issue: LanguageIssue) {
  return text.replace(new RegExp(`\\b${escapeRegex(issue.found)}\\b`, 'gi'), (value) => value[0] === value[0]?.toUpperCase() ? issue.replacement[0].toUpperCase() + issue.replacement.slice(1) : issue.replacement);
}
function grammarIssues(text: string): LanguageIssue[] {
  const issues: LanguageIssue[] = [], add = (id:string, found:string, replacement:string, message:string) => issues.push({ id, found, replacement, message });
  const repeat=/\b(?!(?:had|that)\b)([A-Za-z]+)\s+\1\b/i.exec(text); if(repeat) add('repeat-word',repeat[0],repeat[1],'This word appears twice.');
  const spaces=/ {2,}/.exec(text); if(spaces) add('double-space',spaces[0],' ','There is more than one space here.');
  const before=/\s+([,.;:!?])/.exec(text); if(before) add('space-punctuation',before[0],before[1],'Remove the space before punctuation.');
  const after=/(?<=[a-z])([,;!?](?=[A-Za-z])|\.(?=[A-Z][a-z]))([A-Za-z])/.exec(text); if(after) add('missing-space',after[0],`${after[1]} ${after[2]}`,'Add a space after punctuation.');
  const repeated=/([!?])\1{1,}/.exec(text); if(repeated) add('repeat-punctuation',repeated[0],repeated[1],'One mark is usually enough.');
  const lower=/(^|[.!?]\s+)([a-z])/.exec(text); if(lower) add('capitalization',lower[0],`${lower[1]}${lower[2].toUpperCase()}`,'Start the sentence with a capital letter.');
  // "a user" and "an hour" are right: the sound decides, not the letter. Abbreviations are left alone.
  const article=/\b([Aa])\s+(?!(?:uni(?!n[a-z]|m[a-z])|us[aeu]|ut[ei]|ur[aeiou]|eu|ewe|one\b|once\b|ubiq|u\b))([aeiou][a-z][a-z'-]*)\b/.exec(text); if(article) add('article-an',article[0],`${article[1]}n ${article[2]}`,'Use “an” before a vowel sound.');
  const anArticle=/\b([Aa])n\s+(?!(?:hour|honest|honou?r|heir|herb))([bcdfghjklmnpqrstvwxyz][a-z][a-z'-]*)\b/.exec(text); if(anArticle) add('article-a',anArticle[0],`${anArticle[1]} ${anArticle[2]}`,'Use “a” before a consonant sound.');
  if(text.trim() && /[A-Za-z0-9)]$/.test(text.trim())) add('terminal-punctuation',text.trim().slice(-20),`${text.trim().slice(-20)}.`,'The last sentence may need a period.');
  return issues;
}

function LanguageTool({ mode, toolId }: { mode:'spell-checker'|'grammar-checker'; toolId:string }) {
  const [text,setText]=useState('Paste or type text here to check your writting and grammer.  this this sample has issues !It also demonstrates a apple');
  const [status,setStatus]=useState('Edits stay in your browser.');
  const issues=useMemo(()=>mode==='spell-checker'?spellingIssues(text):grammarIssues(text),[mode,text]);
  const apply=(issue:LanguageIssue)=>{ setText((current)=>mode==='spell-checker'?applyWordFix(current,issue):current.replace(issue.found,issue.replacement)); setStatus(`Applied: ${issue.replacement}`); trackToolEvent('tool_success',{toolId,outputType:'text'}); };
  const applyAll=()=>{ let next=text; const list=mode==='spell-checker'?spellingIssues(next):grammarIssues(next); list.forEach((issue)=>{next=mode==='spell-checker'?applyWordFix(next,issue):next.replace(issue.found,issue.replacement)}); setText(next); setStatus(`Applied ${list.length} safe ${list.length===1?'change':'changes'}.`); };
  const save=()=>{ const blob=new Blob([text],{type:'text/plain;charset=utf-8'}), url=URL.createObjectURL(blob), a=document.createElement('a'); a.href=url;a.download=`${mode==='spell-checker'?'spell-checked':'grammar-checked'}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);trackToolEvent('tool_download',{toolId,outputType:'txt'}); };
  return <div className="rfi-tool"><style>{css}</style><div className="rfi-head"><div><strong>{mode==='spell-checker'?'Spell Checker':'Grammar Checker'}</strong><span>{status}</span></div><div className="rfi-actions"><button className="rfi-btn" onClick={applyAll} disabled={!issues.length}><CheckCircle2 size={16}/>Apply safe fixes</button><button className="rfi-btn primary" onClick={save}><Download size={16}/>Download TXT</button></div></div><div className="rfi-language-grid"><textarea className="rfi-textarea" spellCheck value={text} onChange={(e)=>setText(e.target.value)}/><div className="rfi-issues"><div className="rfi-note">{mode==='spell-checker'?'Your browser also underlines words it does not know.':'Checks for common slips. Read your text once more before you send it.'}</div>{issues.length?issues.map((issue)=><div className="rfi-issue" key={issue.id}><strong>{issue.message}</strong><span>“{issue.found}” → “{issue.replacement}”</span><button className="rfi-link" onClick={()=>apply(issue)}>Apply</button></div>):<div className="rfi-success"><CheckCircle2/>No matching issues found.</div>}</div></div></div>;
}

type SentenceItem={text:string;page:number;index:number;score:number};
const STOP=new Set('the a an and or but if then than to of in on for from by with as at is are was were be been being it its this that these those he she they we you i me my our your their not no do does did can could should would may might will just into over under about after before between during through because while where when what which who whom whose'.split(' '));
function summarize(pages:string[],length:'short'|'medium'|'detailed') {
  const sentences:SentenceItem[]=[];let index=0;
  // Headings and table rows have no full stop. They stay apart, so they do not run into the sentence below them.
  const joined=(page:string)=>page.split('\n').map((line)=>line.replace(/\s+/g,' ').trim()).filter(Boolean).reduce<string[]>((list,line)=>{const last=list[list.length-1];if(last&&!/[.!?:]["”’)]?$/.test(last)&&(last.length>=60||/^[\p{Ll},;)]/u.test(line)))list[list.length-1]=`${last} ${line}`;else list.push(line);return list},[]);
  const found=pages.flatMap((page,pageIndex)=>joined(page).flatMap((line)=>line.split(/(?<=[.!?]["”’)]?)\s+(?=["“‘(]?[\p{Lu}\p{N}])/u)).map((text)=>({text:text.trim(),page:pageIndex+1})).filter(({text})=>text.length>=35&&text.length<=650));
  const whole=found.filter(({text})=>/[.!?]["”’)]?$/.test(text));
  (whole.length?whole:found).forEach((item)=>sentences.push({...item,index:index++,score:0}));
  const freq=new Map<string,number>(); sentences.forEach((s)=>(s.text.toLowerCase().match(/[a-z][a-z'-]{2,}/g)||[]).forEach((w)=>{if(!STOP.has(w))freq.set(w,(freq.get(w)||0)+1)}));
  const max=Math.max(1,...freq.values()); sentences.forEach((s)=>{const words=s.text.toLowerCase().match(/[a-z][a-z'-]{2,}/g)||[];s.score=words.filter((w)=>!STOP.has(w)).reduce((n,w)=>n+(freq.get(w)||0)/max,0)/Math.max(8,words.length)+(s.index<3?.35:s.page===1?.15:0)});
  const limit=Math.min(sentences.length,length==='short'?5:length==='medium'?10:18); return [...sentences].sort((a,b)=>b.score-a.score).slice(0,limit).sort((a,b)=>a.index-b.index);
}
function PdfSummarizer({toolId}:{toolId:string}){
  const inputRef=useRef<HTMLInputElement>(null);const[fileName,setFileName]=useState('');const[busy,setBusy]=useState(false);const[status,setStatus]=useState('Choose a text-based PDF to create a local extractive summary.');const[pages,setPages]=useState<string[]>([]);const[length,setLength]=useState<'short'|'medium'|'detailed'>('medium');const summary=useMemo(()=>summarize(pages,length),[pages,length]);
  const open=async(file?:File)=>{if(!file)return;if(!(file.type==='application/pdf'||/\.pdf$/i.test(file.name))){setStatus('Choose a PDF file.');return}setBusy(true);setPages([]);setFileName(file.name);setStatus('Reading your PDF…');try{const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');const pdf=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;const next:string[]=[];for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n);const content=await page.getTextContent();next.push(content.items.map((item)=>'str'in item?`${cleanPdfText(item.str)}${item.hasEOL?'\n':''}`:'').join(''))}(pdf as unknown as {destroy?:()=>void}).destroy?.();if(!next.some(Boolean))throw new Error('No extractable text was found. Scanned PDFs should be processed with PDF OCR first.');setPages(next);setStatus(`Read ${next.length} ${next.length===1?'page':'pages'}.`);trackToolEvent('tool_success',{toolId,fileType:'pdf',outputType:'summary'})}catch(error){setPages([]);setStatus(error instanceof Error?error.message:'Could not summarize this PDF.');trackToolEvent('tool_error',{toolId,fileType:'pdf'})}finally{setBusy(false);if(inputRef.current)inputRef.current.value=''}};
  const summaryText=summary.map((s)=>`[p. ${s.page}] ${s.text}`).join('\n\n');const save=()=>{const blob=new Blob([summaryText],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`${baseName(fileName)}-summary.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);trackToolEvent('tool_download',{toolId,outputType:'txt'})};
  return <div className="rfi-tool"><style>{css}</style><input hidden ref={inputRef} type="file" accept="application/pdf,.pdf" onChange={(e)=>void open(e.target.files?.[0])}/><div className="rfi-head"><div><strong>PDF Summarizer</strong><span>{status}</span></div><div className="rfi-actions"><select className="rfi-select" value={length} onChange={(e)=>setLength(e.target.value as typeof length)}><option value="short">Short</option><option value="medium">Medium</option><option value="detailed">Detailed</option></select><button className="rfi-btn primary" disabled={busy} onClick={()=>inputRef.current?.click()}><FileUp size={16}/>{busy?'Reading…':fileName?'Choose another':'Choose PDF'}</button></div></div><div className="rfi-note"><Sparkles size={16}/>These sentences are quoted from your PDF. Nothing has been reworded.</div>{summary.length?<><div className="rfi-summary">{summary.map((s)=><p key={`${s.page}-${s.index}`}><span>p. {s.page}</span>{s.text}</p>)}</div><button className="rfi-btn primary" onClick={save}><Download size={16}/>Download summary</button></>:<button className="rfi-empty" onClick={()=>inputRef.current?.click()}><Search/><strong>Summarize a PDF locally</strong><span>Use PDF OCR first for scanned pages.</span></button>}</div>;
}

const css=`.rfi-tool{display:grid;gap:16px}.rfi-head{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}.rfi-title{display:flex;align-items:center;gap:10px;min-width:0}.rfi-icon{width:42px;height:42px;border-radius:12px;background:#e8f0fe;color:#0b57d0;display:grid;place-items:center}.rfi-icon svg{width:21px}.rfi-head strong{display:block;font-size:14px}.rfi-head span{display:block;color:#5f6368;font-size:12px;margin-top:3px;max-width:660px}.rfi-actions{display:flex;gap:8px;flex-wrap:wrap}.rfi-btn{border:1px solid #dadce0;border-radius:20px;background:#fff;color:#202124;padding:9px 14px;font-weight:650;cursor:pointer;display:inline-flex;align-items:center;gap:7px;text-decoration:none}.rfi-btn.primary{background:#0b57d0;color:#fff;border-color:#0b57d0}.rfi-btn.success{background:#137333;color:#fff;border-color:#137333}.rfi-btn:disabled{opacity:.5;cursor:not-allowed}.rfi-select{border:1px solid #dadce0;border-radius:20px;padding:9px 12px;background:#fff}.rfi-note{padding:11px 13px;border-radius:11px;background:#fef7e0;color:#5f4b00;font-size:12px;line-height:1.5;display:flex;gap:8px;align-items:flex-start}.rfi-paper{min-height:420px;max-height:65vh;overflow:auto;border:1px solid #dadce0;border-radius:14px;background:#fff;padding:38px 44px;line-height:1.6}.rfi-empty{min-height:330px;border:2px dashed #d5dae2;border-radius:16px;background:#fbfcfe;display:grid;place-items:center;align-content:center;gap:8px;text-align:center;padding:32px;color:#5f6368;cursor:pointer}.rfi-empty svg{width:42px;height:42px;color:#0b57d0}.rfi-empty strong{color:#202124}.rfi-download{display:flex;align-items:center;justify-content:space-between;gap:12px;border:1px solid #cde3d3;border-radius:14px;padding:13px 15px;background:#f4faf6}.rfi-download span{display:block;font-size:11px;color:#5f6368;margin-top:3px}.rfi-slide-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px}.rfi-slide-wrap>span{display:block;font-size:11px;color:#5f6368;margin-bottom:5px}.rfi-slide{border:1px solid #d5dae2;border-radius:10px;background:#fff;overflow:hidden}.rfi-slide-grid.editing{grid-template-columns:minmax(0,1fr)}.rfi-slide-grid.editing .rfi-slide-wrap{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:8px 20px;align-items:start}.rfi-slide-grid.editing .rfi-slide-wrap>span{grid-column:1/-1;margin:0}.rfi-slide-fields{display:grid;gap:8px}.tw .tw-body .rfi-slide-fields textarea:not([class*="cell"]){min-height:0;width:100%;border:1px solid #dadce0;border-radius:8px;padding:10px 12px;font:inherit;line-height:1.4;resize:vertical}@media(max-width:700px){.rfi-slide-grid.editing .rfi-slide-wrap{grid-template-columns:minmax(0,1fr)}}.rfi-language-grid{display:grid;grid-template-columns:minmax(320px,1.1fr) minmax(280px,.9fr);gap:16px}.rfi-textarea{min-height:500px;border:1px solid #dadce0;border-radius:14px;padding:18px;font:15px/1.6 Arial,sans-serif;resize:vertical}.rfi-issues{display:grid;gap:10px}.rfi-issue{border:1px solid #e0e3e7;border-radius:12px;padding:12px;background:#fff;display:grid;gap:5px}.rfi-issue strong{font-size:13px}.rfi-issue span{font-size:12px;color:#5f6368}.rfi-link{justify-self:start;border:0;background:transparent;color:#0b57d0;font-weight:700;padding:2px 0;cursor:pointer}.rfi-success{padding:18px;border:1px solid #cde3d3;border-radius:12px;background:#f4faf6;color:#137333;display:flex;gap:9px;align-items:center}.rfi-summary{border:1px solid #dadce0;border-radius:14px;background:#fff;padding:24px 28px;display:grid;gap:14px}.rfi-summary p{margin:0;line-height:1.6}.rfi-summary p span{display:inline-block;color:#0b57d0;font-size:11px;font-weight:700;margin-right:9px}@media(max-width:760px){.rfi-language-grid{grid-template-columns:1fr}.rfi-textarea{min-height:360px}.rfi-paper{padding:25px 20px}.rfi-download{align-items:flex-start;flex-direction:column}.rfi-slide-grid{grid-template-columns:1fr}}`;

export function RoadmapFinalInterface({mode,toolId}:{mode:RoadmapFinalMode;toolId:string}){
  if(mode==='spell-checker'||mode==='grammar-checker')return <LanguageTool mode={mode} toolId={toolId}/>;
  if(mode==='pdf-summarizer')return <PdfSummarizer toolId={toolId}/>;
  return <><style>{css}</style><OfficeFileTool mode={mode} toolId={toolId}/></>;
}
