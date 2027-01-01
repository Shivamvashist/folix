import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Caveat, Geist, Geist_Mono } from 'next/font/google';

import { RestoreMarks } from '@/components/shared/restore-marks';
import { SITE } from '@/config/site';
import { env } from '@/env';
import { BEFORE_PAINT_SCRIPT } from '@/lib/before-paint';

import './globals.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });
const bricolage = Bricolage_Grotesque({ variable: '--font-bricolage', subsets: ['latin'] });
const caveat = Caveat({ variable: '--font-caveat', subsets: ['latin'], weight: ['500', '700'] });

const TITLE = `${SITE.name}: ${SITE.tagline}`;

// No page address and no share title here: every page would inherit them and tell search engines it
// is the home page. Next fills in the share title and text from each page's own.
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: TITLE,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  authors: [{ name: SITE.author }],
  creator: SITE.author,
  keywords: [...SITE.keywords],
  category: 'technology',
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  openGraph: {
    type: 'website',
    locale: 'en',
    siteName: SITE.name,
  },
  twitter: { card: 'summary_large_image' },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  // Meta tags cannot read CSS variables: these mirror --background in globals.css.
  /* eslint-disable no-restricted-syntax */
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f4ef' },
    { media: '(prefers-color-scheme: dark)', color: '#0e0e0c' },
  ],
  /* eslint-enable no-restricted-syntax */
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // The inline script sets attributes here before React hydrates, so they differ from the server
    // markup on purpose.
    <html
      lang="en"
      data-theme="light"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable} ${caveat.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: BEFORE_PAINT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only z-50 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Skip to content
        </a>
        {env.NODE_ENV === 'development' ? <RestoreMarks /> : null}
        {children}
      </body>
    </html>
  );
}
