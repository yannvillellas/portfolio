import type { ReactNode } from "react";

interface AboutRowProps {
  label: string;
  children: ReactNode;
}

export default function AboutRow({ label, children }: AboutRowProps) {
  return (
    <div className="flex flex-col gap-1 border-b border-line py-4 sm:flex-row sm:gap-6">
      <p className="shrink-0 text-sm text-mut sm:w-50">{label}</p>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
