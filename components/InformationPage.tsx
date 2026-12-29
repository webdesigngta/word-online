import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';

export type InformationSection = {
  title: string;
  body: string;
  items?: string[];
  links?: Array<readonly [string, string] | string[]>;
};

export function InformationPage({
  path,
  eyebrow,
  title,
  description,
  sections,
  related = [],
}: {
  path: string;
  eyebrow: string;
  title: string;
  description: string;
  sections: InformationSection[];
  related?: Array<{ label: string; href: string }>;
}) {
  return (
    <>
      <SiteHeader />
      <main className="fwo-info-page">
        <div className="fwo-info-wrap">
          <Breadcrumbs path={path} items={[{ label: 'Home', href: '/' }, { label: eyebrow }]} />
          <section className="fwo-info-hero">
            <h1>{title}</h1>
            <p className="fwo-info-lead">{description}</p>
          </section>
          <div className="fwo-info-sections">
            {sections.map((section) => (
              <section className="fwo-info-section" key={section.title}>
                <h2>{section.title}</h2>
                <p>{section.body}</p>
                {section.items?.length ? <ul>{section.items.map((item) => <li key={item}>{item}</li>)}</ul> : null}
                {section.links?.length ? <div className="fwo-info-links">{section.links.map(([label, href]) => <Link href={href} key={href}>{label}</Link>)}</div> : null}
              </section>
            ))}
          </div>
          {related.length ? (
            <section className="fwo-info-related">
              <h2>Related pages</h2>
              <div className="fwo-info-links">{related.map((item) => <Link href={item.href} key={item.href}>{item.label}</Link>)}</div>
            </section>
          ) : null}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
