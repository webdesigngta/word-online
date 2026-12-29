import Link from 'next/link';
import { footerColumns } from '@/lib/siteNav';

export function SiteFooter() {
  return (
    <footer className="sf">
      <div className="sf-inner">
        <div className="sf-about">
          <Link href="/" aria-label="DOC321 home">
            <img src="/doc321-logo.svg?v=2" width="274" height="58" alt="DOC321" loading="lazy" decoding="async" />
          </Link>
          <p>Free tools for PDF, Word, Excel and everyday documents. The work happens in your browser, so your files are never sent to our servers.</p>
        </div>
        {footerColumns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2>{column.title}</h2>
            <ul>{column.links.map(([label, href]) => <li key={href}><Link href={href} prefetch={false}>{label}</Link></li>)}</ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
