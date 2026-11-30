/**
 * Landing.jsx — Hostel Hub public landing page
 *
 * Architecture:
 *   <Landing>
 *     <LandingJourney>           ← orchestrator, owns Lenis + GSAP ScrollTrigger
 *       <StreetScene />          ← Scene 1: night exterior with building
 *       <BuildingPushScene />    ← Scene 2: camera pushes to green door
 *       <CorridorScene />        ← Scene 3: side-scroll corridor
 *       <RoomScene />            ← Scene 4: cross-section room + lamp + hotspots
 *       <DoorSelector />         ← Scene 5: student / warden / admin doors
 *     </LandingJourney>
 *   </Landing>
 *
 * Scroll is scrubbed via GSAP ScrollTrigger pinning the viewport.
 * Lenis normalises scroll inertia across browsers.
 * prefers-reduced-motion → static illustrated fallback with simple fades.
 */

import React, {
  createContext, useContext,
  useEffect, useLayoutEffect, useRef, useState,
  useCallback,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useDemo } from '../data/DemoContext';

gsap.registerPlugin(ScrollTrigger);

/* ─────────────────────────────────────────────────────────────────────────
   CURSOR CONTEXT  — shared mouse position + lamp state
   ───────────────────────────────────────────────────────────────────────── */
const CursorCtx = createContext(null);
function useCursor() { return useContext(CursorCtx); }

/* ─────────────────────────────────────────────────────────────────────────
   COLOUR TOKENS (match global.css exactly)
   ───────────────────────────────────────────────────────────────────────── */
const C = {
  cream:    '#f6f1e7',
  ink:      '#1f2a24',
  forest:   '#2f5d46',
  terra:    '#c4623a',
  gold:     '#d9a441',
  muted:    '#6d766d',
  sky:      '#d4c9a8',
  nightSky: '#1a2535',
  moonGlow: '#f4f0e2',
  warm:     '#e8c97a',
};

/* ─────────────────────────────────────────────────────────────────────────
   SVG HELPERS
   ───────────────────────────────────────────────────────────────────────── */
function Defs() {
  return (
    <defs>
      {/* film grain */}
      <filter id="grain" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.65" numOctaves="3" stitchTiles="stitch" result="noise" />
        <feColorMatrix type="saturate" values="0" in="noise" result="grayNoise" />
        <feBlend in="SourceGraphic" in2="grayNoise" mode="overlay" result="blended" />
        <feComposite in="blended" in2="SourceGraphic" operator="in" />
      </filter>
      {/* soft vignette */}
      <radialGradient id="vignette" cx="50%" cy="50%" r="50%">
        <stop offset="55%" stopColor="transparent" />
        <stop offset="100%" stopColor="rgba(10,14,10,0.55)" />
      </radialGradient>
      {/* warm lamp glow */}
      <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%"   stopColor="#f7c96a" stopOpacity="0.9" />
        <stop offset="60%"  stopColor="#e8a840" stopOpacity="0.3" />
        <stop offset="100%" stopColor="#c4623a" stopOpacity="0" />
      </radialGradient>
      {/* window glow */}
      <radialGradient id="winGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%"   stopColor="#f9e08a" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#d9a441" stopOpacity="0.1" />
      </radialGradient>
      {/* moon */}
      <radialGradient id="moonGrad" cx="40%" cy="38%" r="55%">
        <stop offset="0%"  stopColor="#fff9ec" />
        <stop offset="100%" stopColor="#c8bfa0" />
      </radialGradient>
      {/* building shadow */}
      <linearGradient id="buildingShadow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="transparent" />
        <stop offset="100%" stopColor="rgba(10,14,10,0.6)" />
      </linearGradient>
      {/* door light */}
      <radialGradient id="doorLight" cx="50%" cy="0%" r="80%">
        <stop offset="0%"   stopColor="#f9e8a0" stopOpacity="0.95" />
        <stop offset="100%" stopColor="#d9a441" stopOpacity="0" />
      </radialGradient>
      {/* bloom filter */}
      <filter id="bloom" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   SCENE 1 — NIGHT STREET SVG
   ───────────────────────────────────────────────────────────────────────── */

/* Animated cloud that floats slowly left */
function FloatingCloud({ x, y, scale = 1, opacity = 0.18, speed = 1 }) {
  const ref = useRef();
  useEffect(() => {
    if (!ref.current) return;
    // gsap.context() ensures the tween is reverted on unmount
    const ctx = gsap.context(() => {
      gsap.to(ref.current, {
        x: '-=40', duration: 18 * speed, ease: 'none', repeat: -1,
        modifiers: { x: (v) => `${((parseFloat(v) + 400) % 400) - 100}px` },
      });
    }, ref);
    return () => ctx.revert();
  }, [speed]);
  return (
    <g ref={ref} transform={`translate(${x},${y}) scale(${scale})`} opacity={opacity}>
      <ellipse cx="0"   cy="0" rx="60" ry="20" fill="white" />
      <ellipse cx="30"  cy="-8" rx="35" ry="18" fill="white" />
      <ellipse cx="-20" cy="-6" rx="28" ry="14" fill="white" />
      <ellipse cx="10"  cy="-14" rx="20" ry="12" fill="white" />
    </g>
  );
}

/* Swaying tree */
function Tree({ x, y, scale = 1 }) {
  const ref = useRef();
  useEffect(() => {
    if (!ref.current) return;
    const ctx = gsap.context(() => {
      gsap.to(ref.current, {
        rotation: 1.5, transformOrigin: 'bottom center',
        duration: 3.5, ease: 'sine.inOut', yoyo: true, repeat: -1,
      });
    }, ref);
    return () => ctx.revert();
  }, []);
  return (
    <g ref={ref} transform={`translate(${x},${y}) scale(${scale})`}>
      {/* trunk */}
      <rect x="-6" y="0" width="12" height="60" fill="#3d2b1a" rx="3" />
      {/* canopy layers */}
      <ellipse cx="0" cy="-10" rx="38" ry="55" fill="#244635" />
      <ellipse cx="-10" cy="-30" rx="28" ry="38" fill="#2f5d46" />
      <ellipse cx="12" cy="-20" rx="26" ry="35" fill="#356b50" />
      <ellipse cx="0"  cy="-45" rx="20" ry="28" fill="#3a7a5c" />
    </g>
  );
}

/* Spinning bicycle wheel */
function Bicycle({ x, y }) {
  const wheelRef = useRef();
  const wheel2Ref = useRef();
  useEffect(() => {
    if (!wheelRef.current || !wheel2Ref.current) return;
    const ctx = gsap.context(() => {
      gsap.to([wheelRef.current, wheel2Ref.current], {
        rotation: 360, transformOrigin: 'center center',
        duration: 4, ease: 'none', repeat: -1,
      });
    });
    return () => ctx.revert();
  }, []);
  return (
    <g transform={`translate(${x},${y})`}>
      {/* frame */}
      <line x1="-22" y1="0" x2="22" y2="0" stroke="#8b6a3e" strokeWidth="2.5" />
      <line x1="0"   y1="0" x2="-10" y2="-22" stroke="#8b6a3e" strokeWidth="2" />
      <line x1="0"   y1="0" x2="10"  y2="-22" stroke="#8b6a3e" strokeWidth="2" />
      <line x1="-10" y1="-22" x2="10" y2="-22" stroke="#8b6a3e" strokeWidth="2" />
      {/* rear wheel */}
      <g ref={wheelRef} transform="translate(-22,0)">
        <circle r="16" fill="none" stroke="#5a3e28" strokeWidth="2.5" />
        <circle r="3"  fill="#5a3e28" />
        {[0,60,120,180,240,300].map((a) => (
          <line key={a} x1="0" y1="0"
            x2={Math.cos(a*Math.PI/180)*14} y2={Math.sin(a*Math.PI/180)*14}
            stroke="#5a3e28" strokeWidth="1" />
        ))}
      </g>
      {/* front wheel */}
      <g ref={wheel2Ref} transform="translate(22,0)">
        <circle r="16" fill="none" stroke="#5a3e28" strokeWidth="2.5" />
        <circle r="3"  fill="#5a3e28" />
        {[0,60,120,180,240,300].map((a) => (
          <line key={a} x1="0" y1="0"
            x2={Math.cos(a*Math.PI/180)*14} y2={Math.sin(a*Math.PI/180)*14}
            stroke="#5a3e28" strokeWidth="1" />
        ))}
      </g>
    </g>
  );
}

/* Bunting flags that flutter */
function Bunting({ x1, y1, x2, y2, count = 8 }) {
  const ref = useRef();
  useEffect(() => {
    if (!ref.current) return;
    const ctx = gsap.context(() => {
      const flags = ref.current.querySelectorAll('.bunting-flag');
      flags.forEach((flag, i) => {
        gsap.to(flag, {
          y: 3, rotation: 4,
          transformOrigin: 'top center',
          duration: 1.6 + i * 0.1, ease: 'sine.inOut', yoyo: true, repeat: -1,
        });
      });
    }, ref);
    return () => ctx.revert();
  }, []);
  const flags = Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const cx = x1 + t * (x2 - x1);
    // catenary-like droop
    const cy = y1 + t * (y2 - y1) + Math.sin(t * Math.PI) * 20;
    const hues = [C.terra, C.gold, C.forest, '#e8b87a', C.terra, C.gold, C.forest, '#e8b87a'];
    return { cx, cy, color: hues[i % hues.length] };
  });
  return (
    <g ref={ref}>
      <path
        d={`M${x1},${y1} Q${(x1+x2)/2},${(y1+y2)/2+20} ${x2},${y2}`}
        fill="none" stroke="#8b7a5a" strokeWidth="0.8" opacity="0.6"
      />
      {flags.map(({ cx, cy, color }, i) => (
        <polygon
          key={i}
          className="bunting-flag"
          points={`${cx-5},${cy} ${cx+5},${cy} ${cx},${cy+10}`}
          fill={color}
          opacity="0.85"
        />
      ))}
    </g>
  );
}

