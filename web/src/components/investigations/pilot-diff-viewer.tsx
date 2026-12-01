import { cn } from "@/lib/utils";

/**
 * Inline diff viewer on a dark panel: no external library, just Tailwind classes on
 * each line driven by its first character. Handles standard `git diff`
 * output: `diff --git`, `--- a/`, `+++ b/`, `@@ … @@` hunk headers,
 * `+` adds, `-` removes, ` ` context, `\` no-newline notes.
 *
 * Big diffs get a vertical scroll cap so the page stays usable.
 */
const ROW_CLASSES: Record<string, string> = {
  "+": "bg-diff-add/10 text-diff-add",
  "-": "bg-diff-del/10 text-diff-del",
  "@": "bg-brand/10 text-brand/80 font-semibold",
  "diff": "text-panel-muted font-semibold",
  "---": "text-panel-faint",
  "+++": "text-panel-faint",
  "index": "text-panel-faint",
};

function classFor(line: string): string {
  if (line.startsWith("diff --git")) return ROW_CLASSES.diff;
  if (line.startsWith("---")) return ROW_CLASSES["---"];
  if (line.startsWith("+++")) return ROW_CLASSES["+++"];
  if (line.startsWith("index ")) return ROW_CLASSES.index;
  if (line.startsWith("@@")) return ROW_CLASSES["@"];
  if (line.startsWith("+")) return ROW_CLASSES["+"];
  if (line.startsWith("-")) return ROW_CLASSES["-"];
  return "text-panel-muted";
}

export function PilotDiffViewer({
  diff,
  className,
}: {
  diff: string;
  className?: string;
}) {
  const lines = diff.split("\n");
  // Count adds/removes for the header.
  let adds = 0;
  let dels = 0;
  for (const l of lines) {
    if (l.startsWith("+") && !l.startsWith("+++")) adds++;
    else if (l.startsWith("-") && !l.startsWith("---")) dels++;
  }

  return (
    <div
      className={cn(
        "panel overflow-hidden rounded-lg border border-panel-border bg-panel",
        className,
      )}
    >
      <div className="flex items-center justify-between border-b border-panel-border px-3 py-2 font-mono text-xs text-panel-faint">
        <span>unified diff</span>
        <span>
          <span className="text-diff-add">+{adds}</span>{" "}
          <span className="text-diff-del">-{dels}</span>
        </span>
      </div>
      <pre className="max-h-128 overflow-auto text-xs leading-snug font-mono">
        {lines.map((line, i) => (
          <div
            key={i}
            className={cn("px-3 whitespace-pre", classFor(line))}
          >
            {line || " "}
          </div>
        ))}
      </pre>
    </div>
  );
}
