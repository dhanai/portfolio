import { ImageResponse } from "next/og";
import sharp from "sharp";
import { getCreativeShowcase, getSiteConfigFromCms } from "@/lib/content";
import {
  creativeAspectRatioValue,
  isLandscapeCreativeItem,
} from "@/lib/creative-aspect";
import type { CreativeShowcaseItem } from "@/lib/defaults/creative-showcase";

export const runtime = "nodejs";

const WIDTH = 1200;
const HEIGHT = 630;
const POSTER_H = 534;

function posterFrame(item: CreativeShowcaseItem) {
  const ratio = creativeAspectRatioValue(item);
  if (isLandscapeCreativeItem(item) || ratio === 1) {
    const maxW = 420;
    const maxH = 280;
    let width = maxW;
    let height = Math.round(width / ratio);
    if (height > maxH) {
      height = maxH;
      width = Math.round(height * ratio);
    }
    return { width, height };
  }
  return {
    width: Math.round(POSTER_H * ratio),
    height: POSTER_H,
  };
}

async function loadFont(weight: number) {
  const css = await (
    await fetch(
      `https://fonts.googleapis.com/css2?family=Inter:wght@${weight}`,
      { cache: "force-cache" },
    )
  ).text();
  const match = css.match(/src: url\((.+)\) format\('(opentype|truetype)'\)/);
  if (!match?.[1]) throw new Error("Failed to load font");
  return fetch(match[1]).then((res) => res.arrayBuffer());
}

/** Satori can't decode WebP, so re-encode as a JPEG data URI. */
async function toJpegDataUri(url: string, height: number) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Poster fetch failed: ${res.status}`);
  const jpeg = await sharp(Buffer.from(await res.arrayBuffer()))
    .resize({ height, withoutEnlargement: true })
    .jpeg({ quality: 82 })
    .toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
}

const CACHE_HEADERS = { "Cache-Control": "public, max-age=3600, s-maxage=86400" };
const TILE_GAP = 6;

type Showcase = Awaited<ReturnType<typeof getCreativeShowcase>>;

async function collectionImage(showcase: Showcase) {
  const posterItems = showcase.items
    .filter((entry) => !entry.hidden && entry.type === "video" && entry.poster)
    .slice(0, 3);
  if (posterItems.length === 0) return new Response("Not found", { status: 404 });

  const tileW = Math.floor(
    (WIDTH - TILE_GAP * (posterItems.length - 1)) / posterItems.length,
  );
  const [config, tiles, fontMedium, fontRegular] = await Promise.all([
    getSiteConfigFromCms(),
    Promise.all(
      posterItems.map((entry) => toJpegDataUri(entry.poster as string, HEIGHT * 2)),
    ),
    loadFont(500),
    loadFont(400),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "#030304",
          gap: TILE_GAP,
        }}
      >
        {tiles.map((src, index) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={index}
            src={src}
            alt=""
            width={tileW}
            height={HEIGHT}
            style={{
              width: tileW,
              height: HEIGHT,
              objectFit:
                posterItems[index] && isLandscapeCreativeItem(posterItems[index])
                  ? "contain"
                  : "cover",
              background: "#0a0a0a",
            }}
          />
        ))}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: WIDTH,
            height: HEIGHT,
            backgroundImage:
              "linear-gradient(180deg, rgba(3,3,4,0) 40%, rgba(3,3,4,0.7) 70%, rgba(3,3,4,0.95) 100%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 64,
            right: 64,
            bottom: 56,
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ width: 56, height: 3, background: "#FF453A" }} />
            <div
              style={{
                fontFamily: "Inter Medium",
                fontSize: 72,
                letterSpacing: "-0.03em",
                lineHeight: 1,
                color: "#f5f5f5",
              }}
            >
              {showcase.title}
            </div>
          </div>
          <div
            style={{
              fontFamily: "Inter Medium",
              fontSize: 28,
              color: "#e5e5e5",
              paddingBottom: 6,
            }}
          >
            {config.fullName}
          </div>
        </div>
      </div>
    ),
    {
      width: WIDTH,
      height: HEIGHT,
      headers: CACHE_HEADERS,
      fonts: [
        { name: "Inter Medium", data: fontMedium, weight: 500, style: "normal" },
        { name: "Inter Regular", data: fontRegular, weight: 400, style: "normal" },
      ],
    },
  );
}

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("v");
  const showcase = await getCreativeShowcase();
  if (!id) return collectionImage(showcase);
  const item = showcase.items.find((entry) => entry.id === id);
  const imageUrl = item?.poster ?? (item?.type === "image" ? item.src : undefined);
  if (!item || !imageUrl) {
    return new Response("Not found", { status: 404 });
  }

  const [config, poster, fontMedium, fontRegular] = await Promise.all([
    getSiteConfigFromCms(),
    toJpegDataUri(imageUrl, POSTER_H * 2),
    loadFont(500),
    loadFont(400),
  ]);
  const credits = (item.direction ?? item.caption ?? "").slice(0, 120);
  const frame = posterFrame(item);
  const textWidth = WIDTH - frame.width - 80 - 96;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "#030304",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={poster}
          alt=""
          width={WIDTH}
          height={HEIGHT}
          style={{
            position: "absolute",
            inset: 0,
            width: WIDTH,
            height: HEIGHT,
            objectFit: "contain",
            opacity: 0.32,
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(90deg, rgba(3,3,4,0.96) 0%, rgba(3,3,4,0.88) 48%, rgba(3,3,4,0.55) 100%)",
          }}
        />

        <div
          style={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: textWidth,
            padding: "72px 0 72px 80px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <div style={{ width: 56, height: 3, background: "#FF453A" }} />
            <div
              style={{
                fontFamily: "Inter Regular",
                fontSize: 20,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: "#a3a3a3",
              }}
            >
              {showcase.title}
            </div>
            <div
              style={{
                fontFamily: "Inter Medium",
                fontSize: 68,
                letterSpacing: "-0.03em",
                lineHeight: 1.05,
                color: "#f5f5f5",
              }}
            >
              {item.title}
            </div>
            {credits ? (
              <div
                style={{
                  fontFamily: "Inter Regular",
                  fontSize: 24,
                  lineHeight: 1.4,
                  color: "#a3a3a3",
                }}
              >
                {credits}
              </div>
            ) : null}
          </div>
          <div
            style={{
              fontFamily: "Inter Medium",
              fontSize: 26,
              color: "#e5e5e5",
            }}
          >
            {config.fullName}
          </div>
        </div>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={poster}
          alt=""
          width={frame.width}
          height={frame.height}
          style={{
            position: "absolute",
            right: 80,
            top: (HEIGHT - frame.height) / 2,
            width: frame.width,
            height: frame.height,
            objectFit: "contain",
            background: "#0a0a0a",
            borderRadius: 14,
            border: "1px solid rgba(255,255,255,0.14)",
          }}
        />
      </div>
    ),
    {
      width: WIDTH,
      height: HEIGHT,
      headers: CACHE_HEADERS,
      fonts: [
        { name: "Inter Medium", data: fontMedium, weight: 500, style: "normal" },
        { name: "Inter Regular", data: fontRegular, weight: 400, style: "normal" },
      ],
    },
  );
}
