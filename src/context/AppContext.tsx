// src/context/AppContext.tsx — global state for RTX FF PNAYEL
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  AppSettings,
  DetectionToggles,
  PermissionState,
  PermissionStatus,
  SensitivityProfile,
  VisionStats,
} from "@/types";

const SETTINGS_KEY = "rtx-ff-pnayel-settings-v1";

export const DEFAULT_SETTINGS: AppSettings = {
  sensitivity: 55,
  profile: "standard",
  hudLayout: "full",
  hudOpacity: 80,
  bubbleSize: 64,
  bubbleOpacity: 90,
  bubbleVisible: true,
  serviceRunning: false,
  gameProfile: "balanced",
  detection: {
    head: true,
    body: true,
    tracking: true,
    team: true,
    hud: true,
  },
};

const DEFAULT_PERMISSIONS: PermissionState = {
  camera: "unknown",
  microphone: "unknown",
  notifications: "unknown",
  overlay: "granted", // floating bubble is an in-app overlay in the web edition
  service: "unknown",
  mediaImages: "unknown",
  mediaVideo: "unknown",
};

const DEFAULT_STATS: VisionStats = {
  fps: 0,
  detections: 0,
  tracks: 0,
  avgScore: 0,
  warnings: 0,
  model: "idle",
  running: false,
};

interface AppContextValue {
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  setDetectionToggle: (key: keyof DetectionToggles, value: boolean) => void;
  setProfile: (profile: SensitivityProfile) => void;
  permissions: PermissionState;
  setPermission: (key: keyof PermissionState, value: PermissionStatus) => void;
  stats: VisionStats;
  setStats: (patch: Partial<VisionStats>) => void;
  saveSettings: () => void;
  resetSettings: () => void;
  savedTick: number;
  tab: string;
  setTab: (tab: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      detection: { ...DEFAULT_SETTINGS.detection, ...(parsed.detection ?? {}) },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [permissions, setPermissions] = useState<PermissionState>(DEFAULT_PERMISSIONS);
  const [stats, setStatsState] = useState<VisionStats>(DEFAULT_STATS);
  const [savedTick, setSavedTick] = useState(0);
  const [tab, setTab] = useState<string>("dashboard");

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      /* storage unavailable — ignore */
    }
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((s) => ({ ...s, ...patch }));
  }, []);

  const setDetectionToggle = useCallback((key: keyof DetectionToggles, value: boolean) => {
    setSettings((s) => ({ ...s, detection: { ...s.detection, [key]: value } }));
  }, []);

  const setProfile = useCallback((profile: SensitivityProfile) => {
    setSettings((s) => {
      const sens = { low: 35, standard: 55, high: 75, pro: 90 }[profile];
      return { ...s, profile, sensitivity: sens };
    });
  }, []);

  const setPermission = useCallback((key: keyof PermissionState, value: PermissionStatus) => {
    setPermissions((p) => ({ ...p, [key]: value }));
  }, []);

  const setStats = useCallback((patch: Partial<VisionStats>) => {
    setStatsState((s) => ({ ...s, ...patch }));
  }, []);

  const saveSettings = useCallback(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      setSavedTick((t) => t + 1);
    } catch {
      /* ignore */
    }
  }, [settings]);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(DEFAULT_SETTINGS));
    } catch {
      /* ignore */
    }
    setSavedTick((t) => t + 1);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      settings,
      updateSettings,
      setDetectionToggle,
      setProfile,
      permissions,
      setPermission,
      stats,
      setStats,
      saveSettings,
      resetSettings,
      savedTick,
      tab,
      setTab,
    }),
    [
      settings,
      updateSettings,
      setDetectionToggle,
      setProfile,
      permissions,
      setPermission,
      stats,
      setStats,
      saveSettings,
      resetSettings,
      savedTick,
      tab,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
