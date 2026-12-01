import { cn } from "@/lib/utils";

/** cos 30°: how far an isometric edge of length s reaches sideways. */
const ISO_X = Math.cos(Math.PI / 6);

const points = (...p: [number, number][]) => p.map(([x, y]) => `${x},${y}`).join(" ");

type IsoCubeProps = {
  /** Centre of the cube's hexagon outline, in the parent SVG's units. */
  x: number;
  y: number;
  /** Edge length. */
  s: number;
  /** Solid blue faces (the logo's colors) instead of line art. */
  solid?: boolean;
  /** Dashed lines and no fill, so what's behind shows through. */
  ghost?: boolean;
};

/**
 * One isometric cube, for use inside an <svg>. Line art takes the SVG's
 * current color for its edges and the page background for its faces, so
 * cubes drawn later sit in front. Strokes stay one pixel at any size.
 */
export function IsoCube({ x, y, s, solid = false, ghost = false }: IsoCubeProps) {
  const c = s * ISO_X;
  const h = s / 2;
  const top = points([x, y], [x - c, y - h], [x, y - s], [x + c, y - h]);
  const left = points([x, y], [x - c, y - h], [x - c, y + h], [x, y + s]);
  const right = points([x, y], [x + c, y - h], [x + c, y + h], [x, y + s]);

  if (solid) {
    return (
      <g strokeLinejoin="round">
        <polygon points={top} className="fill-cube-top" />
        <polygon points={left} className="fill-cube-left" />
        <polygon points={right} className="fill-cube-right" />
      </g>
    );
  }
  return (
    <g
      stroke="currentColor"
      strokeLinejoin="round"
      strokeDasharray={ghost ? "2 2" : undefined}
      className={ghost ? "fill-none" : "fill-background"}
    >
      {[top, left, right].map((p) => (
        <polygon key={p} points={p} vectorEffect="non-scaling-stroke" />
      ))}
    </g>
  );
}

export type IsoGlyphName = "profile" | "hunt" | "investigate" | "ship";

/**
 * Small line drawings for the "How it works" steps, one per step. Each has
 * one blue part: the thing that step adds.
 */
export function IsoGlyph({ name, className }: { name: IsoGlyphName; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={cn("text-muted-foreground", className)}>
      {name === "profile" && (
        <>
          {/* Your repos, with your skills read off the top. */}
          <IsoCube x={32} y={42} s={14} />
          <IsoCube x={32} y={32.5} s={6} solid />
        </>
      )}
      {name === "hunt" && (
        <>
          {/* Three candidate issues; the middle one fits. Back to front. */}
          <IsoCube x={48} y={25} s={9} />
          <IsoCube x={32} y={34} s={9} solid />
          <IsoCube x={16} y={43} s={9} />
        </>
      )}
      {name === "investigate" && (
        <>
          {/* Looking inside the repo. */}
          <IsoCube x={32} y={36} s={16} ghost />
          <g className="text-brand">
            <IsoCube x={32} y={36} s={7} ghost />
          </g>
        </>
      )}
      {name === "ship" && (
        <>
          {/* A change leaving as a pull request. */}
          <IsoCube x={32} y={44} s={13} />
          <g className="text-brand" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
            <path d="M32 37.5V12" vectorEffect="non-scaling-stroke" />
            <path d="M27 17l5-5 5 5" vectorEffect="non-scaling-stroke" />
          </g>
        </>
      )}
    </svg>
  );
}
