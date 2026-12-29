import React from 'react';

export function HeroArtwork() {
  return (
    <div className="hero-artwork" aria-hidden="true">
      <svg
        className="hero-svg"
        viewBox="0 0 720 960"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="ambientGlow" cx="50%" cy="40%" r="58%">
            <stop offset="0%" stopColor="#2c241d" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#171717" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#101010" />
          </radialGradient>

          <filter id="softShadow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="20" />
          </filter>

          <filter id="grain" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.78"
              numOctaves="2"
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.065" />
            </feComponentTransfer>
            <feBlend in="SourceGraphic" mode="overlay" />
          </filter>

          <linearGradient id="amberTop" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#df9f4f" />
            <stop offset="100%" stopColor="#b9782e" />
          </linearGradient>
          <linearGradient id="amberLeft" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#a86d2a" />
            <stop offset="100%" stopColor="#6c4418" />
          </linearGradient>
          <linearGradient id="amberRight" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#855422" />
            <stop offset="100%" stopColor="#42290f" />
          </linearGradient>

          <linearGradient id="terraTop" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#b66346" />
            <stop offset="100%" stopColor="#7f3d28" />
          </linearGradient>
          <linearGradient id="terraSide" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6c3422" />
            <stop offset="100%" stopColor="#351910" />
          </linearGradient>

          <linearGradient id="slateFront" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#525659" />
            <stop offset="100%" stopColor="#26282a" />
          </linearGradient>
          <linearGradient id="slateTop" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6c7074" />
            <stop offset="100%" stopColor="#3f4245" />
          </linearGradient>
          <linearGradient id="slateSide" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#303235" />
            <stop offset="100%" stopColor="#141517" />
          </linearGradient>

          <linearGradient id="obsidianFront" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#232426" />
            <stop offset="100%" stopColor="#0d0d0e" />
          </linearGradient>
          <linearGradient id="obsidianTop" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#35373a" />
            <stop offset="100%" stopColor="#1c1d1f" />
          </linearGradient>

          <linearGradient id="bottomFade" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#121212" stopOpacity="0" />
            <stop offset="55%" stopColor="#121212" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#0e0e0e" stopOpacity="0.98" />
          </linearGradient>
        </defs>

        {/* Background */}
        <rect width="720" height="960" fill="url(#ambientGlow)" />

        {/* Ambient floor shadow */}
        <ellipse cx="380" cy="705" rx="260" ry="70" fill="#000000" opacity="0.65" filter="url(#softShadow)" />

        {/* Group of interlocking 3D geometric architectural blocks */}
        <g transform="translate(15, 30)">
          {/* Back tilted amber monolith (upper center) */}
          <g transform="rotate(24 385 265)">
            <polygon points="335,140 432,162 432,330 335,308" fill="url(#amberTop)" />
            <polygon points="335,140 296,172 296,340 335,308" fill="url(#amberLeft)" />
            <polygon points="296,340 393,362 432,330 335,308" fill="url(#amberRight)" />
          </g>

          {/* Back diagonal terracotta beam (right) */}
          <g transform="rotate(-31 540 350)">
            <polygon points="485,205 568,205 568,455 485,455" fill="url(#terraTop)" />
            <polygon points="568,205 602,225 602,475 568,455" fill="url(#terraSide)" />
          </g>

          {/* Left upper amber tilted slab */}
          <g transform="rotate(-14 235 335)">
            <polygon points="168,255 278,242 296,375 186,392" fill="url(#amberTop)" />
            <polygon points="145,280 168,255 186,392 162,412" fill="url(#amberRight)" />
          </g>

          {/* Far left dark prism */}
          <polygon points="72,380 185,355 225,535 112,568" fill="url(#obsidianFront)" />
          <polygon points="72,380 185,355 220,320 112,344" fill="url(#obsidianTop)" />

          {/* Large central matte obsidian cube tilted */}
          <g>
            <polygon points="236,340 412,398 318,595 142,535" fill="url(#obsidianFront)" />
            <polygon points="236,340 412,398 446,352 276,298" fill="url(#obsidianTop)" />
            <polygon points="412,398 446,352 362,555 318,595" fill="#1b1c1e" />
          </g>

          {/* Tall vertical slate charcoal monolith (foreground center-right) */}
          <g>
            <polygon points="405,270 492,292 492,688 405,668" fill="url(#slateFront)" />
            <polygon points="405,270 492,292 522,272 438,252" fill="url(#slateTop)" />
            <polygon points="492,292 522,272 522,665 492,688" fill="url(#slateSide)" />
          </g>

          {/* Lower amber horizontal wedge block */}
          <g>
            <polygon points="165,540 315,505 335,645 185,682" fill="url(#amberLeft)" />
            <polygon points="315,505 408,528 424,662 335,645" fill="url(#amberTop)" />
            <polygon points="165,540 315,505 408,528 258,565" fill="#d99a4d" />
          </g>

          {/* Dark diagonal wedge overlapping bottom left */}
          <polygon points="88,520 212,598 165,715 48,635" fill="#101012" />
          <polygon points="88,520 212,598 256,576 135,498" fill="#232427" />

          {/* Iconic stepped terracotta Z-beam (right foreground) */}
          <g>
            <path
              d="M490 426 L568 416 L592 478 L668 468 L692 536 L632 548 L602 492 L528 502 L485 572 L438 552 Z"
              fill="url(#terraTop)"
            />
            <path
              d="M485 572 L528 502 L602 492 L632 548 L692 536 L692 562 L616 578 L586 520 L542 526 L502 595 Z"
              fill="url(#terraSide)"
            />
            <polygon points="438,552 485,572 502,595 452,576" fill="#2d150e" />
          </g>

          {/* Crisp small warm highlight accent cube */}
          <g transform="translate(502, 578)">
            <polygon points="0,35 76,20 135,68 58,86" fill="#2a2826" />
            <polygon points="0,35 58,86 58,136 0,88" fill="#141415" />
            <polygon points="58,86 135,68 135,120 58,136" fill="#3b2618" />
          </g>

          {/* Small subtle rim accent along monolith edge */}
          <line x1="406" y1="271" x2="491" y2="293" stroke="#9ea2a6" strokeWidth="1" opacity="0.35" />
          <line x1="406" y1="271" x2="406" y2="660" stroke="#767a7e" strokeWidth="0.9" opacity="0.22" />
        </g>

        {/* Bottom text contrast vignette */}
        <rect x="0" y="420" width="720" height="540" fill="url(#bottomFade)" />

        {/* Subtle grain overlay */}
        <rect width="720" height="960" fill="#ffffff" opacity="0.03" filter="url(#grain)" />
      </svg>
    </div>
  );
}
