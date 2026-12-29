import type { CreativeShowcaseItem } from "@/lib/defaults/creative-showcase";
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
