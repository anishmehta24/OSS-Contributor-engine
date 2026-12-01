import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonLinkVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors duration-200 ease-in-out",
  {
    variants: {
      variant: {
        /** The main action: a dark plate in light mode, light in dark mode. */
        primary: "bg-primary text-primary-foreground hover:bg-primary/85",
        outline: "border border-border text-foreground hover:bg-muted",
      },
      size: {
        md: "h-9 px-3.5",
        lg: "h-10 px-5",
      },
      /** Full width on phones, natural width from `sm` up. */
      block: {
        true: "w-full sm:w-auto",
        false: "",
      },
    },
    defaultVariants: { variant: "primary", size: "lg", block: false },
  },
);

type ButtonLinkProps = VariantProps<typeof buttonLinkVariants> & {
  href: string;
  /** Opens in a new tab, for links that leave the site. */
  external?: boolean;
  className?: string;
  children: React.ReactNode;
};

/** A link styled as a button, for calls to action. */
export function ButtonLink({
  href,
  external = false,
  variant,
  size,
  block,
  className,
  children,
}: ButtonLinkProps) {
  const classes = cn(buttonLinkVariants({ variant, size, block }), className);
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
