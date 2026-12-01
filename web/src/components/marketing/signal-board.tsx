import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  Braces,
  Code,
  Compass,
  Layers,
  Tag,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { GitHubIcon } from "@/components/icons";
import { ButtonLink } from "@/components/button-link";
import { Led, ModuleHead, Slot, Ticket } from "@/components/board";
import { AgentDisplay } from "@/components/marketing/agent-display";

/*
 * The hero: what the profiler reads from your GitHub (left) is wired into
 * the engine (centre), which feeds its outputs (right) and prints a ticket.
 * From lg up every part is placed on one drawing of W x H units, scaled as
 * percentages, with the traces in an SVG of the same size behind them.
 * Below lg the engine and ticket stack and the rest is left out.
 */
const W = 1100;
const H = 600;

type Box = { x: number; y: number; w: number; h?: number };

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

/** A box's position, as CSS variables the PLACED classes read from lg up. */
function place({ x, y, w, h }: Box): React.CSSProperties {
  return {
    "--x": pct(x, W),
    "--y": pct(y, H),
    "--w": pct(w, W),
    ...(h === undefined ? {} : { "--h": pct(h, H) }),
  } as React.CSSProperties;
}
const PLACED_XY = "lg:absolute lg:left-(--x) lg:top-(--y) lg:w-(--w)";
const PLACED = `${PLACED_XY} lg:h-(--h)`;

const DEVICE: Box = { x: 330, y: 36, w: 440, h: 372 };
const SLOT: Box = { x: 400, y: 428, w: 300 };
const TICKET: Box = { x: 436, y: 436, w: 228 };

const INPUTS: { label: string; note: string; icons: LucideIcon[]; box: Box; to: number; bend: number }[] = [
  { label: "Languages", note: "Python, TypeScript", icons: [Code, Braces], box: { x: 24, y: 60, w: 196, h: 124 }, to: 160, bend: 266 },
  { label: "Frameworks", note: "React, FastAPI", icons: [Boxes, Layers], box: { x: 24, y: 238, w: 196, h: 124 }, to: 260, bend: 284 },
  { label: "Domains", note: "Web, ML, dev tools", icons: [Compass, Tag], box: { x: 24, y: 416, w: 196, h: 124 }, to: 360, bend: 304 },
];

const OUTPUTS: { label: string; note: string; box: Box; from: number; bend: number }[] = [
  { label: "Matches", note: "Issues ranked by fit", box: { x: 880, y: 72, w: 196, h: 76 }, from: 160, bend: 816 },
  { label: "Investigation", note: "An approach, the files", box: { x: 880, y: 250, w: 196, h: 76 }, from: 260, bend: 832 },
  { label: "Pitch", note: "A comment to post", box: { x: 880, y: 428, w: 196, h: 76 }, from: 360, bend: 848 },
];

/** Space between the three lines of a bus. */
const LINE_GAP = 5;

/** One trace: across, a 45° corner, along, a 45° corner, across. */
function route(x1: number, y1: number, x2: number, y2: number, bend: number) {
  if (y1 === y2) return `M${x1} ${y1}H${x2}`;
  const dir = Math.sign(y2 - y1);
  const c = Math.min(12, Math.abs(y2 - y1) / 2);
  return `M${x1} ${y1}H${bend - c}L${bend} ${y1 + dir * c}V${y2 - dir * c}L${bend + c} ${y2}H${x2}`;
}

/** Three parallel traces. Each turns a little earlier or later so they never cross. */
function bus(x1: number, y1: number, x2: number, y2: number, bend: number) {
  const dir = Math.sign(y2 - y1);
  return [-1, 0, 1].map((k) =>
    route(x1, y1 + k * LINE_GAP, x2, y2 + k * LINE_GAP, bend - k * LINE_GAP * dir),
  );
}

const mid = (b: Box) => b.y + (b.h ?? 0) / 2;
const BUSES = [
  ...INPUTS.map(({ box, to, bend }) => ({
    lines: bus(box.x + box.w, mid(box), DEVICE.x, to, bend),
    ends: [[box.x + box.w, mid(box)], [DEVICE.x, to]],
  })),
  ...OUTPUTS.map(({ box, from, bend }) => ({
    lines: bus(DEVICE.x + DEVICE.w, from, box.x, mid(box), bend),
    ends: [[DEVICE.x + DEVICE.w, from], [box.x, mid(box)]],
  })),
];

