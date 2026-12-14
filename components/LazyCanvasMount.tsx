"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export interface LazyCanvasMountProps {
  readonly children: ReactNode;
  readonly className?: string;
  readonly rootMargin?: string;
}

/**
 * Defers mounting heavy section WebGL canvases until the section approaches the viewport,
 * preventing mobile WebGL context exhaustion (iOS Safari / Android Chrome ~8-context cap)
 * while preserving exact layout dimensions.
 */
export function LazyCanvasMount({
  children,
  className,
  rootMargin = "480px 0px",
}: LazyCanvasMountProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const node = hostRef.current;
    if (!node) return;

    const io = new IntersectionObserver(
      (entries) => {
        setActive(Boolean(entries[0]?.isIntersecting));
      },
      { rootMargin }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [rootMargin]);

  return (
    <div
      ref={hostRef}
      className={className ? `lazy-canvas-host ${className}` : "lazy-canvas-host"}
    >
      {active ? children : null}
    </div>
  );
}
