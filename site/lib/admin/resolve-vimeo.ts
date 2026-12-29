import { closestCreativeAspectRatio } from "@/lib/creative-aspect";
import type { CreativeAspectRatio } from "@/lib/defaults/creative-showcase";
import { largerVimeoThumbnail, parseVimeoUrl } from "@/lib/vimeo";

type VimeoOEmbed = {
  title?: string;
  width?: number;
  height?: number;
  thumbnail_url?: string;
  video_id?: number;
};

export type ResolvedVimeoVideo = {
  url: string;
  title: string;
  aspectRatio: CreativeAspectRatio;
  thumbnail: Buffer | null;
  thumbnailMime: string;
};

async function fetchThumbnail(url: string): Promise<{
  buffer: Buffer;
  mime: string;
} | null> {
  const candidates = [largerVimeoThumbnail(url), url];
  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate);
      if (!res.ok) continue;
      const mime = res.headers.get("content-type")?.split(";")[0] || "image/jpeg";
      if (!mime.startsWith("image/")) continue;
      const safeMime =
        mime === "image/png" || mime === "image/webp" || mime === "image/gif"
          ? mime
          : "image/jpeg";
      return { buffer: Buffer.from(await res.arrayBuffer()), mime: safeMime };
    } catch {
      /* try the next size */
    }
  }
  return null;
}

export async function resolveVimeoVideo(
  input: string,
): Promise<ResolvedVimeoVideo> {
  const parsed = parseVimeoUrl(input);
  if (!parsed) {
    throw new Error("Paste a Vimeo URL or video ID");
  }

  const oembedUrl = `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(parsed.url)}&maxwidth=1280`;
  const res = await fetch(oembedUrl, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(
      "Could not load that Vimeo video. Check the URL and that embedding is allowed.",
    );
  }

  const data = (await res.json()) as VimeoOEmbed;
  const width = Number(data.width);
  const height = Number(data.height);
  const thumbnail = data.thumbnail_url
    ? await fetchThumbnail(data.thumbnail_url)
    : null;

  return {
    url: parsed.url,
    title: String(data.title ?? "").trim(),
    aspectRatio: closestCreativeAspectRatio(width, height),
    thumbnail: thumbnail?.buffer ?? null,
    thumbnailMime: thumbnail?.mime ?? "image/jpeg",
  };
}
