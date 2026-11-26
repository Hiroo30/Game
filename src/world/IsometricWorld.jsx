import React, { useEffect, useRef } from 'react';
import { Application, Container, Graphics, Matrix, Rectangle, Sprite, Text, Texture, TextStyle } from 'pixi.js';
import {
  CAMERA_TARGETS,
  FLOOR_BUILD_CONFIG,
  LAKE_COTTAGES,
  LOT_BUSINESS_MAP,
  PULAU_WISATA_PROJECTS,
  ROOF_COLORS,
  ROOF_SHAPES,
  shorelineGy,
  SIGNBOARDS,
  STAIR_STYLES,
  WALL_PAINT_MAP,
  WARUNG_TIERS,
  WORLD_GRID_SPEC,
} from '../game/data.js';
import {
  computeRoomTier,
  computeTenantHappiness,
  formatShortRp,
  gameStore,
  useGameStore,
} from '../game/store.js';

const STAIR_STYLE_MAP = Object.fromEntries(STAIR_STYLES.map((item) => [item.id, item]));
const ROOF_COLOR_MAP = Object.fromEntries(ROOF_COLORS.map((item) => [item.id, item]));
const ROOF_SHAPE_MAP = Object.fromEntries(ROOF_SHAPES.map((item) => [item.id, item]));
const SIGNBOARD_MAP = Object.fromEntries(SIGNBOARDS.map((item) => [item.id, item]));

function cssHexToNum(hexStr, fallback = 0xffffff) {
  if (typeof hexStr === 'number' && Number.isFinite(hexStr)) return hexStr;
  const parsed = parseInt(String(hexStr || '').replace('#', ''), 16);
  return Number.isFinite(parsed) ? parsed : fallback;
}

// ============================================================================
// 1:1 Extracted PapiKos Isometric Constants & Projection Math
// ============================================================================
export const U = { tileW: 64, tileH: 32, wallH: 136, slab: 12 };
export const TILE_W = U.tileW;
export const TILE_H = U.tileH;
export const FLOOR_STRIDE = U.wallH + U.slab; // 148 px per floor
export const ROOM_DIM = { w: 3, d: 5 };
export const CORRIDOR_D = 0.6;
export const STAIR_W = 1.6;
export const LIFT_W = 1.4;
export const KOS_W = 6 * ROOM_DIM.w + LIFT_W; // 19.4 tiles

// +gx goes down-left (-32x, +16y), +gy goes down-right (+32x, +16y), +gz goes up (-1y)
export function N(gx, gy, gz = 0) {
  return {
    x: (gy - gx) * 32,
    y: (gx + gy) * 16 - gz,
  };
}

export const toIso = N;

// Master 1:1 Extracted Palette
const p = {
  catTembok: 0xdff7ea,
  catTembokGelap: 0x9fdcc0,
  catTembokSisi: 0x8fd4b4,
  hijauPagar: 0x1f5c4a,
  kuningPapan: 0xf2c230,
  kuningPucat: 0xfbf0c4,
  merahBata: 0xc8463d,
  genteng: 0xd9573f,
  tinta: 0x1d2a26,
  kertas: 0xffffff,
  kayu: 0xa27b52,
  kayuTerang: 0xc9a77c,
  kayuGelap: 0x7d5c3b,
  lantaiStandar: 0xe8c592,
  lantaiNyaman: 0xdaa56c,
  lantaiPremium: 0xc98a52,
  ubin: 0xe6e3de,
  ubinLorong: 0xd9d3c7,
  aspal: 0x323735,
  trotoar: 0xd8d3c8,
  rumput: 0xaad98a,
  rumputGelap: 0x97cc7e,
  rumputTerang: 0xbbe69f,
  rumputB: 0xbfe294,
  rumputPerempatan: 0x9cd896,
  rumputC: 0xb9e39b,
  rumputDanau: 0x9cd6a6,
  aksenA: 0x1f5c4a,
  aksenB: 0xc56b1c,
  aksenPerempatan: 0x6d4a93,
  aksenC: 0xc8463d,
  aksenDanau: 0x1c6fb0,
  ubinPerempatan: 0xe3ded3,
  ubinC: 0xe8e0d5,
  rukoDinding: 0xf1e9e0,
  rukoPintu: 0xb9c5c8,
  rukoPintuGaris: 0x8a979c,
  rukoLis: 0x2f7d7a,
  papanBerlian: 0x1d5f9f,
  posRondaAtap: 0x2f6e58,
  ayunan: 0x3d87b1,
  kacaToko: 0x9fc6d4,
  ilalang: 0x7fa65a,
  ilalangUjung: 0x8a5836,
  teratai: 0x5fa95a,
  dekGelap: 0xa27b52,
  masjidKubah: 0x2e7a63,
  bangunanTua: 0xa39a8c,
  bekasKos: 0x9a968c,
  slab: 0xfbf8f1,
  slabSisi: 0xe3dccd,
  tanah: 0xb9946a,
  beton: 0xcfcac0,
  betonGaris: 0xf4f1ea,
  dek: 0xb68b5a,
  toren: 0x2f6fb5,
  kunci: 0x6b7470,
  dindingStandar: 0xe4f8ee,
  dindingNyaman: 0xfff2d4,
  dindingPremium: 0xffe4dc,
  fasadTerkunci: 0xc9f0dc,
  air: 0x7cc4e4,
  airDalam: 0x62b0d6,
  airTepi: 0x9bd6ec,
  airTerang: 0xbfe6f5,
  pasir: 0xe8d9b0,
  pasirBasah: 0xd9c592,
  langitSiang: 0xbfe7fb,
  langitMalam: 0x1c2a3a,
  kunciTanah: 0x7a8878,
  kunciDinding: 0x464f54,
  tamanRumput: 0xb6e38f,
  tamanJalan: 0xe6dcd0,
  lapangan: 0x4f9a6a,
  lapanganTepi: 0xc98a5e,
  rumahC: [0xe7ddcc, 0xd6e1e8, 0xeacfd8, 0xd9e0e6, 0xe9e2d0, 0xcbdad2, 0xf2d8b6, 0xc9dcd7],
  atapC: [0xd9573f, 0x3f6f9e, 0x4f8a4c, 0x8a8f94, 0xe08a5e, 0x7a4f3a, 0x2f7d7a],
};

// Deterministic hash fe(s) in [0, 1) matching PapiKos procedural neighborhood generation
function fe(s) {
  const t = Math.sin(s * 127.1 + 311.7) * 43758.5453;
  return t - Math.floor(t);
}

function clampVal(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function mulColor(hex, factor) {
  const r = clampVal(Math.round(((hex >> 16) & 0xff) * factor), 0, 255);
  const g = clampVal(Math.round(((hex >> 8) & 0xff) * factor), 0, 255);
  const b = clampVal(Math.round((hex & 0xff) * factor), 0, 255);
  return (r << 16) | (g << 8) | b;
}

function mixColor(hexA, hexB, t) {
  const rA = (hexA >> 16) & 0xff;
  const gA = (hexA >> 8) & 0xff;
  const bA = hexA & 0xff;
  const rB = (hexB >> 16) & 0xff;
  const gB = (hexB >> 8) & 0xff;
  const bB = hexB & 0xff;
  const r = Math.round(rA + (rB - rA) * t);
  const g = Math.round(gA + (gB - gA) * t);
  const b = Math.round(bA + (bB - bA) * t);
  return (r << 16) | (g << 8) | b;
}

function bounds3D(gx0, gx1, gy0, gy1, gz0, gz1) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const xs = [gx0, gx1];
  const ys = [gy0, gy1];
  const zs = [gz0, gz1];
  for (const x of xs) {
    for (const y of ys) {
      for (const z of zs) {
        const pt = N(x, y, z);
        if (pt.x < minX) minX = pt.x;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.y > maxY) maxY = pt.y;
      }
    }
  }
  return { minX, maxX, minY, maxY, w: maxX - minX, h: maxY - minY };
}

// Full city pan bounds covering Blok C, Perempatan, Kos Utama, Kos Kedua, Tepi Danau, Cottages & Pulau Wisata
const WORLD_BOUNDS = bounds3D(-88, 72, -34, 86, 0, 260);

// Camera clamp Yt(cam, worldBounds, viewW, viewH, margin)
function clampCameraTarget(cam, viewW, viewH, margin = 0.05) {
  cam.targetZoom = clampVal(cam.targetZoom, 0.28, 2.5);
  const z = cam.targetZoom;
  const padX = viewW * margin;
  const padY = viewH * margin;
  const minTx = viewW - padX - WORLD_BOUNDS.maxX * z;
  const maxTx = padX - WORLD_BOUNDS.minX * z;
  const minTy = viewH - padY - WORLD_BOUNDS.maxY * z;
  const maxTy = padY - WORLD_BOUNDS.minY * z;

  if (minTx <= maxTx) {
    cam.targetX = clampVal(cam.targetX, minTx, maxTx);
  } else {
    cam.targetX = (minTx + maxTx) * 0.5;
  }
  if (minTy <= maxTy) {
    cam.targetY = clampVal(cam.targetY, minTy, maxTy);
  } else {
    cam.targetY = (minTy + maxTy) * 0.5;
  }
}

// Re-export pure shoreline curve kt(gx) from data.js (single-source-of-truth)
export { shorelineGy };

// ============================================================================
// 3D Isometric Drawing Primitives (S, T, Ie, Roofs, Trees, Lamps, Padlocks)
// ============================================================================
function S(g, pts3D, color, alpha = 1, stroke = true, strokeColor = p.tinta, strokeAlpha = 0.35, strokeWidth = 1.05) {
  const flat = [];
  for (const pt of pts3D) {
    const iso = N(pt[0], pt[1], pt[2] || 0);
    flat.push(iso.x, iso.y);
  }
  g.poly(flat).fill({ color, alpha });
  if (stroke) {
    g.poly(flat).stroke({ width: strokeWidth, color: strokeColor, alpha: strokeAlpha * alpha });
  }
}

function T(g, gx, gy, gz, w, d, h, color, opts = {}) {
  const {
    alpha = 1,
    stroke = true,
    topColor = color,
    rightColor = mulColor(color, 0.82),
    leftColor = mulColor(color, 0.68),
    strokeAlpha = 0.35,
  } = opts;

  // Front-right face (gy + d)
  S(
    g,
    [
      [gx, gy + d, gz],
      [gx + w, gy + d, gz],
      [gx + w, gy + d, gz + h],
      [gx, gy + d, gz + h],
    ],
    rightColor,
    alpha,
    stroke,
    p.tinta,
    strokeAlpha
  );
  // Front-left face (gx + w)
  S(
    g,
    [
      [gx + w, gy, gz],
      [gx + w, gy + d, gz],
      [gx + w, gy + d, gz + h],
      [gx + w, gy, gz + h],
    ],
    leftColor,
    alpha,
    stroke,
    p.tinta,
    strokeAlpha
  );
  // Top face (gz + h)
  S(
    g,
    [
      [gx, gy, gz + h],
      [gx + w, gy, gz + h],
      [gx + w, gy + d, gz + h],
      [gx, gy + d, gz + h],
    ],
    topColor,
    alpha,
    stroke,
    p.tinta,
    strokeAlpha
  );
}

// Soft drop shadow polygon Ie
function Ie(g, gx, gy, w, d, off = 0.28, z = 0.05) {
  S(
    g,
    [
      [gx - 0.05, gy + 0.05, z],
      [gx + w + off * 0.4, gy + 0.05, z],
      [gx + w + off, gy + d + off, z],
      [gx - 0.05, gy + d + off, z],
    ],
    p.tinta,
    0.16,
    false
  );
}

function drawPitchedHouse(g, gx, gy, w, d, floors, wallCol, roofCol, isNight, seed = 0) {
  const h = floors * 54;
  Ie(g, gx, gy, w, d, 0.32, 0.1);
  T(g, gx, gy, 0, w, d, h, wallCol);

  // Windows on front-right (+gy) and front-left (+gx) walls
  const winGlow = isNight && (seed % 3 !== 0) ? 0xf6d86a : 0x5c737c;
  for (let fl = 0; fl < floors; fl += 1) {
    const wz = fl * 54 + 18;
    const colsY = Math.max(1, Math.floor(w / 1.7));
    for (let i = 0; i < colsY; i += 1) {
      const wx0 = gx + 0.45 + i * ((w - 0.9) / Math.max(1, colsY));
      S(
        g,
        [
          [wx0, gy + d + 0.02, wz],
          [wx0 + 0.72, gy + d + 0.02, wz],
          [wx0 + 0.72, gy + d + 0.02, wz + 22],
          [wx0, gy + d + 0.02, wz + 22],
        ],
        winGlow,
        0.92,
        true,
        p.kertas,
        0.55,
        0.9
      );
    }
    if (d >= 3.2) {
      S(
        g,
        [
          [gx + w + 0.02, gy + 0.8, wz],
          [gx + w + 0.02, gy + 1.65, wz],
          [gx + w + 0.02, gy + 1.65, wz + 22],
          [gx + w + 0.02, gy + 0.8, wz + 22],
        ],
        winGlow,
        0.9,
        true,
        p.kertas,
        0.5,
        0.9
      );
    }
  }

  // Front door on ground floor
  S(
    g,
    [
      [gx + w * 0.42, gy + d + 0.02, 0],
      [gx + w * 0.42 + 0.75, gy + d + 0.02, 0],
      [gx + w * 0.42 + 0.75, gy + d + 0.02, 34],
      [gx + w * 0.42, gy + d + 0.02, 34],
    ],
    p.kayuGelap,
    1,
    true
  );

  // Gable pitched roof (ridge along gx or gy depending on seed)
  const ov = 0.22;
  const ridgeH = 28;
  if (seed % 2 === 0) {
    // Ridge along gx at gy + d/2: gable triangle on +gx face!
    const midY = gy + d * 0.5;
    // Back slope
    S(
      g,
      [
        [gx - ov, gy - ov, h],
        [gx + w + ov, gy - ov, h],
        [gx + w + ov, midY, h + ridgeH],
        [gx - ov, midY, h + ridgeH],
      ],
      mulColor(roofCol, 0.92),
      1,
      true
    );
    // Gable end wall triangle on +gx
    S(
      g,
      [
        [gx + w, gy, h],
        [gx + w, gy + d, h],
        [gx + w, midY, h + ridgeH - 2],
      ],
      mulColor(wallCol, 0.74),
      1,
      true
    );
    // Front slope (+gy)
    S(
      g,
      [
        [gx - ov, midY, h + ridgeH],
        [gx + w + ov, midY, h + ridgeH],
        [gx + w + ov, gy + d + ov, h],
        [gx - ov, gy + d + ov, h],
      ],
      roofCol,
      1,
      true
    );
  } else {
    // Hip / ridge along gy at gx + w/2
    const midX = gx + w * 0.5;
    S(
      g,
      [
        [gx - ov, gy - ov, h],
        [midX, gy - ov, h + ridgeH],
        [midX, gy + d + ov, h + ridgeH],
        [gx - ov, gy + d + ov, h],
      ],
      roofCol,
      1,
      true
    );
    S(
      g,
      [
        [gx, gy + d, h],
        [gx + w, gy + d, h],
        [midX, gy + d, h + ridgeH - 2],
      ],
      mulColor(wallCol, 0.85),
      1,
      true
    );
    S(
      g,
      [
        [midX, gy - ov, h + ridgeH],
        [gx + w + ov, gy - ov, h],
        [gx + w + ov, gy + d + ov, h],
        [midX, gy + d + ov, h + ridgeH],
      ],
      mulColor(roofCol, 0.8),
      1,
      true
    );
  }
}

// Golden vector padlock on Kawasan Baru locked buildings
function drawPadlock(g, gx, gy, gz, scale = 1) {
  const c = N(gx, gy, gz);
  const s = scale;
  // Shackle arc
  g.beginPath().arc(c.x, c.y - 7 * s, 6.2 * s, Math.PI, 0, false)
    .stroke({ width: 3 * s, color: 0xfef3c7 });
  g.beginPath().arc(c.x, c.y - 7 * s, 6.2 * s, Math.PI, 0, false)
    .stroke({ width: 1.1 * s, color: p.tinta, alpha: 0.7 });
  // Padlock body
  g.roundRect(c.x - 9 * s, c.y - 7 * s, 18 * s, 15 * s, 3.5 * s)
    .fill({ color: p.kuningPapan })
    .stroke({ width: 1.5 * s, color: p.tinta });
  // Keyhole
  g.circle(c.x, c.y - 1 * s, 2.1 * s).fill({ color: p.tinta });
  g.rect(c.x - 1 * s, c.y, 2 * s, 4.2 * s).fill({ color: p.tinta });
}

function drawTree3D(g, gx, gy, kind = 'bulat', scale = 1) {
  const b = N(gx, gy, 0);
  g.ellipse(b.x + 2, b.y + 2, 14 * scale, 7 * scale).fill({ color: p.tinta, alpha: 0.18 });

  if (kind === 'palem') {
    // Curved trunk using quadraticCurveTo
    const topX = b.x + 7 * scale;
    const topY = b.y - 42 * scale;
    g.beginPath()
      .moveTo(b.x, b.y)
      .quadraticCurveTo(b.x + 10 * scale, b.y - 20 * scale, topX, topY)
      .stroke({ width: 4.5 * scale, color: p.kayu });
    g.beginPath()
      .moveTo(b.x - 1, b.y)
      .quadraticCurveTo(b.x + 9 * scale, b.y - 20 * scale, topX - 1, topY)
      .stroke({ width: 1.5 * scale, color: p.kayuGelap, alpha: 0.65 });
    // Coconuts
    g.circle(topX - 2, topY + 2, 2.5 * scale).fill({ color: p.kayuGelap });
    g.circle(topX + 2, topY + 3, 2.5 * scale).fill({ color: p.kayuGelap });
    // Curved palm fronds
    const fronds = [
      [-22, -4, -12, -13],
      [22, -3, 13, -12],
      [-18, 9, -10, -2],
      [19, 10, 11, -1],
      [-7, -18, -3, -12],
      [9, -17, 5, -11],
    ];
    for (const [dx, dy, cx, cy] of fronds) {
      g.beginPath()
        .moveTo(topX, topY)
        .quadraticCurveTo(topX + cx * scale, topY + cy * scale, topX + dx * scale, topY + dy * scale)
        .stroke({ width: 3.6 * scale, color: 0x3b8f52 });
      g.beginPath()
        .moveTo(topX, topY)
        .quadraticCurveTo(topX + cx * scale, topY + cy * scale - 1, topX + dx * scale, topY + dy * scale)
        .stroke({ width: 1.6 * scale, color: 0x62be71 });
    }
  } else if (kind === 'cemara') {
    g.rect(b.x - 2.5 * scale, b.y - 16 * scale, 5 * scale, 16 * scale).fill({ color: p.kayuGelap });
    const tiers = [
      [0, -14, 15, 18, 0x2d6e4e],
      [0, -25, 12, 16, 0x36825c],
      [0, -35, 8.5, 14, 0x459c6e],
    ];
    for (const [ox, oy, hw, hh, col] of tiers) {
      g.poly([
        b.x + ox * scale - hw * scale, b.y + oy * scale,
        b.x + ox * scale + hw * scale, b.y + oy * scale,
        b.x + ox * scale, b.y + (oy - hh) * scale,
      ])
        .fill({ color: col })
        .stroke({ width: 1, color: p.tinta, alpha: 0.28 });
    }
  } else {
    // 'bulat' lush tropical shade tree
    g.roundRect(b.x - 3 * scale, b.y - 20 * scale, 6 * scale, 20 * scale, 2).fill({ color: p.kayuGelap });
    g.circle(b.x, b.y - 30 * scale, 15 * scale)
      .fill({ color: 0x3d8e54 })
      .stroke({ width: 1, color: p.tinta, alpha: 0.25 });
    g.circle(b.x - 6 * scale, b.y - 33 * scale, 10 * scale).fill({ color: 0x58b368 });
    g.circle(b.x + 6 * scale, b.y - 28 * scale, 9 * scale).fill({ color: 0x337a47 });
  }
}

function drawBush(g, gx, gy, withFlowers = false) {
  const b = N(gx, gy, 0);
  g.ellipse(b.x, b.y + 1, 9, 4.5).fill({ color: p.tinta, alpha: 0.14 });
  g.circle(b.x - 4, b.y - 4, 6.5).fill({ color: 0x439656 });
  g.circle(b.x + 4, b.y - 4, 6).fill({ color: 0x388249 });
  g.circle(b.x, b.y - 7, 7).fill({ color: 0x57b368 });
  if (withFlowers) {
    g.circle(b.x - 3, b.y - 8, 1.8).fill({ color: 0xf472b6 });
    g.circle(b.x + 3, b.y - 6, 1.8).fill({ color: 0xfacc15 });
    g.circle(b.x, b.y - 4, 1.6).fill({ color: 0xfb7185 });
  }
}

function drawStreetLamp3D(g, gx, gy, armTowardsGy = 1, isNight = false) {
  const b = N(gx, gy, 0);
  const top = N(gx, gy, 80);
  const tip = N(gx, gy + armTowardsGy * 0.48, 78);
  g.ellipse(b.x, b.y + 1, 5, 2.5).fill({ color: p.tinta, alpha: 0.22 });
  g.beginPath().moveTo(b.x, b.y).lineTo(top.x, top.y).stroke({ width: 3.2, color: p.hijauPagar });
  g.beginPath()
    .moveTo(top.x, top.y)
    .quadraticCurveTo((top.x + tip.x) * 0.5, top.y - 5, tip.x, tip.y)
    .stroke({ width: 2.5, color: p.hijauPagar });
  g.roundRect(tip.x - 4.5, tip.y - 2, 9, 4.5, 2)
    .fill({ color: isNight ? 0xffe680 : 0xe6ece9 })
    .stroke({ width: 1, color: p.tinta, alpha: 0.45 });
}

// Flat-roof (parapet dak) neighbor house Jr for Row A variety (1-3 floors)
function drawFlatRoofHouse(g, gx, gy, w, d, floors, wallCol, trimCol, isNight, seed = 0) {
  const h = floors * 50;
  Ie(g, gx, gy, w, d, 0.32, 0.1);
  T(g, gx, gy, 0, w, d, h, wallCol);
  // Roof parapet & slab trim
  T(g, gx - 0.12, gy - 0.12, h, w + 0.24, d + 0.24, 7, trimCol);
  T(g, gx + 0.12, gy + 0.12, h + 7, w - 0.24, d - 0.24, 3, p.slabSisi);

  const winGlow = isNight && (seed % 3 !== 1) ? 0xf6d86a : 0x5c737c;
  for (let fl = 0; fl < floors; fl += 1) {
    const wz = fl * 50 + 16;
    const colsY = Math.max(1, Math.floor(w / 1.55));
    for (let i = 0; i < colsY; i += 1) {
      const wx0 = gx + 0.4 + i * ((w - 0.8) / Math.max(1, colsY));
      S(
        g,
        [
          [wx0, gy + d + 0.02, wz],
          [wx0 + 0.68, gy + d + 0.02, wz],
          [wx0 + 0.68, gy + d + 0.02, wz + 22],
          [wx0, gy + d + 0.02, wz + 22],
        ],
        winGlow,
        0.92,
        true,
        p.kertas,
        0.55,
        0.9
      );
    }
    if (d >= 3.2) {
      S(
        g,
        [
          [gx + w + 0.02, gy + 0.9, wz],
          [gx + w + 0.02, gy + 1.7, wz],
          [gx + w + 0.02, gy + 1.7, wz + 22],
          [gx + w + 0.02, gy + 0.9, wz + 22],
        ],
        winGlow,
        0.9,
        true,
        p.kertas,
        0.5,
        0.9
      );
    }
  }
  // Ground door
  S(
    g,
    [
      [gx + w * 0.4, gy + d + 0.02, 0],
      [gx + w * 0.4 + 0.72, gy + d + 0.02, 0],
      [gx + w * 0.4 + 0.72, gy + d + 0.02, 32],
      [gx + w * 0.4, gy + d + 0.02, 32],
    ],
    p.kayuGelap,
    1,
    true
  );
}

// Bamboo construction scaffolding for renovating / building structures
function drawScaffolding(g, gx, gy, w, d, h) {
  const poleCol = 0xa98249;
  const barCol = 0xc9a76a;
  const gyFront = gy + d + 0.25;
  const steps = Math.max(3, Math.round(w / 2.6));
  for (let i = 0; i <= steps; i += 1) {
    const px = gx + (i / steps) * w;
    const b = N(px, gyFront, 0);
    const t = N(px, gyFront, h + 14);
    g.beginPath().moveTo(b.x, b.y).lineTo(t.x, t.y).stroke({ width: 2.6, color: poleCol });
  }
  const levels = Math.max(2, Math.floor(h / 34));
  for (let lv = 1; lv <= levels; lv += 1) {
    const lz = lv * 34;
    const a = N(gx, gyFront, lz);
    const b = N(gx + w, gyFront, lz);
    g.beginPath().moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 2.2, color: barCol });
  }
  // Cross-braces
  for (let i = 0; i < steps; i += 2) {
    const x0 = gx + (i / steps) * w;
    const x1 = gx + ((i + 1) / steps) * w;
    const p1 = N(x0, gyFront, 6);
    const p2 = N(x1, gyFront, Math.min(h, 68));
    const p3 = N(x1, gyFront, 6);
    const p4 = N(x0, gyFront, Math.min(h, 68));
    g.beginPath().moveTo(p1.x, p1.y).lineTo(p2.x, p2.y).stroke({ width: 1.4, color: poleCol, alpha: 0.8 });
    g.beginPath().moveTo(p3.x, p3.y).lineTo(p4.x, p4.y).stroke({ width: 1.4, color: poleCol, alpha: 0.8 });
  }
}

// Floating red/white marker buoy for locked Cottages & Pulau Wisata
function drawRedBuoy(g, gx, gy) {
  const pt = N(gx, gy, 0);
  g.ellipse(pt.x, pt.y + 1, 7.5, 3.6).fill({ color: p.airTerang, alpha: 0.5 });
  g.circle(pt.x, pt.y - 4, 5.2).fill({ color: p.merahBata }).stroke({ width: 1, color: p.tinta, alpha: 0.45 });
  g.rect(pt.x - 4.4, pt.y - 5.2, 8.8, 2.2).fill({ color: p.kertas });
  g.beginPath().moveTo(pt.x, pt.y - 9).lineTo(pt.x, pt.y - 16).stroke({ width: 1.5, color: p.tinta });
  g.poly([pt.x, pt.y - 16, pt.x + 6, pt.y - 13.5, pt.x, pt.y - 11]).fill({ color: p.kuningPapan });
}

// Shoreline reed clump (ilalang)
function drawReedClump(g, gx, gy, scale = 1) {
  const b = N(gx, gy, 0);
  const blades = [
    [-5, -13], [-2, -16], [1, -14], [4, -15], [7, -11],
  ];
  for (const [dx, dy] of blades) {
    g.beginPath()
      .moveTo(b.x + dx * 0.25 * scale, b.y)
      .quadraticCurveTo(b.x + dx * 0.6 * scale, b.y + dy * 0.65 * scale, b.x + dx * scale, b.y + dy * scale)
      .stroke({ width: 1.5 * scale, color: p.ilalang });
  }
  g.ellipse(b.x + 1 * scale, b.y - 15 * scale, 1.4 * scale, 3 * scale).fill({ color: p.ilalangUjung });
}

// Dark silhouetted tree for locked small island (NS)
function drawSilhouetteTree(g, gx, gy, scale = 0.85) {
  const b = N(gx, gy, 0);
  g.ellipse(b.x + 1.5, b.y + 1.5, 11 * scale, 5.5 * scale).fill({ color: p.tinta, alpha: 0.16 });
  g.roundRect(b.x - 2.4 * scale, b.y - 16 * scale, 4.8 * scale, 16 * scale, 1.5).fill({ color: 0x333c3a });
  g.circle(b.x, b.y - 24 * scale, 12.5 * scale)
    .fill({ color: 0x4b5955 })
    .stroke({ width: 0.9, color: p.tinta, alpha: 0.28 });
  g.circle(b.x - 4.5 * scale, b.y - 27 * scale, 8 * scale).fill({ color: 0x5c6b66 });
  g.circle(b.x + 4.5 * scale, b.y - 22 * scale, 7.5 * scale).fill({ color: 0x3d4946 });
}

// Colored oval rowboat (ri()) moored beside Tepi Danau pier
function drawOvalRowboat(g, gx, gy, hullColor = p.merahBata) {
  const c = N(gx, gy, 1.5);
  // Water shadow & ripple
  g.ellipse(c.x + 2, c.y + 4, 21, 10.5).fill({ color: p.tinta, alpha: 0.16 });
  g.ellipse(c.x, c.y + 2, 22, 11.5).stroke({ width: 1.1, color: p.airTerang, alpha: 0.55 });
  // Outer oval hull
  g.ellipse(c.x, c.y, 19, 9.2)
    .fill({ color: hullColor })
    .stroke({ width: 1.4, color: p.tinta, alpha: 0.48 });
  // Recessed darker inner hull cavity
  g.ellipse(c.x, c.y - 0.5, 13.8, 6.2)
    .fill({ color: mulColor(hullColor, 0.58) })
    .stroke({ width: 0.9, color: mulColor(hullColor, 0.42), alpha: 0.6 });
  // 2 light wooden bench seats across inner cavity
  g.roundRect(c.x - 6.5, c.y - 5.2, 3.2, 9.6, 1)
    .fill({ color: p.kayuTerang })
    .stroke({ width: 0.7, color: p.kayuGelap, alpha: 0.65 });
  g.roundRect(c.x + 3.2, c.y - 5.2, 3.2, 9.6, 1)
    .fill({ color: p.kayuTerang })
    .stroke({ width: 0.7, color: p.kayuGelap, alpha: 0.65 });
}

// Shoreline pebble/rock
function drawShoreRock(g, gx, gy, r = 6) {
  const b = N(gx, gy, 0);
  g.ellipse(b.x + 1, b.y + 1.5, r * 1.15, r * 0.58).fill({ color: p.tinta, alpha: 0.16 });
  g.ellipse(b.x, b.y - 1, r, r * 0.58).fill({ color: 0x9ca3af }).stroke({ width: 0.9, color: p.tinta, alpha: 0.35 });
  g.ellipse(b.x - r * 0.25, b.y - 2.2, r * 0.45, r * 0.26).fill({ color: 0xcbd5e1, alpha: 0.7 });
}

// Moored wooden boat / luxury yacht
function drawMooredBoat(g, gx, gy, isYacht = false) {
  if (isYacht) {
    S(
      g,
      [
        [gx - 2.2, gy - 0.85, 2],
        [gx + 2.0, gy - 0.85, 2],
        [gx + 3.0, gy, 6],
        [gx + 2.0, gy + 0.85, 2],
        [gx - 2.2, gy + 0.85, 2],
      ],
      p.kertas,
      1,
      true
    );
    T(g, gx - 1.5, gy - 0.55, 5, 2.6, 1.1, 12, 0xe0f2fe);
    T(g, gx - 1.2, gy - 0.45, 17, 1.9, 0.9, 6, 0x0284c7);
    return;
  }
  S(
    g,
    [
      [gx - 1.0, gy - 0.42, 1.5],
      [gx + 1.0, gy - 0.42, 1.5],
      [gx + 1.35, gy, 5.5],
      [gx + 1.0, gy + 0.42, 1.5],
      [gx - 1.0, gy + 0.42, 1.5],
      [gx - 1.35, gy, 5.5],
    ],
    p.kayu,
    1,
    true
  );
  S(
    g,
    [
      [gx - 0.75, gy - 0.26, 4.5],
      [gx + 0.75, gy - 0.26, 4.5],
      [gx + 0.75, gy + 0.26, 4.5],
      [gx - 0.75, gy + 0.26, 4.5],
    ],
    p.kayuGelap,
    1,
    false
  );
}

// Wall motif overlay for Hias Kos (polkadot, love, stripes, checker, brick, rainbow)
function drawFacadeWallMotif(g, gx0, gx1, gyFace, gz0, gz1, paintCfg, floorIdx) {
  if (!paintCfg || paintCfg.pattern === 'solid') return;

  if (paintCfg.pattern === 'rainbow') {
    const rainbowCols = [0xf9a8d4, 0xfde047, 0xa7f3d0, 0x93c5fd, 0xd8b4fe, 0xfdba74];
    const col = rainbowCols[(floorIdx - 1) % rainbowCols.length];
    S(
      g,
      [
        [gx0, gyFace, gz0],
        [gx1, gyFace, gz0],
        [gx1, gyFace, gz1],
        [gx0, gyFace, gz1],
      ],
      col,
      0.55,
      false
    );
    return;
  }

  const accent = paintCfg.accentHex || 0xffffff;
  const cols = Math.max(3, Math.round((gx1 - gx0) * 2.2));
  const rows = 4;
  for (let ix = 0; ix < cols; ix += 1) {
    for (let iz = 0; iz < rows; iz += 1) {
      const tx = gx0 + ((ix + 0.5) / cols) * (gx1 - gx0);
      const tz = gz0 + ((iz + 0.5) / rows) * (gz1 - gz0);
      const pt = N(tx, gyFace, tz);
      if (paintCfg.pattern === 'polkadot') {
        g.circle(pt.x, pt.y, 3.2).fill({ color: accent, alpha: 0.58 });
      } else if (paintCfg.pattern === 'love') {
        g.circle(pt.x - 2, pt.y - 1, 2.2).fill({ color: accent, alpha: 0.5 });
        g.circle(pt.x + 2, pt.y - 1, 2.2).fill({ color: accent, alpha: 0.5 });
        g.poly([pt.x - 4, pt.y, pt.x + 4, pt.y, pt.x, pt.y + 4.5]).fill({ color: accent, alpha: 0.5 });
      } else if (paintCfg.pattern === 'stripes' && ix % 2 === 0 && iz === 0) {
        const pTop = N(tx, gyFace, gz1 - 3);
        const pBot = N(tx, gyFace, gz0 + 3);
        g.beginPath().moveTo(pTop.x, pTop.y).lineTo(pBot.x, pBot.y).stroke({ width: 3.5, color: accent, alpha: 0.28 });
      } else if (paintCfg.pattern === 'checker' && (ix + iz) % 2 === 0) {
        g.rect(pt.x - 4.5, pt.y - 4.5, 9, 9).fill({ color: accent, alpha: 0.26 });
      } else if (paintCfg.pattern === 'brick') {
        const a = N(gx0 + (ix / cols) * (gx1 - gx0), gyFace, tz);
        const b = N(gx0 + ((ix + 0.85) / cols) * (gx1 - gx0), gyFace, tz);
        g.beginPath().moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 1.4, color: accent, alpha: 0.42 });
      }
    }
  }
}

// ============================================================================
// Building Cosmetics Palettes & 3D Roof Shape Builder (Stairs, Roof, Signboard)
// ============================================================================
function getStairPalette(stairId = 'beton') {
  if (stairId === 'beton') {
    return { outer: 0xd8c9ab, inner: 0xc9ba9a, landing: 0xbfb29f, rail: p.hijauPagar };
  }
  if (stairId === 'kayu') {
    return { outer: 0xc28144, inner: 0x9a5c28, landing: 0x8a5020, rail: 0x5c3415 };
  }
  if (stairId === 'besi_hitam' || stairId === 'besi') {
    return { outer: 0x475569, inner: 0x334155, landing: 0x293548, rail: 0x0f172a };
  }
  if (stairId === 'marmer') {
    return { outer: 0xf8fafc, inner: 0xe2e8f0, landing: 0xdbe3ec, rail: 0x94a3b8 };
  }
  if (stairId === 'terakota') {
    return { outer: 0xd96b38, inner: 0xb84a1e, landing: 0xa64119, rail: 0x7c2d12 };
  }
  if (stairId === 'emas_mewah' || stairId === 'emas') {
    return { outer: 0xf4cb4a, inner: 0xd9a11b, landing: 0xc89214, rail: 0x92400e };
  }
  const entry = STAIR_STYLE_MAP[stairId];
  const base = cssHexToNum(entry?.color, 0xd8c9ab);
  return { outer: base, inner: mulColor(base, 0.88), landing: mulColor(base, 0.82), rail: mulColor(base, 0.6) };
}

function getRoofColorPalette(roofColorId = 'putih') {
  if (roofColorId === 'putih') {
    return { top: p.slab, side: p.slabSisi, pitch: 0xe6dfd0, pitchDark: 0xc9bfa8 };
  }
  if (roofColorId === 'terakota') {
    return { top: 0xd1674a, side: 0xa64a32, pitch: 0xc2593f, pitchDark: 0x98402b };
  }
  if (roofColorId === 'biru_navy' || roofColorId === 'slate') {
    return { top: 0x2c4ea6, side: 0x1e3a8a, pitch: 0x1e3a8a, pitchDark: 0x172554 };
  }
  if (roofColorId === 'hijau_zamrud' || roofColorId === 'hijau') {
    return { top: 0x0f7d5d, side: 0x065f46, pitch: 0x065f46, pitchDark: 0x044533 };
  }
  if (roofColorId === 'abu_granit') {
    return { top: 0x64748b, side: 0x475569, pitch: 0x475569, pitchDark: 0x334155 };
  }
  if (roofColorId === 'emas_sultan' || roofColorId === 'emas') {
    return { top: 0xf0a828, side: 0xd97706, pitch: 0xd97706, pitchDark: 0xa15505 };
  }
  const entry = ROOF_COLOR_MAP[roofColorId];
  const base = cssHexToNum(entry?.color, p.slab);
  return { top: base, side: mulColor(base, 0.84), pitch: base, pitchDark: mulColor(base, 0.78) };
}

function getSignboardStyle(signboardId = 'kuning') {
  if (signboardId === 'kuning') {
    return {
      bgColor: p.kuningPapan,
      borderColor: p.hijauPagar,
      titleColor: p.hijauPagar,
      subColor: p.hijauPagar,
      glowColor: null,
    };
  }
  if (signboardId === 'kayu_ukir' || signboardId === 'kayu') {
    return {
      bgColor: 0x78350f,
      borderColor: 0xfde68a,
      titleColor: 0xfef3c7,
      subColor: 0xfcd34d,
      glowColor: null,
    };
  }
  if (signboardId === 'akrilik') {
    return {
      bgColor: 0xf0f9ff,
      borderColor: 0x0284c7,
      titleColor: 0x0369a1,
      subColor: 0x0f172a,
      glowColor: 0x7dd3fc,
    };
  }
  if (signboardId === 'neon') {
    return {
      bgColor: 0x1e1b4b,
      borderColor: 0xec4899,
      titleColor: 0x38bdf8,
      subColor: 0xf472b6,
      glowColor: 0xec4899,
    };
  }
  if (signboardId === 'led') {
    return {
      bgColor: 0x0f172a,
      borderColor: 0x22c55e,
      titleColor: 0x4ade80,
      subColor: 0xfacc15,
      glowColor: 0x22c55e,
    };
  }
  if (signboardId === 'emas') {
    return {
      bgColor: 0xf59e0b,
      borderColor: 0x78350f,
      titleColor: 0x451a03,
      subColor: 0xfffbeb,
      glowColor: 0xfde047,
    };
  }
  const entry = SIGNBOARD_MAP[signboardId];
  const bg = cssHexToNum(entry?.color, p.kuningPapan);
  return {
    bgColor: bg,
    borderColor: p.hijauPagar,
    titleColor: p.tinta,
    subColor: p.tinta,
    glowColor: null,
  };
}

function drawBuildingRoofShape(g, gx0, gy0, w, d, zBase, shapeId, roofPal) {
  const cleanShape = ROOF_SHAPE_MAP[shapeId] || shapeId === 'limasan' ? shapeId : 'datar';
  if (cleanShape === 'datar') return 0;

  const colMain = roofPal.pitch;
  const colDark = roofPal.pitchDark;
  const colLight = mulColor(colMain, 1.08);
  const ov = 0.25;
  const midY = gy0 + d * 0.5;
  const midX = gx0 + w * 0.5;

  if (cleanShape === 'pelana') {
    const ridgeH = 54;
    // Back slope
    S(
      g,
      [
        [gx0 - ov, gy0 - ov, zBase],
        [gx0 + w + ov, gy0 - ov, zBase],
        [gx0 + w + ov, midY, zBase + ridgeH],
        [gx0 - ov, midY, zBase + ridgeH],
      ],
      colDark,
      1,
      true
    );
    // +gx gable wall triangle
    S(
      g,
      [
        [gx0 + w, gy0, zBase],
        [gx0 + w, gy0 + d, zBase],
        [gx0 + w, midY, zBase + ridgeH - 2],
      ],
      roofPal.side,
      1,
      true
    );
    // Front slope (+gy)
    S(
      g,
      [
        [gx0 - ov, midY, zBase + ridgeH],
        [gx0 + w + ov, midY, zBase + ridgeH],
        [gx0 + w + ov, gy0 + d + ov, zBase],
        [gx0 - ov, gy0 + d + ov, zBase],
      ],
      colMain,
      1,
      true
    );
    // Ridge beam
    const rA = N(gx0 - ov, midY, zBase + ridgeH + 1);
    const rB = N(gx0 + w + ov, midY, zBase + ridgeH + 1);
    g.beginPath().moveTo(rA.x, rA.y).lineTo(rB.x, rB.y).stroke({ width: 3.2, color: colLight });
    return 18;
  }

  if (cleanShape === 'limas' || cleanShape === 'limasan') {
    const ridgeH = 56;
    const insetX = Math.min(3.2, w * 0.18);
    const rx0 = gx0 + insetX;
    const rx1 = gx0 + w - insetX;
    // Back slope
    S(
      g,
      [
        [gx0 - ov, gy0 - ov, zBase],
        [gx0 + w + ov, gy0 - ov, zBase],
        [rx1, midY, zBase + ridgeH],
        [rx0, midY, zBase + ridgeH],
      ],
      colDark,
      1,
      true
    );
    // Right hip triangle (-gx)
    S(
      g,
      [
        [gx0 - ov, gy0 - ov, zBase],
        [gx0 - ov, gy0 + d + ov, zBase],
        [rx0, midY, zBase + ridgeH],
      ],
      mulColor(colMain, 0.9),
      1,
      true
    );
    // Left hip triangle (+gx)
    S(
      g,
      [
        [gx0 + w + ov, gy0 - ov, zBase],
        [gx0 + w + ov, gy0 + d + ov, zBase],
        [rx1, midY, zBase + ridgeH],
      ],
      mulColor(colDark, 0.88),
      1,
      true
    );
    // Front slope (+gy)
    S(
      g,
      [
        [rx0, midY, zBase + ridgeH],
        [rx1, midY, zBase + ridgeH],
        [gx0 + w + ov, gy0 + d + ov, zBase],
        [gx0 - ov, gy0 + d + ov, zBase],
      ],
      colMain,
      1,
      true
    );
    return 18;
  }

  if (cleanShape === 'joglo') {
    // Tier 1: Wide low Javanese eaves
    const h1 = 26;
    const inX1 = Math.min(4.8, w * 0.25);
    const inY1 = d * 0.22;
    S(
      g,
      [
        [gx0 - ov, gy0 - ov, zBase],
        [gx0 + w + ov, gy0 - ov, zBase],
        [gx0 + w - inX1, gy0 + inY1, zBase + h1],
        [gx0 + inX1, gy0 + inY1, zBase + h1],
      ],
      colDark,
      1,
      true
    );
    S(
      g,
      [
        [gx0 + w + ov, gy0 - ov, zBase],
        [gx0 + w + ov, gy0 + d + ov, zBase],
        [gx0 + w - inX1, gy0 + d - inY1, zBase + h1],
        [gx0 + w - inX1, gy0 + inY1, zBase + h1],
      ],
      mulColor(colDark, 0.86),
      1,
      true
    );
    S(
      g,
      [
        [gx0 + inX1, gy0 + d - inY1, zBase + h1],
        [gx0 + w - inX1, gy0 + d - inY1, zBase + h1],
        [gx0 + w + ov, gy0 + d + ov, zBase],
        [gx0 - ov, gy0 + d + ov, zBase],
      ],
      colMain,
      1,
      true
    );
    // Tier 2: Steep central Tajug crown
    const h2 = 76;
    const apex = [midX, midY, zBase + h2];
    const tx0 = gx0 + inX1;
    const tx1 = gx0 + w - inX1;
    const ty0 = gy0 + inY1;
    const ty1 = gy0 + d - inY1;
    S(g, [[tx0, ty0, zBase + h1], [tx1, ty0, zBase + h1], apex], colDark, 1, true);
    S(g, [[tx1, ty0, zBase + h1], [tx1, ty1, zBase + h1], apex], mulColor(colDark, 0.82), 1, true);
    S(g, [[tx0, ty1, zBase + h1], [tx1, ty1, zBase + h1], apex], colLight, 1, true);
    // Golden mustaka crown finial
    const ap = N(midX, midY, zBase + h2);
    g.beginPath().moveTo(ap.x, ap.y).lineTo(ap.x, ap.y - 16).stroke({ width: 2.6, color: p.kuningPapan });
    g.circle(ap.x, ap.y - 17, 3.6).fill({ color: p.kuningPapan }).stroke({ width: 1, color: p.tinta });
    return 20;
  }

  if (cleanShape === 'menara') {
    // Low sloped collar + central spire tower
    const hBase = 18;
    T(g, gx0 + 0.3, gy0 + 0.3, zBase, w - 0.6, d - 0.6, hBase, colDark, {
      topColor: colMain,
      rightColor: colMain,
      leftColor: colDark,
    });
    const tw = Math.min(4.6, w * 0.28);
    const td = Math.min(3.4, d * 0.68);
    const tx = midX - tw * 0.5;
    const ty = midY - td * 0.5;
    T(g, tx, ty, zBase + hBase, tw, td, 54, roofPal.top, {
      rightColor: roofPal.side,
      leftColor: mulColor(roofPal.side, 0.86),
    });
    // Spire pyramid cap
    const spireApex = [midX, midY, zBase + hBase + 98];
    S(g, [[tx - 0.2, ty - 0.2, zBase + hBase + 54], [tx + tw + 0.2, ty - 0.2, zBase + hBase + 54], spireApex], colDark, 1, true);
    S(g, [[tx + tw + 0.2, ty - 0.2, zBase + hBase + 54], [tx + tw + 0.2, ty + td + 0.2, zBase + hBase + 54], spireApex], mulColor(colDark, 0.84), 1, true);
    S(g, [[tx - 0.2, ty + td + 0.2, zBase + hBase + 54], [tx + tw + 0.2, ty + td + 0.2, zBase + hBase + 54], spireApex], colMain, 1, true);
    const spPt = N(midX, midY, zBase + hBase + 98);
    g.beginPath().moveTo(spPt.x, spPt.y).lineTo(spPt.x, spPt.y - 14).stroke({ width: 2.2, color: p.kuningPapan });
    return 18;
  }

  if (cleanShape === 'kubah') {
    // Octagonal/rectangular drum plinth + main dome + two side mini-domes (Pixi v8 safe .beginPath() before EVERY .arc()!)
    const drumW = Math.min(6.4, w * 0.36);
    const drumD = Math.min(3.6, d * 0.72);
    T(g, midX - drumW * 0.5, midY - drumD * 0.5, zBase, drumW, drumD, 18, roofPal.side, {
      topColor: roofPal.top,
    });
    const cMain = N(midX, midY, zBase + 18);
    const domeR = Math.min(54, Math.max(34, w * 2.5));
    g.beginPath()
      .arc(cMain.x, cMain.y, domeR, Math.PI, 0, false)
      .fill({ color: colMain })
      .stroke({ width: 1.6, color: p.tinta, alpha: 0.45 });
    g.beginPath()
      .arc(cMain.x - domeR * 0.16, cMain.y - domeR * 0.1, domeR * 0.65, Math.PI * 1.1, Math.PI * 1.65, false)
      .stroke({ width: 2.2, color: colLight, alpha: 0.65 });
    g.beginPath().moveTo(cMain.x, cMain.y - domeR).lineTo(cMain.x, cMain.y - domeR - 18).stroke({ width: 2.4, color: p.kuningPapan });
    g.circle(cMain.x, cMain.y - domeR - 19, 3.5).fill({ color: p.kuningPapan });

    // Side mini-domes
    if (w >= 14) {
      for (const sx of [gx0 + 3.2, gx0 + w - 3.2]) {
        const sc = N(sx, midY, zBase + 10);
        g.beginPath()
          .arc(sc.x, sc.y, 20, Math.PI, 0, false)
          .fill({ color: colDark })
          .stroke({ width: 1.2, color: p.tinta, alpha: 0.4 });
        g.beginPath().moveTo(sc.x, sc.y - 20).lineTo(sc.x, sc.y - 29).stroke({ width: 1.6, color: p.kuningPapan });
      }
    }
    return 14;
  }

  return 0;
}

// ============================================================================
// 1:1 Extracted PapiKos Vehicle & Cat Vector SVG Generators (u7)
// ============================================================================
const SVG_INK = '#1d2a26';
const SVG_SKINS = ['#f7d9b5', '#eebf92', '#cf955f', '#a26c42'];

function wrapSvg(w, h, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;
}

function svgWheel(cx, cy, r = 5) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${SVG_INK}"/><circle cx="${cx}" cy="${cy}" r="${(r * 0.38).toFixed(2)}" fill="#e3e8e5"/>`;
}

function svgScooterBase(color) {
  return (
    svgWheel(14, 41) +
    svgWheel(42, 41) +
    `<path d="M10 37q2-8 10-8h13l5-10h3l2 3-4 8q4 1 5 8z" fill="${color}" stroke="${SVG_INK}" stroke-width="1.5" stroke-linejoin="round"/><rect x="15" y="27" width="16" height="4" rx="2" fill="#3a3f3c" stroke="${SVG_INK}" stroke-width="1.2"/><circle cx="44" cy="25" r="1.6" fill="#fbf0c4" stroke="${SVG_INK}" stroke-width="0.8"/>`
  );
}

function svgRider(x, jacket, helmet, skin, pants = '#2b3a4a', arms = true) {
  return (
    `<path d="M${x + 1} 28l7 1 1 8" fill="none" stroke="${SVG_INK}" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x + 1} 28l7 1 1 8" fill="none" stroke="${pants}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x - 5} 29q-1-10 3-15h6q4 3 3 15z" fill="${jacket}" stroke="${SVG_INK}" stroke-width="1.5" stroke-linejoin="round"/>` +
    (arms
      ? `<path d="M${x + 2} 17l6 5 6-2" fill="none" stroke="${SVG_INK}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x + 2} 17l6 5 6-2" fill="none" stroke="${jacket}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`
      : '') +
    `<circle cx="${x + 1}" cy="9" r="5.2" fill="${skin}" stroke="${SVG_INK}" stroke-width="1.3"/><path d="M${x - 5} 9.5a6 6.2 0 0 1 12 0z" fill="${helmet}" stroke="${SVG_INK}" stroke-width="1.4"/><path d="M${x + 3} 6.5h3.6q1 2.4 0 4h-3.6z" fill="#3a4a55" stroke="${SVG_INK}" stroke-width="0.9"/>`
  );
}

function makeOjolSvg(mode = 'food', idx = 0, passShirt = '#c8463d', bikeCol = '#56655f') {
  const skin = SVG_SKINS[idx % SVG_SKINS.length];
  const green = '#2f9e44';
  const extra =
    mode === 'food'
      ? `<rect x="4" y="12" width="15" height="15" rx="2" fill="${green}" stroke="${SVG_INK}" stroke-width="1.5"/><rect x="4" y="17" width="15" height="3" fill="#ffffff"/><rect x="4" y="12" width="15" height="15" rx="2" fill="none" stroke="${SVG_INK}" stroke-width="1.5"/><path d="M8 27h8v2H8z" fill="${SVG_INK}"/>`
      : mode === 'passenger'
        ? svgRider(15, passShirt, green, SVG_SKINS[(idx + 1) % SVG_SKINS.length], '#3a3f3c', false)
        : '';
  return wrapSvg(56, 48, svgScooterBase(bikeCol) + extra + svgRider(26, green, green, skin) + '<path d="M23 15.5h6" stroke="#1f7a33" stroke-width="1.2"/>');
}

function makeMotorSvg(jacket = '#2f5d8a', helmet = '#f2f2f2', bikeCol = '#c8463d', idx = 1) {
  return wrapSvg(56, 48, svgScooterBase(bikeCol) + svgRider(24, jacket, helmet, SVG_SKINS[idx % SVG_SKINS.length]));
}

function makeSedanSvg(color = '#b23b33') {
  return wrapSvg(
    60,
    32,
    `<path d="M4 25v-7q0-4 4-4h9l7-7h16q4 0 7 4l4 3h3q3 0 3 3v8z" fill="${color}" stroke="${SVG_INK}" stroke-width="1.7" stroke-linejoin="round"/><path d="M19 14l6-5.5h7V14z" fill="#9fc4d4" stroke="${SVG_INK}" stroke-width="1.2" stroke-linejoin="round"/><path d="M34 8.5h5.5q2.5 0 4.5 2.5l2.5 3H34z" fill="#9fc4d4" stroke="${SVG_INK}" stroke-width="1.2" stroke-linejoin="round"/><rect x="52" y="17" width="4" height="2.4" rx="1" fill="#fbf0c4" stroke="${SVG_INK}" stroke-width="0.8"/><rect x="4" y="17" width="2.6" height="2.4" rx="1" fill="#c8463d"/><line x1="33" y1="15" x2="33" y2="24" stroke="${SVG_INK}" stroke-width="1" opacity="0.5"/>` +
      svgWheel(16, 25, 4.6) +
      svgWheel(46, 25, 4.6)
  );
}

function makeAngkotSvg(bodyCol = '#3f8fb0', stripeCol = '#f2c230') {
  const wins = [7, 16, 25]
    .map((x) => `<rect x="${x}" y="9" width="7" height="7" rx="1" fill="#9fc4d4" stroke="${SVG_INK}" stroke-width="1.1"/>`)
    .join('');
  return wrapSvg(
    64,
    36,
    `<path d="M3 29V9q0-4 4-4h40q3 0 5 3l7 9q2 1 2 4v8z" fill="${bodyCol}" stroke="${SVG_INK}" stroke-width="1.7" stroke-linejoin="round"/><rect x="3.8" y="21" width="56.4" height="3" fill="${stripeCol}"/>${wins}<rect x="34" y="9" width="8" height="17" rx="1" fill="#3a3f3c" stroke="${SVG_INK}" stroke-width="1.1"/><path d="M46 9h3l6 8h-9z" fill="#9fc4d4" stroke="${SVG_INK}" stroke-width="1.1" stroke-linejoin="round"/><rect x="57" y="21" width="3.5" height="2.6" rx="1" fill="#fbf0c4" stroke="${SVG_INK}" stroke-width="0.8"/><rect x="14" y="2" width="14" height="4" rx="1" fill="#1d2a26"/><text x="21" y="5.3" font-family="Arial, sans-serif" font-size="3.6" font-weight="700" fill="#f2c230" text-anchor="middle">05</text>` +
      svgWheel(14, 29, 4.8) +
      svgWheel(49, 29, 4.8)
  );
}

function makeGerobakSvg(label = 'BAKSO', col = '#c8463d', idx = 1) {
  const skin = SVG_SKINS[idx % SVG_SKINS.length];
  const vendor = `<path d="M9 34l-2 12M13 34l2 12" stroke="${SVG_INK}" stroke-width="3.6" stroke-linecap="round"/><path d="M9 34l-2 12M13 34l2 12" stroke="#2b3a4a" stroke-width="2" stroke-linecap="round"/><path d="M5 35q-1-12 3-17h6q4 4 3 17z" fill="#f4f1ea" stroke="${SVG_INK}" stroke-width="1.5" stroke-linejoin="round"/><path d="M13 21l6 6" stroke="${SVG_INK}" stroke-width="4" stroke-linecap="round"/><path d="M13 21l6 6" stroke="#f4f1ea" stroke-width="2.4" stroke-linecap="round"/><circle cx="11" cy="12" r="5.4" fill="${skin}" stroke="${SVG_INK}" stroke-width="1.3"/><path d="M4.5 11.5q6.5-6 13 0l1.5 1.5H3z" fill="#c9a77c" stroke="${SVG_INK}" stroke-width="1.2" stroke-linejoin="round"/>`;
  return wrapSvg(
    66,
    50,
    `<path d="M20 27h-4" stroke="${SVG_INK}" stroke-width="2.2" stroke-linecap="round"/><rect x="20" y="18" width="38" height="20" rx="2" fill="#fbf8f1" stroke="${SVG_INK}" stroke-width="1.6"/><rect x="22" y="9" width="22" height="9" rx="1" fill="#cfe9f5" stroke="${SVG_INK}" stroke-width="1.3"/><circle cx="28" cy="14.5" r="2.6" fill="#ffffff" stroke="${SVG_INK}" stroke-width="0.8"/><circle cx="35" cy="14.5" r="2.6" fill="#ffffff" stroke="${SVG_INK}" stroke-width="0.8"/><rect x="46" y="8" width="9" height="10" rx="1.5" fill="#c9a77c" stroke="${SVG_INK}" stroke-width="1.3"/><path d="M18 9l3-6h38l3 6z" fill="${col}" stroke="${SVG_INK}" stroke-width="1.4" stroke-linejoin="round"/><path d="M23 9V4M55 9V4" stroke="${SVG_INK}" stroke-width="1.2"/><rect x="20" y="22" width="38" height="8" fill="${col}"/><text x="39" y="28.4" font-family="Arial Black, Arial, sans-serif" font-size="6.4" font-weight="900" fill="#ffffff" text-anchor="middle">${label}</text><rect x="20" y="18" width="38" height="20" rx="2" fill="none" stroke="${SVG_INK}" stroke-width="1.6"/><circle cx="28" cy="43" r="5.2" fill="none" stroke="${SVG_INK}" stroke-width="2"/><circle cx="50" cy="43" r="5.2" fill="none" stroke="${SVG_INK}" stroke-width="2"/><path d="M28 43l-1-5M50 43l1-5" stroke="${SVG_INK}" stroke-width="1.4"/>` +
      vendor
  );
}

const TAKSI_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 28" width="48" height="28"><path d="M12 12l4.5-6h14l5 6z" fill="#f2c230" stroke="#1d2a26" stroke-width="1.8" stroke-linejoin="round"/><rect x="4" y="11" width="40" height="9.5" rx="4.5" fill="#f2c230" stroke="#1d2a26" stroke-width="1.8"/><rect x="17.5" y="7.5" width="6" height="3.6" rx="0.8" fill="#fbf0c4"/><rect x="25.5" y="7.5" width="6" height="3.6" rx="0.8" fill="#fbf0c4"/><rect x="8" y="16.9" width="2.4" height="1.5" fill="#1d2a26"/><rect x="14" y="15.4" width="2.4" height="1.5" fill="#1d2a26"/><rect x="20" y="16.9" width="2.4" height="1.5" fill="#1d2a26"/><rect x="26" y="15.4" width="2.4" height="1.5" fill="#1d2a26"/><rect x="32" y="16.9" width="2.4" height="1.5" fill="#1d2a26"/><rect x="38" y="15.4" width="2.4" height="1.5" fill="#1d2a26"/><rect x="21" y="2.5" width="7" height="3" rx="1" fill="#ffffff" stroke="#1d2a26" stroke-width="1"/><circle cx="13.5" cy="21" r="4.2" fill="#1d2a26"/><circle cx="13.5" cy="21" r="1.512" fill="#f1f5f2"/><circle cx="34.5" cy="21" r="4.2" fill="#1d2a26"/><circle cx="34.5" cy="21" r="1.512" fill="#f1f5f2"/></svg>`;

const BAJAJ_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 28" width="48" height="28"><path d="M10 23V10q0-6.5 7-6.5h12q8 0 8 8.5V23z" fill="#f2c230" stroke="#1d2a26" stroke-width="1.8" stroke-linejoin="round"/><rect x="14" y="7" width="10" height="7" rx="1" fill="#fbf0c4" stroke="#1d2a26" stroke-width="1.2"/><rect x="30" y="7" width="5.5" height="7" rx="1" fill="#fbf0c4" stroke="#1d2a26" stroke-width="1.2"/><line x1="10" y1="17.5" x2="37" y2="17.5" stroke="#1d2a26" stroke-width="1.2"/><circle cx="16" cy="23" r="4.2" fill="#1d2a26"/><circle cx="16" cy="23" r="1.512" fill="#f1f5f2"/><circle cx="33" cy="23" r="4.2" fill="#1d2a26"/><circle cx="33" cy="23" r="1.512" fill="#f1f5f2"/></svg>`;

const TRUK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 28" width="48" height="28"><rect x="3" y="5.5" width="24" height="14.5" rx="1.5" fill="#ffffff" stroke="#1d2a26" stroke-width="1.8"/><line x1="6" y1="10" x2="24" y2="10" stroke="#b5d8c7" stroke-width="1.6"/><line x1="6" y1="14" x2="24" y2="14" stroke="#b5d8c7" stroke-width="1.6"/><path d="M27 20V8.5h8.5L41 14v6z" fill="#1f5c4a" stroke="#1d2a26" stroke-width="1.8" stroke-linejoin="round"/><rect x="30" y="10" width="6.5" height="4" rx="0.8" fill="#fbf0c4"/><circle cx="10" cy="21" r="4" fill="#1d2a26"/><circle cx="10" cy="21" r="1.44" fill="#f1f5f2"/><circle cx="19.5" cy="21" r="4" fill="#1d2a26"/><circle cx="19.5" cy="21" r="1.44" fill="#f1f5f2"/><circle cx="34.5" cy="21" r="4" fill="#1d2a26"/><circle cx="34.5" cy="21" r="1.44" fill="#f1f5f2"/></svg>`;

function makeCatSvg() {
  const frame = (tx, f) => {
    const legs = f === 0 ? [7, 10, 18, 21] : [8.5, 9, 19.5, 20];
    return (
      `<g transform="translate(${tx} 0)"><path d="M6 9q-5-1-4-7" fill="none" stroke="${SVG_INK}" stroke-width="3.4" stroke-linecap="round"/><path d="M6 9q-5-1-4-7" fill="none" stroke="#e08a2e" stroke-width="1.8" stroke-linecap="round"/>` +
      legs
        .map(
          (lx, i) =>
            `<line x1="${lx}" y1="12" x2="${lx + (i % 2 ? 1 : -1) * (f === 0 ? 1 : 0)}" y2="17" stroke="${SVG_INK}" stroke-width="2.4" stroke-linecap="round"/>`
        )
        .join('') +
      `<ellipse cx="14" cy="10.5" rx="9" ry="4.6" fill="#e08a2e" stroke="${SVG_INK}" stroke-width="1.3"/><path d="M11 6.5v8M15 6v9" stroke="#b8661c" stroke-width="1.2"/><circle cx="23" cy="7" r="4.2" fill="#e08a2e" stroke="${SVG_INK}" stroke-width="1.3"/><path d="M20 4l.5-3.5 2.5 2.2M24.5 2.8l2-2.6.5 3.6" fill="#e08a2e" stroke="${SVG_INK}" stroke-width="1.1" stroke-linejoin="round"/><circle cx="24.6" cy="6.6" r="0.8" fill="${SVG_INK}"/></g>`
    );
  };
  return wrapSvg(56, 18, frame(0, 0) + frame(28, 1));
}

const SVG_RASTER_SCALE = 3;
const ISO_ROAD_SKEW = Math.atan(U.tileH / U.tileW);

function svgToScaledDataUri(svgStr, scale = SVG_RASTER_SCALE) {
  const scaled = svgStr.replace(
    /width="(\d+(?:\.\d+)?)" height="(\d+(?:\.\d+)?)"/,
    (_m, w, h) => `width="${Number(w) * scale}" height="${Number(h) * scale}"`
  );
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(scaled)}`;
}

async function decodeSvgFrames(svgStr, frames = 1) {
  const img = new Image();
  img.src = svgToScaledDataUri(svgStr, SVG_RASTER_SCALE);
  await img.decode();
  const source = Texture.from(img).source;
  if (frames === 1) return [new Texture({ source })];
  const fw = img.width / frames;
  return Array.from({ length: frames }, (_u, idx) => new Texture({ source, frame: new Rectangle(idx * fw, 0, fw, img.height) }));
}

// ============================================================================
// Room Slot Helper for Kos Utama (3 left + 1.4m Lift + 3 right)
// ============================================================================
export function getKosUtamaSlotGx0(slot) {
  // slot 1 = 101 [16.4, 19.4], slot 2 = 102 [13.4, 16.4], slot 3 = 103 [10.4, 13.4]
  // lift = [9.0, 10.4]
  // slot 4 = 104 [6.0, 9.0], slot 5 = 105 [3.0, 6.0], slot 6 = 106 [0.0, 3.0]
  const table = [16.4, 13.4, 10.4, 6.0, 3.0, 0.0];
  return table[clampVal((slot || 1) - 1, 0, 5)];
}

// ============================================================================
// Main Component
// ============================================================================
export function IsometricWorld({
  onSelectRoom,
  onClickLockedFloor,
  onOpenModal,
  onSelectLot,
  focusedRoom = null,
  isHiasOpen = false,
  previewPaintId = null,
  previewCosmetic = null,
}) {
  const containerRef = useRef(null);
  const appRef = useRef(null);
  const worldRef = useRef(null);
  const staticLayerRef = useRef(null);
  const dynamicLayerRef = useRef(null);
  const scalableLabelsRef = useRef([]);
  const zoomOutLabelsRef = useRef([]);
  const groundObstructionLabelsRef = useRef([]);
  const floorContainersRef = useRef({ kos_utama: {}, kos_cabang: {}, kos_ketiga: {} });
  const floorBadgeContainersRef = useRef({ kos_utama: {}, kos_cabang: {}, kos_ketiga: {} });
  const roofContainersRef = useRef({});
  const savedCamRef = useRef(null);
  const hiasSavedCamRef = useRef(null);
  const dragMovedRef = useRef(false);
  const rebuildWorldRef = useRef(null);

  const cameraRef = useRef({
    x: 0,
    y: 0,
    zoom: 0.51,
    targetX: 0,
    targetY: 0,
    targetZoom: 0.51,
    initialized: false,
  });

  const state = useGameStore((s) => s);
  const stateRef = useRef(state);
  stateRef.current = state;

  const focusedRoomRef = useRef(focusedRoom);
  focusedRoomRef.current = focusedRoom;

  const previewPaintRef = useRef(previewPaintId);
  previewPaintRef.current = previewPaintId;

  const previewCosmeticRef = useRef(previewCosmetic);
  previewCosmeticRef.current = previewCosmetic;

  const resolvePropCosmetic = (st, propId, category, propKey, fallback) => {
    const activePropId = st.activePropertyId || 'kos_utama';
    const prevCos = previewCosmeticRef.current;
    if (prevCos && prevCos.category === category && activePropId === propId) {
      return prevCos.id;
    }
    if (category === 'wall' && previewPaintRef.current && activePropId === propId) {
      return previewPaintRef.current;
    }
    return st.properties?.[propId]?.[propKey] || fallback;
  };

  const callbacksRef = useRef({
    onSelectRoom,
    onClickLockedFloor,
    onOpenModal,
    onSelectLot,
  });
  callbacksRef.current = {
    onSelectRoom,
    onClickLockedFloor,
    onOpenModal,
    onSelectLot,
  };

  // Exact 1:1 resetCamera framing on Kos Utama bounding box Bt (matches live papikos ~0.68 zoom on 1280x800)
  const computeResetCamera = (viewW, viewH, snap = false) => {
    const st = stateRef.current;
    const topFloor = Math.max(4, st.properties?.kos_utama?.floors || 1);
    const Bt = bounds3D(0, KOS_W + STAIR_W, 0, ROOM_DIM.d, -12, topFloor * FLOOR_STRIDE + 70);
    const insetsTop = viewW >= 700 ? 94 : 88;
    const insetsBottom = viewW >= 700 ? 86 : 78;
    const availH = Math.max(240, viewH - insetsTop - insetsBottom);
    const fit =
      viewW >= 700
        ? Math.min((viewW * 0.88) / Bt.w, (availH * 0.94) / Bt.h)
        : Math.min((viewW * 0.86) / Bt.w, (availH * 0.86) / Bt.h);
    const zoom = clampVal(fit, 0.38, 1.15);
    const cx = (Bt.minX + Bt.maxX) * 0.5;
    const cy = (Bt.minY + Bt.maxY) * 0.5;
    const screenCx = viewW * 0.5;
    const screenCy = insetsTop + availH * 0.5;

    const cam = cameraRef.current;
    cam.targetZoom = zoom;
    cam.targetX = screenCx - cx * zoom;
    cam.targetY = screenCy - cy * zoom;
    clampCameraTarget(cam, viewW, viewH);

    if (snap || !cam.initialized) {
      cam.zoom = cam.targetZoom;
      cam.x = cam.targetX;
      cam.y = cam.targetY;
      cam.initialized = true;
    }
  };

  // Apply upper-floor alpha cutaway & camera focus when focusedRoom changes
  const syncFloorCutawayFade = () => {
    const focus = focusedRoomRef.current;
    for (const [propId, floorMap] of Object.entries(floorContainersRef.current)) {
      let focusFloor = null;
      const prop = stateRef.current.properties?.[propId];
      const ownedFl = prop?.floors || 1;
      if (focus && focus.propertyId === propId) {
        const room = prop?.rooms?.find((r) => r.id === focus.roomId || r.code === focus.roomId);
        if (room) focusFloor = room.floor;
      }

      for (const [flStr, cont] of Object.entries(floorMap)) {
        if (!cont || cont.destroyed) continue;
        const fl = Number(flStr);
        const faded = focusFloor !== null && fl > focusFloor;
        if (faded) {
          const isLockedUpper = fl > ownedFl;
          cont.visible = !isLockedUpper;
          cont.alpha = isLockedUpper ? 0 : 0.03;
          cont.eventMode = 'none';
          cont.interactiveChildren = false;
        } else {
          cont.visible = true;
          cont.alpha = 1.0;
          cont.eventMode = 'passive';
          cont.interactiveChildren = true;
        }
      }

      const badgeMap = floorBadgeContainersRef.current[propId] || {};
      for (const [flStr, bCont] of Object.entries(badgeMap)) {
        if (!bCont || bCont.destroyed) continue;
        const fl = Number(flStr);
        const faded = focusFloor !== null && fl > focusFloor;
        bCont.alpha = faded ? 0 : 1.0;
        bCont.visible = !faded;
        bCont.eventMode = faded ? 'none' : 'passive';
        bCont.interactiveChildren = !faded;
      }

      const roofCont = roofContainersRef.current[propId];
      if (roofCont && !roofCont.destroyed) {
        const faded = focusFloor !== null;
        roofCont.visible = !faded;
        roofCont.alpha = faded ? 0 : 1.0;
        roofCont.interactiveChildren = !faded;
      }
    }

    // Dim and disable clicks on ground obstruction labels (e.g. POS SATPAM) while focusedRoom cutaway is active
    for (const node of groundObstructionLabelsRef.current) {
      if (node && !node.destroyed) {
        node.alpha = focus ? 0.25 : 1.0;
        node.eventMode = focus ? 'none' : 'static';
      }
    }
  };

  // Focus camera when focusedRoom opens / changes / closes
  useEffect(() => {
    const container = containerRef.current;
    const vw = container?.clientWidth || window.innerWidth;
    const vh = container?.clientHeight || window.innerHeight;
    const cam = cameraRef.current;

    syncFloorCutawayFade();

    if (focusedRoom) {
      const prop = stateRef.current.properties?.[focusedRoom.propertyId];
      const room = prop?.rooms?.find(
        (r) => r.id === focusedRoom.roomId || r.code === focusedRoom.roomId
      );
      if (room) {
        if (!savedCamRef.current) {
          savedCamRef.current = {
            x: cam.targetX,
            y: cam.targetY,
            zoom: cam.targetZoom,
          };
        }

        let gxCenter = getKosUtamaSlotGx0(room.slot) + 1.5;
        let gyCenter = 2.6;
        let gzCenter = (room.floor - 1) * FLOOR_STRIDE + 58;
        if (focusedRoom.propertyId === 'kos_cabang') {
          gxCenter = 33.5 + (6 - room.slot) * 3.0 + 1.5;
          gyCenter = 2.75;
          gzCenter = (room.floor - 1) * 112 + 48;
        } else if (focusedRoom.propertyId === 'kos_ketiga') {
          gxCenter = -69.0 + (6 - room.slot) * 3.0 + 1.5;
          gyCenter = -6.75;
          gzCenter = (room.floor - 1) * 112 + 48;
        }

        const pt = N(gxCenter, gyCenter, gzCenter);
        const isDesktop = vw >= 769;
        const focusZoom = isDesktop ? 1.62 : 1.22;
        const availCenterX = isDesktop ? Math.max(200, (vw - 376) * 0.5) : vw * 0.5;
        const availCenterY = isDesktop ? vh * 0.52 : vh * 0.34;

        cam.targetZoom = focusZoom;
        cam.targetX = availCenterX - pt.x * focusZoom;
        cam.targetY = availCenterY - pt.y * focusZoom;
        clampCameraTarget(cam, vw, vh);
      }
    } else if (savedCamRef.current) {
      cam.targetZoom = savedCamRef.current.zoom;
      cam.targetX = savedCamRef.current.x;
      cam.targetY = savedCamRef.current.y;
      savedCamRef.current = null;
      clampCameraTarget(cam, vw, vh);
    }
  }, [focusedRoom]);

  // Frame active Kos building cleanly in the upper half above HiasKosSheet (1:1 steps/118!)
  useEffect(() => {
    const container = containerRef.current;
    const vw = container?.clientWidth || window.innerWidth;
    const vh = container?.clientHeight || window.innerHeight;
    const cam = cameraRef.current;

    if (isHiasOpen) {
      if (!hiasSavedCamRef.current) {
        hiasSavedCamRef.current = {
          x: cam.targetX,
          y: cam.targetY,
          zoom: cam.targetZoom,
        };
      }
      const activeProp = state.activePropertyId || 'kos_utama';
      let gx = 10.5;
      let gy = 5.5;
      let gz = 140;
      if (activeProp === 'kos_cabang') {
        gx = 42.5;
        gy = 4.0;
        gz = 110;
      } else if (activeProp === 'kos_ketiga') {
        gx = -60.0;
        gy = -4.5;
        gz = 110;
      }
      const pt = N(gx, gy, gz);
      const hiasZoom = vw >= 769 ? 0.46 : 0.36;
      cam.targetZoom = hiasZoom;
      cam.targetX = vw * 0.5 - pt.x * hiasZoom;
      cam.targetY = vh * 0.27 - pt.y * hiasZoom;
      clampCameraTarget(cam, vw, vh);
    } else if (hiasSavedCamRef.current) {
      cam.targetZoom = hiasSavedCamRef.current.zoom;
      cam.targetX = hiasSavedCamRef.current.x;
      cam.targetY = hiasSavedCamRef.current.y;
      hiasSavedCamRef.current = null;
      clampCameraTarget(cam, vw, vh);
    }
  }, [isHiasOpen, state.activePropertyId]);

  // Focus camera when Menu Jelajah Peta cameraTarget changes
  useEffect(() => {
    const container = containerRef.current;
    const vw = container?.clientWidth || window.innerWidth;
    const vh = container?.clientHeight || window.innerHeight;
    const preset = CAMERA_TARGETS.find((c) => c.id === state.cameraTarget) || CAMERA_TARGETS[0];

    savedCamRef.current = null;

    if (preset.mode === 'reset' || preset.id === 'overview') {
      computeResetCamera(vw, vh, !cameraRef.current.initialized);
      return;
    }

    let gz = preset.gz ?? 40;
    if (preset.id === 'atap') {
      const topFl = Math.max(4, stateRef.current.properties?.kos_utama?.floors || 1);
      gz = topFl * FLOOR_STRIDE + 30;
    }

    const pt = N(preset.gx, preset.gy, gz);
    const cam = cameraRef.current;
    const zoom = vw < 700 ? Math.max(0.28, preset.zoom * 0.85) : preset.zoom;
    cam.targetZoom = zoom;
    cam.targetX = vw * 0.5 - pt.x * zoom;
    cam.targetY = vh * 0.52 - pt.y * zoom;
    clampCameraTarget(cam, vw, vh);
    if (!cam.initialized) {
      cam.zoom = cam.targetZoom;
      cam.x = cam.targetX;
      cam.y = cam.targetY;
      cam.initialized = true;
    }
  }, [state.cameraTarget, state.cameraNonce]);

  // Initialize PixiJS v8 Application once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let destroyed = false;
    let initialized = false;
    let canvasEl = null;
    let resizeObserver = null;
    const app = new Application();

    // Dynamic readable signboard scaling registration (Bh / cl)
    const registerScalable = (node, fontSize, minScale = 1.0, maxScale = 2.2, targetPx = 10) => {
      if (fontSize >= 8) {
        scalableLabelsRef.current.push({ node, fontSize, minScale, maxScale, targetPx });
      }
      return node;
    };

    // World Pill / Badge helper (matches 1:1 flat ge() badge by default: Bungee, radius 3, compact padding, no dark border/shadow)
    const addWorldPill = (parent, gx, gy, gz, opts = {}) => {
      const {
        text = '',
        subText = null,
        bgColor = p.hijauPagar,
        textColor = p.kertas,
        subColor = null,
        borderColor = null,
        borderWidth = 0,
        shadow = false,
        alpha = 1,
        fontSize = 10.5,
        fontFamily = 'Bungee, Arial Black, sans-serif',
        subFontFamily = 'Plus Jakarta Sans, sans-serif',
        paddingX = 5,
        paddingY = 2.2,
        radius = 3,
        anchorY = 0.5,
        minScale = 1.0,
        maxScale = 2.0,
        targetPx = 9.8,
        interactive = false,
        onClick = null,
      } = opts;

      const holder = new Container();
      const pos = N(gx, gy, gz);
      holder.x = pos.x;
      holder.y = pos.y;
      holder.alpha = alpha;

      const t1 = new Text({
        text,
        style: new TextStyle({
          fontFamily,
          fontSize,
          fontWeight: fontFamily.startsWith('Bungee') ? '400' : '800',
          fill: textColor,
          align: 'center',
          letterSpacing: fontFamily.startsWith('Bungee') ? 0.25 : 0,
        }),
      });

      let t2 = null;
      let contentW = t1.width;
      let contentH = t1.height;

      if (subText) {
        t2 = new Text({
          text: subText,
          style: new TextStyle({
            fontFamily: subFontFamily,
            fontSize: Math.max(9, fontSize - 1.2),
            fontWeight: '800',
            fill: subColor ?? textColor,
            align: 'center',
          }),
        });
        contentW = Math.max(t1.width, t2.width);
        contentH = t1.height + t2.height + 1;
      }

      const boxW = contentW + paddingX * 2;
      const boxH = contentH + paddingY * 2;
      const topY = -boxH * anchorY;

      const bg = new Graphics();
      if (shadow) {
        bg.roundRect(-boxW * 0.5, topY + 2, boxW, boxH, radius).fill({ color: p.tinta, alpha: 0.2 });
      }
      bg.roundRect(-boxW * 0.5, topY, boxW, boxH, radius).fill({ color: bgColor });
      if (borderColor !== null && borderWidth > 0) {
        bg.roundRect(-boxW * 0.5, topY, boxW, boxH, radius).stroke({ width: borderWidth, color: borderColor });
      }
      holder.addChild(bg);

      t1.anchor.set(0.5, 0);
      t1.x = 0;
      t1.y = topY + paddingY;
      holder.addChild(t1);

      if (t2) {
        t2.anchor.set(0.5, 0);
        t2.x = 0;
        t2.y = topY + paddingY + t1.height + 1;
        holder.addChild(t2);
      }

      if (interactive && onClick) {
        holder.eventMode = 'static';
        holder.cursor = 'pointer';
        holder.on('pointertap', (e) => {
          e.stopPropagation();
          if (dragMovedRef.current) return;
          onClick();
        });
      }

      parent.addChild(holder);
      return registerScalable(holder, fontSize, minScale, maxScale, targetPx);
    };

    // Dual-pill locked venue badge G0 (dark top pill + crisp white bottom requirement pill matching steps/46!)
    const addLockedVenueBadge = (parent, gx, gy, gz, title, subText, onClick = null) => {
      const holder = new Container();
      const pos = N(gx, gy, gz);
      holder.x = pos.x;
      holder.y = pos.y;

      const tTop = new Text({
        text: `🔒 ${title}`,
        style: new TextStyle({
          fontFamily: 'Bungee, Arial Black, sans-serif',
          fontSize: 10.5,
          fill: p.kuningPapan,
          align: 'center',
        }),
      });
      const tBot = new Text({
        text: subText.toUpperCase(),
        style: new TextStyle({
          fontFamily: 'Bungee, Arial Black, sans-serif',
          fontSize: 9.5,
          fill: p.tinta,
          align: 'center',
        }),
      });

      const wTop = tTop.width + 10;
      const hTop = tTop.height + 4;
      const wBot = tBot.width + 10;
      const hBot = tBot.height + 4;
      const g = new Graphics();
      g.roundRect(-wTop * 0.5, -hTop - 1, wTop, hTop, 3).fill({ color: p.tinta });
      g.roundRect(-wBot * 0.5, 1, wBot, hBot, 3).fill({ color: p.kertas });
      holder.addChild(g);

      tTop.anchor.set(0.5, 0.5);
      tTop.position.set(0, -hTop * 0.5 - 1);
      tBot.anchor.set(0.5, 0.5);
      tBot.position.set(0, hBot * 0.5 + 1);
      holder.addChild(tTop, tBot);

      if (onClick) {
        holder.eventMode = 'static';
        holder.cursor = 'pointer';
        holder.on('pointertap', (e) => {
          e.stopPropagation();
          if (dragMovedRef.current) return;
          onClick();
        });
      }
      parent.addChild(holder);
      return registerScalable(holder, 10.5, 1.0, 2.0, 9.8);
    };

    // Wooden Post Signboard (Xr/Xy 1-post for DIJUAL & Parkir; op/yM 2-post for BUKA WARUNG / TERIMA KOS)
    const addWoodenPostSign = (parent, gPosts, gx, gy, gzBase, opts = {}) => {
      const {
        postH = 44,
        twoPosts = false,
        postSpanGx = 1.6,
        postColor = p.kayuGelap,
        title = 'DIJUAL',
        subText = '',
        bgColor = p.kuningPapan,
        borderColor = p.tinta,
        borderWidth = 2,
        titleColor = p.tinta,
        subColor = p.tinta,
        fontSize = 11.5,
        maxScale = 2.0,
        onClick = null,
      } = opts;

      if (twoPosts) {
        const pL = N(gx + postSpanGx * 0.5, gy, gzBase);
        const pR = N(gx - postSpanGx * 0.5, gy, gzBase);
        gPosts.rect(pL.x - 2, pL.y - postH, 4, postH).fill({ color: postColor });
        gPosts.rect(pR.x - 2, pR.y - postH, 4, postH).fill({ color: postColor });
      } else {
        const pB = N(gx, gy, gzBase);
        gPosts.rect(pB.x - 1.5, pB.y - postH, 3, postH).fill({ color: postColor });
      }

      return addWorldPill(parent, gx, gy, gzBase + postH, {
        text: title,
        subText,
        bgColor,
        textColor: titleColor,
        subColor,
        borderColor,
        borderWidth,
        shadow: false,
        fontSize,
        fontFamily: 'Bungee, Arial Black, sans-serif',
        paddingX: 7,
        paddingY: 4,
        radius: 4,
        anchorY: 1.0,
        minScale: 1.0,
        maxScale,
        interactive: Boolean(onClick),
        onClick,
      });
    };

    // Slanted Asphalt / Concrete Road Decal ($h) using exact Matrix(32/Ra, -16/Ra, 32/Ra, 16/Ra, pos.x, pos.y)
    // Skewed flat block with accent color + 2 crisp thin white edge lines + white Bungee text
    const addRoadDecal = (parent, label, gx, gy, alongGx = true, opts = {}) => {
      const {
        fontSize = 24,
        fill = 0xffffff,
        alpha = 0.96,
        letterSpacing = 1.6,
        bgColor = null,
        padX = 18,
        padY = 7,
        radius = 5,
      } = opts;
      const Ra = Math.hypot(32, 16);
      const pos = N(gx, gy, 0.35);
      const wrap = new Container();
      const txt = new Text({
        text: label,
        style: new TextStyle({
          fontFamily: 'Bungee, Arial Black, sans-serif',
          fontSize,
          fill,
          letterSpacing,
        }),
      });
      txt.anchor.set(0.5, 0.5);
      txt.alpha = alpha;

      if (bgColor !== null) {
        const bg = new Graphics();
        const bw = txt.width + padX * 2;
        const bh = txt.height + padY * 2;
        bg.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, radius).fill({ color: bgColor, alpha: 0.94 });
        // 2 thin white accent border lines along top & bottom edges of road decal block
        bg.beginPath()
          .moveTo(-bw * 0.5 + 4, -bh * 0.5 + 2.2)
          .lineTo(bw * 0.5 - 4, -bh * 0.5 + 2.2)
          .stroke({ width: 1.8, color: 0xffffff, alpha: 0.9 });
        bg.beginPath()
          .moveTo(-bw * 0.5 + 4, bh * 0.5 - 2.2)
          .lineTo(bw * 0.5 - 4, bh * 0.5 - 2.2)
          .stroke({ width: 1.8, color: 0xffffff, alpha: 0.9 });
        wrap.addChild(bg);
      }
      wrap.addChild(txt);

      const mat = alongGx
        ? new Matrix(32 / Ra, -16 / Ra, 32 / Ra, 16 / Ra, pos.x, pos.y)
        : new Matrix(32 / Ra, 16 / Ra, -32 / Ra, 16 / Ra, pos.x, pos.y);
      wrap.setFromMatrix(mat);
      parent.addChild(wrap);
      return wrap;
    };

    // Traffic & Pedestrians state (Angkot, Taksi, Bajaj, Truk, Sedan, Ojol, Motor, Gerobak Bakso)
    const vehicles = [
      { road: 'main', gx: 36, gy: 15.65, dir: -1, speed: 5.2, kind: 'ojol', color: 0x16a34a, pause: 0 },
      { road: 'main', gx: -22, gy: 17.75, dir: 1, speed: 4.5, kind: 'angkot', color: 0x2563eb, pause: 0 },
      { road: 'main', gx: 10, gy: 15.65, dir: -1, speed: 4.8, kind: 'taksi', color: 0xf2c230, pause: 0 },
      { road: 'main', gx: -54, gy: 17.75, dir: 1, speed: 5.4, kind: 'bajaj', color: 0xf2c230, pause: 0 },
      { road: 'main', gx: 44, gy: 17.75, dir: 1, speed: 1.6, kind: 'bakso', color: 0x3b82f6, pause: 0 },
      { road: 'main', gx: -8, gy: 15.65, dir: -1, speed: 4.0, kind: 'truk', color: 0x1f5c4a, pause: 0 },
      { road: 'main', gx: 24, gy: 17.75, dir: 1, speed: 5.0, kind: 'sedan', color: 0xd9573f, pause: 0 },
      { road: 'main', gx: -38, gy: 15.65, dir: -1, speed: 5.6, kind: 'motor', color: 0x0284c7, pause: 0 },
      { road: 'cross', gx: -32.9, gy: -18, dir: 1, speed: 4.1, kind: 'sedan', color: 0xf2c230, pause: 0 },
      { road: 'cross', gx: -31.1, gy: 18, dir: -1, speed: 4.6, kind: 'ojol', color: 0x16a34a, pause: 0 },
    ];

    const walkers = [
      { gx: 18, gy: 13.55, minGx: -26, maxGx: 48, dir: -1, speed: 1.25, shirt: 0xef4444, hijab: false, glasses: true },
      { gx: -4, gy: 13.85, minGx: -26, maxGx: 48, dir: 1, speed: 1.1, shirt: 0x2e7a63, hijab: true, glasses: false },
      { gx: 8, gy: 19.55, minGx: -24, maxGx: 36, dir: -1, speed: 1.05, shirt: 0xf59e0b, hijab: false, glasses: false },
      { gx: 26, gy: 19.75, minGx: -24, maxGx: 36, dir: 1, speed: 1.2, shirt: 0x7c3aed, hijab: false, glasses: true },
      { gx: -60, gy: 13.7, minGx: -72, maxGx: -50, dir: 1, speed: 1.15, shirt: 0x0ea5e9, hijab: false, glasses: false },
      { gx: 18, gy: -5.1, minGx: 11, maxGx: 31, dir: 1, speed: 0.9, shirt: 0xec4899, hijab: true, glasses: false },
    ];

    // Pointer Pan & Pinch/Wheel Zoom handlers
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    const activePointers = new Map();
    let lastPinchDist = null;

    const onPointerDown = (e) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 1) {
        isDragging = true;
        dragMovedRef.current = false;
        startX = e.clientX;
        startY = e.clientY;
        lastX = e.clientX;
        lastY = e.clientY;
      } else if (activePointers.size === 2) {
        isDragging = false;
        dragMovedRef.current = true;
        const pts = [...activePointers.values()];
        lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      }
    };

    const onPointerMove = (e) => {
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      const cam = cameraRef.current;
      const vw = container.clientWidth || window.innerWidth;
      const vh = container.clientHeight || window.innerHeight;

      if (activePointers.size === 2 && lastPinchDist) {
        dragMovedRef.current = true;
        const pts = [...activePointers.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) * 0.5;
        const midY = (pts[0].y + pts[1].y) * 0.5;
        const rect = container.getBoundingClientRect();
        const mx = midX - rect.left;
        const my = midY - rect.top;
        const oldZoom = cam.targetZoom;
        const factor = dist / Math.max(12, lastPinchDist);
        lastPinchDist = dist;
        const nextZoom = clampVal(oldZoom * factor, 0.28, 2.5);
        const worldX = (mx - cam.targetX) / oldZoom;
        const worldY = (my - cam.targetY) / oldZoom;
        cam.targetZoom = nextZoom;
        cam.targetX = mx - worldX * nextZoom;
        cam.targetY = my - worldY * nextZoom;
        clampCameraTarget(cam, vw, vh);
        cam.zoom = cam.targetZoom;
        cam.x = cam.targetX;
        cam.y = cam.targetY;
        return;
      }

      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 6) {
        dragMovedRef.current = true;
      }
      lastX = e.clientX;
      lastY = e.clientY;
      cam.targetX += dx;
      cam.targetY += dy;
      clampCameraTarget(cam, vw, vh);
      cam.x = cam.targetX;
      cam.y = cam.targetY;
    };

    const onPointerUp = (e) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) lastPinchDist = null;
      if (activePointers.size === 0) isDragging = false;
    };

    const onWheel = (e) => {
      e.preventDefault();
      const cam = cameraRef.current;
      const vw = container.clientWidth || window.innerWidth;
      const vh = container.clientHeight || window.innerHeight;
      const rect = container.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const oldZoom = cam.targetZoom;
      const nextZoom = clampVal(oldZoom * (e.deltaY > 0 ? 0.9 : 1.11), 0.28, 2.5);
      const worldX = (mx - cam.targetX) / oldZoom;
      const worldY = (my - cam.targetY) / oldZoom;
      cam.targetZoom = nextZoom;
      cam.targetX = mx - worldX * nextZoom;
      cam.targetY = my - worldY * nextZoom;
      clampCameraTarget(cam, vw, vh);
    };

    (async () => {
      try {
        await app.init({
          backgroundAlpha: 0,
          antialias: true,
          resolution: Math.min(window.devicePixelRatio || 1, 2),
          autoDensity: true,
          resizeTo: container,
        });
        initialized = true;
      } catch (err) {
        console.error('Gagal menginisialisasi PixiJS v8:', err);
        return;
      }

      if (destroyed) {
        app.destroy({ removeView: true }, { children: true, context: true, style: true });
        return;
      }

      canvasEl = app.canvas;
      container.innerHTML = '';
      container.appendChild(canvasEl);
      appRef.current = app;

      const world = new Container();
      const staticLayer = new Container();
      const dynamicLayer = new Container();
      world.addChild(staticLayer);
      world.addChild(dynamicLayer);
      app.stage.addChild(world);

      worldRef.current = world;
      staticLayerRef.current = staticLayer;
      dynamicLayerRef.current = dynamicLayer;

      // Exact initial framing on Kos Utama Bt
      computeResetCamera(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight, true);

      canvasEl.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
      canvasEl.addEventListener('wheel', onWheel, { passive: false });

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => {
          if (destroyed) return;
          const vw = container.clientWidth || window.innerWidth;
          const vh = container.clientHeight || window.innerHeight;
          clampCameraTarget(cameraRef.current, vw, vh);
        });
        resizeObserver.observe(container);
      }

      // Dynamic animated layer children
      const dynG = new Graphics();
      const trafficContainer = new Container();
      trafficContainer.sortableChildren = true;
      const dropsContainer = new Container();
      const courierEmoji = new Text({
        text: '📦',
        style: new TextStyle({ fontSize: 13 }),
      });
      courierEmoji.anchor.set(0.5);
      courierEmoji.visible = false;

      dynamicLayer.addChild(dynG);
      dynamicLayer.addChild(trafficContainer);
      dynamicLayer.addChild(courierEmoji);
      dynamicLayer.addChild(dropsContainer);

      // Load 1:1 vector SVG vehicle & cat textures asynchronously (data URIs, zero network)
      const trafficTextures = {};
      let catFrames = null;
      const vehicleSprites = vehicles.map(() => {
        const sp = new Sprite(Texture.EMPTY);
        sp.anchor.set(0.5, 0.88);
        sp.visible = false;
        trafficContainer.addChild(sp);
        return sp;
      });
      const catSprite = new Sprite(Texture.EMPTY);
      catSprite.anchor.set(0.5, 0.9);
      catSprite.visible = false;
      trafficContainer.addChild(catSprite);

      Promise.all([
        decodeSvgFrames(makeOjolSvg('food', 0, '#c8463d', '#56655f')).then((f) => { trafficTextures.ojol = f[0]; }),
        decodeSvgFrames(makeOjolSvg('passenger', 1, '#2f5d8a', '#1d2a26')).then((f) => { trafficTextures.ojolPass = f[0]; }),
        decodeSvgFrames(makeMotorSvg('#c8463d', '#f2f2f2', '#2f6fb5', 2)).then((f) => { trafficTextures.motor = f[0]; }),
        decodeSvgFrames(makeSedanSvg('#5c6f8a')).then((f) => { trafficTextures.sedan = f[0]; }),
        decodeSvgFrames(makeSedanSvg('#b23b33')).then((f) => { trafficTextures.sedanRed = f[0]; }),
        decodeSvgFrames(makeAngkotSvg('#3f8fb0', '#f2c230')).then((f) => { trafficTextures.angkot = f[0]; }),
        decodeSvgFrames(makeGerobakSvg('BAKSO', '#c8463d', 1)).then((f) => { trafficTextures.bakso = f[0]; }),
        decodeSvgFrames(TAKSI_SVG).then((f) => { trafficTextures.taksi = f[0]; }),
        decodeSvgFrames(BAJAJ_SVG).then((f) => { trafficTextures.bajaj = f[0]; }),
        decodeSvgFrames(TRUK_SVG).then((f) => { trafficTextures.truk = f[0]; }),
        decodeSvgFrames(makeCatSvg(), 2).then((f) => { catFrames = f; }),
      ]).catch(() => {});

      let lastDropSig = '';
      let lastScaledZoom = -1;
      let animTime = 0;

      app.ticker.add((ticker) => {
        if (destroyed) return;
        const dt = Math.min(0.06, ticker.deltaTime / 60);
        animTime += dt;
        const st = stateRef.current;
        const cam = cameraRef.current;

        // Smooth camera interpolation
        cam.x += (cam.targetX - cam.x) * 0.16;
        cam.y += (cam.targetY - cam.y) * 0.16;
        cam.zoom += (cam.targetZoom - cam.zoom) * 0.16;
        world.x = cam.x;
        world.y = cam.y;
        world.scale.set(cam.zoom);

        // Dynamic Readable Signboard Scaling (Bh / cl) + Zoom-Out Overview Map Pills
        if (Math.abs(cam.zoom - lastScaledZoom) > 0.002) {
          lastScaledZoom = cam.zoom;
          const list = scalableLabelsRef.current;
          for (let i = 0; i < list.length; i += 1) {
            const item = list[i];
            if (!item.node || item.node.destroyed) continue;
            const targetPx = item.targetPx ?? 10;
            const sc = clampVal(targetPx / (item.fontSize * cam.zoom), item.minScale, item.maxScale);
            item.node.scale.set(sc);
          }
          const overviewAlpha = clampVal((0.52 - cam.zoom) / 0.12, 0, 1);
          const zList = zoomOutLabelsRef.current;
          for (let i = 0; i < zList.length; i += 1) {
            const node = zList[i];
            if (node && !node.destroyed) {
              node.visible = overviewAlpha > 0.02;
              node.alpha = overviewAlpha;
            }
          }
          for (const dropChip of dropsContainer.children) {
            if (!dropChip.destroyed) {
              const dSc = clampVal(10 / (11 * cam.zoom), 1.0, 2.0);
              dropChip.scale.set(dSc);
            }
          }
        }

        dynG.clear();
        courierEmoji.visible = false;
        const simFactor = st.speed === 0 ? 0.15 : Math.min(2.2, 0.8 + st.speed * 0.2);

        // 1. Animated Lake Shimmer, Bobbing Wooden Boat & Swimming White Ducks
        for (let i = 0; i < 14; i += 1) {
          const rx = -18 + i * 5.2;
          const ry = shorelineGy(rx) + 3.2 + (i % 3) * 2.8;
          const rp = N(rx, ry, 0);
          const wave = Math.sin(animTime * 2.2 + i * 0.8) * 6;
          dynG
            .beginPath()
            .moveTo(rp.x - 11 + wave, rp.y)
            .quadraticCurveTo(rp.x + wave, rp.y - 2.5, rp.x + 11 + wave, rp.y)
            .stroke({ width: 1.5, color: p.kertas, alpha: 0.26 + Math.sin(animTime * 2 + i) * 0.12 });
        }

        // White ducks swimming in open water near pier (gx = 11.6..17.4)
        for (let d = 0; d < 3; d += 1) {
          const dgx = 12.4 + d * 2.1 + Math.sin(animTime * 0.6 + d * 2) * 0.8;
          const dgy = 26.2 + (d % 2) * 1.5 + Math.cos(animTime * 0.5 + d) * 0.6;
          const dp = N(dgx, dgy, 0);
          dynG.ellipse(dp.x, dp.y + 1, 6, 3).fill({ color: p.airTerang, alpha: 0.45 });
          dynG.ellipse(dp.x, dp.y - 2, 5, 3.2).fill({ color: p.kertas }).stroke({ width: 0.8, color: p.tinta, alpha: 0.4 });
          dynG.circle(dp.x + 4, dp.y - 5.5, 2.5).fill({ color: p.kertas });
          dynG.poly([dp.x + 6, dp.y - 6, dp.x + 9, dp.y - 5, dp.x + 6, dp.y - 4]).fill({ color: 0xf59e0b });
        }

        // Bobbing wooden rowboat near fishing dock
        {
          const bgx = 12.2 + Math.sin(animTime * 0.4) * 0.35;
          const bgy = 26.8 + Math.cos(animTime * 0.5) * 0.2;
          const bob = Math.sin(animTime * 2.4) * 1.5;
          S(
            dynG,
            [
              [bgx - 0.8, bgy - 0.35, bob],
              [bgx + 0.8, bgy - 0.35, bob],
              [bgx + 1.05, bgy, bob + 4],
              [bgx + 0.8, bgy + 0.35, bob],
              [bgx - 0.8, bgy + 0.35, bob],
              [bgx - 1.05, bgy, bob + 4],
            ],
            p.kayu,
            1,
            true
          );
          S(
            dynG,
            [
              [bgx - 0.6, bgy - 0.22, bob + 3],
              [bgx + 0.6, bgy - 0.22, bob + 3],
              [bgx + 0.6, bgy + 0.22, bob + 3],
              [bgx - 0.6, bgy + 0.22, bob + 3],
            ],
            p.kayuGelap,
            1,
            false
          );
        }

        // 2. Taman Warga Fountain Water Spray at exact center (f = 16.8, g = -7.65)
        {
          const fc = N(16.8, -7.65, 16);
          const hSpray = 11 + Math.sin(animTime * 6) * 2.5;
          dynG.beginPath().moveTo(fc.x, fc.y).lineTo(fc.x, fc.y - hSpray).stroke({ width: 2.4, color: p.airTerang, alpha: 0.88 });
          for (let a = -1; a <= 1; a += 2) {
            dynG
              .beginPath()
              .moveTo(fc.x, fc.y - hSpray)
              .quadraticCurveTo(fc.x + a * 7, fc.y - hSpray - 2, fc.x + a * 11, fc.y + 1)
              .stroke({ width: 1.5, color: p.kertas, alpha: 0.72 });
          }
        }

        // 3. Road Vehicles (1:1 Isometric-Skewed Vector SVG Sprites: Ojol, Angkot 05, Taksi, Bajaj, Truk, Sedan, Motor, Gerobak Bakso)
        const baseVehScale = 1.12 / SVG_RASTER_SCALE;
        for (let vi = 0; vi < vehicles.length; vi += 1) {
          const v = vehicles[vi];
          const vSp = vehicleSprites[vi];
          if (v.pause > 0) {
            v.pause -= dt;
          } else if (v.road === 'main') {
            v.gx += v.dir * v.speed * dt * simFactor;
            if (v.kind === 'ojol' && Math.abs(v.gx - 17.5) < 0.18 && Math.sin(animTime * 0.7) > 0.35) {
              v.pause = 2.4;
              v.gx = 17.5;
            }
            if (v.gx < -74.5) v.gx = 53.5;
            if (v.gx > 53.5) v.gx = -74.5;
          } else {
            v.gy += v.dir * v.speed * dt * simFactor;
            if (v.gy > 21.5) v.gy = -21.5;
            if (v.gy < -21.5) v.gy = 21.5;
          }

          const texKey =
            v.kind === 'sedan' && v.road === 'main'
              ? 'sedanRed'
              : v.kind === 'ojol' && v.road === 'cross'
                ? 'ojolPass'
                : v.kind;
          const tex = trafficTextures[texKey] || trafficTextures[v.kind];
          const vp = N(v.gx, v.gy, 0);

          if (tex) {
            vSp.texture = tex;
            vSp.visible = true;
            vSp.position.set(vp.x, vp.y + 3);
            vSp.zIndex = vp.y;
            if (v.road === 'main') {
              const flip = v.dir < 0 ? 1 : -1;
              vSp.scale.set(flip * baseVehScale, baseVehScale);
              vSp.skew.set(0, -ISO_ROAD_SKEW);
            } else {
              const flip = v.dir > 0 ? 1 : -1;
              vSp.scale.set(flip * baseVehScale, baseVehScale);
              vSp.skew.set(0, ISO_ROAD_SKEW);
            }
            dynG.ellipse(vp.x, vp.y + 2, 16, 6.5).fill({ color: p.tinta, alpha: 0.2 });
            if (st.isNight && v.kind !== 'bakso') {
              const hx = v.road === 'main' ? v.gx + v.dir * 0.9 : v.gx;
              const hy = v.road === 'main' ? v.gy : v.gy + v.dir * 0.9;
              const hp = N(hx, hy, 4);
              dynG.ellipse(hp.x, hp.y, 16, 8).fill({ color: 0xfff3b0, alpha: 0.26 });
            }
            if (v.kind === 'ojol' && v.pause > 0) {
              dynG.roundRect(vp.x - 11, vp.y - 48, 22, 17, 6).fill({ color: p.kertas }).stroke({ width: 1.4, color: p.hijauPagar });
              courierEmoji.x = vp.x;
              courierEmoji.y = vp.y - 39.5;
              courierEmoji.visible = true;
            }
          } else {
            vSp.visible = false;
          }
        }

        // 4. Adorable Black-Outlined Chibi Pedestrians (~1.32x scale), Staff Patrol, Cat & Roaming Pets
        const skinPalette = [0xf7d9b5, 0xeebf92, 0xcf955f, 0xf4cda5];
        const drawChibiPerson = (gTarget, px, py, bob, shirtCol, hairCol = 0x222629, pantsCol = 0x334155, hatCol = null, opts = {}) => {
          const skinCol = skinPalette[(opts.seed || 0) % skinPalette.length];
          gTarget.ellipse(px, py + 1.5, 6.8, 3.1).fill({ color: p.tinta, alpha: 0.24 });
          // Legs & white sneakers
          gTarget.roundRect(px - 3.9, py - 8.2 - bob * 0.5, 3.2, 7.6, 1.2).fill({ color: pantsCol }).stroke({ width: 1.2, color: p.tinta });
          gTarget.roundRect(px + 0.7, py - 8.2 - bob * 0.5, 3.2, 7.6, 1.2).fill({ color: pantsCol }).stroke({ width: 1.2, color: p.tinta });
          gTarget.ellipse(px - 2.3, py - 0.4 - bob * 0.5, 2.2, 1.2).fill({ color: 0xffffff }).stroke({ width: 1.0, color: p.tinta });
          gTarget.ellipse(px + 2.3, py - 0.4 - bob * 0.5, 2.2, 1.2).fill({ color: 0xffffff }).stroke({ width: 1.0, color: p.tinta });
          // Torso / shirt + white V-collar
          gTarget.roundRect(px - 5.6, py - 19.6 - bob, 11.2, 12.2, 3.8).fill({ color: shirtCol }).stroke({ width: 1.4, color: p.tinta });
          gTarget.poly([px - 2.2, py - 19.4 - bob, px, py - 16.4 - bob, px + 2.2, py - 19.4 - bob]).fill({ color: 0xffffff });
          // Hijab hood OR rounded head + hair crown (PixiJS v8 safe .beginPath().arc())
          if (opts.hijab) {
            gTarget.circle(px, py - 26.2 - bob, 7.2).fill({ color: shirtCol }).stroke({ width: 1.35, color: p.tinta });
            gTarget.circle(px, py - 25.8 - bob, 5.6).fill({ color: skinCol }).stroke({ width: 1.1, color: p.tinta });
          } else {
            gTarget.circle(px, py - 26.5 - bob, 6.6).fill({ color: skinCol }).stroke({ width: 1.4, color: p.tinta });
            gTarget.beginPath().arc(px, py - 27.5 - bob, 6.7, Math.PI * 0.92, Math.PI * 2.08, false).fill({ color: hairCol }).stroke({ width: 1.15, color: p.tinta });
          }
          // Cute chibi dot eyes + soft pink blush
          gTarget.circle(px - 2.1, py - 25.8 - bob, 1.1).fill({ color: p.tinta });
          gTarget.circle(px + 2.1, py - 25.8 - bob, 1.1).fill({ color: p.tinta });
          gTarget.circle(px - 3.6, py - 24.4 - bob, 1.1).fill({ color: 0xf48fb1, alpha: 0.55 });
          gTarget.circle(px + 3.6, py - 24.4 - bob, 1.1).fill({ color: 0xf48fb1, alpha: 0.55 });
          if (opts.glasses) {
            gTarget.circle(px - 2.1, py - 25.8 - bob, 1.9).stroke({ width: 0.9, color: p.tinta });
            gTarget.circle(px + 2.1, py - 25.8 - bob, 1.9).stroke({ width: 0.9, color: p.tinta });
          }
          if (hatCol !== null) {
            gTarget.roundRect(px - 6.6, py - 33.6 - bob, 13.2, 3.8, 1.8).fill({ color: hatCol }).stroke({ width: 1.15, color: p.tinta });
          }
        };

        const walkerHairCols = [0x1f2937, 0x451a03, 0x27272a, 0x3b2f2f, 0x1e293b, 0x5c3a21];
        for (let i = 0; i < walkers.length; i += 1) {
          const w = walkers[i];
          w.gx += w.dir * w.speed * dt * simFactor;
          if (w.gx > w.maxGx) { w.gx = w.maxGx; w.dir = -1; }
          if (w.gx < w.minGx) { w.gx = w.minGx; w.dir = 1; }
          const wp = N(w.gx, w.gy, 0);
          const bob = Math.abs(Math.sin(animTime * 7 + i * 1.3)) * 2.4;
          drawChibiPerson(dynG, wp.x, wp.y, bob, w.shirt, walkerHairCols[i % walkerHairCols.length], 0x334155, null, {
            seed: i,
            hijab: w.hijab,
            glasses: w.glasses,
          });
        }

        // Neighborhood wandering stray orange cat along front sidewalk (1:1 2-frame t7() SVG sprite!)
        {
          const catPhase = animTime * 0.32;
          const catGx = 2.0 + Math.sin(catPhase) * 9.5;
          const catDir = Math.cos(catPhase) >= 0 ? 1 : -1;
          const catGy = 13.65;
          const catP = N(catGx, catGy, 0);
          if (catFrames && catFrames.length === 2) {
            catSprite.visible = true;
            catSprite.texture = catFrames[Math.floor(animTime * 6) % 2];
            catSprite.position.set(catP.x, catP.y + 1);
            catSprite.zIndex = catP.y;
            const cFlip = catDir < 0 ? 1 : -1;
            const cScale = 1.05 / SVG_RASTER_SCALE;
            catSprite.scale.set(cFlip * cScale, cScale);
            catSprite.skew.set(0, -ISO_ROAD_SKEW);
          } else {
            catSprite.visible = false;
          }
        }

        // Cleaning Service Team sweeping front terrace when csCount > 0
        const csCount = st.staffTeams?.cleaner?.count || (st.staff?.cleaner ? 1 : 0);
        if (csCount > 0) {
          const walkerCount = csCount >= 3 ? 2 : 1;
          for (let ci = 0; ci < walkerCount; ci += 1) {
            const csGx = 10.5 + Math.sin(animTime * 0.55 + ci * 2.6) * 7.5;
            const csGy = 6.2 + ci * 0.35;
            const cp = N(csGx, csGy, 0);
            const bob = Math.abs(Math.sin(animTime * 6 + ci)) * 1.8;
            drawChibiPerson(dynG, cp.x, cp.y, bob, 0x0ea5e9, 0x1e293b, 0x1e3a8a);
            const sweep = Math.sin(animTime * 8 + ci) * 4;
            dynG.beginPath().moveTo(cp.x + 4, cp.y - 12).lineTo(cp.x + 8 + sweep, cp.y + 1).stroke({ width: 1.8, color: p.kayu });
          }
        }

        // Security Guard Team patrolling near Pos Satpam & gate when guardCount > 0
        const guardCount = st.staffTeams?.guard?.count || (st.staff?.guard ? 1 : 0);
        if (guardCount > 0) {
          const gdGx = 17.5 + Math.sin(animTime * 0.45) * 1.8;
          const gp = N(gdGx, 11.7, 0);
          drawChibiPerson(dynG, gp.x, gp.y, 0, 0x1e3a8a, 0x0f172a, 0x0f172a, 0x0f172a);
        }

        // Roaming Yard Pets
        const activePets = st.cosmetics?.activePets || [];
        const petColors = {
          kucing_oyen: 0xf59e0b,
          anjing_shiba: 0xd97706,
          kelinci_putih: 0xf8fafc,
          burung_lovebird: 0x22c55e,
          kura_kura: 0x65a30d,
          ikan_koi: 0xf97316,
        };
        for (let idx = 0; idx < activePets.length; idx += 1) {
          const petId = activePets[idx];
          const pgx = 12.0 + Math.sin(animTime * 0.8 + idx * 2.2) * 4.5;
          const pgy = 6.3 + Math.cos(animTime * 0.65 + idx * 1.7) * 0.55;
          const pp = N(pgx, pgy, 0);
          const hop = Math.abs(Math.sin(animTime * 6 + idx)) * 2;
          const col = petColors[petId] || 0xf59e0b;
          dynG.ellipse(pp.x, pp.y + 1, 5, 2.5).fill({ color: p.tinta, alpha: 0.2 });
          dynG.ellipse(pp.x, pp.y - 4 - hop, 5.5, 3.8).fill({ color: col }).stroke({ width: 1.0, color: p.tinta });
          dynG.circle(pp.x + 4, pp.y - 7 - hop, 3.2).fill({ color: col }).stroke({ width: 1.0, color: p.tinta });
        }

        // 5. Night Streetlamp Soft Warm Glow Halos & RGB Gamer Room Glow (exact 1:1 papikos lamp pools!)
        if (st.isNight) {
          const lampSpots = [
            [-64, 14.3, 1], [-52, 14.3, 1], [-42, 14.3, 1], [-22, 14.3, 1], [-10, 14.3, 1], [2, 14.3, 1], [14, 14.3, 1], [26, 14.3, 1], [40, 14.3, 1],
            [-64, 20.4, -1], [-48, 20.4, -1], [-18, 20.4, -1], [6, 20.4, -1], [20, 20.4, -1], [38, 20.4, -1], [48, 20.4, -1],
            [-29.65, 4.0, 1], [-34.35, -6.0, -1], [28.65, 34.05, -1],
          ];
          for (const [lx, ly, arm] of lampSpots) {
            const tip = N(lx, ly + arm * 0.48, 78);
            const gnd = N(lx, ly + arm * 0.55, 0);
            dynG.ellipse(tip.x, tip.y + 1, 16, 10).fill({ color: 0xfef3a8, alpha: 0.52 });
            dynG.ellipse(tip.x, tip.y, 8, 5).fill({ color: 0xfffce0, alpha: 0.82 });
            dynG.ellipse(gnd.x, gnd.y + 2, 22, 11).fill({ color: 0xffe57f, alpha: st.visualHD ? 0.16 : 0.1 });
          }

          if (st.visualHD) {
            const kosUtama = st.properties?.kos_utama;
            const focus = focusedRoomRef.current;
            const focusFl =
              focus?.propertyId === 'kos_utama'
                ? kosUtama?.rooms?.find((r) => r.id === focus.roomId || r.code === focus.roomId)?.floor ?? null
                : null;
            for (const room of kosUtama?.rooms || []) {
              if (!room.unlocked || !room.tenant?.rgbWindow) continue;
              if (focusFl !== null && room.floor > focusFl) continue;
              const gx0 = getKosUtamaSlotGx0(room.slot);
              const z0 = (room.floor - 1) * FLOOR_STRIDE;
              const wp = N(gx0 + 2.15, 0.2, z0 + 66);
              const rgb = [0xff2a85, 0x00e5ff, 0xa855f7, 0x22c55e][Math.floor(animTime * 2.5 + room.slot) % 4];
              dynG.circle(wp.x, wp.y, 20).fill({ color: rgb, alpha: 0.24 });
            }
          }
        }

        // 6. Floating Money Drops (legacy moneyDrops + room.accrued + lot.accrued)
        const virtualDrops = [];
        for (const drop of st.moneyDrops || []) {
          virtualDrops.push({
            key: `drop_${drop.id}`,
            label: drop.label || formatShortRp(drop.amount || 0),
            gx: drop.gx,
            gy: drop.gy,
            gz: drop.gz ?? 46,
            onTap: () => gameStore.collectDrop(drop.id),
          });
        }

        const focus = focusedRoomRef.current;
        for (const prop of Object.values(st.properties || {})) {
          if (!prop.owned) continue;
          const focusFl =
            focus?.propertyId === prop.id
              ? prop.rooms?.find((r) => r.id === focus.roomId || r.code === focus.roomId)?.floor ?? null
              : null;
          for (const room of prop.rooms || []) {
            if (!room.unlocked || !room.tenant) continue;
            if ((room.tenant.arrears || 0) > 0 || room.tenant.menunggak) continue;
            const amt = Math.round(room.accrued || 0);
            if (amt < 1000) continue;
            if (focusFl !== null && room.floor > focusFl) continue;

            let gx = getKosUtamaSlotGx0(room.slot) + 1.5;
            let gy = 2.6;
            let gz = (room.floor - 1) * FLOOR_STRIDE + 84;
            if (prop.id === 'kos_cabang') {
              gx = 33.5 + (6 - room.slot) * 3.0 + 1.5;
              gy = 2.75;
              gz = (room.floor - 1) * 112 + 78;
            } else if (prop.id === 'kos_ketiga') {
              gx = -69.0 + (6 - room.slot) * 3.0 + 1.5;
              gy = -6.75;
              gz = (room.floor - 1) * 112 + 78;
            }

            const propIdCopy = prop.id;
            const roomIdCopy = room.id;
            virtualDrops.push({
              key: `room_${propIdCopy}_${roomIdCopy}`,
              label: formatShortRp(amt),
              gx,
              gy,
              gz,
              onTap: () => gameStore.collectRoomAccrued(propIdCopy, roomIdCopy),
            });
          }
        }

        for (const lot of st.landLots || []) {
          if (!lot.owned || !lot.businessId) continue;
          const amt = Math.round(lot.accrued || 0);
          if (amt < 1000) continue;
          const lotIdCopy = lot.id;
          virtualDrops.push({
            key: `lot_${lotIdCopy}`,
            label: formatShortRp(amt),
            gx: (lot.gx0 + lot.gx1) * 0.5,
            gy: (lot.gy0 + lot.gy1) * 0.5,
            gz: 96,
            onTap: () => gameStore.collectLotAccrued(lotIdCopy),
          });
        }

        const sig = virtualDrops.map((d) => `${d.key}:${d.label}`).join('|');
        if (sig !== lastDropSig) {
          lastDropSig = sig;
          dropsContainer.removeChildren().forEach((c) => c.destroy({ children: true, context: true, style: true }));
          const curScale = clampVal(10 / (11 * cam.zoom), 1.0, 2.0);
          for (let idx = 0; idx < virtualDrops.length; idx += 1) {
            const drop = virtualDrops[idx];
            const holder = new Container();
            const pos = N(drop.gx, drop.gy, drop.gz);
            holder.x = pos.x;
            holder.y = pos.y;
            holder._baseY = pos.y;
            holder._phase = idx * 1.15;

            const txt = new Text({
              text: `💰 ${drop.label}`,
              style: new TextStyle({
                fontFamily: 'IBM Plex Mono, Plus Jakarta Sans, monospace',
                fontSize: 11,
                fontWeight: '700',
                fill: p.tinta,
              }),
            });
            txt.anchor.set(0.5, 0.5);
            const bw = txt.width + 16;
            const bh = txt.height + 8;
            const bg = new Graphics();
            bg.roundRect(-bw * 0.5, -bh * 0.5 + 2, bw, bh, 999).fill({ color: 0x7d5c3b, alpha: 0.7 });
            bg.roundRect(-bw * 0.5, -bh * 0.5, bw, bh, 999)
              .fill({ color: p.kuningPapan })
              .stroke({ width: 1.8, color: p.hijauPagar });
            holder.addChild(bg);
            holder.addChild(txt);
            holder.scale.set(curScale);
            holder.eventMode = 'static';
            holder.cursor = 'pointer';
            holder.on('pointerdown', (e) => {
              e.stopPropagation();
            });
            holder.on('pointertap', (e) => {
              e.stopPropagation();
              if (dragMovedRef.current) return;
              drop.onTap();
            });
            dropsContainer.addChild(holder);
          }
        }

        for (const chip of dropsContainer.children) {
          chip.y = (chip._baseY || chip.y) + Math.sin(animTime * 3.0 + (chip._phase || 0)) * 4;
        }
      });

      rebuildStaticWorld();
    })();

    // ========================================================================
    // Full 1:1 Static World Builder
    // ========================================================================
    function rebuildStaticWorld() {
      const staticLayer = staticLayerRef.current;
      if (!staticLayer || destroyed) return;

      staticLayer.removeChildren().forEach((c) => c.destroy({ children: true, context: true, style: true }));
      scalableLabelsRef.current = [];
      zoomOutLabelsRef.current = [];
      groundObstructionLabelsRef.current = [];
      floorContainersRef.current = { kos_utama: {}, kos_cabang: {}, kos_ketiga: {} };
      floorBadgeContainersRef.current = { kos_utama: {}, kos_cabang: {}, kos_ketiga: {} };
      roofContainersRef.current = {};

      const st = stateRef.current;
      const cb = callbacksRef.current;
      const isNight = Boolean(st.isNight);

      const groundLayer = new Container();
      const lockedPerimeterLayer = new Container();
      const rowBLayer = new Container();
      const rowALayer = new Container();
      const midZonesLayer = new Container();
      const kosUtamaLayer = new Container();
      const frontYardLotsLayer = new Container();
      const kosBadgeLayer = new Container();
      const lockedEdgeLeftLayer = new Container();
      const lakesideLayer = new Container();
      const topWorldBadgesLayer = new Container();

      staticLayer.addChild(groundLayer);
      staticLayer.addChild(lockedPerimeterLayer);
      staticLayer.addChild(rowBLayer);
      staticLayer.addChild(rowALayer);
      staticLayer.addChild(midZonesLayer);
      staticLayer.addChild(kosUtamaLayer);
      staticLayer.addChild(frontYardLotsLayer);
      staticLayer.addChild(kosBadgeLayer);
      staticLayer.addChild(lockedEdgeLeftLayer);
      staticLayer.addChild(lakesideLayer);
      staticLayer.addChild(topWorldBadgesLayer);

      const gGround = new Graphics();
      groundLayer.addChild(gGround);

      const tintNight = (hex, amt = 0.45) => (isNight ? mixColor(hex, 0x1a2c2b, amt) : hex);
      const grassCol = tintNight(p.rumput, 0.45);
      const grassBCol = tintNight(p.rumputB, 0.45);
      const grassPeremCol = tintNight(p.rumputPerempatan, 0.45);
      const grassCCol = tintNight(p.rumputC, 0.45);
      const grassDanauCol = tintNight(p.rumputDanau, 0.45);
      const lockedGroundCol = isNight ? mixColor(p.kunciTanah, 0x182226, 0.5) : p.kunciTanah;
      const roadCol = isNight ? 0x292e2c : p.aspal;
      const sidewalkCol = isNight ? mixColor(p.trotoar, 0x263238, 0.35) : p.trotoar;
      const betonCol = isNight ? mixColor(p.beton, 0x263238, 0.38) : p.beton;
      const betonGarisCol = isNight ? mixColor(p.betonGaris, 0x3b484e, 0.45) : p.betonGaris;
      const waterCol = isNight ? mixColor(p.air, 0x132b42, 0.48) : p.air;
      const waterDeepCol = isNight ? mixColor(p.airDalam, 0x0e2236, 0.52) : p.airDalam;
      const waterEdgeCol = isNight ? mixColor(p.airTepi, 0x1a3954, 0.45) : p.airTepi;
      const G = WORLD_GRID_SPEC;

      // ----------------------------------------------------------------------
      // 1. CITY PERIMETER GROUND + LAKE + ROADS (H_, IS, Rh, TS)
      // Leave area outside [-88.5..67.4, -34.0..23.0] transparent so daytime sky #bfe7fb shines cleanly on zoom-out!
      // ----------------------------------------------------------------------
      S(gGround, [[-400, 23.0, 0], [400, 23.0, 0], [400, 400, 0], [-400, 400, 0]], waterDeepCol, 1, false);
      S(gGround, [[-400, 23.0, 0.01], [400, 23.0, 0.01], [400, 35.5, 0.01], [-400, 35.5, 0.01]], waterCol, 1, false);

      // Locked outer perimeter ground ONLY where locked buildings stand (-88.5..67.4, -34.0..23.0)
      S(gGround, [[-88.5, -34.0, 0], [67.4, -34.0, 0], [67.4, 23.0, 0], [-88.5, 23.0, 0]], lockedGroundCol, 1, false);

      // Distinct 1:1 PapiKos District Grass Zones
      // Blok B grass (gy = -22 .. -1.2)
      S(gGround, [[-28.0, -22.0, 0.02], [54.4, -22.0, 0.02], [54.4, -1.2, 0.02], [-28.0, -1.2, 0.02]], grassBCol, 1, false);
      // Blok A grass (gy = -1.2 .. 12.7)
      S(gGround, [[-28.0, -1.2, 0.02], [54.4, -1.2, 0.02], [54.4, 12.7, 0.02], [-28.0, 12.7, 0.02]], grassCol, 1, false);
      // 150 deterministic dappled grass patches & 3-blade grass tufts across Blok A/B lawn (1:1 rM()!)
      {
        const gDark = tintNight(p.rumputGelap, 0.45);
        const gLight = tintNight(p.rumputTerang, 0.45);
        const gBlade = tintNight(0x4d8f44, 0.45);
        for (let w = 0; w < 150; w += 1) {
          const gxPatch = -26.5 + fe(w * 3 + 1) * 79.0;
          const gyPatch = -20.5 + fe(w * 3 + 2) * 32.5;
          const pt = N(gxPatch, gyPatch, 0.03);
          if (w % 3 === 0) {
            gGround.beginPath().moveTo(pt.x - 3, pt.y).lineTo(pt.x - 4, pt.y - 5).stroke({ color: gBlade, width: 1.2, alpha: 0.5 });
            gGround.beginPath().moveTo(pt.x, pt.y).lineTo(pt.x, pt.y - 6).stroke({ color: gBlade, width: 1.2, alpha: 0.5 });
            gGround.beginPath().moveTo(pt.x + 3, pt.y).lineTo(pt.x + 4, pt.y - 5).stroke({ color: gBlade, width: 1.2, alpha: 0.5 });
          } else {
            gGround.ellipse(pt.x, pt.y, 16 + fe(w) * 16, 6 + fe(w + 7) * 5).fill({ color: w % 3 === 1 ? gDark : gLight, alpha: 0.38 });
          }
        }
      }
      // Perempatan grass (gx = -47.5 .. -28.0, gy = -22 .. 12.7)
      S(gGround, [[-47.5, -22.0, 0.02], [-28.0, -22.0, 0.02], [-28.0, 12.7, 0.02], [-47.5, 12.7, 0.02]], grassPeremCol, 1, false);
      // Blok C grass (gx = -75.5 .. -47.5, gy = -22 .. 12.7)
      S(gGround, [[-75.5, -22.0, 0.02], [-47.5, -22.0, 0.02], [-47.5, 12.7, 0.02], [-75.5, 12.7, 0.02]], grassCCol, 1, false);
      // Far verge lawn backing & Tepi Danau peninsula grass (gx = 17.4 .. 39.9)
      S(gGround, [[-75.5, 20.7, 0.02], [54.4, 20.7, 0.02], [54.4, 23.2, 0.02], [-75.5, 23.2, 0.02]], grassCol, 1, false);
      S(gGround, [[17.4, 20.7, 0.03], [39.9, 20.7, 0.03], [39.9, 29.6, 0.03], [17.4, 29.6, 0.03]], grassDanauCol, 1, false);

      // Smooth Shoreline & Layered Lake (TS): dry sand, wet sand, 3 water depths, 130 ripples, 26 rocks, 30 reeds, 14 lilies, 8 ducks
      const shoreSteps = 92;
      const gxStart = -88.5;
      const gxEnd = 67.4;
      const sandPoly = [];
      const wetSandPoly = [];
      const shallowPoly = [];
      const mainWaterPoly = [];
      for (let i = 0; i <= shoreSteps; i += 1) {
        const gx = gxStart + (i / shoreSteps) * (gxEnd - gxStart);
        const sy = shorelineGy(gx);
        sandPoly.push([gx, sy - 0.65, 0.03]);
        wetSandPoly.push([gx, sy - 0.18, 0.035]);
        shallowPoly.push([gx, sy + 0.16, 0.04]);
        mainWaterPoly.push([gx, sy + 0.95, 0.045]);
      }
      sandPoly.push([gxEnd, 140, 0.03], [gxStart, 140, 0.03]);
      wetSandPoly.push([gxEnd, 140, 0.035], [gxStart, 140, 0.035]);
      shallowPoly.push([gxEnd, 140, 0.04], [gxStart, 140, 0.04]);
      mainWaterPoly.push([gxEnd, 140, 0.045], [gxStart, 140, 0.045]);

      S(gGround, sandPoly, tintNight(p.pasir, 0.4), 1, false);
      S(gGround, wetSandPoly, tintNight(p.pasirBasah, 0.42), 1, false);
      S(gGround, shallowPoly, waterEdgeCol, 1, false);
      S(gGround, mainWaterPoly, waterCol, 1, false);
      S(gGround, [[gxStart, 35.5, 0.05], [gxEnd, 35.5, 0.05], [gxEnd, 140, 0.05], [gxStart, 140, 0.05]], waterDeepCol, 0.78, false);

      // 130 deterministic water ripple arcs across lake
      for (let r = 0; r < 130; r += 1) {
        const rgx = -104 + fe(r * 3.17 + 1) * 184;
        const minGy = shorelineGy(rgx) + 1.3;
        const rgy = minGy + fe(r * 5.71 + 7) * 58;
        const rp = N(rgx, rgy, 0.06);
        const rw = 7 + fe(r * 2.3) * 6;
        gGround
          .beginPath()
          .moveTo(rp.x - rw, rp.y)
          .quadraticCurveTo(rp.x, rp.y - 2.1, rp.x + rw, rp.y)
          .stroke({ width: 1.2, color: p.airTerang, alpha: 0.36 + fe(r * 1.9) * 0.14 });
      }

      // 26 shoreline rocks along shorelineGy
      for (let rk = 0; rk < 26; rk += 1) {
        const rgx = -76 + (rk / 25) * 134 + (fe(rk * 4.3) - 0.5) * 2.5;
        if ((rgx > 0.5 && rgx < 9.5) || (rgx > 26.8 && rgx < 30.6)) continue;
        const rgy = shorelineGy(rgx) - 0.15 + (fe(rk * 7.1) - 0.5) * 0.4;
        drawShoreRock(gGround, rgx, rgy, 4.2 + fe(rk * 2.9) * 3.6);
      }

      // 30 shoreline reed clumps (ilalang)
      for (let rd = 0; rd < 30; rd += 1) {
        const rgx = -78 + (rd / 29) * 138 + (fe(rd * 6.13) - 0.5) * 2.2;
        if ((rgx > 0.2 && rgx < 9.6) || (rgx > 20.0 && rgx < 37.2)) continue;
        const rgy = shorelineGy(rgx) - 0.35;
        drawReedClump(gGround, rgx, rgy, 0.82 + fe(rd * 3.7) * 0.35);
      }

      // 14 lily pads + pink lotus flowers on lake water
      const lilySpots = [
        [-22, 26.2, true], [-14.5, 25.6, false], [-7.5, 26.4, true], [-3.2, 25.4, false],
        [10.2, 25.5, true], [12.4, 26.8, false], [15.0, 25.7, true], [17.8, 27.2, false],
        [23.2, 31.4, true], [25.6, 32.8, false], [32.4, 31.6, true], [35.4, 30.5, false],
        [39.2, 27.6, true], [41.8, 28.8, true],
      ];
      for (const [lx, ly, hasFlower] of lilySpots) {
        const lp = N(lx, ly, 0.08);
        gGround.ellipse(lp.x, lp.y, 9.0, 4.6).fill({ color: p.teratai }).stroke({ width: 0.9, color: 0x2d6a3e });
        gGround.poly([lp.x, lp.y, lp.x + 8.2, lp.y - 1.4, lp.x + 8.2, lp.y + 1.4]).fill({ color: waterCol, alpha: 0.95 });
        if (hasFlower) {
          gGround.circle(lp.x - 1.2, lp.y - 2.0, 2.9).fill({ color: 0xf472b6 });
          gGround.circle(lp.x + 1.3, lp.y - 1.6, 2.4).fill({ color: 0xf9a8d4 });
          gGround.circle(lp.x, lp.y - 2.4, 1.3).fill({ color: 0xfef08a });
        }
      }

      // 8 white ducks floating on lake
      const staticDucks = [
        [-18.5, 27.8], [-9.2, 28.6], [11.5, 29.2], [14.8, 28.1],
        [22.4, 33.6], [33.8, 33.2], [38.2, 30.2], [40.8, 32.0],
      ];
      for (const [dx, dy] of staticDucks) {
        const dp = N(dx, dy, 0.09);
        gGround.ellipse(dp.x, dp.y + 1, 5.5, 2.6).fill({ color: p.airTerang, alpha: 0.45 });
        gGround.ellipse(dp.x, dp.y - 1.8, 4.6, 2.9).fill({ color: p.kertas }).stroke({ width: 0.7, color: p.tinta, alpha: 0.35 });
        gGround.circle(dp.x + 3.6, dp.y - 4.8, 2.2).fill({ color: p.kertas });
        gGround.poly([dp.x + 5.2, dp.y - 5.2, dp.x + 8.0, dp.y - 4.4, dp.x + 5.2, dp.y - 3.6]).fill({ color: 0xf59e0b });
      }

      // Gang Beton 2 (between Row B and Row A: gy = -14.7 .. -12.0, gx = -75.5 .. 54.4)
      S(gGround, [[-75.5, -14.7, 0.06], [54.4, -14.7, 0.06], [54.4, -12.0, 0.06], [-75.5, -12.0, 0.06]], betonCol, 1, false);
      {
        const e1a = N(-75.5, -14.65, 0.09);
        const e1b = N(54.4, -14.65, 0.09);
        const e2a = N(-75.5, -12.05, 0.09);
        const e2b = N(54.4, -12.05, 0.09);
        const emA = N(-75.5, -13.35, 0.09);
        const emB = N(54.4, -13.35, 0.09);
        gGround.beginPath().moveTo(e1a.x, e1a.y).lineTo(e1b.x, e1b.y).stroke({ width: 1.1, color: betonGarisCol, alpha: 0.78 });
        gGround.beginPath().moveTo(e2a.x, e2a.y).lineTo(e2b.x, e2b.y).stroke({ width: 1.1, color: betonGarisCol, alpha: 0.78 });
        gGround.beginPath().moveTo(emA.x, emA.y).lineTo(emB.x, emB.y).stroke({ width: 0.9, color: betonGarisCol, alpha: 0.55 });
        for (let jx = -74; jx <= 54; jx += 2.4) {
          const ja = N(jx, -14.65, 0.09);
          const jb = N(jx, -12.05, 0.09);
          gGround.beginPath().moveTo(ja.x, ja.y).lineTo(jb.x, jb.y).stroke({ width: 1.0, color: betonGarisCol, alpha: 0.72 });
        }
      }

      // Gang Beton 1 (between Row A and Front Row: gy = -4.2 .. -1.2, gx = -28.0 .. 54.4)
      S(gGround, [[-28.0, -4.2, 0.07], [54.4, -4.2, 0.07], [54.4, -1.2, 0.07], [-28.0, -1.2, 0.07]], betonCol, 1, false);
      {
        const ba1 = N(-28.0, -4.15, 0.1);
        const ba2 = N(54.4, -4.15, 0.1);
        const bb1 = N(-28.0, -1.25, 0.1);
        const bb2 = N(54.4, -1.25, 0.1);
        const bm1 = N(-28.0, -2.7, 0.1);
        const bm2 = N(54.4, -2.7, 0.1);
        gGround.beginPath().moveTo(ba1.x, ba1.y).lineTo(ba2.x, ba2.y).stroke({ width: 1.1, color: betonGarisCol, alpha: 0.78 });
        gGround.beginPath().moveTo(bb1.x, bb1.y).lineTo(bb2.x, bb2.y).stroke({ width: 1.1, color: betonGarisCol, alpha: 0.78 });
        gGround.beginPath().moveTo(bm1.x, bm1.y).lineTo(bm2.x, bm2.y).stroke({ width: 0.9, color: betonGarisCol, alpha: 0.52 });
        for (let jx = -27; jx <= 54; jx += 2.4) {
          const ja = N(jx, -4.15, 0.1);
          const jb = N(jx, -1.25, 0.1);
          gGround.beginPath().moveTo(ja.x, ja.y).lineTo(jb.x, jb.y).stroke({ width: 1.0, color: betonGarisCol, alpha: 0.72 });
        }
      }

      // Blok C vertical concrete entry lane (gx = -50.5 .. -47.5, gy = -22 .. 12.7) & horizontal inner lane (gy = -2.6 .. -0.8)
      S(gGround, [[-50.5, -22.0, 0.08], [-47.5, -22.0, 0.08], [-47.5, 12.7, 0.08], [-50.5, 12.7, 0.08]], betonCol, 1, false);
      for (let jy = -21; jy <= 12; jy += 2.2) {
        const a = N(-50.45, jy, 0.1);
        const b = N(-47.55, jy, 0.1);
        gGround.beginPath().moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 1.0, color: betonGarisCol, alpha: 0.72 });
      }
      S(gGround, [[-75.5, -2.6, 0.08], [-50.5, -2.6, 0.08], [-50.5, -0.8, 0.08], [-75.5, -0.8, 0.08]], betonCol, 1, false);
      for (let jx = -74.5; jx <= -51.0; jx += 2.4) {
        const a = N(jx, -2.55, 0.1);
        const b = N(jx, -0.85, 0.1);
        gGround.beginPath().moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 0.9, color: betonGarisCol, alpha: 0.68 });
      }

      // Corner Block ubinPerempatan courtyard (gx = -47.0 .. -36.1, gy = -0.4 .. 12.7)
      S(gGround, [[-47.0, -0.4, 0.07], [-36.1, -0.4, 0.07], [-36.1, 12.7, 0.07], [-47.0, 12.7, 0.07]], tintNight(p.ubinPerempatan, 0.35), 1, true, p.tinta, 0.18);

      // Service access paths between Bioskop/Commons (-8.6..-7.8) and Warung/Kos Kedua (30.2..33.3)
      S(gGround, [[-8.6, -1.2, 0.07], [-7.8, -1.2, 0.07], [-7.8, 12.7, 0.07], [-8.6, 12.7, 0.07]], betonCol, 1, false);
      S(gGround, [[30.2, -1.2, 0.07], [33.3, -1.2, 0.07], [33.3, 7.1, 0.07], [30.2, 7.1, 0.07]], betonCol, 1, false);

      // Main Front Boulevard (gx = -88.5 .. 67.4): near sidewalk (12.7..14.7), asphalt (14.7..18.7), far sidewalk (18.7..20.7)
      S(gGround, [[-88.5, 12.7, 0.08], [67.4, 12.7, 0.08], [67.4, 20.7, 0.08], [-88.5, 20.7, 0.08]], sidewalkCol, 1, false);
      S(gGround, [[-88.5, 14.7, 0.1], [67.4, 14.7, 0.1], [67.4, 18.7, 0.1], [-88.5, 18.7, 0.1]], roadCol, 1, false);

      // Sidewalk District Accent Color Strips (1:1 PapiKos)
      // Blok A accent green (#1f5c4a)
      S(gGround, [[-28.0, 12.72, 0.12], [54.4, 12.72, 0.12], [54.4, 13.06, 0.12], [-28.0, 13.06, 0.12]], p.aksenA, 0.92, false);
      // Perempatan accent purple (#6d4a93)
      S(gGround, [[-47.5, 12.72, 0.12], [-36.0, 12.72, 0.12], [-36.0, 13.06, 0.12], [-47.5, 13.06, 0.12]], p.aksenPerempatan, 0.92, false);
      // Blok C accent red (#c8463d)
      S(gGround, [[-75.5, 12.72, 0.12], [-47.5, 12.72, 0.12], [-47.5, 13.06, 0.12], [-75.5, 13.06, 0.12]], p.aksenC, 0.92, false);
      // Tepi Danau accent ocean blue (#1c6fb0) on far sidewalk
      S(gGround, [[18.2, 20.34, 0.12], [39.1, 20.34, 0.12], [39.1, 20.68, 0.12], [18.2, 20.68, 0.12]], p.aksenDanau, 0.92, false);

      // Sidewalk Paving Seams (1-tile spacing) & Alternating Black-and-White Indonesian Road Curbs (1:1 xp/bp!)
      for (let kx = -75; kx < 54; kx += 1) {
        if (kx > -36 && kx < -28) continue;
        const p1 = N(kx, 12.86, 0.12);
        const p2 = N(kx, 14.52, 0.12);
        gGround.beginPath().moveTo(p1.x, p1.y).lineTo(p2.x, p2.y).stroke({ width: 0.85, color: p.tinta, alpha: 0.09 });
        const p3 = N(kx, 18.88, 0.12);
        const p4 = N(kx, 20.66, 0.12);
        gGround.beginPath().moveTo(p3.x, p3.y).lineTo(p4.x, p4.y).stroke({ width: 0.85, color: p.tinta, alpha: 0.09 });
      }
      for (const [segA, segB] of [[-88, -36], [-28, 67]]) {
        for (let cx = segA; cx < segB; cx += 1) {
          const curbCol = Math.abs(cx) % 2 === 0 ? p.tinta : p.kertas;
          S(gGround, [[cx, 14.52, 0.14], [cx + 1, 14.52, 0.14], [cx + 1, 14.7, 0.14], [cx, 14.7, 0.14]], curbCol, 1, false);
          S(gGround, [[cx, 18.7, 0.14], [cx + 1, 18.7, 0.14], [cx + 1, 18.88, 0.14], [cx, 18.88, 0.14]], curbCol, 1, false);
        }
        // Subtle asphalt gutter shadow strip
        S(gGround, [[segA, 14.7, 0.13], [segB, 14.7, 0.13], [segB, 14.84, 0.13], [segA, 14.84, 0.13]], p.tinta, 0.22, false);
      }

      // Main Boulevard dashed centerline (gy = 16.7, 1-tile dash every 2 tiles in warm #e8e4d8)
      for (let dx = -76; dx <= 54; dx += 2) {
        if ((dx > -36.5 && dx < -27.5) || (dx > 26.8 && dx < 30.2)) continue;
        S(gGround, [[dx, 16.65, 0.15], [dx + 1.0, 16.65, 0.15], [dx + 1.0, 16.75, 0.15], [dx, 16.75, 0.15]], 0xe8e4d8, 0.92, false);
      }

      // Perempatan Cross-Road (gx = -36..-28, road = -34..-30, gy = -22..22.3) + Black-White Curbs
      S(gGround, [[-36.0, -22.0, 0.09], [-28.0, -22.0, 0.09], [-28.0, 22.3, 0.09], [-36.0, 22.3, 0.09]], sidewalkCol, 1, false);
      S(gGround, [[-34.0, -22.0, 0.12], [-30.0, -22.0, 0.12], [-30.0, 22.3, 0.12], [-34.0, 22.3, 0.12]], roadCol, 1, false);
      for (const [cyA, cyB] of [[-22, 14], [19, 22]]) {
        for (let cy = cyA; cy < cyB; cy += 1) {
          const curbCol = Math.abs(cy) % 2 === 0 ? p.tinta : p.kertas;
          S(gGround, [[-34.0, cy, 0.14], [-33.82, cy, 0.14], [-33.82, cy + 1, 0.14], [-34.0, cy + 1, 0.14]], curbCol, 1, false);
          S(gGround, [[-30.18, cy, 0.14], [-30.0, cy, 0.14], [-30.0, cy + 1, 0.14], [-30.18, cy + 1, 0.14]], curbCol, 1, false);
        }
      }
      for (let dy = -22; dy <= 21; dy += 2) {
        if (dy > 13.8 && dy < 19.2) continue;
        S(gGround, [[-32.05, dy, 0.15], [-31.95, dy, 0.15], [-31.95, dy + 1.0, 0.15], [-32.05, dy + 1.0, 0.15]], 0xe8e4d8, 0.9, false);
      }
      // 4 Zebra Crossings at Perempatan + 2 white stop lines on main road & 2 on crossroad
      for (let s = 0; s < 5; s += 1) {
        const zy = 14.95 + s * 0.74;
        S(gGround, [[-35.4, zy, 0.16], [-34.2, zy, 0.16], [-34.2, zy + 0.42, 0.16], [-35.4, zy + 0.42, 0.16]], p.kertas, 0.9, false);
        S(gGround, [[-29.8, zy, 0.16], [-28.6, zy, 0.16], [-28.6, zy + 0.42, 0.16], [-29.8, zy + 0.42, 0.16]], p.kertas, 0.9, false);
        const zx = -33.75 + s * 0.74;
        S(gGround, [[zx, 13.35, 0.16], [zx + 0.42, 13.35, 0.16], [zx + 0.42, 14.5, 0.16], [zx, 14.5, 0.16]], p.kertas, 0.9, false);
        S(gGround, [[zx, 18.9, 0.16], [zx + 0.42, 18.9, 0.16], [zx + 0.42, 20.05, 0.16], [zx, 20.05, 0.16]], p.kertas, 0.9, false);
      }
      // 2 white stop lines on main boulevard approaching Perempatan
      S(gGround, [[-36.1, 16.75, 0.16], [-35.85, 16.75, 0.16], [-35.85, 18.6, 0.16], [-36.1, 18.6, 0.16]], p.kertas, 0.92, false);
      S(gGround, [[-28.15, 14.8, 0.16], [-27.9, 14.8, 0.16], [-27.9, 16.65, 0.16], [-28.15, 16.65, 0.16]], p.kertas, 0.92, false);

      // Pier pedestrian zebra crossing across main boulevard at gx = 27.55 .. 29.75
      for (let s = 0; s < 5; s += 1) {
        const zy = 14.95 + s * 0.74;
        S(gGround, [[27.55, zy, 0.16], [29.75, zy, 0.16], [29.75, zy + 0.42, 0.16], [27.55, zy + 0.42, 0.16]], p.kertas, 0.9, false);
      }

      // Tepi Danau peninsula sandy promenade walkway (gx = 27.6 .. 29.7, gy = 20.7 .. 28.9)
      S(gGround, [[27.6, 20.7, 0.09], [29.7, 20.7, 0.09], [29.7, 28.9, 0.09], [27.6, 28.9, 0.09]], p.tamanJalan, 1, false);

      // Exact 1:1 PapiKos Road Surface Decals ($h: skewed flat accent block + 2 white lines + white Bungee text)
      addRoadDecal(groundLayer, 'BLOK A · KOS UTAMA', 9.7, 15.7, true, { fontSize: 22, bgColor: p.aksenA, padX: 16, padY: 6 });
      addRoadDecal(groundLayer, 'TEPI DANAU', 22.65, 17.7, true, { fontSize: 21, bgColor: p.aksenDanau, padX: 14, padY: 5 });
      addRoadDecal(groundLayer, 'PEREMPATAN', -41.75, 15.7, true, { fontSize: 22, bgColor: p.aksenPerempatan, padX: 16, padY: 6 });
      addRoadDecal(groundLayer, 'BLOK C', -63.0, 15.7, true, { fontSize: 22, bgColor: p.aksenC, padX: 18, padY: 6 });
      addRoadDecal(groundLayer, 'BLOK B', -17.36, -2.85, true, { fontSize: 21, bgColor: p.aksenB, padX: 16, padY: 6 });
      addRoadDecal(groundLayer, 'BLOK B', 36.4, -2.85, true, { fontSize: 21, bgColor: p.aksenB, padX: 16, padY: 6 });

      // ----------------------------------------------------------------------
      // 2. KAWASAN TERKUNCI BELAKANG (CS) & SISI KANAN JAUH (qg gx1)
      // ----------------------------------------------------------------------
      const gLocked = new Graphics();
      lockedPerimeterLayer.addChild(gLocked);

      const drawLockedBlock = (gTarget, gx, gy, w, d, floors, showLock = false, floorH = 54, lockScale = 1.1) => {
        const h = floors * floorH;
        const col = isNight ? 0x2c3438 : p.kunciDinding;
        Ie(gTarget, gx, gy, w, d, 0.32, 0.1);
        T(gTarget, gx, gy, 0, w, d, h, col, {
          topColor: mulColor(col, 1.16),
          rightColor: mulColor(col, 0.92),
          leftColor: mulColor(col, 0.76),
        });
        T(gTarget, gx, gy, h, w, d, 4, mulColor(col, 1.24));

        for (let fl = 0; fl < floors; fl += 1) {
          const wz = fl * floorH + Math.round(floorH * 0.25);
          const wh = Math.round(floorH * 0.44);
          const colsY = Math.max(2, Math.floor(w / 1.8));
          for (let ix = 0; ix < colsY; ix += 1) {
            const wx0 = gx + 0.35 + ix * ((w - 0.7) / colsY);
            const winW = Math.min(0.88, (w - 0.7) / colsY - 0.24);
            S(
              gTarget,
              [
                [wx0, gy + d + 0.02, wz],
                [wx0 + winW, gy + d + 0.02, wz],
                [wx0 + winW, gy + d + 0.02, wz + wh],
                [wx0, gy + d + 0.02, wz + wh],
              ],
              0x2b3337,
              0.92,
              true,
              0x1e2427,
              0.45
            );
          }
          const colsX = Math.max(1, Math.floor(d / 2.0));
          for (let iy = 0; iy < colsX; iy += 1) {
            const wy0 = gy + 0.4 + iy * ((d - 0.8) / colsX);
            const winD = Math.min(0.88, (d - 0.8) / colsX - 0.22);
            S(
              gTarget,
              [
                [gx + w + 0.02, wy0, wz],
                [gx + w + 0.02, wy0 + winD, wz],
                [gx + w + 0.02, wy0 + winD, wz + wh],
                [gx + w + 0.02, wy0, wz + wh],
              ],
              0x252c30,
              0.92,
              true,
              0x1e2427,
              0.45
            );
          }
        }

        if (showLock) {
          drawPadlock(gTarget, gx + w * 0.56, gy + d + 0.15, h * 0.56, lockScale);
        }
      };

      // CS: Locked Back Perimeter (gx = -88.5 .. 67.4, gy = -34.0 .. -21.9, buildingW = 7, spacing = 3, floors 2..5)
      S(gLocked, [[-88.5, -34.0, 0.04], [67.4, -34.0, 0.04], [67.4, -21.9, 0.04], [-88.5, -21.9, 0.04]], lockedGroundCol, 1, false);
      const gLockedFence = new Graphics();
      lockedPerimeterLayer.addChild(gLockedFence);
      {
        const { buildingW, spacing } = G.Ze;
        let bIdx = 0;
        for (let bx = -87.5; bx + buildingW <= 67.0; bx += buildingW + spacing) {
          const fls = 2 + Math.floor(fe(bIdx * 4.7 + 13) * 4); // 2..5 floors
          const hasLock = bIdx % 2 === 1;
          drawLockedBlock(gLocked, bx, -32.8, buildingW, 9.8, fls, hasLock);
          bIdx += 1;
        }
        // Isolated grey perimeter fence along gy = -21.9
        const fa = N(-88.5, -21.9, 14);
        const fb = N(67.4, -21.9, 14);
        const fa2 = N(-88.5, -21.9, 6);
        const fb2 = N(67.4, -21.9, 6);
        gLockedFence.beginPath().moveTo(fa.x, fa.y).lineTo(fb.x, fb.y).stroke({ width: 2.2, color: 0x525c60 });
        gLockedFence.beginPath().moveTo(fa2.x, fa2.y).lineTo(fb2.x, fb2.y).stroke({ width: 1.8, color: 0x647075 });
        for (let fx = -88.0; fx <= 67.0; fx += 2.2) {
          const pb = N(fx, -21.9, 0);
          const pt = N(fx, -21.9, 18);
          gLockedFence.beginPath().moveTo(pb.x, pb.y).lineTo(pt.x, pt.y).stroke({ width: 2.0, color: 0x475257 });
        }
      }
      // 3 Back Perimeter Badges
      for (const bx of [-58.0, 4.0, 42.0]) {
        addWorldPill(lockedPerimeterLayer, bx, -22.6, 172, {
          text: '🔒 KAWASAN BARU · SEGERA HADIR',
          bgColor: 0x2c3539,
          textColor: p.kuningPapan,
          borderColor: p.kuningPapan,
          fontSize: 10.5,
          maxScale: 1.9,
        });
      }

      // qg (gx1): Right Far Locked Edge (gx = -88.5 .. -75.5, gy = -21.0 .. 22.3, 5x4 locked block grid)
      {
        const { blockW, blockD, blockGap } = G.Ze;
        for (let gy = -20.5; gy + blockD <= 21.8; gy += blockD + blockGap) {
          for (let col = 0; col < 2; col += 1) {
            const bx = -87.8 + col * (blockW + 1.2);
            const fls = 2 + Math.floor(fe((bx + gy) * 2.3 + col) * 3);
            drawLockedBlock(gLocked, bx, gy, blockW, blockD, fls, col === 1 && Math.round(gy) % 2 === 0);
          }
        }
        // Isolated grey boundary fence at gx = -75.65
        const fTopA = N(-75.65, -21.0, 16);
        const fTopB = N(-75.65, 22.3, 16);
        gLockedFence.beginPath().moveTo(fTopA.x, fTopA.y).lineTo(fTopB.x, fTopB.y).stroke({ width: 2.2, color: 0x525c60 });
        for (let fy = -21.0; fy <= 22.3; fy += 2.2) {
          const pb = N(-75.65, fy, 0);
          const pt = N(-75.65, fy, 18);
          gLockedFence.beginPath().moveTo(pb.x, pb.y).lineTo(pt.x, pt.y).stroke({ width: 2.0, color: 0x475257 });
        }
        addWorldPill(lockedPerimeterLayer, -82.0, 2.5, 138, {
          text: '🔒 SEGERA HADIR',
          bgColor: 0x2c3539,
          textColor: p.kuningPapan,
          borderColor: p.kuningPapan,
          fontSize: 10.5,
          maxScale: 1.9,
        });
      }

      // Helper to render any of the 15 Kavling DIJUAL / Business plots (T3 + specialized business visuals)
      const renderLandLot = (targetContainer, gTarget, lot) => {
        const gx0 = lot.gx0;
        const gx1 = lot.gx1;
        const gy0 = lot.gy0;
        const gy1 = lot.gy1;
        const w = gx1 - gx0;
        const d = gy1 - gy0;
        const cx = (gx0 + gx1) * 0.5;
        const cy = (gy0 + gy1) * 0.5;

        const hit = new Graphics();
        S(hit, [[gx0, gy0, 0.2], [gx1, gy0, 0.2], [gx1, gy1, 0.2], [gx0, gy1, 0.2]], p.kertas, 0.001, false);
        hit.eventMode = 'static';
        hit.cursor = 'pointer';
        hit.on('pointertap', (e) => {
          e.stopPropagation();
          if (dragMovedRef.current) return;
          cb.onSelectLot?.(lot.id);
        });
        targetContainer.addChild(hit);

        if (!lot.owned) {
          if (lot.zone === 'tepiDanau') {
            // Tepi Danau sandy beach lot (p.pasir) with diamond speckles, pier-side benches, curved palm & front wooden fence (exact steps/384!)
            S(
              gTarget,
              [[gx0, gy0, 0.15], [gx1, gy0, 0.15], [gx1, gy1, 0.15], [gx0, gy1, 0.15]],
              tintNight(p.pasir, 0.35),
              1,
              true,
              p.pasirBasah,
              0.65
            );
            for (let i = 0; i < 12; i += 1) {
              const px = gx0 + 0.55 + fe(cx * 3.7 + i * 2.9) * Math.max(0.8, w - 1.1);
              const py = gy0 + 0.55 + fe(cy * 3.1 + i * 4.1) * Math.max(0.8, d - 1.1);
              const pp = N(px, py, 0.22);
              gTarget.poly([pp.x, pp.y - 2.2, pp.x + 4.2, pp.y, pp.x, pp.y + 2.2, pp.x - 4.2, pp.y]).fill({ color: p.tanah, alpha: 0.45 });
            }
            // Wooden bench facing the pier edge
            const benchGx = lot.id === 'lot_11' ? gx1 - 0.72 : gx0 + 0.22;
            T(gTarget, benchGx, gy1 - 1.35, 0.2, 0.5, 1.25, 6.5, p.kayu);
            // Curved palm tree on outer/back corner
            const palmGx = lot.id === 'lot_11' ? gx0 + 0.85 : gx1 - 0.85;
            drawTree3D(gTarget, palmGx, gy0 + 0.85, 'palem', 0.86);
            // Low wooden post-and-rail fence along lakefront edge gy1 (exact steps/384!)
            const fr1a = N(gx0 + 0.15, gy1 - 0.08, 7);
            const fr1b = N(gx1 - 0.15, gy1 - 0.08, 7);
            const fr2a = N(gx0 + 0.15, gy1 - 0.08, 14);
            const fr2b = N(gx1 - 0.15, gy1 - 0.08, 14);
            gTarget.beginPath().moveTo(fr1a.x, fr1a.y).lineTo(fr1b.x, fr1b.y).stroke({ width: 2, color: p.kayuTerang });
            gTarget.beginPath().moveTo(fr2a.x, fr2a.y).lineTo(fr2b.x, fr2b.y).stroke({ width: 2, color: p.kayuTerang });
            for (let fx = gx0 + 0.2; fx <= gx1 - 0.15; fx += 0.85) {
              const fb = N(fx, gy1 - 0.08, 0);
              const ft = N(fx, gy1 - 0.08, 17);
              gTarget.beginPath().moveTo(fb.x, fb.y).lineTo(ft.x, ft.y).stroke({ width: 2.2, color: p.kayu });
            }
          } else {
            // Unowned standard kavling (T3): soil #b9946a + pebbles + low bamboo front fence + corner tree
            S(gTarget, [[gx0, gy0, 0.15], [gx1, gy0, 0.15], [gx1, gy1, 0.15], [gx0, gy1, 0.15]], p.tanah, 1, true, p.kayuGelap, 0.45);
            for (let i = 0; i < 6; i += 1) {
              const px = gx0 + 0.7 + fe(cx * 3.1 + i * 2.7) * Math.max(0.8, w - 1.4);
              const py = gy0 + 0.7 + fe(cy * 2.9 + i * 3.3) * Math.max(0.8, d - 1.4);
              const pp = N(px, py, 0.2);
              gTarget.ellipse(pp.x, pp.y, 4, 2).fill({ color: p.kayuGelap, alpha: 0.35 });
            }
            drawTree3D(gTarget, gx0 + 0.85, gy0 + 0.85, 'bulat', 0.76);
            const r1a = N(gx0 + 0.15, gy1 - 0.1, 7);
            const r1b = N(gx1 - 0.15, gy1 - 0.1, 7);
            const r2a = N(gx0 + 0.15, gy1 - 0.1, 15);
            const r2b = N(gx1 - 0.15, gy1 - 0.1, 15);
            gTarget.beginPath().moveTo(r1a.x, r1a.y).lineTo(r1b.x, r1b.y).stroke({ width: 2, color: p.kayuTerang });
            gTarget.beginPath().moveTo(r2a.x, r2a.y).lineTo(r2b.x, r2b.y).stroke({ width: 2, color: p.kayuTerang });
            for (let fx = gx0 + 0.2; fx <= gx1 - 0.15; fx += 0.9) {
              const fb = N(fx, gy1 - 0.1, 0);
              const ft = N(fx, gy1 - 0.1, 18);
              gTarget.beginPath().moveTo(fb.x, fb.y).lineTo(ft.x, ft.y).stroke({ width: 2.2, color: p.kayu });
            }
          }

          addWoodenPostSign(targetContainer, gTarget, cx, cy + 0.5, 0, {
            postH: 42,
            twoPosts: false,
            title: 'DIJUAL',
            subText: `${lot.name} · ${formatShortRp(lot.price)}`,
            bgColor: p.kuningPapan,
            borderColor: p.tinta,
            titleColor: p.tinta,
            subColor: p.tinta,
            fontSize: 10.5,
            maxScale: 1.9,
            onClick: () => cb.onSelectLot?.(lot.id),
          });
        } else if (!lot.businessId) {
          S(gTarget, [[gx0, gy0, 0.2], [gx1, gy0, 0.2], [gx1, gy1, 0.2], [gx0, gy1, 0.2]], p.beton, 1, true, p.hijauPagar, 0.7);
          addWoodenPostSign(targetContainer, gTarget, cx, cy, 0, {
            postH: 38,
            twoPosts: false,
            title: 'KAVLING MILIKMU',
            subText: `${lot.name} · Ketuk bangun usaha`,
            bgColor: 0xdff7ea,
            borderColor: p.hijauPagar,
            titleColor: p.hijauPagar,
            fontSize: 10,
            maxScale: 1.85,
            onClick: () => cb.onSelectLot?.(lot.id),
          });
        } else {
          const biz = LOT_BUSINESS_MAP[lot.businessId];
          const lv = Math.max(1, lot.level || 1);
          const floors = Math.min(3, 1 + Math.floor((lv - 1) / 2));
          let bh = floors * 50;

          if (lot.businessId === 'kafeDanau') {
            // Specialized lakeside wooden deck + glass cafe pavilion + colorful lakeside umbrellas
            S(gTarget, [[gx0, gy0, 0.2], [gx1, gy0, 0.2], [gx1, gy1, 0.2], [gx0, gy1, 0.2]], p.dek, 1, true, p.kayuGelap, 0.55);
            bh = 44 + (floors - 1) * 28;
            Ie(gTarget, gx0 + 0.5, gy0 + 0.4, w - 1.0, d * 0.54, 0.25, 0.25);
            T(gTarget, gx0 + 0.5, gy0 + 0.4, 0, w - 1.0, d * 0.54, bh, 0xfff1f2);
            T(gTarget, gx0 + 0.35, gy0 + 0.25, bh, w - 0.7, d * 0.58, 7, 0xec4899);
            S(
              gTarget,
              [
                [gx0 + 0.85, gy0 + d * 0.54 + 0.02, 4],
                [gx1 - 0.85, gy0 + d * 0.54 + 0.02, 4],
                [gx1 - 0.85, gy0 + d * 0.54 + 0.02, bh - 8],
                [gx0 + 0.85, gy0 + d * 0.54 + 0.02, bh - 8],
              ],
              isNight ? 0xfef08a : 0xbae6fd,
              0.88,
              true
            );
            for (const ux of [gx0 + 1.4, gx1 - 1.4]) {
              const up = N(ux, gy1 - 1.0, 0);
              gTarget.ellipse(up.x, up.y - 5, 8, 4).fill({ color: p.kertas });
              gTarget.beginPath().moveTo(up.x, up.y - 5).lineTo(up.x, up.y - 18).stroke({ width: 1.8, color: p.kayuGelap });
              gTarget.ellipse(up.x, up.y - 19, 11, 5.5).fill({ color: 0xf472b6 }).stroke({ width: 1, color: p.kertas });
            }
          } else if (lot.businessId === 'perahu') {
            // Specialized boat rental house + timber landing + colorful canoes
            S(gTarget, [[gx0, gy0, 0.2], [gx1, gy0, 0.2], [gx1, gy1, 0.2], [gx0, gy1, 0.2]], p.dek, 1, true, p.kayuGelap, 0.5);
            bh = 42 + (floors - 1) * 20;
            T(gTarget, gx0 + 0.6, gy0 + 0.4, 0, w - 1.2, d * 0.48, bh, 0xe0f2fe);
            T(gTarget, gx0 + 0.45, gy0 + 0.25, bh, w - 0.9, d * 0.52, 7, 0x0284c7);
            // Parked rental boats
            T(gTarget, gx0 + 0.8, gy1 - 1.6, 0.3, 1.5, 0.6, 5, 0xf59e0b);
            T(gTarget, gx0 + 2.7, gy1 - 1.6, 0.3, 1.5, 0.6, 5, 0x06b6d4);
          } else if (lot.businessId === 'minimarket24') {
            // Specialized 24h convenience store with signature red-blue-yellow fascia stripes
            S(gTarget, [[gx0, gy0, 0.2], [gx1, gy0, 0.2], [gx1, gy1, 0.2], [gx0, gy1, 0.2]], p.ubin, 1, true);
            Ie(gTarget, gx0 + 0.4, gy0 + 0.4, w - 0.8, d - 1.1, 0.3, 0.25);
            T(gTarget, gx0 + 0.4, gy0 + 0.4, 0, w - 0.8, d - 1.1, bh, 0xf8fafc);
            T(gTarget, gx0 + 0.3, gy0 + 0.3, bh, w - 0.6, d - 0.9, 6, 0xdc2626);
            T(gTarget, gx0 + 0.3, gy0 + 0.3, bh + 6, w - 0.6, d - 0.9, 4, 0xfacc15);
            T(gTarget, gx0 + 0.3, gy0 + 0.3, bh + 10, w - 0.6, d - 0.9, 4, 0x2563eb);
            S(
              gTarget,
              [
                [gx0 + 0.8, gy1 - 0.68, 2],
                [gx1 - 0.8, gy1 - 0.68, 2],
                [gx1 - 0.8, gy1 - 0.68, 36],
                [gx0 + 0.8, gy1 - 0.68, 36],
              ],
              isNight ? 0xfef9c3 : 0xdbeafe,
              0.92,
              true
            );
          } else if (lot.businessId === 'coworking') {
            // Modern glass co-working hub with teal mullions & rooftop greenery
            S(gTarget, [[gx0, gy0, 0.2], [gx1, gy0, 0.2], [gx1, gy1, 0.2], [gx0, gy1, 0.2]], p.ubin, 1, true);
            bh = Math.max(66, floors * 54);
            Ie(gTarget, gx0 + 0.4, gy0 + 0.4, w - 0.8, d - 1.1, 0.35, 0.25);
            T(gTarget, gx0 + 0.4, gy0 + 0.4, 0, w - 0.8, d - 1.1, bh, 0x0f766e);
            S(
              gTarget,
              [
                [gx0 + 0.75, gy1 - 0.68, 6],
                [gx1 - 0.75, gy1 - 0.68, 6],
                [gx1 - 0.75, gy1 - 0.68, bh - 8],
                [gx0 + 0.75, gy1 - 0.68, bh - 8],
              ],
              isNight ? 0xfef08a : 0x99f6e4,
              0.84,
              true
            );
            T(gTarget, gx0 + 0.3, gy0 + 0.3, bh, w - 0.6, d - 0.9, 6, 0x134e4a);
            S(gTarget, [[gx0 + 0.7, gy0 + 0.7, bh + 6.5], [gx1 - 0.7, gy0 + 0.7, bh + 6.5], [gx1 - 0.7, gy1 - 1.0, bh + 6.5], [gx0 + 0.7, gy1 - 1.0, bh + 6.5]], 0x4ade80, 0.9, false);
          } else {
            // Standard 3D business ruko
            S(gTarget, [[gx0, gy0, 0.2], [gx1, gy0, 0.2], [gx1, gy1, 0.2], [gx0, gy1, 0.2]], p.ubin, 1, true);
            Ie(gTarget, gx0 + 0.45, gy0 + 0.45, w - 0.9, d - 1.2, 0.3, 0.25);
            T(gTarget, gx0 + 0.45, gy0 + 0.45, 0, w - 0.9, d - 1.2, bh, biz?.color || 0x3b82f6);
            T(gTarget, gx0 + 0.35, gy0 + 0.35, bh, w - 0.7, d - 1.0, 6, biz?.roofColor || 0x1d4ed8);
            S(
              gTarget,
              [
                [gx0 + 0.9, gy1 - 0.72, 2],
                [gx1 - 0.9, gy1 - 0.72, 2],
                [gx1 - 0.9, gy1 - 0.72, 34],
                [gx0 + 0.9, gy1 - 0.72, 34],
              ],
              isNight ? 0xfef08a : 0xdbeafe,
              0.9,
              true
            );
            T(gTarget, gx0 + 0.4, gy1 - 0.75, 35, w - 0.8, 0.55, 5, p.kuningPapan);
          }

          addWorldPill(targetContainer, cx, cy, bh + 18, {
            text: `${biz?.icon || '🏪'} ${biz?.name || 'Usaha'}`,
            subText: `Level ${lv}`,
            bgColor: p.kertas,
            textColor: p.tinta,
            borderColor: p.hijauPagar,
            fontSize: 10.5,
            fontFamily: 'Plus Jakarta Sans, sans-serif',
            maxScale: 1.9,
            interactive: true,
            onClick: () => cb.onSelectLot?.(lot.id),
          });
        }
      };

      // Helper to render owned cutaway Branch Kos (Kos Kedua at 33.5..51.5, 0.5..5.0 & Kos Ketiga at -69..-51, -9..-4.5)
      const renderBranchKos = (targetLayer, propId, gxBase, gyBase, defaultFloors) => {
        const prop = st.properties?.[propId];
        if (!prop?.owned) return;
        const paintId = resolvePropCosmetic(st, propId, 'wall', 'wallPaint', 'mint');
        const paintCfg = WALL_PAINT_MAP[paintId] || WALL_PAINT_MAP.mint;
        const roofColorId = resolvePropCosmetic(st, propId, 'roofColor', 'roofColor', 'putih');
        const roofShapeId = resolvePropCosmetic(st, propId, 'roofShape', 'roofShape', 'datar');
        const signboardId = resolvePropCosmetic(st, propId, 'signboard', 'signboard', 'kuning');
        const roofPal = getRoofColorPalette(roofColorId);
        const signStyle = getSignboardStyle(signboardId);

        const maxFloors = prop.isApartment
          ? FLOOR_BUILD_CONFIG.maxApartmentFloors
          : (prop.maxFloors || defaultFloors);
        const shownFl = prop.isApartment
          ? Math.min(maxFloors, Math.max(defaultFloors, (prop.floors || 1) + 1))
          : Math.max(defaultFloors, prop.floors || 1);
        const flStride = 112;
        const totalW = 18.0; // 6 rooms x 3.0 tiles

        const branchRoot = new Container();
        targetLayer.addChild(branchRoot);

        for (let f = 1; f <= shownFl; f += 1) {
          const z0 = (f - 1) * flStride;
          const flCont = new Container();
          floorContainersRef.current[propId][f] = flCont;
          branchRoot.addChild(flCont);
          const gf = new Graphics();
          flCont.addChild(gf);

          const isFloorBuilt = f <= (prop.floors || 1);
          T(gf, gxBase, gyBase, z0 - 8, totalW, 4.9, 8, p.slab);

          if (!isFloorBuilt) {
            T(gf, gxBase, gyBase, z0, totalW, 4.5, flStride - 8, paintCfg.lockedHex || p.fasadTerkunci);
            drawFacadeWallMotif(gf, gxBase, gxBase + totalW, gyBase + 4.51, z0 + 4, z0 + flStride - 12, paintCfg, f);

            const buildingThisFloor = (st.tukangQueue || []).some(
              (t) => t.type === 'buildFloor' && t.propertyId === propId && t.targetFloor === f
            );
            addWorldPill(flCont, gxBase + totalW * 0.5, gyBase + 4.9, z0 + 62, {
              text: buildingThisFloor ? `🔨 MEMBANGUN LANTAI ${f}` : `TERKUNCI · LANTAI ${f}`,
              bgColor: buildingThisFloor ? p.hijauPagar : p.kunci,
              textColor: p.kertas,
              fontSize: 10,
              interactive: true,
              onClick: () => cb.onClickLockedFloor?.(propId, f),
            });

            if (f === (prop.floors || 1) + 1 && !buildingThisFloor) {
              const nextCfg = FLOOR_BUILD_CONFIG.costByFloor[f];
              if (nextCfg) {
                const sideCost = nextCfg.cost * FLOOR_BUILD_CONFIG.sideFloorCostMultiplier;
                addWorldPill(flCont, gxBase + totalW * 0.5, gyBase + 4.95, z0 + 36, {
                  text: `BANGUN ${formatShortRp(sideCost).toUpperCase()}`,
                  bgColor: p.kuningPapan,
                  textColor: p.tinta,
                  fontSize: 10,
                  interactive: true,
                  onClick: () => cb.onClickLockedFloor?.(propId, f),
                });
              }
            }
          } else {
            for (let slot = 6; slot >= 1; slot -= 1) {
              const rx0 = gxBase + (6 - slot) * 3.0;
              const room = (prop.rooms || []).find((r) => r.floor === f && r.slot === slot);
              if (!room) continue;
              const hitR = new Graphics();
              S(
                hitR,
                [
                  [rx0, gyBase, z0 + 96],
                  [rx0 + 3, gyBase, z0 + 96],
                  [rx0 + 3, gyBase, z0],
                  [rx0 + 3, gyBase + 4.9, z0],
                  [rx0, gyBase + 4.9, z0],
                  [rx0, gyBase + 4.9, z0 + 96],
                ],
                p.kertas,
                0.001,
                false
              );
              hitR.eventMode = 'static';
              hitR.cursor = 'pointer';
              hitR.on('pointertap', (e) => {
                e.stopPropagation();
                if (dragMovedRef.current) return;
                cb.onSelectRoom?.(propId, room.id);
              });
              flCont.addChild(hitR);

              if (room.unlocked) {
                const bBedLv = room.facilities?.goodBed || 0;
                const bBlanketCols = [0xf1ece2, 0xffffff, 0xf3f7ff, 0xdfe8ff, 0xcfe2ff, 0xffe0e8, 0xffffff, 0xe7eff9];
                const bBlanketCol = bBlanketCols[Math.min(bBedLv, 7)];
                S(gf, [[rx0, gyBase, z0], [rx0 + 3, gyBase, z0], [rx0 + 3, gyBase + 4.5, z0], [rx0, gyBase + 4.5, z0]], p.lantaiStandar, 1, true);
                S(gf, [[rx0, gyBase, z0], [rx0 + 3, gyBase, z0], [rx0 + 3, gyBase, z0 + flStride - 8], [rx0, gyBase, z0 + flStride - 8]], p.dindingStandar, 1, true);
                T(gf, rx0 + 1.15, gyBase + 2.35, z0, 1.52, 0.72, 5, 0xfafafa);
                T(gf, rx0 + 1.75, gyBase + 2.34, z0 + 5, 0.92, 0.74, 2, bBlanketCol);
                T(gf, rx0 + 1.25, gyBase + 2.45, z0 + 5, 0.3, 0.52, 4, 0xe9e2f2);
                if (room.tenant) {
                  const tp = N(rx0 + 1.55, gyBase + 2.5, z0);
                  gf.roundRect(tp.x - 4, tp.y - 18, 8, 12, 3).fill({ color: 0x2563eb });
                  gf.circle(tp.x, tp.y - 23, 4).fill({ color: 0xf7d3b0 });
                } else {
                  addWorldPill(flCont, rx0 + 1.5, gyBase + 0.9, z0 + 32, {
                    text: 'KOSONG',
                    bgColor: p.kuningPapan,
                    textColor: p.tinta,
                    fontSize: 9.5,
                    interactive: true,
                    onClick: () => cb.onSelectRoom?.(propId, room.id),
                  });
                }
              } else {
                T(gf, rx0, gyBase, z0, 3.0, 4.5, flStride - 8, paintCfg.darkHex || p.catTembokGelap);
                S(gf, [[rx0 + 1.0, gyBase + 4.52, z0], [rx0 + 2.0, gyBase + 4.52, z0], [rx0 + 2.0, gyBase + 4.52, z0 + 78], [rx0 + 1.0, gyBase + 4.52, z0 + 78]], p.kunci, 1, true);
              }
            }
          }
        }

        const roofC = new Container();
        roofContainersRef.current[propId] = roofC;
        branchRoot.addChild(roofC);
        const gr = new Graphics();
        roofC.addChild(gr);
        T(gr, gxBase, gyBase, shownFl * flStride, totalW, 4.9, 8, roofPal.top, {
          rightColor: roofPal.side,
          leftColor: mulColor(roofPal.side, 0.9),
        });
        const roofExtraH = drawBuildingRoofShape(
          gr,
          gxBase,
          gyBase,
          totalW,
          4.9,
          shownFl * flStride + 8,
          roofShapeId,
          roofPal
        );
        if (signStyle.glowColor !== null) {
          const gp = N(gxBase + totalW * 0.5, gyBase + 4.3, shownFl * flStride + 42 + roofExtraH);
          gr.ellipse(gp.x, gp.y, 44, 15).fill({ color: signStyle.glowColor, alpha: 0.24 });
        }
        addWoodenPostSign(roofC, gr, gxBase + totalW * 0.5, gyBase + 4.3, shownFl * flStride + 8 + roofExtraH, {
          postH: 34,
          twoPosts: true,
          postSpanGx: 2.0,
          title: prop.name.toUpperCase(),
          subText: `${(prop.rooms || []).filter((r) => r.unlocked && r.tenant).length} kamar terisi`,
          bgColor: signStyle.bgColor,
          borderColor: signStyle.borderColor,
          titleColor: signStyle.titleColor,
          subColor: signStyle.subColor,
          fontSize: 10.5,
          onClick: () => cb.onOpenModal?.('kos'),
        });
      };

      const lotById = Object.fromEntries((st.landLots || []).map((l) => [l.id, l]));

      // ----------------------------------------------------------------------
      // 3. ROW B (w3(), gy = -21.0 .. -15.0): Dense Houses, Lot 8 & 9, Lapangan Olahraga (x3)
      // ----------------------------------------------------------------------
      const gRowB = new Graphics();
      rowBLayer.addChild(gRowB);

      const fillRowBHouses = (xStart, xEnd, gy0 = -20.5, gy1 = -15.3) => {
        let cur = xStart;
        let idx = 0;
        while (cur + 3.0 <= xEnd) {
          const r1 = fe(cur * 1.37 + idx * 5.1);
          const r2 = fe(cur * 2.19 + idx * 3.7);
          const r3 = fe(cur * 3.73 + idx * 7.9);
          const w = Math.min(xEnd - cur, 3.0 + r1 * 1.9);
          if (w < 2.8) break;
          const d = (gy1 - gy0) - 0.15 - r2 * 0.45;
          const fls = r3 > 0.42 ? 2 : 1;
          const ci = Math.floor(fe(cur * 4.1 + 11) * p.rumahC.length);
          const ri = Math.floor(fe(cur * 5.3 + 23) * p.atapC.length);
          drawPitchedHouse(gRowB, cur, gy0, w, d, fls, p.rumahC[ci], p.atapC[ri], isNight, Math.abs(Math.round(cur * 7 + idx)));
          const gap = 0.42 + fe(cur * 2.7 + idx) * 0.38;
          if (gap > 0.68 && cur + w + gap * 0.5 < xEnd - 0.4) {
            drawTree3D(gRowB, cur + w + gap * 0.5, gy1 - 0.6, r2 > 0.7 ? 'palem' : 'bulat', 0.72);
          }
          cur += w + gap;
          idx += 1;
        }
      };

      // Blok C Row B houses (gx = -75.0 .. -51.0)
      fillRowBHouses(-75.0, -51.0, -20.6, -15.3);

      // Corner Block Row B: 2 houses (gx = -46.8 .. -36.8, gy = -20.5 .. -15.5)
      drawPitchedHouse(gRowB, -46.8, -20.5, 4.6, 4.9, 2, p.rumahC[4], p.atapC[0], isNight, 101);
      drawPitchedHouse(gRowB, -41.6, -20.5, 4.7, 4.9, 1, p.rumahC[1], p.atapC[2], isNight, 102);

      // Kavling Blok B kanan (lot_8: -28.0 .. -22.5, -20.5 .. -15.0)
      if (lotById.lot_8) renderLandLot(rowBLayer, gRowB, lotById.lot_8);

      // Dense Row B houses between lot_8 and Lapangan Olahraga (-22.0 .. 9.5)
      fillRowBHouses(-22.0, 9.5, -20.6, -15.3);

      // Lapangan Olahraga Multi-Fungsi (x3: EXACT gx = 9.9..21.9, gy = -20.5..-15.1)
      {
        const cgx0 = 9.9;
        const cgx1 = 21.9;
        const cgy0 = -20.5;
        const cgy1 = -15.1;

        // Back wire fence along gy = cgy0 & sides
        const fBackTopA = N(cgx0, cgy0, 26);
        const fBackTopB = N(cgx1, cgy0, 26);
        const fBackMidA = N(cgx0, cgy0, 13);
        const fBackMidB = N(cgx1, cgy0, 13);
        gRowB.beginPath().moveTo(fBackTopA.x, fBackTopA.y).lineTo(fBackTopB.x, fBackTopB.y).stroke({ width: 1.8, color: 0x475569, alpha: 0.78 });
        gRowB.beginPath().moveTo(fBackMidA.x, fBackMidA.y).lineTo(fBackMidB.x, fBackMidB.y).stroke({ width: 1.2, color: 0x64748b, alpha: 0.65 });
        for (let fx = cgx0; fx <= cgx1 + 0.05; fx += 1.5) {
          const pb = N(fx, cgy0, 0);
          const pt = N(fx, cgy0, 26);
          gRowB.beginPath().moveTo(pb.x, pb.y).lineTo(pt.x, pt.y).stroke({ width: 1.3, color: 0x475569, alpha: 0.72 });
        }

        // Terracotta apron (#c98a5e) + green field (#4f9a6a)
        S(gRowB, [[cgx0, cgy0, 0.12], [cgx1, cgy0, 0.12], [cgx1, cgy1, 0.12], [cgx0, cgy1, 0.12]], p.lapanganTepi, 1, true);
        S(gRowB, [[cgx0 + 0.65, cgy0 + 0.55, 0.18], [cgx1 - 0.65, cgy0 + 0.55, 0.18], [cgx1 - 0.65, cgy1 - 0.55, 0.18], [cgx0 + 0.65, cgy1 - 0.55, 0.18]], p.lapangan, 1, false);

        // White futsal lines + center line + center circle + penalty boxes
        const xA = cgx0 + 0.9;
        const xB = cgx1 - 0.9;
        const yA = cgy0 + 0.72;
        const yB = cgy1 - 0.72;
        const xm = (xA + xB) * 0.5;
        const ym = (yA + yB) * 0.5;
        const corners = [N(xA, yA, 0.22), N(xB, yA, 0.22), N(xB, yB, 0.22), N(xA, yB, 0.22)];
        gRowB.poly([corners[0].x, corners[0].y, corners[1].x, corners[1].y, corners[2].x, corners[2].y, corners[3].x, corners[3].y])
          .stroke({ width: 1.6, color: p.kertas, alpha: 0.92 });
        const m1 = N(xm, yA, 0.22);
        const m2 = N(xm, yB, 0.22);
        gRowB.beginPath().moveTo(m1.x, m1.y).lineTo(m2.x, m2.y).stroke({ width: 1.5, color: p.kertas, alpha: 0.92 });
        const mc = N(xm, ym, 0.22);
        gRowB.ellipse(mc.x, mc.y, 22, 11).stroke({ width: 1.5, color: p.kertas, alpha: 0.92 });

        // Yellow badminton court lines in center
        const bCorners = [N(xm - 2.6, ym - 1.15, 0.24), N(xm + 2.6, ym - 1.15, 0.24), N(xm + 2.6, ym + 1.15, 0.24), N(xm - 2.6, ym + 1.15, 0.24)];
        gRowB.poly([bCorners[0].x, bCorners[0].y, bCorners[1].x, bCorners[1].y, bCorners[2].x, bCorners[2].y, bCorners[3].x, bCorners[3].y])
          .stroke({ width: 1.2, color: p.kuningPapan, alpha: 0.9 });
        const bn1 = N(xm, ym - 1.15, 0.24);
        const bn2 = N(xm, ym + 1.15, 0.24);
        gRowB.beginPath().moveTo(bn1.x, bn1.y).lineTo(bn2.x, bn2.y).stroke({ width: 1.4, color: p.kuningPapan, alpha: 0.95 });

        // Penalty boxes & 2 Futsal Goals with white nets
        for (const [hx, dir] of [[xA, 1], [xB, -1]]) {
          const k1 = N(hx, ym - 1.05, 0.22);
          const k2 = N(hx + dir * 1.75, ym - 1.05, 0.22);
          const k3 = N(hx + dir * 1.75, ym + 1.05, 0.22);
          const k4 = N(hx, ym + 1.05, 0.22);
          gRowB.poly([k1.x, k1.y, k2.x, k2.y, k3.x, k3.y, k4.x, k4.y]).stroke({ width: 1.3, color: p.kertas, alpha: 0.88 });

          // Goal frame + net
          const gBackX = hx - dir * 0.45;
          const gp1b = N(hx, ym - 0.65, 0.2);
          const gp1t = N(hx, ym - 0.65, 19);
          const gp2b = N(hx, ym + 0.65, 0.2);
          const gp2t = N(hx, ym + 0.65, 19);
          const gb1 = N(gBackX, ym - 0.65, 0.2);
          const gb2 = N(gBackX, ym + 0.65, 0.2);
          const gb1t = N(gBackX, ym - 0.65, 16);
          const gb2t = N(gBackX, ym + 0.65, 16);
          // Translucent net sides & back
          gRowB.poly([gp1b.x, gp1b.y, gp1t.x, gp1t.y, gb1t.x, gb1t.y, gb1.x, gb1.y]).fill({ color: p.kertas, alpha: 0.28 });
          gRowB.poly([gp2b.x, gp2b.y, gp2t.x, gp2t.y, gb2t.x, gb2t.y, gb2.x, gb2.y]).fill({ color: p.kertas, alpha: 0.28 });
          gRowB.poly([gb1.x, gb1.y, gb1t.x, gb1t.y, gb2t.x, gb2t.y, gb2.x, gb2.y]).fill({ color: p.kertas, alpha: 0.24 });
          // White goal posts & crossbar
          gRowB.beginPath().moveTo(gp1b.x, gp1b.y).lineTo(gp1t.x, gp1t.y).lineTo(gp2t.x, gp2t.y).lineTo(gp2b.x, gp2b.y)
            .stroke({ width: 2.2, color: p.kertas });
          gRowB.beginPath().moveTo(gp1t.x, gp1t.y).lineTo(gb1t.x, gb1t.y).lineTo(gb1.x, gb1.y)
            .stroke({ width: 1.2, color: 0xe2e8f0, alpha: 0.85 });
          gRowB.beginPath().moveTo(gp2t.x, gp2t.y).lineTo(gb2t.x, gb2t.y).lineTo(gb2.x, gb2.y)
            .stroke({ width: 1.2, color: 0xe2e8f0, alpha: 0.85 });
        }

        // 2 Wooden benches on court sideline
        T(gRowB, cgx0 + 2.8, cgy1 - 0.42, 0.2, 1.8, 0.36, 6, p.kayu);
        T(gRowB, cgx1 - 4.6, cgy1 - 0.42, 0.2, 1.8, 0.36, 6, p.kayu);

        // 2 Tall floodlights
        for (const [lx, ly] of [[cgx0 + 0.3, cgy0 + 0.25], [cgx1 - 0.3, cgy0 + 0.25]]) {
          const lb = N(lx, ly, 0);
          const lt = N(lx, ly, 62);
          gRowB.beginPath().moveTo(lb.x, lb.y).lineTo(lt.x, lt.y).stroke({ width: 2.6, color: 0x1e293b });
          gRowB.roundRect(lt.x - 5, lt.y - 3, 10, 5.5, 1.5).fill({ color: isNight ? 0xfef08a : 0xe2e8f0 }).stroke({ width: 1, color: p.tinta, alpha: 0.45 });
        }
      }

      // Signature Row B buildings directly left of Lapangan Olahraga matching live papikos (steps/368):
      // Wide green-roofed hall + brown-roofed wide house + blue-roofed house
      drawPitchedHouse(gRowB, 22.4, -20.5, 7.4, 5.1, 1, 0xd9e0dd, 0x458b4e, isNight, 220);
      drawPitchedHouse(gRowB, 30.3, -20.5, 6.4, 5.1, 1, 0xe7ddcc, 0x7a4f3a, isNight, 222);
      drawPitchedHouse(gRowB, 37.3, -20.5, 4.1, 5.0, 1, 0xe6ded2, 0x3f6f9e, isNight, 224);
      drawTree3D(gRowB, 30.05, -15.3, 'bulat', 0.86);

      // Kavling Blok B kiri (lot_9: 41.9 .. 47.4, -20.5 .. -15.0)
      if (lotById.lot_9) renderLandLot(rowBLayer, gRowB, lotById.lot_9);

      // Far-east Row B house(s) (47.9 .. 54.0)
      fillRowBHouses(47.9, 54.0, -20.6, -15.3);

      // ----------------------------------------------------------------------
      // 4. ROW A (y3(), gy = -10.5 .. -4.5): Blok C Kos Ketiga (U3), Rival (qS), Kampus, Masjid, Taman Warga (g3), Bangunan Tua (b3), Puskesmas, SD Negeri 07
      // ----------------------------------------------------------------------
      const gRowA = new Graphics();
      rowALayer.addChild(gRowA);

      // Blok C Row A house left of Kos Ketiga (gx = -74.9 .. -70.2, gy = -9.8 .. -4.8)
      drawPitchedHouse(gRowA, -74.9, -9.8, 4.7, 5.0, 2, p.rumahC[2], p.atapC[1], isNight, 701);

      // KOS KETIGA (kos_ketiga) at EXACT gx = -69.0 .. -51.0, gy = -9.0 .. -4.5
      {
        const prop3 = st.properties?.kos_ketiga;
        if (!prop3?.owned) {
          // U3(): 2-story 3-bay Ruko 3 Pintu with cream dak roof, thin teal front parapet & canopy, 2 glass windows/bay, toren, 4 potted plants & papanBerlian DIJUAL sign
          const rx = -69.0;
          const ry = -9.0;
          const rw = 18.0;
          const rd = 4.5;
          const rh = 114;
          Ie(gRowA, rx, ry, rw, rd, 0.4, 0.12);
          T(gRowA, rx, ry, 0, rw, rd, rh, p.rukoDinding, {
            topColor: p.rukoDinding,
            rightColor: mulColor(p.rukoDinding, 0.92),
            leftColor: mulColor(p.rukoDinding, 0.84),
          });
          // Flat cream/off-white slab roof (NO bright blue roof!)
          T(gRowA, rx - 0.12, ry - 0.12, rh, rw + 0.24, rd + 0.24, 3.5, p.rukoDinding, {
            topColor: p.rukoDinding,
            rightColor: mulColor(p.rukoDinding, 0.88),
            leftColor: mulColor(p.rukoDinding, 0.82),
          });
          // Thin teal parapet trim ONLY along front top edge (z = rh+3..rh+7)
          T(gRowA, rx - 0.14, ry + rd - 0.18, rh + 3, rw + 0.28, 0.34, 4, p.rukoLis, {
            topColor: mulColor(p.rukoLis, 1.08),
            rightColor: p.rukoLis,
            leftColor: mulColor(p.rukoLis, 0.84),
          });
          // Thin teal canopy at z = 54 above the 3 striped grey rolling doors
          T(gRowA, rx - 0.08, ry + rd - 0.02, 54, rw + 0.16, 0.52, 4, p.rukoLis, {
            topColor: mulColor(p.rukoLis, 1.06),
            rightColor: p.rukoLis,
            leftColor: mulColor(p.rukoLis, 0.84),
          });
          // 3 Bay rolling doors + 2 light-blue glass windows per bay on 2nd floor
          for (let bay = 0; bay < 3; bay += 1) {
            const bx0 = rx + 0.9 + bay * 5.8;
            // Striped grey rolling door (ground floor)
            S(
              gRowA,
              [
                [bx0, ry + rd + 0.02, 0],
                [bx0 + 4.4, ry + rd + 0.02, 0],
                [bx0 + 4.4, ry + rd + 0.02, 48],
                [bx0, ry + rd + 0.02, 48],
              ],
              p.rukoPintu,
              1,
              true,
              p.rukoPintuGaris,
              0.8
            );
            for (let slat = 7; slat < 46; slat += 6.5) {
              const a = N(bx0 + 0.08, ry + rd + 0.04, slat);
              const b = N(bx0 + 4.32, ry + rd + 0.04, slat);
              gRowA.beginPath().moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 1.1, color: p.rukoPintuGaris, alpha: 0.82 });
            }
            // 2 crisp light-blue glass windows per bay on 2nd floor (p.kacaToko)
            for (const wxOff of [0.25, 2.45]) {
              const wx0 = bx0 + wxOff;
              S(
                gRowA,
                [
                  [wx0, ry + rd + 0.02, 68],
                  [wx0 + 1.7, ry + rd + 0.02, 68],
                  [wx0 + 1.7, ry + rd + 0.02, 100],
                  [wx0, ry + rd + 0.02, 100],
                ],
                isNight ? 0xfef08a : p.kacaToko,
                0.94,
                true,
                p.kertas,
                0.85,
                1.2
              );
              const mullA = N(wx0 + 0.85, ry + rd + 0.04, 68);
              const mullB = N(wx0 + 0.85, ry + rd + 0.04, 100);
              gRowA.beginPath().moveTo(mullA.x, mullA.y).lineTo(mullB.x, mullB.y).stroke({ width: 1.0, color: p.kertas, alpha: 0.78 });
            }
          }
          // Small blue rooftop water tank (toren)
          T(gRowA, rx + 2.0, ry + 0.8, rh + 4, 1.35, 1.35, 24, p.toren, { topColor: mulColor(p.toren, 1.15) });
          // 4 Potted green planters along front of Ruko
          for (let pt = 0; pt < 4; pt += 1) {
            const px = rx + 0.6 + pt * 5.6;
            T(gRowA, px, ry + rd + 0.35, 0, 0.7, 0.65, 8, p.genteng);
            drawBush(gRowA, px + 0.35, ry + rd + 0.65, false);
          }
          // Clickable hit polygon
          const u3Hit = new Graphics();
          S(u3Hit, [[rx, ry, rh], [rx + rw, ry, rh], [rx + rw, ry, 0], [rx + rw, ry + rd, 0], [rx, ry + rd, 0], [rx, ry + rd, rh]], p.kertas, 0.001, false);
          u3Hit.eventMode = 'static';
          u3Hit.cursor = 'pointer';
          u3Hit.on('pointertap', (e) => {
            e.stopPropagation();
            if (dragMovedRef.current) return;
            cb.onOpenModal?.('expansion');
          });
          rowALayer.addChild(u3Hit);

          // Diamond signboard "DIJUAL · 💎 / Calon kos ketiga · 1.000 💎" with p.papanBerlian & crisp 2px white border
          addWoodenPostSign(rowALayer, gRowA, rx + rw * 0.5, ry + rd + 0.25, rh + 7, {
            postH: 32,
            twoPosts: true,
            postSpanGx: 2.6,
            title: 'DIJUAL · 💎',
            subText: 'Calon kos ketiga · 1.000 💎',
            bgColor: p.papanBerlian,
            borderColor: p.kertas,
            titleColor: p.kertas,
            subColor: 0xe0f2fe,
            fontSize: 11,
            maxScale: 1.95,
            onClick: () => cb.onOpenModal?.('expansion'),
          });
        } else {
          renderBranchKos(rowALayer, 'kos_ketiga', -69.0, -9.0, 4);
        }
      }

      // Corner Block Row A (gx = -47.0 .. -36.5, gy = -10.2 .. -4.8) -> Replaced by Rival Kos Primadona (qS) when active/owned!
      {
        if (st.rival?.active || st.rival?.buyoutOwned) {
          const ownedRival = Boolean(st.rival?.buyoutOwned);
          const qx = -46.4;
          const qy = -9.0;
          const qw = 9.4;
          const qd = 4.2;
          const qh = 212;
          Ie(gRowA, qx, qy, qw, qd, 0.4, 0.12);
          T(gRowA, qx, qy, 0, qw, qd, qh, ownedRival ? 0xdff7ea : 0xfee2e2);
          T(gRowA, qx - 0.18, qy - 0.18, qh, qw + 0.36, qd + 0.36, 10, ownedRival ? p.kuningPapan : p.merahBata);
          // Tall glass window grid across 4 visible tiers
          for (let fl = 0; fl < 4; fl += 1) {
            const wz = 18 + fl * 46;
            for (let ix = 0; ix < 4; ix += 1) {
              const wx = qx + 0.65 + ix * 2.15;
              S(gRowA, [[wx, qy + qd + 0.02, wz], [wx + 1.35, qy + qd + 0.02, wz], [wx + 1.35, qy + qd + 0.02, wz + 28], [wx, qy + qd + 0.02, wz + 28]], isNight ? 0xfef08a : 0x64748b, 0.92, true, p.kertas, 0.65);
            }
          }
          addWorldPill(rowALayer, qx + qw * 0.5, qy + qd * 0.5, qh + 26, {
            text: ownedRival ? '👑 KOS PRIMADONA · MILIKMU' : '🏢 KOS PRIMADONA · RIVAL',
            subText: ownedRival ? '48 Kamar Aktif' : 'Koh Hendra · Ketuk Akuisisi',
            bgColor: ownedRival ? p.hijauPagar : p.merahBata,
            textColor: ownedRival ? p.kuningPapan : p.kertas,
            fontSize: 10.5,
            interactive: true,
            onClick: () => cb.onOpenModal?.('expansion'),
          });
        } else {
          drawPitchedHouse(gRowA, -46.6, -10.2, 4.6, 5.2, 2, p.rumahC[0], p.atapC[2], isNight, 201);
          drawPitchedHouse(gRowA, -41.4, -10.2, 4.6, 5.2, 2, p.rumahC[2], p.atapC[1], isNight, 202);
        }
      }

      // Row A Main Sequence (y3(), gx = -28.0 .. 54.4) using exact jm order + deterministic fe(x)
      // Pattern jm = ['rumah','rumah','kampus','rumah','masjid','rumah','rumah','puskesmas','rumah','sekolah','rumah']
      const drawRowAHouse = (hx, hw, seedIdx) => {
        const fls = 1 + Math.floor(fe(seedIdx * 3.1 + hx * 0.7) * 3); // 1..3 floors
        const ci = Math.floor(fe(seedIdx * 5.7 + 3) * p.rumahC.length);
        const ri = Math.floor(fe(seedIdx * 7.3 + 9) * p.atapC.length);
        const useFlat = fe(seedIdx * 11.1 + hx) > 0.56;
        if (useFlat) {
          drawFlatRoofHouse(gRowA, hx, -10.3, hw, 5.6, fls, p.rumahC[ci], p.atapC[ri], isNight, seedIdx);
        } else {
          drawPitchedHouse(gRowA, hx, -10.3, hw, 5.6, Math.min(2, fls), p.rumahC[ci], p.atapC[ri], isNight, seedIdx);
        }
        if (fe(seedIdx * 4.3) > 0.48) {
          drawBush(gRowA, hx + hw * 0.5, -4.45, fe(seedIdx * 2.1) > 0.4);
        }
      };

      // jm[0], jm[1]: Two colorful houses right of Universitas Nusantara
      drawRowAHouse(-28.0, 3.15, 10);
      drawRowAHouse(-24.45, 3.15, 11);

      // jm[2]: UNIVERSITAS NUSANTARA (gx = -20.85 .. -13.85, gy = -10.5 .. -4.5, centered at -17.35 directly behind BLOK B decal -17.36!)
      {
        const ugx = -20.85;
        const ugy = -10.5;
        const uw = 7.0;
        const ud = 5.9;
        const uh = 160;
        Ie(gRowA, ugx, ugy, uw, ud, 0.4, 0.1);
        T(gRowA, ugx, ugy, 0, uw, ud, uh, 0xe6dcd3, {
          topColor: 0xefe7de,
          rightColor: 0xd9cec2,
          leftColor: 0xc5b8aa,
        });
        // Warm brownish-grey stone roof cornice (0x8a806c, NO bright blue roof!)
        T(gRowA, ugx - 0.16, ugy - 0.16, uh, uw + 0.32, ud + 0.32, 9, 0x8a806c, {
          topColor: 0x9c927d,
          rightColor: 0x786f5d,
          leftColor: 0x686050,
        });
        for (let fl = 0; fl < 3; fl += 1) {
          const wz = 22 + fl * 46;
          for (let ix = 0; ix < 4; ix += 1) {
            const wx = ugx + 0.6 + ix * 1.52;
            S(
              gRowA,
              [
                [wx, ugy + ud + 0.02, wz],
                [wx + 0.9, ugy + ud + 0.02, wz],
                [wx + 0.9, ugy + ud + 0.02, wz + 25],
                [wx, ugy + ud + 0.02, wz + 25],
              ],
              isNight ? 0xfef08a : 0x64748b,
              0.92,
              true,
              p.kertas,
              0.68
            );
          }
          for (let iy = 0; iy < 3; iy += 1) {
            const wy = ugy + 0.75 + iy * 1.65;
            S(
              gRowA,
              [
                [ugx + uw + 0.02, wy, wz],
                [ugx + uw + 0.02, wy + 0.9, wz],
                [ugx + uw + 0.02, wy + 0.9, wz + 25],
                [ugx + uw + 0.02, wy, wz + 25],
              ],
              isNight ? 0xfef08a : 0x5c6b7a,
              0.92,
              true,
              p.kertas,
              0.62
            );
          }
        }
        // White front portico with matching stone trim
        T(gRowA, ugx + 2.05, ugy + ud, 0, 2.9, 1.05, 54, 0xf8fafc, {
          topColor: 0xffffff,
          rightColor: 0xe6ece9,
          leftColor: 0xd1dad6,
        });
        T(gRowA, ugx + 1.95, ugy + ud - 0.05, 54, 3.1, 1.2, 6, 0x8a806c);
        S(
          gRowA,
          [
            [ugx + 2.8, ugy + ud + 1.07, 0],
            [ugx + 4.2, ugy + ud + 1.07, 0],
            [ugx + 4.2, ugy + ud + 1.07, 36],
            [ugx + 2.8, ugy + ud + 1.07, 36],
          ],
          isNight ? 0xfef08a : 0x334155,
          0.95,
          true,
          p.kertas,
          0.6
        );
        addWorldPill(rowALayer, ugx + 3.5, ugy + 4.2, uh + 24, {
          text: '🎓 UNIVERSITAS NUSANTARA',
          bgColor: 0x2f5e8a,
          textColor: p.kertas,
          borderWidth: 0,
          fontSize: 10,
          paddingX: 7,
          paddingY: 3.5,
          maxScale: 1.85,
        });
      }

      // jm[3]: Neighbor house between Kampus and Masjid
      drawRowAHouse(-13.45, 3.25, 12);

      // jm[4]: MASJID AL-IKHLAS (gx = -9.75 .. -4.45, gy = -10.5 .. -4.5)
      {
        const mgx = -9.75;
        const mgy = -10.4;
        const mw = 5.3;
        const md = 5.6;
        Ie(gRowA, mgx, mgy, mw, md, 0.35, 0.1);
        T(gRowA, mgx, mgy, 0, mw, md, 72, 0xfbfaf6);
        T(gRowA, mgx - 0.18, mgy - 0.18, 72, mw + 0.36, md + 0.36, 7, p.masjidKubah);
        // Glowing arched glass entrance at night
        S(
          gRowA,
          [
            [mgx + 1.65, mgy + md + 0.02, 0],
            [mgx + 3.65, mgy + md + 0.02, 0],
            [mgx + 3.65, mgy + md + 0.02, 42],
            [mgx + 1.65, mgy + md + 0.02, 42],
          ],
          isNight ? 0xfef08a : 0x64748b,
          0.95,
          true,
          p.masjidKubah,
          0.8
        );
        // Green Dome (#2e7a63) + Golden finial (PixiJS v8 safe .beginPath().arc())
        const dm = N(mgx + mw * 0.5, mgy + md * 0.5, 81);
        gRowA.beginPath().arc(dm.x, dm.y, 29, Math.PI, 0, false).fill({ color: p.masjidKubah }).stroke({ width: 1.5, color: p.tinta, alpha: 0.45 });
        gRowA.beginPath().moveTo(dm.x, dm.y - 29).lineTo(dm.x, dm.y - 42).stroke({ width: 2.2, color: p.kuningPapan });
        gRowA.circle(dm.x, dm.y - 43, 3.2).fill({ color: p.kuningPapan });
        // Tall Minaret with green dome
        T(gRowA, mgx + 4.2, mgy + 0.3, 79, 0.95, 0.95, 52, 0xfbfaf6);
        const mn = N(mgx + 4.68, mgy + 0.78, 133);
        gRowA.beginPath().arc(mn.x, mn.y, 10, Math.PI, 0, false).fill({ color: p.masjidKubah }).stroke({ width: 1.1, color: p.tinta, alpha: 0.4 });
        gRowA.beginPath().moveTo(mn.x, mn.y - 10).lineTo(mn.x, mn.y - 18).stroke({ width: 1.6, color: p.kuningPapan });

        addWorldPill(rowALayer, mgx + mw * 0.5, mgy + md - 0.5, 62, {
          text: '🕌 MASJID AL-IKHLAS',
          bgColor: p.masjidKubah,
          textColor: p.kertas,
          borderWidth: 0,
          fontSize: 10,
          maxScale: 1.85,
        });
      }

      // jm[5..6]: Dense colorful neighbor houses (qr & Jr, 1-3 floors) directly behind Kos Utama (-4.05 .. 10.0)
      drawRowAHouse(-4.05, 3.25, 13);
      drawRowAHouse(-0.40, 3.25, 14);
      drawRowAHouse(3.25, 3.20, 15);
      drawRowAHouse(6.85, 3.10, 16);
      drawTree3D(gRowA, -0.6, -4.5, 'bulat', 0.78);
      drawTree3D(gRowA, 6.65, -4.5, 'palem', 0.82);

      // TAMAN WARGA (g3(), EXACT gx = 10.4 .. 32.2, gy = -10.4 .. -4.5, fountain at f = 16.8, g = -7.65, matching live steps/368!)
      {
        const tgx0 = 10.4;
        const tgx1 = 32.2;
        const tgy0 = -10.4;
        const tgy1 = -4.5;
        // Uniform bright pastel spring-green lawn (NO dark stripes, NO rigid concrete L-path!)
        S(gRowA, [[tgx0, tgy0, 0.08], [tgx1, tgy0, 0.08], [tgx1, tgy1, 0.08], [tgx0, tgy1, 0.08]], tintNight(p.tamanRumput, 0.45), 1, true, p.hijauPagar, 0.22);

        // Organic curved oval stepping stones (batu pijakan) from top-right entrance past fountain toward Pos Ronda
        const stepStones = [
          [11.4, -9.2], [12.7, -9.05], [14.0, -8.85], [15.1, -8.45],
          [18.6, -7.85], [19.9, -7.65], [21.3, -7.5], [22.7, -7.45], [24.1, -7.55], [25.4, -7.8],
        ];
        for (const [sx, sy] of stepStones) {
          const sp = N(sx, sy, 0.14);
          gRowA.ellipse(sp.x, sp.y, 10.5, 5.2).fill({ color: tintNight(0x88bc6c, 0.42) }).stroke({ width: 0.9, color: 0x6b9c54, alpha: 0.55 });
        }

        // Square blue fountain pool (2.4 x 2.4) centered at f = 16.8, g = -7.65 sitting directly on the green grass!
        T(gRowA, 15.6, -8.85, 0.2, 2.4, 2.4, 9, p.slabSisi, { topColor: p.slab });
        S(gRowA, [[15.82, -8.63, 9.4], [17.78, -8.63, 9.4], [17.78, -6.67, 9.4], [15.82, -6.67, 9.4]], p.air, 1, true, 0x3b82b6, 0.5);
        T(gRowA, 16.58, -7.87, 9, 0.44, 0.44, 10, p.kertas);
        // Single brown bench directly beside the fountain
        T(gRowA, 17.0, -6.15, 0.2, 1.4, 0.45, 7, p.kayu);

        // Blue A-Frame Double Swing Set (p3) behind Pos Ronda at gx = 24.4..25.8, gy = -9.4
        {
          const s1Front = N(24.4, -9.0, 0);
          const s1Back = N(24.4, -9.8, 0);
          const s1Top = N(24.4, -9.4, 34);
          const s2Front = N(25.8, -9.0, 0);
          const s2Back = N(25.8, -9.8, 0);
          const s2Top = N(25.8, -9.4, 34);
          gRowA.beginPath().moveTo(s1Front.x, s1Front.y).lineTo(s1Top.x, s1Top.y).lineTo(s1Back.x, s1Back.y).stroke({ width: 2.4, color: p.ayunan });
          gRowA.beginPath().moveTo(s2Front.x, s2Front.y).lineTo(s2Top.x, s2Top.y).lineTo(s2Back.x, s2Back.y).stroke({ width: 2.4, color: p.ayunan });
          gRowA.beginPath().moveTo(s1Top.x, s1Top.y).lineTo(s2Top.x, s2Top.y).stroke({ width: 2.8, color: p.ayunan });
          for (const u of [0.32, 0.68]) {
            const tx = s1Top.x + (s2Top.x - s1Top.x) * u;
            const ty = s1Top.y + (s2Top.y - s1Top.y) * u;
            gRowA.beginPath().moveTo(tx - 2.2, ty).lineTo(tx - 2.2, ty + 18).stroke({ width: 1.1, color: p.tinta, alpha: 0.7 });
            gRowA.beginPath().moveTo(tx + 2.2, ty).lineTo(tx + 2.2, ty + 18).stroke({ width: 1.1, color: p.tinta, alpha: 0.7 });
            gRowA.roundRect(tx - 4.5, ty + 17.5, 9, 3.2, 1).fill({ color: p.kuningPapan }).stroke({ width: 0.8, color: p.kayuGelap, alpha: 0.6 });
          }
        }

        // Small Merah Putih Flagpole tucked between Pos Ronda and Bangunan Tua (matching steps/368!)
        {
          const fb = N(29.8, -9.4, 0);
          const ft = N(29.8, -9.4, 48);
          gRowA.beginPath().moveTo(fb.x, fb.y).lineTo(ft.x, ft.y).stroke({ width: 2.0, color: 0xe2e8f0 });
          gRowA.rect(ft.x, ft.y, 13, 4.5).fill({ color: 0xdc2626 });
          gRowA.rect(ft.x, ft.y + 4.5, 13, 4.5).fill({ color: p.kertas }).stroke({ width: 0.7, color: p.tinta, alpha: 0.3 });
        }

        // Pos Ronda Gazebo (f3) clearly visible at gx = 26.8..28.8, gy = -9.4..-8.0
        {
          Ie(gRowA, 26.8, -9.4, 2.0, 1.4, 0.25, 0.14);
          T(gRowA, 26.8, -9.4, 0.2, 2.0, 1.4, 7, p.kayu, { topColor: p.kayuTerang });
          T(gRowA, 26.85, -9.35, 7.2, 1.9, 0.15, 7, p.kayuGelap);
          for (const [px, py] of [[26.92, -9.28], [28.68, -9.28], [26.92, -8.12], [28.68, -8.12]]) {
            const b = N(px, py, 7);
            const t = N(px, py, 36);
            gRowA.beginPath().moveTo(b.x, b.y).lineTo(t.x, t.y).stroke({ width: 3.0, color: p.kayuGelap });
          }
          const apex = [27.8, -8.7, 54];
          S(gRowA, [[26.55, -9.65, 36], [29.05, -9.65, 36], apex], mulColor(p.posRondaAtap, 1.06), 1, true);
          S(gRowA, [[29.05, -9.65, 36], [29.05, -7.75, 36], apex], mulColor(p.posRondaAtap, 0.8), 1, true);
          S(gRowA, [[26.55, -7.75, 36], [29.05, -7.75, 36], apex], p.posRondaAtap, 1, true);
          const kTop = N(28.68, -8.12, 33);
          const kBot = N(28.68, -8.12, 28);
          gRowA.beginPath().moveTo(kTop.x, kTop.y).lineTo(kBot.x, kBot.y).stroke({ width: 1.1, color: p.tinta, alpha: 0.7 });
          gRowA.roundRect(kBot.x - 2.3, kBot.y, 4.6, 10, 1.8).fill({ color: p.kayuTerang }).stroke({ width: 1, color: p.kayuGelap });
        }

        // Park benches, lamps, flower bushes & trees (matching airy open spacing of steps/368)
        T(gRowA, 29.2, -6.1, 0.2, 1.3, 0.45, 6.5, p.kayu);

        drawBush(gRowA, 18.8, -8.6, true);
        drawBush(gRowA, 21.8, -5.6, true);
        drawBush(gRowA, 26.2, -5.3, true);
        drawBush(gRowA, 29.8, -5.4, true);

        drawTree3D(gRowA, 12.2, -9.6, 'bulat', 0.92);
        drawTree3D(gRowA, 19.6, -9.3, 'palem', 0.96);
        drawTree3D(gRowA, 19.8, -5.8, 'bulat', 0.92);
        drawTree3D(gRowA, 23.4, -7.6, 'bulat', 0.94);
        drawTree3D(gRowA, 25.0, -6.6, 'bulat', 0.92);
        drawTree3D(gRowA, 27.6, -6.0, 'palem', 0.94);

        drawStreetLamp3D(gRowA, 14.0, -9.0, 1, isNight);
        drawStreetLamp3D(gRowA, 23.8, -5.6, 1, isNight);
        drawStreetLamp3D(gRowA, 29.5, -5.5, 1, isNight);

        addWorldPill(topWorldBadgesLayer, 27.8, -8.7, 66, {
          text: '🌳 TAMAN WARGA',
          bgColor: p.hijauPagar,
          textColor: p.kertas,
          borderWidth: 0,
          fontSize: 10,
          maxScale: 1.85,
        });
      }

      // BANGUNAN TUA (b3(), EXACT gx = 32.9 .. 38.4, gy = -10.0 .. -4.5)
      // 2-story weathered #a39a8c building, moss/water stains, wall cracks, 4 dark X-boarded windows, weathered brown roof + elliptical roof hole!
      {
        const bx = 32.9;
        const by = -10.0;
        const bw = 5.5;
        const bd = 5.5;
        const bh = 98;
        Ie(gRowA, bx, by, bw, bd, 0.35, 0.1);
        T(gRowA, bx, by, 0, bw, bd, bh, p.bangunanTua);

        // Dripping moss/water stains on front wall (+gy)
        for (const [sx, sh] of [[bx + 0.5, 42], [bx + 2.3, 56], [bx + 4.3, 38]]) {
          S(gRowA, [[sx, by + bd + 0.02, bh - sh], [sx + 0.65, by + bd + 0.02, bh - sh], [sx + 0.55, by + bd + 0.02, bh], [sx + 0.1, by + bd + 0.02, bh]], 0x5c6952, 0.52, false);
        }
        // Jagged wall cracks
        const cr1 = N(bx + 1.6, by + bd + 0.04, 72);
        const cr2 = N(bx + 1.9, by + bd + 0.04, 52);
        const cr3 = N(bx + 1.5, by + bd + 0.04, 34);
        gRowA.beginPath().moveTo(cr1.x, cr1.y).lineTo(cr2.x, cr2.y).lineTo(cr3.x, cr3.y).stroke({ width: 1.6, color: 0x3b352e, alpha: 0.75 });

        // 4 Dark X-boarded windows (2 per floor)
        for (let fl = 0; fl < 2; fl += 1) {
          const wz = fl * 46 + 16;
          for (let col = 0; col < 2; col += 1) {
            const wx = bx + 0.8 + col * 2.5;
            S(gRowA, [[wx, by + bd + 0.03, wz], [wx + 1.35, by + bd + 0.03, wz], [wx + 1.35, by + bd + 0.03, wz + 24], [wx, by + bd + 0.03, wz + 24]], 0x262928, 0.96, true);
            const p1 = N(wx + 0.05, by + bd + 0.05, wz + 3);
            const p2 = N(wx + 1.3, by + bd + 0.05, wz + 21);
            const p3 = N(wx + 0.05, by + bd + 0.05, wz + 21);
            const p4 = N(wx + 1.3, by + bd + 0.05, wz + 3);
            gRowA.beginPath().moveTo(p1.x, p1.y).lineTo(p2.x, p2.y).stroke({ width: 2.6, color: 0x6b4e31 });
            gRowA.beginPath().moveTo(p3.x, p3.y).lineTo(p4.x, p4.y).stroke({ width: 2.6, color: 0x7d5c3b });
          }
        }

        // Weathered faded dark-brown pitched roof (0x9a593a) + dark elliptical hole (0x2b2620)!
        const midY = by + bd * 0.5;
        S(gRowA, [[bx - 0.2, by - 0.2, bh], [bx + bw + 0.2, by - 0.2, bh], [bx + bw + 0.2, midY, bh + 24], [bx - 0.2, midY, bh + 24]], mulColor(0x9a593a, 0.84), 1, true);
        S(gRowA, [[bx + bw, by, bh], [bx + bw, by + bd, bh], [bx + bw, midY, bh + 22]], mulColor(p.bangunanTua, 0.72), 1, true);
        S(gRowA, [[bx - 0.2, midY, bh + 24], [bx + bw + 0.2, midY, bh + 24], [bx + bw + 0.2, by + bd + 0.2, bh], [bx - 0.2, by + bd + 0.2, bh]], 0x9a593a, 1, true);
        const holePt = N(bx + 2.65, by + bd * 0.72, bh + 12);
        gRowA.ellipse(holePt.x, holePt.y, 19, 9.5).fill({ color: 0x2b2620, alpha: 0.96 }).stroke({ width: 1.4, color: 0x5c3723, alpha: 0.85 });

        addWorldPill(rowALayer, bx + bw * 0.5, by + bd * 0.5, bh + 38, {
          text: '🏚️ BANGUNAN TUA',
          bgColor: 0x6b6258,
          textColor: p.kertas,
          borderWidth: 0,
          fontSize: 10,
          maxScale: 1.85,
        });
      }

      // 2-story blue-roofed neighbor house immediately left of Bangunan Tua (matching steps/368 & steps/352!)
      drawPitchedHouse(gRowA, 38.9, -10.3, 5.1, 5.6, 2, 0xe6dfd3, 0x3b6fa0, isNight, 18);

      // SD NEGERI 07 (gx = 44.5 .. 50.6, gy = -10.4 .. -4.5): 2-story cream + terracotta red roof + Merah Putih flagpole (exact steps/368 & 352!)
      {
        const sx = 44.5;
        const sy = -10.4;
        const sw = 6.1;
        const sd = 5.6;
        drawPitchedHouse(gRowA, sx, sy, sw, sd, 2, 0xf1e5cc, 0xd44b3e, isNight, 24);
        const fb = N(sx + 0.6, sy + sd + 0.55, 0);
        const ft = N(sx + 0.6, sy + sd + 0.55, 66);
        gRowA.beginPath().moveTo(fb.x, fb.y).lineTo(ft.x, ft.y).stroke({ width: 2.2, color: 0xe2e8f0 });
        gRowA.rect(ft.x, ft.y, 15, 5).fill({ color: 0xdc2626 });
        gRowA.rect(ft.x, ft.y + 5, 15, 5).fill({ color: p.kertas }).stroke({ width: 0.7, color: p.tinta, alpha: 0.3 });

        addWorldPill(rowALayer, sx + sw * 0.5, sy + sd * 0.5, 146, {
          text: '🏫 SD NEGERI 07',
          bgColor: 0xd9573f,
          textColor: p.kertas,
          borderWidth: 0,
          fontSize: 10,
          maxScale: 1.85,
        });
      }

      // PUSKESMAS (gx = 51.0 .. 54.1, gy = -10.4 .. -4.5): clean compact white clinic at far west of Row A
      {
        const px = 51.0;
        const py = -10.4;
        const pw = 3.1;
        const pd = 5.6;
        const ph = 94;
        Ie(gRowA, px, py, pw, pd, 0.3, 0.1);
        T(gRowA, px, py, 0, pw, pd, ph, 0xf7f8f2, {
          topColor: 0xfbfcf8,
          rightColor: 0xeaece6,
          leftColor: 0xd9dcd5,
        });
        T(gRowA, px - 0.12, py - 0.12, ph, pw + 0.24, pd + 0.24, 6, 0xe6e8e4);
        for (let fl = 0; fl < 2; fl += 1) {
          const wz = fl * 42 + 16;
          S(gRowA, [[px + 0.6, py + pd + 0.02, wz], [px + pw - 0.6, py + pd + 0.02, wz], [px + pw - 0.6, py + pd + 0.02, wz + 20], [px + 0.6, py + pd + 0.02, wz + 20]], isNight ? 0xfef08a : p.kacaToko, 0.92, true);
        }
        const rc = N(px + pw * 0.5, py + pd + 0.05, ph - 14);
        gRowA.circle(rc.x, rc.y, 8.5).fill({ color: p.kertas }).stroke({ width: 1.3, color: p.merahBata });
        gRowA.rect(rc.x - 2.0, rc.y - 5.5, 4.0, 11).fill({ color: p.merahBata });
        gRowA.rect(rc.x - 5.5, rc.y - 2.0, 11, 4.0).fill({ color: p.merahBata });
      }

      // Low divider wall (Tembok Pembatas Rendah) along gy = -1.1 separating Gang Beton 1 from Blok A/B front blocks
      T(gRowA, -28.0, -1.15, 0, 82.4, 0.24, 14, p.slabSisi, { topColor: p.slab });

      // ----------------------------------------------------------------------
      // 5. MID & FRONT-RIGHT BLOCKS: BLOK C PROMENADE & GAPURA (O3, H3), PEREMPATAN CORNER (IS, $S, RS), BIOSKOP (rC), RUANG BERSAMA, RIGHT LOTS
      // ----------------------------------------------------------------------
      const gMid = new Graphics();
      midZonesLayer.addChild(gMid);

      // Blok C Front Green Park & Footpaths (O3: lush grassCCol + soft lawn patches + narrow grey footpaths to kavling C1..C4)
      {
        // Soft dappled grass patches across Blok C lawn (-74.5..-51.0, -0.8..6.8)
        for (let gi = 0; gi < 6; gi += 1) {
          const px = -73.8 + gi * 3.8;
          const py = 0.6 + (gi % 2) * 2.5;
          S(
            gMid,
            [[px, py, 0.06], [px + 2.8, py, 0.06], [px + 2.8, py + 2.4, 0.06], [px, py + 2.4, 0.06]],
            tintNight(gi % 2 === 0 ? p.rumputTerang : p.rumputGelap, 0.45),
            0.38,
            false
          );
        }
        // Narrow grey footpaths (p.ubinC, width 1.0 tile) from gy = -0.8 to gy = 6.8 + narrow rear strip gy = 6.8..7.1
        const ubinCCol = tintNight(p.ubinC, 0.35);
        for (const fx of [-72.3, -66.3, -60.3, -54.3]) {
          S(gMid, [[fx, -0.8, 0.1], [fx + 1.0, -0.8, 0.1], [fx + 1.0, 6.8, 0.1], [fx, 6.8, 0.1]], ubinCCol, 1, false);
        }
        S(gMid, [[-74.5, 6.8, 0.1], [-51.0, 6.8, 0.1], [-51.0, 7.1, 0.1], [-74.5, 7.1, 0.1]], ubinCCol, 1, false);

        // Round green trees, cypresses, wooden benches & flower bushes across the grass lawn
        const parkX = [-73.6, -68.9, -63.0, -57.1, -52.2];
        for (let i = 0; i < parkX.length; i += 1) {
          drawTree3D(gMid, parkX[i], 1.8 + (i % 2) * 1.1, i % 2 === 0 ? 'bulat' : 'cemara', 0.9);
          drawBush(gMid, parkX[i] + 0.5, 5.1, true);
        }
        for (const bx of [-70.5, -64.5, -58.5, -52.8]) {
          T(gMid, bx, 3.6, 0.15, 1.15, 0.45, 6, p.kayu);
          drawBush(gMid, bx + 0.6, 1.3, true);
        }

        // Blok C Front Lots (lot_12..lot_15 sorted low gx to high gx for painter's order!)
        for (const lid of ['lot_12', 'lot_13', 'lot_14', 'lot_15']) {
          if (lotById[lid]) renderLandLot(midZonesLayer, gMid, lotById[lid]);
        }
        // 4 Red-White Striped Road Bollards at western dead-end gx = -75.25
        for (const by of [14.95, 16.05, 17.25, 18.35]) {
          T(gMid, -75.38, by - 0.14, 0.1, 0.28, 0.28, 12, p.merahBata);
          T(gMid, -75.38, by - 0.14, 12, 0.28, 0.28, 6, p.kertas);
          T(gMid, -75.38, by - 0.14, 18, 0.28, 0.28, 5, p.merahBata);
        }
        // Gapura Merah-Putih "BLOK C" (H3()) at mouth of Blok C concrete lane (gx = -50.5 .. -47.5, gy = 12.35)
        T(gMid, -50.45, 12.18, 0, 0.28, 0.34, 78, p.merahBata);
        T(gMid, -47.83, 12.18, 0, 0.28, 0.34, 78, p.merahBata);
        // White crossbeam (z = 62..84) + crisp 2px brick-red border + brick-red crown (z = 84..89)
        T(gMid, -50.55, 12.14, 62, 3.1, 0.42, 22, p.kertas, {
          topColor: p.kertas,
          rightColor: 0xf7f7f5,
          leftColor: 0xebebea,
        });
        S(
          gMid,
          [
            [-50.55, 12.57, 62],
            [-47.45, 12.57, 62],
            [-47.45, 12.57, 84],
            [-50.55, 12.57, 84],
          ],
          p.kertas,
          0.98,
          true,
          p.merahBata,
          0.95,
          2.0
        );
        T(gMid, -50.65, 12.08, 84, 3.3, 0.54, 5, p.merahBata);
        addWorldPill(midZonesLayer, -49.0, 12.58, 73, {
          text: 'BLOK C',
          bgColor: p.kertas,
          textColor: p.merahBata,
          borderWidth: 0,
          shadow: false,
          fontSize: 11,
          paddingX: 5,
          paddingY: 1.5,
          radius: 2,
          maxScale: 1.55,
        });
      }

      // Corner Block Perempatan Mid & Front Structures (IS: gx = -47.0 .. -36.5)
      {
        // 2 Mid houses (gy = -0.6 .. 4.0)
        drawPitchedHouse(gMid, -46.6, -0.6, 4.6, 4.5, 2, p.rumahC[4], p.atapC[2], isNight, 301);
        drawPitchedHouse(gMid, -41.4, -0.6, 4.6, 4.5, 2, p.rumahC[1], p.atapC[1], isNight, 302);

        // Ruko 2 Lantai "FOTOKOPI · LAUNDRY" ($S) at EXACT gx = -46.7 .. -41.7, gy = 7.8 .. 11.4
        {
          const rx = -46.7;
          const ry = 7.8;
          const rw = 5.0;
          const rd = 3.6;
          const rh = 120;
          Ie(gMid, rx, ry, rw, rd, 0.32, 0.12);
          T(gMid, rx, ry, 0, rw, rd, rh, 0xd6e1e8, {
            topColor: 0xe2ebf0,
            rightColor: 0xc2d0d9,
            leftColor: 0xafbfc9,
          });
          // Flat grey parapet roof (NO bright royal blue roof!)
          T(gMid, rx - 0.12, ry - 0.12, rh, rw + 0.24, rd + 0.24, 6, mulColor(0xd6e1e8, 0.9), {
            topColor: 0xdce5eb,
            rightColor: mulColor(0xd6e1e8, 0.84),
            leftColor: mulColor(0xd6e1e8, 0.76),
          });
          // Ground floor: screen-left (+gx) striped grey rolling door, screen-right (-gx) light-blue glass window
          S(
            gMid,
            [
              [rx + 2.55, ry + rd + 0.02, 0],
              [rx + 4.6, ry + rd + 0.02, 0],
              [rx + 4.6, ry + rd + 0.02, 44],
              [rx + 2.55, ry + rd + 0.02, 44],
            ],
            p.rukoPintu,
            1,
            true,
            p.rukoPintuGaris,
            0.78
          );
          for (let slat = 7; slat < 42; slat += 6) {
            const a = N(rx + 2.6, ry + rd + 0.04, slat);
            const b = N(rx + 4.55, ry + rd + 0.04, slat);
            gMid.beginPath().moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 1.0, color: p.rukoPintuGaris, alpha: 0.78 });
          }
          S(
            gMid,
            [
              [rx + 0.4, ry + rd + 0.02, 6],
              [rx + 2.35, ry + rd + 0.02, 6],
              [rx + 2.35, ry + rd + 0.02, 42],
              [rx + 0.4, ry + rd + 0.02, 42],
            ],
            isNight ? 0xfef08a : p.kacaToko,
            0.94,
            true,
            p.kertas,
            0.75
          );
          // Thin blue canopy (p.toren) at z = 50
          T(gMid, rx + 0.1, ry + rd, 50, rw - 0.2, 0.65, 4, p.toren);
          // 2nd floor glass windows
          S(gMid, [[rx + 0.65, ry + rd + 0.02, 74], [rx + 2.25, ry + rd + 0.02, 74], [rx + 2.25, ry + rd + 0.02, 106], [rx + 0.65, ry + rd + 0.02, 106]], isNight ? 0xfef08a : p.kacaToko, 0.92, true, p.kertas, 0.7);
          S(gMid, [[rx + 2.75, ry + rd + 0.02, 74], [rx + 4.35, ry + rd + 0.02, 74], [rx + 4.35, ry + rd + 0.02, 106], [rx + 2.75, ry + rd + 0.02, 106]], isNight ? 0xfef08a : p.kacaToko, 0.92, true, p.kertas, 0.7);
          // Small blue water tank (toren) on roof
          T(gMid, rx + 0.7, ry + 0.6, rh + 6, 1.15, 1.15, 20, p.toren, { topColor: mulColor(p.toren, 1.15) });
          // Compact slim label right above canopy (gy = 11.6, gz = 66) so it never collides with Gapura!
          addWorldPill(midZonesLayer, rx + rw * 0.5, 11.6, 66, {
            text: 'FOTOKOPI · LAUNDRY',
            bgColor: p.toren,
            textColor: p.kertas,
            borderWidth: 0,
            shadow: false,
            fontSize: 8,
            paddingX: 5,
            paddingY: 2,
            radius: 3,
            maxScale: 1.5,
          });
        }

        // Warung (RS) at EXACT gx = -41.5 .. -36.9, gy = 8.2 .. 11.2: warm cream box, dark display interior, wooden counter, sloped red-white scalloped awning & rooftop green WARUNG sign!
        {
          const wx = -41.5;
          const wy = 8.2;
          const ww = 4.6;
          const wd = 3.0;
          const wh = 66;
          Ie(gMid, wx, wy, ww, wd, 0.28, 0.12);
          T(gMid, wx, wy, 0, ww, wd, wh, 0xf3e4c3, {
            topColor: 0xf7ebd2,
            rightColor: 0xe6d4ae,
            leftColor: 0xd5c095,
          });
          // Flat cream roof parapet trim
          T(gMid, wx - 0.1, wy - 0.1, wh, ww + 0.2, wd + 0.2, 3, 0xe8d7b2, {
            topColor: 0xf7ebd2,
            rightColor: 0xdcc79c,
            leftColor: 0xcab384,
          });
          // Dark interior opening + 4 colorful display patches + front wooden display counter (etalase)
          S(
            gMid,
            [
              [wx + 0.4, wy + wd + 0.02, 12],
              [wx + ww - 0.4, wy + wd + 0.02, 12],
              [wx + ww - 0.4, wy + wd + 0.02, 46],
              [wx + 0.4, wy + wd + 0.02, 46],
            ],
            isNight ? 0x5c4726 : 0x33281d,
            0.94,
            true
          );
          const dispCols = [0xd9573f, 0xf2c230, 0x2f7d7a, 0xe08a5e];
          for (let di = 0; di < 4; di += 1) {
            const dx0 = wx + 0.65 + di * 0.88;
            S(
              gMid,
              [
                [dx0, wy + wd + 0.03, 18],
                [dx0 + 0.68, wy + wd + 0.03, 18],
                [dx0 + 0.68, wy + wd + 0.03, 33],
                [dx0, wy + wd + 0.03, 33],
              ],
              dispCols[di],
              0.92,
              false
            );
          }
          // Wooden etalase counter + long front wooden bench (bangku warung matching steps/373!)
          T(gMid, wx + 0.48, wy + wd - 0.02, 0, ww - 0.96, 0.58, 15, p.kayuTerang, { topColor: p.kacaToko });
          T(gMid, wx + 0.65, wy + wd + 0.72, 0, ww - 1.3, 0.55, 10, p.kayu, { topColor: p.kayuTerang });

          // Crisp straight red-white striped awning leaning forward (gy = 11.2 -> 12.25, z = 58 -> 41, matching steps/373!)
          const stripes = 8;
          const awnX0 = wx - 0.1;
          const awnW = (ww + 0.2) / stripes;
          for (let stp = 0; stp < stripes; stp += 1) {
            const sx0 = awnX0 + stp * awnW;
            const sx1 = sx0 + awnW;
            const sCol = stp % 2 === 0 ? p.merahBata : p.kertas;
            S(
              gMid,
              [
                [sx0, wy + wd, 58],
                [sx1, wy + wd, 58],
                [sx1, wy + wd + 1.05, 41],
                [sx0, wy + wd + 1.05, 41],
              ],
              sCol,
              1,
              true,
              p.tinta,
              0.2,
              0.7
            );
            S(
              gMid,
              [
                [sx0, wy + wd + 1.05, 41],
                [sx1, wy + wd + 1.05, 41],
                [sx1, wy + wd + 1.05, 36.5],
                [sx0, wy + wd + 1.05, 36.5],
              ],
              mulColor(sCol, 0.9),
              1,
              false
            );
          }

          // Upright dark-green signboard box standing on front roof edge (z = 66..84) with compact yellow WARUNG text
          T(gMid, wx + 0.55, wy + wd - 0.2, wh, ww - 1.1, 0.26, 18, p.hijauPagar, {
            topColor: mulColor(p.hijauPagar, 1.12),
            rightColor: p.hijauPagar,
            leftColor: mulColor(p.hijauPagar, 0.8),
          });
          addWorldPill(midZonesLayer, wx + ww * 0.5, wy + wd + 0.02, wh + 9, {
            text: 'WARUNG',
            bgColor: p.hijauPagar,
            textColor: p.kuningPapan,
            borderWidth: 0,
            shadow: false,
            fontSize: 9,
            paddingX: 6,
            paddingY: 2,
            radius: 3,
            maxScale: 1.55,
          });
        }
      }

      // BIOSKOP & FOODCOURT (rC(), EXACT gx = -24.8 .. -8.8, gy = -0.4 .. 6.7)
      {
        const built = Boolean(st.megaFacilities?.bioskop_foodcourt || st.megaFacilities?.bioskopFoodcourt);
        const building = !built && (st.tukangQueue || []).some((t) => t.type === 'buildMegaFacility' && t.facilityId === 'bioskop_foodcourt');
        const bgx = -24.8;
        const bgy = -0.4;
        const bw = 16.0;
        const bd = 7.1;

        const bioHit = new Graphics();
        S(bioHit, [[bgx, bgy, 0.2], [bgx + bw, bgy, 0.2], [bgx + bw, bgy + bd, 0.2], [bgx, bgy + bd, 0.2]], p.kertas, 0.001, false);
        bioHit.eventMode = 'static';
        bioHit.cursor = 'pointer';
        bioHit.on('pointertap', (e) => {
          e.stopPropagation();
          if (dragMovedRef.current) return;
          cb.onOpenModal?.('facilities');
        });
        midZonesLayer.addChild(bioHit);

        if (!built && !building) {
          // Locked: 2 translucent grey ghost masses (alpha 0.55, Bioskop h=130 + Foodcourt h=70 w/ 4 windows) + short front wooden stakes
          S(gMid, [[bgx, bgy, 0.12], [bgx + bw, bgy, 0.12], [bgx + bw, bgy + bd, 0.12], [bgx, bgy + bd, 0.12]], 0x9aa9a6, 0.45, true, p.tinta, 0.3);
          T(gMid, bgx + 0.7, bgy + 0.5, 0.2, 8.8, 5.2, 130, 0x93a1a1, { alpha: 0.55 });
          T(gMid, bgx + 10.1, bgy + 1.0, 0.2, 5.2, 4.7, 70, 0xa2b0b0, { alpha: 0.55 });
          // 4 translucent windows on Foodcourt ghost mass
          for (let wIdx = 0; wIdx < 4; wIdx += 1) {
            const wx = bgx + 10.45 + wIdx * 1.18;
            S(gMid, [[wx, bgy + 5.72, 22], [wx + 0.85, bgy + 5.72, 22], [wx + 0.85, bgy + 5.72, 48], [wx, bgy + 5.72, 48]], 0xcbd5e1, 0.55, true, 0x475569, 0.4);
          }
          // Short front wooden stake markers (patok kayu)
          for (let sx = bgx + 0.8; sx <= bgx + bw - 0.5; sx += 1.6) {
            T(gMid, sx, bgy + bd - 0.18, 0, 0.1, 0.1, 11, p.kayu);
          }
          addLockedVenueBadge(
            midZonesLayer,
            bgx + bw * 0.5,
            bgy + bd - 2.3,
            78,
            'BIOSKOP & FOODCOURT',
            'Level 25 · Rp 1,2M',
            () => cb.onOpenModal?.('facilities')
          );
        } else if (building) {
          // Under construction: concrete mass + bamboo scaffolding + DIBANGUN badge
          S(gMid, [[bgx, bgy, 0.14], [bgx + bw, bgy, 0.14], [bgx + bw, bgy + bd, 0.14], [bgx, bgy + bd, 0.14]], p.beton, 1, true);
          T(gMid, bgx + 0.7, bgy + 0.5, 0, 8.8, 5.2, 110, 0x9ca3af);
          T(gMid, bgx + 10.1, bgy + 1.0, 0, 5.2, 4.7, 62, 0xb4bcc4);
          drawScaffolding(gMid, bgx + 0.6, bgy + 0.5, 9.0, 5.2, 112);
          drawScaffolding(gMid, bgx + 10.0, bgy + 1.0, 5.4, 4.7, 64);
          addWorldPill(midZonesLayer, bgx + 7.8, bgy + 3.4, 134, {
            text: '🏗️ BIOSKOP & FOODCOURT DIBANGUN',
            bgColor: p.kuningPapan,
            textColor: p.tinta,
            borderColor: p.hijauPagar,
            fontSize: 10,
            maxScale: 1.9,
            interactive: true,
            onClick: () => cb.onOpenModal?.('facilities'),
          });
        } else {
          // Open: dark cinema w/ gold marquee + 4 posters + red carpet + white glass foodcourt w/ red-white canopy + 3 yellow umbrella tables + night spotlights
          S(gMid, [[bgx, bgy, 0.15], [bgx + bw, bgy, 0.15], [bgx + bw, bgy + bd, 0.15], [bgx, bgy + bd, 0.15]], p.ubin, 1, true);
          // Cinema building
          Ie(gMid, bgx + 0.7, bgy + 0.4, 8.9, 5.2, 0.35, 0.2);
          T(gMid, bgx + 0.7, bgy + 0.4, 0, 8.9, 5.2, 128, 0x1e1b4b);
          T(gMid, bgx + 0.5, bgy + 0.2, 128, 9.3, 5.6, 10, p.kuningPapan);
          T(gMid, bgx + 1.4, bgy + 5.6, 82, 7.5, 0.65, 14, p.kuningPapan);
          // Red carpet entrance
          S(gMid, [[bgx + 4.0, bgy + 5.6, 0.22], [bgx + 6.2, bgy + 5.6, 0.22], [bgx + 6.2, bgy + bd, 0.22], [bgx + 4.0, bgy + bd, 0.22]], p.merahBata, 1, false);
          // 4 colorful movie posters
          const posterCols = [0xf43f5e, 0x38bdf8, 0xfacc15, 0xa855f7];
          for (let mp = 0; mp < 4; mp += 1) {
            const px = bgx + 1.15 + mp * 2.02;
            S(gMid, [[px, bgy + 5.62, 22], [px + 1.55, bgy + 5.62, 22], [px + 1.55, bgy + 5.62, 66], [px, bgy + 5.62, 66]], posterCols[mp], 0.96, true, p.kertas, 0.85);
          }
          // Night cinema spotlights
          if (isNight) {
            const sp1 = N(bgx + 2.4, bgy + 5.8, 128);
            const sp2 = N(bgx + 7.8, bgy + 5.8, 128);
            gMid.poly([sp1.x, sp1.y, sp1.x - 24, sp1.y - 72, sp1.x + 10, sp1.y - 72]).fill({ color: 0xfef08a, alpha: 0.22 });
            gMid.poly([sp2.x, sp2.y, sp2.x - 10, sp2.y - 72, sp2.x + 24, sp2.y - 72]).fill({ color: 0xfef08a, alpha: 0.22 });
          }

          // White glass Foodcourt building + red-white striped canopy + 3 yellow umbrella tables
          Ie(gMid, bgx + 10.2, bgy + 0.5, 5.2, 3.8, 0.3, 0.2);
          T(gMid, bgx + 10.2, bgy + 0.5, 0, 5.2, 3.8, 68, 0xf8fafc);
          S(gMid, [[bgx + 10.55, bgy + 4.32, 6], [bgx + 15.05, bgy + 4.32, 6], [bgx + 15.05, bgy + 4.32, 54], [bgx + 10.55, bgy + 4.32, 54]], isNight ? 0xfef08a : 0xbae6fd, 0.88, true);
          for (let stp = 0; stp < 6; stp += 1) {
            T(gMid, bgx + 10.1 + stp * 0.9, bgy + 4.3, 56, 0.9, 0.75, 5, stp % 2 === 0 ? p.merahBata : p.kertas);
          }
          for (const [ux, uy] of [[bgx + 11.1, bgy + 5.75], [bgx + 12.85, bgy + 5.75], [bgx + 14.55, bgy + 5.75]]) {
            const up = N(ux, uy, 0);
            gMid.ellipse(up.x, up.y - 5, 9, 4.5).fill({ color: p.kertas }).stroke({ width: 1, color: p.tinta, alpha: 0.3 });
            gMid.beginPath().moveTo(up.x, up.y - 5).lineTo(up.x, up.y - 21).stroke({ width: 2, color: p.kayuGelap });
            gMid.ellipse(up.x, up.y - 22, 13, 6.5).fill({ color: p.kuningPapan }).stroke({ width: 1, color: p.merahBata });
          }

          addWorldPill(midZonesLayer, bgx + 5.1, bgy + 3.0, 148, {
            text: '🎬 BIOSKOP',
            bgColor: 0x312e81,
            textColor: p.kuningPapan,
            borderColor: p.kuningPapan,
            fontSize: 10.5,
            interactive: true,
            onClick: () => cb.onOpenModal?.('facilities'),
          });
          addWorldPill(midZonesLayer, bgx + 12.8, bgy + 2.8, 86, {
            text: '🍜 FOODCOURT',
            bgColor: p.merahBata,
            textColor: p.kertas,
            borderColor: p.kuningPapan,
            fontSize: 10,
            interactive: true,
            onClick: () => cb.onOpenModal?.('facilities'),
          });
        }
      }

      // RUANG BERSAMA (commons, EXACT gx = -7.6 .. -0.6, gy = 0.0 .. 6.7) + Central tiled walkway (-4.7..-3.5, 6.7..12.7)
      {
        const rgx0 = -7.6;
        const rgx1 = -0.6;
        const rgy0 = 0.0;
        const rgy1 = 6.7;
        S(gMid, [[rgx0, rgy0, 0.14], [rgx1, rgy0, 0.14], [rgx1, rgy1, 0.14], [rgx0, rgy1, 0.14]], p.ubin, 1, true, p.tinta, 0.22);
        S(gMid, [[-4.7, rgy1, 0.14], [-3.5, rgy1, 0.14], [-3.5, 12.7, 0.14], [-4.7, 12.7, 0.14]], p.ubin, 1, false);
        for (let wy = rgy1 + 0.7; wy < 12.7; wy += 0.7) {
          S(gMid, [[-4.7, wy - 0.012, 0.15], [-3.5, wy - 0.012, 0.15], [-3.5, wy + 0.012, 0.15], [-4.7, wy + 0.012, 0.15]], p.tinta, 0.07, false);
        }
        // Clean flanking flower bushes along walkway without covering sub-zone labels (matching steps/78!)
        drawBush(gMid, -5.8, 9.5, true);
        drawBush(gMid, -2.4, 9.5, true);
        drawBush(gMid, -5.8, 11.4, true);
        drawBush(gMid, -2.4, 11.4, true);

        const rbHit = new Graphics();
        S(rbHit, [[rgx0, rgy0, 0.2], [rgx1, rgy0, 0.2], [rgx1, rgy1, 0.2], [rgx0, rgy1, 0.2]], p.kertas, 0.001, false);
        rbHit.eventMode = 'static';
        rbHit.cursor = 'pointer';
        rbHit.on('pointertap', (e) => {
          e.stopPropagation();
          if (dragMovedRef.current) return;
          cb.onOpenModal?.('facilities');
        });
        midZonesLayer.addChild(rbHit);

        const sf = st.sharedFacilities || {};
        const subZones = [
          { id: 'mushola', label: '🕌 Mushola', gx: -7.0, gy: 0.45, w: 2.4, d: 2.3, active: (sf.mushola || sf.garden || 0) >= 1 },
          { id: 'kitchen', label: '🍳 Dapur bersama', gx: -4.35, gy: 1.45, w: 2.5, d: 1.6, pillGx: -4.2, pillGy: 2.95, active: (sf.kitchen || 0) >= 1 },
          { id: 'lounge', label: '🛋️ Ruang tamu', gx: -7.15, gy: 3.9, w: 2.45, d: 2.45, active: (sf.lounge || 0) >= 1 },
          { id: 'washer', label: '🧺 Mesin cuci', gx: -4.35, gy: 3.35, w: 2.5, d: 1.45, active: (sf.washer || sf.laundry || 0) >= 1 },
          { id: 'gym', label: '🏋️ Pojok gym', gx: -4.35, gy: 5.05, w: 2.5, d: 1.4, active: (sf.gym || 0) >= 1 || (sf.lounge || 0) >= 2 },
        ];

        let builtSubCount = 0;
        for (const sz of subZones) {
          if (sz.active) {
            builtSubCount += 1;
            S(gMid, [[sz.gx, sz.gy, 0.2], [sz.gx + sz.w, sz.gy, 0.2], [sz.gx + sz.w, sz.gy + sz.d, 0.2], [sz.gx, sz.gy + sz.d, 0.2]], 0xdff7ea, 1, true, p.hijauPagar, 0.5);
            if (sz.id === 'mushola') {
              T(gMid, sz.gx + 0.3, sz.gy + 0.3, 0.3, 1.8, 1.6, 26, p.kertas);
              const md = N(sz.gx + 1.2, sz.gy + 1.1, 28);
              gMid.beginPath().arc(md.x, md.y, 11, Math.PI, 0, false).fill({ color: p.hijauPagar });
            } else if (sz.id === 'kitchen') {
              T(gMid, sz.gx + 0.2, sz.gy + 0.2, 0.3, 1.8, 0.55, 14, p.kayuTerang);
              T(gMid, sz.gx + 1.7, sz.gy + 0.85, 0.3, 0.55, 0.55, 24, 0xe2e8f0);
            } else if (sz.id === 'lounge') {
              T(gMid, sz.gx + 0.3, sz.gy + 0.4, 0.3, 1.8, 0.65, 11, 0x2a9d8f);
              T(gMid, sz.gx + 0.6, sz.gy + 1.3, 0.3, 1.1, 0.6, 6, p.kayu);
            } else if (sz.id === 'washer') {
              T(gMid, sz.gx + 0.35, sz.gy + 0.3, 0.3, 0.7, 0.7, 16, p.kertas);
              T(gMid, sz.gx + 1.25, sz.gy + 0.3, 0.3, 0.7, 0.7, 16, p.kertas);
            } else if (sz.id === 'gym') {
              S(gMid, [[sz.gx + 0.2, sz.gy + 0.2, 0.3], [sz.gx + 2.2, sz.gy + 0.2, 0.3], [sz.gx + 2.2, sz.gy + 1.2, 0.3], [sz.gx + 0.2, sz.gy + 1.2, 0.3]], 0x334155, 0.9, false);
              T(gMid, sz.gx + 0.5, sz.gy + 0.4, 0.4, 1.3, 0.5, 9, p.merahBata);
            }
          } else {
            S(gMid, [[sz.gx, sz.gy, 0.18], [sz.gx + sz.w, sz.gy, 0.18], [sz.gx + sz.w, sz.gy + sz.d, 0.18], [sz.gx, sz.gy + sz.d, 0.18]], p.kertas, 0.55, true, p.tinta, 0.22);
          }
          addWorldPill(midZonesLayer, sz.pillGx ?? sz.gx + sz.w * 0.5, sz.pillGy ?? sz.gy + sz.d * 0.5, sz.active ? 32 : 4, {
            text: sz.label,
            bgColor: p.kertas,
            textColor: p.tinta,
            borderColor: sz.active ? p.hijauPagar : 0xcbd5cf,
            borderWidth: 1.0,
            alpha: 0.9,
            fontSize: 7.5,
            fontFamily: 'Plus Jakarta Sans, sans-serif',
            paddingX: 4.5,
            paddingY: 1.5,
            radius: 999,
          });
        }

        addWorldPill(topWorldBadgesLayer, -6.8, 1.5, 62, {
          text: '🏠 RUANG BERSAMA',
          subText: builtSubCount > 0 ? `${builtSubCount}/5 FASILITAS AKTIF` : 'BELUM ADA FASILITAS',
          bgColor: p.hijauPagar,
          textColor: p.kertas,
          subColor: p.kuningPapan,
          borderWidth: 0,
          fontSize: 9.5,
          maxScale: 1.4,
          interactive: true,
          onClick: () => cb.onOpenModal?.('facilities'),
        });
      }

      // Right-side front lots rendered before Kos Utama for exact painter's order (lot_4, lot_3, lot_1)
      for (const lid of ['lot_4', 'lot_3', 'lot_1']) {
        if (lotById[lid]) renderLandLot(midZonesLayer, gMid, lotById[lid]);
      }

      // ----------------------------------------------------------------------
      // 6. KOS UTAMA (gx = 0..19.4 + Staircase 19.4..21.0, gy = 0..5.6, 148px/floor)
      // ----------------------------------------------------------------------
      {
        const kosUtama = st.properties?.kos_utama;
        const ownedFloors = kosUtama?.floors || 1;
        const maxFloors = kosUtama?.isApartment
          ? FLOOR_BUILD_CONFIG.maxApartmentFloors
          : (kosUtama?.maxFloors || 4);
        const shownFloors = kosUtama?.isApartment
          ? Math.min(maxFloors, Math.max(4, ownedFloors + 1))
          : Math.max(4, ownedFloors);
        const activePaintId = resolvePropCosmetic(st, 'kos_utama', 'wall', 'wallPaint', 'mint');
        const activeStairId = resolvePropCosmetic(st, 'kos_utama', 'stairs', 'stairStyle', 'beton');
        const activeRoofColorId = resolvePropCosmetic(st, 'kos_utama', 'roofColor', 'roofColor', 'putih');
        const activeRoofShapeId = resolvePropCosmetic(st, 'kos_utama', 'roofShape', 'roofShape', 'datar');
        const activeSignboardId = resolvePropCosmetic(st, 'kos_utama', 'signboard', 'signboard', 'kuning');
        const stairPal = getStairPalette(activeStairId);
        const roofPal = getRoofColorPalette(activeRoofColorId);
        const signStyle = getSignboardStyle(activeSignboardId);

        const paintCfg = WALL_PAINT_MAP[activePaintId] || WALL_PAINT_MAP.mint;
        const wallMain = activePaintId === 'mint' ? 0xbbeed6 : (paintCfg.hex || p.catTembok);
        const wallDark = activePaintId === 'mint' ? 0x9cdbc0 : (paintCfg.darkHex || p.catTembokGelap);
        const wallSide = activePaintId === 'mint' ? 0x86cfa9 : (paintCfg.sideHex || p.catTembokSisi);
        const wallLocked = activePaintId === 'mint' ? 0xb8ebd4 : (paintCfg.lockedHex || p.fasadTerkunci);
        const wallLockedRight = activePaintId === 'mint' ? 0xa5e2c6 : wallLocked;
        const wallLockedSide = activePaintId === 'mint' ? 0x8ad3b1 : wallSide;

        // Building ground shadow & foundation plinth (z = -12..0)
        const gBase = new Graphics();
        kosUtamaLayer.addChild(gBase);
        Ie(gBase, 0, 0, KOS_W + STAIR_W, ROOM_DIM.d + CORRIDOR_D, 0.55, 0.16);
        T(gBase, 0, 0, -U.slab, KOS_W + STAIR_W, ROOM_DIM.d + CORRIDOR_D, U.slab, p.slab, {
          rightColor: p.slabSisi,
          leftColor: mulColor(p.slabSisi, 0.9),
        });

        // Render each floor f = 1 .. shownFloors
        for (let f = 1; f <= shownFloors; f += 1) {
          const z0 = (f - 1) * FLOOR_STRIDE;
          const isBuilt = f <= ownedFloors;
          const floorCont = new Container();
          floorContainersRef.current.kos_utama[f] = floorCont;
          kosUtamaLayer.addChild(floorCont);

          // Dedicated upper badge container per floor (always above slabs & terrace, respects cutaway fade!)
          const badgeCont = new Container();
          floorBadgeContainersRef.current.kos_utama[f] = badgeCont;
          kosBadgeLayer.addChild(badgeCont);

          const gf = new Graphics();
          floorCont.addChild(gf);

          // Floor slab & front corridor overhang (gx = 0..21.0, gy = 5.0..5.6)
          if (f > 1) {
            T(gf, 0, 0, z0 - U.slab, KOS_W + STAIR_W, ROOM_DIM.d + CORRIDOR_D, U.slab, p.slab, {
              rightColor: p.slabSisi,
              leftColor: mulColor(p.slabSisi, 0.9),
            });
          }
          // Corridor floor tile surface (gy = 5.0..5.6)
          S(
            gf,
            [
              [0, ROOM_DIM.d, z0 + 0.2],
              [KOS_W + STAIR_W, ROOM_DIM.d, z0 + 0.2],
              [KOS_W + STAIR_W, ROOM_DIM.d + CORRIDOR_D, z0 + 0.2],
              [0, ROOM_DIM.d + CORRIDOR_D, z0 + 0.2],
            ],
            p.ubinLorong,
            1,
            true,
            p.tinta,
            0.25
          );

          if (!isBuilt) {
            // ==================== LOCKED UPPER FLOOR ====================
            T(gf, 0, 0, z0, KOS_W, ROOM_DIM.d, U.wallH, wallLocked, {
              topColor: p.slab,
              rightColor: wallLockedRight,
              leftColor: wallLockedSide,
            });
            drawFacadeWallMotif(gf, 0, KOS_W, ROOM_DIM.d + 0.01, z0 + 4, z0 + U.wallH - 4, paintCfg, f);

            // Central Lift doors on locked floor (gx = 9.3..10.1, z0..z0+90, matching torenAndRoof in steps/46!)
            S(
              gf,
              [
                [9.3, ROOM_DIM.d + 0.02, z0],
                [10.1, ROOM_DIM.d + 0.02, z0],
                [10.1, ROOM_DIM.d + 0.02, z0 + U.wallH * 0.66],
                [9.3, ROOM_DIM.d + 0.02, z0 + U.wallH * 0.66],
              ],
              0xb9c6c1,
              1,
              true
            );

            // Each of the 6 room slots has a brown wooden door + dark boarded window with contrasting X planks
            for (let slot = 6; slot >= 1; slot -= 1) {
              const gx0 = getKosUtamaSlotGx0(slot);
              S(
                gf,
                [
                  [gx0 + 2.18, ROOM_DIM.d + 0.03, z0],
                  [gx0 + 2.78, ROOM_DIM.d + 0.03, z0],
                  [gx0 + 2.78, ROOM_DIM.d + 0.03, z0 + 94],
                  [gx0 + 2.18, ROOM_DIM.d + 0.03, z0 + 94],
                ],
                p.kayu,
                1,
                true
              );
              const knob = N(gx0 + 2.3, ROOM_DIM.d + 0.04, z0 + 44);
              gf.circle(knob.x, knob.y, 1.6).fill({ color: p.kuningPapan });

              S(
                gf,
                [
                  [gx0 + 0.26, ROOM_DIM.d + 0.03, z0 + 28],
                  [gx0 + 1.96, ROOM_DIM.d + 0.03, z0 + 28],
                  [gx0 + 1.96, ROOM_DIM.d + 0.03, z0 + 94],
                  [gx0 + 0.26, ROOM_DIM.d + 0.03, z0 + 94],
                ],
                0x55625d,
                1,
                true,
                0x2c3632,
                0.75,
                1.2
              );
              const x1 = N(gx0 + 0.18, ROOM_DIM.d + 0.05, z0 + 32);
              const x2 = N(gx0 + 2.04, ROOM_DIM.d + 0.05, z0 + 90);
              const x3 = N(gx0 + 0.18, ROOM_DIM.d + 0.05, z0 + 90);
              const x4 = N(gx0 + 2.04, ROOM_DIM.d + 0.05, z0 + 32);
              gf.beginPath().moveTo(x1.x, x1.y).lineTo(x2.x, x2.y).stroke({ width: 7.0, color: 0x3b2816, alpha: 0.6 });
              gf.beginPath().moveTo(x1.x, x1.y).lineTo(x2.x, x2.y).stroke({ width: 5.6, color: 0x7d5632 });
              gf.beginPath().moveTo(x3.x, x3.y).lineTo(x4.x, x4.y).stroke({ width: 7.0, color: 0x3b2816, alpha: 0.6 });
              gf.beginPath().moveTo(x3.x, x3.y).lineTo(x4.x, x4.y).stroke({ width: 5.6, color: 0x9d7044 });
            }

            // Clickable hit polygon across locked floor facade
            const hitFl = new Graphics();
            S(
              hitFl,
              [
                [0, ROOM_DIM.d, z0],
                [KOS_W, ROOM_DIM.d, z0],
                [KOS_W, ROOM_DIM.d, z0 + U.wallH],
                [0, ROOM_DIM.d, z0 + U.wallH],
              ],
              p.kertas,
              0.001,
              false
            );
            hitFl.eventMode = 'static';
            hitFl.cursor = 'pointer';
            hitFl.on('pointertap', (e) => {
              e.stopPropagation();
              if (dragMovedRef.current) return;
              cb.onClickLockedFloor?.('kos_utama', f);
            });
            floorCont.addChild(hitFl);

            const buildingThisFloor = (st.tukangQueue || []).some(
              (t) => t.type === 'buildFloor' && t.propertyId === 'kos_utama' && t.targetFloor === f
            );

            addWorldPill(badgeCont, 9.7, ROOM_DIM.d + 0.05, z0 + U.wallH * 0.64, {
              text: buildingThisFloor ? `DIBANGUN · LANTAI ${f}` : `TERKUNCI · LANTAI ${f}`,
              bgColor: buildingThisFloor ? p.kuningPapan : p.kunci,
              textColor: buildingThisFloor ? p.tinta : p.kertas,
              fontSize: 10,
              maxScale: 1.8,
              interactive: true,
              onClick: () => cb.onClickLockedFloor?.('kos_utama', f),
            });

            if (f === ownedFloors + 1 && !buildingThisFloor) {
              const nextCfg = FLOOR_BUILD_CONFIG.costByFloor[f];
              if (nextCfg) {
                addWorldPill(badgeCont, 9.7, ROOM_DIM.d + 0.05, z0 + U.wallH * 0.36, {
                  text: `BANGUN ${formatShortRp(nextCfg.cost).toUpperCase()}`,
                  bgColor: p.kuningPapan,
                  textColor: p.tinta,
                  fontSize: 10,
                  maxScale: 1.85,
                  interactive: true,
                  onClick: () => cb.onClickLockedFloor?.('kos_utama', f),
                });
              }
            }
          } else {
            // ==================== OWNED FLOOR: PAINTER'S ORDER ====================
            // Order: Slot 6 (gx=0..3) -> Slot 5 (3..6) -> Slot 4 (6..9) -> Lift (9..10.4) -> Slot 3 (10.4..13.4) -> Slot 2 (13.4..16.4) -> Slot 1 (16.4..19.4)
            const renderRoomSlot = (slot) => {
              const gx0 = getKosUtamaSlotGx0(slot);
              const gx1 = gx0 + ROOM_DIM.w;
              const room = (kosUtama.rooms || []).find((r) => r.floor === f && r.slot === slot);
              if (!room) return;

              const isSelected =
                focusedRoomRef.current?.propertyId === 'kos_utama' &&
                (focusedRoomRef.current?.roomId === room.id || focusedRoomRef.current?.roomId === room.code);

              // Interactive hit box for room (6-vertex convex 3D isometric silhouette)
              const hitR = new Graphics();
              S(
                hitR,
                [
                  [gx0, 0, z0 + U.wallH],
                  [gx1, 0, z0 + U.wallH],
                  [gx1, 0, z0],
                  [gx1, ROOM_DIM.d + CORRIDOR_D, z0],
                  [gx0, ROOM_DIM.d + CORRIDOR_D, z0],
                  [gx0, ROOM_DIM.d + CORRIDOR_D, z0 + U.wallH],
                ],
                p.kertas,
                0.001,
                false
              );
              hitR.eventMode = 'static';
              hitR.cursor = 'pointer';
              hitR.on('pointertap', (e) => {
                e.stopPropagation();
                if (dragMovedRef.current) return;
                cb.onSelectRoom?.('kos_utama', room.id);
              });
              floorCont.addChild(hitR);

              if (!room.unlocked) {
                // Locked Gudang Room (104, 105, 106 initially)
                T(gf, gx0, 0, z0, ROOM_DIM.w, ROOM_DIM.d, U.wallH, wallDark, {
                  topColor: p.slab,
                  rightColor: wallDark,
                  leftColor: wallSide,
                });
                drawFacadeWallMotif(gf, gx0, gx1, ROOM_DIM.d + 0.01, z0 + 4, z0 + U.wallH - 4, paintCfg, f);

                S(
                  gf,
                  [
                    [gx0 + 1.0, ROOM_DIM.d + 0.03, z0],
                    [gx0 + 2.0, ROOM_DIM.d + 0.03, z0],
                    [gx0 + 2.0, ROOM_DIM.d + 0.03, z0 + 98],
                    [gx0 + 1.0, ROOM_DIM.d + 0.03, z0 + 98],
                  ],
                  0x8b9992,
                  1,
                  true
                );
                const d1 = N(gx0 + 0.78, ROOM_DIM.d + 0.05, z0 + 30);
                const d2 = N(gx0 + 2.22, ROOM_DIM.d + 0.05, z0 + 74);
                const d3 = N(gx0 + 0.78, ROOM_DIM.d + 0.05, z0 + 76);
                const d4 = N(gx0 + 2.22, ROOM_DIM.d + 0.05, z0 + 32);
                gf.beginPath().moveTo(d1.x, d1.y).lineTo(d2.x, d2.y).stroke({ width: 6.4, color: 0x3b2816, alpha: 0.55 });
                gf.beginPath().moveTo(d1.x, d1.y).lineTo(d2.x, d2.y).stroke({ width: 5.2, color: p.kayu });
                gf.beginPath().moveTo(d3.x, d3.y).lineTo(d4.x, d4.y).stroke({ width: 6.4, color: 0x3b2816, alpha: 0.55 });
                gf.beginPath().moveTo(d3.x, d3.y).lineTo(d4.x, d4.y).stroke({ width: 5.2, color: p.kayuGelap });

                const unlocking = (st.tukangQueue || []).some(
                  (t) =>
                    t.type === 'unlockRoom' &&
                    (t.propertyId || 'kos_utama') === 'kos_utama' &&
                    t.roomId === room.id
                );
                if (unlocking) {
                  addWorldPill(floorCont, gx0 + 1.5, ROOM_DIM.d + 0.1, z0 + 62, {
                    text: '🔨 RENOVASI',
                    bgColor: p.kuningPapan,
                    textColor: p.tinta,
                    fontSize: 9.5,
                  });
                }

                // Slab lip room number tag ("104", "105", "106") matching Gy() in steps/46!
                addWorldPill(badgeCont, gx0 + 0.9, 5.6, z0 - 6, {
                  text: room.code,
                  bgColor: p.kunci,
                  textColor: p.kertas,
                  alpha: 0.85,
                  fontSize: 9,
                  paddingX: 4,
                  paddingY: 2,
                  radius: 3,
                  minScale: 1.0,
                  maxScale: 1.55,
                  targetPx: 7.8,
                  interactive: true,
                  onClick: () => cb.onSelectRoom?.('kos_utama', room.id),
                });
                return;
              }

              // Unlocked Cutaway Room (1:1 br() + uM/mM/gM/fM!)
              const tier = computeRoomTier(room);
              const floorWoodCol =
                tier.id === 'premium'
                  ? p.lantaiPremium
                  : tier.id === 'nyaman'
                    ? p.lantaiNyaman
                    : p.lantaiStandar;
              const backWallCol =
                tier.id === 'premium'
                  ? p.dindingPremium
                  : tier.id === 'nyaman'
                    ? p.dindingNyaman
                    : p.dindingStandar;

              // 1) Wood Floor + 5 subtle plank lines (6 strips matching steps/93!)
              S(
                gf,
                [
                  [gx0, 0, z0 + 0.3],
                  [gx1, 0, z0 + 0.3],
                  [gx1, ROOM_DIM.d, z0 + 0.3],
                  [gx0, ROOM_DIM.d, z0 + 0.3],
                ],
                floorWoodCol,
                1,
                true,
                isSelected ? p.kuningPapan : p.tinta,
                isSelected ? 0.95 : 0.4,
                isSelected ? 2.2 : 1.0
              );
              for (let pl = 1; pl < 6; pl += 1) {
                const ky = (pl * ROOM_DIM.d) / 6;
                S(
                  gf,
                  [
                    [gx0, ky - 0.01, z0 + 0.38],
                    [gx1, ky - 0.01, z0 + 0.38],
                    [gx1, ky + 0.01, z0 + 0.38],
                    [gx0, ky + 0.01, z0 + 0.38],
                  ],
                  p.tinta,
                  0.08,
                  false
                );
              }

              // 2) Interior Back Wall at gy = 0 (z0 .. z0+wallH)
              S(
                gf,
                [
                  [gx0, 0, z0],
                  [gx1, 0, z0],
                  [gx1, 0, z0 + U.wallH],
                  [gx0, 0, z0 + U.wallH],
                ],
                backWallCol,
                1,
                true,
                p.tinta,
                0.4
              );

              // Wood-framed window on back wall [gx0+1.75..gx0+2.6, 0, z0+wallH*0.34..z0+wallH*0.64] (1:1 br()!)
              const winPaneCol = isNight
                ? room.tenant?.rgbWindow
                  ? 0xa855f7
                  : room.tenant
                    ? 0xf6d86a
                    : 0x46525a
                : 0xbfdff0;
              if (kosUtama?.isApartment) {
                S(
                  gf,
                  [
                    [gx0 + 1.45, 0.03, z0 + U.wallH * 0.2],
                    [gx0 + 2.75, 0.03, z0 + U.wallH * 0.2],
                    [gx0 + 2.75, 0.03, z0 + U.wallH * 0.72],
                    [gx0 + 1.45, 0.03, z0 + U.wallH * 0.72],
                  ],
                  winPaneCol,
                  1,
                  true,
                  0x475569,
                  0.9,
                  2.0
                );
                const wmB = N(gx0 + 2.1, 0.04, z0 + U.wallH * 0.2);
                const wmT = N(gx0 + 2.1, 0.04, z0 + U.wallH * 0.72);
                gf.beginPath().moveTo(wmB.x, wmB.y).lineTo(wmT.x, wmT.y).stroke({ width: 1.6, color: 0x475569 });
              } else {
                S(
                  gf,
                  [
                    [gx0 + 1.75, 0.03, z0 + U.wallH * 0.34],
                    [gx0 + 2.6, 0.03, z0 + U.wallH * 0.34],
                    [gx0 + 2.6, 0.03, z0 + U.wallH * 0.64],
                    [gx0 + 1.75, 0.03, z0 + U.wallH * 0.34 + U.wallH * 0.3],
                  ],
                  winPaneCol,
                  1,
                  true,
                  p.kayu,
                  1,
                  2.0
                );
              }

              // 3) Sloped Cutaway Side Partition Wall at gx = gx0 (Ai.back = 0.82, Ai.front = 0.12 matching steps/93!)
              S(
                gf,
                [
                  [gx0 + 0.01, 0, z0],
                  [gx0 + 0.01, ROOM_DIM.d, z0],
                  [gx0 + 0.01, ROOM_DIM.d, z0 + U.wallH * 0.12],
                  [gx0 + 0.01, 0, z0 + U.wallH * 0.82],
                ],
                wallSide,
                0.52,
                true,
                p.tinta,
                0.4,
                1.0
              );

              // 4) 1:1 Extracted 3D Isometric Furniture (uM, mM, gM, fM with Oi = 2.0!)
              const fac = room.facilities || {};
              const oi = 2.0;
              const ensuiteLv = fac.ensuite || 0;

              // Ensuite Bathroom [gx0..gx0+1.0, oi..oi+1.2]
              if (ensuiteLv >= 1) {
                S(
                  gf,
                  [
                    [gx0, oi, z0 + 0.5],
                    [gx0 + 1.0, oi, z0 + 0.5],
                    [gx0 + 1.0, oi + 1.2, z0 + 0.5],
                    [gx0, oi + 1.2, z0 + 0.5],
                  ],
                  ensuiteLv >= 5 ? 0xf2f0e9 : 0xe6f4ea,
                  1,
                  false
                );
                T(gf, gx0 + 0.1, oi + 0.1, z0, 0.4, 0.35, 18, 0xffffff);
                if (ensuiteLv >= 2) {
                  T(gf, gx0 + 0.75, oi + 0.05, z0 + 70, 0.12, 0.12, 4, 0xb9c5c8);
                  S(gf, [[gx0 + 0.55, oi + 0.1, z0 + 0.6], [gx0 + 0.95, oi + 0.1, z0 + 0.6], [gx0 + 0.95, oi + 0.5, z0 + 0.6], [gx0 + 0.55, oi + 0.5, z0 + 0.6]], 0xbfdfda, 1, false);
                }
                if (ensuiteLv >= 3) T(gf, gx0 + 0.1, oi + 0.02, z0 + 52, 0.5, 0.2, 18, 0xfafafa);
                if (ensuiteLv >= 4) T(gf, gx0 + 0.08, oi + 0.62, z0 + 0.5, 0.84, 0.5, 11, 0xffffff);
                S(
                  gf,
                  [
                    [gx0 + 1.0, oi, z0],
                    [gx0 + 1.0, oi + 1.2, z0],
                    [gx0 + 1.0, oi + 1.2, z0 + 60],
                    [gx0 + 1.0, oi, z0 + 60],
                  ],
                  0xbfdfda,
                  0.45,
                  true,
                  0x8fb8b4,
                  0.8
                );
              }

              // AC unit on back wall
              const acLv = fac.ac || 0;
              if (acLv >= 1) {
                T(gf, gx0 + 0.65, 0.04, z0 + U.wallH * 0.66, 0.8 + Math.min(acLv, 3) * 0.1, 0.22, 10 + Math.min(acLv, 3), 0xf7fbfb);
              }

              // Wardrobe (Lemari)
              const wardLv = fac.wardrobe || 0;
              if (wardLv >= 1) {
                const ww = [0, 0.75, 0.95, 1.2, 1.35, 1.5][Math.min(wardLv, 5)];
                const wh = [0, 52, 62, 74, 80, 84][Math.min(wardLv, 5)];
                const wx = gx0 + (ensuiteLv ? 1.1 : 0.1);
                const wy = 0.12;
                T(gf, wx, wy, z0, ww, 0.5, wh, wardLv >= 4 ? 0xe9dfcf : wardLv >= 2 ? p.kayuGelap : p.kayu);
                if (wardLv >= 3) {
                  S(
                    gf,
                    [
                      [wx + ww * 0.55, wy + 0.51, z0 + 10],
                      [wx + ww * 0.9, wy + 0.51, z0 + 10],
                      [wx + ww * 0.9, wy + 0.51, z0 + wh - 8],
                      [wx + ww * 0.55, wy + 0.51, z0 + wh - 8],
                    ],
                    0xcfe6f5,
                    1,
                    false
                  );
                }
              }

              // Bed (1:1 mM(): len along +gx, wid along +gy at gx0+1.15, gy=2.65 matching steps/46 & steps/93!)
              {
                const bedLv = fac.goodBed || 0;
                const bedSpecs = [
                  { len: 1.6, wid: 0.8, h: 5 },
                  { len: 1.6, wid: 0.85, h: 7 },
                  { len: 1.65, wid: 0.9, h: 10 },
                  { len: 1.7, wid: 0.95, h: 10 },
                  { len: 1.75, wid: 1.25, h: 11 },
                  { len: 1.8, wid: 1.45, h: 12 },
                  { len: 1.8, wid: 1.45, h: 13 },
                  { len: 1.85, wid: 1.5, h: 16 },
                ];
                const blanketCols = [0xf1ece2, 0xffffff, 0xf3f7ff, 0xdfe8ff, 0xcfe2ff, 0xffe0e8, 0xffffff, 0xe7eff9];
                const spec = bedSpecs[Math.min(bedLv, bedSpecs.length - 1)];
                const bx = gx0 + 1.15;
                const by = oi + 0.65; // 2.65
                const frameH = bedLv >= 3 ? 8 : 0;
                if (bedLv >= 3) {
                  T(gf, bx, by, z0, spec.len, spec.wid, 8, p.kayuGelap);
                }
                T(gf, bx + 0.04, by + 0.04, z0 + frameH, spec.len - 0.08, spec.wid - 0.08, spec.h, 0xfafafa);
                T(
                  gf,
                  bx + spec.len * 0.38,
                  by + 0.03,
                  z0 + frameH + spec.h,
                  spec.len * 0.6,
                  spec.wid - 0.06,
                  2,
                  blanketCols[Math.min(bedLv, blanketCols.length - 1)]
                );
                if (bedLv >= 6) {
                  T(
                    gf,
                    bx + spec.len * 0.78,
                    by + 0.02,
                    z0 + frameH + spec.h + 2,
                    spec.len * 0.14,
                    spec.wid - 0.04,
                    1,
                    bedLv >= 7 ? 0x3f8f5a : 0x8a2b2b
                  );
                }
                const pillowCount = bedLv >= 4 ? 2 : 1;
                for (let pi = 0; pi < pillowCount; pi += 1) {
                  const pSpan = (spec.wid - 0.2) / pillowCount;
                  T(gf, bx + 0.1, by + 0.1 + pi * pSpan, z0 + frameH + spec.h, 0.3, pSpan - 0.05, 4, 0xe9e2f2);
                }
                if (bedLv >= 3) {
                  T(gf, bx - 0.08, by, z0, 0.08, spec.wid, 26 + bedLv * 1.5, p.kayuGelap);
                }
              }

              // Desk + Chair (1:1 gM())
              const deskLv = fac.desk || 0;
              if (deskLv >= 1) {
                const dx = gx0 + 1.95;
                const dy = oi + 2.17;
                T(gf, dx, dy, z0, 1.0, 0.43, 22, deskLv >= 3 ? p.kayuGelap : p.kayuTerang);
                if (deskLv >= 4) T(gf, dx - 0.4, dy, z0, 0.4, 0.43, 22, p.kayuGelap);
                if (deskLv >= 3) {
                  T(gf, dx + 0.3, dy + 0.1, z0 + 22, 0.4, 0.3, 2, 0x3a3f3c);
                }
                const chH = deskLv >= 2 ? 16 : 12;
                const chCol = deskLv >= 4 ? 0x2b2b2b : p.hijauPagar;
                T(gf, dx + 0.35, dy + 0.45, z0, 0.35, 0.3, chH, chCol);
                if (deskLv >= 2) T(gf, dx + 0.35, dy + 0.72, z0 + chH, 0.35, 0.06, deskLv >= 4 ? 24 : 16, chCol);
              }

              // Mini Fridge (1:1 fM())
              const fridgeLv = fac.fridge || 0;
              if (fridgeLv >= 1) {
                const fw = [0, 0.45, 0.5, 0.75, 0.8, 0.8][Math.min(fridgeLv, 5)];
                const fh = [0, 20, 30, 40, 44, 44][Math.min(fridgeLv, 5)];
                T(gf, gx0 + 0.1, oi + 1.35, z0, fw, fw, fh, 0xf4f7f8);
              }

              // TV + Stand (1:1 fM())
              const tvLv = fac.tv || 0;
              if (tvLv >= 1) {
                const tvW = [0, 0.6, 0.8, 1.0, 1.1, 1.1][Math.min(tvLv, 5)];
                const tvH = [0, 16, 20, 26, 30, 30][Math.min(tvLv, 5)];
                const tx = gx0 + 0.1;
                const ty = oi + 2.65;
                T(gf, tx, ty, z0, tvW + 0.1, 0.3, 12, p.kayuGelap);
                S(
                  gf,
                  [
                    [tx + 0.05, ty + 0.12, z0 + 14],
                    [tx + 0.05 + tvW, ty + 0.12, z0 + 14],
                    [tx + 0.05 + tvW, ty + 0.12, z0 + 14 + tvH],
                    [tx + 0.05, ty + 0.12, z0 + 14 + tvH],
                  ],
                  isNight && room.tenant ? 0x7cc4ff : 0x2a3338,
                  1,
                  true
                );
              }

              // Dirty room trash bag indicator ONLY when room.dirty > 35 (never false-triggers on Day 1!)
              if ((room.dirty || 0) > 35) {
                const dp = N(gx0 + 0.65, 4.15, z0 + 1);
                gf.ellipse(dp.x, dp.y + 1, 7, 3.5).fill({ color: p.tinta, alpha: 0.18 });
                gf.circle(dp.x, dp.y - 4.4, 5.6).fill({ color: 0xf4a5b5 }).stroke({ width: 1.1, color: p.tinta, alpha: 0.72 });
                gf.poly([dp.x - 2.8, dp.y - 9.4, dp.x + 2.8, dp.y - 9.4, dp.x, dp.y - 13.0]).fill({ color: 0xf4a5b5 }).stroke({ width: 1.0, color: p.tinta, alpha: 0.72 });
              }

              // 5) Chibi Tenant sprite + mood pill OR back-wall KOSONG badge inside floorCont (naturally occluded by upper floors from outside, revealed on cutaway!)
              if (room.tenant) {
                const tp = N(gx0 + 1.55, 2.35, z0 + 1);
                const shirtCol = parseInt(String(room.tenant.avatarColor || '#3b82f6').replace('#', ''), 16) || 0x3b82f6;
                gf.ellipse(tp.x, tp.y + 1, 7, 3.4).fill({ color: p.tinta, alpha: 0.24 });
                gf.roundRect(tp.x - 4.0, tp.y - 8.5, 3.3, 8.2, 1.2).fill({ color: 0x334155 }).stroke({ width: 1.15, color: p.tinta });
                gf.roundRect(tp.x + 0.7, tp.y - 8.5, 3.3, 8.2, 1.2).fill({ color: 0x334155 }).stroke({ width: 1.15, color: p.tinta });
                gf.roundRect(tp.x - 5.8, tp.y - 20.5, 11.6, 12.6, 3.8).fill({ color: shirtCol }).stroke({ width: 1.35, color: p.tinta });
                gf.poly([tp.x - 2.2, tp.y - 20.2, tp.x, tp.y - 17.2, tp.x + 2.2, tp.y - 20.2]).fill({ color: 0xffffff });
                gf.circle(tp.x, tp.y - 27.5, 6.6).fill({ color: 0xf7d9b5 }).stroke({ width: 1.35, color: p.tinta });
                gf.beginPath().arc(tp.x, tp.y - 28.5, 6.7, Math.PI * 0.92, Math.PI * 2.08, false).fill({ color: 0x262626 }).stroke({ width: 1.1, color: p.tinta });
                gf.circle(tp.x - 2.1, tp.y - 26.8, 1.1).fill({ color: p.tinta });
                gf.circle(tp.x + 2.1, tp.y - 26.8, 1.1).fill({ color: p.tinta });
                gf.circle(tp.x - 3.6, tp.y - 25.4, 1.1).fill({ color: 0xf48fb1, alpha: 0.55 });
                gf.circle(tp.x + 3.6, tp.y - 25.4, 1.1).fill({ color: 0xf48fb1, alpha: 0.55 });

                const mood = computeTenantHappiness(room, kosUtama, st);
                const moodEmoji = mood >= 75 ? '😊' : mood >= 48 ? '😐' : '😟';
                addWorldPill(floorCont, gx0 + 1.55, 2.35, z0 + 44, {
                  text: `${moodEmoji} ${mood}%`,
                  bgColor: p.kertas,
                  textColor: p.tinta,
                  borderColor: mood >= 50 ? p.hijauPagar : p.merahBata,
                  borderWidth: 1.3,
                  fontSize: 9.5,
                  fontFamily: 'IBM Plex Mono, monospace',
                  paddingX: 5,
                  paddingY: 2,
                  radius: 999,
                  interactive: true,
                  onClick: () => cb.onSelectRoom?.('kos_utama', room.id),
                });
              } else {
                addWorldPill(floorCont, gx0 + 1.5, 0.9, z0 + U.wallH * 0.3, {
                  text: 'KOSONG',
                  bgColor: p.kuningPapan,
                  textColor: p.tinta,
                  fontSize: 10.5,
                  paddingX: 5,
                  paddingY: 2,
                  radius: 3,
                  interactive: true,
                  onClick: () => cb.onSelectRoom?.('kos_utama', room.id),
                });
              }

              // 6) Slab Lip Room Number & Rent Tag ("101 · 1,2JT") matching 1:1 Gy() in steps/46 & steps/93!
              const shortPrice = formatShortRp(room.rent).replace(/^Rp\s*/i, '').toUpperCase();
              addWorldPill(badgeCont, gx0 + 0.9, 5.6, z0 - 6, {
                text: `${room.code} · ${shortPrice}`,
                bgColor: isSelected ? p.kuningPapan : p.hijauPagar,
                textColor: isSelected ? p.tinta : p.kertas,
                alpha: isSelected ? 1 : 0.88,
                fontSize: 8.5,
                paddingX: 4,
                paddingY: 1.6,
                radius: 3,
                minScale: 1.0,
                maxScale: 1.25,
                targetPx: 6.6,
                interactive: true,
                onClick: () => cb.onSelectRoom?.('kos_utama', room.id),
              });
            };

            // Draw right 3 slots first (further back: slot 6, 5, 4)
            renderRoomSlot(6);
            renderRoomSlot(5);
            renderRoomSlot(4);

            // Central Lift Bay (kf: gx = 9.0 .. 10.4)
            {
              const liftBuilt = (st.sharedFacilities?.lift || 0) >= 1;
              const liftQueued = (st.tukangQueue || []).some(
                (t) => (t.type === 'lift' || t.type === 'upgradeSharedFacility') && t.facilityId === 'lift'
              );
              T(gf, 9.05, 0.2, z0, 1.3, 4.75, 125, 0xb8c2bd);
              S(
                gf,
                [
                  [9.3, 4.96, z0 + 2],
                  [10.1, 4.96, z0 + 2],
                  [10.1, 4.96, z0 + U.wallH * 0.66],
                  [9.3, 4.96, z0 + U.wallH * 0.66],
                ],
                0xc9d2ce,
                1,
                true
              );
              const seamB = N(9.7, 4.97, z0 + 2);
              const seamT = N(9.7, 4.97, z0 + U.wallH * 0.66);
              gf.beginPath().moveTo(seamB.x, seamB.y).lineTo(seamT.x, seamT.y).stroke({ width: 1.4, color: 0x475569 });

              if (f === 1) {
                const liftHit = new Graphics();
                S(
                  liftHit,
                  [
                    [9.05, 4.98, z0],
                    [10.35, 4.98, z0],
                    [10.35, 4.98, z0 + 108],
                    [9.05, 4.98, z0 + 108],
                  ],
                  p.kertas,
                  0.001,
                  false
                );
                liftHit.eventMode = 'static';
                liftHit.cursor = 'pointer';
                liftHit.on('pointertap', (e) => {
                  e.stopPropagation();
                  if (dragMovedRef.current) return;
                  cb.onOpenModal?.('facilities');
                });
                floorCont.addChild(liftHit);
              }

              if (!liftBuilt) {
                for (let hz = 0; hz < 4; hz += 1) {
                  const hzZ = z0 + U.wallH * 0.24 + hz * 7;
                  S(
                    gf,
                    [
                      [9.25, 4.98, hzZ],
                      [10.15, 4.98, hzZ + 12],
                      [10.15, 4.98, hzZ + 15],
                      [9.25, 4.98, hzZ + 3],
                    ],
                    hz % 2 ? p.tinta : p.kuningPapan,
                    0.95,
                    false
                  );
                }
                if (f === 1) {
                  addWorldPill(floorCont, 9.7, 5.0, z0 + U.wallH * 0.8, {
                    text: liftQueued ? '🛗 PASANG LIFT' : '🛗 LIFT RUSAK',
                    bgColor: liftQueued ? p.kuningPapan : p.merahBata,
                    textColor: liftQueued ? p.tinta : p.kertas,
                    fontSize: 9,
                    paddingX: 4,
                    paddingY: 2,
                    radius: 3,
                    minScale: 1.0,
                    maxScale: 1.5,
                    targetPx: 7.8,
                    interactive: true,
                    onClick: () => cb.onOpenModal?.('facilities'),
                  });
                }
              } else if (f === 1) {
                addWorldPill(floorCont, 9.7, 5.0, z0 + U.wallH * 0.8, {
                  text: '🛗 LIFT',
                  bgColor: p.hijauPagar,
                  textColor: p.kertas,
                  fontSize: 9,
                  paddingX: 4,
                  paddingY: 2,
                  radius: 3,
                  minScale: 1.0,
                  maxScale: 1.5,
                  targetPx: 7.8,
                  interactive: true,
                  onClick: () => cb.onOpenModal?.('facilities'),
                });
              }
            }

            // Draw left 3 slots next (closer to viewer: slot 3, 2, 1)
            renderRoomSlot(3);
            renderRoomSlot(2);
            renderRoomSlot(1);
          }

          // ==================== LEFT STAIRCASE BAY (1:1 jM + kM: gx = 19.4 .. 21.0, gy = 0 .. 5.6, in front of Room 101!) ====================
          {
            const gStair = new Graphics();
            floorCont.addChild(gStair);
            const sx0 = KOS_W; // 19.4
            const sx1 = KOS_W + STAIR_W; // 21.0
            const stairWallBack = mulColor(wallSide, 1.05);
            // Back wall of stairwell (gy = 0, gx = 19.4..21.0)
            S(
              gStair,
              [
                [sx0, 0, z0],
                [sx1, 0, z0],
                [sx1, 0, z0 + U.wallH],
                [sx0, 0, z0 + U.wallH],
              ],
              stairWallBack,
              1,
              true,
              p.tinta,
              0.4
            );

            // Front landing slab of stairwell (gy = 4.6..5.6)
            S(
              gStair,
              [
                [sx0, 4.6, z0 + 0.5],
                [sx1, 4.6, z0 + 0.5],
                [sx1, ROOM_DIM.d + CORRIDOR_D, z0 + 0.5],
                [sx0, ROOM_DIM.d + CORRIDOR_D, z0 + 0.5],
              ],
              p.ubinLorong,
              1,
              true,
              p.tinta,
              0.35
            );

            // Mid-landing at back (gy = 0..0.4, z = z0 + 71..74)
            T(gStair, sx0 + 0.08, 0, z0 + FLOOR_STRIDE * 0.5 - 3, 1.44, 0.4, 3, stairPal.landing || stairPal.inner);

            // 8 solid step columns going UP-BACK (gx = 20.22, w = 0.7) + 8 solid step columns coming UP-FRONT (gx = 19.48, w = 0.7)
            const stepCount = 8;
            const landMargin = 0.4;
            const stepD = (ROOM_DIM.d - landMargin * 2) / stepCount; // 0.525
            const stepRise = FLOOR_STRIDE / 2 / stepCount; // 9.25
            const stepDraws = [];
            for (let s = 0; s < stepCount; s += 1) {
              const py1 = ROOM_DIM.d - landMargin - (s + 1) * stepD;
              const col1 = s % 2 === 1 ? stairPal.inner : stairPal.outer;
              stepDraws.push({
                y: py1,
                draw: () => T(gStair, sx0 + 0.82, py1, z0, 0.7, stepD, stepRise * (s + 1), col1),
              });
              const py2 = landMargin + s * stepD;
              const col2 = s % 2 === 0 ? stairPal.inner : stairPal.outer;
              stepDraws.push({
                y: py2,
                draw: () => T(gStair, sx0 + 0.08, py2, z0 + FLOOR_STRIDE * 0.5, 0.7, stepD, stepRise * (s + 1), col2),
              });
            }
            stepDraws.sort((a, b) => a.y - b.y).forEach((d) => d.draw());

            // Ruang CS flush door on Floor 1 outer stairwell face (1:1 kM() in steps/46 & steps/93!)
            if (f === 1) {
              const csCount = st.staffTeams?.cleaner?.count || (st.staff?.cleaner ? 1 : 0);
              const csDoorGx = sx0 + 0.82 + 0.7 + 0.01;
              const csCol = csCount > 0 ? p.hijauPagar : p.kunci;
              S(
                gStair,
                [
                  [csDoorGx, 0.5, 0],
                  [csDoorGx, 1.05, 0],
                  [csDoorGx, 1.05, 48],
                  [csDoorGx, 0.5, 48],
                ],
                csCol,
                1,
                true,
                p.tinta,
                0.5
              );
              S(
                gStair,
                [
                  [csDoorGx + 0.01, 0.62, 30],
                  [csDoorGx + 0.01, 0.93, 30],
                  [csDoorGx + 0.01, 0.93, 42],
                  [csDoorGx + 0.01, 0.62, 42],
                ],
                0x9fc4d4,
                1,
                false
              );
              const csKnob = N(csDoorGx + 0.01, 0.95, 22);
              gStair.circle(csKnob.x, csKnob.y, 1.6).fill({ color: p.kuningPapan });

              addWorldPill(badgeCont, csDoorGx + 0.05, 0.78, 66, {
                text: csCount > 0 ? `🧹 RUANG CS · ${csCount}` : '🧹 RUANG CS (KOSONG)',
                bgColor: csCol,
                textColor: p.kertas,
                fontSize: 9.5,
                maxScale: 1.75,
                interactive: true,
                onClick: () => cb.onOpenModal?.('facilities'),
              });
            }

            // Dual Sloped Handrails + Balusters (Outer gx = 21.0 AND Center Divider gx = 20.2 matching steps/93!)
            const railH = 34;
            const midZ = z0 + FLOOR_STRIDE * 0.5;
            // Outer flight 1 posts & sloped rail (gy: 4.6 -> 0.4, z: z0 -> midZ)
            for (let sp = 0; sp <= 4; sp += 1) {
              const t = sp / 4;
              const py = 4.6 + (0.4 - 4.6) * t;
              const pz = z0 + (midZ - z0) * t;
              S(gStair, [[sx1, py - 0.025, pz], [sx1, py + 0.025, pz], [sx1, py + 0.025, pz + railH], [sx1, py - 0.025, pz + railH]], stairPal.rail, 1, false);
            }
            S(gStair, [[sx1, 4.6, z0 + railH - 4], [sx1, 0.4, midZ + railH - 4], [sx1, 0.4, midZ + railH], [sx1, 4.6, z0 + railH]], stairPal.rail, 1, true, p.tinta, 0.35);
            // Outer mid-landing rail (gy: 0 -> 0.4 at midZ)
            S(gStair, [[sx1, -0.025, midZ], [sx1, 0.025, midZ], [sx1, 0.025, midZ + railH], [sx1, -0.025, midZ + railH]], stairPal.rail, 1, false);
            S(gStair, [[sx1, 0, midZ + railH - 4], [sx1, 0.4, midZ + railH - 4], [sx1, 0.4, midZ + railH], [sx1, 0, midZ + railH]], stairPal.rail, 1, true, p.tinta, 0.35);

            // Center divider posts & both sloped rails at gx = sx0 + 0.8 (20.2)
            const divX = sx0 + 0.8;
            for (let sp = 0; sp <= 4; sp += 1) {
              const t = sp / 4;
              const pyA = 4.6 + (0.4 - 4.6) * t;
              const pzA = z0 + (midZ - z0) * t;
              S(gStair, [[divX, pyA - 0.02, pzA], [divX, pyA + 0.02, pzA], [divX, pyA + 0.02, pzA + railH], [divX, pyA - 0.02, pzA + railH]], stairPal.rail, 1, false);
              const pyB = 0.4 + (4.6 - 0.4) * t;
              const pzB = midZ + (FLOOR_STRIDE * 0.5) * t;
              S(gStair, [[divX, pyB - 0.02, pzB], [divX, pyB + 0.02, pzB], [divX, pyB + 0.02, pzB + railH], [divX, pyB - 0.02, pzB + railH]], stairPal.rail, 1, false);
            }
            S(gStair, [[divX, 4.6, z0 + railH - 4], [divX, 0.4, midZ + railH - 4], [divX, 0.4, midZ + railH], [divX, 4.6, z0 + railH]], stairPal.rail, 1, true, p.tinta, 0.35);
            S(gStair, [[divX, 0.4, midZ + railH - 4], [divX, 4.6, z0 + FLOOR_STRIDE + railH - 4], [divX, 4.6, z0 + FLOOR_STRIDE + railH], [divX, 0.4, midZ + railH]], stairPal.rail, 1, true, p.tinta, 0.35);

            // ==================== BALCONY IRON RAILING ON FLOORS >= 2 ====================
            if (f >= 2) {
              const gyRail = ROOM_DIM.d + CORRIDOR_D - 0.03;
              const gxEnd = KOS_W + STAIR_W - 0.03;

              for (let rx = 0; rx <= gxEnd + 0.01; rx += 0.5) {
                const b = N(rx, gyRail, z0);
                const t = N(rx, gyRail, z0 + railH);
                gStair.beginPath().moveTo(b.x, b.y).lineTo(t.x, t.y).stroke({ width: 1.5, color: stairPal.rail });
              }
              for (const rz of [z0 + 16, z0 + railH]) {
                const a = N(0, gyRail, rz);
                const b = N(gxEnd, gyRail, rz);
                gStair.beginPath().moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: rz === z0 + railH ? 2.6 : 1.5, color: stairPal.rail });
              }
              for (const ry of [4.6, 5.1, gyRail]) {
                const b = N(gxEnd, ry, z0);
                const t = N(gxEnd, ry, z0 + railH);
                gStair.beginPath().moveTo(b.x, b.y).lineTo(t.x, t.y).stroke({ width: 1.6, color: stairPal.rail });
              }
              const sa = N(gxEnd, 4.6, z0 + railH);
              const sb = N(gxEnd, gyRail, z0 + railH);
              gStair.beginPath().moveTo(sa.x, sa.y).lineTo(sb.x, sb.y).stroke({ width: 2.4, color: stairPal.rail });
            }
          }
        }

        // ==================== ROOFTOP, ROOF SHAPE, CYLINDRICAL BLUE TOREN & SIGNBOARD ====================
        {
          const zRoof = shownFloors * FLOOR_STRIDE - U.slab;
          const roofCont = new Container();
          roofContainersRef.current.kos_utama = roofCont;
          kosUtamaLayer.addChild(roofCont);

          const gRoof = new Graphics();
          roofCont.addChild(gRoof);

          // Roof slab + clean fascia (matching torenAndRoof in steps/46!)
          T(gRoof, 0, 0, zRoof, KOS_W + STAIR_W, ROOM_DIM.d + CORRIDOR_D, 8, roofPal.top, {
            rightColor: roofPal.side,
            leftColor: mulColor(roofPal.side, 0.88),
          });

          const roofShapeExtraZ = drawBuildingRoofShape(
            gRoof,
            0,
            0,
            KOS_W + STAIR_W,
            ROOM_DIM.d + CORRIDOR_D,
            zRoof + 8,
            activeRoofShapeId,
            roofPal
          );

          // Cylindrical-top Blue Water Tank (toren) on 2 grey legs at (1.2, 0.4) matching steps/46!
          if (activeRoofShapeId === 'datar') {
            T(gRoof, 1.4, 0.6, zRoof + 8, 0.14, 0.14, 22, p.kunci);
            T(gRoof, 2.2, 0.6, zRoof + 8, 0.14, 0.14, 22, p.kunci);
            T(gRoof, 1.2, 0.4, zRoof + 30, 1.3, 1.3, 30, p.toren);
            const topCap = N(1.85, 1.05, zRoof + 60);
            gRoof.ellipse(topCap.x, topCap.y, 20, 10).fill({ color: mulColor(p.toren, 1.15) });
          }

          // Sky Pool & Rooftop Bar if megaFacility built!
          if (st.megaFacilities?.sky_pool || st.megaFacilities?.skyPoolBar) {
            const skyActive = st.skyPoolActive !== false;
            if (activeRoofShapeId === 'datar') {
              T(gRoof, 5.2, 0.9, zRoof + 8, 9.5, 3.2, 9, p.ubin);
              S(gRoof, [[5.6, 1.2, zRoof + 17.5], [14.3, 1.2, zRoof + 17.5], [14.3, 3.8, zRoof + 17.5], [5.6, 3.8, zRoof + 17.5]], skyActive ? p.air : 0x94a3b8, 1, true);
              T(gRoof, 15.4, 1.1, zRoof + 8, 2.8, 2.8, 16, p.kayu);
            }
            addWorldPill(roofCont, 10.2, 2.4, zRoof + 36 + roofShapeExtraZ, {
              text: skyActive ? '🏊 SKY POOL & BAR (+5%)' : '🏊 SKY POOL (TUTUP)',
              bgColor: skyActive ? 0x0284c7 : p.kunci,
              textColor: p.kertas,
              fontSize: 10,
              interactive: true,
              onClick: () => cb.onOpenModal?.('facilities'),
            });
          }

          // Two-post "TERIMA KOS / {KOS NAME}" signboard at gx = KOS_W * 0.6 = 11.64, gy = 4.7 (exact 1:1 yM()!)
          const signBaseZ = zRoof + 8 + roofShapeExtraZ;
          const signGx = KOS_W * 0.6;
          const signGy = ownedFloors < shownFloors ? 4.7 : 0.45;
          if (signStyle.glowColor !== null) {
            const gp = N(signGx, signGy, signBaseZ + 40);
            gRoof.ellipse(gp.x, gp.y, 48, 17).fill({ color: signStyle.glowColor, alpha: 0.25 });
          }
          addWoodenPostSign(roofCont, gRoof, signGx, signGy, signBaseZ, {
            postH: 30,
            twoPosts: true,
            postSpanGx: 3.2,
            postColor: p.hijauPagar,
            title: kosUtama?.isApartment ? 'APARTEMEN' : 'TERIMA KOS',
            subText: (st.kosName || 'KOS SEJAHTERA').toUpperCase(),
            bgColor: signStyle.bgColor,
            borderColor: signStyle.borderColor,
            borderWidth: 3,
            titleColor: signStyle.titleColor,
            subColor: signStyle.subColor,
            fontSize: 12.5,
            maxScale: 1.95,
            onClick: () => cb.onOpenModal?.('kos'),
          });
        }
      }

      // ----------------------------------------------------------------------
      // 7. FRONT TERRACE, WARUNG, KOS KEDUA (Cm), PARKING (E3), POS SATPAM, FENCE, LEFT LOTS & LAMPS
      // ----------------------------------------------------------------------
      const gYardBack = new Graphics();
      frontYardLotsLayer.addChild(gYardBack);

      // Front Terrace Tiles (-0.5..21.5, gy = 5.0..7.1) + subtle 1.0x0.7 tile grid seams (1:1 rM()!) + Driveway out to gate
      S(gYardBack, [[-0.5, 5.0, 0.12], [21.5, 5.0, 0.12], [21.5, 7.1, 0.12], [-0.5, 7.1, 0.12]], p.ubin, 1, true, p.tinta, 0.18);
      for (let tx = 0; tx < 21.5; tx += 1) {
        S(gYardBack, [[tx - 0.012, 5.0, 0.13], [tx + 0.012, 5.0, 0.13], [tx + 0.012, 7.1, 0.13], [tx - 0.012, 7.1, 0.13]], p.tinta, 0.07, false);
      }
      for (let ty = 5.7; ty < 7.1; ty += 0.7) {
        S(gYardBack, [[-0.5, ty - 0.012, 0.13], [21.5, ty - 0.012, 0.13], [21.5, ty + 0.012, 0.13], [-0.5, ty + 0.012, 0.13]], p.tinta, 0.07, false);
      }
      S(gYardBack, [[16.2, 7.1, 0.12], [18.8, 7.1, 0.12], [18.8, 12.7, 0.12], [16.2, 12.7, 0.12]], p.ubin, 1, false);

      // Cosmetic Yard Props (7 items)
      const activeYardProps = st.cosmetics?.activeYardProps || [];
      if (activeYardProps.includes('kolam_koi')) {
        T(gYardBack, 1.2, 5.6, 0.2, 2.2, 1.2, 5, p.beton);
        S(gYardBack, [[1.35, 5.75, 5.4], [3.25, 5.75, 5.4], [3.25, 6.65, 5.4], [1.35, 6.65, 5.4]], p.air, 1, false);
      }
      if (activeYardProps.includes('gazebo')) {
        T(gYardBack, 21.1, 5.4, 0.2, 1.8, 1.5, 4, p.kayu);
        S(gYardBack, [[20.9, 5.2, 26], [23.1, 5.2, 26], [22.0, 6.15, 38]], p.kayuGelap, 1, true);
      }
      if (activeYardProps.includes('taman_bunga')) {
        drawBush(gYardBack, 5.5, 6.8, true);
        drawBush(gYardBack, 9.5, 6.8, true);
        drawBush(gYardBack, 14.0, 6.8, true);
      }
      if (activeYardProps.includes('lampu_taman')) {
        drawStreetLamp3D(gYardBack, 4.0, 6.9, 1, isNight);
        drawStreetLamp3D(gYardBack, 15.5, 6.9, 1, isNight);
      }
      if (activeYardProps.includes('air_mancur')) {
        T(gYardBack, 6.8, 5.6, 0.2, 1.5, 1.2, 6, p.slab);
        S(gYardBack, [[6.95, 5.75, 6.4], [8.15, 5.75, 6.4], [8.15, 6.65, 6.4], [6.95, 6.65, 6.4]], p.airTerang, 1, false);
      }
      if (activeYardProps.includes('bangku_taman')) {
        T(gYardBack, 11.2, 5.9, 0.2, 1.4, 0.55, 6, p.kayu);
      }
      if (activeYardProps.includes('pohon_sakura')) {
        const sp = N(19.5, 6.3, 0);
        gYardBack.roundRect(sp.x - 2.5, sp.y - 22, 5, 22, 2).fill({ color: p.kayuGelap });
        gYardBack.circle(sp.x, sp.y - 30, 14).fill({ color: 0xf472b6 });
        gYardBack.circle(sp.x - 6, sp.y - 33, 9).fill({ color: 0xfbcfe8 });
        gYardBack.circle(sp.x + 6, sp.y - 27, 8).fill({ color: 0xf9a8d4 });
      }
      if ((st.sharedFacilities?.genset || 0) >= 1) {
        T(gYardBack, -0.5, 5.4, 0.2, 0.9, 0.9, 18, p.kuningPapan);
      }

      // SIDE YARD & WARUNG KOPDES (EXACT gx = 22.0..30.0, gy = 0..7.1)
      {
        const wgx = 22.0;
        const wgy = 0.0;
        const ww = 8.0;
        const wd = 7.1;

        const wHit = new Graphics();
        S(wHit, [[wgx, wgy, 0.2], [wgx + ww, wgy, 0.2], [wgx + ww, wgy + wd, 0.2], [wgx, wgy + wd, 0.2]], p.kertas, 0.001, false);
        wHit.eventMode = 'static';
        wHit.cursor = 'pointer';
        wHit.on('pointertap', (e) => {
          e.stopPropagation();
          if (dragMovedRef.current) return;
          cb.onOpenModal?.('warung');
        });
        frontYardLotsLayer.addChild(wHit);

        if (!st.warung?.opened) {
          // Clean smooth concrete pad + single centered lighter tile + terracotta brick border curb along back edge (exact steps/368!)
          T(gYardBack, wgx - 0.1, wgy - 0.42, 0, ww + 0.2, 0.42, 5.5, p.lapanganTepi, { topColor: 0xd49468 });
          S(gYardBack, [[wgx, wgy, 0.14], [wgx + ww, wgy, 0.14], [wgx + ww, wgy + wd, 0.14], [wgx, wgy + wd, 0.14]], 0xdedad2, 1, true, p.tinta, 0.2);
          S(gYardBack, [[wgx + 2.9, wgy + 2.6, 0.18], [wgx + 5.1, wgy + 2.6, 0.18], [wgx + 5.1, wgy + 4.7, 0.18], [wgx + 2.9, wgy + 4.7, 0.18]], 0xeae7e0, 1, true, p.tinta, 0.24);
          addWoodenPostSign(frontYardLotsLayer, gYardBack, 26.0, 4.6, 0, {
            postH: 38,
            twoPosts: true,
            postSpanGx: 2.3,
            title: '🏪 BUKA WARUNG',
            subText: 'Modal Rp 5jt · ketuk di sini',
            bgColor: p.kuningPapan,
            borderColor: p.tinta,
            titleColor: p.tinta,
            subColor: p.tinta,
            fontSize: 10.5,
            maxScale: 1.95,
            onClick: () => cb.onOpenModal?.('warung'),
          });
        } else {
          const wTier = st.warung.tier || 1;
          const tierCfg = WARUNG_TIERS[Math.max(0, wTier - 1)] || WARUNG_TIERS[0];
          S(gYardBack, [[wgx, wgy, 0.15], [wgx + ww, wgy, 0.15], [wgx + ww, wgy + wd, 0.15], [wgx, wgy + wd, 0.15]], p.ubin, 1, true);

          if (wTier === 1) {
            Ie(gYardBack, wgx + 1.1, wgy + 1.1, 5.6, 4.4, 0.3, 0.2);
            T(gYardBack, wgx + 1.1, wgy + 1.1, 0, 5.6, 4.4, 46, p.kayuTerang);
            for (let stp = 0; stp < 6; stp += 1) {
              T(gYardBack, wgx + 0.9 + stp * 1.0, wgy + 0.9, 46, 1.0, 5.0, 6, stp % 2 === 0 ? p.merahBata : p.kertas);
            }
            T(gYardBack, wgx + 1.4, wgy + 5.8, 0.2, 0.5, 0.5, 10, 0x22c55e);
            T(gYardBack, wgx + 2.1, wgy + 5.8, 0.2, 0.5, 0.5, 12, 0x38bdf8);
          } else if (wTier === 2) {
            Ie(gYardBack, wgx + 0.9, wgy + 0.9, 6.0, 4.7, 0.3, 0.2);
            T(gYardBack, wgx + 0.9, wgy + 0.9, 0, 6.0, 4.7, 56, 0xfef3c7);
            T(gYardBack, wgx + 0.7, wgy + 0.7, 56, 6.4, 5.3, 7, p.hijauPagar);
            T(gYardBack, wgx + 5.7, wgy + 4.5, 0.2, 0.9, 0.9, 36, 0x38bdf8);
          } else if (wTier === 3) {
            Ie(gYardBack, wgx + 0.7, wgy + 0.8, 6.4, 5.0, 0.35, 0.2);
            T(gYardBack, wgx + 0.7, wgy + 0.8, 0, 6.4, 5.0, 68, p.kertas);
            T(gYardBack, wgx + 0.5, wgy + 0.6, 68, 6.8, 5.4, 9, 0xef4444);
            T(gYardBack, wgx + 0.5, wgy + 0.6, 77, 6.8, 5.4, 4, 0x2563eb);
          } else {
            const hSup = wTier >= 5 ? 124 : 98;
            Ie(gYardBack, wgx + 0.5, wgy + 0.6, 7.0, 5.4, 0.4, 0.2);
            T(gYardBack, wgx + 0.5, wgy + 0.6, 0, 7.0, 5.4, hSup, 0xf8fafc);
            T(gYardBack, wgx + 0.3, wgy + 0.4, hSup, 7.4, 5.8, 10, p.hijauPagar);
            S(gYardBack, [[wgx + 1.0, wgy + 6.02, 4], [wgx + 7.0, wgy + 6.02, 4], [wgx + 7.0, wgy + 6.02, hSup - 14], [wgx + 1.0, wgy + 6.02, hSup - 14]], 0xbae6fd, 0.78, true);
            T(gYardBack, wgx + 1.2, wgy + 6.2, 0.3, 1.4, 0.5, 11, 0x94a3b8);
          }

          addWorldPill(frontYardLotsLayer, wgx + 4.0, wgy + 3.5, (wTier >= 4 ? 120 : 68) + 18, {
            text: `${tierCfg.icon} ${tierCfg.name.toUpperCase()}`,
            subText: 'Ketuk kelola stok',
            bgColor: p.kuningPapan,
            textColor: p.tinta,
            borderColor: p.hijauPagar,
            fontSize: 10.5,
            interactive: true,
            onClick: () => cb.onOpenModal?.('warung'),
          });
        }
      }

      // KOS KEDUA (kos_cabang) at EXACT gx = 33.5 .. 51.5, gy = 0.5 .. 5.0 (aligned left of Warung, behind lot_6 & lot_7!)
      {
        const prop2 = st.properties?.kos_cabang;
        const owned2 = Boolean(prop2?.owned);
        const renovated2 = Boolean(prop2?.renovated);
        const renovating2 = (st.tukangQueue || []).some((t) => t.type === 'renovateAnnex');

        if (owned2 && renovated2) {
          renderBranchKos(frontYardLotsLayer, 'kos_cabang', 33.5, 0.5, 4);
        } else {
          // Cm(): Gedung Bekas Kos 2 Lantai (#9a968c) in isolated Graphics to prevent WebGL batch path bleed
          const gKos2 = new Graphics();
          frontYardLotsLayer.addChild(gKos2);
          const cx = 33.5;
          const cy = 0.5;
          const cw = 18.0;
          const cd = 4.5;
          const ch = 118;
          Ie(gKos2, cx, cy, cw, cd, 0.4, 0.12);
          T(gKos2, cx, cy, 0, cw, cd, ch, p.bekasKos, {
            topColor: 0xaba79d,
            rightColor: 0x8c887e,
            leftColor: 0x7a766d,
          });
          // Mid floor ledge & roof slab
          T(gKos2, cx - 0.1, cy + cd - 0.05, 56, cw + 0.2, 0.45, 7, 0xb8b3a8);
          T(gKos2, cx - 0.15, cy - 0.15, ch, cw + 0.3, cd + 0.5, 8, 0xb8b3a8);

          // 8 Dark boarded windows (4 per floor) + diagonal wooden planks + cracks
          for (let fl = 0; fl < 2; fl += 1) {
            const wz = fl * 58 + 14;
            for (let col = 0; col < 4; col += 1) {
              const wx = cx + 1.2 + col * 4.25;
              S(gKos2, [[wx, cy + cd + 0.02, wz], [wx + 2.4, cy + cd + 0.02, wz], [wx + 2.4, cy + cd + 0.02, wz + 30], [wx, cy + cd + 0.02, wz + 30]], 0x2f3433, 0.96, true, 0x1d2221, 0.7);
              const d1 = N(wx + 0.08, cy + cd + 0.04, wz + 4);
              const d2 = N(wx + 2.32, cy + cd + 0.04, wz + 26);
              const d3 = N(wx + 0.08, cy + cd + 0.04, wz + 26);
              const d4 = N(wx + 2.32, cy + cd + 0.04, wz + 4);
              gKos2.beginPath().moveTo(d1.x, d1.y).lineTo(d2.x, d2.y).stroke({ width: 3.2, color: 0x705134 });
              gKos2.beginPath().moveTo(d3.x, d3.y).lineTo(d4.x, d4.y).stroke({ width: 2.8, color: 0x876342 });
            }
          }
          // Wall cracks
          for (const [ckx, ckz] of [[cx + 4.4, 96], [cx + 10.6, 52], [cx + 14.8, 102]]) {
            const a = N(ckx, cy + cd + 0.04, ckz);
            const b = N(ckx + 0.35, cy + cd + 0.04, ckz - 16);
            const c = N(ckx - 0.15, cy + cd + 0.04, ckz - 30);
            gKos2.beginPath().moveTo(a.x, a.y).lineTo(b.x, b.y).lineTo(c.x, c.y).stroke({ width: 1.5, color: 0x3b3730, alpha: 0.75 });
          }
          // 9 Clumps of dark green creeping vines on walls & roofline
          const vineSpots = [
            [cx + 0.9, 110], [cx + 3.2, 62], [cx + 5.8, 114], [cx + 8.4, 24],
            [cx + 11.2, 108], [cx + 13.5, 64], [cx + 15.8, 112], [cx + 17.2, 34], [cx + 2.1, 14],
          ];
          for (const [vx, vz] of vineSpots) {
            const vp = N(vx, cy + cd + 0.08, vz);
            gKos2.circle(vp.x, vp.y, 7.5).fill({ color: 0x2d5e3a, alpha: 0.92 });
            gKos2.circle(vp.x - 5, vp.y + 4, 5.5).fill({ color: 0x3c7848, alpha: 0.88 });
            gKos2.circle(vp.x + 5, vp.y + 3, 5.2).fill({ color: 0x244f30, alpha: 0.9 });
          }

          if (renovating2) {
            drawScaffolding(gKos2, cx - 0.2, cy, cw + 0.4, cd, ch);
          }

          // Clickable hit polygon -> opens 'expansion'
          const cmHit = new Graphics();
          S(cmHit, [[cx, cy, ch], [cx + cw, cy, ch], [cx + cw, cy, 0], [cx + cw, cy + cd, 0], [cx, cy + cd, 0], [cx, cy + cd, ch]], p.kertas, 0.001, false);
          cmHit.eventMode = 'static';
          cmHit.cursor = 'pointer';
          cmHit.on('pointertap', (e) => {
            e.stopPropagation();
            if (dragMovedRef.current) return;
            cb.onOpenModal?.('expansion');
          });
          frontYardLotsLayer.addChild(cmHit);

          if (!owned2) {
            addWoodenPostSign(frontYardLotsLayer, gKos2, cx + cw * 0.5, cy + cd + 0.45, 0, {
              postH: 54,
              twoPosts: true,
              postSpanGx: 2.6,
              title: 'DIJUAL',
              subText: 'Gedung bekas kos · Rp 180jt',
              bgColor: p.kuningPapan,
              borderColor: p.kayuGelap,
              titleColor: p.tinta,
              subColor: 0x3b2c14,
              fontSize: 11.5,
              maxScale: 2.0,
              onClick: () => cb.onOpenModal?.('expansion'),
            });
          } else if (renovating2) {
            addWoodenPostSign(frontYardLotsLayer, gKos2, cx + cw * 0.5, cy + cd + 0.55, 0, {
              postH: 54,
              twoPosts: true,
              postSpanGx: 2.6,
              title: 'DIRENOVASI',
              subText: 'Kos kedua segera buka',
              bgColor: p.hijauPagar,
              borderColor: p.kuningPapan,
              titleColor: p.kuningPapan,
              subColor: p.kertas,
              fontSize: 11,
              maxScale: 1.95,
              onClick: () => cb.onOpenModal?.('expansion'),
            });
          } else {
            addWoodenPostSign(frontYardLotsLayer, gKos2, cx + cw * 0.5, cy + cd + 0.45, 0, {
              postH: 54,
              twoPosts: true,
              postSpanGx: 2.6,
              title: 'GEDUNG KAMU',
              subText: 'Renovasi Rp 90jt -> kos kedua',
              bgColor: 0x15803d,
              borderColor: p.kuningPapan,
              titleColor: p.kertas,
              subColor: 0xdcfce7,
              fontSize: 11,
              maxScale: 1.95,
              onClick: () => cb.onOpenModal?.('expansion'),
            });
          }
        }
      }

      // Dedicated front-yard graphics container AFTER Kos Kedua so front lots, parking, Pos Satpam & fence render cleanly in front!
      const gYard = new Graphics();
      frontYardLotsLayer.addChild(gYard);

      // LAHAN PARKIR (E3(), EXACT gx = 0.2 .. 20.8, gy = 7.4 .. 12.35)
      {
        const parkLv = st.sharedFacilities?.coveredParking || st.sharedFacilities?.parking || 0;
        const pgx0 = 0.2;
        const pgx1 = 20.8;
        const pgy0 = 7.4;
        const pgy1 = 12.35;
        const parkBayEnd = 16.0;

        const pHit = new Graphics();
        S(pHit, [[pgx0, pgy0, 0.2], [parkBayEnd, pgy0, 0.2], [parkBayEnd, pgy1, 0.2], [pgx0, pgy1, 0.2]], p.kertas, 0.001, false);
        pHit.eventMode = 'static';
        pHit.cursor = 'pointer';
        pHit.on('pointertap', (e) => {
          e.stopPropagation();
          if (dragMovedRef.current) return;
          cb.onOpenModal?.('facilities');
        });
        frontYardLotsLayer.addChild(pHit);

        if (parkLv === 0) {
          S(gYard, [[pgx0, pgy0, 0.14], [parkBayEnd, pgy0, 0.14], [parkBayEnd, pgy1, 0.14], [pgx0, pgy1, 0.14]], p.tanah, 1, true, p.kayuGelap, 0.4);
          for (let sp = 0; sp < 9; sp += 1) {
            const sx = pgx0 + 1.1 + sp * 1.65;
            const sy = pgy0 + 1.0 + fe(sp * 3.1) * 3.0;
            const pt = N(sx, sy, 0.2);
            gYard.ellipse(pt.x, pt.y, 7, 3.2).fill({ color: p.kayuGelap, alpha: 0.25 });
          }

          addWoodenPostSign(frontYardLotsLayer, gYard, 15.4, 11.2, 0, {
            postH: 36,
            twoPosts: false,
            title: 'LAHAN PARKIR · KOSONG',
            subText: 'Ketuk buat bangun parkiran',
            bgColor: p.hijauPagar,
            borderColor: p.tinta,
            titleColor: p.kertas,
            subColor: p.kertas,
            fontSize: 10.5,
            maxScale: 1.75,
            onClick: () => cb.onOpenModal?.('facilities'),
          });
        } else {
          // Concrete pad across full 0.2..20.8, gy=7.4..12.35
          S(gYard, [[pgx0, pgy0, 0.16], [pgx1, pgy0, 0.16], [pgx1, pgy1, 0.16], [pgx0, pgy1, 0.16]], p.beton, 1, true);
          // White parking bay lines
          for (let bx = pgx0 + 1.6; bx < parkBayEnd - 0.8; bx += 1.8) {
            const a = N(bx, pgy0 + 0.35, 0.2);
            const b = N(bx, pgy0 + 2.8, 0.2);
            gYard.beginPath().moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 1.4, color: p.kertas, alpha: 0.85 });
          }
          // Slanted white 'P' decal on concrete floor
          addRoadDecal(frontYardLotsLayer, 'P', 13.8, 10.8, true, { fontSize: 28, fill: 0xffffff, alpha: 0.86 });

          // Parked motorcycles (Lv 1+)
          T(gYard, 2.2, 8.15, 0.3, 0.65, 1.3, 10, 0x16a34a);
          T(gYard, 4.0, 8.15, 0.3, 0.65, 1.3, 10, 0xef4444);
          T(gYard, 5.8, 8.15, 0.3, 0.65, 1.3, 10, 0x2563eb);
          T(gYard, 7.6, 8.15, 0.3, 0.65, 1.3, 10, 0xf59e0b);

          // Parked car + Automatic Boom Barrier (palang otomatis) at Lv 3+
          if (parkLv >= 3) {
            T(gYard, 10.0, 8.1, 0.3, 1.8, 2.6, 15, 0x334155);
            T(gYard, 10.2, 8.5, 15.3, 1.4, 1.5, 8, 0x475569);
            // Automatic red-white boom barrier across gate driveway (gx = 16.3..18.6, gy = 11.7)
            T(gYard, 16.05, 11.55, 0.2, 0.45, 0.45, 18, p.kuningPapan);
            const bmA = N(16.3, 11.75, 15);
            const bmB = N(18.65, 11.75, 15);
            gYard.beginPath().moveTo(bmA.x, bmA.y).lineTo(bmB.x, bmB.y).stroke({ width: 3.4, color: p.merahBata });
            const bmM = N(17.5, 11.75, 15);
            gYard.beginPath().moveTo(bmA.x, bmA.y).lineTo(bmM.x, bmM.y).stroke({ width: 2.0, color: p.kertas });
          }

          // Steel Canopy + Helmet Rack (rak helm) at Lv 2+
          if (parkLv >= 2) {
            // Helmet rack near terrace edge
            T(gYard, 0.6, 7.7, 0.2, 0.55, 1.6, 20, p.kayuGelap);
            for (let hi = 0; hi < 3; hi += 1) {
              const hp = N(0.88, 8.0 + hi * 0.48, 16);
              gYard.circle(hp.x, hp.y, 3.2).fill({ color: [0xef4444, 0x22c55e, 0x38bdf8][hi] });
            }
            // Canopy posts & translucent steel canopy roof
            for (const cxP of [pgx0 + 0.5, 7.8, parkBayEnd - 0.6]) {
              const pb = N(cxP, pgy0 + 0.35, 0.2);
              const pt = N(cxP, pgy0 + 0.35, 38);
              const pb2 = N(cxP, pgy0 + 3.25, 0.2);
              const pt2 = N(cxP, pgy0 + 3.25, 38);
              gYard.beginPath().moveTo(pb.x, pb.y).lineTo(pt.x, pt.y).stroke({ width: 2.4, color: 0x475569 });
              gYard.beginPath().moveTo(pb2.x, pb2.y).lineTo(pt2.x, pt2.y).stroke({ width: 2.4, color: 0x475569 });
            }
            T(gYard, pgx0 + 0.4, pgy0 + 0.25, 38, parkBayEnd - pgx0 - 0.8, 3.1, 4, parkLv >= 4 ? 0x1e3a8a : 0x64748b, { alpha: 0.84 });
          }

          addWorldPill(frontYardLotsLayer, 8.1, 10.9, 46, {
            text: `🛵 PARKIRAN LV ${parkLv}`,
            bgColor: p.hijauPagar,
            textColor: p.kertas,
            fontSize: 10,
            interactive: true,
            onClick: () => cb.onOpenModal?.('facilities'),
          });
        }
      }

      // POS SATPAM (EXACT gx = 19.3 .. 20.4, gy = 10.85 .. 11.85)
      {
        const guardCount = st.staffTeams?.guard?.count || (st.staff?.guard ? 1 : 0);
        Ie(gYard, 19.3, 10.85, 1.1, 1.0, 0.18, 0.15);
        T(gYard, 19.3, 10.85, 0, 1.1, 1.0, 32, p.catTembok);
        T(gYard, 19.15, 10.7, 32, 1.4, 1.3, 6, p.hijauPagar);
        S(gYard, [[19.48, 11.86, 13], [20.22, 11.86, 13], [20.22, 11.86, 26], [19.48, 11.86, 26]], isNight ? 0xfef08a : 0xbae6fd, 0.9, true);
        const satpamPill = addWorldPill(frontYardLotsLayer, 19.85, 11.95, 46, {
          text: guardCount > 0 ? `💂 POS SATPAM · ${guardCount} ORANG` : '💂 POS SATPAM (KOSONG)',
          bgColor: guardCount > 0 ? p.hijauPagar : p.kunci,
          textColor: p.kertas,
          borderWidth: 0,
          fontSize: 9.5,
          maxScale: 1.85,
          interactive: true,
          onClick: () => cb.onOpenModal?.('facilities'),
        });
        groundObstructionLabelsRef.current.push(satpamPill);
      }

      // FRONT IRON FENCE in isolated Graphics (gy = 12.45, gx = -7.6 .. 21.0, gaps at Ruang Bersama walkway -4.7..-3.5 & Kos Gate 16.2..18.8)
      {
        const gFence = new Graphics();
        frontYardLotsLayer.addChild(gFence);
        const fenceGy = 12.45;
        const segments = [
          [-7.6, -4.8],
          [-3.4, 16.2],
          [18.8, 21.0],
        ];
        for (const [fx0, fx1] of segments) {
          for (const rz of [8, 19]) {
            const a = N(fx0, fenceGy, rz);
            const b = N(fx1, fenceGy, rz);
            gFence.beginPath().moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 2, color: p.hijauPagar });
          }
          for (let fx = fx0; fx <= fx1 + 0.05; fx += 0.95) {
            const b = N(fx, fenceGy, 0);
            const t = N(fx, fenceGy, 22);
            gFence.beginPath().moveTo(b.x, b.y).lineTo(t.x, t.y).stroke({ width: 2.2, color: p.hijauPagar });
          }
        }
        // 2 Tall Gate Pillars with yellow caps at gx = 16.05 & 18.8 + Iconic red-white TERIMA KOS standee beside gate (steps/78!)
        for (const gxP of [16.05, 18.8]) {
          T(gFence, gxP, fenceGy - 0.22, 0, 0.45, 0.45, 32, p.slab);
          T(gFence, gxP - 0.06, fenceGy - 0.28, 32, 0.57, 0.57, 5, p.kuningPapan);
        }
        // Small red-white TERIMA KOS A-frame standee on sidewalk right beside front gate
        T(gFence, 15.15, fenceGy + 0.38, 0, 0.72, 0.28, 22, p.kertas, { topColor: p.merahBata, rightColor: p.kertas });
        S(gFence, [[15.18, fenceGy + 0.67, 13], [15.84, fenceGy + 0.67, 13], [15.84, fenceGy + 0.67, 21], [15.18, fenceGy + 0.67, 21]], p.merahBata, 1, false);
        S(gFence, [[15.22, fenceGy + 0.67, 4], [15.8, fenceGy + 0.67, 4], [15.8, fenceGy + 0.67, 11], [15.22, fenceGy + 0.67, 11]], p.kuningPapan, 0.95, false);
      }

      // Dedicated front-edge graphics AFTER gFence so left-side lots & sidewalk lamps/trees render cleanly in front of fence!
      const gFrontEdge = new Graphics();
      frontYardLotsLayer.addChild(gFrontEdge);

      // Left-side Front Lots rendered AFTER Kos Utama, Warung & Kos Kedua for 100% accurate painter's order!
      for (const lid of ['lot_2', 'lot_5', 'lot_6', 'lot_7']) {
        if (lotById[lid]) renderLandLot(frontYardLotsLayer, gFrontEdge, lotById[lid]);
      }

      // Front Sidewalk Street Lamps & Trees (gy = 14.3) + Perempatan Sidewalk Lamps & Trees (-29.65, -34.35)
      for (const lx of [-64, -52, -42, -22, -10, 2, 14, 26, 40, 50]) {
        drawStreetLamp3D(gFrontEdge, lx, 14.3, 1, isNight);
      }
      for (const tx of [-68, -56, -16, -2, 20.8, 33.4, 46]) {
        drawTree3D(gFrontEdge, tx, 13.65, Math.abs(Math.round(tx)) % 3 === 0 ? 'palem' : 'bulat', 0.8);
      }
      for (const py of [-16, -6, 4]) {
        drawStreetLamp3D(gFrontEdge, -29.65, py, 1, isNight);
        drawStreetLamp3D(gFrontEdge, -34.35, py, -1, isNight);
      }
      // Traffic lights at Perempatan
      for (const [tlx, tly] of [[-34.6, 14.1], [-29.4, 19.3]]) {
        const b = N(tlx, tly, 0);
        const t = N(tlx, tly, 52);
        gFrontEdge.beginPath().moveTo(b.x, b.y).lineTo(t.x, t.y).stroke({ width: 3, color: 0x1e293b });
        gFrontEdge.roundRect(t.x - 4, t.y - 12, 8, 15, 2).fill({ color: 0x0f172a });
        gFrontEdge.circle(t.x, t.y - 9, 1.8).fill({ color: 0xef4444 });
        gFrontEdge.circle(t.x, t.y - 4.5, 1.8).fill({ color: 0xfacc15 });
        gFrontEdge.circle(t.x, t.y, 1.8).fill({ color: 0x22c55e });
      }

      // ----------------------------------------------------------------------
      // 8. KAWASAN TERKUNCI SISI KIRI DEPAN (qg gx0: gx = 54.4 .. 67.4, gy = -21 .. 22.3)
      // ----------------------------------------------------------------------
      {
        const gLockedLeft = new Graphics();
        lockedEdgeLeftLayer.addChild(gLockedLeft);
        const { blockW, blockD, blockGap } = G.Ze;
        for (let gy = -20.5; gy + blockD <= 21.8; gy += blockD + blockGap) {
          for (let col = 0; col < 2; col += 1) {
            const bx = 55.2 + col * (blockW + 1.2);
            const fls = 2 + Math.floor(fe((bx + gy) * 2.9 + col) * 3);
            drawLockedBlock(gLockedLeft, bx, gy, blockW, blockD, fls, col === 0 && Math.round(gy) % 2 === 0);
          }
        }
        // Isolated grey boundary fence at gx = 54.45
        const gLockedLeftFence = new Graphics();
        lockedEdgeLeftLayer.addChild(gLockedLeftFence);
        const fTopA = N(54.45, -21.0, 16);
        const fTopB = N(54.45, 22.3, 16);
        gLockedLeftFence.beginPath().moveTo(fTopA.x, fTopA.y).lineTo(fTopB.x, fTopB.y).stroke({ width: 2.2, color: 0x525c60 });
        for (let fy = -21.0; fy <= 22.3; fy += 2.2) {
          const pb = N(54.45, fy, 0);
          const pt = N(54.45, fy, 18);
          gLockedLeftFence.beginPath().moveTo(pb.x, pb.y).lineTo(pt.x, pt.y).stroke({ width: 2.0, color: 0x475257 });
        }
        addWorldPill(lockedEdgeLeftLayer, 61.0, 2.5, 138, {
          text: '🔒 SEGERA HADIR',
          bgColor: 0x2c3539,
          textColor: p.kuningPapan,
          borderColor: p.kuningPapan,
          fontSize: 10.5,
          maxScale: 1.9,
        });
      }

      // ----------------------------------------------------------------------
      // 9. LAKESIDE, PIERS, SMALL ISLAND (NS), 4 COTTAGES 2x2 (cC/hC), BRIDGE (Cl) & PULAU WISATA (fC/pC)
      // Isolated small Graphics batches prevent PixiJS v8 / SwiftShader WebGL stretched-polygon batch bleed!
      // ----------------------------------------------------------------------
      const bridgeBuilt = Boolean(st.pulauProjects?.jembatan);
      const pulauBuilt = Boolean(st.pulauProjects?.reklamasi);
      const pulauMinLv = PULAU_WISATA_PROJECTS[0]?.minLevel || 50;

      // 9a. Verge lamps, flower shrubs, shoreline trees & small dock
      const gLakeVerge = new Graphics();
      lakesideLayer.addChild(gLakeVerge);

      // Far sidewalk street lamps (gy = 20.4) & green flower shrub verge (gy = 20.7..22.3, skip Perempatan & Tepi Danau)
      for (const lx of [-64, -48, -18, 6, 20, 38, 48]) {
        drawStreetLamp3D(gLakeVerge, lx, 20.4, -1, isNight);
      }
      for (let bx = -74.0; bx <= 53.0; bx += 1.45) {
        // Skip Perempatan (-36..-28), Tepi Danau peninsula (20.0..37.2), and bridge/dock access (0.0..9.0)
        if ((bx >= -36.5 && bx <= -27.5) || (bx >= 19.8 && bx <= 37.4) || (bx >= -0.2 && bx <= 9.2)) continue;
        drawBush(gLakeVerge, bx, 21.45, Math.abs(Math.round(bx * 2)) % 3 === 0);
      }
      for (const tx of [-58, -42, -16, -2.5, 11.5, 19.4, 37.6, 46.5]) {
        drawTree3D(gLakeVerge, tx, 21.55, Math.abs(Math.round(tx)) % 2 === 0 ? 'palem' : 'bulat', 0.92);
      }

      // Small shoreline wooden dock at gx = 2.0 .. 3.4 (shown cleanly when Cable-Stayed Bridge isn't built over it)
      if (!bridgeBuilt) {
        T(gLakeVerge, 2.0, 22.3, 3.0, 1.4, 3.6, 3.2, p.dek, {
          topColor: mulColor(p.dek, 1.06),
          rightColor: mulColor(p.dek, 0.82),
          leftColor: p.kayuGelap,
        });
        for (const [px, py] of [[2.05, 23.6], [3.2, 23.6], [2.05, 25.7], [3.2, 25.7]]) {
          T(gLakeVerge, px, py, -3, 0.2, 0.2, 9, p.kayuGelap);
        }
        drawMooredBoat(gLakeVerge, 4.9, 25.5, false);
      }

      // 9b. Tepi Danau Peninsula Lots: lot_11 (21.45..26.95) & lot_10 (30.35..35.85)
      const gLakeLots = new Graphics();
      lakesideLayer.addChild(gLakeLots);
      if (lotById.lot_11) renderLandLot(lakesideLayer, gLakeLots, lotById.lot_11);
      if (lotById.lot_10) renderLandLot(lakesideLayer, gLakeLots, lotById.lot_10);

      // 9c. Main Wooden T-Pier (27.85..29.45, gy = 28.4..34.6) & 2 Oval Rowboats
      {
        const gLakePier = new Graphics();
        lakesideLayer.addChild(gLakePier);

        // 2 Colored oval rowboats (ri()) moored cleanly beside pier stem (drawn before T-head for exact painter's order)
        drawOvalRowboat(gLakePier, 26.2, 31.8, p.merahBata);
        drawOvalRowboat(gLakePier, 31.8, 31.8, p.toren);

        // Pier timber support pilings
        for (const [px, py] of [[26.0, 34.4], [31.2, 34.4], [28.0, 30.8], [29.3, 30.8], [28.0, 32.8], [29.3, 32.8]]) {
          T(gLakePier, px, py, -4, 0.25, 0.25, 12, p.kayuGelap);
        }
        // Dark timber substructure (p.dekGelap) + wooden plank deck (p.dek)
        T(gLakePier, 27.8, 28.4, 2.4, 1.7, 4.85, 2.0, p.dekGelap);
        T(gLakePier, 25.75, 33.05, 2.4, 5.8, 1.6, 2.0, p.dekGelap);
        T(gLakePier, 27.85, 28.4, 4.2, 1.6, 4.8, 3.2, p.dek, { topColor: mulColor(p.dek, 1.06), leftColor: p.kayuGelap });
        T(gLakePier, 25.8, 33.1, 4.2, 5.7, 1.5, 3.2, p.dek, { topColor: mulColor(p.dek, 1.06), leftColor: p.kayuGelap });

        // Individual wooden deck plank lines on pier stem & T-head
        for (let py = 28.75; py <= 33.0; py += 0.42) {
          const a = N(27.88, py, 7.5);
          const b = N(29.42, py, 7.5);
          gLakePier.beginPath().moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 0.9, color: p.kayuGelap, alpha: 0.55 });
        }
        for (let px = 26.2; px <= 31.2; px += 0.45) {
          const a = N(px, 33.12, 7.5);
          const b = N(px, 34.58, 7.5);
          gLakePier.beginPath().moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 0.9, color: p.kayuGelap, alpha: 0.55 });
        }

        // Single green street lamp at pier tip (clean, NO giant blue DERMAGA pill!)
        drawStreetLamp3D(gLakePier, 28.65, 34.05, -1, isNight);

        // Clickable hit area across T-pier -> opens 'expansion' modal
        const pierHit = new Graphics();
        S(pierHit, [[27.7, 28.4, 7.5], [29.6, 28.4, 7.5], [29.6, 33.1, 7.5], [31.6, 33.1, 7.5], [31.6, 34.7, 7.5], [25.7, 34.7, 7.5], [25.7, 33.1, 7.5], [27.7, 33.1, 7.5]], p.kertas, 0.001, false);
        pierHit.eventMode = 'static';
        pierHit.cursor = 'pointer';
        pierHit.on('pointertap', (e) => {
          e.stopPropagation();
          if (dragMovedRef.current) return;
          cb.onOpenModal?.('expansion');
        });
        lakesideLayer.addChild(pierHit);
      }

      // 9d. Small Locked Island (NS) at EXACT (30.65, 40.8), 9x5
      {
        const gLakeIslet = new Graphics();
        lakesideLayer.addChild(gLakeIslet);
        const icx = 30.65;
        const icy = 40.8;
        const makeOrganicIsland = (cx, cy, rx, ry, gz, steps = 28) => {
          const pts = [];
          for (let i = 0; i < steps; i += 1) {
            const ang = (i / steps) * Math.PI * 2;
            const wob = 1 + 0.08 * Math.sin(ang * 3 + 0.6) + 0.05 * Math.cos(ang * 5);
            pts.push([cx + Math.cos(ang) * rx * wob, cy + Math.sin(ang) * ry * wob, gz]);
          }
          return pts;
        };
        S(gLakeIslet, makeOrganicIsland(icx, icy, 4.7, 2.65, 0.5, 28), tintNight(p.pasir, 0.35), 1, false);
        S(gLakeIslet, makeOrganicIsland(icx, icy, 3.85, 2.05, 1.2, 28), lockedGroundCol, 1, true, p.tinta, 0.28);
        drawShoreRock(gLakeIslet, icx - 3.6, icy + 1.1, 4.8);
        drawShoreRock(gLakeIslet, icx + 3.4, icy + 0.9, 4.2);

        // 2 Dark silhouetted multi-story locked buildings with yellow padlocks + 4 dark silhouetted trees
        drawSilhouetteTree(gLakeIslet, 27.1, 40.2, 0.72);
        drawSilhouetteTree(gLakeIslet, 29.8, 39.2, 0.76);
        drawLockedBlock(gLakeIslet, 27.8, 39.2, 2.7, 2.0, 2, true, 34, 0.78);
        drawLockedBlock(gLakeIslet, 31.2, 39.6, 2.3, 1.8, 1, true, 34, 0.72);
        drawSilhouetteTree(gLakeIslet, 33.7, 40.4, 0.74);
        drawSilhouetteTree(gLakeIslet, 30.6, 41.8, 0.68);

        // Pill below the island (31.0, 43.6, 6) so it never covers the locked buildings!
        addWorldPill(lakesideLayer, 31.0, 43.6, 6, {
          text: '🔒 PULAU WISATA · SEGERA HADIR',
          bgColor: 0x2c3539,
          textColor: p.kuningPapan,
          borderColor: p.kuningPapan,
          borderWidth: 1.4,
          fontSize: 9.5,
          maxScale: 1.85,
        });
      }

      // 9e. 4 FLOATING LAKE COTTAGES 2x2 GRID (T7 / Mp / P7: gx0 = 43.9, gy0 = 32.3, each 10x13, gap = 4)
      {
        const gLakeCottages = new Graphics();
        lakesideLayer.addChild(gLakeCottages);

        // Shore-connected wooden boardwalk (T7: stem from shorelineGy(48.9) to cottage_1 + 2x2 bridges)
        const shoreCotGy = shorelineGy(48.9) - 0.15;
        T(gLakeCottages, 47.9, shoreCotGy, 4.0, 2.0, 32.3 - shoreCotGy, 4.0, 0x8f6b45);
        T(gLakeCottages, 53.9, 38.1, 4.0, 4.0, 1.4, 4.0, 0x8f6b45);
        T(gLakeCottages, 53.9, 55.1, 4.0, 4.0, 1.4, 4.0, 0x8f6b45);
        T(gLakeCottages, 48.2, 45.3, 4.0, 1.4, 4.0, 4.0, 0x8f6b45);
        T(gLakeCottages, 62.2, 45.3, 4.0, 1.4, 4.0, 4.0, 0x8f6b45);

        for (const cot of LAKE_COTTAGES) {
          const cotState = st.lakeCottages?.[cot.id];
          const owned = Boolean(cotState);
          const buildingCot = !owned && (st.tukangQueue || []).some((t) => t.type === 'buyLakeCottage' && t.cottageId === cot.id);
          const x0 = cot.gx0;
          const x1 = cot.gx1;
          const y0 = cot.gy0;
          const y1 = cot.gy1;
          const cw = x1 - x0;
          const cd = y1 - y0;

          if (owned) {
            for (const [px, py] of [[x0 + 0.5, y0 + 0.5], [x1 - 0.8, y0 + 0.5], [x0 + 0.5, y1 - 0.8], [x1 - 0.8, y1 - 0.8]]) {
              T(gLakeCottages, px, py, -4, 0.35, 0.35, 10, p.kayuGelap);
            }
            T(gLakeCottages, x0, y0, 3.5, cw, cd, 6.5, p.dek, { topColor: mulColor(p.dek, 1.06), leftColor: p.kayuGelap });
            drawPitchedHouse(gLakeCottages, x0 + 0.8, y0 + 0.9, cw - 1.6, 4.6, 1, 0xfef3c7, p.genteng, isNight, cot.order * 7);
            drawPitchedHouse(gLakeCottages, x0 + 0.8, y0 + 6.9, cw - 1.6, 4.6, 1, 0xfef3c7, p.genteng, isNight, cot.order * 11);
            const unlockedCnt = typeof cotState === 'object' ? (cotState.unlockedRooms || 2) : cot.rooms;
            addWorldPill(lakesideLayer, cot.gx, y0 + 1.0, 96, {
              text: `🛥️ COTTAGE ${cot.order} · ${unlockedCnt}/${cot.rooms}`,
              bgColor: p.tinta,
              textColor: p.kuningPapan,
              fontSize: 10,
              interactive: true,
              onClick: () => cb.onOpenModal?.('expansion'),
            });
          } else if (buildingCot) {
            T(gLakeCottages, x0, y0, 3.0, cw, cd, 6.0, p.dek);
            T(gLakeCottages, x0 + 0.8, y0 + 0.9, 9.0, cw - 1.6, 4.6, 56, 0x9ca3af);
            T(gLakeCottages, x0 + 0.8, y0 + 6.9, 9.0, cw - 1.6, 4.6, 56, 0x9ca3af);
            drawScaffolding(gLakeCottages, x0 + 0.6, y0 + 6.9, cw - 1.2, 4.6, 62);
            addWorldPill(lakesideLayer, cot.gx, y1, 86, {
              text: `🏗️ COTTAGE ${cot.order} DIBANGUN`,
              bgColor: p.kuningPapan,
              textColor: p.tinta,
              fontSize: 10,
              interactive: true,
              onClick: () => cb.onOpenModal?.('expansion'),
            });
          } else {
            // 1:1 Mp + P7: Translucent ghost deck + 2 bungalow rows + 4 red-white corner buoys + G0 dual pill
            T(gLakeCottages, x0, y0, 0, cw, cd, 8, 0xb9c7d3, { alpha: 0.52, strokeAlpha: 0.3 });
            for (let row = 0; row < 2; row += 1) {
              const ry = y0 + 0.7 + row * 6.2;
              T(gLakeCottages, x0 + 0.5, ry, 8, 9.0, 4.8, 56, 0x9eb2c2, { alpha: 0.52, strokeAlpha: 0.3 });
            }
            drawRedBuoy(gLakeCottages, x0, y0);
            drawRedBuoy(gLakeCottages, x1, y0);
            drawRedBuoy(gLakeCottages, x0, y1);
            drawRedBuoy(gLakeCottages, x1, y1);
            addLockedVenueBadge(
              lakesideLayer,
              cot.gx,
              y1 - 2.0,
              88,
              `COTTAGE ${cot.order}`,
              `6 kamar · ${formatShortRp(cot.cost)}`,
              () => cb.onOpenModal?.('expansion')
            );
          }
        }
      }

      // 9f-9h. CABLE-STAYED BRIDGE (Cl: bridgeGx = 4.5, bridgeW = 9 -> gx = 0.0..9.0) & PULAU REKLAMASI "PANTAI INDAH KELUARGA 2" (fC + pC: cx=-40.5, cy=62.3, rx=56, ry=18)
      {
        const bGx = G.island.bridgeGx; // 4.5
        const bW = G.island.bridgeW; // 9
        const bx0 = bGx - bW * 0.5; // 0.0
        const bx1 = bGx + bW * 0.5; // 9.0
        const icx = G.island.cx; // -40.5
        const icy = G.island.cy; // 62.3
        const irx = G.island.rx; // 56
        const iry = G.island.ry; // 18

        const makeIslandPoly = (rx, ry, gz, steps = 40) => {
          const pts = [];
          for (let i = 0; i < steps; i += 1) {
            const ang = (i / steps) * Math.PI * 2;
            pts.push([icx + Math.cos(ang) * rx, icy + Math.sin(ang) * ry, gz]);
          }
          return pts;
        };

        // 9f. Tahap 1 - Alas Pulau Reklamasi (fC ground: crisp translucent slate-blue deck when locked matching steps/357!)
        const gLakeIslandBase = new Graphics();
        lakesideLayer.addChild(gLakeIslandBase);
        if (!pulauBuilt) {
          S(gLakeIslandBase, makeIslandPoly(irx, iry, 0.8, 44), 0x8eaac0, 0.48, true, 0x627c8f, 0.48, 1.3);
          S(gLakeIslandBase, makeIslandPoly(irx * 0.94, iry * 0.9, 1.1, 40), 0x9ab3c6, 0.4, false);
          for (const ang of [Math.PI * 0.18, Math.PI * 0.78, Math.PI * 1.22, Math.PI * 1.82]) {
            drawRedBuoy(gLakeIslandBase, icx + Math.cos(ang) * (irx + 1.5), icy + Math.sin(ang) * (iry + 1.2));
          }
        } else {
          // Built luxury reclaimed island base: golden beach + green lawn + boulevard & approach road + palms + yachts
          S(gLakeIslandBase, makeIslandPoly(irx, iry, 1.0, 44), tintNight(p.pasir, 0.35), 1, false);
          S(gLakeIslandBase, makeIslandPoly(irx - 5.0, iry - 3.2, 1.6, 40), grassCol, 1, true, p.hijauPagar, 0.28);
          // Island paved central boulevard & approach road from bridge (4.5, 52.0)
          S(gLakeIslandBase, [[-82.0, 61.0, 1.9], [4.5, 61.0, 1.9], [4.5, 64.2, 1.9], [-82.0, 64.2, 1.9]], roadCol, 0.92, false);
          S(gLakeIslandBase, [[1.8, 51.5, 1.9], [7.2, 51.5, 1.9], [7.2, 64.2, 1.9], [1.8, 64.2, 1.9]], roadCol, 0.92, false);

          // Palms around beach perimeter & moored luxury yachts
          for (const [px, py] of [
            [icx - 44, icy - 4], [icx - 30, icy - 12], [icx + 12, icy - 12], [icx + 36, icy - 6],
            [icx + 42, icy + 6], [icx + 14, icy + 12], [icx - 20, icy + 12], [icx - 46, icy + 7],
          ]) {
            drawTree3D(gLakeIslandBase, px, py, 'palem', 1.15);
          }
          drawMooredBoat(gLakeIslandBase, icx + 48, icy - 12, true);
          drawMooredBoat(gLakeIslandBase, icx - 48, icy + 14, true);
        }

        // 9g. Tahap 2 - Cable-Stayed Bridge (Cl) rendered ABOVE island ground/approach road
        const gLakeBridge = new Graphics();
        lakesideLayer.addChild(gLakeBridge);
        if (bridgeBuilt) {
          // Elevated asphalt bridge deck + concrete borders + dashed road centerline
          T(gLakeBridge, bx0, 20.7, 9, bW, 32.0, 7, p.slab);
          S(gLakeBridge, [[bx0 + 0.7, 20.7, 16.3], [bx1 - 0.7, 20.7, 16.3], [bx1 - 0.7, 52.7, 16.3], [bx0 + 0.7, 52.7, 16.3]], roadCol, 1, false);
          for (let dy = 22.0; dy <= 51.0; dy += 3.0) {
            S(gLakeBridge, [[bGx - 0.14, dy, 16.5], [bGx + 0.14, dy, 16.5], [bGx + 0.14, dy + 1.5, 16.5], [bGx - 0.14, dy + 1.5, 16.5]], p.kertas, 0.88, false);
          }
          // Twin H-Pylons rising 150px high at mid-span gy = 35.5
          const pyGy = 35.5;
          const pylonH = 150;
          T(gLakeBridge, bx0 + 0.15, pyGy - 0.45, 0, 0.85, 0.9, pylonH, p.kertas);
          T(gLakeBridge, bx1 - 1.0, pyGy - 0.45, 0, 0.85, 0.9, pylonH, p.kertas);
          T(gLakeBridge, bx0 + 0.15, pyGy - 0.45, pylonH - 28, bW - 0.3, 0.9, 9, p.kertas);
          T(gLakeBridge, bx0 + 0.15, pyGy - 0.45, pylonH - 68, bW - 0.3, 0.9, 7, p.kertas);
          // Diagonal white stay cables radiating from twin pylon tops to deck
          for (const sideGx of [bx0 + 0.55, bx1 - 0.55]) {
            const pTop1 = N(sideGx, pyGy, pylonH - 6);
            const pTop2 = N(sideGx, pyGy, pylonH - 22);
            for (const dGy of [23.0, 26.2, 29.4, 32.4, 38.6, 41.6, 44.8, 48.0]) {
              const dk = N(sideGx, dGy, 16);
              const anchor = Math.abs(dGy - pyGy) > 8 ? pTop1 : pTop2;
              gLakeBridge.beginPath().moveTo(anchor.x, anchor.y).lineTo(dk.x, dk.y).stroke({ width: 1.45, color: p.kertas, alpha: 0.88 });
            }
          }
        } else {
          // Locked Cable-Stayed Bridge: full 3D translucent ghost (alpha = 0.62) with grey deck, twin H-Pylons at gy = 30.0 & 43.0 (h = 140), yellow crown & diagonal white cables!
          T(gLakeBridge, bx0, 20.7, 9, bW, 31.3, 7, 0x9aa7b0, { alpha: 0.62, strokeAlpha: 0.32 });
          S(gLakeBridge, [[bx0 + 0.7, 20.7, 16.3], [bx1 - 0.7, 20.7, 16.3], [bx1 - 0.7, 52.0, 16.3], [bx0 + 0.7, 52.0, 16.3]], 0x627078, 0.55, false);

          const ghostPylonH = 140;
          for (const pyGy of [30.0, 43.0]) {
            // Left & right vertical H-Pylon towers
            T(gLakeBridge, bx0 + 0.15, pyGy - 0.45, 0, 0.85, 0.9, ghostPylonH, 0xd4dde3, { alpha: 0.64, strokeAlpha: 0.34 });
            T(gLakeBridge, bx1 - 1.0, pyGy - 0.45, 0, 0.85, 0.9, ghostPylonH, 0xd4dde3, { alpha: 0.64, strokeAlpha: 0.34 });
            // Mid & upper H-crossbeams
            T(gLakeBridge, bx0 + 0.15, pyGy - 0.45, ghostPylonH - 30, bW - 0.3, 0.9, 8, 0xd4dde3, { alpha: 0.64, strokeAlpha: 0.3 });
            T(gLakeBridge, bx0 + 0.15, pyGy - 0.45, ghostPylonH - 68, bW - 0.3, 0.9, 6, 0xd4dde3, { alpha: 0.64, strokeAlpha: 0.3 });
            // Signature yellow crown beam on pylon peak (p.kuningPapan)
            T(gLakeBridge, bx0 + 0.1, pyGy - 0.5, ghostPylonH, bW - 0.2, 1.0, 7, p.kuningPapan, { alpha: 0.86, strokeAlpha: 0.35 });

            // Diagonal white stay cables (alpha = 0.68) radiating from pylon top to deck
            for (const sideGx of [bx0 + 0.55, bx1 - 0.55]) {
              const pTop1 = N(sideGx, pyGy, ghostPylonH - 4);
              const pTop2 = N(sideGx, pyGy, ghostPylonH - 22);
              const cableTargets = pyGy === 30.0 ? [22.2, 24.8, 27.4, 32.6, 35.2] : [37.8, 40.4, 45.6, 48.2, 50.8];
              for (const dGy of cableTargets) {
                const dk = N(sideGx, dGy, 16);
                const anchor = Math.abs(dGy - pyGy) > 4.2 ? pTop1 : pTop2;
                gLakeBridge.beginPath().moveTo(anchor.x, anchor.y).lineTo(dk.x, dk.y).stroke({ width: 1.35, color: p.kertas, alpha: 0.68 });
              }
            }
          }

          addWorldPill(lakesideLayer, bGx, 36.5, 168, {
            text: `🔒 JEMBATAN · LEVEL ${pulauMinLv} · RP 15M`,
            bgColor: 0x2c3539,
            textColor: p.kuningPapan,
            borderColor: p.kuningPapan,
            borderWidth: 1.5,
            fontSize: 10.5,
            maxScale: 2.0,
            interactive: true,
            onClick: () => cb.onOpenModal?.('expansion'),
          });
        }

        // 9h. Tahap 3 - Bangunan Pulau (pC Mall + 4 Apartment Towers) & Pill Pulau
        const gLakeIslandBuildings = new Graphics();
        lakesideLayer.addChild(gLakeIslandBuildings);
        const mSpec = G.island.mall;
        if (!pulauBuilt) {
          // Locked Pulau Wisata sleek translucent slate ghost architecture matching live steps/357!
          // Big central Mall block + long horizontal beachfront tower slabs with crisp translucent window rows
          T(gLakeIslandBuildings, mSpec.gx - 3.0, mSpec.gy + 2.0, 1.4, mSpec.w + 7.5, mSpec.d - 2.0, 126, 0x8ea1af, {
            alpha: 0.62,
            topColor: 0x9fb2bf,
            rightColor: 0x8598a6,
            leftColor: 0x768997,
            strokeAlpha: 0.4,
          });
          for (let ti = 0; ti < G.island.towers.length; ti += 1) {
            const tw = G.island.towers[ti];
            const twW = ti === 0 || ti === 2 ? 12.0 : 8.5;
            const twD = ti === 0 || ti === 2 ? 4.4 : 6.0;
            const twH = ti === 0 || ti === 2 ? 78 : 104;
            T(gLakeIslandBuildings, tw.gx - twW * 0.5, tw.gy - twD * 0.5, 1.4, twW, twD, twH, 0x8ea1af, {
              alpha: 0.62,
              topColor: 0x9fb2bf,
              rightColor: 0x8598a6,
              leftColor: 0x768997,
              strokeAlpha: 0.4,
            });
            // Subtle translucent white window grid on locked tower slabs (exact steps/357!)
            const winCols = Math.max(3, Math.floor(twW / 2.2));
            for (let fl = 0; fl < 2; fl += 1) {
              const wz = 20 + fl * 26;
              for (let wc = 0; wc < winCols; wc += 1) {
                const wx = tw.gx - twW * 0.5 + 0.9 + wc * ((twW - 1.8) / winCols);
                S(
                  gLakeIslandBuildings,
                  [
                    [wx, tw.gy + twD * 0.5 + 0.02, wz],
                    [wx + 1.0, tw.gy + twD * 0.5 + 0.02, wz],
                    [wx + 1.0, tw.gy + twD * 0.5 + 0.02, wz + 14],
                    [wx, tw.gy + twD * 0.5 + 0.02, wz + 14],
                  ],
                  0xe2edf4,
                  0.48,
                  false
                );
              }
            }
          }
          addWorldPill(lakesideLayer, icx - 16, icy + 12, 42, {
            text: '🔒 PANTAI INDAH',
            subText: `LEVEL ${pulauMinLv} · JEMBATAN`,
            bgColor: 0x2c3539,
            textColor: p.kuningPapan,
            subColor: p.kertas,
            borderColor: p.kuningPapan,
            borderWidth: 1.6,
            fontSize: 11,
            maxScale: 2.1,
            interactive: true,
            onClick: () => cb.onOpenModal?.('expansion'),
          });
        } else {
          // Mall (pC) at EXACT { gx: cx-3.5 = -44.0, gy: cy-17 = 45.3, w: 9, d: 18, h: 190 } with 2 glass towers + Helipad H!
          if (st.pulauProjects?.mall) {
            Ie(gLakeIslandBuildings, mSpec.gx, mSpec.gy, mSpec.w, mSpec.d, 0.5, 2.0);
            // Main podium + atrium
            T(gLakeIslandBuildings, mSpec.gx, mSpec.gy, 2, mSpec.w, mSpec.d, 108, 0xf8fafc);
            T(gLakeIslandBuildings, mSpec.gx - 0.2, mSpec.gy - 0.2, 110, mSpec.w + 0.4, mSpec.d + 0.4, 8, p.kuningPapan);
            // 2 Sleek Glass Flanking Towers rising to h = 190
            T(gLakeIslandBuildings, mSpec.gx + 0.6, mSpec.gy + 0.8, 118, mSpec.w - 1.2, 5.2, mSpec.h - 118, 0x38bdf8, {
              topColor: 0xe0f2fe,
              rightColor: 0x0284c7,
              leftColor: 0x0369a1,
            });
            T(gLakeIslandBuildings, mSpec.gx + 0.6, mSpec.gy + mSpec.d - 6.0, 118, mSpec.w - 1.2, 5.2, mSpec.h - 118, 0x38bdf8, {
              topColor: 0xe0f2fe,
              rightColor: 0x0284c7,
              leftColor: 0x0369a1,
            });
            // Rooftop Helipad circle + crisp H on central deck (PixiJS v8 safe .beginPath().arc() & .beginPath().moveTo())
            const hp = N(mSpec.gx + mSpec.w * 0.5, mSpec.gy + mSpec.d * 0.5, 119);
            gLakeIslandBuildings.ellipse(hp.x, hp.y, 24, 12).fill({ color: 0x334155 }).stroke({ width: 2, color: p.kuningPapan });
            gLakeIslandBuildings.beginPath().arc(hp.x, hp.y, 10, 0, Math.PI * 2, false).stroke({ width: 1.5, color: p.kertas, alpha: 0.85 });
            gLakeIslandBuildings.beginPath().moveTo(hp.x - 4, hp.y - 4.5).lineTo(hp.x - 4, hp.y + 4.5).stroke({ width: 2.2, color: p.kuningPapan });
            gLakeIslandBuildings.beginPath().moveTo(hp.x + 4, hp.y - 4.5).lineTo(hp.x + 4, hp.y + 4.5).stroke({ width: 2.2, color: p.kuningPapan });
            gLakeIslandBuildings.beginPath().moveTo(hp.x - 4, hp.y).lineTo(hp.x + 4, hp.y).stroke({ width: 2.2, color: p.kuningPapan });
          } else {
            T(gLakeIslandBuildings, mSpec.gx, mSpec.gy, 2, mSpec.w, mSpec.d, 80, 0x94a3b8, { alpha: 0.4 });
          }

          // 4 Apartment Towers sorted back-to-front by (gx + gy)
          const towerColors = {
            tower_1: 0xf8fafc,
            tower_2: 0xe0f2fe,
            tower_3: 0xfef3c7,
            tower_4: 0xdcfce7,
          };
          const sortedTowers = [...G.island.towers].sort((a, b) => a.gx + a.gy - (b.gx + b.gy));
          for (const tw of sortedTowers) {
            if (st.pulauProjects?.[tw.id]) {
              const fls = Math.max(1, Number(st.pulauTowerFloors?.[tw.id]) || 1);
              const th = 72 + fls * 26;
              Ie(gLakeIslandBuildings, tw.gx - 3.1, tw.gy - 3.1, 6.2, 6.2, 0.45, 2.0);
              T(gLakeIslandBuildings, tw.gx - 3.1, tw.gy - 3.1, 2, 6.2, 6.2, th, towerColors[tw.id] || 0xf8fafc);
              T(gLakeIslandBuildings, tw.gx - 3.25, tw.gy - 3.25, th + 2, 6.5, 6.5, 8, p.hijauPagar);
            } else {
              T(gLakeIslandBuildings, tw.gx - 3.0, tw.gy - 3.0, 2, 6.0, 6.0, 56, 0x94a3b8, { alpha: 0.35 });
            }
          }

          addWorldPill(lakesideLayer, icx, icy - 4, 212, {
            text: `🏝️ ${G.ce.name.toUpperCase()}`,
            bgColor: p.hijauPagar,
            textColor: p.kuningPapan,
            borderColor: p.kuningPapan,
            fontSize: 11,
            interactive: true,
            onClick: () => cb.onOpenModal?.('expansion'),
          });
        }
      }

      // 5 Floating District Overview Pills (m3() & v_(zoom): bold white-bordered pills at zoom < 0.52 matching live steps/357!)
      const districtOverviewSpecs = [
        { text: 'BLOK A · KOS UTAMA', bgColor: p.aksenA, gx: 11.0, gy: 16.7, gz: 24 },
        { text: 'TEPI DANAU', bgColor: p.aksenDanau, gx: 23.5, gy: 22.8, gz: 36 },
        { text: 'BLOK B', bgColor: p.aksenB, gx: -17.36, gy: -3.2, gz: 86 },
        { text: 'PEREMPATAN', bgColor: p.aksenPerempatan, gx: -32.0, gy: 16.7, gz: 24 },
        { text: 'BLOK C', bgColor: p.aksenC, gx: -61.5, gy: 16.7, gz: 24 },
      ];
      for (const spec of districtOverviewSpecs) {
        const pillNode = addWorldPill(topWorldBadgesLayer, spec.gx, spec.gy, spec.gz, {
          text: spec.text,
          bgColor: spec.bgColor,
          textColor: p.kertas,
          borderColor: p.kertas,
          borderWidth: 3.0,
          radius: 999,
          fontSize: 13.5,
          paddingX: 14,
          paddingY: 6,
          maxScale: 2.5,
          targetPx: 14.5,
        });
        zoomOutLabelsRef.current.push(pillNode);
      }

      // Immediately sync initial zoom signboard scaling, zoom-out overview pills & upper-floor cutaway fade
      const curZoom = cameraRef.current.zoom || 0.68;
      for (const item of scalableLabelsRef.current) {
        if (item.node && !item.node.destroyed) {
          const targetPx = item.targetPx ?? 10;
          item.node.scale.set(clampVal(targetPx / (item.fontSize * curZoom), item.minScale, item.maxScale));
        }
      }
      const overviewAlpha = clampVal((0.52 - curZoom) / 0.12, 0, 1);
      for (const node of zoomOutLabelsRef.current) {
        if (node && !node.destroyed) {
          node.visible = overviewAlpha > 0.02;
          node.alpha = overviewAlpha;
        }
      }
      syncFloorCutawayFade();
    }

    rebuildWorldRef.current = rebuildStaticWorld;

    return () => {
      destroyed = true;
      rebuildWorldRef.current = null;
      if (resizeObserver) resizeObserver.disconnect();
      if (canvasEl) {
        canvasEl.removeEventListener('pointerdown', onPointerDown);
        canvasEl.removeEventListener('wheel', onWheel);
      }
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      if (initialized) {
        app.destroy({ removeView: true }, { children: true, context: true, style: true });
      }
      appRef.current = null;
    };
  }, []);

  // Re-render static architectural geometry when relevant building/world state changes
  const serializePropCosmetics = (prop) =>
    `${prop.wallPaint || ''},${prop.stairStyle || ''},${prop.roofColor || ''},${prop.roofShape || ''},${prop.signboard || ''}`;

  const serializeRooms = (rooms) =>
    (rooms || [])
      .map((r) => {
        const t = r.tenant;
        const tSig = t
          ? `${t.id}:${Math.round(t.happiness ?? 0)}:${t.moodOffset || 0}:${(t.moodBuffs || [])
              .map((b) => `${b.id}=${b.delta}`)
              .join(';')}`
          : '0';
        return `${r.code}:${r.unlocked ? 1 : 0}:${r.rent}:${Math.round((r.condition || 0) / 5)}:${r.breakdown ? 1 : 0}:${Math.round((r.dirty || 0) / 20)}:${tSig}:${Object.values(r.facilities || {}).join(',')}`;
      })
      .join('|');

  const worldSignature = [
    state.kosName,
    state.isNight,
    state.visualHD,
    Math.round((state.cleanliness || 0) / 5),
    previewPaintId || '',
    previewCosmetic ? `${previewCosmetic.category}:${previewCosmetic.id}` : '',
    state.activePropertyId,
    focusedRoom ? `${focusedRoom.propertyId}:${focusedRoom.roomId}` : '',
    state.properties.kos_utama.floors,
    state.properties.kos_utama.isApartment,
    serializePropCosmetics(state.properties.kos_utama),
    serializeRooms(state.properties.kos_utama.rooms),
    state.properties.kos_cabang.owned,
    state.properties.kos_cabang.renovated,
    state.properties.kos_cabang.floors,
    state.properties.kos_cabang.isApartment,
    serializePropCosmetics(state.properties.kos_cabang),
    serializeRooms(state.properties.kos_cabang.rooms),
    state.properties.kos_ketiga.owned,
    state.properties.kos_ketiga.floors,
    state.properties.kos_ketiga.isApartment,
    serializePropCosmetics(state.properties.kos_ketiga),
    serializeRooms(state.properties.kos_ketiga.rooms),
    Object.entries(state.sharedFacilities || {})
      .map(([k, v]) => `${k}:${v}`)
      .join(','),
    state.skyPoolActive,
    Object.entries(state.megaFacilities || {})
      .filter(([, v]) => Boolean(v))
      .map(([k]) => k)
      .join(','),
    `${state.staffTeams?.cleaner?.count || 0}:${state.staffTeams?.cleaner?.level || 1}-${state.staffTeams?.guard?.count || 0}:${state.staffTeams?.guard?.level || 1}-${state.staff?.keeper ? 1 : 0}-${state.staff?.mandor ? 1 : 0}`,
    `${state.warung?.opened ? 1 : 0}:${state.warung?.tier || 0}`,
    (state.landLots || []).map((l) => `${l.owned ? 1 : 0}:${l.businessId || ''}:${l.level}`).join('|'),
    Object.entries(state.lakeCottages || {})
      .filter(([, v]) => Boolean(v))
      .map(([k, v]) => `${k}:${typeof v === 'object' ? (v.unlockedRooms || 0) : 1}`)
      .join(','),
    Object.entries(state.pulauProjects || {})
      .filter(([, v]) => Boolean(v))
      .map(([k]) => k)
      .join(','),
    Object.entries(state.pulauTowerFloors || {})
      .map(([k, v]) => `${k}:${v}`)
      .join(','),
    `${state.rival?.active ? 1 : 0}:${state.rival?.buyoutOwned ? 1 : 0}`,
    (state.cosmetics?.activeYardProps || []).join(','),
    (state.tukangQueue || [])
      .map(
        (t) =>
          `${t.propertyId || 'kos_utama'}:${t.type}:${t.facilityId || t.roomId || t.targetFloor || t.cottageId || t.projectId || t.lotId || ''}`
      )
      .join(','),
  ].join('::');

  useEffect(() => {
    if (rebuildWorldRef.current) {
      rebuildWorldRef.current();
    }
  }, [worldSignature]);

  return <div ref={containerRef} className="isometric-world-canvas" aria-label="Dunia Isometrik Papi Kos" />;
}

export default IsometricWorld;
