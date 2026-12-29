'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { rankTools, type SearchTool } from '@/lib/toolSearch';

export function ToolSearch({ tools }: { tools: readonly SearchTool[] }) {
  const [query, setQuery] = useState('');
  const matches = useMemo(() => rankTools(tools, query, 8), [tools, query]);

  return (
    <form className="ts" role="search" onSubmit={(event) => { event.preventDefault(); if (matches[0]) window.location.assign(matches[0].route); }}>
      <Search size={22} aria-hidden="true" />
      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="What do you need to do?" aria-label="Search tools" autoComplete="off" />
      {query ? <button type="button" aria-label="Clear search" onClick={() => setQuery('')}><X size={18} aria-hidden="true" /></button> : null}
      {query.trim() ? (
        <div className="ts-results">
          {matches.length
            ? matches.map((tool) => <Link href={tool.route} key={tool.route} prefetch={false}>{tool.name}</Link>)
            : <p>No tool matches that. Try a file type, such as PDF or Word.</p>}
        </div>
      ) : null}
    </form>
  );
}