/* Glowing window */
function Window({ x, y, w = 20, h = 24, lit = true, litRef }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="2" fill={lit ? '#f9e08a' : '#2a3a30'} ref={litRef} />
      {lit && (
        <>
          <rect x={x} y={y} width={w} height={h} rx="2" fill="url(#winGlow)" opacity="0.6" filter="url(#bloom)" />
          {/* muntins */}
          <line x1={x+w/2} y1={y} x2={x+w/2} y2={y+h} stroke="#c8a830" strokeWidth="0.8" opacity="0.6" />
          <line x1={x} y1={y+h/2} x2={x+w} y2={y+h/2} stroke="#c8a830" strokeWidth="0.8" opacity="0.6" />
        </>
      )}
    </g>
  );
}

/* The main hostel building illustration */
function HostelBuilding({ scale = 1, windowsLit = [], doorOpen = false }) {
  const W = 240, H = 320;
  // 3 floors × 4 windows per floor
  const winPositions = [
    // floor 3 (top)
    { x: 22,  y: 46, id: 'w-3-1' }, { x: 56,  y: 46, id: 'w-3-2' },
    { x: 158, y: 46, id: 'w-3-3' }, { x: 192, y: 46, id: 'w-3-4' },
    // floor 2
    { x: 22,  y: 112, id: 'w-2-1' }, { x: 56,  y: 112, id: 'w-2-2' },
    { x: 158, y: 112, id: 'w-2-3' }, { x: 192, y: 112, id: 'w-2-4' },
    // floor 1
    { x: 22,  y: 178, id: 'w-1-1' }, { x: 56,  y: 178, id: 'w-1-2' },
    { x: 158, y: 178, id: 'w-1-3' }, { x: 192, y: 178, id: 'w-1-4' },
  ];

  return (
    <g transform={`scale(${scale}) translate(-${W/2},0)`}>
      {/* Main body */}
      <rect x="0" y="30" width={W} height={H-30} fill="#3a4a3a" rx="4" />

      {/* Facade — lighter front face */}
      <rect x="6"  y="36" width={W-12} height={H-50} fill="#2e3f35" rx="3" />

      {/* Roof parapet */}
      <rect x="-6" y="20" width={W+12} height="20" fill="#28382e" rx="3" />
      <rect x="0"  y="14" width="30" height="12" fill="#28382e" rx="2" />
      <rect x="W-30" y="14" width="30" height="12" fill="#28382e" rx="2" />

      {/* Floor dividers */}
      <rect x="6" y="98"  width={W-12} height="4" fill="#243328" rx="1" />
      <rect x="6" y="164" width={W-12} height="4" fill="#243328" rx="1" />

      {/* Sign board */}
      <rect x="82" y="52" width="76" height="20" rx="4" fill="#1d2e25" />
      <text x="120" y="66" textAnchor="middle" fill={C.gold} fontSize="8" fontFamily="Georgia,serif" letterSpacing="0.08em">
        ARAVALI
      </text>

      {/* Windows */}
      {winPositions.map((w) => (
        <Window key={w.id} x={w.x} y={w.y} w={22} h={28}
          lit={windowsLit.includes(w.id)} />
      ))}

      {/* Central archway */}
      <rect x="98" y="230" width="44" height="70" rx="22 22 0 0" fill="#1a2820" />

      {/* Door */}
      <g transform={doorOpen ? `translate(120,265) rotate(-35, 0, 35) translate(-22,0)` : 'translate(0,0)'}>
        <rect x="100" y="232" width="40" height="68" rx="4 4 0 0"
          fill={doorOpen ? C.gold : '#2f5d46'} />
        {!doorOpen && <>
          {/* door panel lines */}
          <rect x="105" y="238" width="30" height="22" rx="2" fill="none" stroke="#3a7055" strokeWidth="1" />
          <rect x="105" y="266" width="30" height="22" rx="2" fill="none" stroke="#3a7055" strokeWidth="1" />
          {/* knob */}
          <circle cx="136" cy="268" r="2.5" fill={C.gold} />
        </>}
      </g>

      {/* Warm light spill from open door */}
      {doorOpen && (
        <ellipse cx="120" cy="300" rx="45" ry="12"
          fill="url(#doorLight)" filter="url(#bloom)" opacity="0.9" />
      )}

      {/* Steps */}
      <rect x="80" y="295" width="80" height="8" rx="2" fill="#243328" />
      <rect x="74" y="300" width="92" height="8" rx="2" fill="#1e2c24" />

      {/* Shadow overlay at base */}
      <rect x="0" y={H-80} width={W} height="80" fill="url(#buildingShadow)" />
    </g>
  );
}

/* Streetlamp */
function Streetlamp({ x, y }) {
  const glowRef = useRef();
  useEffect(() => {
    if (!glowRef.current) return;
    const ctx = gsap.context(() => {
      gsap.to(glowRef.current, {
        opacity: 0.6, duration: 2.8, ease: 'sine.inOut', yoyo: true, repeat: -1,
      });
    }, glowRef);
    return () => ctx.revert();
  }, []);
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x="-3" y="-120" width="6" height="120" fill="#4a5a48" rx="2" />
      <rect x="-3" y="-130" width="6" height="20" fill="#4a5a48" rx="2" transform="rotate(-40,0,-120)" />
      <ellipse cx="0" cy="-142" rx="10" ry="5" fill="#8a9070" />
      <circle cx="0" cy="-142" r="8" fill="#f9e8a0" filter="url(#bloom)" />
      <g ref={glowRef}>
        <ellipse cx="0" cy="-110" rx="40" ry="40" fill="url(#lampGlow)" opacity="0.4" />
      </g>
    </g>
  );
}

/* Moon with subtle atmospheric haze */
function Moon({ x, y }) {
  const ref = useRef();
  useEffect(() => {
    if (!ref.current) return;
    const ctx = gsap.context(() => {
      gsap.to(ref.current, {
        y: -4, duration: 6, ease: 'sine.inOut', yoyo: true, repeat: -1,
      });
    }, ref);
    return () => ctx.revert();
  }, []);
  return (
    <g ref={ref} transform={`translate(${x},${y})`}>
      {/* haze */}
      <circle r="52" fill="rgba(249,236,160,0.06)" filter="url(#bloom)" />
      <circle r="38" fill="rgba(249,236,160,0.08)" />
      {/* moon body */}
      <circle r="26" fill="url(#moonGrad)" />
      {/* crescent shadow */}
      <circle cx="10" cy="-5" r="20" fill="rgba(30,40,50,0.3)" />
      {/* subtle craters */}
      <circle cx="-8" cy="6"  r="3" fill="rgba(180,170,140,0.3)" />
      <circle cx="4"  cy="-8" r="2" fill="rgba(180,170,140,0.25)" />
    </g>
  );
}

/* Stars layer */
function Stars({ count = 60 }) {
  const stars = Array.from({ length: count }, (_, i) => ({
    id: i,
    cx: (i * 137.5) % 100,
    cy: (i * 73.1 + 11) % 45,
    r: 0.4 + (i % 4) * 0.3,
    delay: (i % 7) * 0.5,
  }));
  return (
    <g>
      {stars.map((s) => (
        <circle
          key={s.id}
          cx={`${s.cx}%`} cy={`${s.cy}%`} r={s.r}
          fill="white" opacity={0.5 + (s.id % 3) * 0.2}
          style={{ animation: `starTwinkle ${2.4 + s.delay}s ease-in-out ${s.delay}s infinite alternate` }}
        />
      ))}
    </g>
  );
}

