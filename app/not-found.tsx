import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';

export const metadata: Metadata = { title: 'Page not found | Doc321', robots: { index: false } };

const popular = [['Edit PDF', '/edit-pdf'], ['PDF to Word', '/pdf-to-word'], ['Word to PDF', '/word-to-pdf'], ['Merge PDF', '/merge-pdf'], ['Compress PDF', '/compress-pdf'], ['Word Online', '/word-online']];

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="fwo-info-page">
        <div className="fwo-info-wrap">
          <section className="fwo-info-hero">
            <h1>We can&apos;t find that page</h1>
            <p className="fwo-info-lead">The address may be mistyped, or the page may have moved. Try one of these, or <Link href="/tools">see all tools</Link>.</p>
          </section>
          <div className="fwo-info-links">{popular.map(([label, href]) => <Link href={href} key={href}>{label}</Link>)}</div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
