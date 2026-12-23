/**
 * Every colour the site uses. `globals.css` reads these through --brand-*
 * variables, and the OG cards import them directly.
 *
 * Changing a colour here does not update `src/app/icon.svg`, `favicon.ico`
 * or `apple-icon.png`: a favicon is rendered outside the page, so it cannot
 * read a token. Repaint those three files by hand when the palette moves.
 */
export const brand = {
  paper: "#efede8",
  ink: "#14120e",
  mute: "#6b665c",
  line: "#d9d5cc",
  panel: "#e5e2db",
  purple: "#5b21b6",
  lilac: "#c4b5fd",
  onAccent: "#ffffff",
  chrome: "#565247",
  control: "#8a8478",
  muteOnPanel: "#625d53",
  signal: "#335d3c",
  accent: "#5b21b6",
} as const;

export const brandDark = {
  paper: "#131211",
  ink: "#edebe6",
  mute: "#9a968e",
  line: "#2e2c29",
  panel: "#1f1d1b",
  onAccent: "#131211",
  chrome: "#b5b1a8",
  control: "#6e6a62",
  muteOnPanel: "#9a968e",
  signal: "#8ab091",
  accent: "#c4b5fd",
} as const;
