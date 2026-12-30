"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  creativeAspectRatioCss,
  creativeAspectRatioValue,
  isLandscapeCreativeItem,
} from "@/lib/creative-aspect";
import { CreativeMatureChip } from "@/components/creative-mature-chip";
import {
  casualVideoElementProps,
  preventCasualMediaSave,
} from "@/lib/creative-download-guard";
import type { CreativeShowcaseItem } from "@/lib/defaults/creative-showcase";
import { isVimeoCreativeItem } from "@/lib/creative-media";
import { vimeoEmbedUrl } from "@/lib/vimeo";

export function CreativeShowcaseLightbox({
  items,
  index,
  onClose,
  onChangeIndex,
  sharePath = "/ai",
}: {
  items: CreativeShowcaseItem[];
  index: number;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
  /** Path used for copy-link (defaults to /ai). */
  sharePath?: string;
}) {
  const item = items[index];
  const titleId = useId();
  const videoRef = useRef<HTMLVideoElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [muted, setMuted] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousPadding = document.body.style.paddingRight;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbar > 0) {
      document.body.style.paddingRight = `${scrollbar}px`;
    }
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPadding;
    };
  }, []);

  useEffect(() => {
    setMuted(false);
    setCopied(false);
  }, [index]);

  useEffect(() => {
    if (!item || item.type !== "video" || isVimeoCreativeItem(item)) return;
    const video = videoRef.current;
    if (!video) return;

    video.muted = muted;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReduced) {
      video.pause();
      return;
    }

    void video.play().catch(() => {});
  }, [item, muted, index]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        onChangeIndex((index + 1) % items.length);
        return;
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        onChangeIndex((index - 1 + items.length) % items.length);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [index, items.length, onChangeIndex, onClose]);

  if (!item) return null;

  const hasPrevNext = items.length > 1;
  const landscape = isLandscapeCreativeItem(item);
  const ratio = creativeAspectRatioValue(item);
  const aspectCss = creativeAspectRatioCss(item);

  async function copyShareLink() {
    const url = `${window.location.origin}${sharePath}?v=${encodeURIComponent(item.id)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  }

  const vimeoSrc = isVimeoCreativeItem(item)
    ? vimeoEmbedUrl(item.src, { autoplay: true })
    : null;

  const media = (
    <>
      {vimeoSrc ? (
        <iframe
          key={item.id}
          src={vimeoSrc}
          className="h-full w-full"
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          title={item.alt || item.title || "Vimeo video"}
        />
      ) : item.type === "video" ? (
        <video
          key={item.id}
          ref={videoRef}
          className="h-full w-full object-contain"
          src={item.src}
          poster={item.poster}
          controls
          playsInline
          loop
          autoPlay
          muted={muted}
          preload="auto"
          aria-label={item.alt}
          {...casualVideoElementProps}
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.src}
          alt={item.alt}
          className="h-full w-full object-contain"
        />
      )}
    </>
  );

  const muteButton =
    item.type === "video" && !vimeoSrc ? (
      <button
        type="button"
        onClick={() => setMuted((value) => !value)}
        className="absolute bottom-3 left-3 border border-white/15 bg-black/70 px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-white transition-colors hover:border-white/40"
      >
        {muted ? "Unmute" : "Mute"}
      </button>
    ) : null;

  const details = (
    <div
      className={
        landscape
          ? "mx-auto min-w-0 w-full max-w-5xl px-5 pt-6 pb-[max(2rem,env(safe-area-inset-bottom))] lg:px-0 lg:pt-0 lg:pb-0"
          : "min-w-0 px-5 pt-6 pb-[max(2rem,env(safe-area-inset-bottom))] lg:max-w-md lg:px-0 lg:pt-0 lg:pb-0"
      }
    >
      <p className="label-caps text-[#737373]">
        {index + 1} / {items.length}
      </p>
      {item.mature ? <CreativeMatureChip className="mt-3" /> : null}
      <h2
        id={titleId}
        className={`${item.mature ? "mt-2" : "mt-3"} font-display text-2xl font-medium tracking-tight text-white md:text-3xl`}
      >
        {item.title || "Untitled"}
      </h2>
      {item.direction || item.caption ? (
        <p className="mt-4 text-sm leading-relaxed text-[#a3a3a3]">
          {item.direction || item.caption}
        </p>
      ) : null}

      {hasPrevNext && (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() =>
              onChangeIndex((index - 1 + items.length) % items.length)
            }
            className="border border-white/15 px-3 py-2 text-xs text-[#a3a3a3] transition-colors hover:border-white/40 hover:text-white"
            aria-label="Previous piece"
          >
            ← Prev
          </button>
          <button
            type="button"
            onClick={() => onChangeIndex((index + 1) % items.length)}
            className="border border-white/15 px-3 py-2 text-xs text-[#a3a3a3] transition-colors hover:border-white/40 hover:text-white"
            aria-label="Next piece"
          >
            Next →
          </button>
          <button
            type="button"
            onClick={() => void copyShareLink()}
            className="border border-white/15 px-3 py-2 text-xs text-[#a3a3a3] transition-colors hover:border-white/40 hover:text-white"
          >
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
      )}

      {!hasPrevNext && (
        <div className="mt-6">
          <button
            type="button"
            onClick={() => void copyShareLink()}
            className="border border-white/15 px-3 py-2 text-xs text-[#a3a3a3] transition-colors hover:border-white/40 hover:text-white"
          >
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
      )}

      <p className="mt-5 hidden text-[10px] uppercase tracking-wider text-[#525252] lg:block">
        Esc to close · arrows to browse
      </p>
    </div>
  );

  return (
    <div
      className="creative-media-protect fixed inset-0 z-[80] overflow-y-auto overscroll-contain bg-black lg:overflow-hidden"
      role="presentation"
      onContextMenu={preventCasualMediaSave}
      onDragStart={preventCasualMediaSave}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={
          landscape
            ? "relative flex min-h-full flex-col lg:mx-auto lg:h-dvh lg:max-w-6xl lg:justify-center lg:gap-8 lg:px-10 lg:py-12"
            : "relative flex min-h-full flex-col lg:mx-auto lg:h-dvh lg:max-w-6xl lg:min-h-0 lg:flex-row lg:items-center lg:gap-12 lg:px-10"
        }
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-20 flex h-11 w-11 items-center justify-center text-white/80 transition-colors hover:text-white lg:top-6 lg:right-6"
          aria-label="Close"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden
          >
            <path
              d="M4 4l8 8M12 4l-8 8"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>

        {landscape ? (
          <div className="relative mx-auto w-full max-w-5xl shrink-0 px-0 lg:px-0">
            <div
              className="relative mx-auto overflow-hidden bg-[#0a0a0a]"
              style={{
                aspectRatio: aspectCss,
                width: `min(100%, calc(min(68dvh, 760px) * ${ratio}))`,
                maxHeight: "min(68dvh, 760px)",
              }}
            >
              {media}
              {muteButton}
            </div>
          </div>
        ) : (
          <div className="relative w-full shrink-0 lg:w-auto">
            <div
              className="relative mx-auto overflow-hidden bg-[#0a0a0a] lg:mx-0"
              style={{
                aspectRatio: aspectCss,
                width: `min(100%, calc(min(88dvh, 860px) * ${ratio}))`,
                maxHeight: "min(88dvh, 860px)",
              }}
            >
              {media}
              {muteButton}
            </div>
          </div>
        )}

        {details}
      </div>
    </div>
  );
}
