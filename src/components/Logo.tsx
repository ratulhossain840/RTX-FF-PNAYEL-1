// src/components/Logo.tsx — premium RTX gaming logo (SVG, neon glow)
import { cn } from "@/utils/cn";

export default function Logo({ size = 44, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={cn("animate-pulse-glow rounded-xl", className)}
      aria-label="RTX FF PNAYEL logo"
    >
      <defs>
        <linearGradient id="rtxGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#00e5ff" />
          <stop offset="55%" stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
        <linearGradient id="rtxGrad2" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e040fb" />
          <stop offset="100%" stopColor="#00e5ff" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="14" fill="#05050f" stroke="url(#rtxGrad)" strokeWidth="2.5" />
      <polygon points="32,10 50,20 50,42 32,54 14,42 14,20" fill="none" stroke="url(#rtxGrad2)" strokeWidth="1.6" opacity="0.9" />
      <text
        x="32"
        y="40"
        textAnchor="middle"
        fontFamily="Orbitron, sans-serif"
        fontWeight="900"
        fontSize="17"
        fill="url(#rtxGrad)"
        style={{ filter: "drop-shadow(0 0 6px rgba(0,229,255,0.9))" }}
      >
        RTX
      </text>
      <circle cx="32" cy="47" r="2" fill="#e040fb" />
    </svg>
  );
}
