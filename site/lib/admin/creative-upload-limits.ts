/** Self-hosted creative videos. Vercel Blob accepts much larger files; this keeps playback and poster grabs workable. */
export const MAX_CREATIVE_VIDEO_BYTES = 1024 * 1024 * 1024;
export const MAX_CREATIVE_VIDEO_LABEL = "1GB";

export function creativeVideoTooLargeMessage() {
  return `Video must be under ${MAX_CREATIVE_VIDEO_LABEL}`;
}
