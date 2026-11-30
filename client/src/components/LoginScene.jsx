import React from 'react';

const LIT = '#e3ba6d';
const UNLIT = '#3a4d40';
const WALL = '#ded3bd';
const WALL_DARK = '#cbbfa7';
const TRIM = '#b9ad96';
const DUSK = '#24382e';

const mainWindows = [
  { x: 134, y: 112, lit: true },
  { x: 180, y: 112, lit: false },
  { x: 226, y: 112, lit: true },
  { x: 272, y: 112, lit: true },
  { x: 318, y: 112, lit: false },
  { x: 134, y: 156, lit: true },
  { x: 180, y: 156, lit: true },
  { x: 226, y: 156, lit: false },
  { x: 272, y: 156, lit: true },
  { x: 318, y: 156, lit: true },
  { x: 134, y: 200, lit: true },
  { x: 180, y: 200, lit: false },
  { x: 272, y: 200, lit: true },
  { x: 318, y: 200, lit: false },
];

const annexWindows = [
  { x: 66, y: 168, lit: true },
  { x: 88, y: 168, lit: false },
  { x: 66, y: 198, lit: false },
  { x: 88, y: 198, lit: true },
  { x: 66, y: 228, lit: true },
  { x: 88, y: 228, lit: false },
  { x: 358, y: 168, lit: true },
  { x: 380, y: 168, lit: true },
  { x: 358, y: 198, lit: false },
  { x: 380, y: 198, lit: true },
  { x: 358, y: 228, lit: true },
  { x: 380, y: 228, lit: false },
];

/**
 * A looping dusk scene of the hostel: lit windows flicker on, smoke drifts,
 * birds cross the moon, and a bicycle waits by the annex.
 * All motion is CSS-driven and disabled by prefers-reduced-motion.
 */
