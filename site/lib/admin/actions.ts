"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";
import { prisma } from "@/lib/prisma";
import type { AboutContentData, SiteContentData, CreativeShowcaseData } from "@/lib/content";
import type { ResumeContentData } from "@/lib/content";
import type { ActionResult, WorkFormData } from "@/lib/admin/types";
import { isSameJson } from "@/lib/admin/diff";
import { parseCreativeShowcaseForm } from "@/lib/admin/parse-creative-form";
import { parseWorkFormData } from "@/lib/admin/parse-work-form";
import { normalizeCreativeAspectRatio } from "@/lib/creative-aspect";
import { isVimeoSrc, parseVimeoUrl } from "@/lib/vimeo";

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function revalidateAll() {
  revalidateTag("cms", "max");
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/work");
  revalidatePath("/ai");
  revalidatePath("/about");
  revalidatePath("/resume");
}

export async function saveSiteContent(data: SiteContentData): Promise<ActionResult> {
  await requireAdmin();
  const existing = await prisma.contentBlock.findUnique({ where: { key: "site" } });
  if (existing && isSameJson(JSON.parse(existing.data), data)) {
    return { unchanged: true };
  }
  await prisma.contentBlock.upsert({
    where: { key: "site" },
    create: { key: "site", data: JSON.stringify(data) },
    update: { data: JSON.stringify(data) },
  });
  await revalidateAll();
  return { ok: true as const };
}

export async function saveAboutContent(data: AboutContentData): Promise<ActionResult> {
  await requireAdmin();
  const existing = await prisma.contentBlock.findUnique({ where: { key: "about" } });
  if (existing && isSameJson(JSON.parse(existing.data), data)) {
    return { unchanged: true };
  }
  await prisma.contentBlock.upsert({
    where: { key: "about" },
    create: { key: "about", data: JSON.stringify(data) },
    update: { data: JSON.stringify(data) },
  });
  await revalidateAll();
  return { ok: true as const };
}

export async function saveResumeContent(data: ResumeContentData): Promise<ActionResult> {
  await requireAdmin();
  const existing = await prisma.contentBlock.findUnique({ where: { key: "resume" } });
  if (existing && isSameJson(JSON.parse(existing.data), data)) {
    return { unchanged: true };
  }
  await prisma.contentBlock.upsert({
    where: { key: "resume" },
    create: { key: "resume", data: JSON.stringify(data) },
    update: { data: JSON.stringify(data) },
  });
  await revalidateAll();
  return { ok: true as const };
}

function normalizeCreativeShowcaseForSave(
  data: CreativeShowcaseData,
): CreativeShowcaseData {
  return {
    ...data,
    items: data.items.map((item) => {
      const vimeo = parseVimeoUrl(item.src);
      const previewSrc = item.previewSrc?.trim() || undefined;
      return {
        ...item,
        type: vimeo ? "video" : item.type,
        src: vimeo?.url ?? item.src,
        previewSrc:
          vimeo && previewSrc && !isVimeoSrc(previewSrc) ? previewSrc : undefined,
        mature: Boolean(item.mature),
        aspectRatio: normalizeCreativeAspectRatio(item.aspectRatio),
      };
    }),
  };
}

export async function saveCreativeShowcase(
  data: CreativeShowcaseData,
): Promise<ActionResult> {
  await requireAdmin();
  const payload = normalizeCreativeShowcaseForSave(data);
  const existing = await prisma.contentBlock.findUnique({ where: { key: "creative" } });
  if (existing && isSameJson(JSON.parse(existing.data), payload)) {
    return { unchanged: true };
  }
  await prisma.contentBlock.upsert({
    where: { key: "creative" },
    create: { key: "creative", data: JSON.stringify(payload) },
    update: { data: JSON.stringify(payload) },
  });
  await revalidateAll();
  return { ok: true as const };
}

