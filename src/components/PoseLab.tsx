// src/components/PoseLab.tsx — human pose estimation with MediaPipe Pose (33 landmarks)
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  Image as ImageIcon,
  Play,
  Square,
  ScanFace,
  AlertTriangle,
  Cpu,
  Ruler,
} from "lucide-react";
import { GlassCard, SectionTitle, Chip, NeonButton } from "./ui";
import { useApp } from "@/context/AppContext";

type ModelState = "idle" | "loading" | "ready" | "error";
type Source = "none" | "camera" | "image";

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm";
const POSE_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

interface JointRow {
  name: string;
  x: number;
  y: number;
  v: number;
}

const KEY_JOINTS: { name: string; idx: number }[] = [
  { name: "HEAD (NOSE)", idx: 0 },
  { name: "LEFT SHOULDER", idx: 11 },
  { name: "RIGHT SHOULDER", idx: 12 },
  { name: "CHEST (MID)", idx: -1 }, // computed from shoulders
  { name: "LEFT ELBOW", idx: 13 },
  { name: "RIGHT ELBOW", idx: 14 },
  { name: "LEFT WRIST", idx: 15 },
  { name: "RIGHT WRIST", idx: 16 },
  { name: "LEFT HIP", idx: 23 },
  { name: "RIGHT HIP", idx: 24 },
];

