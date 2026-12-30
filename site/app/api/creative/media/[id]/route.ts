import { NextResponse } from "next/server";
import { getCreativeShowcase } from "@/lib/content";
import {
  allowCasualMediaFetch,
  isAllowedCreativeMediaUrl,
} from "@/lib/creative-download-guard";
import { isVimeoSrc } from "@/lib/vimeo";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  if (!allowCasualMediaFetch(request)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const { id } = await context.params;
  const preview = new URL(request.url).searchParams.get("preview") === "1";
  const showcase = await getCreativeShowcase();
  const item = showcase.items.find((entry) => entry.id === id);

  if (!item || item.type !== "video") {
    return new NextResponse("Not found", { status: 404 });
  }

  const target = preview ? item.previewSrc?.trim() : item.src;
  if (!target || isVimeoSrc(target) || !isAllowedCreativeMediaUrl(target)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const location = target.startsWith("/")
    ? new URL(target, request.url).toString()
    : target;

  return NextResponse.redirect(location, {
    status: 302,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}
