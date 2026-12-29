import { closestCreativeAspectRatio } from "@/lib/creative-aspect";
import type { CreativeAspectRatio } from "@/lib/defaults/creative-showcase";

function readImageSize(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
    };
    image.onerror = () => reject(new Error("Could not read image dimensions"));
    image.src = src;
  });
}

function readVideoSize(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    const cleanup = () => {
      video.removeAttribute("src");
      video.load();
    };
    video.onloadedmetadata = () => {
      const width = video.videoWidth;
      const height = video.videoHeight;
      cleanup();
      if (width > 0 && height > 0) resolve({ width, height });
      else reject(new Error("Could not read video dimensions"));
    };
    video.onerror = () => {
      cleanup();
      reject(new Error("Could not read video dimensions"));
    };
    video.src = src;
  });
}

export async function detectCreativeAspectRatioFromFile(
  file: File,
): Promise<CreativeAspectRatio | null> {
  const src = URL.createObjectURL(file);
  try {
    const size = file.type.startsWith("video/")
      ? await readVideoSize(src)
      : await readImageSize(src);
    return closestCreativeAspectRatio(size.width, size.height);
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(src);
  }
}
