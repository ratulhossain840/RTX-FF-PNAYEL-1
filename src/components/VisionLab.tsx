// src/components/VisionLab.tsx — live object detection / tracking lab (TF.js COCO-SSD + IoU tracker)
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  Image as ImageIcon,
  Video as VideoIcon,
  Play,
  Square,
  Trash2,
  AlertTriangle,
  Cpu,
  Boxes,
  Layers,
} from "lucide-react";
import { GlassCard, SectionTitle, Toggle, SliderRow, Chip, NeonButton } from "./ui";
import { useApp } from "@/context/AppContext";
import { sensitivityToThreshold, type DetectionRecord } from "@/types";
import { Tracker, type RawDetection, type Track } from "@/utils/tracker";
import {
  chestPoint,
  classifyTeam,
  drawDetection,
  drawHud,
  drawTrail,
  TEAMS,
  type BBox,
  type Drawable,
  type TeamDef,
} from "@/utils/vision";

function teamByName(name: string | null): TeamDef | null {
  if (!name) return null;
  return TEAMS.find((t) => t.name === name) ?? null;
}

type ModelState = "idle" | "loading" | "ready" | "error";
type Source = "none" | "camera" | "image" | "video";

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm";
void WASM_URL; // (pose lab uses its own copy; kept here for reference)