async function readCreativeShowcaseRaw(): Promise<CreativeShowcaseData> {
  const { defaultCreativeShowcase } = await import(
    "@/lib/defaults/creative-showcase"
  );
  const existing = await prisma.contentBlock.findUnique({
    where: { key: "creative" },
  });
  if (!existing) return defaultCreativeShowcase;
  try {
    const parsed = JSON.parse(existing.data) as Partial<CreativeShowcaseData>;
    return {
      ...defaultCreativeShowcase,
      ...parsed,
      eyebrow:
        String(parsed.eyebrow ?? "").trim() || defaultCreativeShowcase.eyebrow,
      title: String(parsed.title ?? "").trim() || defaultCreativeShowcase.title,
      subtitle:
        parsed.subtitle == null
          ? defaultCreativeShowcase.subtitle
          : String(parsed.subtitle).trim(),
      items: Array.isArray(parsed.items)
        ? parsed.items.map((item) => {
            const vimeo = parseVimeoUrl(item.src);
            const previewSrc = item.previewSrc?.trim() || undefined;
            return {
              ...item,
              type: vimeo ? "video" : item.type,
              src: vimeo?.url ?? item.src,
              previewSrc:
                vimeo && previewSrc && !isVimeoSrc(previewSrc)
                  ? previewSrc
                  : undefined,
              mature: Boolean(item.mature),
              aspectRatio: normalizeCreativeAspectRatio(item.aspectRatio),
            };
          })
        : [],
    };
  } catch {
    return defaultCreativeShowcase;
  }
}

export async function saveCreativeShowcaseItems(
  items: CreativeShowcaseData["items"],
): Promise<ActionResult> {
  await requireAdmin();
  const current = await readCreativeShowcaseRaw();
  return saveCreativeShowcase({
    enabled: current.enabled,
    eyebrow: current.eyebrow,
    title: current.title,
    subtitle: current.subtitle,
    items,
  });
}

export async function saveWorkSectionTitle(
  title: string,
): Promise<ActionResult> {
  await requireAdmin();
  const trimmed = title.trim();
  if (!trimmed) return { error: "Section title is required" };
  const { getSiteContent } = await import("@/lib/content");
  const current = await getSiteContent();
  return saveSiteContent({ ...current, workSectionTitle: trimmed });
}

export async function saveCreativeShowcaseSection(input: {
  enabled: boolean;
  eyebrow: string;
  title: string;
  subtitle: string;
}): Promise<ActionResult> {
  await requireAdmin();
  const title = input.title.trim();
  if (!title) return { error: "Section title is required" };
  const current = await readCreativeShowcaseRaw();
  return saveCreativeShowcase({
    enabled: input.enabled,
    eyebrow: input.eyebrow.trim() || "Generative",
    title,
    subtitle: input.subtitle.trim(),
    items: current.items,
  });
}

export async function uploadCreativeItemMedia(
  formData: FormData,
): Promise<{ url: string; type: "image" | "video" } | { error: string }> {
  await requireAdmin();
  const itemId = String(formData.get("itemId") ?? "").trim();
  const file = formData.get("file");
  if (!itemId) return { error: "Missing item id" };
  if (!(file instanceof File) || file.size === 0) {
    return { error: "No file selected" };
  }
  try {
    const { saveCreativeMedia } = await import(
      "@/lib/admin/upload-creative-media"
    );
    return await saveCreativeMedia(file, itemId);
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Failed to upload media",
    };
  }
}

export async function uploadCreativeItemPoster(
  formData: FormData,
): Promise<{ url: string } | { error: string }> {
  await requireAdmin();
  const itemId = String(formData.get("itemId") ?? "").trim();
  const file = formData.get("file");
  if (!itemId) return { error: "Missing item id" };
  if (!(file instanceof File) || file.size === 0) {
    return { error: "No poster selected" };
  }
  try {
    const { saveCreativeImage } = await import(
      "@/lib/admin/upload-creative-media"
    );
    const url = await saveCreativeImage(file, `${itemId}-poster`);
    return { url };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Failed to upload poster",
    };
  }
}

export async function resolveCreativeVimeo(
  itemId: string,
  input: string,
): Promise<
  | {
      url: string;
      title: string;
      aspectRatio: CreativeShowcaseData["items"][number]["aspectRatio"];
      poster?: string;
    }
  | { error: string }
