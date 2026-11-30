import React from 'react';

/**
 * Hostel Hub mark: an arch (hostel doorway) with a small window grid.
 * Pure SVG so it stays crisp on the dark sidebar and the cream login page.
 */
export function LogoMark({ size = 34 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M6 27V13.2c0-4.6 4.5-8.2 10-8.2s10 3.6 10 8.2V27"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path d="M12 27v-8.2c0-2.2 1.8-3.8 4-3.8s4 1.6 4 3.8V27" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="10.4" cy="13.6" r="1.15" fill="currentColor" />
      <circle cx="16" cy="11.4" r="1.15" fill="currentColor" />
      <circle cx="21.6" cy="13.6" r="1.15" fill="currentColor" />
      <path d="M4 27h24" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ compact = false }) {
  return (
    <span className="sidebar-brand" style={compact ? { padding: 0 } : undefined}>
      <span className="brand-mark">
        <LogoMark size={24} />
      </span>
      {compact ? null : (
        <span className="brand-text">
          <strong>Hostel Hub</strong>
          <span>Allotment &amp; care</span>
        </span>
      )}
    </span>
  );
}