export default function VisionLab() {
  const { settings, updateSettings, setDetectionToggle, setStats, setPermission } = useApp();

  const videoRef = useRef<HTMLVideoElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const modelRef = useRef<any>(null);
  const loadingRef = useRef(false);
  const rafRef = useRef(0);
  const trackerRef = useRef(new Tracker(10, 0.25));
  const sampleRef = useRef<HTMLCanvasElement | null>(null);
  const logIdRef = useRef(1);
  const lastStatsRef = useRef(0);
  const frameCountRef = useRef(0);
  const fpsWindowRef = useRef(performance.now());

  const [modelState, setModelState] = useState<ModelState>("idle");
  const [source, setSource] = useState<Source>("none");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [log, setLog] = useState<DetectionRecord[]>([]);
  const [frameInfo, setFrameInfo] = useState({ detections: 0, tracks: 0, fps: 0 });

  // refs mirroring state for the rAF loop
  const runningRef = useRef(false);
  const sourceRef = useRef<Source>("none");
  const settingsRef = useRef(settings);
  const thresholdRef = useRef(sensitivityToThreshold(settings.sensitivity));

  useEffect(() => { runningRef.current = running; }, [running]);
  useEffect(() => { sourceRef.current = source; }, [source]);
  useEffect(() => { settingsRef.current = settings; }, [settings]);
  useEffect(() => { thresholdRef.current = sensitivityToThreshold(settings.sensitivity); }, [settings.sensitivity]);

  // ---------- model loading ----------
  useEffect(() => {
    if (modelRef.current || loadingRef.current) return;
    loadingRef.current = true;
    setModelState("loading");
    setStats({ model: "loading" });
    (async () => {
      try {
        const tf = await import("@tensorflow/tfjs");
        await tf.ready();
        await tf.setBackend("webgl").catch(() => tf.setBackend("cpu"));
        const cocoSsd = await import("@tensorflow-models/coco-ssd");
        // lite_mobilenet_v2 = lightweight model for low-end / 2GB devices
        modelRef.current = await cocoSsd.load({ base: "lite_mobilenet_v2" });
        setModelState("ready");
        setStats({ model: "ready" });
      } catch (e) {
        console.error(e);
        setModelState("error");
        setStats({ model: "error" });
        setError("Failed to load the AI model (needs internet on first run). Check your connection and reload.");
      } finally {
        loadingRef.current = false;
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- helpers ----------
  const getMediaEl = (): HTMLVideoElement | HTMLImageElement | null => {
    if (sourceRef.current === "image") return imgRef.current;
    if (sourceRef.current === "camera" || sourceRef.current === "video") return videoRef.current;
    return null;
  };

  const mediaReady = (el: HTMLVideoElement | HTMLImageElement): boolean => {
    if (el instanceof HTMLVideoElement) return el.readyState >= 2 && el.videoWidth > 0;
    return el.complete && el.naturalWidth > 0;
  };

  const sampleTeam = (media: HTMLVideoElement | HTMLImageElement, bbox: BBox): string | null => {
    try {
      if (!sampleRef.current) {
        sampleRef.current = document.createElement("canvas");
        sampleRef.current.width = 24;
        sampleRef.current.height = 24;
      }
      const sc = sampleRef.current.getContext("2d", { willReadFrequently: true });
      if (!sc) return null;
      const mw = media instanceof HTMLVideoElement ? media.videoWidth : media.naturalWidth;
      const mh = media instanceof HTMLVideoElement ? media.videoHeight : media.naturalHeight;
      const [x, y, w, h] = bbox;
      const sx = Math.max(0, Math.min(mw - 1, x + w * 0.25));
      const sy = Math.max(0, Math.min(mh - 1, y + h * 0.3));
      const sw = Math.max(2, Math.min(mw - sx, w * 0.5));
      const sh = Math.max(2, Math.min(mh - sy, h * 0.4));
      sc.drawImage(media as CanvasImageSource, sx, sy, sw, sh, 0, 0, 24, 24);
      const data = sc.getImageData(0, 0, 24, 24).data;
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < data.length; i += 4) {
        r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
      }
      if (!n) return null;
      const team = classifyTeam([r / n, g / n, b / n]);
      return team ? team.name : null;
    } catch {
      return null;
    }
  };

  const pushLog = (d: DetectionRecord) => {
    setLog((prev) => [d, ...prev].slice(0, 60));
  };

  // ---------- main loop ----------
  const loop = useCallback(async () => {
    const canvas = canvasRef.current;
    const media = getMediaEl();
    const model = modelRef.current;
    const s = settingsRef.current;

    if (canvas && media && model && runningRef.current && mediaReady(media)) {
      const mw = media instanceof HTMLVideoElement ? media.videoWidth : media.naturalWidth;
      const mh = media instanceof HTMLVideoElement ? media.videoHeight : media.naturalHeight;
      if (canvas.width !== mw || canvas.height !== mh) {
        canvas.width = mw;
        canvas.height = mh;
      }
      try {
        const preds: { bbox: [number, number, number, number]; class: string; score: number }[] =
          await model.detect(media as HTMLVideoElement, 20, thresholdRef.current);

        const raws: RawDetection[] = preds.map((p) => ({ bbox: p.bbox, cls: p.class, score: p.score }));
        const useTracking = s.detection.tracking;
        const tracks: Track[] = useTracking
          ? trackerRef.current.update(raws)
          : raws.map((r, i) => ({
              id: i + 1, bbox: r.bbox, cls: r.cls, score: r.score, hits: 1, missed: 0, trail: [], jitter: 0,
            }));

        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const warnFloor = thresholdRef.current + 0.15;
          const drawables: { d: Drawable; track: Track | null }[] = tracks.map((t) => {
            const teamName = s.detection.team && t.cls === "person" ? sampleTeam(media, t.bbox) : null;
            const team = teamByName(teamName);
            return {
              d: { bbox: t.bbox, cls: t.cls, score: t.score, trackId: useTracking ? t.id : null, team },
              track: t,
            };
          });

          drawables.forEach(({ d, track }, i) => {
            if (track && s.detection.tracking && track.trail.length > 1) {
              drawTrail(ctx, track.trail, d.team ? d.team.color : "#00e5ff");
            }
            const warn =
              d.score < warnFloor || (useTracking && track !== null && track.hits < 3 && track.jitter > 40);
            drawDetection(
              ctx,
              d,
              {
                showHead: s.detection.head,
                showBody: s.detection.body,
                showTrail: s.detection.tracking,
                showTeam: s.detection.team,
                warning: warn,
                hud: s.detection.hud,
              },
              i
            );
          });

          if (s.detection.hud) {
            drawHud(
              ctx,
              canvas.width,
              canvas.height,
              s.hudLayout,
              s.hudOpacity,
              tracks.map((t) => ({ ...chestPoint(t.bbox as BBox), cls: t.cls }))
            );
          }
        }

        // log new tracks + periodic stats
        const now = performance.now();
        for (const t of tracks) {
          if (useTracking && t.hits === 1) {
            const warn = t.score < thresholdRef.current + 0.15;
            const teamName = s.detection.team && t.cls === "person" ? sampleTeam(media, t.bbox) : null;
            pushLog({
              id: logIdRef.current++,
              time: new Date().toLocaleTimeString(),
              cls: t.cls,
              score: t.score,
              trackId: t.id,
              warning: warn,
              team: teamName,
            });
          }
        }
        frameCountRef.current++;
        if (now - lastStatsRef.current > 500) {
          const fps = (frameCountRef.current * 1000) / (now - fpsWindowRef.current);
          frameCountRef.current = 0;
          fpsWindowRef.current = now;
          const avg = raws.length ? raws.reduce((a, r) => a + r.score, 0) / raws.length : 0;
          const warnings = tracks.filter((t) => t.score < thresholdRef.current + 0.15).length;
          setFrameInfo({ detections: raws.length, tracks: tracks.length, fps });
          setStats({ fps, detections: raws.length, tracks: tracks.length, avgScore: avg, warnings, running: true, model: "ready" });
          lastStatsRef.current = now;
        }
      } catch (e) {
        console.error("detect error", e);
      }
    }
    rafRef.current = requestAnimationFrame(loop);
  }, [setStats]);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [loop]);

  // ---------- sources ----------
  const startCamera = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      const v = videoRef.current;
      if (v) {
        v.srcObject = stream;
        v.muted = true;
        await v.play().catch(() => undefined);
      }
      setSource("camera");
      setRunning(true);
      setPermission("camera", "granted");
      setPermission("service", "granted");
      updateSettings({ serviceRunning: true });
      setStats({ running: true });
    } catch {
      setPermission("camera", "denied");
      setError("Camera permission denied. Grant camera access in the Permission Manager, then retry.");
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    const v = videoRef.current;
    if (v) { v.pause(); v.srcObject = null; }
    setSource("none");
    setRunning(false);
    setStats({ running: false });
  };

  const onPickImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPermission("mediaImages", "granted");
    const url = URL.createObjectURL(file);
    const img = imgRef.current;
    if (img) {
      img.onload = () => {
        setSource("image");
        setRunning(true);
        setStats({ running: true });
      };
      img.src = url;
    }
    setError(null);
  };

  const onPickVideo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPermission("mediaVideo", "granted");
    const url = URL.createObjectURL(file);
    const v = videoRef.current;
    if (v) {
      v.src = url;
      v.loop = true;
      v.muted = true;
      v.playsInline = true;
      v.onloadeddata = () => {
        v.play().catch(() => undefined);
        setSource("video");
        setRunning(true);
        setStats({ running: true });
      };
    }
    setError(null);
  };

  const threshold = sensitivityToThreshold(settings.sensitivity);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      {/* ---------- STAGE ---------- */}
      <GlassCard scan className="overflow-hidden">
        <SectionTitle
          title="VISION STAGE — LIVE DETECTION"
          subtitle="COCO-SSD (TensorFlow Lite) · IoU tracker · HUD overlay"
        />

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Chip tone={modelState === "ready" ? "green" : modelState === "error" ? "red" : "amber"}>
            <Cpu size={11} /> MODEL: {modelState.toUpperCase()}
          </Chip>
          <Chip tone={source !== "none" ? "cyan" : "slate"}>SOURCE: {source.toUpperCase()}</Chip>
          <Chip tone={running ? "green" : "slate"}>
            <ActivityIcon /> {running ? "DETECTING" : "PAUSED"}
          </Chip>
          <Chip tone="purple">THRESHOLD: {threshold.toFixed(2)}</Chip>
          <span className="ml-auto font-hud text-xs text-slate-400">
            {frameInfo.fps.toFixed(0)} FPS · {frameInfo.detections} OBJ · {frameInfo.tracks} TRACKS
          </span>
        </div>

        {error && (
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-rose-400/40 bg-rose-400/10 px-3 py-2 text-sm text-rose-300">
            <AlertTriangle size={15} /> {error}
          </div>
        )}

        {/* media stage */}
        <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-cyan-400/25 bg-black">
          {source === "none" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center">
              <Camera size={44} className="animate-pulse text-cyan-300/70" />
              <p className="font-hud text-xs tracking-widest text-slate-500">
                NO SIGNAL — START CAMERA OR UPLOAD MEDIA
              </p>
            </div>
          )}
          <video
            ref={videoRef}
            className={`absolute inset-0 h-full w-full object-contain ${source === "camera" || source === "video" ? "block" : "hidden"}`}
            playsInline
            muted
          />
          <img
            ref={imgRef}
            alt="uploaded for detection"
            className={`absolute inset-0 h-full w-full object-contain ${source === "image" ? "block" : "hidden"}`}
          />
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
          {settings.detection.hud && source !== "none" && (
            <div className="pointer-events-none absolute left-2 top-2 font-hud text-[10px] tracking-widest text-cyan-300/80">
              ● REC {running ? "LIVE" : "HOLD"}
            </div>
          )}
        </div>

        {/* controls */}
        <div className="mt-4 flex flex-wrap gap-2">
          {source === "camera" ? (
            <NeonButton variant="danger" onClick={stopCamera}>
              <span className="flex items-center gap-2"><CameraOff size={13} /> STOP CAMERA</span>
            </NeonButton>
          ) : (
            <NeonButton onClick={startCamera} disabled={modelState !== "ready"}>
              <span className="flex items-center gap-2"><Camera size={13} /> START CAMERA</span>
            </NeonButton>
          )}
          <label className="btn-neon flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 font-display text-xs font-bold uppercase tracking-[0.15em]">
            <ImageIcon size={13} /> UPLOAD IMAGE
            <input type="file" accept="image/*" className="hidden" onChange={onPickImage} />
          </label>
          <label className="btn-purple flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 font-display text-xs font-bold uppercase tracking-[0.15em]">
            <VideoIcon size={13} /> UPLOAD VIDEO
            <input type="file" accept="video/*" className="hidden" onChange={onPickVideo} />
          </label>
          {running ? (
            <NeonButton variant="danger" onClick={() => { setRunning(false); setStats({ running: false }); }}>
              <span className="flex items-center gap-2"><Square size={13} /> STOP DETECTION</span>
            </NeonButton>
          ) : (
            <NeonButton
              variant="purple"
              onClick={() => { setRunning(true); setStats({ running: true }); }}
              disabled={source === "none" || modelState !== "ready"}
            >
              <span className="flex items-center gap-2"><Play size={13} /> START DETECTION</span>
            </NeonButton>
          )}
        </div>
      </GlassCard>

      {/* ---------- CONTROL PANEL ---------- */}
      <div className="space-y-4">
        <GlassCard>
          <SectionTitle title="GAMING ASSISTANT" subtitle="Detection & HUD switches" />
          <div className="space-y-2">
            <Toggle
              label="HEAD RECOGNITION"
              description="Head region marker on detected persons"
              checked={settings.detection.head}
              onChange={(v) => setDetectionToggle("head", v)}
            />
            <Toggle
              label="BODY RECOGNITION"
              description="Torso region + chest anchor marker"
              checked={settings.detection.body}
              onChange={(v) => setDetectionToggle("body", v)}
            />
            <Toggle
              label="OBJECT TRACKING"
              description="Stable IDs, trails and tracking history"
              checked={settings.detection.tracking}
              onChange={(v) => setDetectionToggle("tracking", v)}
            />
            <Toggle
              label="TEAM RECOGNITION"
              description="Color-based team classification tag"
              checked={settings.detection.team}
              onChange={(v) => setDetectionToggle("team", v)}
            />
            <Toggle
              label="HUD OVERLAY"
              description="Crosshair, grid and radar visualization"
              checked={settings.detection.hud}
              onChange={(v) => setDetectionToggle("hud", v)}
            />
          </div>
        </GlassCard>

        <GlassCard>
          <SectionTitle title="SENSITIVITY MANAGER" subtitle={`Score threshold: ${threshold.toFixed(2)}`} />
          <SliderRow
            label="SENSITIVITY"
            value={settings.sensitivity}
            min={10}
            max={100}
            onChange={(v) => updateSettings({ sensitivity: v })}
          />
          <div className="mt-3 grid grid-cols-4 gap-1.5">
            {(["low", "standard", "high", "pro"] as const).map((p) => (
              <button
                key={p}
                onClick={() => updateSettings({ profile: p, sensitivity: { low: 35, standard: 55, high: 75, pro: 90 }[p] })}
                className={`rounded-lg border px-1 py-1.5 font-hud text-[10px] uppercase tracking-wider transition ${
                  settings.profile === p
                    ? "border-cyan-400/60 bg-cyan-400/15 text-cyan-300 shadow-[0_0_12px_rgba(0,229,255,0.3)]"
                    : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-slate-200"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <div className="mt-3">
            <div className="mb-2 text-sm font-semibold text-slate-200">HUD LAYOUT</div>
            <div className="grid grid-cols-2 gap-1.5">
              {(["compact", "full"] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => updateSettings({ hudLayout: l })}
                  className={`rounded-lg border px-2 py-1.5 font-hud text-[10px] uppercase tracking-wider transition ${
                    settings.hudLayout === l
                      ? "border-purple-400/60 bg-purple-400/15 text-purple-300 shadow-[0_0_12px_rgba(168,85,247,0.3)]"
                      : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <span className="flex items-center justify-center gap-1.5">
                    <Layers size={11} /> {l}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3">
            <SliderRow
              label="HUD OPACITY"
              value={settings.hudOpacity}
              min={10}
              max={100}
              unit="%"
              onChange={(v) => updateSettings({ hudOpacity: v })}
            />
          </div>
        </GlassCard>

        <GlassCard>
          <div className="mb-2 flex items-center justify-between">
            <SectionTitle title="TRACKING HISTORY" subtitle="New detections & warnings" />
            <NeonButton
              variant="danger"
              className="!px-2.5 !py-1.5 !text-[10px]"
              onClick={() => setLog([])}
            >
              <span className="flex items-center gap-1"><Trash2 size={11} /> CLEAR</span>
            </NeonButton>
          </div>
          <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
            {log.length === 0 && (
              <div className="rounded-lg border border-dashed border-white/10 px-3 py-6 text-center font-hud text-xs text-slate-500">
                NO EVENTS YET — START DETECTION
              </div>
            )}
            {log.map((r) => (
              <div
                key={r.id}
                className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 font-hud text-[11px] ${
                  r.warning
                    ? "border-amber-400/40 bg-amber-400/10 text-amber-200"
                    : "border-cyan-400/20 bg-cyan-400/[0.06] text-slate-300"
                }`}
              >
                {r.warning ? <AlertTriangle size={12} className="shrink-0 text-amber-300" /> : <Boxes size={12} className="shrink-0 text-cyan-300" />}
                <span className="text-slate-500">{r.time}</span>
                <span className="font-bold uppercase">{r.cls}</span>
                <span>{(r.score * 100).toFixed(0)}%</span>
                {r.trackId != null && <span className="text-purple-300">#{r.trackId}</span>}
                {r.team && <span className="text-cyan-200">{r.team}</span>}
                {r.warning && <span className="ml-auto text-amber-300">FALSE?</span>}
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}

// small helper components used above
function ActivityIcon() {
  return <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-current" />;
}
