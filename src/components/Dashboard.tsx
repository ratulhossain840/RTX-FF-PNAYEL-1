// src/components/Dashboard.tsx — main dashboard / hero screen
import {
  Activity,
  BatteryMedium,
  Boxes,
  Camera,
  Cpu,
  Gauge,
  Play,
  ScanFace,
  ShieldCheck,
  Smartphone,
  Square,
  Crosshair,
  type LucideIcon,
} from "lucide-react";
import Logo from "./Logo";
import { Chip, GlassCard, NeonButton, SectionTitle, StatCard } from "./ui";
import { useApp } from "@/context/AppContext";
import type { TabId } from "@/types";

const FEATURES: { title: string; desc: string; icon: LucideIcon; tab: TabId; tone: "cyan" | "purple" }[] = [
  { title: "OBJECT DETECTION", desc: "Real-time human & object detection via TensorFlow Lite (COCO-SSD) with bounding boxes, confidence scores and tracking IDs.", icon: Camera, tab: "vision", tone: "cyan" },
  { title: "HEAD / BODY RECOGNITION", desc: "Head region, chest anchor and torso markers detected per person — visualized live on the HUD canvas.", icon: Crosshair, tab: "vision", tone: "purple" },
  { title: "POSE ESTIMATION", desc: "MediaPipe Pose: head, shoulders, chest, elbows, wrists and hips with live position readout and skeleton overlay.", icon: ScanFace, tab: "pose", tone: "cyan" },
  { title: "OBJECT TRACKING", desc: "IoU-based multi-object tracker (SORT/ByteTrack style) with trails, stable IDs and tracking history.", icon: Boxes, tab: "vision", tone: "purple" },
  { title: "PERMISSION MANAGER", desc: "Camera, microphone, notifications, media, overlay and service permissions — nothing runs without your consent.", icon: ShieldCheck, tab: "permissions", tone: "cyan" },
  { title: "GAMING CONFIGURATION", desc: "Sensitivity profiles, HUD layout, DPI info, device performance, battery status and gaming profiles.", icon: Cpu, tab: "settings", tone: "purple" },
];

