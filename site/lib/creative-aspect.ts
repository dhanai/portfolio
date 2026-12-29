import {
  CREATIVE_ASPECT_RATIOS,
  DEFAULT_CREATIVE_ASPECT_RATIO,
  type CreativeAspectRatio,
  type CreativeShowcaseItem,
} from "@/lib/defaults/creative-showcase";

const RATIO_VALUES: Record<CreativeAspectRatio, number> = {
  "9:16": 9 / 16,
  "4:5": 4 / 5,
  "1:1": 1,
  "4:3": 4 / 3,
  "16:9": 16 / 9,
  "21:9": 21 / 9,
  "2.39:1": 2.39,
};

const RATIO_LABELS: Record<CreativeAspectRatio, string> = {
  "9:16": "9:16 portrait",
  "4:5": "4:5 portrait",
  "1:1": "1:1 square",
  "4:3": "4:3 landscape",
  "16:9": "16:9 landscape",
  "21:9": "21:9 widescreen",
  "2.39:1": "2.39:1 cinematic",
};

export function isCreativeAspectRatio(
  value: unknown,
): value is CreativeAspectRatio {
  return (
    typeof value === "string" &&
    (CREATIVE_ASPECT_RATIOS as readonly string[]).includes(value)
  );
}

export function normalizeCreativeAspectRatio(
  value: unknown,
): CreativeAspectRatio {
  if (isCreativeAspectRatio(value)) return value;
  if (typeof value === "string") {
    const compact = value.trim().replace(/\s+/g, "").replace("/", ":");
    if (isCreativeAspectRatio(compact)) return compact;
  }
  return DEFAULT_CREATIVE_ASPECT_RATIO;
}

export function creativeAspectRatio(
  item: Pick<CreativeShowcaseItem, "aspectRatio"> | CreativeAspectRatio | undefined,
): CreativeAspectRatio {
  if (typeof item === "string" || item == null) {
    return normalizeCreativeAspectRatio(item);
  }
  return normalizeCreativeAspectRatio(item.aspectRatio);
}

export function creativeAspectRatioValue(
  item: Pick<CreativeShowcaseItem, "aspectRatio"> | CreativeAspectRatio | undefined,
): number {
  return RATIO_VALUES[creativeAspectRatio(item)];
}

export function creativeAspectRatioCss(
  item: Pick<CreativeShowcaseItem, "aspectRatio"> | CreativeAspectRatio | undefined,
): string {
  const ratio = creativeAspectRatio(item);
  if (ratio === "2.39:1") return "2.39 / 1";
  const [width, height] = ratio.split(":");
  return `${width} / ${height}`;
}

export function creativeAspectRatioLabel(ratio: CreativeAspectRatio): string {
  return RATIO_LABELS[ratio];
}

export function isLandscapeCreativeItem(
  item: Pick<CreativeShowcaseItem, "aspectRatio">,
): boolean {
  return creativeAspectRatioValue(item) > 1;
}

export function closestCreativeAspectRatio(
  width: number,
  height: number,
): CreativeAspectRatio {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return DEFAULT_CREATIVE_ASPECT_RATIO;
  }
  const value = width / height;
  let best: CreativeAspectRatio = DEFAULT_CREATIVE_ASPECT_RATIO;
  let bestDiff = Number.POSITIVE_INFINITY;
  for (const ratio of CREATIVE_ASPECT_RATIOS) {
    const diff = Math.abs(Math.log(value / RATIO_VALUES[ratio]));
    if (diff < bestDiff) {
      best = ratio;
      bestDiff = diff;
    }
  }
  return best;
}

export function groupCreativeShowcaseItems(items: CreativeShowcaseItem[]) {
  const landscape: CreativeShowcaseItem[] = [];
  const vertical: CreativeShowcaseItem[] = [];
  for (const item of items) {
    if (isLandscapeCreativeItem(item)) landscape.push(item);
    else vertical.push(item);
  }
  return {
    landscape,
    vertical,
    ordered: [...landscape, ...vertical],
    showHeadings: landscape.length > 0 && vertical.length > 0,
  };
}
