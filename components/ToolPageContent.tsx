import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { FaqList } from '@/components/FaqList';
import { ToolVisual } from '@/components/ToolVisual';
import type { ToolContent } from '@/lib/content';
import { relatedTools } from '@/lib/relatedTools';
import { howToTitle } from '@/lib/howTo';
import { toolPicture } from '@/lib/toolPictures';
import { toolSection } from '@/lib/toolHeading';
import type { PlatformToolDefinition } from '@/tools/platform/catalog';

export function ToolPageContent({ tool, content }: { tool: PlatformToolDefinition; content: ToolContent }) {
  const section = toolSection(tool);
  const related = relatedTools(tool);
  const picture = toolPicture(tool.route);

  return (
    <div className="tc">
      <section className={picture ? 'tc-how with-picture' : 'tc-how'} aria-labelledby="how-title">
        <h2 id="how-title">{howToTitle(tool)}</h2>
        <ol>
          {content.steps.map((step, index) => (
            <li key={step.title}><span aria-hidden="true">{index + 1}</span><h3>{step.title}</h3><p>{step.text}</p></li>
          ))}
        </ol>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {picture ? <img src={picture.src} alt={picture.alt} width={1200} height={720} loading="lazy" decoding="async" /> : null}
      </section>

      {content.details?.length ? (
        <section className="tc-about" aria-labelledby="about-title">
          <h2 id="about-title">Good to know</h2>
          <div>{content.details.map((item) => <article key={item.title}><h3>{item.title}</h3><p>{item.text}</p></article>)}</div>
        </section>
      ) : null}

      {content.faq?.length ? (
        <section className="tc-faq" aria-labelledby="faq-title">
          <h2 id="faq-title">Questions and answers</h2>
          <FaqList items={content.faq} />
        </section>
      ) : null}

      <section className="tc-related" aria-labelledby="related-title">
        <div className="tc-related-head">
          <h2 id="related-title">Related tools</h2>
          <Link href={section.href}>{section.href === '/tools' ? 'All tools' : `More in ${section.label}`}<ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        <div className="tc-tiles">
          {related.map((item) => (
            <Link href={item.route} key={item.route}><ToolVisual tool={item} size="sm" /><span>{item.name}</span></Link>
          ))}
        </div>
      </section>
    </div>
  );
}
