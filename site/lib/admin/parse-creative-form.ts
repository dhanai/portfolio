import type { CreativeShowcaseData } from "@/lib/defaults/creative-showcase";
import { normalizeCreativeAspectRatio } from "@/lib/creative-aspect";
import { isVimeoSrc, parseVimeoUrl } from "@/lib/vimeo";

function newId() {
  return `creative-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export async function parseCreativeShowcaseForm(
  formData: FormData,
): Promise<{ data?: CreativeShowcaseData; error?: string }> {
  const enabled = formData.get("enabled") === "on";
  const title = String(formData.get("title") ?? "").trim();
  const subtitle = String(formData.get("subtitle") ?? "").trim();
  const itemCount = Number(formData.get("itemCount") ?? 0);

  if (!title) {
    return { error: "Section title is required" };
  }

  const items: CreativeShowcaseData["items"] = [];

  for (let i = 0; i < itemCount; i++) {
    const prefix = `item_${i}_`;
    const id = String(formData.get(`${prefix}id`) ?? "").trim() || newId();
    let type = String(formData.get(`${prefix}type`) ?? "image") as
      | "image"
      | "video";
    const itemTitle = String(formData.get(`${prefix}title`) ?? "").trim();
    const direction = String(formData.get(`${prefix}direction`) ?? "").trim();
    const hidden = formData.get(`${prefix}hidden`) === "1";
    const mature = formData.get(`${prefix}mature`) === "1";
    const aspectRatio = normalizeCreativeAspectRatio(
      formData.get(`${prefix}aspectRatio`),
    );
    let src = String(formData.get(`${prefix}src`) ?? "").trim();
    let poster = String(formData.get(`${prefix}poster`) ?? "").trim() || undefined;
    let previewSrc =
      String(formData.get(`${prefix}previewSrc`) ?? "").trim() || undefined;
    const vimeo = parseVimeoUrl(src);
    if (vimeo) {
      src = vimeo.url;
      type = "video";
    }

    const mediaFile = formData.get(`${prefix}media`);
    const hasMediaFile = mediaFile instanceof File && mediaFile.size > 0;

    if (mediaFile instanceof File && mediaFile.size > 0) {
      try {
        const { saveCreativeMedia } = await import(
          "@/lib/admin/upload-creative-media"
        );
        const uploaded = await saveCreativeMedia(mediaFile, id);
        src = uploaded.url;
        type = uploaded.type;
        previewSrc = undefined;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to upload media";
        return { error: `Item ${i + 1}: ${message}` };
      }
    }

    const posterFile = formData.get(`${prefix}posterFile`);
    if (posterFile instanceof File && posterFile.size > 0) {
      try {
        const { saveCreativeImage } = await import(
          "@/lib/admin/upload-creative-media"
        );
        poster = await saveCreativeImage(posterFile, `${id}-poster`);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to upload poster";
        return { error: `Item ${i + 1} poster: ${message}` };
      }
    }

    if (!itemTitle && !src && !hasMediaFile) {
      continue;
    }

    if (!itemTitle) {
      return { error: `Piece ${i + 1}: title is required` };
    }

    if (!src && !hasMediaFile) {
      return { error: `"${itemTitle}": add media or keep the existing upload` };
    }

    items.push({
      id,
      type,
      src,
      poster,
      previewSrc:
        parseVimeoUrl(src) && previewSrc && !isVimeoSrc(previewSrc)
          ? previewSrc
          : undefined,
      title: itemTitle,
      direction: direction || undefined,
      alt: itemTitle,
      aspectRatio,
      ...(hidden ? { hidden: true } : {}),
      ...(mature ? { mature: true } : {}),
    });
  }

  return {
    data: {
      enabled,
      eyebrow:
        String(formData.get("eyebrow") ?? "").trim() ||
        "Generative",
      title,
      subtitle,
      items,
    },
  };
}
