import React, { useState } from 'react';
import { getInitials } from '../../utils/formatters';

/**
 * Deterministic SVG portrait generator + resilient image avatar component.
 * Ensures zero broken images across the entire application while giving each member
 * a distinct, friendly portrait avatar.
 */
const PORTRAIT_PALETTES = [
  { bg: '#EDE7CB', hair: '#142426', skin: '#F2C6A0', shirt: '#274245', female: true, glasses: false },
  { bg: '#DFD6AE', hair: '#18292B', skin: '#EAB68C', shirt: '#1F3537', female: true, glasses: false },
  { bg: '#E5DCB8', hair: '#142426', skin: '#E0A97E', shirt: '#274245', female: false, glasses: false },
  { bg: '#F7F4E1', hair: '#1F3537', skin: '#F3C8A6', shirt: '#3A5E62', female: true, glasses: true },
  { bg: '#EDE7CB', hair: '#142426', skin: '#DFA375', shirt: '#274245', female: false, glasses: true },
  { bg: '#DFD6AE', hair: '#18292B', skin: '#E6B086', shirt: '#1C3234', female: false, glasses: false },
];

function getPaletteForName(name = '') {
  const lower = name.toLowerCase();
  if (lower.includes('sneha') || lower.includes('neha')) return PORTRAIT_PALETTES[0];
  if (lower.includes('priya') || lower.includes('ananya')) return PORTRAIT_PALETTES[1];
  if (lower.includes('rohit') || lower.includes('rohan')) return PORTRAIT_PALETTES[2];
  if (lower.includes('anjali')) return PORTRAIT_PALETTES[3];
  if (lower.includes('aman') || lower.includes('vikram') || lower.includes('arjun')) return PORTRAIT_PALETTES[4];
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PORTRAIT_PALETTES[Math.abs(hash) % PORTRAIT_PALETTES.length];
}

export function UserAvatar({ src, name = 'Member', className = 'h-10 w-10', ringClassName = '' }) {
  const [imgError, setImgError] = useState(false);

  const isExternalUnsplash = typeof src === 'string' && src.includes('unsplash.com');
  const shouldUseSvg = !src || imgError || isExternalUnsplash;

  if (!shouldUseSvg) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${className} rounded-full object-cover shrink-0 ${ringClassName}`}
      />
    );
  }

  const p = getPaletteForName(name);
  const initials = getInitials(name);

  return (
    <div
      className={`${className} relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 select-none ${ringClassName}`}
      title={name}
    >
      <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
        <rect width="80" height="80" rx="40" fill={p.bg} />
        {/* Back hair for long hair */}
        {p.female && (
          <path
            d="M20 34C20 19 60 19 60 34V58C60 62 20 62 20 58Z"
            fill={p.hair}
          />
        )}
        {/* Shoulders / Blazer */}
        <path
          d="M14 78C16 61 27 56 40 56C53 56 64 61 66 78Z"
          fill={p.shirt}
        />
        {/* Collar */}
        <path d="M33 56L40 66L47 56Z" fill="#FFFFFF" opacity="0.9" />
        {/* Neck */}
        <rect x="35" y="46" width="10" height="12" rx="4" fill={p.skin} />
        {/* Head */}
        <ellipse cx="40" cy="36" rx="13.5" ry="15.5" fill={p.skin} />
        {/* Hair top */}
        {p.female ? (
          <path
            d="M25 34C25 21 33 17 41 17C50 17 55 22 55 34C51 27 45 25 38 26C32 27 28 30 25 34Z"
            fill={p.hair}
          />
        ) : (
          <path
            d="M26 32C26 20 32 17 40 17C48 17 54 20 54 32C51 26 46 24 40 24C34 24 29 26 26 32Z"
            fill={p.hair}
          />
        )}
        {/* Eyes */}
        <circle cx="35" cy="36" r="1.5" fill="#1E1B4B" />
        <circle cx="45" cy="36" r="1.5" fill="#1E1B4B" />
        {/* Glasses if applicable */}
        {p.glasses && (
          <g stroke="#334155" strokeWidth="1.3" fill="none">
            <rect x="31" y="33.5" width="7.5" height="5" rx="1.5" />
            <rect x="41.5" y="33.5" width="7.5" height="5" rx="1.5" />
            <line x1="38.5" y1="36" x2="41.5" y2="36" />
          </g>
        )}
        {/* Warm smile */}
        <path
          d="M36 43Q40 46.5 44 43"
          stroke="#9A3412"
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
      <span className="sr-only">{initials}</span>
    </div>
  );
}

export default UserAvatar;
