import type { Metadata } from 'next';
import { toolContent } from './content';
import { searchTitle } from './content/titles';
import { sharePicture } from './toolPictures';
import { absoluteUrl, allowIndexing, site } from './site';
import { getAllPlatformToolByRoute } from '@/tools/platform/allTools';

function truncateMeta(value: string, max = 158) {
  if (value.length <= max) return value;
  const sliced = value.slice(0, max - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 110 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

/** Adds the longest closing line that still fits in a search result. */
function withClosing(tagline: string) {
  const closings = [' Free, with no account needed, and your files stay on your device.', ' Free, private and no account needed.', ' Free, no account needed.'];
  const closing = closings.find((item) => tagline.length + item.length <= 158) ?? '';
  return `${tagline}${closing}`;
}

function toolSeoCopy(path: string, title: string, description: string) {
  const tool = getAllPlatformToolByRoute(path);
  if (!tool) return { title, description };

  const seoTitle = searchTitle(path) ?? title;
  const tagline = toolContent(path)?.tagline;
  const seoDescription = truncateMeta(tagline ? withClosing(tagline) : description);

  return { title: seoTitle, description: seoDescription };
}

export function pageMetadata({
  title,
  description,
  path,
  canonicalPath = path,
}: {
  title: string;
  description: string;
  path: string;
  /** Set on pages that repeat another page, so search engines index only the main one. */
  canonicalPath?: string;
}): Metadata {
  const seo = toolSeoCopy(path, title, description);
  const images = [{ url: absoluteUrl(sharePicture(path)), width: 1200, height: 630, alt: seo.title }];

  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: absoluteUrl(canonicalPath) },
    robots: allowIndexing && canonicalPath === path
      ? { index: true, follow: true }
      : { index: false, follow: allowIndexing, noarchive: true },
    openGraph: {
      type: 'website',
      siteName: site.name,
      title: seo.title,
      description: seo.description,
      url: absoluteUrl(path),
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title: seo.title,
      description: seo.description,
      images,
    },
  };
}
