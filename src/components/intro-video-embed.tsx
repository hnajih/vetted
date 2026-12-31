"use client";

import * as React from "react";
import { ExternalLink, PlayCircle } from "lucide-react";
import { cn } from "@/lib/utils";

function getVideoProviderLabel(url?: string | null): string | null {
  if (!url) return null;
  try {
    const host = new URL(url.trim()).hostname.replace(/^www\./, "").toLowerCase();
    if (host === "loom.com") return "Loom";
    if (
      host === "youtube.com" ||
      host === "youtube-nocookie.com" ||
      host === "youtu.be"
    ) {
      return "YouTube";
    }
  } catch {
    return null;
  }
  return null;
}

export function IntroVideoEmbed({
  embedUrl,
  sourceUrl,
  title,
  className,
}: {
  embedUrl: string;
  sourceUrl?: string | null;
  title: string;
  className?: string;
}) {
  const [loaded, setLoaded] = React.useState(false);
  const provider = getVideoProviderLabel(sourceUrl || embedUrl);

  return (
    <div className={cn("w-full max-w-2xl space-y-2", className)}>
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border/80 bg-muted/40 shadow-2xs">
        {!loaded && (
          <div
            aria-hidden="true"
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-muted via-muted/60 to-muted/30 text-muted-foreground animate-pulse"
          >
            <span className="flex size-12 items-center justify-center rounded-full border border-border/70 bg-background/80 shadow-xs">
              <PlayCircle className="size-6 text-foreground/70" />
            </span>
            <span className="text-xs font-medium">Loading intro video…</span>
          </div>
        )}

        <iframe
          src={embedUrl}
          title={title}
          onLoad={() => setLoaded(true)}
          className={cn(
            "absolute inset-0 h-full w-full border-0 transition-opacity duration-300",
            loaded ? "opacity-100" : "opacity-0"
          )}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>

      {sourceUrl && (
        <div className="flex items-center justify-end">
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <span>Watch on {provider || "original site"}</span>
            <ExternalLink className="size-3" />
          </a>
        </div>
      )}
    </div>
  );
}