> {
  await requireAdmin();
  const id = itemId.trim();
  if (!id) return { error: "Missing item id" };

  try {
    const { resolveVimeoVideo } = await import("@/lib/admin/resolve-vimeo");
    const resolved = await resolveVimeoVideo(input);
    let poster: string | undefined;

    if (resolved.thumbnail) {
      const { saveCreativeImage } = await import(
        "@/lib/admin/upload-creative-media"
      );
      const ext = resolved.thumbnailMime.includes("png")
        ? "png"
        : resolved.thumbnailMime.includes("webp")
          ? "webp"
          : "jpg";
      const file = new File(
        [new Uint8Array(resolved.thumbnail)],
        `${id}-poster.${ext}`,
        { type: resolved.thumbnailMime },
      );
      poster = await saveCreativeImage(file, `${id}-poster`);
    }

    return {
      url: resolved.url,
      title: resolved.title,
      aspectRatio: resolved.aspectRatio,
      poster,
    };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Failed to load Vimeo video",
    };
  }
}

export async function generateCreativeItemPoster(
  itemId: string,
  videoUrl: string,
): Promise<{ url: string } | { error: string }> {
  await requireAdmin();
  const id = itemId.trim();
  if (!id) return { error: "Missing item id" };
  let host: string;
  try {
    host = new URL(videoUrl).hostname;
  } catch {
    return { error: "Invalid video URL" };
  }
  if (!host.endsWith(".public.blob.vercel-storage.com")) {
    return { error: "Posters can only be generated from uploaded videos" };
  }
  try {
    const [{ extractVideoPoster }, { saveCreativeImage }] = await Promise.all([
      import("@/lib/admin/video-poster"),
      import("@/lib/admin/upload-creative-media"),
    ]);
    const frame = await extractVideoPoster(videoUrl);
    const file = new File([new Uint8Array(frame)], `${id}-poster.jpg`, {
      type: "image/jpeg",
    });
    return { url: await saveCreativeImage(file, `${id}-poster`) };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Failed to generate poster",
    };
  }
}

export async function saveCreativeShowcaseFromForm(
  formData: FormData,
): Promise<ActionResult> {
  await requireAdmin();
  const parsed = await parseCreativeShowcaseForm(formData);
  if (parsed.error) return { error: parsed.error };
  if (!parsed.data) return { error: "Invalid form data" };
  return saveCreativeShowcase(parsed.data);
}

