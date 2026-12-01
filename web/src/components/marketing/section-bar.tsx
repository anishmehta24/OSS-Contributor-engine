import { cn } from "@/lib/utils";

/**
 * The ruled strip that opens a landing-page section: its name on the left,
 * its number on the right, hairlines above and below.
 */
export function SectionBar({
  index,
  label,
  as: Tag = "h2",
  className,
}: {
  index: string;
  label: string;
  as?: "h2" | "h3";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 border-y border-border px-5 py-2.5 sm:px-8",
        className,
      )}
    >
      <Tag className="eyebrow">{label}</Tag>
      <span aria-hidden="true" className="eyebrow tabular-nums">
        {index}
      </span>
    </div>
  );
}
