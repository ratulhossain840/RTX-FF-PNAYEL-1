// src/components/Settings.tsx — gaming configuration: sensitivity, HUD, bubble, device, battery, profiles
import { useEffect, useState } from "react";
import {
  Save,
  RotateCcw,
  Cpu,
  Ruler,
  BatteryMedium,
  Gauge,
  Gamepad2,
  Layers,
  Check,
  Info,
} from "lucide-react";
import { GlassCard, SectionTitle, SliderRow, Toggle, NeonButton, Chip } from "./ui";
import { useApp } from "@/context/AppContext";
import { sensitivityToThreshold, type GameProfile, type SensitivityProfile } from "@/types";

interface BatteryInfo {
  level: number | null;
  charging: boolean | null;
}

export default function Settings() {
  const {
    settings,
    updateSettings,
    setDetectionToggle,
    setProfile,
    saveSettings,
    resetSettings,
    savedTick,
  } = useApp();
  const [saved, setSaved] = useState(false);
  const [battery, setBattery] = useState<BatteryInfo>({ level: null, charging: null });

  useEffect(() => {
    if (savedTick === 0) return;
    setSaved(true);
    const t = setTimeout(() => setSaved(false), 2000);
    return () => clearTimeout(t);
  }, [savedTick]);

  useEffect(() => {
    let cancelled = false;
    const read = async () => {
      try {
        const b = await (navigator as unknown as { getBattery?: () => Promise<{ level: number; charging: boolean }> }).getBattery?.();
        if (!cancelled && b) setBattery({ level: Math.round(b.level * 100), charging: b.charging });
      } catch {
        /* unsupported */
      }
    };
    read();
    return () => { cancelled = true; };
  }, []);

  const conn = (navigator as unknown as { connection?: { effectiveType?: string; downlink?: number; saveData?: boolean } }).connection;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;

  const profiles: { id: SensitivityProfile; label: string; desc: string }[] = [
    { id: "low", label: "LOW", desc: "Fewer boxes, fewer false positives" },
    { id: "standard", label: "STANDARD", desc: "Balanced for most scenes" },
    { id: "high", label: "HIGH", desc: "Catches small / distant objects" },
    { id: "pro", label: "PRO", desc: "Maximum sensitivity" },
  ];

  const gameProfiles: { id: GameProfile; label: string; desc: string }[] = [
    { id: "balanced", label: "BALANCED", desc: "Default — smooth animations, normal load" },
    { id: "performance", label: "PERFORMANCE", desc: "Denser background, max visual FX" },
    { id: "battery", label: "BATTERY SAVER", desc: "Reduced particles & animations, lowest power use" },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* SENSITIVITY */}
      <GlassCard>
        <SectionTitle
          title="SENSITIVITY MANAGER"
          subtitle={`Current score threshold: ${sensitivityToThreshold(settings.sensitivity).toFixed(2)}`}
        />
        <div className="grid grid-cols-4 gap-1.5">
          {profiles.map((p) => (
            <button
              key={p.id}
              onClick={() => setProfile(p.id)}
              title={p.desc}
              className={`rounded-lg border px-1 py-2 text-center transition ${
                settings.profile === p.id
                  ? "border-cyan-400/60 bg-cyan-400/15 text-cyan-300 shadow-[0_0_14px_rgba(0,229,255,0.3)]"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-slate-200"
              }`}
            >
              <div className="font-display text-[10px] font-bold tracking-widest">{p.label}</div>
            </button>
          ))}
        </div>
        <div className="mt-3">
          <SliderRow
            label="FINE SENSITIVITY"
            value={settings.sensitivity}
            min={10}
            max={100}
            onChange={(v) => updateSettings({ sensitivity: v })}
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Toggle label="HEAD RECOGNITION" checked={settings.detection.head} onChange={(v) => setDetectionToggle("head", v)} />
          <Toggle label="BODY RECOGNITION" checked={settings.detection.body} onChange={(v) => setDetectionToggle("body", v)} />
          <Toggle label="OBJECT TRACKING" checked={settings.detection.tracking} onChange={(v) => setDetectionToggle("tracking", v)} />
          <Toggle label="TEAM RECOGNITION" checked={settings.detection.team} onChange={(v) => setDetectionToggle("team", v)} />
          <Toggle label="HUD OVERLAY" checked={settings.detection.hud} onChange={(v) => setDetectionToggle("hud", v)} />
        </div>
      </GlassCard>

      {/* HUD MANAGER */}
      <GlassCard>
        <div className="mb-4 flex items-center gap-2">
          <Layers size={18} className="text-purple-300" />
          <h2 className="font-display text-lg font-bold tracking-widest text-purple-300 neon-purple">HUD MANAGER</h2>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {(["compact", "full"] as const).map((l) => (
            <button
              key={l}
              onClick={() => updateSettings({ hudLayout: l })}
              className={`rounded-lg border px-2 py-2 font-hud text-[11px] uppercase tracking-widest transition ${
                settings.hudLayout === l
                  ? "border-purple-400/60 bg-purple-400/15 text-purple-300 shadow-[0_0_14px_rgba(168,85,247,0.3)]"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-slate-200"
              }`}
            >
              {l} HUD
            </button>
          ))}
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
        <div className="mt-3 rounded-xl border border-white/5 bg-white/[0.03] p-3 text-xs leading-relaxed text-slate-400">
          <span className="font-bold text-slate-200">HUD elements:</span> center crosshair, corner brackets, tactical
          grid, radar with live track blips and a status strip — all drawn on the detection canvas in real time.
        </div>
      </GlassCard>

      {/* FLOATING BUBBLE */}
      <GlassCard>
        <SectionTitle title="FLOATING BUBBLE" subtitle="Draggable overlay with edge snapping — like SYSTEM_ALERT_WINDOW" />
        <Toggle
          label="BUBBLE VISIBLE"
          description="Show the RTX floating bubble on every screen"
          checked={settings.bubbleVisible}
          onChange={(v) => updateSettings({ bubbleVisible: v })}
        />
        <div className="mt-3 space-y-3">
          <SliderRow
            label="BUBBLE SIZE"
            value={settings.bubbleSize}
            min={44}
            max={96}
            unit="px"
            onChange={(v) => updateSettings({ bubbleSize: v })}
          />
          <SliderRow
            label="BUBBLE TRANSPARENCY"
            value={settings.bubbleOpacity}
            min={30}
            max={100}
            unit="%"
            onChange={(v) => updateSettings({ bubbleOpacity: v })}
          />
        </div>
      </GlassCard>

      {/* GAMING PROFILES + DEVICE */}
      <GlassCard>
        <div className="mb-4 flex items-center gap-2">
          <Gamepad2 size={18} className="text-cyan-300" />
          <h2 className="font-display text-lg font-bold tracking-widest text-cyan-300 neon-cyan">GAMING CONFIGURATION</h2>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {gameProfiles.map((g) => (
            <button
              key={g.id}
              onClick={() => updateSettings({ gameProfile: g.id })}
              title={g.desc}
              className={`rounded-lg border px-1 py-2 text-center transition ${
                settings.gameProfile === g.id
                  ? "border-emerald-400/60 bg-emerald-400/10 text-emerald-300 shadow-[0_0_14px_rgba(43,255,136,0.25)]"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-slate-200"
              }`}
            >
              <div className="font-display text-[10px] font-bold tracking-widest">{g.label}</div>
            </button>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 font-hud text-[11px]">
          <div className="rounded-lg border border-white/5 bg-white/[0.03] p-2.5">
            <div className="flex items-center gap-1.5 text-slate-500"><Ruler size={11} /> DPI / SCALE</div>
            <div className="mt-1 text-cyan-300">DPR {window.devicePixelRatio} · {window.screen.width}×{window.screen.height}</div>
          </div>
          <div className="rounded-lg border border-white/5 bg-white/[0.03] p-2.5">
            <div className="flex items-center gap-1.5 text-slate-500"><Cpu size={11} /> PERFORMANCE</div>
            <div className="mt-1 text-purple-300">
              {navigator.hardwareConcurrency || "?"} cores{mem ? ` · ${mem}GB RAM class` : ""}
            </div>
          </div>
          <div className="rounded-lg border border-white/5 bg-white/[0.03] p-2.5">
            <div className="flex items-center gap-1.5 text-slate-500"><Gauge size={11} /> NETWORK</div>
            <div className="mt-1 text-cyan-300">
              {conn?.effectiveType ?? "unknown"}{conn?.downlink ? ` · ${conn.downlink}Mbps` : ""}{conn?.saveData ? " · data-saver" : ""}
            </div>
          </div>
          <div className="rounded-lg border border-white/5 bg-white/[0.03] p-2.5">
            <div className="flex items-center gap-1.5 text-slate-500"><BatteryMedium size={11} /> BATTERY</div>
            <div className="mt-1 text-emerald-300">
              {battery.level !== null ? `${battery.level}% ${battery.charging ? "⚡charging" : "discharging"}` : "not available"}
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] p-3 text-xs text-amber-200/90">
          <Info size={14} className="shrink-0" />
          Graphics guide: keep system animations on "Balanced" for 60fps gameplay; enable "Battery Saver" on 2GB / Go
          edition devices for the lowest power draw.
        </div>
      </GlassCard>

      {/* SAVE / RESET — full width */}
      <GlassCard className="lg:col-span-2">
        <div className="flex flex-wrap items-center gap-3">
          <NeonButton onClick={saveSettings}>
            <span className="flex items-center gap-2"><Save size={13} /> SAVE SETTINGS</span>
          </NeonButton>
          <NeonButton variant="danger" onClick={resetSettings}>
            <span className="flex items-center gap-2"><RotateCcw size={13} /> RESET TO DEFAULT</span>
          </NeonButton>
          {saved && (
            <Chip tone="green">
              <Check size={11} /> SAVED TO LOCAL STORAGE
            </Chip>
          )}
          <span className="ml-auto font-hud text-[11px] text-slate-500">
            Settings auto-persist on change · stored only in this browser
          </span>
        </div>
      </GlassCard>
    </div>
  );
}
