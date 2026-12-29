import type { CSSProperties } from 'react';
import {
  Accessibility,
  ArrowDown,
  ArrowRightLeft,
  Code2,
  Copy,
  Crop,
  Eraser,
  Eye,
  FilePlus2,
  FileSearch,
  FileText,
  Files,
  Hash,
  Image,
  Languages,
  Layers3,
  Lock,
  Mic,
  Minimize2,
  Pencil,
  PenLine,
  Presentation,
  RefreshCw,
  RotateCw,
  ScanLine,
  Scissors,
  Search,
  Settings,
  Shield,
  Stamp,
  Table2,
  Trash2,
  Type,
  Unlock,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { PlatformToolDefinition } from '@/tools/platform/catalog';
import { toolPalette } from '@/lib/toolDesign';

type VisualMeta = {
  icon: LucideIcon;
};

function visualMeta(tool: PlatformToolDefinition): VisualMeta {
  const value = `${tool.id} ${tool.route} ${tool.name} ${tool.kind} ${tool.primaryIntent}`.toLowerCase();

  if (tool.route === '/pdf-to-word') return { icon: FileText };
  if (/compress|shrink|reduce file/.test(value)) return { icon: Minimize2 };
  if (/merge|combine/.test(value)) return { icon: Files };
  if (/split|extract page/.test(value)) return { icon: Scissors };
  if (/crop/.test(value)) return { icon: Crop };
  if (/page numbers|number.*pages/.test(value)) return { icon: Hash };
  if (/rotate/.test(value)) return { icon: RotateCw };
  if (/watermark|stamp/.test(value)) return { icon: Stamp };
  if (/sign|signature/.test(value)) return { icon: PenLine };
  if (/protect|encrypt|password/.test(value) && !/unlock|decrypt|remove/.test(value)) return { icon: Lock };
  if (/unlock|decrypt/.test(value)) return { icon: Unlock };
  if (/repair|fix document|recover/.test(value)) return { icon: Wrench };
  if (/redact/.test(value)) return { icon: Shield };
  if (/ocr|scan/.test(value)) return { icon: ScanLine };
  if (/compare/.test(value)) return { icon: RefreshCw };
  if (/find/.test(value)) return { icon: Search };
  if (/replace/.test(value)) return { icon: RefreshCw };
  if (/remove formatting|clear formatting/.test(value)) return { icon: Eraser };
  if (/remove.*metadata/.test(value)) return { icon: Trash2 };
  if (/metadata|properties|info/.test(value)) return { icon: Settings };
  if (/remove|delete/.test(value)) return { icon: Trash2 };
  if (/sort/.test(value)) return { icon: ArrowDown };
  if (/character count|word count|count/.test(value)) return { icon: Hash };
  if (/case|uppercase|lowercase/.test(value)) return { icon: Type };
  if (/notepad|write notes/.test(value)) return { icon: Pencil };
  if (/speech|\bvoice|dictat/.test(value)) return { icon: Mic };
  if (/translate|language/.test(value)) return { icon: Languages };
  if (/accessib/.test(value)) return { icon: Accessibility };
  if (/html|markdown|code/.test(value)) return { icon: Code2 };
  if (/flatten|layer/.test(value)) return { icon: Layers3 };
  if (/image|jpg|jpeg|png/.test(value)) return { icon: Image };
  if (/spreadsheet|xlsx|xls\b|csv/.test(value)) return { icon: Table2 };
  if (/presentation|powerpoint|pptx|ppt\b/.test(value)) return { icon: Presentation };
  if (/create|maker|generator|invoice|proposal|resume|memo|agenda|minutes/.test(value)) return { icon: FilePlus2 };
  if (/view|reader|preview/.test(value)) return { icon: Eye };
  if (/edit|annotat|fill/.test(value)) return { icon: Pencil };
  if (/txt|plain text|text file/.test(value)) return { icon: Type };
  if (/search|inspect|analy/.test(value)) return { icon: FileSearch };
  if (/copy/.test(value)) return { icon: Copy };
  if (/convert|\bto\b/.test(value) || tool.kind === 'converter') return { icon: ArrowRightLeft };
  if (/text|writing/.test(value)) return { icon: Type };

  return { icon: FileText };
}

const sizeMap = {
  sm: { box: 36, icon: 18, radius: 8 },
  md: { box: 44, icon: 22, radius: 10 },
  lg: { box: 60, icon: 30, radius: 12 },
} as const;

export function ToolVisual({ tool, size = 'md' }: { tool: PlatformToolDefinition; size?: 'sm' | 'md' | 'lg' }) {
  const { box, icon, radius } = sizeMap[size];
  const { icon: Icon } = visualMeta(tool);
  const style = { width: box, height: box, borderRadius: radius, background: toolPalette(tool).primary } as CSSProperties;

  return (
    <span className="tv" style={style} aria-hidden="true"><Icon width={icon} height={icon} strokeWidth={2.1} /></span>
  );
}
