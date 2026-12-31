/**
 * Safely parses a Loom or YouTube URL and returns an embeddable iframe URL.
 * Rejects any non-whitelisted hosts to prevent arbitrary iframe injection.
 */
export function getSafeVideoEmbedUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;

  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    // Loom: https://www.loom.com/share/<id> or https://www.loom.com/embed/<id>
    if (host === "loom.com") {
      const shareMatch = parsed.pathname.match(/^\/(?:share|embed)\/([a-zA-Z0-9_-]+)/);
      if (shareMatch?.[1]) {
        return `https://www.loom.com/embed/${shareMatch[1]}`;
      }
      return null;
    }

    // YouTube: https://www.youtube.com/watch?v=<id> or /embed/<id> or /shorts/<id>
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (parsed.pathname === "/watch") {
        const videoId = parsed.searchParams.get("v");
        if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
          return `https://www.youtube-nocookie.com/embed/${videoId}`;
        }
      }
      const embedMatch = parsed.pathname.match(/^\/(?:embed|shorts)\/([a-zA-Z0-9_-]{6,20})/);
      if (embedMatch?.[1]) {
        return `https://www.youtube-nocookie.com/embed/${embedMatch[1]}`;
      }
      return null;
    }

    // Short YouTube: https://youtu.be/<id>
    if (host === "youtu.be") {
      const shortMatch = parsed.pathname.match(/^\/([a-zA-Z0-9_-]{6,20})/);
      if (shortMatch?.[1]) {
        return `https://www.youtube-nocookie.com/embed/${shortMatch[1]}`;
      }
      return null;
    }

    return null;
  } catch {
    return null;
  }
}

export function isValidIntroVideoUrl(rawUrl?: string | null): boolean {
  if (!rawUrl || !rawUrl.trim()) return true;
  return getSafeVideoEmbedUrl(rawUrl) !== null;
}