export default function PoseLab() {
  const { setPermission } = useApp();

  const videoRef = useRef<HTMLVideoElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<any>(null);
  const imageLandmarkerRef = useRef<any>(null);
  const connectionsRef = useRef<{ start: number; end: number }[]>([]);
  const loadingRef = useRef(false);
  const rafRef = useRef(0);

  const [modelState, setModelState] = useState<ModelState>("idle");
  const [source, setSource] = useState<Source>("none");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joints, setJoints] = useState<JointRow[]>([]);
  const [poseCount, setPoseCount] = useState(0);

  const runningRef = useRef(false);
  const sourceRef = useRef<Source>("none");
  useEffect(() => { runningRef.current = running; }, [running]);
  useEffect(() => { sourceRef.current = source; }, [source]);

  // ---------- load MediaPipe pose landmarker ----------
  useEffect(() => {
    if (landmarkerRef.current || loadingRef.current) return;
    loadingRef.current = true;
    setModelState("loading");
    (async () => {
      try {
        const vision = await import("@mediapipe/tasks-vision");
        const fileset = await vision.FilesetResolver.forVisionTasks(WASM_URL);
        const lm = await vision.PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: POSE_MODEL_URL },
          runningMode: "VIDEO",
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minPosePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
        landmarkerRef.current = lm;
        connectionsRef.current = vision.PoseLandmarker.POSE_CONNECTIONS as unknown as { start: number; end: number }[];
        setModelState("ready");
      } catch (e) {
        console.error(e);
        setModelState("error");
        setError("Failed to load MediaPipe Pose model (needs internet on first run).");
      } finally {
        loadingRef.current = false;
      }
    })();
  }, []);

  const ensureImageLandmarker = async () => {
    if (imageLandmarkerRef.current) return imageLandmarkerRef.current;
    const vision = await import("@mediapipe/tasks-vision");
    const fileset = await vision.FilesetResolver.forVisionTasks(WASM_URL);
    const lm = await vision.PoseLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: POSE_MODEL_URL },
      runningMode: "IMAGE",
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
    imageLandmarkerRef.current = lm;
    return lm;
  };

  // ---------- drawing ----------
  const drawPose = useCallback((landmarks: { x: number; y: number; z?: number; visibility?: number }[][], w: number, h: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!landmarks.length) {
      setJoints([]);
      return;
    }
    const pts = landmarks[0].map((p) => ({ x: p.x * w, y: p.y * h, v: p.visibility ?? 1 }));

    // skeleton connections
    ctx.save();
    ctx.strokeStyle = "#00e5ff";
    ctx.shadowColor = "#00e5ff";
    ctx.shadowBlur = 10;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const c of connectionsRef.current) {
      const a = c.start;
      const b = c.end;
      if (pts[a] && pts[b]) {
        ctx.moveTo(pts[a].x, pts[a].y);
        ctx.lineTo(pts[b].x, pts[b].y);
      }
    }
    ctx.stroke();

    // joints
    for (let i = 0; i < pts.length; i++) {
      const isKey = KEY_JOINTS.some((k) => k.idx === i);
      ctx.fillStyle = isKey ? "#e040fb" : "#22d3ee";
      ctx.shadowColor = ctx.fillStyle;
      ctx.beginPath();
      ctx.arc(pts[i].x, pts[i].y, isKey ? 5 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // joint readout
    const rows: JointRow[] = KEY_JOINTS.map((k) => {
      if (k.idx === -1) {
        const l = landmarks[0][11];
        const r = landmarks[0][12];
        return {
          name: k.name,
          x: ((l.x + r.x) / 2) * 100,
          y: ((l.y + r.y) / 2) * 100,
          v: ((l.visibility ?? 1) + (r.visibility ?? 1)) / 2,
        };
      }
      const p = landmarks[0][k.idx];
      return { name: k.name, x: p.x * 100, y: p.y * 100, v: p.visibility ?? 1 };
    });
    setJoints(rows);
    setPoseCount(landmarks.length);
  }, []);

  // ---------- video loop ----------
  const loop = useCallback(async () => {
    const v = videoRef.current;
    const canvas = canvasRef.current;
    const lm = landmarkerRef.current;
    if (canvas && v && lm && runningRef.current && sourceRef.current === "camera" && v.readyState >= 2) {
      if (canvas.width !== v.videoWidth || canvas.height !== v.videoHeight) {
        canvas.width = v.videoWidth;
        canvas.height = v.videoHeight;
      }
      try {
        const res = lm.detectForVideo(v, performance.now());
        drawPose(res.landmarks ?? [], canvas.width, canvas.height);
      } catch (e) {
        console.error("pose error", e);
      }
    }
    rafRef.current = requestAnimationFrame(loop);
  }, [drawPose]);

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
    setJoints([]);
  };

  const onPickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPermission("mediaImages", "granted");
    const url = URL.createObjectURL(file);
    const img = imgRef.current;
    if (!img) return;
    img.onload = async () => {
      setSource("image");
      setRunning(true);
      try {
        const lm = await ensureImageLandmarker();
        const canvas = canvasRef.current;
        if (canvas) {
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
        }
        const res = lm.detect(img);
        drawPose(res.landmarks ?? [], img.naturalWidth, img.naturalHeight);
      } catch (err) {
        console.error(err);
        setError("Pose inference failed on this image.");
      }
    };
    img.src = url;
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      {/* STAGE */}
      <GlassCard scan className="overflow-hidden">
        <SectionTitle
          title="POSE ESTIMATION — MEDIAPIPE"
          subtitle="33 body landmarks · skeleton overlay · joint position readout"
        />
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Chip tone={modelState === "ready" ? "green" : modelState === "error" ? "red" : "amber"}>
            <Cpu size={11} /> MODEL: {modelState.toUpperCase()}
          </Chip>
          <Chip tone={source !== "none" ? "cyan" : "slate"}>SOURCE: {source.toUpperCase()}</Chip>
          <Chip tone={poseCount > 0 ? "green" : "slate"}>
            <ScanFace size={11} /> POSES: {poseCount}
          </Chip>
        </div>

        {error && (
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-rose-400/40 bg-rose-400/10 px-3 py-2 text-sm text-rose-300">
            <AlertTriangle size={15} /> {error}
          </div>
        )}

        <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-purple-400/25 bg-black">
          {source === "none" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center">
              <ScanFace size={44} className="animate-pulse text-purple-300/70" />
              <p className="font-hud text-xs tracking-widest text-slate-500">
                NO SIGNAL — START CAMERA OR UPLOAD AN IMAGE
              </p>
            </div>
          )}
          <video
            ref={videoRef}
            className={`absolute inset-0 h-full w-full object-contain ${source === "camera" ? "block" : "hidden"}`}
            playsInline
            muted
          />
          <img
            ref={imgRef}
            alt="uploaded for pose estimation"
            className={`absolute inset-0 h-full w-full object-contain ${source === "image" ? "block" : "hidden"}`}
          />
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        </div>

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
          <label className="btn-purple flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2.5 font-display text-xs font-bold uppercase tracking-[0.15em]">
            <ImageIcon size={13} /> UPLOAD IMAGE
            <input type="file" accept="image/*" className="hidden" onChange={onPickImage} />
          </label>
          {running ? (
            <NeonButton variant="danger" onClick={() => setRunning(false)}>
              <span className="flex items-center gap-2"><Square size={13} /> STOP</span>
            </NeonButton>
          ) : (
            <NeonButton variant="purple" onClick={() => setRunning(true)} disabled={source === "none" || modelState !== "ready"}>
              <span className="flex items-center gap-2"><Play size={13} /> START</span>
            </NeonButton>
          )}
        </div>
      </GlassCard>

      {/* JOINT READOUT */}
      <GlassCard>
        <SectionTitle title="BODY PART POSITIONS" subtitle="Normalized coordinates (X% / Y%) + visibility confidence" />
        <div className="space-y-1.5">
          {joints.length === 0 && (
            <div className="rounded-lg border border-dashed border-white/10 px-3 py-6 text-center font-hud text-xs text-slate-500">
              NO POSE DETECTED YET
            </div>
          )}
          {joints.map((j) => (
            <div
              key={j.name}
              className="flex items-center gap-2 rounded-lg border border-white/5 bg-white/[0.03] px-3 py-2 font-hud text-[11px]"
            >
              <Ruler size={12} className="shrink-0 text-purple-300" />
              <span className="w-28 shrink-0 font-bold tracking-wide text-slate-200">{j.name}</span>
              <span className="text-cyan-300">X {j.x.toFixed(1)}%</span>
              <span className="text-cyan-300">Y {j.y.toFixed(1)}%</span>
              <span className={`ml-auto ${j.v > 0.7 ? "text-emerald-300" : j.v > 0.4 ? "text-amber-300" : "text-rose-300"}`}>
                {(j.v * 100).toFixed(0)}%
              </span>
              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-purple-500"
                  style={{ width: `${Math.round(j.v * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          Head, shoulders, chest, elbows, wrists and hips are tracked in real time. The chest anchor is computed as
          the midpoint between both shoulders.
        </p>
      </GlassCard>
    </div>
  );
}
