import type { ReactNode } from 'react';
import { TEXT_MUTED, TEXT_PRIMARY } from './loginTheme';

interface StageHeadingProps {
  title: string;
  subtitle: ReactNode;
  titleSize?: number;
  subtitleSize?: number;
  marginBottom?: number;
}

export function StageHeading({
  title,
  subtitle,
  titleSize = 34,
  subtitleSize = 14,
  marginBottom = 24,
}: StageHeadingProps) {
  return (
    <div style={{ marginBottom }}>
      <h2 style={{
        fontFamily: "'Cormorant Garamond', serif", fontSize: titleSize, fontWeight: 600,
        color: TEXT_PRIMARY, letterSpacing: '-0.015em', margin: '0 0 8px', lineHeight: 1.1,
      }}>
        {title}
      </h2>
      <p style={{ color: TEXT_MUTED, fontSize: subtitleSize, fontWeight: 300, margin: 0, letterSpacing: '0.01em' }}>
        {subtitle}
      </p>
    </div>
  );
}
