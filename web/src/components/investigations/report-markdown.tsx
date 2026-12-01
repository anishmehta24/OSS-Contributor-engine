import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

/**
 * Renders a markdown string inside a Tailwind-typography `prose` container.
 * GFM enabled (tables, task lists, strikethrough, autolinks). Long links
 * and paths wrap so a phone never scrolls sideways. With `paper`
 * it sits on a printed ticket, which is light in both themes, so it keeps
 * the dark-on-light colors and never inverts.
 */
export function ReportMarkdown({ markdown, paper = false }: { markdown: string; paper?: boolean }) {
  return (
    <div
      className={cn(
        "prose prose-sm max-w-none wrap-anywhere prose-headings:font-semibold prose-code:before:content-none prose-code:after:content-none",
        paper
          ? "prose-headings:text-paper-foreground prose-p:text-paper-foreground prose-li:text-paper-foreground prose-a:text-paper-accent"
          : "dark:prose-invert prose-pre:border prose-pre:border-border/60 prose-pre:bg-muted/50",
      )}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
    </div>
  );
}
