'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, ArrowRightLeft, ChevronDown, ChevronLeft, ChevronRight, FilePlus2, FileText, Files, Menu, Search, X } from 'lucide-react';
import type { NavGroup, NavLink } from '@/lib/siteNav';
import { rankTools, type SearchTool } from '@/lib/toolSearch';

const groupIcons = [ArrowRightLeft, Files, FileText, FilePlus2];

export function HeaderNav({ groups, popular, icons, tools }: { groups: readonly NavGroup[]; popular: readonly NavLink[]; icons: Record<string, ReactNode>; tools: readonly SearchTool[] }) {
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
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

  // The phone menu fills the screen, so the page behind it must not scroll.
  useEffect(() => {
    if (!mobileOpen) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const wide = window.matchMedia('(min-width: 901px)');
    const onWide = () => { if (wide.matches) closeAll(); };
    wide.addEventListener('change', onWide);
    return () => { document.body.style.overflow = before; wide.removeEventListener('change', onWide); };
  }, [mobileOpen]);
  useEffect(() => { if (mobileOpen) navRef.current?.scrollTo(0, 0); }, [mobileOpen, openGroup]);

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
      {openGroup && !mobileOpen ? <div className="sh-shade" aria-hidden="true" onClick={closeAll} /> : null}
      <nav ref={navRef} className={`sh-nav${mobileOpen ? ' is-open' : ''}${openGroup ? ' has-group' : ''}`} id="site-menu" aria-label="Main navigation">
        <div className="sh-phone">
          <button type="button" className="sh-find" onClick={() => { closeAll(); setSearchOpen(true); }}><Search size={20} aria-hidden="true" />Search all {tools.length} tools</button>
          <p className="sh-title">Popular</p>
          <div className="sh-popular">
            {popular.map(([label, href]) => <Link href={href} key={href} prefetch={false} onClick={closeAll}>{icons[href]}<span>{label}</span></Link>)}
          </div>
          <p className="sh-title">Browse</p>
        </div>
        {groups.map((group, index) => {
          const open = openGroup === group.label;
          const Icon = groupIcons[index];
          return (
            <div className={`sh-group${open ? ' is-open' : ''}`} key={group.label}>
              <button type="button" className="sh-trigger" aria-expanded={open} onClick={() => { setSearchOpen(false); setOpenGroup(open ? '' : group.label); }}>
                <ChevronLeft className="sh-back" size={24} aria-hidden="true" />
                <span className={`sh-badge is-${index}`} aria-hidden="true"><Icon size={22} /></span>
                <span className="sh-name">{group.label}<small>{group.about}</small></span>
                <ChevronDown className="sh-down" size={16} aria-hidden="true" />
                <ChevronRight className="sh-next" size={20} aria-hidden="true" />
              </button>
              <div className="sh-panel">
                <div className="sh-sections">
                  {group.sections.map((section) => (
                    <div className="sh-links" key={section.title}>
                      <p className="sh-title">{section.title}</p>
                      {section.links.map(([label, href]) => <Link href={href} key={href} prefetch={false} onClick={closeAll}>{icons[href]}<span>{label}</span></Link>)}
                    </div>
                  ))}
                </div>
                <Link className="sh-panel-all" href={group.href} prefetch={false} onClick={closeAll}>{group.hrefLabel}<ArrowRight size={18} aria-hidden="true" /></Link>
              </div>
            </div>
          );
        })}
        <Link className="sh-plain" href="/tools" prefetch={false} onClick={closeAll}>All tools<ArrowRight className="sh-next" size={20} aria-hidden="true" /></Link>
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