/** The drawing behind the modules: etched panels, traces, a few parts. */
function Traces() {
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      fill="none"
      aria-hidden="true"
      className="absolute inset-0 hidden size-full lg:block"
    >
      {/* Etched panels behind the inputs and outputs. */}
      <g className="stroke-trace">
        <rect x={12} y={44} width={220} height={512} rx={16} />
        <rect x={868} y={56} width={220} height={464} rx={16} />
      </g>

      {BUSES.map(({ lines, ends }, i) => (
        <g key={lines[1]}>
          {lines.map((d) => (
            <path key={d} d={d} className="stroke-trace" strokeWidth={2} strokeLinejoin="round" />
          ))}
          <path
            d={lines[1]}
            className="trace-flow stroke-signal"
            strokeWidth={2}
            strokeLinecap="round"
            strokeDasharray="14 106"
            style={{ animationDelay: `${i * -0.45}s` }}
          />
          {ends.map(([cx, cy]) => (
            <circle key={`${cx},${cy}`} cx={cx} cy={cy} r={3.5} strokeWidth={2} className="fill-background stroke-trace" />
          ))}
        </g>
      ))}

      {/* Three knobs, top right. */}
      {[1010, 1036, 1062].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={30} r={8} className="fill-card stroke-trace" />
          <circle cx={cx} cy={30} r={4} className="fill-plate" />
        </g>
      ))}

      {/* A barcode, bottom left of the ticket. */}
      <g className="fill-plate">
        {[0, 4, 6, 11, 13, 17, 22, 24, 28].map((x, i) => (
          <rect key={x} x={300 + x} y={548} width={i % 3 === 0 ? 2.5 : 1.5} height={22} />
        ))}
      </g>

      {/* Two chips, bottom right. */}
      {[772, 812].map((x) => (
        <g key={x}>
          <rect x={x} y={548} width={30} height={20} rx={2} className="fill-plate" />
          {[5, 12, 19, 26].map((p) => (
            <g key={p} className="stroke-trace" strokeWidth={2}>
              <path d={`M${x + p - 1} 544v4`} />
              <path d={`M${x + p - 1} 568v4`} />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

export function SignalBoard() {
  return (
    <section className="pt-6 lg:pt-10">
      <div className="@container relative lg:aspect-[11/6]">
        <Traces />

        {INPUTS.map(({ label, note, icons, box }) => (
          <div key={label} className={cn("module hidden flex-col justify-between p-4 lg:flex", PLACED)} style={place(box)}>
            <ModuleHead>
              {icons.map((Icon, i) => (
                <Icon key={i} />
              ))}
            </ModuleHead>
            <div>
              <p className="display-caps text-xl leading-none">{label}</p>
              <p className="mt-1 font-mono text-2xs text-muted-foreground">{note}</p>
            </div>
          </div>
        ))}

        {/* The engine. */}
        <div className={cn("module relative flex flex-col p-6 sm:p-8 lg:p-7", PLACED)} style={place(DEVICE)}>
          <div className="flex items-center justify-between gap-4">
            <span aria-hidden="true" className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-1.5 w-3 rounded-xs bg-plate" />
              ))}
            </span>
            <span className="eyebrow">Five agents · Reads your GitHub</span>
          </div>
          <h1 className="display-caps mt-6 text-balance text-5xl leading-none sm:text-6xl lg:mt-5 lg:text-[3.6cqw]">
            Open-source issues that fit your skills.
          </h1>
          <p className="mt-4 max-w-sm font-mono text-code leading-relaxed text-muted-foreground">
            Five agents read your GitHub, find issues in active projects that
            want help, investigate one, and draft the comment.
          </p>
          <AgentDisplay className="mt-6 lg:mt-auto" />
        </div>

        {OUTPUTS.map(({ label, note, box }) => (
          <div
            key={label}
            className={cn("module hidden flex-col justify-center gap-2 rounded-lg px-4 lg:flex", PLACED)}
            style={place(box)}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="plate px-2 py-1 font-mono text-2xs uppercase tracking-wider">{label}</span>
              <span className="flex gap-1.5">
                <Led />
                <Led off />
              </span>
            </div>
            <p className="font-mono text-2xs text-muted-foreground">{note}</p>
          </div>
        ))}

        {/* The ticket it prints: the way in. */}
        <div className={cn("mx-auto mt-10 max-w-sm lg:mx-0 lg:mt-0 lg:max-w-none", PLACED_XY)} style={place(SLOT)}>
          <Slot />
        </div>
        <Link
          href="/signin"
          className={cn("group mx-auto -mt-2 block w-4/5 max-w-xs lg:mx-0 lg:mt-0 lg:max-w-none", PLACED_XY)}
          style={place(TICKET)}
        >
          <Ticket className="transition-transform duration-300 ease-in-out group-hover:translate-y-1.5">
            <p className="eyebrow text-paper-muted">OSS Engine</p>
            <p className="mt-2 font-serif text-4xl leading-none">Your matches</p>
            <p className="eyebrow mt-5 flex items-center justify-between border-t border-dashed border-paper-muted/40 pt-2.5 text-paper-foreground">
              Sign in with GitHub <ArrowRight className="size-3" />
            </p>
          </Ticket>
        </Link>
      </div>

      <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row lg:mt-8">
        <ButtonLink href="/signin" block>
          <GitHubIcon className="size-4" />
          Sign in with GitHub
        </ButtonLink>
        <ButtonLink href="/claude-code" variant="outline" block>
          Connect Claude Code
        </ButtonLink>
      </div>
    </section>
  );
}
