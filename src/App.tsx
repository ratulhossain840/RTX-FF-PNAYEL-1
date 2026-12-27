// src/App.tsx — RTX FF PNAYEL root component
import NetworkBackground from "@/components/NetworkBackground";
import Navbar from "@/components/Navbar";
import Dashboard from "@/components/Dashboard";
import VisionLab from "@/components/VisionLab";
import PoseLab from "@/components/PoseLab";
import Permissions from "@/components/Permissions";
import Settings from "@/components/Settings";
import FloatingBubble from "@/components/FloatingBubble";
import { AppProvider, useApp } from "@/context/AppContext";

const MARQUEE =
  "OBJECT DETECTION ✦ HEAD RECOGNITION ✦ BODY RECOGNITION ✦ OBJECT TRACKING ✦ POSE ESTIMATION ✦ TEAM CLASSIFICATION ✦ CONFIDENCE SCORE ✦ TRACKING HISTORY ✦ FALSE-DETECTION WARNING ✦ HUD MANAGER ✦ PERMISSION MANAGER ✦ FLOATING BUBBLE ✦ SENSITIVITY PROFILES ✦ ON-DEVICE AI ✦ ";

function Shell() {
  const { tab } = useApp();

  return (
    <div className="relative min-h-screen bg-void font-sans text-slate-200">
      <NetworkBackground />
      {/* ambient glows */}
      <div className="pointer-events-none fixed -left-40 top-1/3 z-0 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
      <div className="pointer-events-none fixed -right-40 top-10 z-0 h-96 w-96 rounded-full bg-purple-600/10 blur-3xl" />

      <Navbar />

      <main className="relative z-10 mx-auto max-w-6xl px-3 pb-24 pt-5 sm:px-4">
        {tab === "dashboard" && <Dashboard />}
        {tab === "vision" && <VisionLab />}
        {tab === "pose" && <PoseLab />}
        {tab === "permissions" && <Permissions />}
        {tab === "settings" && <Settings />}
      </main>

      <footer className="relative z-10 border-t border-cyan-400/10 bg-black/40 py-4">
        <div className="mb-3 overflow-hidden whitespace-nowrap">
          <div className="animate-marquee inline-block font-hud text-[11px] tracking-[0.3em] text-cyan-300/50">
            {MARQUEE}
            {MARQUEE}
          </div>
        </div>
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-1 px-4 text-center sm:flex-row sm:justify-between">
          <span className="font-display text-xs font-bold tracking-[0.3em] text-gradient">RTX FF PNAYEL</span>
          <span className="font-hud text-[10px] tracking-widest text-slate-500">
            PREMIUM GAMING VISION ASSISTANT · TENSORFLOW LITE + MEDIAPIPE · 100% ON-DEVICE · FAIR-PLAY: NO AUTO-AIM / NO AUTO-FIRE
          </span>
        </div>
      </footer>

      <FloatingBubble />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
