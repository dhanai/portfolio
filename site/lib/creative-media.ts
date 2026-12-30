import type {
  CreativeShowcaseData,
  CreativeShowcaseItem,
} from "@/lib/defaults/creative-showcase";
import { isVimeoSrc } from "@/lib/vimeo";

export function isVimeoCreativeItem(
  item: Pick<CreativeShowcaseItem, "src" | "type">,
) {
  return item.type === "video" && isVimeoSrc(item.src);
}

/** Local file used for card hover. Vimeo pieces only preview if a clip is set. */
export function creativeHoverVideoSrc(
  item: Pick<CreativeShowcaseItem, "src" | "type" | "previewSrc">,
) {
  if (item.type !== "video") return null;
  if (isVimeoSrc(item.src)) return item.previewSrc?.trim() || null;
  return item.src || null;
}

export function creativeCardImageSrc(
  item: Pick<CreativeShowcaseItem, "src" | "type" | "poster">,
) {
  if (item.type === "video") return item.poster || null;
  return item.src || null;
}

export function publicCreativeMediaPath(id: string, preview = false) {
  const path = `/api/creative/media/${encodeURIComponent(id)}`;
  return preview ? `${path}?preview=1` : path;
}

/** Swap self-hosted video files for same-origin playback URLs on public pages. */
export function withPublicCreativeMedia(
  data: CreativeShowcaseData,
): CreativeShowcaseData {
  return {
    ...data,
    items: data.items.map((item) => {
      if (item.type !== "video") return item;
      if (isVimeoSrc(item.src)) {
        return {
          ...item,
          previewSrc: item.previewSrc
            ? publicCreativeMediaPath(item.id, true)
            : undefined,
        };
      }
      return {
        ...item,
        src: publicCreativeMediaPath(item.id),
      };
    }),
  };
}
