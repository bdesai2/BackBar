import type { CSSProperties, ReactNode } from 'react'

export type NeonKind = 'recipes' | 'inventory' | 'canmake' | 'scan' | 'shopping' | 'settings'

const M: CSSProperties = { stroke: 'var(--main)' }
const A: CSSProperties = { stroke: 'var(--accent)' }

// Bottle outline with its base at y=-4 (about 56 units tall).
const BOTTLE = 'M-8,-4 L-8,-26 Q-8,-34 -3,-38 L-3,-54 L3,-54 L3,-38 Q8,-34 8,-26 L8,-4'

interface Scene {
  main: string
  accent: string
  /** Vertical placement of the artwork in the 400x256 canvas. */
  y: number
  scale: number
  art: ReactNode
}

const SCENES: Record<NeonKind, Scene> = {
  recipes: {
    main: '#22d3ee', accent: '#ff4fa3', y: 62, scale: 0.9,
    art: (
      <>
        <path style={M} d="M-38,-50 L38,-50 L0,-4 Z" />
        <path style={M} d="M0,-4 L0,40 M-20,42 L20,42" />
        <path style={M} d="M-24,-38 L24,-38" />
        <circle style={A} cx="8" cy="-24" r="5" />
        <path style={A} d="M-22,-54 L12,-22" />
      </>
    ),
  },
  inventory: {
    main: '#ffe45c', accent: '#ff5a36', y: 66, scale: 0.9,
    art: (
      <>
        {[-34, 0, 34].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path style={M} d={BOTTLE} />
            <rect style={M} x="-5" y="-61" width="10" height="7" rx="2" />
          </g>
        ))}
        <rect style={A} x="-50" y="-4" width="100" height="46" rx="5" />
        <path style={A} d="M-50,11 L50,11 M-50,26 L50,26" />
      </>
    ),
  },
  canmake: {
    main: '#ffb02e', accent: '#4ade80', y: 62, scale: 0.9,
    art: (
      <>
        <path style={M} d="M0,-52 C-26,-52 -38,-32 -30,-12 C-26,-4 -20,0 -18,12 L18,12 C20,0 26,-4 30,-12 C38,-32 26,-52 0,-52 Z" />
        <path style={M} d="M-14,23 L14,23 M-9,33 L9,33" />
        <path style={A} d="M-14,-26 L-4,-16 L16,-38" />
      </>
    ),
  },
  scan: {
    main: '#ff4fa3', accent: '#22d3ee', y: 66, scale: 0.9,
    art: (
      <>
        <g transform="translate(0 40)">
          <path style={M} d={BOTTLE} />
          <rect style={M} x="-5" y="-61" width="10" height="7" rx="2" />
        </g>
        <path style={A} d="M-48,-22 L-48,-44 L-26,-44 M26,-44 L48,-44 L48,-22 M48,26 L48,48 L26,48 M-26,48 L-48,48 L-48,26" />
        <path style={A} strokeDasharray="6 6" d="M-56,2 L56,2" />
      </>
    ),
  },
  shopping: {
    main: '#a3e635', accent: '#ff4fa3', y: 62, scale: 0.9,
    art: (
      <>
        <g transform="translate(8 8) scale(.8)">
          <path style={A} d={BOTTLE} />
          <rect style={A} x="-5" y="-61" width="10" height="7" rx="2" />
        </g>
        <path style={M} d="M-62,-40 L-44,-40 L-30,16 L42,16 L52,-24 L-40,-24" />
        <circle style={M} cx="-20" cy="34" r="6" />
        <circle style={M} cx="32" cy="34" r="6" />
      </>
    ),
  },
  settings: {
    main: '#a78bfa', accent: '#ff4fa3', y: 62, scale: 0.9,
    art: (
      <>
        {Array.from({ length: 8 }, (_, i) => (
          <rect key={i} style={M} x="-5" y="-50" width="10" height="16" rx="2" transform={`rotate(${i * 45})`} />
        ))}
        <circle style={M} r="34" />
        <circle style={A} r="13" />
      </>
    ),
  },
}

/** Main tube colour of each scene (hex). */
export const NEON_MAIN: Record<NeonKind, string> = Object.fromEntries(
  (Object.keys(SCENES) as NeonKind[]).map((k) => [k, SCENES[k].main])
) as Record<NeonKind, string>

/**
 * Neon-sign illustration on a dark brick wall, drawn as SVG (no image files).
 * Fills its parent and is decorative only.
 */
export function NeonArt({ kind, className = '' }: { kind: NeonKind; className?: string }) {
  const s = SCENES[kind]
  const id = `neon-${kind}`
  const cx = 200

  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 400 256"
      preserveAspectRatio="xMidYMin slice"
      className={className}
      style={{ ['--main' as string]: s.main, ['--accent' as string]: s.accent }}
    >
      <defs>
        <pattern id={`${id}-brick`} width="48" height="20" patternUnits="userSpaceOnUse">
          <path d="M0,0.5 H48 M0,10.5 H48 M0.5,0 V10 M24.5,10 V20" stroke="rgba(255,255,255,0.045)" fill="none" />
        </pattern>
        <radialGradient id={`${id}-halo`} cx="50%" cy="30%" r="55%">
          <stop offset="0" stopColor={s.main} stopOpacity="0.22" />
          <stop offset="1" stopColor={s.main} stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}-glow`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="b1" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="b2" />
          <feMerge>
            <feMergeNode in="b2" />
            <feMergeNode in="b1" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <g id={`${id}-art`} fill="none" strokeLinecap="round" strokeLinejoin="round">
          {s.art}
        </g>
      </defs>

      <rect width="400" height="256" fill="#0a0e24" />
      <rect width="400" height="256" fill={`url(#${id}-brick)`} />
      <rect width="400" height="256" fill={`url(#${id}-halo)`} />

      <g transform={`translate(${cx} ${s.y}) scale(${s.scale})`}>
        {/* coloured tube + glow */}
        <g filter={`url(#${id}-glow)`} strokeWidth="5">
          <use href={`#${id}-art`} />
        </g>
        {/* bright core of the tube */}
        <g strokeWidth="1.6" style={{ ['--main' as string]: '#fff', ['--accent' as string]: '#fff' }} opacity="0.85">
          <use href={`#${id}-art`} />
        </g>
      </g>
    </svg>
  )
}