/* Full StreetScene SVG — 5 depth layers for parallax */
function StreetSceneSVG({ windowsLit, doorOpen, cursorX, cursorY }) {
  return (
    <svg
      viewBox="0 0 800 500"
      preserveAspectRatio="xMidYMid slice"
      style={{ width: '100%', height: '100%', display: 'block' }}
      aria-label="Night scene showing the Aravali hostel building"
      role="img"
    >
      <Defs />

      {/* ── Layer 0: sky ─────────────────────────────────── */}
      <rect width="800" height="500" fill={C.nightSky} />
      <Stars />
      <Moon x={650} y={80} />

      {/* ── Layer 1: distant clouds (slowest parallax) ─── */}
      <g data-layer="1">
        <FloatingCloud x={100} y={70} scale={1.4} opacity={0.14} speed={1.6} />
        <FloatingCloud x={380} y={45} scale={1.0} opacity={0.11} speed={1.2} />
        <FloatingCloud x={600} y={90} scale={0.8} opacity={0.1}  speed={2} />
      </g>

      {/* ── Layer 2: distant buildings (skyline silhouette) */}
      <g data-layer="2" opacity="0.4">
        <rect x="0"   y="260" width="80"  height="140" fill="#1a2820" rx="2" />
        <rect x="10"  y="240" width="20"  height="30"  fill="#1a2820" />
        <rect x="720" y="270" width="80"  height="130" fill="#1a2820" rx="2" />
        <rect x="740" y="250" width="18"  height="26"  fill="#1a2820" />
        <rect x="690" y="295" width="40"  height="105" fill="#182218" rx="2" />
      </g>

      {/* ── Layer 3: ground, path, trees, lamp ──────────── */}
      <g data-layer="3">
        {/* ground */}
        <rect x="0" y="380" width="800" height="120" fill="#1e2c24" />
        {/* path */}
        <path d="M340,380 L380,500 L420,500 L460,380 Z" fill="#243328" />
        {/* cobblestones */}
        {Array.from({ length: 12 }, (_, i) => (
          <ellipse key={i} cx={360 + (i % 4)*22} cy={400 + Math.floor(i/4)*26}
            rx="9" ry="5" fill="#1a2820" opacity="0.5" />
        ))}
        <Streetlamp x={170} y={380} />
        <Streetlamp x={630} y={380} />
        <Tree x={100} y={360} scale={1.1} />
        <Tree x={700} y={355} scale={0.9} />
        <Bicycle x={690} y={380} />
      </g>

      {/* ── Layer 4: bunting across building ─────────────── */}
      <g data-layer="4">
        <Bunting x1={80} y1={115} x2={400} y2={118} count={10} />
        <Bunting x1={400} y1={118} x2={720} y2={115} count={10} />
      </g>

      {/* ── Layer 5: main building (foreground) ──────────── */}
      <g data-layer="5" transform="translate(400,80)">
        <HostelBuilding scale={1} windowsLit={windowsLit} doorOpen={doorOpen} />
      </g>

      {/* ── Cursor warm glow ─────────────────────────────── */}
      {cursorX !== undefined && (
        <ellipse
          cx={cursorX} cy={cursorY} rx="90" ry="70"
          fill="url(#lampGlow)" opacity="0.18"
          style={{ pointerEvents: 'none', mixBlendMode: 'screen' }}
        />
      )}

      {/* ── Vignette overlay ─────────────────────────────── */}
      <rect width="800" height="500" fill="url(#vignette)" style={{ pointerEvents: 'none' }} />
      {/* film grain overlay */}
      <rect width="800" height="500" fill="transparent" filter="url(#grain)" opacity="0.06" style={{ pointerEvents: 'none' }} />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   SCENE 2 — BUILDING PUSH-IN SVG  (door swings open)
   ───────────────────────────────────────────────────────────────────────── */
function BuildingPushSVG({ progress, windowsLit }) {
  // progress 0 → 1: building scales up, door opens
  const scale = 1 + progress * 3.5;
  const doorAngle = progress > 0.6 ? -(progress - 0.6) / 0.4 * 50 : 0;

  return (
    <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice"
      style={{ width: '100%', height: '100%', display: 'block' }} aria-hidden="true">
      <Defs />
      <rect width="800" height="600" fill={C.nightSky} />
      <Stars count={40} />
      <Moon x={630} y={70} />

      {/* building centred and scaling up */}
      <g transform={`translate(400,${300 - progress * 180}) scale(${scale})`}
         style={{ transformOrigin: '400px 300px' }}>
        {/* building body */}
        <rect x="-120" y="-160" width="240" height="260" fill="#2e3f35" rx="4" />
        <rect x="-126" y="-170" width="252" height="22" fill="#28382e" rx="3" />

        {/* floor lines */}
        <rect x="-120" y="-72" width="240" height="4" fill="#243328" />
        <rect x="-120" y="-6"  width="240" height="4" fill="#243328" />

        {/* windows — light up as progress grows */}
        {[
          { x: -105, y: -145 }, { x: -65,  y: -145 }, { x: 44,  y: -145 }, { x: 84, y: -145 },
          { x: -105, y: -78  }, { x: -65,  y: -78  }, { x: 44,  y: -78  }, { x: 84, y: -78  },
          { x: -105, y: -12  }, { x: -65,  y: -12  }, { x: 44,  y: -12  }, { x: 84, y: -12  },
        ].map((w, i) => {
          const lit = i < Math.round(progress * 12);
          return (
            <g key={i}>
              <rect x={w.x} y={w.y} width="22" height="28" rx="2"
                fill={lit ? '#f9e08a' : '#1a2820'} />
              {lit && <rect x={w.x} y={w.y} width="22" height="28" rx="2"
                fill="url(#winGlow)" opacity="0.7" filter="url(#bloom)" />}
            </g>
          );
        })}

        {/* Green door */}
        <rect x="-22" y="40" width="44" height="60" rx="3 3 0 0" fill="#1a2820" />
        <g transform={`translate(-22,40) rotate(${doorAngle}, 0, 30)`}>
          <rect x="0" y="0" width="40" height="58" rx="3 3 0 0" fill={C.forest} />
          <rect x="4"  y="6"  width="32" height="20" rx="2" fill="none" stroke="#3a7055" strokeWidth="1" />
          <rect x="4"  y="32" width="32" height="20" rx="2" fill="none" stroke="#3a7055" strokeWidth="1" />
          <circle cx="34" cy="31" r="3" fill={C.gold} />
        </g>

        {/* door light spill when progress > 0.7 */}
        {progress > 0.7 && (
          <ellipse cx="0" cy="100" rx={40 * (progress - 0.7) / 0.3}
            ry={15 * (progress - 0.7) / 0.3}
            fill="url(#doorLight)" filter="url(#bloom)" opacity="0.95" />
        )}

        {/* steps */}
        <rect x="-34" y="98" width="68" height="8" rx="2" fill="#243328" />
      </g>

      {/* ground */}
      <rect x="0" y={500 - progress * 200} width="800" height="200"
        fill="#1e2c24" />

      {/* vignette darkens at edges as we push in */}
      <rect width="800" height="600" fill={`rgba(10,16,12,${progress * 0.4})`}
        style={{ pointerEvents: 'none' }} />
      <rect width="800" height="600" fill="url(#vignette)" style={{ pointerEvents: 'none' }} />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   SCENE 3 — CORRIDOR SVG
   ───────────────────────────────────────────────────────────────────────── */
function CorridorSceneSVG({ scroll, cursorX }) {
  // scroll 0→1 pans the corridor
  const panX = scroll * -1200;

  const rooms = [
    { num: '101', ajar: false, color: C.forest },
    { num: '102', ajar: false, color: '#3a5a40' },
    { num: '103', ajar: true,  color: C.gold },
    { num: '104', ajar: false, color: C.forest },
    { num: '105', ajar: false, color: '#2a4a35' },
    { num: '106', ajar: false, color: '#3a5a40' },
  ];

  return (
    <svg viewBox="0 0 1800 500" preserveAspectRatio="xMinYMid meet"
      style={{ width: '250%', height: '100%', display: 'block', transform: `translateX(${panX}px)`, transition: 'transform 0.05s linear' }}
      aria-label="Corridor with numbered room doors" role="img">
      <Defs />

      {/* Floor */}
      <rect width="1800" height="500" fill="#1e2c24" />

      {/* Floor tiles — parallax layer 1 (fastest) */}
      {Array.from({ length: 30 }, (_, i) => (
        <rect key={i} x={i * 60} y="390" width="58" height="110" rx="1"
          fill={i % 2 === 0 ? '#1e2e26' : '#19271f'} />
      ))}

      {/* Back wall — parallax layer 0 (slowest) */}
      <rect x="0" y="0" width="1800" height="400" fill="#243328" />

      {/* Ceiling */}
      <rect x="0" y="0" width="1800" height="40" fill="#1a2820" />

      {/* Wall lights */}
      {Array.from({ length: 8 }, (_, i) => {
        const lx = 150 + i * 210;
        return (
          <g key={i} transform={`translate(${lx}, 60)`}>
            <rect x="-15" y="0" width="30" height="8" rx="4" fill="#4a5a48" />
            <ellipse cx="0" cy="20" rx="40" ry="30" fill="url(#lampGlow)" opacity="0.35" />
          </g>
        );
      })}

      {/* Notice board */}
      <g transform="translate(1500, 80)">
        <rect x="0" y="0" width="140" height="180" rx="4" fill="#2a3a2e" />
        <rect x="4" y="4" width="132" height="172" rx="3" fill="#243328" />
        {/* pinned notices */}
        {[
          { y: 20, w: 100, text: 'MENU: MON–FRI' },
          { y: 55, w: 80,  text: 'CURFEW 10 PM' },
          { y: 90, w: 110, text: 'FIRE DRILL FRI 4 PM' },
          { y: 125, w: 90, text: 'LAUNDRY ROTA' },
        ].map((n, i) => (
          <g key={i}>
            <rect x="12" y={n.y} width={n.w} height="22" rx="2" fill="#f6f1e7" opacity="0.9" />
            <circle cx="16"  cy={n.y+4}  r="3" fill={C.terra} />
            <text x="22" y={n.y+15} fontSize="7" fill="#1f2a24" fontFamily="DM Sans,sans-serif">{n.text}</text>
          </g>
        ))}
        <text x="70" y="162" textAnchor="middle" fontSize="8" fill={C.gold} fontFamily="Georgia,serif">
          NOTICE BOARD
        </text>
      </g>

      {/* Room doors */}
      {rooms.map((room, i) => {
        const dx = 80 + i * 260;
        const dy = 160;
        return (
          <g key={room.num} transform={`translate(${dx},${dy})`}>
            {/* door frame */}
            <rect x="-4" y="-6" width="98" height="246" rx="4" fill="#1a2820" />
            {/* door panel — slight sway for ajar */}
            <g transform={room.ajar ? 'skewX(-6)' : ''}>
              <rect x="0" y="0" width="90" height="240" rx="3 3 0 0" fill={room.color} />
              {/* panels */}
              <rect x="6"  y="8"  width="78" height="90" rx="3" fill="none" stroke="#3a7055" strokeWidth="1.5" opacity="0.6" />
              <rect x="6"  y="106" width="78" height="90" rx="3" fill="none" stroke="#3a7055" strokeWidth="1.5" opacity="0.6" />
              {/* room number plate */}
              <rect x="22" y="202" width="46" height="22" rx="3" fill="#1a2820" />
              <text x="45" y="217" textAnchor="middle" fontSize="10" fill={C.gold}
                fontFamily="DM Sans,sans-serif" fontWeight="700">{room.num}</text>
              {/* knob */}
              <circle cx="74" cy="122" r="4" fill={C.gold} />
              {/* warm light from ajar gap */}
              {room.ajar && (
                <rect x="84" y="0" width="6" height="240" fill="#f9e08a" opacity="0.4" />
              )}
            </g>
            {room.ajar && (
              <ellipse cx="90" cy="240" rx="20" ry="6"
                fill="url(#doorLight)" opacity="0.5" />
            )}
          </g>
        );
      })}

      {/* Copy fade-in beside ajar door */}
      <g transform="translate(735, 155)" opacity="0.95">
        <rect x="-10" y="-10" width="210" height="90" rx="8" fill="rgba(30,44,36,0.9)" />
        <text x="0" y="12" fontSize="8" fill={C.gold} fontFamily="Georgia,serif"
          letterSpacing="0.1em">ROOM ALLOTMENT</text>
        <text x="0" y="34" fontSize="12" fill={C.cream} fontFamily="Georgia,serif"
          fontStyle="italic">Room 103 — Aravali Block A</text>
        <text x="0" y="58" fontSize="9" fill="#a7b3a6" fontFamily="DM Sans,sans-serif">
          Double occupancy · 2nd floor
        </text>
      </g>

      {/* Vignette sides */}
      <defs>
        <linearGradient id="corridorLeftFade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(26,40,32,0.9)" />
          <stop offset="15%" stopColor="transparent" />
        </linearGradient>
        <linearGradient id="corridorRightFade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="85%" stopColor="transparent" />
          <stop offset="100%" stopColor="rgba(26,40,32,0.9)" />
        </linearGradient>
      </defs>
      <rect width="1800" height="500" fill="url(#corridorLeftFade)" style={{ pointerEvents: 'none' }} />
      <rect width="1800" height="500" fill="url(#corridorRightFade)" style={{ pointerEvents: 'none' }} />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   SCENE 4 — ROOM CROSS-SECTION SVG
   ───────────────────────────────────────────────────────────────────────── */

/* Desk lamp that tracks cursor */
function DeskLamp({ lampX, lampY, coneAngle, isOn, onClick }) {
  return (
    <g transform={`translate(${lampX},${lampY})`} onClick={onClick}
      style={{ cursor: 'pointer' }} role="button" aria-label="Toggle lamp">
      {/* arm */}
      <line x1="0" y1="0" x2="0" y2="-40" stroke="#4a3a28" strokeWidth="4" strokeLinecap="round" />
      <line x1="0" y1="-40"
        x2={Math.sin(coneAngle * Math.PI / 180) * 30}
        y2={-40 - Math.cos(coneAngle * Math.PI / 180) * 30}
        stroke="#4a3a28" strokeWidth="3.5" strokeLinecap="round" />
      {/* head */}
      <ellipse
        cx={Math.sin(coneAngle * Math.PI / 180) * 30}
        cy={-40 - Math.cos(coneAngle * Math.PI / 180) * 30}
        rx="12" ry="7"
        fill={isOn ? '#d9a441' : '#4a3a28'}
        transform={`rotate(${coneAngle})`}
      />
      {/* base */}
      <ellipse cx="0" cy="0" rx="14" ry="4" fill="#3a2a18" />
    </g>
  );
}

/* Steam rising from cup */
function Steam({ x, y }) {
  const paths = [
    { d: `M${x},${y} Q${x-6},${y-15} ${x},${y-30}`, delay: 0 },
    { d: `M${x+8},${y} Q${x+14},${y-15} ${x+8},${y-30}`, delay: 0.5 },
  ];
  return (
    <g opacity="0.5">
      {paths.map((p, i) => (
        <path key={i} d={p.d} fill="none" stroke={C.cream} strokeWidth="1.5" strokeLinecap="round"
          style={{ animation: `steamRise 2s ease-in ${p.delay}s infinite` }} />
      ))}
    </g>
  );
}

/* Swaying plant leaf */
function Plant({ x, y }) {
  const ref = useRef();
  useEffect(() => {
    if (!ref.current) return;
    const ctx = gsap.context(() => {
      gsap.to(ref.current, {
        rotation: 4, transformOrigin: 'bottom center',
        duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1,
      });
    }, ref);
    return () => ctx.revert();
  }, []);
  return (
    <g ref={ref} transform={`translate(${x},${y})`}>
      {/* pot */}
      <path d="M-12,0 L-14,16 L14,16 L12,0 Z" fill="#8b4a28" />
      <ellipse cx="0" cy="0" rx="12" ry="4" fill="#a05a30" />
      {/* leaves */}
      <ellipse cx="-8" cy="-20" rx="10" ry="20" fill="#2f5d46" transform="rotate(-20)" />
      <ellipse cx="8"  cy="-22" rx="10" ry="22" fill="#356b50" transform="rotate(20)" />
      <ellipse cx="0"  cy="-28" rx="8"  ry="24" fill="#3a7a5c" />
    </g>
  );
}

/* Hotspot with pulse ring */
function Hotspot({ x, y, label, onClick, ariaLabel }) {
  const [hovered, setHovered] = useState(false);
  return (
    <g transform={`translate(${x},${y})`} style={{ cursor: 'pointer' }}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      role="button" tabIndex="0" aria-label={ariaLabel}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onClick?.(); }}
    >
      {/* pulse rings */}
      <circle r="12" fill={C.terra} opacity="0.15"
        style={{ animation: 'hotspotPulse 2s ease-out infinite' }} />
      <circle r="8"  fill={C.terra} opacity="0.25"
        style={{ animation: 'hotspotPulse 2s ease-out 0.5s infinite' }} />
      <circle r="5"  fill={C.terra} opacity="0.9" />
      <circle r="2.5" fill="white" />
      {/* tooltip */}
      {hovered && (
        <g transform="translate(14,-16)">
          <rect x="0" y="0" width={label.length * 7 + 16} height="22" rx="4"
            fill="#1f2a24" opacity="0.95" />
          <text x="8" y="15" fontSize="9" fill={C.cream}
            fontFamily="DM Sans,sans-serif">{label}</text>
        </g>
      )}
    </g>
  );
}

function RoomSceneSVG({ progress, cursorX, cursorY, lampAngle, lampOn, onLampClick, onHotspot }) {
  // Sky changes from dusk (#e8c09a) to night (#1a2535) as progress goes 0→1
  const skyR = Math.round(232 - progress * (232 - 26));
  const skyG = Math.round(192 - progress * (192 - 37));
  const skyB = Math.round(154 - progress * (154 - 53));
  const skyColor = `rgb(${skyR},${skyG},${skyB})`;

  // Room ambient light warms up with lamp
  const ambientAlpha = lampOn ? 0.08 : 0.03;

  // Curtain sway — cleaned up with gsap.context on unmount
  const curtainRef = useRef();
  useEffect(() => {
    if (!curtainRef.current) return;
    const ctx = gsap.context(() => {
      gsap.to(curtainRef.current, {
        skewX: 2, transformOrigin: 'top center',
        duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1,
      });
    }, curtainRef);
    return () => ctx.revert();
  }, []);

  return (
    <svg viewBox="0 0 800 520" preserveAspectRatio="xMidYMid meet"
      style={{ width: '100%', height: '100%', display: 'block' }}
      aria-label="Cross-section of a hostel room with bed, desk, window and plant" role="img">
      <Defs />
      <style>{`
        @keyframes steamRise {
          0%   { transform: translateY(0)  opacity: 0.5; }
          50%  { transform: translateY(-20px); opacity: 0.3; }
          100% { transform: translateY(-40px); opacity: 0; }
        }
        @keyframes hotspotPulse {
          0%   { transform: scale(1); opacity: 0.4; }
          100% { transform: scale(2.5); opacity: 0; }
        }
        @keyframes starTwinkle {
          from { opacity: 0.3; } to { opacity: 1; }
        }
      `}</style>

      {/* ── Back wall + window ─────────────────────── */}
      <rect width="800" height="520" fill="#243328" />

      {/* Window opening */}
      <rect x="280" y="60" width="180" height="140" rx="4" fill={skyColor} />

      {/* Sky view through window */}
      {progress > 0.3 && (
        <g clipPath="url(#windowClip)">
          <Stars count={30} />
          <Moon x={360} y={90} />
        </g>
      )}

      <defs>
        <clipPath id="windowClip">
          <rect x="280" y="60" width="180" height="140" />
        </clipPath>
      </defs>

      {/* Window frame */}
      <rect x="276" y="56" width="188" height="148" rx="5" fill="none"
        stroke="#3a4a3a" strokeWidth="8" />
      {/* muntins */}
      <line x1="370" y1="60" x2="370" y2="200" stroke="#3a4a3a" strokeWidth="4" />
      <line x1="280" y1="130" x2="460" y2="130" stroke="#3a4a3a" strokeWidth="4" />

      {/* Curtain */}
      <g ref={curtainRef}>
        <rect x="262" y="50" width="30" height="168" rx="2" fill="#c4623a" opacity="0.85" />
        <rect x="460" y="50" width="30" height="168" rx="2" fill="#c4623a" opacity="0.85" />
      </g>
      {/* Curtain rod */}
      <rect x="255" y="50" width="242" height="6" rx="3" fill="#5a3e28" />

      {/* ── Room floor ────────────────────────────────── */}
      <rect x="0" y="420" width="800" height="100" fill="#1e2c24" />
      {/* floor tiles */}
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={i*80} y="420" width="78" height="100"
          fill={i%2===0 ? '#1e2c24' : '#1a2820'} />
      ))}

      {/* ── Side wall left ────────────────────────────── */}
      <rect x="0" y="0" width="40" height="520" fill="#1e2c24" />

      {/* ── BED ──────────────────────────────────────── */}
      {/* Headboard */}
      <rect x="30" y="300" width="10" height="120" rx="2" fill="#3d2b1a" />
      {/* Frame */}
      <rect x="40" y="340" width="200" height="80" rx="4" fill="#4a3a28" />
      {/* Mattress */}
      <rect x="40" y="310" width="200" height="38" rx="4" fill="#f6f1e7" />
      {/* Pillow */}
      <rect x="50" y="314" width="58" height="30" rx="8" fill="white" opacity="0.9" />
      {/* Blanket */}
      <rect x="50" y="330" width="185" height="60" rx="4" fill="#2f5d46" />
      {/* Blanket folds */}
      {[70,100,130,160,190].map((bx) => (
        <line key={bx} x1={bx} y1="330" x2={bx} y2="390" stroke="#244635" strokeWidth="1" opacity="0.4" />
      ))}
      {/* Hotspot: bed */}
      <Hotspot x={140} y={295} label="Room allotment"
        onClick={() => onHotspot('room')} ariaLabel="Go to room allotment" />

      {/* ── WARDROBE ──────────────────────────────────── */}
      <rect x="0"  y="80" width="90" height="340" fill="#2a3a2e" rx="2" />
      <rect x="4"  y="84" width="82" height="332" rx="2" fill="#1e2c24" />
      {/* shelves */}
      {[140,200,260,320].map((sy) => (
        <rect key={sy} x="4" y={sy} width="82" height="4" fill="#2a3a2e" />
      ))}
      {/* door split */}
      <line x1="45" y1="84" x2="45" y2="416" stroke="#2a3a2e" strokeWidth="2" />
      {/* handles */}
      <circle cx="38" cy="250" r="3" fill={C.gold} />
      <circle cx="52" cy="250" r="3" fill={C.gold} />

      {/* ── BOOKSHELF ─────────────────────────────────── */}
      <rect x="490" y="60" width="120" height="160" fill="#2a3a2e" rx="2" />
      {[80,100,120,140,160].map((sy) => (
        <rect key={sy} x="494" y={sy} width="112" height="2" fill="#1e2c24" />
      ))}
      {/* books */}
      {[
        { x: 494, w: 14, h: 36, c: C.terra, top: 64 },
        { x: 510, w: 11, h: 32, c: C.gold,   top: 68 },
        { x: 523, w: 13, h: 34, c: '#a05a30', top: 66 },
        { x: 538, w: 12, h: 30, c: C.forest, top: 70 },
        { x: 552, w: 10, h: 35, c: '#8b6a3e', top: 65 },
        { x: 564, w: 14, h: 28, c: C.terra,  top: 72 },
        { x: 580, w: 10, h: 33, c: C.gold,   top: 67 },
        { x: 592, w: 12, h: 36, c: C.forest, top: 64 },
      ].map((b, i) => (
        <rect key={i} x={b.x} y={b.top} width={b.w} height={b.h} rx="1" fill={b.c} />
      ))}

      {/* ── DESK ──────────────────────────────────────── */}
      <rect x="490" y="340" width="250" height="12" rx="2" fill="#4a3a28" />
      <rect x="492" y="352" width="8"   height="70" fill="#3d2b1a" />
      <rect x="730" y="352" width="8"   height="70" fill="#3d2b1a" />

      {/* Laptop on desk */}
      <rect x="510" y="310" width="90" height="30" rx="3" fill="#2a2a2a" />
      <rect x="510" y="338" width="90" height="4"  rx="1" fill="#1a1a1a" />
      <rect x="516" y="315" width="78" height="22" rx="1" fill="#0a1f14" />
      {/* screen glow */}
      <rect x="516" y="315" width="78" height="22" rx="1" fill={C.forest} opacity="0.3" />

      {/* Cup on desk */}
      <rect x="640" y="316" width="22" height="24" rx="3 3 2 2" fill="#8b4a28" />
      <ellipse cx="651" cy="316" rx="11" ry="4" fill="#a05a30" />
      <rect x="639" y="316" width="24" height="4" rx="2" fill="#c4623a" opacity="0.6" />
      <Steam x={645} y={316} />

      {/* Notebook + pen */}
      <rect x="590" y="318" width="40" height="22" rx="2" fill={C.cream} />
      {[6,10,14,18].map((ly) => (
        <line key={ly} x1="594" y1={318+ly} x2="626" y2={318+ly}
          stroke="#8b9288" strokeWidth="0.8" />
      ))}
      <rect x="630" y="316" width="4" height="24" rx="2" fill={C.terra} transform="rotate(5,632,328)" />

      {/* Desk lamp */}
      <DeskLamp
        lampX={728} lampY={340}
        coneAngle={lampAngle}
        isOn={lampOn}
        onClick={onLampClick}
      />

      {/* Lamp light cone */}
      {lampOn && (
        <ellipse
          cx={728 + Math.sin(lampAngle * Math.PI/180) * 60}
          cy={340 - 40 - Math.cos(lampAngle * Math.PI/180) * 60 + 80}
          rx="90" ry="60"
          fill="url(#lampGlow)" opacity="0.5"
          style={{ mixBlendMode: 'screen' }}
        />
      )}

      {/* Hotspot: desk (sticky note) */}
      <Hotspot x={610} y={295} label="File a complaint"
        onClick={() => onHotspot('complaint')} ariaLabel="Go to complaints" />

      {/* ── PLANT ─────────────────────────────────────── */}
      <Plant x={470} y={420} />

      {/* ── Wall light ────────────────────────────────── */}
      <rect x="380" y="60" width="40" height="8" rx="4" fill="#4a5a48" />
      {lampOn && (
        <ellipse cx="400" cy="80" rx="60" ry="40"
          fill="url(#lampGlow)" opacity="0.3" />
      )}

      {/* ── Cursor torch glow ──────────────────────────── */}
      {cursorX !== undefined && (
        <ellipse cx={cursorX} cy={cursorY} rx="100" ry="80"
          fill="url(#lampGlow)" opacity="0.12"
          style={{ pointerEvents: 'none', mixBlendMode: 'screen' }} />
      )}

      {/* ── Warm ambient light when lamp on ────────────── */}
      <rect width="800" height="520"
        fill={`rgba(240,180,60,${ambientAlpha})`}
        style={{ pointerEvents: 'none', mixBlendMode: 'multiply' }} />

      {/* Notice board on wall */}
      <g transform="translate(560, 70)">
        <rect x="0" y="0" width="80" height="90" rx="3" fill="#2a3a2e" />
        <rect x="3" y="3" width="74" height="84" rx="2" fill="#243328" />
        <text x="40" y="16" textAnchor="middle" fontSize="6" fill={C.gold}
          fontFamily="Georgia,serif" letterSpacing="0.08em">NOTICE</text>
        <rect x="6" y="22" width="62" height="14" rx="1" fill="#f6f1e7" opacity="0.85" />
        <text x="10" y="32" fontSize="5.5" fill="#1f2a24">MESS MENU: WED</text>
        <rect x="6" y="40" width="62" height="14" rx="1" fill="#f6f1e7" opacity="0.85" />
        <text x="10" y="50" fontSize="5.5" fill="#1f2a24">FEES DUE: DEC 1</text>
        <rect x="6" y="58" width="62" height="14" rx="1" fill="#f6f1e7" opacity="0.85" />
        <text x="10" y="68" fontSize="5.5" fill="#1f2a24">SILENT HR: 10PM</text>
      </g>

      {/* Hotspot: notice board */}
      <Hotspot x={600} y={160} label="Notifications"
        onClick={() => onHotspot('notifications')} ariaLabel="Go to notifications" />

      {/* Vignette */}
      <rect width="800" height="520" fill="url(#vignette)" style={{ pointerEvents: 'none' }} />
      <rect width="800" height="520" filter="url(#grain)" fill="transparent" opacity="0.05" style={{ pointerEvents: 'none' }} />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   LIVE READINGS WIDGET
   ───────────────────────────────────────────────────────────────────────── */
const MOODS = ['Calm', 'Curious', 'Sleepy', 'Focused', 'Dreamy'];

function LiveReadings({ angle, lampOn }) {
  const [mood, setMood] = useState('Calm');
  const [bars, setBars] = useState(3);

  useEffect(() => {
    const timer = setInterval(() => {
      setMood(MOODS[Math.floor(Math.random() * MOODS.length)]);
      setBars(1 + Math.floor(Math.random() * 4));
    }, 2800);
    return () => clearInterval(timer);
  }, []);

  const dir = angle > 15 ? 'Right' : angle < -15 ? 'Left' : angle > 5 ? 'Down-right' : 'Down';

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.5, duration: 0.4 }}
      style={{
        position: 'absolute', bottom: 24, right: 24,
        background: 'rgba(26,40,32,0.92)',
        border: '1px solid rgba(239,233,219,0.12)',
        borderRadius: 12, padding: '12px 16px', minWidth: 190,
        fontFamily: 'DM Sans, sans-serif', zIndex: 10,
        backdropFilter: 'blur(8px)',
      }}
      aria-live="polite" aria-label="Live lamp readings"
    >
      <div style={{ fontSize: '0.62rem', letterSpacing: '0.12em', color: C.gold,
        fontWeight: 700, textTransform: 'uppercase', marginBottom: 8 }}>
        ⬤ Live Readings
      </div>
      <div style={{ fontSize: '0.74rem', color: '#efe9db', marginBottom: 4 }}>
        Lamp looking: <strong style={{ color: C.cream }}>{dir}</strong>
      </div>
      <div style={{ fontSize: '0.74rem', color: '#efe9db', marginBottom: 8 }}>
        Mood: <strong style={{ color: C.gold }}>{mood}</strong>
      </div>
      {/* Signal bars */}
      <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end' }}>
        {[1,2,3,4].map((b) => (
          <div key={b} style={{
            width: 5, height: 4 + b * 4,
            background: b <= bars ? C.gold : 'rgba(239,233,219,0.2)',
            borderRadius: 2, transition: 'background 0.3s',
          }} />
        ))}
        <span style={{ fontSize: '0.62rem', color: '#a7b3a6', marginLeft: 6 }}>
          {lampOn ? 'ON' : 'OFF'}
        </span>
      </div>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   SCENE 5 — DOOR SELECTOR
   ───────────────────────────────────────────────────────────────────────── */
const ROLE_DOORS = [
  {
    role: 'student',
    label: 'Student',
    sub: 'My room, complaints & notices',
    color: C.forest,
    num: '01',
  },
  {
    role: 'warden',
    label: 'Warden',
    sub: 'Approvals, complaint desk & residents',
    color: C.terra,
    num: '02',
  },
  {
    role: 'admin',
    label: 'Administrator',
    sub: 'Rooms, people & reports',
    color: '#8b6a2a',
    num: '03',
  },
];

function RoleDoor({ door, onEnter }) {
  const [hovered, setHovered] = useState(false);
  return (
    <motion.div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      style={{ cursor: 'pointer', textAlign: 'center' }}
      onClick={() => onEnter(door.role)}
      role="button"
      tabIndex={0}
      aria-label={`Enter as ${door.label}`}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onEnter(door.role); }}
    >
      <svg viewBox="0 0 120 200" style={{ width: '100%', maxWidth: 180, display: 'block', margin: '0 auto' }}
        aria-hidden="true">
        {/* frame */}
        <rect x="5" y="5" width="110" height="190" rx="6" fill="#1a2820" />
        {/* door panel */}
        <g transform={hovered ? 'translate(5,5) rotate(-8, 0, 95) translate(-5,-5)' : ''} style={{ transition: 'transform 0.4s cubic-bezier(0.22,1,0.36,1)', transformOrigin: '5px 95px' }}>
          <rect x="8" y="8" width="104" height="184" rx="5 5 0 0"
            fill={door.color} />
          {/* panels */}
          <rect x="16" y="16"  width="88" height="70" rx="4" fill="none"
            stroke="rgba(255,255,255,0.15)" strokeWidth="2" />
          <rect x="16" y="94"  width="88" height="70" rx="4" fill="none"
            stroke="rgba(255,255,255,0.15)" strokeWidth="2" />
          {/* room number plate */}
          <rect x="30" y="170" width="60" height="16" rx="3" fill="rgba(0,0,0,0.3)" />
          <text x="60" y="181.5" textAnchor="middle" fontSize="9"
            fill="#f9e08a" fontFamily="DM Sans,sans-serif" fontWeight="700">
            {door.num}
          </text>
          {/* knob */}
          <circle cx="98" cy="97" r="5" fill={C.gold} />
          <circle cx="98" cy="97" r="3" fill="#f9e08a" />
        </g>
        {/* warm light spill on hover */}
        {hovered && (
          <ellipse cx="60" cy="192" rx="50" ry="10"
            fill="url(#doorLight)" opacity="0.7" />
        )}
      </svg>
      <div style={{ marginTop: 12 }}>
        <div style={{ fontFamily: 'Fraunces Variable, Georgia, serif', fontSize: '1.1rem',
          fontWeight: 600, color: C.cream, letterSpacing: '-0.02em' }}>
          {door.label}
        </div>
        <div style={{ fontSize: '0.78rem', color: '#a7b3a6', marginTop: 3, lineHeight: 1.4 }}>
          {door.sub}
        </div>
      </div>
    </motion.div>
  );
}

