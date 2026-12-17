import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export interface KeySlot {
  label: string;
  width: number;
}

const KEY_UNIT = 0.55;
const KEY_GAP = 0.045;
export const KEY_DEPTH = KEY_UNIT - KEY_GAP;
export const KEY_HEIGHT = 0.25;

const LABELS = [
  ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""),
  ..."0123456789".split(""),
  ..."~!@#$%^&*()_+{}|:\"<>?-=\\[];',./`".split(""),
  "esc",
  "tab",
  "caps lock",
  "shift",
  "ctrl",
  "alt",
  "super",
  "enter",
  "backspace",
  "",
];

const UNITS: Record<string, number> = {
  tab: 1.5,
  "caps lock": 1.75,
  shift: 2,
  ctrl: 1.25,
  alt: 1.25,
  super: 1.25,
  enter: 2,
  backspace: 2,
  "": 4,
};

const ACTIONS = new Set([
  "esc",
  "tab",
  "caps lock",
  "shift",
  "ctrl",
  "alt",
  "super",
  "enter",
  "backspace",
]);

const MIN_ACTIONS = 4; // guaranteed action keys per batch

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function pickKeys(count: number): KeySlot[] {
  const actions = shuffle(LABELS.filter((label) => ACTIONS.has(label)));
  const others = shuffle(LABELS.filter((label) => !ACTIONS.has(label)));

  const chosen = actions.slice(0, Math.min(MIN_ACTIONS, actions.length));
  const pool = shuffle([...actions.slice(chosen.length), ...others]);

  return shuffle([...chosen, ...pool.slice(0, count - chosen.length)]).map(
    (label) => ({ label, width: (UNITS[label] ?? 1) * KEY_UNIT - KEY_GAP }),
  );
}

export const keyRadius = Math.min(0.055, KEY_HEIGHT * 0.28, KEY_DEPTH * 0.3);

export function keycapGeometry(width: number) {
  const geometry = new RoundedBoxGeometry(
    width,
    KEY_HEIGHT,
    KEY_DEPTH,
    4,
    keyRadius,
  );
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i += 1) {
    const t = THREE.MathUtils.clamp(position.getY(i) / KEY_HEIGHT + 0.5, 0, 1);
    const taper = 1 - 0.16 * t;
    const x = position.getX(i) * taper;
    const z = position.getZ(i) * taper;
    const rr = (x / (width * 0.5)) ** 2 + (z / (KEY_DEPTH * 0.5)) ** 2;
    const dish = 0.014 * Math.max(0, 1 - rr) * Math.min(1, (t - 0.7) / 0.3);
    position.setXYZ(i, x, position.getY(i) - (t > 0.7 ? dish : 0), z);
  }
  geometry.computeVertexNormals();
  return geometry;
}
