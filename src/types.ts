// src/types.ts — shared types for RTX FF PNAYEL

export type PermissionStatus = "unknown" | "prompt" | "granted" | "denied";

export interface PermissionState {
  camera: PermissionStatus;
  microphone: PermissionStatus;
  notifications: PermissionStatus;
  overlay: PermissionStatus; // SYSTEM_ALERT_WINDOW equivalent (floating bubble)
  service: PermissionStatus; // FOREGROUND_SERVICE equivalent (vision service)
  mediaImages: PermissionStatus; // READ_MEDIA_IMAGES equivalent
  mediaVideo: PermissionStatus; // READ_MEDIA_VIDEO equivalent
}

export type SensitivityProfile = "low" | "standard" | "high" | "pro";
export type HudLayout = "compact" | "full";
export type GameProfile = "balanced" | "performance" | "battery";
export type TabId = "dashboard" | "vision" | "pose" | "permissions" | "settings";

export interface DetectionToggles {
  head: boolean;
  body: boolean;
  tracking: boolean;
  team: boolean;
  hud: boolean;
}

export interface AppSettings {
  sensitivity: number; // 0..100 — higher = more sensitive (lower score threshold)
  profile: SensitivityProfile;
  hudLayout: HudLayout;
  hudOpacity: number; // 0..100
  bubbleSize: number; // px
  bubbleOpacity: number; // 0..100
  bubbleVisible: boolean;
  serviceRunning: boolean;
  gameProfile: GameProfile;
  detection: DetectionToggles;
}

export interface DetectionRecord {
  id: number;
  time: string;
  cls: string;
  score: number;
  trackId: number | null;
  warning: boolean;
  team: string | null;
}

export interface VisionStats {
  fps: number;
  detections: number;
  tracks: number;
  avgScore: number;
  warnings: number;
  model: "idle" | "loading" | "ready" | "error";
  running: boolean;
}

export const PROFILE_SENSITIVITY: Record<SensitivityProfile, number> = {
  low: 35,
  standard: 55,
  high: 75,
  pro: 90,
};

/** Convert sensitivity (0..100) into a model score threshold (0.9 .. 0.2). */
export function sensitivityToThreshold(sensitivity: number): number {
  const t = 0.9 - (Math.max(0, Math.min(100, sensitivity)) / 100) * 0.7;
  return Math.round(t * 100) / 100;
}
