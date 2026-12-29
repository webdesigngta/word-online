export interface SentenceStats {
  sentences: string[];
  words: number;
  characters: number;
  paragraphs: number;
  averageWords: number;
  longest: number;
  shortest: number;
}

const ABBREVIATION = /(?:^|[\s("'“‘])(?:mr|mrs|ms|dr|prof|sr|jr|st|mt|rev|hon|gen|col|capt|lt|sgt|vs|etc|approx|dept|est|fig|no|vol|inc|ltd|co|corp|ave|blvd|rd|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec|e\.g|i\.e|a\.m|p\.m|u\.s|u\.k|[a-z])\.$/i;
/** These can end a sentence too, so what comes next decides. */
const MAY_END = /(?:etc|inc|ltd|co|corp|jr|sr|a\.m|p\.m|u\.s|u\.k)\.$/i;

export function countWords(text: string) {
  return text.match(/[\p{L}\p{N}]+(?:[’'.,:/@-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
}

function pieces(line: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    return Array.from(new Intl.Segmenter(undefined, { granularity: 'sentence' }).segment(line), (part) => part.segment);
  }
  return line.match(/[^.!?。！？]+(?:[.!?。！？]+["'”’)\]]*\s*|$)/gu) ?? [line];
}

/** Splits text into sentences. Each line break ends a sentence, so headings and list items count too. */
export function splitSentences(text: string): string[] {
  const sentences: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    let current = '';
    const parts = pieces(line);
    parts.forEach((part, index) => {
      current += part;
      const ended = current.trim();
      const next = (parts[index + 1] ?? '').trim();
      const abbreviation = ABBREVIATION.test(ended) && !/(?:^|\s)I\.$/.test(ended);
      const startsNew = /^["'“‘(]?\p{Lu}/u.test(next);
      if (next && abbreviation && !(MAY_END.test(ended) && startsNew)) return;
      // "Really?" she asked. is one sentence.
      if (/[!?…]+["”’']$/.test(ended) && /^\p{Ll}/u.test(next)) return;
      if (/[\p{L}\p{N}]/u.test(ended)) sentences.push(ended);
      current = '';
    });
  }
  return sentences;
}

export function sentenceStats(text: string): SentenceStats {
  const sentences = splitSentences(text);
  const lengths = sentences.map(countWords);
  const words = countWords(text);
  return {
    sentences,
    words,
    characters: Array.from(text).length,
    paragraphs: text.split(/\n\s*\n/).filter((block) => block.trim()).length,
    averageWords: sentences.length ? Math.round((words / sentences.length) * 10) / 10 : 0,
    longest: lengths.length ? Math.max(...lengths) : 0,
    shortest: lengths.length ? Math.min(...lengths) : 0,
  };
}
