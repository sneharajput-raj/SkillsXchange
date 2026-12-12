import React from 'react';

/**
 * SkillsXchange logo component using the user-provided brand logo asset.
 * Supports both emblem mark and full horizontal lockup variants.
 */
export function SkillSwapLogo({
  className = 'h-8 w-8',
  variant = 'mark', // 'mark' | 'full'
  alt = 'SkillsXchange Logo',
  ...props
}) {
  const src =
    variant === 'full'
      ? '/assets/skillsxchange-logo-transparent.png'
      : '/assets/skillsxchange-mark-transparent.png';

  return (
    <img
      src={src}
      alt={alt}
      className={`inline-block shrink-0 object-contain ${className}`}
      loading="eager"
      {...props}
    />
  );
}

export const SkillsXchangeLogo = SkillSwapLogo;
export default SkillSwapLogo;