function DoorSelectorScene({ onNavigate }) {
  return (
    <div style={{
      minHeight: '100%', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '48px 24px', background: C.nightSky,
    }}>
      {/* svg defs needed for door light */}
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <Defs />
      </svg>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22,1,0.36,1] }}
        style={{ textAlign: 'center', marginBottom: 48 }}
      >
        <div style={{ fontSize: '0.68rem', letterSpacing: '0.16em', color: C.gold,
          fontWeight: 700, textTransform: 'uppercase', marginBottom: 12 }}>
          05 — Choose your door
        </div>
        <h2 style={{ fontFamily: 'Fraunces Variable, Georgia, serif',
          fontSize: 'clamp(1.6rem, 3vw, 2.4rem)', color: C.cream,
          fontWeight: 600, letterSpacing: '-0.03em', margin: 0, lineHeight: 1.2 }}>
          Which corridor is yours?
        </h2>
        <p style={{ color: '#a7b3a6', fontSize: '0.92rem', marginTop: 10, maxWidth: 420 }}>
          Every role gets its own view. Pick a door and step inside.
        </p>
      </motion.div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 32, maxWidth: 580, width: '100%' }}>
        {ROLE_DOORS.map((door, i) => (
          <motion.div key={door.role}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.1, duration: 0.5, ease: [0.22,1,0.36,1] }}
          >
            <RoleDoor door={door} onEnter={onNavigate} />
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.4 }}
        style={{ marginTop: 44, textAlign: 'center' }}
      >
        <details style={{ color: '#a7b3a6', fontSize: '0.78rem', cursor: 'pointer' }}>
          <summary style={{ listStyle: 'none', userSelect: 'none' }}>
            <span style={{ borderBottom: `1px solid rgba(167,179,166,0.3)`, paddingBottom: 1 }}>
              Demo accounts ↓
            </span>
          </summary>
          <div style={{ marginTop: 12, lineHeight: 1.9, color: '#a7b3a6',
            background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: '10px 16px',
            border: '1px solid rgba(239,233,219,0.08)' }}>
            <code style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.72rem' }}>
              student@hostelhub.edu · Student@123<br />
              warden@hostelhub.edu · Warden@123<br />
              admin@hostelhub.edu · Admin@123
            </code>
          </div>
        </details>
      </motion.div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   SCENE TEXT OVERLAYS  (headline copy, section labels, scroll cue)
   ───────────────────────────────────────────────────────────────────────── */
