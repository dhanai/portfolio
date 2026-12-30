import type { DragEvent, MouseEvent } from "react";

export function preventCasualMediaSave(
  event: MouseEvent | DragEvent,
) {
  event.preventDefault();
}

/** Native player flags that hide the casual download / PiP affordances. */
export const casualVideoElementProps = {
  controlsList: "nodownload noplaybackrate noremoteplayback",
  disablePictureInPicture: true,
  disableRemotePlayback: true,
  onContextMenu: preventCasualMediaSave,
  onDragStart: preventCasualMediaSave,
} as const;

const ALLOWED_MEDIA_HOSTS = new Set([
  "localhost",
  "127.0.0.1",
  "dhanai.net",
  "www.dhanai.net",
]);

function hostnameOf(value: string | null) {
  if (!value) return null;
  try {
    return new URL(value).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

function isAllowedSiteHost(hostname: string | null) {
  if (!hostname) return false;
  if (ALLOWED_MEDIA_HOSTS.has(hostname)) return true;
  if (hostname.endsWith(".vercel.app")) return true;
  return false;
}

/**
 * Allow in-page video playback and deny casual open-in-tab / pasted URL fetches.
 * Determined clients can still spoof these headers.
 */
export function allowCasualMediaFetch(request: Request) {
  const dest = request.headers.get("sec-fetch-dest");
  const site = request.headers.get("sec-fetch-site");
  const refererHost = hostnameOf(request.headers.get("referer"));
  const originHost = hostnameOf(request.headers.get("origin"));

  if (dest === "document" || dest === "iframe") return false;

  if (
    site === "same-origin" &&
    (dest === "video" || dest === "audio" || dest === "empty" || dest == null)
  ) {
    return true;
  }

  if (isAllowedSiteHost(refererHost) || isAllowedSiteHost(originHost)) {
    return dest !== "document";
  }

  return false;
}

export function isAllowedCreativeMediaUrl(url: string) {
  if (url.startsWith("/") && !url.startsWith("//")) return true;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.endsWith(".public.blob.vercel-storage.com")
    );
  } catch {
    return false;
  }
}
