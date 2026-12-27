// src/utils/tracker.ts — lightweight SORT/ByteTrack-style IoU object tracker
export interface RawDetection {
  bbox: [number, number, number, number]; // [x, y, width, height]
  cls: string;
  score: number;
}

export interface Track {
  id: number;
  bbox: [number, number, number, number];
  cls: string;
  score: number;
  hits: number;
  missed: number;
  trail: { x: number; y: number }[];
  jitter: number; // accumulated center movement — high jitter + low hits = possible false detection
}

export function iou(a: number[], b: number[]): number {
  const [ax, ay, aw, ah] = a;
  const [bx, by, bw, bh] = b;
  const x1 = Math.max(ax, bx);
  const y1 = Math.max(ay, by);
  const x2 = Math.min(ax + aw, bx + bw);
  const y2 = Math.min(ay + ah, by + bh);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const areaA = aw * ah;
  const areaB = bw * bh;
  const uni = areaA + areaB - inter;
  return uni > 0 ? inter / uni : 0;
}

function center(b: number[]): { x: number; y: number } {
  return { x: b[0] + b[2] / 2, y: b[1] + b[3] / 2 };
}

export class Tracker {
  private tracks: Track[] = [];
  private nextId = 1;

  constructor(
    private maxMissed = 10,
    private minIou = 0.25
  ) {}

  update(detections: RawDetection[]): Track[] {
    const matchedDet = new Set<number>();
    const matchedTrack = new Set<number>();

    // greedy IoU matching, highest overlap first, same class only
    const pairs: { t: number; d: number; score: number }[] = [];
    this.tracks.forEach((tr, ti) => {
      detections.forEach((dt, di) => {
        if (tr.cls === dt.cls) {
          const s = iou(tr.bbox, dt.bbox);
          if (s >= this.minIou) pairs.push({ t: ti, d: di, score: s });
        }
      });
    });
    pairs.sort((a, b) => b.score - a.score);

    for (const p of pairs) {
      if (matchedTrack.has(p.t) || matchedDet.has(p.d)) continue;
      matchedTrack.add(p.t);
      matchedDet.add(p.d);
      const tr = this.tracks[p.t];
      const dt = detections[p.d];
      const prev = center(tr.bbox);
      const next = center(dt.bbox);
      tr.jitter =
        tr.hits < 3
          ? tr.jitter + Math.hypot(next.x - prev.x, next.y - prev.y)
          : tr.jitter * 0.9 + Math.hypot(next.x - prev.x, next.y - prev.y) * 0.1;
      tr.bbox = dt.bbox;
      tr.score = dt.score;
      tr.hits += 1;
      tr.missed = 0;
      tr.trail.push(next);
      if (tr.trail.length > 24) tr.trail.shift();
    }

    // unmatched detections start new tracks
    detections.forEach((dt, di) => {
      if (matchedDet.has(di)) return;
      const c = center(dt.bbox);
      this.tracks.push({
        id: this.nextId++,
        bbox: dt.bbox,
        cls: dt.cls,
        score: dt.score,
        hits: 1,
        missed: 0,
        trail: [c],
        jitter: 0,
      });
    });

    // unmatched tracks age out
    this.tracks.forEach((tr, ti) => {
      if (!matchedTrack.has(ti)) tr.missed += 1;
    });
    this.tracks = this.tracks.filter((tr) => tr.missed <= this.maxMissed);

    return this.tracks;
  }

  reset(): void {
    this.tracks = [];
    this.nextId = 1;
  }
}