export async function saveWorkFromForm(
  formData: FormData,
  workId?: string,
): Promise<ActionResult | void> {
  const data = parseWorkFormData(formData, workId);
  const previewFile = formData.get("previewFile");
  const lightboxFile = formData.get("lightboxFile");
  const clearImage = formData.get("clearImage") === "1";
  const clearLightboxImage = formData.get("clearLightboxImage") === "1";

  if (previewFile instanceof File && previewFile.size > 0) {
    try {
      const { saveWorkPreviewImage } = await import(
        "@/lib/admin/upload-work-preview"
      );
      data.image = await saveWorkPreviewImage(previewFile, data.slug);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to upload image";
      return { error: message };
    }
  } else if (clearImage) {
    data.image = "";
  }

  if (lightboxFile instanceof File && lightboxFile.size > 0) {
    try {
      const { saveWorkPreviewImage } = await import(
        "@/lib/admin/upload-work-preview"
      );
      data.lightboxImage = await saveWorkPreviewImage(
        lightboxFile,
        data.slug,
        "lightbox",
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to upload lightbox image";
      return { error: message };
    }
  } else if (clearLightboxImage) {
    data.lightboxImage = "";
  }

  return saveWork(data);
}

export async function saveWork(data: WorkFormData): Promise<ActionResult | void> {
  await requireAdmin();

  const slug = slugify(data.slug || data.title);
  if (!slug) return { error: "Slug is required" };

  const needsCaseStudy = data.cardAction === "caseStudy";

  if (data.cardAction === "external" && !data.href.trim()) {
    return { error: "External URL is required for external cards" };
  }

  let sections: unknown = [];
  const sectionsRaw = data.sectionsJson.trim();
  if (sectionsRaw) {
    try {
      sections = JSON.parse(sectionsRaw);
    } catch {
      if (needsCaseStudy) {
        return { error: "Sections must be valid JSON" };
      }
      sections = [];
    }
  } else if (needsCaseStudy) {
    return { error: "Sections are required for case study cards" };
  }

  if (needsCaseStudy) {
    if (!data.role.trim()) return { error: "Role is required" };
    if (!data.reflection.trim()) return { error: "Reflection is required" };
  }

  const tags = data.tags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  const payload = {
    slug,
    title: data.title,
    subtitle: data.subtitle,
    tags: JSON.stringify(tags),
    year: data.year.trim(),
    color: data.color || "#FF453A",
    href: data.cardAction === "external" ? data.href || null : null,
    image: data.image || null,
    cardAction: data.cardAction,
    lightboxImage:
      data.cardAction === "lightbox" ? data.lightboxImage || null : null,
    role: data.role.trim(),
    externalUrl: data.externalUrl || null,
    diagram: data.diagram || null,
    reflection: data.reflection.trim(),
    sections: JSON.stringify(sections),
    published: data.published,
    sortOrder: 0,
  };

  if (data.id) {
    const existing = await prisma.work.findUnique({ where: { id: data.id } });
    if (!existing) return { error: "Work not found" };
    payload.sortOrder = existing.sortOrder;
    if (existing.slug !== slug) {
      const conflict = await prisma.work.findUnique({ where: { slug } });
      if (conflict) return { error: "Slug already in use" };
    }
    if (
      isSameJson(payload, {
        slug: existing.slug,
        title: existing.title,
        subtitle: existing.subtitle,
        tags: existing.tags,
        year: existing.year,
        color: existing.color,
        href: existing.href,
        image: existing.image,
        cardAction: existing.cardAction,
        lightboxImage: existing.lightboxImage,
        role: existing.role,
        externalUrl: existing.externalUrl,
        diagram: existing.diagram,
        reflection: existing.reflection,
        sections: existing.sections,
        published: existing.published,
        sortOrder: existing.sortOrder,
      })
    ) {
      return { unchanged: true };
    }
    await prisma.work.update({ where: { id: data.id }, data: payload });
  } else {
    const conflict = await prisma.work.findUnique({ where: { slug } });
    if (conflict) return { error: "Slug already in use" };
    const minOrder = await prisma.work.aggregate({ _min: { sortOrder: true } });
    payload.sortOrder = (minOrder._min.sortOrder ?? 1) - 1;
    await prisma.work.create({ data: payload });
  }

  await revalidateAll();
  revalidatePath(`/work/${slug}`);
  redirect("/admin/work");
}

export async function reorderWorks(orderedIds: string[]): Promise<ActionResult> {
  await requireAdmin();

  if (orderedIds.length === 0) {
    return { error: "No work items to reorder" };
  }

  const uniqueIds = [...new Set(orderedIds)];
  if (uniqueIds.length !== orderedIds.length) {
    return { error: "Duplicate work items in sort order" };
  }

  const existing = await prisma.work.findMany({
    where: { id: { in: orderedIds } },
    select: { id: true },
  });

  if (existing.length !== orderedIds.length) {
    return { error: "One or more work items were not found" };
  }

  await prisma.$transaction(async (tx) => {
    for (const [index, id] of orderedIds.entries()) {
      await tx.work.update({
        where: { id },
        data: { sortOrder: index },
      });
    }
  });

  await revalidateAll();
  return { ok: true as const };
}

export async function deleteWork(id: string) {
  await requireAdmin();
  await prisma.work.delete({ where: { id } });
  await revalidateAll();
  redirect("/admin/work");
}

export async function seedDatabaseAction() {
  await requireAdmin();
  const { execSync } = await import("child_process");
  execSync("npx tsx prisma/seed.ts", { cwd: process.cwd(), stdio: "inherit" });
  await revalidateAll();
  return { ok: true };
}
