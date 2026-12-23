import { brand, brandDark } from "./brand";

function declarations(tokens: Record<string, string>) {
  return Object.entries(tokens)
    .map(([name, value]) => {
      const variable = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
      return `--brand-${variable}:${value}`;
    })
    .join(";");
}

export const brandTokensCss = `:root{${declarations(brand)}}[data-theme="dark"]{${declarations(brandDark)}}`;
