import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { FaqJsonLd } from '@/components/JsonLd';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { ToolGroups } from '@/components/ToolGroups';
import type { PlatformToolDefinition } from '@/tools/platform/catalog';

type HubAdvice = { need: string; tool: string; href: string };

export function DocumentHubPage({ title, description, path, tools, advice, faq }: {
  title: string;
  description: string;
  path: string;
  tools: readonly PlatformToolDefinition[];
  advice: readonly HubAdvice[];
  faq: Array<{ question: string; answer: string }>;
}) {
  return (
    <>
      <SiteHeader />
      <main className="hub">
        <div className="hub-top">
          <div className="hub-wrap">
            <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Tools', href: '/tools' }, { label: title }]} path={path} />
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
        </div>
        <div className="hub-wrap">
          <section className="hub-advice" aria-labelledby="advice-title">
            <h2 id="advice-title">Not sure which one you need?</h2>
            <ul>{advice.map((item) => <li key={item.need}><span>{item.need}</span><Link href={item.href}>{item.tool}</Link></li>)}</ul>
          </section>
          <ToolGroups tools={tools} />
          <section className="hub-faq" aria-labelledby="hub-faq-title">
            <h2 id="hub-faq-title">Questions and answers</h2>
            {faq.map((item) => <div key={item.question}><h3>{item.question}</h3><p>{item.answer}</p></div>)}
          </section>
        </div>
      </main>
      <SiteFooter />
      <FaqJsonLd items={faq} />
    </>
  );
}
