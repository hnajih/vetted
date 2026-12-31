import { CheckCircle2, ExternalLink, ShieldCheck } from "lucide-react";
import type { Platform } from "@prisma/client";
import { cn } from "@/lib/utils";

const PLATFORM_LABELS: Record<Platform, string> = {
  UPWORK: "Upwork Verified",
  FIVERR: "Fiverr Verified",
  OTHER: "Platform Verified",
};

const PLATFORM_SHORT_LABELS: Record<Platform, string> = {
  UPWORK: "Upwork",
  FIVERR: "Fiverr",
  OTHER: "External",
};

export function VerifiedPlatformBadge({
  platform,
  profileUrl,
  compact = false,
}: {
  platform: Platform;
  profileUrl?: string;
  compact?: boolean;
}) {
  const label = compact
    ? PLATFORM_SHORT_LABELS[platform]
    : PLATFORM_LABELS[platform];

  const classes = cn(
    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
    platform === "UPWORK"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
      : platform === "FIVERR"
        ? "border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-300"
        : "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300",
    profileUrl && "hover:opacity-80"
  );

  if (profileUrl) {
    return (
      <a
        href={profileUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={classes}
        title={`View verified ${PLATFORM_SHORT_LABELS[platform]} profile`}
      >
        <CheckCircle2 className="size-3.5 shrink-0" />
        <span>{label}</span>
        <ExternalLink className="size-3 shrink-0 opacity-70" />
      </a>
    );
  }

  return (
    <span className={classes}>
      <CheckCircle2 className="size-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export function VerifiedProjectBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300",
        className
      )}
    >
      <ShieldCheck className="size-3.5 shrink-0" />
      <span>Verified Project</span>
    </span>
  );
}
