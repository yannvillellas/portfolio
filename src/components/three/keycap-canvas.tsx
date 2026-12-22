"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  BallCollider,
  Physics,
  RigidBody,
  RoundCuboidCollider,
} from "@react-three/rapier";
import type { RapierRigidBody } from "@react-three/rapier";
import * as THREE from "three";
import {
  KEY_DEPTH,
  KEY_HEIGHT,
  keycapGeometry,
  keyRadius,
  type KeySlot,
} from "./keycap-layout";

const PULL = 2.7; // spring strength towards the resting point, per second
const FOLLOW = 1.6; // how fast the resting point adopts the key's position
const WANDER = 0.22; // float amplitude of the resting point, world units
const RETURN_DWELL = 0.55; // how fast the goal climbs back up once replanted
const MARGIN = 0.34; // inset that keeps a key fully on screen
const PX_PER_UNIT = 140; // screen scale, whatever the page height
const OUTSIDE_PULL = 66; // spring pushing a key back in through a side edge
const FACE_PULL = 0.06; // share of the remaining angle corrected per second
const FACE_LEAN = THREE.MathUtils.degToRad(62); // lean either side of the camera
const FACE_SPIN = 1.4; // spread of the in-plane spin, in radians
const X_AXIS = new THREE.Vector3(1, 0, 0);
const Y_AXIS = new THREE.Vector3(0, 1, 0);

const ZONE_SELECTORS = ["[data-hero-copy]", "header a"];
const ZONE_PAD = 0.35; // world units of breathing room around a zone
const ZONE_PUSH = 11; // strength of the nudge, kept barely visible
const FALL_TIME_MIN = 0.05; // shortest fall, seconds
const FALL_TIME_MAX = 3; // longest fall, seconds
const FALL_GRAVITY = 12; // downward pull during the fall, world units/s²
const FALL_SPEED_MIN = 4; // slowest downward speed at spawn, world units/s
const FALL_SPEED_MAX = 14; // fastest downward speed at spawn, world units/s
const SIDE_SPEED = 0.6; // sideways share of the launch speed
const LEGEND_SCALE = 448; // legend texture pixels per world unit

export interface KeycapCanvasProps {
  slots: KeySlot[];
}

