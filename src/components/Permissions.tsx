// src/components/Permissions.tsx — full permission manager (real browser permissions, honest mapping)
import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Mic,
  BellRing,
  Layers,
  PlayCircle,
  Globe,
  Vibrate,
  Image as ImageIcon,
  Video as VideoIcon,
  ShieldCheck,
  Lock,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";
import { GlassCard, SectionTitle, Chip, NeonButton } from "./ui";
import { useApp } from "@/context/AppContext";
import type { PermissionState, PermissionStatus } from "@/types";
import { cn } from "@/utils/cn";

interface PermRow {
  key: keyof PermissionState;
  android: string;
  web: string;
  desc: string;
  icon: LucideIcon;
  action?: () => Promise<void> | void;
  actionLabel: string;
}

const toneFor = (s: PermissionStatus): "green" | "red" | "amber" | "slate" =>
  s === "granted" ? "green" : s === "denied" ? "red" : s === "prompt" ? "amber" : "slate";

export default function Permissions() {
  const { permissions, setPermission, settings, updateSettings } = useApp();
  const [online, setOnline] = useState(navigator.onLine);
  const [mediaFile, setMediaFile] = useState<string | null>(null);
  const imgInputRef = useRef<HTMLInputElement>(null);
  const vidInputRef = useRef<HTMLInputElement>(null);

  // sync real browser permission states on mount
  useEffect(() => {
    const query = async (name: "camera" | "microphone" | "notifications") => {
      try {
        const res = await navigator.permissions.query({ name: name as PermissionName });
        setPermission(name, res.state as PermissionStatus);
        res.onchange = () => setPermission(name, res.state as PermissionStatus);
      } catch {
        /* unsupported — keep unknown */
      }
    };
    query("camera");
    query("microphone");
    query("notifications");
    if ("permissions" in navigator) {
      navigator.permissions.query({ name: "notifications" as PermissionName }).then((r) => {
        setPermission("notifications", r.state as PermissionStatus);
      }).catch(() => undefined);
    }
    const onOff = () => setOnline(navigator.onLine);
    window.addEventListener("online", onOff);
    window.addEventListener("offline", onOff);
    return () => {
      window.removeEventListener("online", onOff);
      window.removeEventListener("offline", onOff);
    };
  }, [setPermission]);

  const requestCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      stream.getTracks().forEach((t) => t.stop());
      setPermission("camera", "granted");
    } catch {
      setPermission("camera", "denied");
    }
  };

  const requestMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setPermission("microphone", "granted");
    } catch {
      setPermission("microphone", "denied");
    }
  };

  const requestNotif = async () => {
    try {
      const res = await Notification.requestPermission();
      setPermission("notifications", res as PermissionStatus);
    } catch {
      setPermission("notifications", Notification.permission as PermissionStatus);
    }
  };

  const toggleOverlay = () => {
    const next = !settings.bubbleVisible;
    updateSettings({ bubbleVisible: next });
    setPermission("overlay", next ? "granted" : "prompt");
  };

  const toggleService = () => {
    const next = !settings.serviceRunning;
    updateSettings({ serviceRunning: next });
    setPermission("service", next ? "granted" : "prompt");
  };

  const testVibrate = () => {
    if ("vibrate" in navigator) {
      navigator.vibrate([80, 40, 80]);
    }
  };

  const checkInternet = () => setOnline(navigator.onLine);

  const ROWS: PermRow[] = [
    {
      key: "camera",
      android: "CAMERA (runtime)",
      web: "navigator.mediaDevices.getUserMedia(video)",
      desc: "Required by Vision Lab and Pose Lab to run detection on live video.",
      icon: Camera,
      action: requestCamera,
      actionLabel: "REQUEST",
    },
    {
      key: "microphone",
      android: "RECORD_AUDIO (runtime)",
      web: "navigator.mediaDevices.getUserMedia(audio)",
      desc: "Optional — requested only if you enable audio features. Never recorded or stored.",
      icon: Mic,
      action: requestMic,
      actionLabel: "REQUEST",
    },
    {
      key: "notifications",
      android: "POST_NOTIFICATIONS (Android 13+)",
      web: "Notification.requestPermission()",
      desc: "Used for service start/stop alerts and detection warnings.",
      icon: BellRing,
      action: requestNotif,
      actionLabel: "REQUEST",
    },
    {
      key: "overlay",
      android: "SYSTEM_ALERT_WINDOW",
      web: "In-app floating bubble overlay",
      desc: "Shows the draggable RTX floating bubble with the quick control panel.",
      icon: Layers,
      action: toggleOverlay,
      actionLabel: settings.bubbleVisible ? "HIDE BUBBLE" : "SHOW BUBBLE",
    },
    {
      key: "service",
      android: "FOREGROUND_SERVICE",
      web: "Background vision service (start/stop)",
      desc: "Keeps the detection loop alive while you use other tabs. You can stop it any time.",
      icon: PlayCircle,
      action: toggleService,
      actionLabel: settings.serviceRunning ? "STOP SERVICE" : "START SERVICE",
    },
    {
      key: "mediaImages",
      android: "READ_MEDIA_IMAGES",
      web: "File picker (image/*) — local only",
      desc: "Lets you analyze a photo from your device. The file never leaves your device.",
      icon: ImageIcon,
      action: () => imgInputRef.current?.click(),
      actionLabel: "PICK IMAGE",
    },
    {
      key: "mediaVideo",
      android: "READ_MEDIA_VIDEO",
      web: "File picker (video/*) — local only",
      desc: "Lets you analyze a video clip from your device. Processed locally in the browser.",
      icon: VideoIcon,
      action: () => vidInputRef.current?.click(),
      actionLabel: "PICK VIDEO",
    },
    {
      key: "camera", // internet row reuses status display only; separate entry below
      android: "INTERNET",
      web: "navigator.onLine",
      desc: `Connection status: ${online ? "ONLINE" : "OFFLINE"}. Required only for the first AI-model download; inference runs fully on-device afterwards.`,
      icon: Globe,
      action: checkInternet,
      actionLabel: "RE-CHECK",
    },
    {
      key: "microphone", // vibrate row placeholder key replaced below
      android: "VIBRATE",
      web: "navigator.vibrate()",
      desc: "Haptic feedback for detection events on supported devices.",
      icon: Vibrate,
      action: testVibrate,
      actionLabel: "TEST VIBRATE",
    },
  ];

  const internetStatus: PermissionStatus = online ? "granted" : "denied";
  const vibrateStatus: PermissionStatus = "vibrate" in navigator ? "granted" : "denied";

  const statusOf = (row: PermRow): PermissionStatus => {
    if (row.android === "INTERNET") return internetStatus;
    if (row.android === "VIBRATE") return vibrateStatus;
    return permissions[row.key];
  };

  return (
    <div className="space-y-4">
      <GlassCard scan>
        <SectionTitle
          title="PERMISSION MANAGER"
          subtitle="Nothing runs without your explicit consent — every permission below can be granted or revoked at any time"
        />
        <div className="space-y-2">
          {ROWS.map((row, i) => {
            const Icon = row.icon;
            const st = statusOf(row);
            return (
              <div
                key={`${row.android}-${i}`}
                className="flex flex-col gap-2 rounded-xl border border-white/5 bg-white/[0.03] p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-lg border border-cyan-400/30 bg-cyan-400/10 p-2 text-cyan-300 shadow-[0_0_10px_rgba(0,229,255,0.25)]">
                    <Icon size={18} />
                  </div>
                  <div>
                    <div className="font-display text-xs font-bold tracking-widest text-slate-100">{row.android}</div>
                    <div className="font-hud text-[10px] text-purple-300">{row.web}</div>
                  </div>
                </div>
                <p className="flex-1 text-xs leading-relaxed text-slate-400 sm:px-2">{row.desc}</p>
                <div className="flex items-center gap-2">
                  <Chip tone={toneFor(st)}>{st.toUpperCase()}</Chip>
                  <NeonButton
                    variant={row.actionLabel.includes("STOP") || row.actionLabel.includes("HIDE") ? "danger" : "neon"}
                    className="!px-3 !py-1.5 !text-[10px]"
                    onClick={row.action}
                  >
                    {row.actionLabel}
                  </NeonButton>
                </div>
              </div>
            );
          })}
        </div>
        {mediaFile && (
          <div className="mt-3 rounded-lg border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 font-hud text-xs text-emerald-300">
            MEDIA ACCESS OK — selected locally: {mediaFile}
          </div>
        )}
        <input
          ref={imgInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              setPermission("mediaImages", "granted");
              setMediaFile(f.name);
            }
            e.target.value = "";
          }}
        />
        <input
          ref={vidInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) {
              setPermission("mediaVideo", "granted");
              setMediaFile(f.name);
            }
            e.target.value = "";
          }}
        />
      </GlassCard>

      <div className="grid gap-4 sm:grid-cols-2">
        <GlassCard>
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck size={18} className="text-emerald-300" />
            <h3 className="font-display text-sm font-bold tracking-widest text-slate-100">PRIVACY & SECURITY</h3>
          </div>
          <ul className="space-y-2 text-sm text-slate-400">
            <li className="flex gap-2"><Lock size={14} className="mt-0.5 shrink-0 text-cyan-300" /> No passwords or personal data are ever read.</li>
            <li className="flex gap-2"><Lock size={14} className="mt-0.5 shrink-0 text-cyan-300" /> No unknown APK or external file is ever downloaded.</li>
            <li className="flex gap-2"><Lock size={14} className="mt-0.5 shrink-0 text-cyan-300" /> All AI inference runs on-device (TensorFlow Lite / MediaPipe in your browser).</li>
            <li className="flex gap-2"><Lock size={14} className="mt-0.5 shrink-0 text-cyan-300" /> No video, image or detection data leaves your device.</li>
            <li className="flex gap-2"><RefreshCw size={14} className="mt-0.5 shrink-0 text-cyan-300" /> You can stop the background service at any moment from here or the floating bubble.</li>
          </ul>
        </GlassCard>
        <GlassCard>
          <div className="mb-3 flex items-center gap-2">
            <Globe size={18} className="text-cyan-300" />
            <h3 className="font-display text-sm font-bold tracking-widest text-slate-100">CONNECTION</h3>
          </div>
          <div className="space-y-2 font-hud text-xs text-slate-300">
            <div className="flex justify-between"><span className="text-slate-500">STATUS</span><span className={online ? "text-emerald-300" : "text-rose-300"}>{online ? "ONLINE" : "OFFLINE"}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">TYPE</span><span>{(navigator as { connection?: { effectiveType?: string } }).connection?.effectiveType ?? "unknown"}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">DOWNLINK</span><span>{(navigator as { connection?: { downlink?: number } }).connection?.downlink ?? "?"} Mbps</span></div>
            <div className="mt-2 rounded-lg border border-white/5 bg-white/[0.03] p-2 text-[11px] leading-relaxed text-slate-500">
              Internet is used only to download the AI models once (cached afterwards). Detection, tracking and pose
              estimation then run 100% offline on your device.
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}

// keep cn import used (avoids unused import in some configs)
void cn;
