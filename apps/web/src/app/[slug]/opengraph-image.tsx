import type { AccentId } from '@folix/schema';
import { clip, toPublicContent } from '@folix/schema';
import { notFound } from 'next/navigation';
import { ImageResponse } from 'next/og';

import { SITE } from '@/config/site';
import { toLookupSlug } from '@/lib/slug-param';
import { findPublicPage } from '@/server/portfolio/portfolio-data';

/* The image renderer reads neither CSS variables nor oklch: these mirror the tokens and accents. */
/* eslint-disable no-restricted-syntax */
const INK = '#1a1a17';
const BONE = '#f6f4ef';
const MUTED = '#77756d';
const ACCENT_HEX: Record<AccentId, string> = {
  lime: '#c8f03c',
  coral: '#f47a5c',
  sky: '#82c6f2',
  violet: '#bf9bf2',
  amber: '#f3c64a',
};
/* eslint-enable no-restricted-syntax */

export const alt = `A portfolio on ${SITE.name}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

function shorten(text: string, length: number): string {
  return text.length > length ? `${clip(text, length - 1).trimEnd()}...` : text;
}

/**
 * The card shown when someone shares a portfolio: the owner's name, role and headline, in their
 * accent colour. Built from the published snapshot only, so a draft never leaks into it.
 */
export default async function PortfolioImage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = toLookupSlug((await params).slug);
  const page = slug ? await findPublicPage(slug) : null;

  if (page?.kind !== 'portfolio') notFound();

  const { basics } = toPublicContent(page.snapshot.content);
  const accent = ACCENT_HEX[page.snapshot.theme.accent];
  const name = shorten(basics.name, 40);
  const detail = shorten([basics.role, basics.location].filter(Boolean).join('  /  '), 60);
  const headline = shorten(basics.headline.text, 110);

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 72,
        background: BONE,
        color: INK,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div
          style={{
            display: 'flex',
            fontSize: 26,
            letterSpacing: 4,
            textTransform: 'uppercase',
            color: MUTED,
          }}
        >
          {detail || 'Portfolio'}
        </div>
        <div style={{ display: 'flex', width: 28, height: 28, borderRadius: 999, background: accent }} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            display: 'flex',
            fontSize: name.length > 16 ? 76 : 112,
            fontWeight: 700,
            letterSpacing: -5,
            lineHeight: 1,
          }}
        >
          {name}
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: 28,
            fontSize: 40,
            lineHeight: 1.25,
            color: INK,
            maxWidth: 980,
          }}
        >
          {headline}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div
          style={{
            display: 'flex',
            background: accent,
            color: INK,
            padding: '10px 22px',
            borderRadius: 999,
            fontSize: 28,
          }}
        >
          folix/{slug}
        </div>
        <div style={{ display: 'flex', fontSize: 26, color: MUTED }}>Made with {SITE.name}</div>
      </div>
    </div>,
    // Drawing it is work, and a link that spreads asks for it often. Short, so a page that was taken
    // down does not live on here.
    { ...size, headers: { 'Cache-Control': 'public, max-age=300, s-maxage=300' } },
  );
}
