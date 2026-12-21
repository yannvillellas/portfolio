import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";

type ButtonLinkVariant = "solid" | "ghost";

interface ButtonLinkProps {
  href: string;
  children: ReactNode;
  variant?: ButtonLinkVariant;
  newTab?: boolean;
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
}: ButtonLinkProps) {
  const classes = [
    "inline-flex h-10 items-center justify-center rounded-lg px-5 text-sm font-medium whitespace-nowrap no-underline transition-colors",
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
      </a>
    );
  }

  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
  );
}
