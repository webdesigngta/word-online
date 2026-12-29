import Link from 'next/link';
import { HeaderNav } from '@/components/HeaderNav';
import { searchIndex } from '@/lib/searchIndex';
import { headerMenu } from '@/lib/siteNav';

type SiteHeaderProps = {
  contextTitle?: string;
  contextMetaId?: string;
  contextMeta?: string;
};

export function SiteHeader({ contextTitle, contextMetaId, contextMeta = '' }: SiteHeaderProps = {}) {
  return (
    <header className={`sh${contextTitle ? ' has-context' : ''}`}>
      <div className="sh-inner">
        <div className="sh-brand">
          <Link href="/" className="sh-logo" aria-label="DOC321 home">
            <img src="/doc321-logo.svg?v=2" width="274" height="58" alt="DOC321" decoding="async" fetchPriority="high" />
          </Link>
          {contextTitle ? (
            <div className="sh-context">
              <strong>{contextTitle}</strong>
              <span id={contextMetaId}>{contextMeta || 'Saved on this device'}</span>
            </div>
          ) : null}
        </div>
        <HeaderNav groups={headerMenu} tools={searchIndex} />
      </div>
    </header>
  );
}
