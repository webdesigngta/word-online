import Link from 'next/link';
import { absoluteUrl } from '@/lib/site';

export type BreadcrumbItem = { label: string; href?: string };

export function Breadcrumbs({ items, path }: { items: readonly BreadcrumbItem[]; path?: string }) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => {
      const target = item.href ?? path;
      return { '@type': 'ListItem', position: index + 1, name: item.label, ...(target ? { item: absoluteUrl(target) } : {}) };
    }),
  };
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <ol>
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`}>
            {item.href ? <Link href={item.href}>{item.label}</Link> : <span aria-current="page">{item.label}</span>}
          </li>
        ))}
      </ol>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
    </nav>
  );
}