export function LoginScene() {
  return (
    <svg viewBox="0 0 480 330" role="img" aria-label="Illustration of a hostel at dusk">
      <defs>
        <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e3ba6d" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#e3ba6d" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="windowGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e3ba6d" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#e3ba6d" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* sky */}
      <circle cx="404" cy="52" r="21" fill="#ecdcb2" opacity="0.92" />
      <circle cx="414" cy="45" r="19" fill={DUSK} />
      {[
        [54, 42, 0],
        [116, 66, 1.2],
        [196, 34, 2.1],
        [286, 56, 0.6],
        [348, 26, 1.7],
        [450, 96, 2.6],
        [246, 70, 3.1],
      ].map(([cx, cy, delay], index) => (
        <circle
          key={index}
          className="scene-star"
          cx={cx}
          cy={cy}
          r={index % 3 === 0 ? 1.7 : 1.2}
          fill="#efe4c8"
          style={{ animationDelay: `${delay}s` }}
        />
      ))}

      {/* birds */}
      <g
        className="scene-bird"
        stroke="#cbbfa7"
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
      >
        <path d="M326 58q6-6 12 0q6-6 12 0" />
      </g>
      <g
        className="scene-bird b2"
        stroke="#cbbfa7"
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
        opacity="0.7"
      >
        <path d="M356 38q5-5 10 0q5-5 10 0" />
      </g>

      {/* glow behind the building */}
      <ellipse cx="232" cy="190" rx="150" ry="96" fill="url(#windowGlow)" />

      {/* side annexes */}
      <rect x="52" y="150" width="72" height="126" fill={WALL_DARK} />
      <rect x="52" y="144" width="72" height="8" fill={TRIM} />
      <rect x="344" y="150" width="60" height="126" fill={WALL_DARK} />
      <rect x="344" y="144" width="60" height="8" fill={TRIM} />

      {/* chimney + smoke */}
      <rect x="152" y="58" width="16" height="30" fill={WALL_DARK} />
      {[0, 1, 2].map((index) => (
        <circle
          key={index}
          className="scene-smoke"
          cx={160 + index * 3}
          cy={48 - index * 6}
          r={4.5 + index}
          fill="#d8d2c0"
          style={{ animationDelay: `${index * 1.8}s` }}
        />
      ))}

      {/* main block */}
      <rect x="120" y="92" width="224" height="184" fill={WALL} />
      <rect x="112" y="84" width="240" height="10" fill={WALL_DARK} />
      <rect x="112" y="84" width="240" height="3" fill={TRIM} />
      <line x1="120" y1="92" x2="344" y2="92" stroke={TRIM} strokeWidth="1" />

      {/* bunting */}
      <path
        d="M146 96 Q 232 124 318 96"
        fill="none"
        stroke="#8c8069"
        strokeWidth="1"
      />
      {[
        [168, 105, '#c4623a'],
        [194, 110, '#d9a441'],
        [220, 112, '#2f5d46'],
        [246, 110, '#c4623a'],
        [272, 105, '#d9a441'],
        [296, 98, '#2f5d46'],
      ].map(([x, y, fill], index) => (
        <path
          key={index}
          d={`M${x - 5} ${y}h10l-5 8z`}
          fill={fill}
          opacity="0.9"
        />
      ))}

      {/* main windows */}
      {mainWindows.map((window, index) => (
        <g key={`m-${index}`} className={window.lit ? 'scene-flicker' : undefined} style={{ animationDelay: `${(index % 5) * 0.7}s` }}>
          <rect
            x={window.x}
            y={window.y}
            width="26"
            height="24"
            rx="2"
            fill={window.lit ? LIT : UNLIT}
          />
          <rect
            x={window.x}
            y={window.y}
            width="26"
            height="24"
            rx="2"
            fill="none"
            stroke={TRIM}
            strokeWidth="1.2"
          />
          <line
            x1={window.x + 13}
            y1={window.y}
            x2={window.x + 13}
            y2={window.y + 24}
            stroke={window.lit ? '#c99f57' : '#4d6152'}
            strokeWidth="1"
          />
          <line
            x1={window.x}
            y1={window.y + 12}
            x2={window.x + 26}
            y2={window.y + 12}
            stroke={window.lit ? '#c99f57' : '#4d6152'}
            strokeWidth="1"
          />
        </g>
      ))}

      {/* annex windows */}
      {annexWindows.map((window, index) => (
        <g key={`a-${index}`} className={window.lit ? 'scene-flicker' : undefined} style={{ animationDelay: `${1.4 + (index % 4) * 0.9}s` }}>
          <rect
            x={window.x}
            y={window.y}
            width="15"
            height="17"
            rx="1.5"
            fill={window.lit ? LIT : UNLIT}
          />
          <rect
            x={window.x}
            y={window.y}
            width="15"
            height="17"
            rx="1.5"
            fill="none"
            stroke={TRIM}
            strokeWidth="1"
          />
        </g>
      ))}

      {/* door */}
      <path
        d="M218 274v-38a14 14 0 0 1 28 0v38z"
        fill="#2f5d46"
        stroke="#233d2f"
        strokeWidth="1.4"
      />
      <path d="M218 258h28" stroke="#e3ba6d" strokeWidth="1" opacity="0.55" />
      <circle cx="239" cy="252" r="1.6" fill="#e3ba6d" />
      <rect x="214" y="274" width="36" height="4" fill={TRIM} />
      <rect x="210" y="278" width="44" height="4" fill={WALL_DARK} />

      {/* lamp post */}
      <circle cx="38" cy="148" r="20" fill="url(#lampGlow)" />
      <line x1="38" y1="152" x2="38" y2="276" stroke="#5f7160" strokeWidth="3" />
      <circle cx="38" cy="147" r="6" fill="#e3ba6d" />
      <rect x="31" y="138" width="14" height="3" rx="1.5" fill="#5f7160" />

      {/* bicycle */}
      <g stroke="#8b9a8a" strokeWidth="1.8" fill="none">
        <circle cx="94" cy="262" r="10" />
        <circle cx="122" cy="262" r="10" />
        <path d="M94 262l10-16h12l6 16M104 246h-8M110 246l-6 16h18" />
      </g>

      {/* tree */}
      <rect x="414" y="208" width="9" height="68" rx="2" fill="#6b5740" />
      <circle cx="404" cy="196" r="23" fill="#55684a" />
      <circle cx="430" cy="182" r="27" fill="#5c7050" />
      <circle cx="448" cy="204" r="18" fill="#4e6145" />
      <circle cx="422" cy="206" r="20" fill="#5c7050" />
      <circle cx="432" cy="176" r="11" fill="#6a7f5b" opacity="0.8" />

      {/* ground */}
      <rect x="0" y="276" width="480" height="54" fill="#1b2b22" />
      <rect x="206" y="276" width="52" height="54" fill="#2a3f32" opacity="0.55" />
      <path d="M0 300h480" stroke="#26382c" strokeWidth="1" />
      {[150, 300, 366].map((x, index) => (
        <path
          key={index}
          d={`M${x} 288q3-7 6 0M${x + 8} 292q3-6 6 0`}
          stroke="#3f5544"
          strokeWidth="1.2"
          fill="none"
        />
      ))}
    </svg>
  );
}
