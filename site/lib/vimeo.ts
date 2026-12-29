export type VimeoRef = {
  id: string;
  hash?: string;
  url: string;
};

function hostnameOf(url: URL) {
  return url.hostname.replace(/^www\./, "").toLowerCase();
}

function canonicalVimeoUrl(id: string, hash?: string) {
  return hash ? `https://vimeo.com/${id}/${hash}` : `https://vimeo.com/${id}`;
}

/** Parse a Vimeo page, player, or bare numeric ID into a canonical URL. */
export function parseVimeoUrl(input: string): VimeoRef | null {
  const raw = input.trim();
  if (!raw) return null;

  if (/^\d+$/.test(raw)) {
    return { id: raw, url: canonicalVimeoUrl(raw) };
  }

  let parsed: URL;
  try {
    parsed = new URL(raw.includes("://") ? raw : `https://${raw}`);
  } catch {
    return null;
  }

  const host = hostnameOf(parsed);
  if (host !== "vimeo.com" && host !== "player.vimeo.com") return null;

  const parts = parsed.pathname.split("/").filter(Boolean);
  let id: string | undefined;
  let hash: string | undefined;

  if (host === "player.vimeo.com") {
    const videoIndex = parts.indexOf("video");
    if (videoIndex >= 0) id = parts[videoIndex + 1];
  } else {
    const videosIndex = parts.indexOf("videos");
    if (videosIndex >= 0) {
      id = parts[videosIndex + 1];
    } else {
      const numeric = parts.find((part) => /^\d+$/.test(part));
      if (numeric) {
        id = numeric;
        const next = parts[parts.indexOf(numeric) + 1];
        if (next && /^[a-zA-Z0-9]+$/.test(next)) hash = next;
      }
    }
  }

  if (!id || !/^\d+$/.test(id)) return null;
  hash = hash || parsed.searchParams.get("h") || undefined;
  if (hash && !/^[a-zA-Z0-9]+$/.test(hash)) hash = undefined;

  return { id, hash, url: canonicalVimeoUrl(id, hash) };
}

export function isVimeoSrc(src: string | undefined | null): boolean {
  return Boolean(src && parseVimeoUrl(src));
}

export function vimeoEmbedUrl(
  src: string,
  options?: { autoplay?: boolean },
): string | null {
  const parsed = parseVimeoUrl(src);
  if (!parsed) return null;

  const params = new URLSearchParams({
    title: "0",
    byline: "0",
    portrait: "0",
    dnt: "1",
    playsinline: "1",
  });
  if (parsed.hash) params.set("h", parsed.hash);
  if (options?.autoplay) params.set("autoplay", "1");

  return `https://player.vimeo.com/video/${parsed.id}?${params.toString()}`;
}

export function largerVimeoThumbnail(url: string) {
  return url
    .replace(/-d_\d+x\d+/g, "-d_1280x720")
    .replace(/_\d+x\d+(?=\?|$)/g, "_1280x720");
}
