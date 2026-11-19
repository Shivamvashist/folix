import { ImageResponse } from 'next/og';

import { SITE } from '@/config/site';

/* The image renderer cannot read CSS variables: these mirror the tokens in globals.css. */
/* eslint-disable no-restricted-syntax */
const INK = '#1a1a17';
const BONE = '#f6f4ef';
const LIME = '#c8f03c';
const MUTED = '#8a887f';
/* eslint-enable no-restricted-syntax */

export const alt = `${SITE.name}: ${SITE.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** The card shown when the site is shared. Portfolios get their own image at Milestone 5. */
export default function OpengraphImage() {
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
      <div style={{ display: 'flex', alignItems: 'center', fontSize: 40, fontWeight: 700 }}>
        <div
          style={{
            width: 44,
            height: 52,
            borderRadius: 10,
            background: INK,
            marginRight: 18,
            display: 'flex',
          }}
        />
        folix
      </div>

      <div
        style={{ display: 'flex', flexDirection: 'column', fontSize: 124, fontWeight: 700, lineHeight: 1 }}
      >
        <div style={{ display: 'flex', letterSpacing: -5 }}>Your career,</div>
        <div style={{ display: 'flex', marginTop: 14 }}>
          <div
            style={{
              display: 'flex',
              background: LIME,
              padding: '4px 22px',
              borderRadius: 18,
              letterSpacing: -5,
            }}
          >
            written well.
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', fontSize: 30, color: MUTED }}>
        A written, designed portfolio from a form, your CV or a short interview.
      </div>
    </div>,
    size,
  );
}
