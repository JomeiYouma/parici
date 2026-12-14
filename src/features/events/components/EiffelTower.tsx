import { motion, useTransform, type MotionValue } from 'motion/react'

import { EIFFEL_ART, EIFFEL_TRANSFORM, EIFFEL_VIEWBOX } from './eiffelArt'

/**
 * Eiffel Tower (real imported SVG drawing) as an "exploded view". The drawing is
 * defined once, then cut into horizontal bands (clipPath). On scroll, the tower
 * first holds its shape, then its bands fly outwards AND downwards along curved
 * paths (sideways translation + gravity-like fall + rotation around the core of
 * the tower) before fading out.
 *
 * The top of the tower is always dimmed (gradient mask) to keep the title
 * readable. Only transform/opacity are animated (GPU); static fallback when
 * reduced motion is requested.
 */

const NAVY = '#083d77'

interface Band {
  id: number
  y0: number
  y1: number
  /** Final sideways offset (alternating sign = spread outwards). */
  dx: number
  /** Final fall (downwards, larger for the lower bands). */
  dy: number
  /** Final rotation (tumbling around the core of the tower). */
  rot: number
}

// viewBox ≈ 0 0 567 759. Bands leave towards opposite sides, and fall further
// the lower they are, giving a curved, airy collapse.
const BANDS: Band[] = [
  { id: 0, y0: 0, y1: 150, dx: -150, dy: 70, rot: -12 },
  { id: 1, y0: 150, y1: 320, dx: 200, dy: 110, rot: 12 },
  { id: 2, y0: 320, y1: 470, dx: -240, dy: 150, rot: -10 },
  { id: 3, y0: 470, y1: 610, dx: 210, dy: 200, rot: 13 },
  { id: 4, y0: 610, y1: 760, dx: -170, dy: 260, rot: -9 },
]

function BandSlice({
  band,
  progress,
  reduce,
}: {
  band: Band
  progress: MotionValue<number>
  reduce: boolean
}) {
  // Curve: near-linear sideways start, "gravity" fall (slow then fast), which
  // together draw a parabola. The rotation adds the tumbling.
  const x = useTransform(progress, [0, 0.55, 1], [0, band.dx * 0.4, band.dx])
  const y = useTransform(progress, [0, 0.55, 1], [0, band.dy * 0.12, band.dy])
  const rotate = useTransform(progress, [0, 1], [0, band.rot])
  // Stays visible for a long time (up to 70%), then fully fades before the next section.
  const opacity = useTransform(progress, [0, 0.7, 1], [1, 1, 0])

  return (
    <motion.g
      style={
        reduce
          ? undefined
          : {
              x,
              y,
              rotate,
              opacity,
              transformBox: 'fill-box',
              transformOrigin: 'center',
            }
      }
    >
      <g clipPath={`url(#eiffel-band-${band.id})`}>
        <use href="#eiffel-art" />
      </g>
    </motion.g>
  )
}

export function EiffelTower({
  progress,
  reduce,
  className,
}: {
  progress: MotionValue<number>
  reduce: boolean
  className?: string
}) {
  return (
    <svg
      viewBox={EIFFEL_VIEWBOX}
      className={className}
      role="img"
      aria-label="Tour Eiffel stylisée"
      preserveAspectRatio="xMidYMax meet"
      style={{ overflow: 'visible' }}
    >
      <defs>
        {/* Top fade baked into the drawing (independent of the transforms):
            the summit stays dimmed so the title remains readable. */}
        <linearGradient id="eiffel-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" />
          <stop offset="0.14" stopColor="#1f1f1f" />
          <stop offset="0.4" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <mask id="eiffel-topfade" maskContentUnits="objectBoundingBox">
          <rect x="0" y="0" width="1" height="1" fill="url(#eiffel-fade)" />
        </mask>

        {/* The drawing, defined once and reused by every band. */}
        <g
          id="eiffel-art"
          transform={EIFFEL_TRANSFORM}
          fill={NAVY}
          mask="url(#eiffel-topfade)"
          dangerouslySetInnerHTML={{ __html: EIFFEL_ART }}
        />
        {BANDS.map((band) => (
          <clipPath key={band.id} id={`eiffel-band-${band.id}`}>
            <rect x={-80} y={band.y0} width={760} height={band.y1 - band.y0} />
          </clipPath>
        ))}
      </defs>

      {BANDS.map((band) => (
        <BandSlice
          key={band.id}
          band={band}
          progress={progress}
          reduce={reduce}
        />
      ))}
    </svg>
  )
}
