import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const pillLinkVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium transition-[color,background-color,border-color,opacity] duration-200 ease-in-out",
  {
    variants: {
      variant: {
        /** High-contrast: white on dark, black on light. The main action. */
        solid: "bg-foreground text-background hover:opacity-85",
        primary: "bg-primary text-primary-foreground shadow-glow hover:bg-primary/90",
        outline:
          "border border-border bg-background/60 backdrop-blur hover:border-primary/50 hover:bg-primary/10",
      },
      size: {
        md: "h-9 px-4 text-sm",
        lg: "h-11 px-6 text-sm",
      },
      /** Full width on phones, natural width from `sm` up. */
      block: {
        true: "w-full sm:w-auto",
        false: "",
      },
    },
    defaultVariants: { variant: "solid", size: "lg", block: false },
  },
);

type PillLinkProps = VariantProps<typeof pillLinkVariants> & {
  href: string;
  /** Opens in a new tab, for links that leave the site. */
  external?: boolean;
  className?: string;
  children: React.ReactNode;
};

/** A rounded call-to-action link. */
export function PillLink({
  href,
  external = false,
  variant,
  size,
  block,
  className,
  children,
}: PillLinkProps) {
  const classes = cn(pillLinkVariants({ variant, size, block }), className);
  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={classes}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
  );
}
