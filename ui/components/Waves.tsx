/**
 * @see https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/path
 */

/** Row of the cross in each column of a wave. */
const WAVE = [0, 1, 2, 1, 0, 1, 2, 1, 0];

/** Distance between the waves, in rows. */
const WAVE_STEP = 3;

/** Delay between the appearance of adjacent crosses, in milliseconds. */
const STITCH_DELAY = 25;

/** Properties of the ornament. */
interface WavesProps {
  className: string;
  /** Number of waves. */
  count?: number;
  /** Description for screen readers. Without it the ornament is decorative. */
  label?: string;
  isAnimated?: boolean;
}

/** Ornament "Vada": waves of cross-stitches. */
export function Waves({ className, count = 3, label, isAnimated }: WavesProps) {
  const crosses = Array.from({ length: count }, (_, wave) =>
    WAVE.map((row, x) => ({ x, y: row + wave * WAVE_STEP })),
  ).flat();
  return (
    <svg
      viewBox={`-0.7 -0.7 ${WAVE.length + 0.4} ${count * WAVE_STEP + 0.4}`}
      className={`fill-none stroke-current ${className}`}
      strokeWidth={0.29}
      strokeLinecap="round"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {crosses.map(({ x, y }, index) => (
        <path
          key={`${x} ${y}`}
          d={`M${x - 0.32} ${y - 0.32}l.64 .64m0-.64l-.64 .64`}
          className={
            isAnimated
              ? "animate-stitch [transform-box:fill-box] origin-center"
              : ""
          }
          style={
            isAnimated
              ? { animationDelay: `${index * STITCH_DELAY}ms` }
              : undefined
          }
        />
      ))}
    </svg>
  );
}
