'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, Search, X } from 'lucide-react';
import type { NavGroup } from '@/lib/siteNav';
import { rankTools, type SearchTool } from '@/lib/toolSearch';

export function HeaderNav({ groups, tools }: { groups: readonly NavGroup[]; tools: readonly SearchTool[] }) {
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [openGroup, setOpenGroup] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const matches = useMemo(() => rankTools(tools, query, 8), [tools, query]);

  function closeAll() {
    setOpenGroup('');
    setMobileOpen(false);
    setSearchOpen(false);
    setQuery('');
  }

  useEffect(() => { closeAll(); }, [pathname]);
  useEffect(() => { if (searchOpen) searchRef.current?.focus(); }, [searchOpen]);

  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) closeAll();
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') closeAll(); };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <div className="sh-nav-root" ref={rootRef}>
      <nav className={`sh-nav${mobileOpen ? ' is-open' : ''}`} id="site-menu" aria-label="Main navigation">
        {groups.map((group) => {
          const open = openGroup === group.label;
          return (
            <div className={`sh-group${open ? ' is-open' : ''}`} key={group.label}>
              <button type="button" className="sh-trigger" aria-expanded={open} onClick={() => { setSearchOpen(false); setOpenGroup(open ? '' : group.label); }}>
                {group.label}<ChevronDown size={16} aria-hidden="true" />
              </button>
              <div className="sh-panel">
                <div className="sh-links">
                  {group.links.map(([label, href]) => <Link href={href} key={href} prefetch={false} onClick={closeAll}>{label}</Link>)}
                </div>
                <Link className="sh-panel-all" href={group.href} prefetch={false} onClick={closeAll}>{group.hrefLabel}</Link>
              </div>
            </div>
          );
        })}
        <Link className="sh-plain" href="/tools" prefetch={false} onClick={closeAll}>All tools</Link>
      </nav>

      <button type="button" className="sh-icon" aria-label={searchOpen ? 'Close search' : 'Search tools'} aria-expanded={searchOpen} onClick={() => { const next = !searchOpen; closeAll(); setSearchOpen(next); }}>
        {searchOpen ? <X size={20} aria-hidden="true" /> : <Search size={20} aria-hidden="true" />}
      </button>
      <button type="button" className="sh-icon sh-burger" aria-label={mobileOpen ? 'Close menu' : 'Open menu'} aria-controls="site-menu" aria-expanded={mobileOpen} onClick={() => { const next = !mobileOpen; closeAll(); setMobileOpen(next); }}>
        {mobileOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
      </button>

      {searchOpen ? (
        <form className="sh-search" role="search" onSubmit={(event) => { event.preventDefault(); if (matches[0]) window.location.assign(matches[0].route); }}>
          <Search size={20} aria-hidden="true" />
          <input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tools, for example PDF to Word" aria-label="Search tools" autoComplete="off" />
          {query.trim() ? (
            <div className="sh-results">
              {matches.length ? matches.map((tool) => <Link href={tool.route} key={tool.route} prefetch={false} onClick={closeAll}>{tool.name}</Link>) : <p>No tool matches that. <Link href="/tools" onClick={closeAll}>See all tools</Link></p>}
            </div>
          ) : null}
        </form>
      ) : null}
    </div>
  );
}
