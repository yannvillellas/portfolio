/**
 * Every colour the site uses. `globals.css` reads these through --brand-*
 * variables, and the OG cards import them directly.
 *
 * Changing a colour here does not update `src/app/icon.svg`, `favicon.ico`
 * or `apple-icon.png`: a favicon is rendered outside the page, so it cannot
 * read a token. Repaint those three files by hand when the palette moves.
 */
const light = {
  paper: "#efede8",
  ink: "#14120e",
  mute: "#6b665c",
  line: "#d9d5cc",
  panel: "#e5e2db",
  chrome: "#565247",
  control: "#8a8478",
  muteOnPanel: "#625d53",
  signal: "#335d3c",
  onAccent: "#ffffff",
  accent: "#5b21b6",
};

const dark = {
  paper: "#131211",
  ink: "#edebe6",
  mute: "#9a968e",
  line: "#2e2c29",
  panel: "#1f1d1b",
  chrome: "#b5b1a8",
  control: "#6e6a62",
  muteOnPanel: "#9a968e",
  signal: "#8ab091",
  onAccent: "#131211",
  accent: "#c4b5fd",
};

export const brand = light;

export const brandDark = dark;
