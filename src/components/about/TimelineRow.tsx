import type { ReactNode } from "react";
import Emphasis from "@/components/ui/Emphasis";
import AboutRow from "./AboutRow";

interface TimelineRowProps {
  period: string;
  title: string;
  subtitle: string;
  summary?: string;
  highlights?: string[];
}

function emphasis(text: string): ReactNode[] {
  return text
    .split("**")
    .map((part, index) =>
      index % 2 === 1 ? (
        <Emphasis key={`${part}-${index}`}>{part}</Emphasis>
      ) : (
        part
      ),
    );
}

export default function TimelineRow({
  period,
  title,
  subtitle,
  summary,
  highlights,
}: TimelineRowProps) {
  return (
    <AboutRow label={period}>
      <p className="text-ink">{title}</p>
      <p className="mt-0.5 text-sm text-mut">{subtitle}</p>
      {summary && (
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-mut">
          {emphasis(summary)}
        </p>
      )}
      {highlights && (
        <ul className="mt-2 flex max-w-prose list-disc flex-col gap-1.5 pl-4 text-sm leading-relaxed text-mut marker:text-control">
          {highlights.map((highlight) => (
            <li key={highlight}>{emphasis(highlight)}</li>
          ))}
        </ul>
      )}
    </AboutRow>
  );
}
