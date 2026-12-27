// src/utils/vision.ts — detection geometry, team classification and canvas drawing helpers

export type BBox = [number, number, number, number]; // [x, y, w, h]

/** Head region: top portion of a person bounding box. */
export function headRegion(b: BBox): BBox {
  return [b[0], b[1], b[2], b[3] * 0.24];
}

/** Torso (body) region: chest band of a person bounding box. */
export function torsoRegion(b: BBox): BBox {
  return [b[0], b[1] + b[3] * 0.3, b[2], b[3] * 0.45];
}

/** Chest center point — used as the body anchor marker. */
export function chestPoint(b: BBox): { x: number; y: number } {
  return { x: b[0] + b[2] / 2, y: b[1] + b[3] * 0.42 };
}

/** Head center point. */
export function headPoint(b: BBox): { x: number; y: number } {
  return { x: b[0] + b[2] / 2, y: b[1] + b[3] * 0.12 };
}

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  switch (max) {
    case r: h = (g - b) / d + (g < b ? 6 : 0); break;
    case g: h = (b - r) / d + 2; break;
    default: h = (r - g) / d + 4; break;
  }
  return [h * 60, s, l];
}

export interface TeamDef {
  name: string;
  color: string;
  match: (h: number, s: number, l: number) => boolean;
}

export const TEAMS: TeamDef[] = [
  { name: "RED TEAM", color: "#ff3355", match: (h, s, l) => s > 0.3 && l > 0.2 && l < 0.75 && (h > 340 || h < 14) },
  { name: "BLUE TEAM", color: "#3d8bff", match: (h, s, l) => s > 0.28 && h >= 198 && h <= 262 && l > 0.2 && l < 0.8 },
  { name: "GREEN TEAM", color: "#2bff88", match: (h, s, l) => s > 0.3 && h >= 88 && h <= 168 && l > 0.2 && l < 0.8 },
  { name: "PURPLE TEAM", color: "#c44dff", match: (h, s, l) => s > 0.28 && h >= 262 && h <= 332 && l > 0.2 && l < 0.8 },
  { name: "YELLOW TEAM", color: "#ffd633", match: (h, s, l) => s > 0.35 && h >= 42 && h <= 68 && l > 0.25 && l < 0.85 },
];

export function classifyTeam(rgb: [number, number, number]): TeamDef | null {
  const [h, s, l] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
  for (const t of TEAMS) if (t.match(h, s, l)) return t;
  return null;
}

/** Stable color per object class. */
const CLASS_COLORS: Record<string, string> = {
  person: "#00e5ff",
  car: "#a855f7",
  bicycle: "#2bff88",
  motorcycle: "#ffd633",
  bus: "#ff8c42",
  truck: "#ff5e78",
  bottle: "#7dd3fc",
  cup: "#f0abfc",
  laptop: "#67e8f9",
  "cell phone": "#c4b5fd",
  chair: "#86efac",
  backpack: "#fda4af",
  "sports ball": "#fde047",
};

export function classColor(cls: string, index: number): string {
  if (CLASS_COLORS[cls]) return CLASS_COLORS[cls];
  const palette = ["#00e5ff", "#a855f7", "#2bff88", "#ffd633", "#ff8c42", "#e040fb", "#7dd3fc"];
  return palette[index % palette.length];
}

export interface DrawOptions {
  showHead: boolean;
  showBody: boolean;
  showTrail: boolean;
  showTeam: boolean;
  warning: boolean;
  hud: boolean;
}

export interface Drawable {
  bbox: BBox;
  cls: string;
  score: number;
  trackId: number | null;
  team: TeamDef | null;
}

