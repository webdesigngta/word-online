import Link from 'next/link';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { ToolVisual } from '@/components/ToolVisual';
import type { ToolContent } from '@/lib/content';
import { relatedTools } from '@/lib/relatedTools';
import { toolHeading, toolSection } from '@/lib/toolHeading';
import type { PlatformToolDefinition } from '@/tools/platform/catalog';

function howToTitle(tool: PlatformToolDefinition) {
  const heading = toolHeading(tool, tool.name);
  if (/^convert /i.test(heading)) return `How to ${heading.charAt(0).toLowerCase()}${heading.slice(1)}`;
  return `How to use ${heading}`;
}

export function ToolPageContent({ tool, content }: { tool: PlatformToolDefinition; content: ToolContent }) {
  const section = toolSection(tool);
  const related = relatedTools(tool);

  return (
    <div className="tc">
      <section className="tc-how" aria-labelledby="how-title">
        <h2 id="how-title">{howToTitle(tool)}</h2>
        <ol>
          {content.steps.map((step, index) => (
            <li key={step.title}><span aria-hidden="true">{index + 1}</span><h3>{step.title}</h3><p>{step.text}</p></li>
          ))}
        </ol>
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
          <div>
            {content.faq.map((item, index) => (
              <details key={item.question} open={index === 0}>
                <summary><h3>{item.question}</h3><ChevronDown size={20} aria-hidden="true" /></summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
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
