/** Finds the lines of a PDF that answer a question. It only quotes the file and never writes text of its own. */
interface Passage {
  text: string;
  page: number;
  heading: boolean;
  /** The heading this passage sits under. */
  under: number;
}

export interface PassageAnswer {
  text: string;
  refs: number[];
}

const COMMON = new Set('the a an and or but if to of in on for from by with as at is are was were be been it this that these those do does did can could should would may might will what which who whom whose how why when where tell explain about please document pdf file page there their they them you your we our us me my i he she his her its has have had much many any all not no so than then into'.split(' '));

/** Joins lines that belong to one sentence. Headings, list items and table rows stay on their own. */
export function joinLines(page: string): string[] {
  return page.split('\n').map((line) => line.replace(/\s+/g, ' ').trim()).filter(Boolean).reduce<string[]>((list, line) => {
    const last = list[list.length - 1];
    if (last && !/[.!?:]["”’)]?$/.test(last) && (last.length >= 60 || /^[\p{Ll},;)]/u.test(line))) list[list.length - 1] = `${last} ${line}`;
    else list.push(line);
    return list;
  }, []);
}

const stem = (word: string) => {
  const plain = word.replace(/['’]s?$/, '');
  if (plain.length < 5) return plain.length === 4 && /[^su]s$/.test(plain) ? plain.slice(0, -1) : plain;
  return plain.replace(/ies$/, 'y').replace(/(?:ing|ed|es)$/, '').replace(/([^s])s$/, '$1').replace(/e$/, '');
};
const wordsOf = (text: string) => (text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'’]*/gu) ?? []);
const keysOf = (text: string) => wordsOf(text).filter((word) => !COMMON.has(word)).map(stem);

const MONTHS = /\b(?:jan(?:uary)?|feb(?:ruary)?|march|april|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|(?:mon|tues|wednes|thurs|fri|satur|sun)day|\d{1,2}[:.]\d{2}|\d{1,2}\s?[ap]\.?m|(?:19|20)\d{2}|\d{1,2}\/\d{1,2})\b/i;
/** What an answer to each kind of question tends to contain. */
const HINTS: [RegExp, RegExp][] = [
  [/\bwhen\b|\bwhat (?:day|date|time|year)\b|\bdeadline\b/i, MONTHS],
  [/\bhow much\b|\bcost|\bprice|\bpaid?\b|\bamount\b|\bsalary\b|\bfee\b/i, /[$€£¥₹]\s?\d|\d[\d,.]*\s?(?:dollars|euros|pounds|usd|cad|eur|gbp|%)/i],
  [/\bhow (?:many|long|old|far|big)\b/i, /\d|\b(?:one|two|three|four|five|six|seven|eight|nine|ten)\b/i],
  [/\be-?mail\b/i, /\S+@\S+\.\S+/],
  [/\bphone\b|\bnumber\b/i, /\d{3}/],
];

function readPassages(pages: readonly string[]): Passage[] {
  const passages: Passage[] = [];
  let under = -1;
  pages.forEach((page, index) => joinLines(page).forEach((line) => line.split(/(?<=[.!?]["”’)]?)\s+(?=["“‘(]?[\p{Lu}\p{N}])/u).forEach((part) => {
    const text = part.replace(/^[^\p{L}\p{N}$€£¥("“‘#@+-]+/u, '').trim();
    if (text.length < 3) return;
    const heading = text.length <= 70 && !/[.!?,;]$/.test(text) && !/\d[\d,.]*\d|[$€£]/.test(text) && /^\p{Lu}/u.test(text) && wordsOf(text).length <= 9;
    if (heading) under = passages.length;
    passages.push({ text: text.length > 900 ? `${text.slice(0, 900)}…` : text, page: index + 1, heading, under: heading ? -1 : under });
  })));
  return passages;
}

export function answerFrom(pages: readonly string[], question: string): PassageAnswer {
  const asked = [...new Set(keysOf(question))];
  if (!asked.length) return { text: 'Try a question that uses words from the document.', refs: [] };
  const passages = readPassages(pages);
  const keys = passages.map((passage) => keysOf(passage.text));
  const matches = (key: string, word: string) => key === word || (word.length >= 5 && key.startsWith(word)) || (key.length >= 5 && word.startsWith(key));
  const weights = asked.map((word) => Math.log(1 + passages.length / (1 + keys.filter((list) => list.some((key) => matches(key, word))).length)));
  const total = weights.reduce((sum, weight) => sum + weight, 0) || 1;
  const hint = HINTS.find(([kind]) => kind.test(question))?.[1];

  const scored = passages.map((passage, index) => {
    const own = asked.map((word) => keys[index].some((key) => matches(key, word)));
    const above = passage.under < 0 ? [] : asked.map((word) => keys[passage.under].some((key) => matches(key, word)));
    const found = weights.reduce((sum, weight, position) => sum + (own[position] ? weight : above[position] ? weight * 0.6 : 0), 0) / total;
    if (!found) return { index, score: 0 };
    // Words asked next to each other count for more when they also stand together in the file.
    const pairs = asked.slice(1).filter((word, position) => keys[index].some((key, at) => at > 0 && matches(key, word) && matches(keys[index][at - 1], asked[position]))).length;
    const score = found + pairs * 0.25 + (hint?.test(passage.text) ? 0.45 : 0) + (/[.!?]$/.test(passage.text) ? 0.05 : 0) - (passage.heading ? 0.1 : 0);
    return { index, score };
  }).filter((item) => item.score > 0).sort((a, b) => b.score - a.score || a.index - b.index);

  if (!scored.length || scored[0].score < 0.3) return { text: 'I could not find that in this PDF. Try other words, such as a name, a number or a topic.', refs: [] };
  const top = scored[0];
  const lead = passages[top.index];
  if (lead.heading && !hint) {
    // A heading that matches the question is best answered with what stands below it.
    // The first line below can look like a heading too, such as the titles of a table.
    const below: Passage[] = [];
    for (let index = top.index + 1; index < passages.length && below.length < 6 && (!passages[index].heading || index === top.index + 1); index += 1) below.push(passages[index]);
    if (below.length) return { text: [lead.text, ...below.map((passage) => passage.text)].join('\n'), refs: [...new Set([lead, ...below].map((passage) => passage.page))] };
  }
  // Headers and footers repeat on every page, so each line is quoted once.
  const seen = new Set<string>();
  const best = scored.filter((item) => {
    const { text, heading } = passages[item.index];
    if (item.score < top.score * 0.75 || heading || seen.has(text)) return false;
    seen.add(text);
    return true;
  }).slice(0, 3);
  const chosen = best.length ? best : [top];
  return { text: chosen.map((item) => passages[item.index].text).join('\n\n'), refs: [...new Set(chosen.map((item) => passages[item.index].page))] };
}
