// src/components/ui.tsx — shared glassmorphism UI primitives (toggle, slider, cards, chips)
import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

export function GlassCard({
  children,
  className,
  scan = false,
}: {
  children: ReactNode;
  className?: string;
  scan?: boolean;
}) {
  return (
    <div className={cn("glass relative rounded-2xl p-5", scan && "scanline overflow-hidden", className)}>
      {children}
    </div>
  );
}

export function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-4">
      <h2 className="font-display text-lg font-800 tracking-widest text-cyan-300 neon-cyan sm:text-xl">
        {title}
      </h2>
      {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
    </div>
  );
}

export function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="group flex w-full items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.03] px-4 py-3 text-left transition hover:border-cyan-400/30 hover:bg-cyan-400/5"
    >
      <span>
        <span className="block text-sm font-semibold tracking-wide text-slate-200">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-slate-500">{description}</span>}
      </span>
      <span className={cn("switch", checked && "on")} aria-hidden="true" />
    </button>
  );
}

export function SliderRow({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="rounded-xl border border-white/5 bg-white/[0.03] px-4 py-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-sm font-semibold tracking-wide text-slate-200">{label}</span>
        <span className="font-hud text-sm text-cyan-300">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
    </div>
  );
}

export function Chip({
  children,
  tone = "cyan",
}: {
  children: ReactNode;
  tone?: "cyan" | "purple" | "green" | "red" | "amber" | "slate";
}) {
  const tones: Record<string, string> = {
    cyan: "border-cyan-400/40 bg-cyan-400/10 text-cyan-300 shadow-[0_0_10px_rgba(0,229,255,0.25)]",
    purple: "border-purple-400/40 bg-purple-400/10 text-purple-300 shadow-[0_0_10px_rgba(168,85,247,0.25)]",
    green: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300 shadow-[0_0_10px_rgba(43,255,136,0.25)]",
    red: "border-rose-400/40 bg-rose-400/10 text-rose-300 shadow-[0_0_10px_rgba(255,56,96,0.25)]",
    amber: "border-amber-400/40 bg-amber-400/10 text-amber-300 shadow-[0_0_10px_rgba(255,176,32,0.25)]",
    slate: "border-slate-400/30 bg-slate-400/10 text-slate-300",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-hud text-[11px] tracking-wider",
        tones[tone]
      )}
    >
      {children}
    </span>
  );
}

export function StatCard({
  label,
  value,
  sub,
  tone = "cyan",
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: "cyan" | "purple" | "green" | "amber";
}) {
  const colors: Record<string, string> = {
    cyan: "text-cyan-300 [text-shadow:0_0_14px_rgba(0,229,255,0.7)]",
    purple: "text-purple-300 [text-shadow:0_0_14px_rgba(168,85,247,0.7)]",
    green: "text-emerald-300 [text-shadow:0_0_14px_rgba(43,255,136,0.7)]",
    amber: "text-amber-300 [text-shadow:0_0_14px_rgba(255,176,32,0.7)]",
  };
  return (
    <div className="glass rounded-2xl p-4">
      <div className="font-hud text-[11px] uppercase tracking-[0.2em] text-slate-500">{label}</div>
      <div className={cn("mt-1 font-display text-2xl font-bold", colors[tone])}>{value}</div>
      {sub && <div className="mt-1 text-xs text-slate-400">{sub}</div>}
    </div>
  );
}

export function NeonButton({
  children,
  onClick,
  variant = "neon",
  className,
  disabled,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "neon" | "purple" | "danger";
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const variants = {
    neon: "btn-neon",
    purple: "btn-purple",
    danger: "btn-danger",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "rounded-lg px-4 py-2.5 font-display text-xs font-bold uppercase tracking-[0.15em]",
        variants[variant],
        disabled && "cursor-not-allowed opacity-40",
        className
      )}
    >
      {children}
    </button>
  );
}
