import React from 'react';

export function SaungLogo({ size = 28 }) {
  return (
    <div className="brand-logo" aria-label="saungdigital.id">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path d="M20 2L31 13L27.5 16.5L20 9L12.5 16.5L9 13L20 2Z" fill="#EA580C" />
        <path d="M2 20L13 9L16.5 12.5L9 20L16.5 27.5L13 31L2 20Z" fill="#F59E0B" />
        <path d="M20 38L9 27L12.5 23.5L20 31L27.5 23.5L31 27L20 38Z" fill="#18181B" />
        <path d="M38 20L27 31L23.5 27.5L31 20L23.5 12.5L27 9L38 20Z" fill="#18181B" />
        <path
          d="M15.5 17.5L20 13L24.5 17.5L20 22L15.5 17.5Z"
          fill="#EA580C"
          opacity="0.95"
        />
        <path
          d="M15.5 22.5L20 18L24.5 22.5L20 27L15.5 22.5Z"
          fill="#18181B"
          opacity="0.95"
        />
      </svg>
      <span className="brand-wordmark">
        <span className="brand-accent">saung</span>
        <span className="brand-dark">digital.id</span>
      </span>
    </div>
  );
}
