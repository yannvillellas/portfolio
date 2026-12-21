import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";

type ButtonLinkVariant = "solid" | "ghost";

interface ButtonLinkProps {
  href: string;
  children: ReactNode;
  variant?: ButtonLinkVariant;
  newTab?: boolean;
  /** Spoken after the label, so opening a new tab is announced before the click. */
  newTabLabel?: string;
}

const VARIANT: Record<ButtonLinkVariant, string> = {
  solid: "bg-accent text-on-accent",
  ghost: "text-ink ring-1 ring-inset ring-control hover:ring-ink",
};

const EXTERNAL = /^(https?:|mailto:)|\.(pdf|zip|png|jpe?g|webp|svg|txt)$/i;

export default function ButtonLink({
  href,
  children,
  variant = "solid",
  newTab = false,
  newTabLabel,
}: ButtonLinkProps) {
  const classes = [
    "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg px-5 text-sm font-medium whitespace-nowrap no-underline transition-colors",
    VARIANT[variant],
  ].join(" ");

  if (EXTERNAL.test(href)) {
    return (
      <a
        href={href}
        {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className={classes}
      >
        {children}
        {newTab && newTabLabel && (
          <>
            <span className="sr-only">{`, ${newTabLabel}`}</span>
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M7 17 17 7" />
              <path d="M9 7h8v8" />
            </svg>
          </>
        )}
      </a>
    );
  }

  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
  );
}