function SceneLabel({ number, label, visible }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.4, ease: [0.22,1,0.36,1] }}
          style={{
            position: 'absolute', top: 32, left: 36,
            display: 'flex', alignItems: 'center', gap: 10,
            zIndex: 20,
          }}
          aria-hidden="true"
        >
          <span style={{ fontFamily: 'JetBrains Mono, monospace',
            fontSize: '0.68rem', color: C.gold, letterSpacing: '0.12em' }}>
            {number}
          </span>
          <span style={{ width: 28, height: 1, background: `${C.gold}60` }} />
          <span style={{ fontSize: '0.68rem', color: '#a7b3a6',
            letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            {label}
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ScrollCue({ visible }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          style={{
            position: 'absolute', bottom: 28, left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
            zIndex: 20, pointerEvents: 'none',
          }}
        >
          <span style={{ fontSize: '0.6rem', letterSpacing: '0.18em',
            color: 'rgba(239,233,219,0.5)', textTransform: 'uppercase' }}>
            scroll
          </span>
          <motion.div
            animate={{ y: [0, 7, 0] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            style={{ width: 1, height: 32, background: 'linear-gradient(to bottom, rgba(217,164,65,0.6), transparent)' }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* Line-masked text reveal */
function TextReveal({ text, gold = false, delay = 0, visible }) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ clipPath: 'inset(0 0 100% 0)' }}
          animate={{ clipPath: 'inset(0 0 0% 0)' }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, delay, ease: [0.22,1,0.36,1] }}
          style={{
            fontFamily: 'Fraunces Variable, Georgia, serif',
            fontStyle: gold ? 'italic' : 'normal',
            color: gold ? C.gold : C.cream,
            display: 'inline',
          }}
        >
          {text}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   PROGRESS LINE
   ───────────────────────────────────────────────────────────────────────── */
function ProgressLine({ progress }) {
  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, height: 2, zIndex: 100,
      background: 'rgba(217,164,65,0.15)',
    }}>
      <div style={{
        height: '100%', width: `${progress * 100}%`,
        background: `linear-gradient(to right, ${C.forest}, ${C.gold})`,
        transition: 'width 0.1s linear',
      }} />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   LANDING JOURNEY — main orchestrator
   ───────────────────────────────────────────────────────────────────────── */
function LandingJourney({ onNavigate }) {
  const containerRef = useRef();
  const reduced = useReducedMotion();

  /* scroll progress 0→1 */
  const [scrollProg, setScrollProg] = useState(0);
  /* which scene is active 1–5 */
  const scene = Math.min(5, Math.floor(scrollProg * 5) + 1);
  /* progress within current scene 0→1 */
  const sceneLocal = (scrollProg * 5) % 1;

  /* cursor tracking */
  const [cursor, setCursor] = useState({ x: undefined, y: undefined, svgX: undefined, svgY: undefined });
  const svgRef = useRef();

  /* lamp state */
  const [lampOn, setLampOn] = useState(true);
  const [lampAngle, setLampAngle] = useState(0); // degrees from vertical
  const targetAngle = useRef(0);
  const currentAngle = useRef(0);
  const rafRef = useRef();

  /* windows lit up progressively in scene 1→2 */
  const ALL_WIN_IDS = ['w-3-1','w-3-2','w-3-3','w-3-4','w-2-1','w-2-2','w-2-3','w-2-4','w-1-1','w-1-2','w-1-3','w-1-4'];
  const litCount = scene === 1 ? Math.round(sceneLocal * 6) : scene >= 2 ? 12 : 0;
  const windowsLit = ALL_WIN_IDS.slice(0, litCount);

  /* idle timer for lamp look-around */
  const idleRef = useRef();
  const [idleAngle, setIdleAngle] = useState(0);

  const resetIdle = useCallback(() => {
    clearTimeout(idleRef.current);
    idleRef.current = setTimeout(() => {
      /* look-around animation after 5s idle */
      const angles = [-25, 15, -10, 20, 0];
      angles.forEach((a, i) => {
        setTimeout(() => { targetAngle.current = a; }, i * 800);
      });
    }, 5000);
  }, []);

  useEffect(() => {
    resetIdle();
    return () => clearTimeout(idleRef.current);
  }, [resetIdle]);

  /* Lenis smooth scroll — only on the landing page.
     Cancelled and destroyed when this component unmounts so it never
     interferes with the /app routes. The RAF loop is cancelled via a
     flag rather than cancelAnimationFrame so the async import race is safe. */
  useEffect(() => {
    if (reduced) return;
    let lenis = null;
    let running = true;
    let rafId = null;

    (async () => {
      const { default: Lenis } = await import('lenis');
      if (!running) return; // component unmounted before import resolved
      lenis = new Lenis({ lerp: 0.08, smooth: true });
      function raf(time) {
        if (!running) return;
        lenis.raf(time);
        rafId = requestAnimationFrame(raf);
      }
      rafId = requestAnimationFrame(raf);
    })();

    return () => {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      lenis?.destroy();
    };
  }, [reduced]);

  /* Scroll handler — scrubs progress */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onScroll = () => {
      const scrollTop = window.scrollY;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const p = maxScroll > 0 ? Math.min(1, scrollTop / maxScroll) : 0;
      setScrollProg(p);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Cursor tracking → lamp angle with spring */
  const handleMouseMove = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top)  / rect.height;
    // map cursor to SVG coords (800×520 viewBox)
    const svgX = nx * 800;
    const svgY = ny * 520;
    setCursor({ x: e.clientX, y: e.clientY, svgX, svgY });
    // lamp is at approx (728, 340) in the SVG
    const dx = svgX - 728;
    const dy = 340 - svgY;
    targetAngle.current = Math.max(-40, Math.min(40, Math.atan2(dx, dy) * 180 / Math.PI));
    resetIdle();
  }, [resetIdle]);

  /* Animate lamp angle with spring damping — RAF cancelled on unmount */
  useEffect(() => {
    let running = true;
    const animate = () => {
      if (!running) return;
      const diff = targetAngle.current - currentAngle.current;
      currentAngle.current += diff * 0.08;
      setLampAngle(currentAngle.current);
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => {
      running = false;
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  /* Touch: lamp follows touch */
  const handleTouch = useCallback((e) => {
    const touch = e.touches[0];
    if (!touch) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (touch.clientX - rect.left) / rect.width;
    const svgX = nx * 800;
    const svgY = ((touch.clientY - rect.top) / rect.height) * 520;
    setCursor({ svgX, svgY });
    const dx = svgX - 728;
    const dy = 340 - svgY;
    targetAngle.current = Math.max(-40, Math.min(40, Math.atan2(dx, dy) * 180 / Math.PI));
    resetIdle();
  }, [resetIdle]);

  const handleHotspot = (target) => {
    if (target === 'room')          onNavigate('student');
    if (target === 'complaint')     onNavigate('student');
    if (target === 'notifications') onNavigate('student');
  };

  /* ── reduced motion: static fallback ───────────────────────────────── */
  if (reduced) {
    return (
      <div style={{ minHeight: '100vh', background: C.nightSky,
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', padding: 32 }}>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
          <svg width="0" height="0"><Defs /></svg>
          <div style={{ maxWidth: 480, margin: '0 auto', textAlign: 'center', marginBottom: 48 }}>
            <div style={{ fontSize: '0.65rem', letterSpacing: '0.16em', color: C.gold,
              fontWeight: 700, textTransform: 'uppercase', marginBottom: 12 }}>
              Hostel Hub
            </div>
            <h1 style={{ fontFamily: 'Fraunces Variable, Georgia, serif',
              fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', color: C.cream,
              margin: 0, lineHeight: 1.2, fontWeight: 600 }}>
              A calmer way to run{' '}
              <em style={{ color: C.gold, fontStyle: 'italic' }}>hostel life.</em>
            </h1>
            <p style={{ color: '#a7b3a6', marginTop: 14, fontSize: '0.9rem', lineHeight: 1.6 }}>
              Rooms, allotments and complaints in one warm, quiet place.
            </p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, maxWidth: 480 }}>
            {ROLE_DOORS.map((door) => (
              <button key={door.role}
                onClick={() => onNavigate(door.role)}
                style={{ padding: '14px 8px', background: door.color, border: 'none',
                  borderRadius: 10, color: C.cream, cursor: 'pointer',
                  fontFamily: 'DM Sans, sans-serif', fontSize: '0.84rem', fontWeight: 600 }}>
                {door.label}
              </button>
            ))}
          </div>
        </motion.div>
      </div>
    );
  }

  /* ── Full scroll journey ────────────────────────────────────────────── */
  /* The page is 500vh tall; the first viewport is sticky, rest provides scroll room */
  return (
    <div ref={containerRef} style={{ height: '500vh', position: 'relative' }}>
      <ProgressLine progress={scrollProg} />

      {/* Sticky viewport */}
      <div style={{ position: 'sticky', top: 0, height: '100vh',
        overflow: 'hidden', background: C.nightSky }}>

        {/* ── SCENE 1: Night street (progress 0.0 → 0.2) ──────────────── */}
        <AnimatePresence>
          {scene <= 1 && (
            <motion.div
              key="scene1"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              style={{ position: 'absolute', inset: 0 }}
              onMouseMove={handleMouseMove}
              onTouchMove={handleTouch}
            >
              <SceneLabel number="01" label="Night exterior" visible />
              <StreetSceneSVG
                windowsLit={windowsLit}
                doorOpen={false}
                cursorX={cursor.svgX}
                cursorY={cursor.svgY}
              />
              {/* Headline */}
              <div style={{
                position: 'absolute', bottom: '18%', left: '8%',
                maxWidth: 500, zIndex: 10,
              }}>
                <h1 style={{
                  fontFamily: 'Fraunces Variable, Georgia, serif',
                  fontSize: 'clamp(1.8rem, 3.5vw, 3rem)',
                  fontWeight: 600, lineHeight: 1.15, letterSpacing: '-0.03em',
                  margin: 0, color: C.cream,
                }}>
                  A calmer way to run{' '}
                  <em style={{ color: C.gold, fontStyle: 'italic' }}>hostel life.</em>
                </h1>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4, duration: 0.6 }}
                  style={{ color: '#a7b3a6', fontSize: '0.92rem', marginTop: 12,
                    lineHeight: 1.6, maxWidth: 380 }}
                >
                  Rooms, allotments and complaints — for students, wardens and administrators.
                  Scroll to step inside.
                </motion.p>
              </div>
              <ScrollCue visible />
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── SCENE 2: Building push-in (progress 0.2 → 0.4) ─────────── */}
        <AnimatePresence>
          {scene === 2 && (
            <motion.div
              key="scene2"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              style={{ position: 'absolute', inset: 0 }}
            >
              <SceneLabel number="02" label="Entering" visible />
              <BuildingPushSVG
                progress={sceneLocal}
                windowsLit={windowsLit}
              />
              <AnimatePresence>
                {sceneLocal > 0.6 && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    style={{
                      position: 'absolute', bottom: '20%', left: '50%',
                      transform: 'translateX(-50%)', textAlign: 'center', zIndex: 10,
                    }}
                  >
                    <p style={{ color: C.gold, fontFamily: 'Fraunces Variable,Georgia,serif',
                      fontSize: '1.1rem', fontStyle: 'italic' }}>
                      The door is open.
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── SCENE 3: Corridor (progress 0.4 → 0.6) ─────────────────── */}
        <AnimatePresence>
          {scene === 3 && (
            <motion.div
              key="scene3"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}
            >
              <SceneLabel number="03" label="Corridor · A-block" visible />
              <CorridorSceneSVG scroll={sceneLocal} cursorX={cursor.svgX} />
              <AnimatePresence>
                {sceneLocal > 0.3 && (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    style={{
                      position: 'absolute', top: '12%', left: '6%',
                      maxWidth: 320, zIndex: 10,
                    }}
                  >
                    <p style={{ color: C.cream, fontFamily: 'Fraunces Variable,Georgia,serif',
                      fontSize: '1.3rem', fontWeight: 600, lineHeight: 1.3, margin: 0 }}>
                      Every room has a story.<br />
                      <em style={{ color: C.gold, fontStyle: 'italic' }}>Yours starts here.</em>
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── SCENE 4: Room (progress 0.6 → 0.8) ─────────────────────── */}
        <AnimatePresence>
          {scene === 4 && (
            <motion.div
              key="scene4"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              style={{ position: 'absolute', inset: 0 }}
              onMouseMove={handleMouseMove}
              onTouchMove={handleTouch}
            >
              <SceneLabel number="04" label="Room A-103" visible />
              <RoomSceneSVG
                progress={sceneLocal}
                cursorX={cursor.svgX}
                cursorY={cursor.svgY}
                lampAngle={lampAngle}
                lampOn={lampOn}
                onLampClick={() => setLampOn((v) => !v)}
                onHotspot={handleHotspot}
              />
              <LiveReadings angle={lampAngle} lampOn={lampOn} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── SCENE 5: Door selector (progress 0.8 → 1.0) ─────────────── */}
        <AnimatePresence>
          {scene >= 5 && (
            <motion.div
              key="scene5"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
              style={{ position: 'absolute', inset: 0, overflowY: 'auto' }}
            >
              <SceneLabel number="05" label="Choose your door" visible />
              <DoorSelectorScene onNavigate={onNavigate} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   PAGE TRANSITION — door closes → signin slides in
   ───────────────────────────────────────────────────────────────────────── */
function PageTransition({ role, onDone }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: C.nightSky,
        display: 'grid', placeItems: 'center',
      }}
    >
      {/* Door slam animation */}
      <motion.div
        initial={{ scaleX: 0, transformOrigin: 'left' }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.5, ease: [0.6, 0, 0.4, 1] }}
        style={{ position: 'absolute', inset: 0, background: C.forest }}
      />
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.4 }}
        style={{ zIndex: 1, color: C.cream, fontFamily: 'Fraunces Variable,Georgia,serif',
          fontSize: '1.2rem', fontStyle: 'italic' }}
        onAnimationComplete={onDone}
      >
        Stepping inside as{' '}
        <strong style={{ color: C.gold, fontStyle: 'normal' }}>
          {role?.charAt(0).toUpperCase() + role?.slice(1)}
        </strong>…
      </motion.div>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────
   LANDING PAGE ROOT
   ───────────────────────────────────────────────────────────────────────── */
export default function Landing() {
  const { currentUser, loginAs } = useDemo();
  const navigate = useNavigate();
  const [transitioning, setTransitioning] = useState(null); // role string while transitioning

  /* Redirect if already logged in */
  if (currentUser) {
    navigate('/app', { replace: true });
    return null;
  }

  const handleNavigate = (role) => {
    setTransitioning(role);
  };

  const handleTransitionDone = () => {
    loginAs(transitioning);
    navigate('/app', { replace: true });
  };

  return (
    <>
      {/* Global keyframes for the landing */}
      <style>{`
        @keyframes starTwinkle {
          from { opacity: 0.3; }
          to   { opacity: 1;   }
        }
        @keyframes statusPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%       { opacity: 0.4; transform: scale(0.7); }
        }
      `}</style>

      {transitioning ? (
        <PageTransition role={transitioning} onDone={handleTransitionDone} />
      ) : (
        <LandingJourney onNavigate={handleNavigate} />
      )}
    </>
  );
}
