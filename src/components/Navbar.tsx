// src/components/Navbar.tsx — top navigation bar with tabs and live status
import { Activity, Camera, ScanFace, Settings2, ShieldCheck, LayoutDashboard, type LucideIcon } from "lucide-react";
import Logo from "./Logo";
import { Chip } from "./ui";
import { useApp } from "@/context/AppContext";
import type { TabId } from "@/types";
import { cn } from "@/utils/cn";

const TABS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: "dashboard", label: "DASHBOARD", icon: LayoutDashboard },
  { id: "vision", label: "VISION LAB", icon: Camera },
  { id: "pose", label: "POSE", icon: ScanFace },
  { id: "permissions", label: "PERMISSIONS", icon: ShieldCheck },
  { id: "settings", label: "SETTINGS", icon: Settings2 },
];

export default function Navbar() {
  const { tab, setTab, settings, stats } = useApp();

  return (
    <header className="glass-strong sticky top-0 z-40 border-b border-cyan-400/20">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-3 py-3 sm:gap-4 sm:px-4">
        <button onClick={() => setTab("dashboard")} className="flex items-center gap-2.5">
          <Logo size={38} />
          <div className="leading-tight">
            <div className="font-display text-sm font-black tracking-widest text-gradient sm:text-base">
              RTX FF PNAYEL
            </div>
            <div className="font-hud text-[9px] tracking-[0.25em] text-slate-500">GAMING VISION ASSISTANT</div>
          </div>
        </button>

        <nav className="ml-auto hidden items-center gap-1 md:flex">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg px-3 py-2 font-display text-[10px] font-bold tracking-widest transition",
                  active
                    ? "bg-cyan-400/15 text-cyan-300 shadow-[0_0_16px_rgba(0,229,255,0.35)]"
                    : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                )}
              >
                <Icon size={14} className={active ? "animate-pulse" : ""} />
                {t.label}
              </button>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2 md:ml-3">
          <Chip tone={settings.serviceRunning ? "green" : "slate"}>
            <Activity size={11} className={settings.serviceRunning ? "animate-pulse" : ""} />
            {settings.serviceRunning ? "SERVICE ON" : "SERVICE OFF"}
          </Chip>
          <Chip tone={stats.model === "ready" ? "cyan" : "slate"}>
            <ScanFace size={11} />
            {stats.model === "ready" ? "MODEL READY" : stats.model.toUpperCase()}
          </Chip>
        </div>
      </div>

      {/* mobile tab bar */}
      <nav className="flex items-center justify-around gap-1 border-t border-white/5 px-2 py-2 md:hidden">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[9px] font-bold tracking-wider",
                active ? "text-cyan-300" : "text-slate-500"
              )}
            >
              <Icon size={16} className={active ? "animate-pulse" : ""} />
              {t.label.split(" ")[0]}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
