import React from 'react';
import logoColor from '../assets/logo-saung-color.png';
import logoWhite from '../assets/logo-saung-white.png';

/**
 * Logo resmi saungdigital.id.
 * - variant="light" (latar terang): memakai logo berwarna (kontras terbaca).
 * - variant="dark" (latar gelap): memakai logo putih monokrom agar tetap terlihat jelas.
 */
export function SaungLogo({ size = 28, variant = 'light' }) {
  const src = variant === 'dark' ? logoWhite : logoColor;
  const height = Math.round(size * 1.45);

  return (
    <div className="brand-logo" aria-label="saungdigital.id">
      <img
        src={src}
        alt="saungdigital.id"
        className="brand-logo-img"
        style={{ height: `${height}px` }}
      />
    </div>
  );
}