export function drawDetection(
  ctx: CanvasRenderingContext2D,
  d: Drawable,
  opts: DrawOptions,
  index: number
): void {
  const [x, y, w, h] = d.bbox;
  const base = d.team && opts.showTeam ? d.team.color : classColor(d.cls, index);
  const warn = opts.warning;

  ctx.save();
  ctx.lineWidth = warn ? 2 : 2.5;
  ctx.strokeStyle = warn ? "#ffb020" : base;
  ctx.shadowColor = warn ? "#ffb020" : base;
  ctx.shadowBlur = warn ? 10 : 16;
  ctx.globalAlpha = warn ? 0.85 : 1;

  // main bounding box
  ctx.strokeRect(x, y, w, h);

  // corner accents
  const c = Math.min(18, w / 4, h / 4);
  ctx.beginPath();
  const corners: [number, number, number, number][] = [
    [x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1],
  ];
  for (const [cx, cy, sx, sy] of corners) {
    ctx.moveTo(cx + c * sx, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + c * sy);
  }
  ctx.stroke();

  // head marker
  if (opts.showHead && d.cls === "person") {
    const [hx, hy, hw, hh] = headRegion(d.bbox);
    ctx.strokeStyle = "#e040fb";
    ctx.shadowColor = "#e040fb";
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(hx, hy, hw, hh);
    ctx.setLineDash([]);
    const hp = headPoint(d.bbox);
    ctx.fillStyle = "#e040fb";
    ctx.beginPath();
    ctx.arc(hp.x, hp.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "10px 'Share Tech Mono', monospace";
    ctx.fillText("HEAD", hp.x + 7, hp.y - 6);
  }

  // body / torso marker
  if (opts.showBody && d.cls === "person") {
    const [bx, by, bw, bh] = torsoRegion(d.bbox);
    ctx.strokeStyle = "#2bff88";
    ctx.shadowColor = "#2bff88";
    ctx.setLineDash([3, 4]);
    ctx.strokeRect(bx, by, bw, bh);
    ctx.setLineDash([]);
    const cp = chestPoint(d.bbox);
    ctx.fillStyle = "#2bff88";
    ctx.beginPath();
    ctx.arc(cp.x, cp.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "10px 'Share Tech Mono', monospace";
    ctx.fillText("BODY", cp.x + 7, cp.y + 14);
  }

  // tracking trail
  if (opts.showTrail && d.trackId != null) {
    // trail is drawn by caller (needs track history) — placeholder dot handled here
  }

  // label background
  const label = `${d.cls.toUpperCase()}${d.trackId != null ? ` #${d.trackId}` : ""}  ${(d.score * 100).toFixed(0)}%`;
  ctx.font = "bold 12px 'Share Tech Mono', monospace";
  const tw = ctx.measureText(label).width;
  const lx = x;
  const ly = y - 22 < 0 ? y + 4 : y - 22;
  ctx.fillStyle = warn ? "rgba(60, 40, 0, 0.85)" : "rgba(2, 8, 16, 0.85)";
  ctx.shadowBlur = 0;
  ctx.fillRect(lx, ly, tw + 10, 18);
  ctx.strokeStyle = warn ? "#ffb020" : base;
  ctx.lineWidth = 1;
  ctx.strokeRect(lx, ly, tw + 10, 18);
  ctx.fillStyle = warn ? "#ffcf5e" : base;
  ctx.fillText(label, lx + 5, ly + 13);

  // team tag
  if (opts.showTeam && d.team) {
    ctx.font = "bold 10px 'Share Tech Mono', monospace";
    const tlabel = d.team.name;
    const ttw = ctx.measureText(tlabel).width;
    ctx.fillStyle = "rgba(2, 8, 16, 0.85)";
    ctx.fillRect(x + w - ttw - 10, y, ttw + 10, 16);
    ctx.strokeStyle = d.team.color;
    ctx.strokeRect(x + w - ttw - 10, y, ttw + 10, 16);
    ctx.fillStyle = d.team.color;
    ctx.fillText(tlabel, x + w - ttw - 5, y + 12);
  }

  // false-detection warning banner
  if (warn) {
    ctx.font = "bold 10px 'Share Tech Mono', monospace";
    ctx.fillStyle = "#ffb020";
    ctx.shadowColor = "#ffb020";
    ctx.shadowBlur = 8;
    ctx.fillText("⚠ LOW CONF — POSSIBLE FALSE DETECTION", x, y + h + 14);
  }

  ctx.restore();
}

export function drawTrail(ctx: CanvasRenderingContext2D, trail: { x: number; y: number }[], color: string): void {
  if (trail.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(trail[0].x, trail[0].y);
  for (let i = 1; i < trail.length; i++) ctx.lineTo(trail[i].x, trail[i].y);
  ctx.stroke();
  ctx.restore();
}

/** Draw the gaming HUD overlay (crosshair, grid, radar) onto a canvas. */
export function drawHud(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  layout: "compact" | "full",
  opacity: number,
  tracks: { x: number; y: number; cls: string }[]
): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0.05, Math.min(1, opacity / 100));
  const cx = w / 2;
  const cy = h / 2;
  ctx.strokeStyle = "#00e5ff";
  ctx.shadowColor = "#00e5ff";
  ctx.shadowBlur = 10;
  ctx.lineWidth = 1.5;

  // crosshair
  ctx.beginPath();
  ctx.moveTo(cx - 26, cy); ctx.lineTo(cx - 8, cy);
  ctx.moveTo(cx + 8, cy); ctx.lineTo(cx + 26, cy);
  ctx.moveTo(cx, cy - 26); ctx.lineTo(cx, cy - 8);
  ctx.moveTo(cx, cy + 8); ctx.lineTo(cx, cy + 26);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.stroke();

  if (layout === "full") {
    // full grid
    ctx.globalAlpha *= 0.35;
    ctx.lineWidth = 1;
    const step = 60;
    ctx.beginPath();
    for (let x = step; x < w; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = step; y < h; y += step) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
    ctx.globalAlpha = Math.max(0.05, Math.min(1, opacity / 100));

    // corner brackets
    const m = 18, L = 34;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const cs: [number, number, number, number][] = [
      [m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1],
    ];
    for (const [bx, by, sx, sy] of cs) {
      ctx.moveTo(bx + L * sx, by); ctx.lineTo(bx, by); ctx.lineTo(bx, by + L * sy);
    }
    ctx.stroke();

    // radar (top-right)
    const rx = w - 78;
    const ry = 78;
    const rr = 52;
    ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(rx, ry, rr / 2, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(rx - rr, ry); ctx.lineTo(rx + rr, ry); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(rx, ry - rr); ctx.lineTo(rx, ry + rr); ctx.stroke();
    for (const t of tracks) {
      const nx = rx + ((t.x / w) - 0.5) * 2 * (rr - 6);
      const ny = ry + ((t.y / h) - 0.5) * 2 * (rr - 6);
      ctx.fillStyle = t.cls === "person" ? "#00e5ff" : "#a855f7";
      ctx.shadowColor = ctx.fillStyle;
      ctx.beginPath(); ctx.arc(nx, ny, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.font = "10px 'Share Tech Mono', monospace";
    ctx.fillStyle = "#00e5ff";
    ctx.fillText("RADAR", rx - 20, ry + rr + 14);
  }

  // top status strip
  ctx.font = "11px 'Share Tech Mono', monospace";
  ctx.fillStyle = "#00e5ff";
  ctx.fillText(`RTX VISION HUD // ${layout.toUpperCase()} // TRACKS:${tracks.length}`, 16, 24);
  ctx.restore();
}
