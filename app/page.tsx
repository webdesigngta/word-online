import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SiteJsonLd } from '@/components/JsonLd';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { ToolSearch } from '@/components/ToolSearch';
import { ToolTile } from '@/components/ToolTile';
import { searchIndex } from '@/lib/searchIndex';
import { pageMetadata } from '@/lib/seo';
import { allLivePlatformTools } from '@/tools/platform/allTools';

export const metadata = pageMetadata({
  title: 'DOC321: Free PDF, Word and Document Tools Online',
  description: 'Free online tools to convert, compress, merge, edit and sign PDFs, and to work with Word, Excel and images. No account, and files stay on your device.',
  path: '/',
});

const byRoute = new Map(allLivePlatformTools.map((tool) => [tool.route, tool]));
const pick = (routes: readonly string[]) => routes.map((route) => byRoute.get(route)).filter((tool) => tool !== undefined);

const popular = pick(['/pdf-to-word', '/compress-pdf', '/merge-pdf', '/edit-pdf', '/word-to-pdf', '/jpg-to-pdf', '/split-pdf', '/sign-pdf', '/pdf-to-excel', '/docx-editor', '/image-to-word', '/resume-maker']);

const jobs = [
  {
    title: 'Get a PDF ready to send',
    text: 'Make it smaller, put several files in one, add your signature or lock it with a password.',
    routes: ['/compress-pdf', '/merge-pdf', '/sign-pdf', '/protect-pdf'],
  },
  {
    title: 'Edit what you cannot type into',
    text: 'Turn PDFs, scans and photos into Word or Excel files, then change what you need.',
    routes: ['/pdf-to-word', '/pdf-to-excel', '/scan-to-word', '/image-to-excel'],
  },
  {
    title: 'Finish a Word document',
    text: 'Join chapters, compare versions, add page numbers and clear hidden details before you share.',
    routes: ['/merge-word-documents', '/compare-word-documents', '/add-page-numbers-word', '/remove-word-metadata'],
  },
  {
    title: 'Start something new',
    text: 'Fill in a short form and download a document that already looks right.',
    routes: ['/resume-maker', '/invoice-maker', '/proposal-maker', '/meeting-minutes-maker'],
  },
];

const sections = [
  ['Convert files', '/convert'], ['Edit documents', '/edit'], ['View documents', '/view'], ['Create documents', '/create'],
] as const;

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main className="home">
        <section className="home-hero">
          <h1>Every document tool you need, in one place</h1>
          <p>Convert, compress, merge, edit and sign. It is free, there is no account to create, and your files stay on your device.</p>
          <ToolSearch tools={searchIndex} />
        </section>

        <section className="home-wrap home-popular" aria-labelledby="popular-title">
          <div className="home-head">
            <h2 id="popular-title">Popular tools</h2>
            <Link href="/tools">See all {allLivePlatformTools.length} tools<ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <div className="tiles">{popular.map((tool) => <ToolTile tool={tool} key={tool.id} />)}</div>
        </section>

        <section className="home-jobs" aria-labelledby="jobs-title">
          <div className="home-wrap">
            <h2 id="jobs-title">What are you trying to do?</h2>
            <div className="home-job-grid">
              {jobs.map((job) => (
                <article key={job.title}>
                  <h3>{job.title}</h3>
                  <p>{job.text}</p>
                  <ul>{pick(job.routes).map((tool) => <li key={tool.id}><Link href={tool.route}>{tool.name}</Link></li>)}</ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="home-wrap home-private" aria-labelledby="private-title">
          <div>
            <h2 id="private-title">Your files stay with you</h2>
            <p>Many document sites copy your file to their servers to work on it. Doc321 does the work inside your browser instead. Your contract, payslip or homework is not uploaded, so there is nothing for us to store or delete.</p>
            <Link href="/security">How your files are handled<ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <dl>
            <div><dt>Uploads</dt><dd>None. The tools read files on your device.</dd></div>
            <div><dt>Account</dt><dd>Not needed.</dd></div>
            <div><dt>Price</dt><dd>Free, with no daily limit.</dd></div>
          </dl>
        </section>

        <nav className="home-wrap home-sections" aria-label="Browse by task">
          {sections.map(([label, href]) => <Link href={href} key={href}>{label}<ArrowRight size={18} aria-hidden="true" /></Link>)}
        </nav>
      </main>
      <SiteFooter />
      <SiteJsonLd />
    </>
  );
}
