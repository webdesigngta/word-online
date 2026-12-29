'use client';

import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { trackToolEvent } from '@/lib/toolAnalytics';
import { countWords, sentenceStats } from '@/tools/writing/sentences';
import './quickTools.css';

const LONG = 25;
const SHOWN = 500;

export function SentenceCounterInterface({ toolId }: { toolId: string }) {
  const used = useRef(false);
  const [text, setText] = useState('');
  const settled = useDeferredValue(text);
  const stats = useMemo(() => sentenceStats(settled), [settled]);
  const lengths = useMemo(() => stats.sentences.map(countWords), [stats]);
  const long = lengths.filter((length) => length > LONG).length;
  const cards: Array<[string, number]> = [
    ['Sentences', stats.sentences.length], ['Words', stats.words], ['Characters', stats.characters], ['Paragraphs', stats.paragraphs],
    ['Words per sentence', stats.averageWords], ['Longest sentence', stats.longest], ['Shortest sentence', stats.shortest], [`Over ${LONG} words`, long],
  ];

  return (
    <div className="qt">
      <textarea
        className="qt-text"
        rows={8}
        value={text}
        placeholder="Type or paste your text here"
        aria-label="Your text"
        onChange={(event) => {
          if (!used.current) { used.current = true; trackToolEvent('tool_start', { toolId, fileType: 'text' }); }
          setText(event.target.value);
        }}
      />
      <dl className="qt-stats">{cards.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value.toLocaleString('en-US')}</dd></div>)}</dl>
      {stats.sentences.length ? (
        <>
          <div className="qt-actions">
            <button type="button" className="qt-btn" onClick={() => setText('')}>Clear text</button>
            <span className="qt-status">{long ? `${long} long ${long === 1 ? 'sentence is' : 'sentences are'} marked below.` : 'No sentence is longer than 25 words.'}</span>
          </div>
          <ol className="qt-sentences" aria-label="Your sentences" tabIndex={0}>
            {stats.sentences.slice(0, SHOWN).map((sentence, index) => (
              <li key={index} className={lengths[index] > LONG ? 'is-long' : undefined}><span>{index + 1}</span>{sentence}<span>{lengths[index]} {lengths[index] === 1 ? 'word' : 'words'}</span></li>
            ))}
          </ol>
          {stats.sentences.length > SHOWN ? <span className="qt-status">The list shows the first {SHOWN} sentences. The totals include all of them.</span> : null}
        </>
      ) : null}
    </div>
  );
}