export default function Dashboard() {
  const { settings, updateSettings, stats, setTab } = useApp();

  const toggleService = () => updateSettings({ serviceRunning: !settings.serviceRunning });

  return (
    <div className="space-y-6">
      {/* HERO */}
      <GlassCard scan className="corner-frame overflow-hidden">
        <div className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-purple-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-10 -bottom-12 h-56 w-56 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="relative flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
          <div className="animate-float">
            <Logo size={92} />
          </div>
          <div className="flex-1">
            <div className="font-hud text-xs tracking-[0.4em] text-purple-300">PREMIUM MOBILE GAMING ASSISTANT</div>
            <h1 className="mt-2 font-display text-4xl font-black tracking-wider text-gradient sm:text-5xl">
              RTX FF PNAYEL
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
              Hacker-grade computer vision HUD: live object detection, head/body recognition, pose estimation and
              object tracking — powered by TensorFlow Lite &amp; MediaPipe, running fully on-device in your browser.
              Lightweight, battery-friendly and privacy-first: no data ever leaves your device.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
              <Chip tone="cyan">ANDROID 11+ READY CONCEPT</Chip>
              <Chip tone="purple">2GB RAM FRIENDLY</Chip>
              <Chip tone="green">ON-DEVICE AI</Chip>
              <Chip tone="slate">NO DATA COLLECTION</Chip>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-3 sm:justify-start">
              {settings.serviceRunning ? (
                <NeonButton variant="danger" onClick={toggleService}>
                  <span className="flex items-center gap-2"><Square size={13} /> STOP SERVICE</span>
                </NeonButton>
              ) : (
                <NeonButton onClick={toggleService}>
                  <span className="flex items-center gap-2"><Play size={13} /> START SERVICE</span>
                </NeonButton>
              )}
              <NeonButton variant="purple" onClick={() => setTab("vision")}>
                <span className="flex items-center gap-2"><Camera size={13} /> OPEN VISION LAB</span>
              </NeonButton>
              <NeonButton variant="purple" onClick={() => setTab("permissions")}>
                <span className="flex items-center gap-2"><ShieldCheck size={13} /> PERMISSIONS</span>
              </NeonButton>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* LIVE STATS */}
      <SectionTitle title="LIVE TELEMETRY" subtitle="Pushed in real time from the Vision Lab engine" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="INFERENCE FPS" value={stats.fps > 0 ? stats.fps.toFixed(0) : "—"} sub="live model loop" tone="cyan" />
        <StatCard label="DETECTIONS" value={String(stats.detections)} sub="objects in frame" tone="purple" />
        <StatCard label="ACTIVE TRACKS" value={String(stats.tracks)} sub="tracked IDs" tone="green" />
        <StatCard
          label="FALSE-DETECT WARNINGS"
          value={String(stats.warnings)}
          sub={stats.warnings > 0 ? "check low-confidence boxes" : "none — clean"}
          tone={stats.warnings > 0 ? "amber" : "cyan"}
        />
      </div>

      {/* FEATURE GRID */}
      <SectionTitle title="SYSTEM MODULES" subtitle="Every module is fully functional — no dead buttons" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f, i) => {
          const Icon = f.icon;
          return (
            <button
              key={f.title}
              onClick={() => setTab(f.tab)}
              className="glass group animate-fade-up rounded-2xl p-5 text-left transition hover:border-cyan-400/40 hover:shadow-[0_0_28px_rgba(0,229,255,0.25)]"
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <div
                className={
                  f.tone === "cyan"
                    ? "mb-3 inline-flex rounded-xl border border-cyan-400/40 bg-cyan-400/10 p-2.5 text-cyan-300 shadow-[0_0_14px_rgba(0,229,255,0.35)]"
                    : "mb-3 inline-flex rounded-xl border border-purple-400/40 bg-purple-400/10 p-2.5 text-purple-300 shadow-[0_0_14px_rgba(168,85,247,0.35)]"
                }
              >
                <Icon size={22} className="transition group-hover:scale-110" />
              </div>
              <div className="font-display text-sm font-bold tracking-widest text-slate-100">{f.title}</div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{f.desc}</p>
            </button>
          );
        })}
      </div>

      {/* DEVICE STRIP */}
      <GlassCard>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-3">
            <Smartphone size={26} className="text-cyan-300" />
            <div>
              <div className="font-display text-xs font-bold tracking-widest text-slate-200">DEVICE CLASS</div>
              <div className="font-hud text-xs text-slate-400">
                {typeof navigator !== "undefined" && (navigator as { deviceMemory?: number }).deviceMemory
                  ? `${(navigator as { deviceMemory?: number }).deviceMemory} GB RAM class`
                  : "Low-RAM optimized"}{" "}
                · DPR {window.devicePixelRatio}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Gauge size={26} className="text-purple-300" />
            <div>
              <div className="font-display text-xs font-bold tracking-widest text-slate-200">PERFORMANCE PROFILE</div>
              <div className="font-hud text-xs uppercase text-slate-400">
                {settings.gameProfile} · {navigator.hardwareConcurrency || "?"} cores
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Activity size={26} className={settings.serviceRunning ? "animate-pulse text-emerald-300" : "text-slate-500"} />
            <div>
              <div className="font-display text-xs font-bold tracking-widest text-slate-200">BACKGROUND SERVICE</div>
              <div className="font-hud text-xs text-slate-400">
                {settings.serviceRunning ? "RUNNING — user controlled" : "STOPPED — start any time"}
              </div>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* ETHICS / SCOPE NOTICE */}
      <GlassCard className="border-amber-400/20">
        <div className="flex items-start gap-3">
          <BatteryMedium size={22} className="mt-0.5 shrink-0 text-amber-300" />
          <div className="text-sm leading-relaxed text-slate-400">
            <span className="font-bold text-amber-300">FAIR-PLAY NOTICE:</span> RTX FF PNAYEL provides{" "}
            <span className="text-slate-200">detection, tracking and visualization only</span>. It does not aim, lock or
            fire for you — auto-aim / auto-lock cheats are intentionally not included. Use the vision tools to train,
            analyze gameplay and understand detection technology, and always respect each game&apos;s terms of service.
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
