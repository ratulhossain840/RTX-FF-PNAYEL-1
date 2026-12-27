// src/components/FloatingBubble.tsx — draggable floating bubble with expand/collapse, edge snapping, glow
import { useEffect, useRef, useState } from "react";
import {
  X,
  GripHorizontal,
  LayoutDashboard,
  Camera,
  ScanFace,
  ShieldCheck,
  Settings2,
  Play,
  Square,
  Minus,
} from "lucide-react";
import Logo from "./Logo";
import { useApp } from "@/context/AppContext";
import { cn } from "@/utils/cn";

export default function FloatingBubble() {
  const { settings, updateSettings, setDetectionToggle, setTab } = useApp();
  const [pos, setPos] = useState({ x: 0, y: 140 });
  const [initialized, setInitialized] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  const bubbleRef = useRef<HTMLDivElement>(null);

  // initial position: right edge
  useEffect(() => {
    if (initialized) return;
    setPos({ x: window.innerWidth - settings.bubbleSize - 16, y: Math.round(window.innerHeight * 0.35) });
    setInitialized(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialized]);

  // keep inside viewport on resize
  useEffect(() => {
    const onResize = () => {
      setPos((p) => ({
        x: Math.max(8, Math.min(window.innerWidth - settings.bubbleSize - 8, p.x)),
        y: Math.max(80, Math.min(window.innerHeight - settings.bubbleSize - 8, p.y)),
      }));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [settings.bubbleSize]);

  if (!settings.bubbleVisible) return null;

  const size = settings.bubbleSize;
  const opacity = settings.bubbleOpacity / 100;

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (expanded && !e.currentTarget.dataset.drag) return; // only header drags when expanded
    setDragging(true);
    dragOffset.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const nx = e.clientX - dragOffset.current.x;
    const ny = e.clientY - dragOffset.current.y;
    setPos({
      x: Math.max(8, Math.min(window.innerWidth - size - 8, nx)),
      y: Math.max(80, Math.min(window.innerHeight - size - 8, ny)),
    });
  };

  const onPointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    // edge snapping: snap to nearest horizontal edge
    setPos((p) => {
      const leftDist = p.x - 8;
      const rightDist = window.innerWidth - size - 8 - p.x;
      return { ...p, x: leftDist <= rightDist ? 8 : window.innerWidth - size - 8 };
    });
  };

  const toggles: { key: keyof typeof settings.detection; label: string }[] = [
    { key: "head", label: "HEAD" },
    { key: "body", label: "BODY" },
    { key: "tracking", label: "TRACK" },
    { key: "team", label: "TEAM" },
    { key: "hud", label: "HUD" },
  ];

  return (
    <div
      ref={bubbleRef}
      className="fixed z-50 no-select"
      style={{ left: pos.x, top: pos.y, opacity, transition: dragging ? "none" : "left 0.25s ease, opacity 0.2s ease" }}
    >
      {/* expanded panel */}
      {expanded && (
        <div
          className="glass-strong absolute bottom-[calc(100%+12px)] right-0 w-64 animate-fade-up rounded-2xl p-3"
          style={{ right: 0 }}
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="font-display text-[10px] font-bold tracking-[0.25em] text-cyan-300">RTX CONTROL</span>
            <button
              onClick={() => setExpanded(false)}
              className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              aria-label="Collapse panel"
            >
              <Minus size={13} />
            </button>
          </div>

          {/* quick nav */}
          <div className="mb-2 grid grid-cols-3 gap-1">
            {(
              [
                { id: "dashboard", icon: LayoutDashboard, label: "DASH" },
                { id: "vision", icon: Camera, label: "VISION" },
                { id: "pose", icon: ScanFace, label: "POSE" },
                { id: "permissions", icon: ShieldCheck, label: "PERM" },
                { id: "settings", icon: Settings2, label: "SET" },
              ] as const
            ).map((n) => (
              <button
                key={n.id}
                onClick={() => { setTab(n.id); setExpanded(false); }}
                className="flex flex-col items-center gap-0.5 rounded-lg border border-white/5 bg-white/[0.04] py-1.5 text-[8px] font-bold tracking-wider text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-300"
              >
                <n.icon size={13} />
                {n.label}
              </button>
            ))}
          </div>

          {/* detection toggles */}
          <div className="mb-2 grid grid-cols-5 gap-1">
            {toggles.map((t) => (
              <button
                key={t.key}
                onClick={() => setDetectionToggle(t.key, !settings.detection[t.key])}
                className={cn(
                  "rounded-md border py-1 font-hud text-[8px] tracking-wider transition",
                  settings.detection[t.key]
                    ? "border-cyan-400/60 bg-cyan-400/15 text-cyan-300 shadow-[0_0_8px_rgba(0,229,255,0.35)]"
                    : "border-white/10 bg-white/[0.03] text-slate-500"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* service */}
          <button
            onClick={() => updateSettings({ serviceRunning: !settings.serviceRunning })}
            className={cn(
              "mb-2 flex w-full items-center justify-center gap-2 rounded-lg border py-1.5 font-display text-[9px] font-bold tracking-widest transition",
              settings.serviceRunning
                ? "border-rose-400/50 bg-rose-400/10 text-rose-300"
                : "border-emerald-400/50 bg-emerald-400/10 text-emerald-300"
            )}
          >
            {settings.serviceRunning ? <Square size={10} /> : <Play size={10} />}
            {settings.serviceRunning ? "STOP SERVICE" : "START SERVICE"}
          </button>

          {/* size + opacity */}
          <div className="space-y-1.5">
            <div className="font-hud text-[9px] text-slate-500">SIZE {settings.bubbleSize}px · OPACITY {settings.bubbleOpacity}%</div>
            <input
              type="range" min={44} max={96} value={settings.bubbleSize}
              onChange={(e) => updateSettings({ bubbleSize: Number(e.target.value) })}
              className="w-full"
              aria-label="Bubble size"
            />
            <input
              type="range" min={30} max={100} value={settings.bubbleOpacity}
              onChange={(e) => updateSettings({ bubbleOpacity: Number(e.target.value) })}
              className="w-full"
              aria-label="Bubble transparency"
            />
          </div>

          <button
            onClick={() => updateSettings({ bubbleVisible: false })}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 py-1.5 font-hud text-[9px] tracking-widest text-slate-400 transition hover:border-rose-400/40 hover:text-rose-300"
          >
            <X size={10} /> CLOSE BUBBLE
          </button>
        </div>
      )}

      {/* the bubble itself */}
      <div
        className="relative animate-pulse-glow cursor-grab rounded-full active:cursor-grabbing"
        style={{ width: size, height: size }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onDoubleClick={() => setExpanded((v) => !v)}
      >
        <div
          data-drag="header"
          className="absolute -top-7 left-1/2 hidden -translate-x-1/2 items-center gap-1 rounded-md border border-cyan-400/30 bg-black/80 px-2 py-0.5 font-hud text-[9px] text-cyan-300 backdrop-blur group-hover:flex"
        >
          <GripHorizontal size={10} /> DRAG
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); setExpanded((v) => !v); }}
          className="flex h-full w-full items-center justify-center rounded-full glass"
          aria-label="Toggle RTX control panel"
        >
          <Logo size={size * 0.62} className="pointer-events-none !animate-none" />
        </button>
        {/* close button */}
        <button
          onClick={(e) => { e.stopPropagation(); updateSettings({ bubbleVisible: false }); }}
          className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border border-rose-400/60 bg-rose-500/20 text-rose-300 shadow-[0_0_10px_rgba(255,56,96,0.6)] transition hover:bg-rose-500/40"
          aria-label="Close bubble"
        >
          <X size={11} />
        </button>
        {settings.serviceRunning && (
          <span className="absolute -bottom-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(43,255,136,1)]" />
        )}
      </div>
    </div>
  );
}
