import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import localFont from 'next/font/local';
import './globals.css';
import './google-style.css';
import './material-icons.css';
import './docs-editor.css';
import './doc321-brand.css';
import './site.css';
import { ScrollToTop } from '@/components/ScrollToTop';
import { absoluteUrl, allowIndexing, site, siteUrl } from '@/lib/site';

const criticalEditorCss = `
  html:not(.fwo-ui-ready) .editor-route .word-app.docs-word-app {
    visibility: hidden !important;
  }
`;

const inter = localFont({ src: './fonts/inter-latin-wght-normal.woff2', weight: '100 900', display: 'swap', variable: '--font-inter' });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'DOC321 – Free Online Document Tools', template: '%s | DOC321' },
  description: site.description,
  applicationName: site.name,
  category: 'productivity',
  keywords: ['word online','free word editor','docx editor online','edit docx online','pdf tools','document tools','online document editor'],
  authors: [{ name: 'DOC321' }],
  creator: 'DOC321',
  publisher: 'DOC321',
  referrer: 'origin-when-cross-origin',
  robots: allowIndexing ? { index: true, follow: true } : { index: false, follow: false, noarchive: true },
  icons: {
    icon: [{ url: absoluteUrl('/favicon.ico?v=2'), sizes: '48x48' }, { url: absoluteUrl('/favicon.svg?v=2'), type: 'image/svg+xml' }],
    apple: { url: absoluteUrl('/apple-touch-icon.png?v=2'), sizes: '180x180' },
  },
  manifest: absoluteUrl('/manifest.webmanifest'),
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0B66E6',
  colorScheme: 'light',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={inter.variable}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: criticalEditorCss }} />
      </head>
      <body>
        {children}
        <ScrollToTop />
      </body>
    </html>
  );
}
