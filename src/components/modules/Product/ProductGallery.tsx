/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { useLenis } from "lenis/react";
import { ChevronLeft, ChevronRight, Expand, Package, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const SWIPE_PX = 50;
const MAX_ZOOM = 4;
const CLICK_ZOOM = 2.5;

interface ProductGalleryProps {
  images: string[];
  activeImage: string | null;
  onChange: (image: string) => void;
  name: string;
  discount?: number;
}

// Product page gallery: main image + thumbnails (a row below on phones, a
// column on the left on desktop). Swipe the main image on a phone; click/tap
// it to open the full-screen viewer.
export default function ProductGallery({
  images,
  activeImage,
  onChange,
  name,
  discount = 0,
}: ProductGalleryProps) {
  const [viewerOpen, setViewerOpen] = useState(false);
  const touchX = useRef<number | null>(null);

  const index = Math.max(0, activeImage ? images.indexOf(activeImage) : 0);
  const count = images.length;
  const go = (i: number) => count && onChange(images[(i + count) % count]);

  return (
    <div className={cn("flex flex-col gap-3", count > 1 && "lg:flex-row lg:gap-4")}>
      <div
        className="group relative aspect-2/3 w-full min-w-0 lg:flex-1 touch-pan-y overflow-hidden bg-muted"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null || count < 2) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > SWIPE_PX) go(index + (dx < 0 ? 1 : -1));
        }}
      >
        {activeImage ? (
          <button
            type="button"
            onClick={() => setViewerOpen(true)}
            aria-label="Open full-screen image"
            className="absolute inset-0 cursor-zoom-in"
          >
            <Image
              key={activeImage}
              src={activeImage}
              alt={name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover animate-in fade-in duration-300"
            />
          </button>
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Package className="h-24 w-24 text-muted-foreground/30" />
          </div>
        )}

        {discount > 0 && (
          <Badge className="pointer-events-none absolute left-4 top-4 bg-destructive px-3 py-1 text-base text-white">
            {discount}% OFF
          </Badge>
        )}

        {activeImage && (
          <span className="pointer-events-none absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-background/90 text-foreground shadow">
            <Expand className="h-4 w-4" />
          </span>
        )}

        {count > 1 && (
          <>
            <NavButton side="left" onClick={() => go(index - 1)} className="opacity-0 group-hover:opacity-100" />
            <NavButton side="right" onClick={() => go(index + 1)} className="opacity-0 group-hover:opacity-100" />
            <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 lg:hidden">
              {images.map((_, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-1.5 rounded-full bg-white shadow transition-all",
                    i === index ? "w-5" : "w-1.5 opacity-60",
                  )}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {count > 1 && (
        // Desktop: a column left of the main image, as tall as it, scrolling
        // when there are more thumbnails than fit
        <div className="lg:relative lg:order-first lg:w-20 lg:shrink-0 xl:w-24">
          <div
            data-lenis-prevent
            className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] lg:absolute lg:inset-0 lg:flex-col lg:gap-3 lg:overflow-y-auto lg:overflow-x-hidden lg:pb-0 [&::-webkit-scrollbar]:hidden"
          >
            {images.map((img, i) => (
              <button
                key={img}
                type="button"
                onClick={() => onChange(img)}
                onMouseEnter={() => onChange(img)}
                aria-label={`Show image ${i + 1}`}
                className={cn(
                  "relative aspect-2/3 w-16 shrink-0 overflow-hidden border-2 transition-all sm:w-20 lg:w-full",
                  i === index ? "border-foreground" : "border-transparent opacity-60 hover:opacity-100",
                )}
              >
                <Image src={img} alt="" fill sizes="96px" className="object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}

      {viewerOpen && activeImage && (
        <ImageViewer
          images={images}
          index={index}
          onIndexChange={go}
          onClose={() => setViewerOpen(false)}
          name={name}
        />
      )}
    </div>
  );
}

function NavButton({
  side,
  onClick,
  className,
}: {
  side: "left" | "right";
  onClick: () => void;
  className?: string;
}) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-label={side === "left" ? "Previous image" : "Next image"}
      className={cn(
        "absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 text-foreground shadow transition-opacity hover:bg-background [@media(hover:hover)]:flex",
        side === "left" ? "left-3" : "right-3",
        className,
      )}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}

// Full-screen viewer: big image, thumbnails on the right (bottom on phones).
function ImageViewer({
  images,
  index,
  onIndexChange,
  onClose,
  name,
}: {
  images: string[];
  index: number;
  onIndexChange: (i: number) => void;
  onClose: () => void;
  name: string;
}) {
  const lenis = useLenis();
  const closeRef = useRef<HTMLButtonElement>(null);
  const count = images.length;

  // Freeze the page behind the viewer; arrow keys and Esc work
  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    lenis?.stop();
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      lenis?.start();
    };
  }, [lenis]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onIndexChange(index - 1);
      if (e.key === "ArrowRight") onIndexChange(index + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, onClose, onIndexChange]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${name} images`}
      data-lenis-prevent
      className="fixed inset-0 z-[100] flex flex-col bg-background animate-in fade-in duration-200 lg:flex-row"
    >
      {/* Top bar */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between p-3 lg:p-5">
        <span className="rounded-full bg-background/80 px-3 py-1 text-sm tabular-nums text-foreground">
          {index + 1} / {count}
        </span>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-background/80 text-foreground transition-colors hover:bg-muted lg:mr-32"
        >
          <X className="h-6 w-6" />
        </button>
      </div>

      {/* Image */}
      <div className="relative min-h-0 flex-1">
        <ZoomStage
          key={images[index]}
          src={images[index]}
          alt={`${name} ${index + 1}`}
          onSwipe={(dir) => count > 1 && onIndexChange(index + dir)}
        />
        {count > 1 && (
          <>
            <NavButton side="left" onClick={() => onIndexChange(index - 1)} className="left-5" />
            <NavButton side="right" onClick={() => onIndexChange(index + 1)} className="right-5" />
          </>
        )}
        <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-xs text-muted-foreground">
          <span className="[@media(hover:hover)]:hidden">Double-tap or pinch to zoom</span>
          <span className="hidden [@media(hover:hover)]:inline">Click to zoom</span>
        </p>
      </div>

      {/* Thumbnails */}
      {count > 1 && (
        <div className="flex shrink-0 gap-2 overflow-auto p-3 [scrollbar-width:none] lg:w-32 lg:flex-col lg:px-4 lg:py-20 [&::-webkit-scrollbar]:hidden">
          {images.map((img, i) => (
            <button
              key={img}
              type="button"
              onClick={() => onIndexChange(i)}
              aria-label={`Show image ${i + 1}`}
              className={cn(
                "relative aspect-2/3 w-14 shrink-0 overflow-hidden border-2 transition-all lg:w-full",
                i === index ? "border-foreground" : "border-transparent opacity-60 hover:opacity-100",
              )}
            >
              <Image src={img} alt="" fill sizes="112px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body,
  );
}

type Point = { x: number; y: number };

// One image that zooms: click (mouse) or double-tap / pinch (touch).
// While zoomed, the mouse pans by moving and a finger pans by dragging.
// Un-zoomed, a sideways swipe moves to the next/previous image.
function ZoomStage({
  src,
  alt,
  onSwipe,
}: {
  src: string;
  alt: string;
  onSwipe: (dir: 1 | -1) => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const [smooth, setSmooth] = useState(true);

  // Live gesture data (refs: changes every pointermove, no re-render needed)
  const pointers = useRef(new Map<number, Point>());
  const g = useRef({
    start: { x: 0, y: 0 } as Point,
    startTime: 0,
    startOffset: { x: 0, y: 0 } as Point,
    startScale: 1,
    startDist: 0,
    startMid: { x: 0, y: 0 } as Point,
    pinched: false,
    lastTap: 0,
  });

  // Pointer position relative to the stage centre
  const local = (e: { clientX: number; clientY: number }): Point => {
    const r = stage.current!.getBoundingClientRect();
    return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
  };

  // Keep the image covering the stage edges when zoomed
  const clamp = (o: Point, s: number): Point => {
    const r = stage.current!.getBoundingClientRect();
    const mx = (r.width * (s - 1)) / 2;
    const my = (r.height * (s - 1)) / 2;
    return { x: Math.max(-mx, Math.min(mx, o.x)), y: Math.max(-my, Math.min(my, o.y)) };
  };

  // Zoom so the point under `p` stays put
  const zoomTo = (s: number, p: Point) => {
    setSmooth(true);
    setScale(s);
    setOffset(s === 1 ? { x: 0, y: 0 } : clamp({ x: p.x * (1 - s), y: p.y * (1 - s) }, s));
  };

  const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = local(e);
    pointers.current.set(e.pointerId, p);
    const pts = [...pointers.current.values()];

    if (pts.length === 1) {
      g.current = { ...g.current, start: p, startTime: Date.now(), startOffset: offset, pinched: false };
    } else if (pts.length === 2) {
      g.current = {
        ...g.current,
        startScale: scale,
        startOffset: offset,
        startDist: dist(pts[0], pts[1]),
        startMid: { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 },
        pinched: true,
      };
    }
    setSmooth(false);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const p = local(e);

    // Mouse: while zoomed, the image follows the cursor
    if (e.pointerType === "mouse") {
      if (scale > 1) {
        setSmooth(false);
        setOffset(clamp({ x: p.x * (1 - scale), y: p.y * (1 - scale) }, scale));
      }
      return;
    }

    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, p);
    const pts = [...pointers.current.values()];

    if (pts.length === 2 && g.current.startDist > 0) {
      const s = Math.max(1, Math.min(MAX_ZOOM, (g.current.startScale * dist(pts[0], pts[1])) / g.current.startDist));
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      // The image point that was under the fingers' midpoint stays under it
      const q = {
        x: (g.current.startMid.x - g.current.startOffset.x) / g.current.startScale,
        y: (g.current.startMid.y - g.current.startOffset.y) / g.current.startScale,
      };
      setScale(s);
      setOffset(clamp({ x: mid.x - q.x * s, y: mid.y - q.y * s }, s));
    } else if (pts.length === 1 && scale > 1 && !g.current.pinched) {
      setOffset(
        clamp(
          {
            x: g.current.startOffset.x + p.x - g.current.start.x,
            y: g.current.startOffset.y + p.y - g.current.start.y,
          },
          scale,
        ),
      );
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const p = local(e);

    if (e.pointerType === "mouse") {
      if (e.button !== 0) return;
      zoomTo(scale > 1 ? 1 : CLICK_ZOOM, p);
      return;
    }

    pointers.current.delete(e.pointerId);
    if (pointers.current.size > 0) return; // still pinching with one finger

    setSmooth(true);
    if (g.current.pinched) {
      if (scale < 1.05) zoomTo(1, p);
      return;
    }

    const dx = p.x - g.current.start.x;
    const dy = p.y - g.current.start.y;
    const isTap = Math.hypot(dx, dy) < 10 && Date.now() - g.current.startTime < 300;

    if (isTap) {
      const now = Date.now();
      if (now - g.current.lastTap < 300) {
        zoomTo(scale > 1 ? 1 : CLICK_ZOOM, p);
        g.current.lastTap = 0;
      } else {
        g.current.lastTap = now;
      }
    } else if (scale === 1 && Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
      onSwipe(dx < 0 ? 1 : -1);
    }
  };

  const onPointerCancel = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    setSmooth(true);
  };

  return (
    <div
      ref={stage}
      className={cn(
        "absolute inset-0 touch-none select-none overflow-hidden",
        scale > 1 ? "cursor-zoom-out" : "cursor-zoom-in",
      )}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        className={cn(
          "h-full w-full object-contain will-change-transform animate-in fade-in duration-300",
          smooth && "transition-transform duration-300 ease-out",
        )}
        style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})` }}
      />
    </div>
  );
}
