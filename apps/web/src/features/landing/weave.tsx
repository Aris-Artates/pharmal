/** How many capsules the pattern goes before it repeats, across and down. */
const REPEAT = 12;
const CELL = 26;
const LENGTH = 30;
const WIDTH = 19;

const DIM = ['#0b7350', '#09664a'] as const;
const BRIGHT = ['#ffc83d', '#fff6df'] as const;

/**
 * A banig, the woven sleeping mat, with capsules for its strips: they take turns lying across and
 * upright, as strips do that pass over and under each other. The bright ones make the diamonds.
 */
export function Weave({ className = '' }: { className?: string }) {
  const size = REPEAT * CELL;
  const cells = Array.from({ length: REPEAT * REPEAT }, (_, i) => [i % REPEAT, Math.floor(i / REPEAT)] as const);
  return (
    <svg aria-hidden className={className}>
      <defs>
        <pattern id="banig" width={size} height={size} patternUnits="userSpaceOnUse">
          <rect width={size} height={size} fill="#07523a" />
          {cells.map(([x, y]) => {
            const isAcross = (x + y) % 2 === 0;
            const isBright = (x + y) % REPEAT === 0 || (x - y + REPEAT) % REPEAT === 0;
            const [first, second] = isBright ? BRIGHT : DIM;
            const turn = isAcross ? '' : ' rotate(90)';
            return (
              <g key={`${x},${y}`} transform={`translate(${(x + 0.5) * CELL} ${(y + 0.5) * CELL})${turn}`}>
                <rect x={-LENGTH / 2} y={-WIDTH / 2} width={LENGTH} height={WIDTH} rx={WIDTH / 2} fill={first} />
                <path
                  d={`M0 ${-WIDTH / 2}h${(LENGTH - WIDTH) / 2}a${WIDTH / 2} ${WIDTH / 2} 0 0 1 0 ${WIDTH}H0Z`}
                  fill={second}
                />
              </g>
            );
          })}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#banig)" />
    </svg>
  );
}