function seeded(seed: number) {
  let state = (seed * 0x9e3779b9) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function restingOrientation(index: number) {
  const random = seeded(0x2545f491 + index);
  const tilt = Math.PI / 2 + (random() * 2 - 1) * FACE_LEAN;
  const spin = (random() * 2 - 1) * FACE_SPIN;
  const quaternion = new THREE.Quaternion()
    .setFromAxisAngle(X_AXIS, tilt)
    .multiply(new THREE.Quaternion().setFromAxisAngle(Y_AXIS, spin));
  return { tilt, spin, quaternion };
}

function homesOf(count: number, width: number, height: number) {
  const random = seeded(0x5bf03635);
  const columns = Math.ceil(Math.sqrt(count * (width / height)));
  const rows = Math.ceil(count / columns);
  const cellW = width / columns;
  const cellH = height / rows;

  const perRow = Array.from(
    { length: rows },
    (_, row) => Math.floor(count / rows) + (row < count % rows ? 1 : 0),
  );

  const homes: THREE.Vector3[] = [];
  perRow.forEach((n, row) => {
    const slots = Array.from({ length: columns }, (_, i) => i);
    for (let i = slots.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    for (const column of slots.slice(0, n)) {
      homes.push(
        new THREE.Vector3(
          -width / 2 + (column + 0.5 + (random() - 0.5) * 0.7) * cellW,
          -height / 2 + (row + 0.5 + (random() - 0.5) * 0.7) * cellH,
          (random() - 0.5) * 0.8,
        ),
      );
    }
  });
  return homes;
}

const token = (name: string, fallback: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() ||
  fallback;

const INK = "--color-ink";
const PANEL = "--color-panel";

const bodyMaterial = new THREE.MeshStandardMaterial({
  color: token(PANEL, "#e8e8e9"),
  roughness: 0.6,
  metalness: 0.1,
});

function paint(canvas: HTMLCanvasElement, label: string) {
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!label) return;
  const single = label.length === 1;
  const size = single
    ? 0.62 * Math.min(canvas.width, canvas.height)
    : 0.095 * LEGEND_SCALE;
  ctx.fillStyle = token(INK, "#171717");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${single ? 600 : 500} ${size}px ${getComputedStyle(document.body).fontFamily}`;
  ctx.fillText(label, canvas.width / 2, canvas.height * 0.54);
}

function useThemeVersion() {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const observer = new MutationObserver(() => setVersion((v) => v + 1));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);
  return version;
}

function Key({
  slot,
  index,
  home,
  phase,
  themeVersion,
  bound,
  offsetY,
  zones,
}: {
  slot: KeySlot;
  index: number;
  home: THREE.Vector3;
  phase: number;
  themeVersion: number;
  bound: { x: number; y: number };
  offsetY: number;
  zones: Zone[];
}) {
  const launch = useMemo(() => {
    const random = seeded(0x7f4a7c15 + index);
    const speed = FALL_SPEED_MIN + random() * (FALL_SPEED_MAX - FALL_SPEED_MIN);
    return {
      time: FALL_TIME_MIN + random() * (FALL_TIME_MAX - FALL_TIME_MIN),
      speed,
      side: (random() < 0.5 ? -1 : 1) * speed * SIDE_SPEED,
    };
  }, [index]);
  const { time: fallTime, speed: fallSpeed, side: sideSpeed } = launch;
  const api = useRef<RapierRigidBody>(null);
  const fall = useRef(fallTime);
  const force = useRef(new THREE.Vector3());
  const geometry = useMemo(() => keycapGeometry(slot.width), [slot.width]);
  const face = useMemo(() => restingOrientation(index), [index]);
  const resting = useRef(new THREE.Vector2(home.x, home.y));
  const orientation = useRef(new THREE.Quaternion());

  const legend = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(64, Math.round(slot.width * 0.9 * LEGEND_SCALE));
    canvas.height = Math.max(64, Math.round(KEY_DEPTH * 0.82 * LEGEND_SCALE));
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return { canvas, texture };
  }, [slot.width]);

  const plane = useMemo(
    () => new THREE.PlaneGeometry(slot.width * 0.9, KEY_DEPTH * 0.82),
    [slot.width],
  );

  /* eslint-disable react-hooks/immutability */
  useEffect(() => {
    paint(legend.canvas, slot.label);
    legend.texture.needsUpdate = true;
  }, [legend, slot.label, themeVersion]);
  /* eslint-enable react-hooks/immutability */
  useEffect(
    () => () => {
      geometry.dispose();
      legend.texture.dispose();
      plane.dispose();
    },
    [geometry, legend, plane],
  );

  useFrame(({ clock }, delta) => {
    const body = api.current;
    if (!body) return;
    const step = Math.min(delta, 1 / 30);
    const p = body.translation();
    const t = clock.elapsedTime;
    const rest = resting.current;

    if (fall.current === fallTime) {
      body.setLinvel({ x: sideSpeed, y: -fallSpeed, z: 0 }, true);
    }
    if (fall.current > 0 && p.y <= rest.y + offsetY) fall.current = 0;
    const falling = fall.current > 0;

    const halfW = bound.x;
    const halfH = bound.y;

    if (falling) {
      rest.x = THREE.MathUtils.clamp(rest.x, -halfW + MARGIN, halfW - MARGIN);
    } else {
      const adopt = Math.min(1, FOLLOW * step);
      rest.x = THREE.MathUtils.clamp(
        rest.x + (p.x - rest.x) * adopt,
        -halfW + MARGIN,
        halfW - MARGIN,
      );
      rest.y += (p.y - offsetY - rest.y) * adopt;
    }

    const below = !falling && p.y - offsetY < -halfH - MARGIN;
    if (below) {
      rest.y = THREE.MathUtils.lerp(
        rest.y,
        halfH * 0.35 * (0.5 + 0.5 * Math.sin(t * 0.7 + phase)),
        1 - Math.exp(-RETURN_DWELL * step),
      );
    } else {
      rest.y = THREE.MathUtils.clamp(rest.y, -halfH + MARGIN, halfH - MARGIN);
    }

    fall.current = Math.max(0, fall.current - step);
    const share = Math.min(1, fall.current / fallTime);
    const pull = PULL * (1 - share);
    const gravity = FALL_GRAVITY * share;

    const ax = rest.x + Math.sin(t * 0.33 + phase) * WANDER;
    const ay = rest.y + Math.sin(t * 0.27 + phase * 1.6) * WANDER + offsetY;

    let fx = pull * (ax - p.x);
    let fy = pull * (ay - p.y) - gravity;

    const overX = Math.abs(p.x) - halfW;
    if (overX > 0) fx -= Math.sign(p.x) * overX * OUTSIDE_PULL;

    for (const zone of zones) {
      const cx = (zone.x0 + zone.x1) / 2;
      const cy = (zone.y0 + zone.y1) / 2;
      const dx = (zone.x1 - zone.x0) / 2 + ZONE_PAD - Math.abs(p.x - cx);
      const dy = (zone.y1 - zone.y0) / 2 + ZONE_PAD - Math.abs(p.y - cy);
      if (dx <= 0 || dy <= 0) continue;
      if (dx < dy) fx += Math.sign(p.x - cx) * dx * ZONE_PUSH;
      else fy += Math.sign(p.y - cy) * dy * ZONE_PUSH;
    }

    body.applyImpulse(
      force.current
        .set(fx, fy, pull * (0 - p.z))
        .multiplyScalar(body.mass() * step),
      true,
    );

    const q = body.rotation();
    orientation.current.set(q.x, q.y, q.z, q.w);
    orientation.current.slerp(face.quaternion, 1 - Math.exp(-FACE_PULL * step));
    body.setRotation(orientation.current, true);
  });

  return (
    <RigidBody
      ref={api}
      position={[home.x, offsetY + bound.y, home.z]}
      rotation={[face.tilt, face.spin, 0]}
      linearDamping={4}
      angularDamping={1}
      friction={0.1}
      colliders={false}
      ccd
    >
      <RoundCuboidCollider
        args={[
          slot.width / 2 - keyRadius,
          KEY_HEIGHT / 2 - keyRadius,
          KEY_DEPTH / 2 - keyRadius,
          keyRadius,
        ]}
      />
      <mesh geometry={geometry}>
        <primitive object={bodyMaterial} attach="material" />
      </mesh>
      <mesh
        geometry={plane}
        position={[0, KEY_HEIGHT / 2 + 0.002, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <meshBasicMaterial
          map={legend.texture}
          transparent
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </RigidBody>
  );
}

function Cursor() {
  const { size } = useThree();
  const api = useRef<RapierRigidBody>(null);
  const at = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      at.current = { x: event.clientX, y: event.clientY };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame(() => {
    const body = api.current;
    if (!body) return;
    const pointer = at.current;
    const pageHeight = size.height / PX_PER_UNIT;
    body.setNextKinematicTranslation({
      x: (pointer.x - window.innerWidth / 2) / PX_PER_UNIT,
      y: pageHeight / 2 - (pointer.y + window.scrollY) / PX_PER_UNIT,
      z: 0,
    });
  });

  return (
    <RigidBody ref={api} type="kinematicPosition" colliders={false}>
      <BallCollider args={[0.55]} />
    </RigidBody>
  );
}

function PageCamera() {
  const { camera, size } = useThree();
  /* eslint-disable react-hooks/immutability */
  useLayoutEffect(() => {
    const perspective = camera as THREE.PerspectiveCamera;
    const visibleHeight = size.height / PX_PER_UNIT;
    perspective.position.z =
      visibleHeight /
      (2 * Math.tan(THREE.MathUtils.degToRad(perspective.fov / 2)));
    perspective.far = perspective.position.z * 2;
    perspective.updateProjectionMatrix();
  }, [camera, size.height]);
  /* eslint-enable react-hooks/immutability */
  return null;
}

type Zone = { x0: number; x1: number; y0: number; y1: number };

function measureZones(offsetY: number): Zone[] {
  const toWorld = (px: number) => px / PX_PER_UNIT;
  const centreX = window.innerWidth / 2;
  const centreY = window.innerHeight / 2;
  const zones: Zone[] = [];
  for (const selector of ZONE_SELECTORS) {
    for (const element of document.querySelectorAll(selector)) {
      const r = element.getBoundingClientRect();
      const top = r.top + window.scrollY;
      const bottom = r.bottom + window.scrollY;
      const x0 = toWorld(r.left - centreX);
      const x1 = toWorld(r.right - centreX);
      const y1 = offsetY + toWorld(centreY - top);
      const y0 = offsetY + toWorld(centreY - bottom);
      zones.push({ x0, x1, y0, y1 });
    }
  }
  return zones;
}

function Keys({
  slots,
  themeVersion,
}: {
  slots: KeySlot[];
  themeVersion: number;
}) {
  const { size } = useThree();

  const screenHeight = window.innerHeight / PX_PER_UNIT;
  const screenWidth = window.innerWidth / PX_PER_UNIT;

  const [homes] = useState(() =>
    homesOf(slots.length, screenWidth, screenHeight),
  );
  const [offsetY] = useState(
    () => size.height / PX_PER_UNIT / 2 - screenHeight / 2,
  );

  const [bound] = useState(() => ({
    x: screenWidth / 2,
    y: screenHeight / 2,
  }));

  const [zones, setZones] = useState<Zone[]>([]);
  useEffect(() => {
    const measure = () => setZones(measureZones(offsetY));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [offsetY]);

  return (
    <>
      {slots.map((slot, index) => (
        <Key
          key={`${slot.label}-${index}`}
          slot={slot}
          index={index}
          home={homes[index]}
          phase={index * 2.39996}
          themeVersion={themeVersion}
          bound={bound}
          offsetY={offsetY}
          zones={zones}
        />
      ))}
    </>
  );
}

export default function KeycapCanvas({ slots }: KeycapCanvasProps) {
  const themeVersion = useThemeVersion();

  useEffect(() => {
    bodyMaterial.color.set(token(PANEL, "#e8e8e9"));
  }, [themeVersion]);

  return (
    <Canvas
      dpr={[1, 1.25]}
      gl={{ antialias: true, alpha: true }}
      camera={{ position: [0, 0, 12], fov: 30, near: 0.1, far: 100 }}
      style={{ pointerEvents: "none" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.domElement.style.pointerEvents = "none";
      }}
    >
      <ambientLight intensity={1.6} />
      <directionalLight position={[-3, 8, 5]} intensity={2} />
      <directionalLight position={[4, 3, -3]} intensity={0.6} />
      <PageCamera />
      <Physics gravity={[0, 0, 0]} numSolverIterations={8}>
        <Cursor />
        <Keys slots={slots} themeVersion={themeVersion} />
      </Physics>
    </Canvas>
  );
}
