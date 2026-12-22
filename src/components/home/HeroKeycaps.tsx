"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { usePathname } from "@/i18n/navigation";
import { pickKeys } from "@/components/three/keycap-layout";

const DESKTOP_KEYS = 28;
const MOBILE_KEYS = 12;

const KeycapCanvas = dynamic(() => import("@/components/three/keycap-canvas"), {
  ssr: false,
  loading: () => null,
});

let cachedSupport: boolean | null = null;

function supportsWebgl(): boolean {
  if (cachedSupport !== null) return cachedSupport;
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
  cachedSupport = Boolean(context);
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return cachedSupport;
}

export default function HeroKeycaps() {
  const pathname = usePathname();
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [slots] = useState(() =>
    pickKeys(
      typeof window === "undefined" ||
        window.matchMedia("(min-width: 768px)").matches
        ? DESKTOP_KEYS
        : MOBILE_KEYS,
    ),
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- WebGL support is browser-only
    setWebgl(supportsWebgl());
  }, []);

  if (webgl !== true || pathname !== "/") return null;

  return (
    <div
      aria-hidden="true"
      className="entrance entrance-fade entrance-decors pointer-events-none absolute inset-x-0 top-0 -z-10 h-full"
    >
      <KeycapCanvas slots={slots} />
    </div>
  );
}
