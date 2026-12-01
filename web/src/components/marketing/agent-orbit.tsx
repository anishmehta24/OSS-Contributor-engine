import { cn } from "@/lib/utils";
import { IsoCube } from "@/components/marketing/iso";

/** Drawing size in SVG units; the box keeps this aspect ratio. */
const W = 600;
const H = 330;
const CX = 300;
const CY = 170;
const CUBE = 46;

type Orbit = { rx: number; ry: number; tilt: number };

const ORBITS = {
  flat: { rx: 230, ry: 56, tilt: -9 },
  wide: { rx: 210, ry: 74, tilt: 13 },
  tall: { rx: 58, ry: 125, tilt: 10 },
} satisfies Record<string, Orbit>;

const rad = (deg: number) => (deg * Math.PI) / 180;

/** The point at angle `deg` on a tilted orbit, in SVG units. */
function onOrbit({ rx, ry, tilt }: Orbit, deg: number) {
  const [t, a] = [rad(deg), rad(tilt)];
  const x = rx * Math.cos(t);
  const y = ry * Math.sin(t);
  return {
    x: CX + x * Math.cos(a) - y * Math.sin(a),
    y: CY + x * Math.sin(a) + y * Math.cos(a),
  };
}

/** The half of an orbit that passes in front of the cube. */
function frontArc(o: Orbit) {
  const a = onOrbit(o, 0);
  const b = onOrbit(o, 180);
  return `M${a.x} ${a.y}A${o.rx} ${o.ry} ${o.tilt} 0 1 ${b.x} ${b.y}`;
}

/** The five agents, in pipeline order (they read left to right, top to bottom). */
const AGENTS = [
  { label: "Skill profiler", at: onOrbit(ORBITS.wide, 180) },
  { label: "Issue hunter", at: onOrbit(ORBITS.flat, -15) },
  { label: "Triager", at: onOrbit(ORBITS.flat, 180) },
  { label: "Investigator", at: onOrbit(ORBITS.wide, 0), active: true },
  { label: "Pitch writer", at: onOrbit(ORBITS.tall, 90) },
];

const NODES = [onOrbit(ORBITS.tall, -90), onOrbit(ORBITS.wide, -120), onOrbit(ORBITS.flat, 90)];

function AgentTag({ label, active = false, className, style }: {
  label: string;
  active?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span
      style={style}
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border bg-background px-2.5 py-1 font-mono text-2xs",
        active ? "border-brand/50 text-foreground" : "border-border text-muted-foreground",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", active ? "bg-brand" : "bg-muted-foreground/50")} />
      {label}
    </span>
  );
}

/**
 * Hero drawing: the repo as a blue cube, with the five agents on the orbits
 * around it. On phones the tags drop below the drawing as a row.
 */
export function AgentOrbit({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="relative" style={{ aspectRatio: `${W} / ${H}` }}>
        <svg viewBox={`0 0 ${W} ${H}`} fill="none" aria-hidden="true" className="absolute inset-0 size-full text-foreground/25">
          <line
            x1={CX}
            y1={0}
            x2={CX}
            y2={CY - CUBE}
            stroke="currentColor"
            strokeDasharray="3 4"
            vectorEffect="non-scaling-stroke"
          />
          {Object.entries(ORBITS).map(([name, o]) => (
            <ellipse
              key={name}
              cx={CX}
              cy={CY}
              rx={o.rx}
              ry={o.ry}
              transform={`rotate(${o.tilt} ${CX} ${CY})`}
              stroke="currentColor"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <IsoCube x={CX} y={CY} s={CUBE} solid />
          {/* Redraw the near halves so the orbits pass in front of the cube. */}
          {Object.entries(ORBITS).map(([name, o]) => (
            <path key={name} d={frontArc(o)} stroke="currentColor" vectorEffect="non-scaling-stroke" />
          ))}
          {NODES.map(({ x, y }) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={4} stroke="currentColor" className="fill-background" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>

        {AGENTS.map(({ label, at, active }) => (
          <AgentTag
            key={label}
            label={label}
            active={active}
            className="absolute hidden -translate-x-1/2 -translate-y-1/2 sm:inline-flex"
            style={{ left: `${(at.x / W) * 100}%`, top: `${(at.y / H) * 100}%` }}
          />
        ))}
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2 sm:hidden">
        {AGENTS.map(({ label, active }) => (
          <AgentTag key={label} label={label} active={active} />
        ))}
      </div>
    </div>
  );
}
