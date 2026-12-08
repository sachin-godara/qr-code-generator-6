import React from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Film,
  Link2,
  Loader2,
  Redo2,
  Undo2,
} from "lucide-react";
import type { ToastIconName } from "@/store/useToastStore";

export interface StudioSvgProps {
  className?: string;
  active?: boolean;
}

/** Content: 3-finder QR matrix snapped to integer coordinates */
export function TabContentIcon({ className = "w-[18px] h-[18px]", active = false }: StudioSvgProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="3"
        y="3"
        width="5.5"
        height="5.5"
        rx="1.2"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.14 : 0}
      />
      <rect
        x="11.5"
        y="3"
        width="5.5"
        height="5.5"
        rx="1.2"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.14 : 0}
      />
      <rect
        x="3"
        y="11.5"
        width="5.5"
        height="5.5"
        rx="1.2"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.14 : 0}
      />
      <rect x="11.5" y="11.5" width="2.3" height="2.3" rx="0.6" fill="currentColor" stroke="none" />
      <path d="M16.5 11.8v4.7h-4.7" />
    </svg>
  );
}

/** Templates: Structured 3-pane bento preset layout */
export function TabTemplatesIcon({ className = "w-[18px] h-[18px]", active = false }: StudioSvgProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="3"
        y="3"
        width="6.2"
        height="14"
        rx="1.5"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.14 : 0}
      />
      <rect x="11.4" y="3" width="5.6" height="6" rx="1.4" />
      <rect x="11.4" y="11" width="5.6" height="6" rx="1.4" />
    </svg>
  );
}

/** Design: QR eye frame + styled dot module variants (circle, diamond, squircle) */
export function TabDesignIcon({ className = "w-[18px] h-[18px]", active = false }: StudioSvgProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="3"
        y="3"
        width="5.8"
        height="5.8"
        rx="1.5"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.14 : 0}
      />
      <rect x="5.1" y="5.1" width="1.6" height="1.6" rx="0.4" fill="currentColor" stroke="none" />
      <circle
        cx="14.1"
        cy="5.9"
        r="2.7"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.14 : 0}
      />
      <path d="M5.9 11.4 8.6 14.1 5.9 16.8 3.2 14.1Z" />
      <rect x="11.4" y="11.4" width="5.4" height="5.4" rx="1.4" />
    </svg>
  );
}

/** Logo: Outer QR frame with centered brand emblem card */
export function TabLogoIcon({ className = "w-[18px] h-[18px]", active = false }: StudioSvgProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2.8" y="2.8" width="14.4" height="14.4" rx="3" />
      <rect
        x="6.4"
        y="6.4"
        width="7.2"
        height="7.2"
        rx="1.8"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.14 : 0}
      />
      <path d="M10 8.3 11.7 10 10 11.7 8.3 10Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Frames: Outer poster border with QR box and bottom CTA pill bar */
export function TabFramesIcon({ className = "w-[18px] h-[18px]", active = false }: StudioSvgProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3.5" y="2.5" width="13" height="15" rx="2.4" />
      <rect
        x="6.4"
        y="5.1"
        width="7.2"
        height="6.2"
        rx="1.1"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.14 : 0}
      />
      <rect x="6.2" y="13.4" width="7.6" height="2" rx="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Effects: Overlapping color-blend & kinetic motion circles (no generic sparkles) */
export function TabEffectsIcon({ className = "w-[18px] h-[18px]", active = false }: StudioSvgProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle
        cx="8.2"
        cy="11.6"
        r="4.6"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.12 : 0}
      />
      <circle cx="11.8" cy="8.4" r="4.6" />
    </svg>
  );
}

/** Advanced: Spacious 2-track precision faders */
export function TabAdvancedIcon({ className = "w-[18px] h-[18px]", active = false }: StudioSvgProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3.2 6.5h6.1M13.7 6.5h3.1" />
      <circle
        cx="11.5"
        cy="6.5"
        r="2.1"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.18 : 0}
      />
      <path d="M3.2 13.5h2.6M10.2 13.5h6.6" />
      <circle
        cx="8"
        cy="13.5"
        r="2.1"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.18 : 0}
      />
    </svg>
  );
}

/** Download: Downward vector arrow into clean tray */
export function TabDownloadIcon({ className = "w-[18px] h-[18px]", active = false }: StudioSvgProps) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M10 3.2v9.2" />
      <path d="m6.5 9.2 3.5 3.5 3.5-3.5" />
      <path
        d="M3.5 13.6v1.6a1.8 1.8 0 0 0 1.8 1.8h9.4a1.8 1.8 0 0 0 1.8-1.8v-1.6"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.1 : 0}
      />
    </svg>
  );
}

/** Header Scan Reticle: 4 rounded corner brackets + center scan beam (distinct from Frames) */
export function ScanReticleIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3.5 7V5.3A1.8 1.8 0 0 1 5.3 3.5H7" />
      <path d="M13 3.5h1.7a1.8 1.8 0 0 1 1.8 1.8V7" />
      <path d="M16.5 13v1.7a1.8 1.8 0 0 1-1.8 1.8H13" />
      <path d="M7 16.5H5.3a1.8 1.8 0 0 1-1.8-1.8V13" />
      <path d="M5.5 10h9" />
    </svg>
  );
}

/** Mobile Drawer: Guide book icon */
export function BookGuideIcon({ className = "w-[18px] h-[18px]" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M10 5.2v11.6" />
      <path d="M3 4.5a1.5 1.5 0 0 1 1.5-1.5H7a3 3 0 0 1 3 2.2A3 3 0 0 1 13 3h2.5A1.5 1.5 0 0 1 17 4.5v10.2a1.5 1.5 0 0 1-1.5 1.5H13a3 3 0 0 0-3 1.3 3 3 0 0 0-3-1.3H4.5A1.5 1.5 0 0 1 3 14.7V4.5Z" />
    </svg>
  );
}

/** Mobile Drawer: Journal/Blog page icon (replaces rss_feed) */
export function JournalIcon({ className = "w-[18px] h-[18px]" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="3.5" y="2.8" width="13" height="14.4" rx="2" />
      <path d="M6.8 6.8h6.4M6.8 10h6.4M6.8 13.2h4" />
    </svg>
  );
}

export function MenuIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3.5 5.8h13M3.5 10h13M3.5 14.2h13" />
    </svg>
  );
}

export function CloseIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 5l10 10M15 5 5 15" />
    </svg>
  );
}

export function ToastIcon({ name, className = "w-[18px] h-[18px] shrink-0" }: { name: ToastIconName; className?: string }) {
  switch (name) {
    case "gif":
      return <Film className={className} strokeWidth={1.75} aria-hidden="true" />;
    case "done":
    case "verified":
      return <CheckCircle2 className={className} strokeWidth={1.75} aria-hidden="true" />;
    case "loading":
      return <Loader2 className={`${className} animate-spin`} strokeWidth={1.75} aria-hidden="true" />;
    case "error":
      return <AlertCircle className={className} strokeWidth={1.75} aria-hidden="true" />;
    case "warning":
      return <AlertTriangle className={className} strokeWidth={1.75} aria-hidden="true" />;
    case "copy":
      return <Copy className={className} strokeWidth={1.75} aria-hidden="true" />;
    case "template":
      return <TabTemplatesIcon className={className} active />;
    case "link":
      return <Link2 className={className} strokeWidth={1.75} aria-hidden="true" />;
    case "undo":
      return <Undo2 className={className} strokeWidth={1.75} aria-hidden="true" />;
    case "redo":
      return <Redo2 className={className} strokeWidth={1.75} aria-hidden="true" />;
  }
}
