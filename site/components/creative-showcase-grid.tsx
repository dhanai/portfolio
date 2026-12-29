"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FadeIn } from "@/components/project-card";
import { CreativeShowcaseCard } from "@/components/creative-showcase-card";
import { CreativeShowcaseLightbox } from "@/components/creative-showcase-lightbox";
import { groupCreativeShowcaseItems } from "@/lib/creative-aspect";
import type { CreativeShowcaseItem } from "@/lib/defaults/creative-showcase";

const PIECE_PARAM = "v";

function indexForPieceId(items: CreativeShowcaseItem[], id: string | null) {
  if (!id) return null;
  const index = items.findIndex((item) => item.id === id);
  return index >= 0 ? index : null;
}

function ShowcaseGroup({
  items,
  startIndex,
  pathname,
  onOpen,
  columnsClass,
}: {
  items: CreativeShowcaseItem[];
  startIndex: number;
  pathname: string;
  onOpen?: (index: number) => void;
  columnsClass: string;
}) {
  return (
    <div className={columnsClass} role="list">
      {items.map((item, index) => {
        const visualIndex = startIndex + index;
        return (
          <FadeIn key={item.id} delay={Math.min(visualIndex * 40, 240)}>
            <div role="listitem" id={`piece-${item.id}`}>
              <CreativeShowcaseCard
                item={item}
                className="w-full"
                href={
                  onOpen
                    ? `${pathname}?${PIECE_PARAM}=${encodeURIComponent(item.id)}`
                    : undefined
                }
                onOpen={onOpen ? () => onOpen(visualIndex) : undefined}
              />
            </div>
          </FadeIn>
        );
      })}
    </div>
  );
}

function CreativeShowcaseGallery({
  items,
  pathname,
  onOpen,
}: {
  items: CreativeShowcaseItem[];
  pathname: string;
  onOpen?: (index: number) => void;
}) {
  const grouped = useMemo(() => groupCreativeShowcaseItems(items), [items]);

  return (
    <div className="space-y-12" aria-label="Generative work gallery">
      {grouped.landscape.length > 0 ? (
        <section>
          {grouped.showHeadings ? (
            <p className="label-caps mb-4 text-muted">Landscape</p>
          ) : null}
          <ShowcaseGroup
            items={grouped.landscape}
            startIndex={0}
            pathname={pathname}
            onOpen={onOpen}
            columnsClass="grid grid-cols-1 items-start gap-3 sm:gap-4 md:grid-cols-2"
          />
        </section>
      ) : null}

      {grouped.vertical.length > 0 ? (
        <section>
          {grouped.showHeadings ? (
            <p className="label-caps mb-4 text-muted">Vertical</p>
          ) : null}
          <ShowcaseGroup
            items={grouped.vertical}
            startIndex={grouped.landscape.length}
            pathname={pathname}
            onOpen={onOpen}
            columnsClass="grid grid-cols-2 items-start gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4"
          />
        </section>
      ) : null}
    </div>
  );
}

function CreativeShowcaseGridInner({
  items,
}: {
  items: CreativeShowcaseItem[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const orderedItems = useMemo(
    () => groupCreativeShowcaseItems(items).ordered,
    [items],
  );
  const pieceId = searchParams.get(PIECE_PARAM);
  const urlIndex = indexForPieceId(orderedItems, pieceId);

  const [activeIndex, setActiveIndex] = useState<number | null>(urlIndex);

  useEffect(() => {
    setActiveIndex(urlIndex);
  }, [urlIndex]);

  const syncUrl = useCallback(
    (index: number | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (index === null) {
        params.delete(PIECE_PARAM);
      } else {
        const item = orderedItems[index];
        if (!item) return;
        params.set(PIECE_PARAM, item.id);
      }
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    },
    [orderedItems, pathname, router, searchParams],
  );

  const openAt = useCallback(
    (index: number) => {
      setActiveIndex(index);
      syncUrl(index);
    },
    [syncUrl],
  );

  const close = useCallback(() => {
    setActiveIndex(null);
    syncUrl(null);
  }, [syncUrl]);

  const changeIndex = useCallback(
    (index: number) => {
      setActiveIndex(index);
      syncUrl(index);
    },
    [syncUrl],
  );

  return (
    <>
      <CreativeShowcaseGallery
        items={items}
        pathname={pathname}
        onOpen={openAt}
      />

      {activeIndex !== null && (
        <CreativeShowcaseLightbox
          items={orderedItems}
          index={activeIndex}
          onClose={close}
          onChangeIndex={changeIndex}
          sharePath={pathname}
        />
      )}
    </>
  );
}

export function CreativeShowcaseGrid({
  items,
}: {
  items: CreativeShowcaseItem[];
}) {
  return (
    <Suspense
      fallback={<CreativeShowcaseGallery items={items} pathname="/ai" />}
    >
      <CreativeShowcaseGridInner items={items} />
    </Suspense>
  );
}
