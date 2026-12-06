"use client";

import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/class-names";

export type LottieAssetKind = "loading" | "no-data" | "success";

const ASSET_PATHS: Record<LottieAssetKind, string> = {
  loading: "/lottie-assets/loading-circle-animation.json",
  "no-data": "/lottie-assets/no-data-animation.json",
  success: "/lottie-assets/success-animation.json",
};

export interface LottieAssetProps {
  kind: LottieAssetKind;
  loop?: boolean | undefined;
  className?: string | undefined;
  fallback?: React.ReactNode | undefined;
}

export function LottieAsset({
  kind,
  loop = kind !== "success",
  className,
  fallback,
}: LottieAssetProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let instance: { destroy: () => void } | null = null;

    async function mountAnimation() {
      try {
        const [lottieMod, res] = await Promise.all([
          import("lottie-web/build/player/lottie_light"),
          fetch(ASSET_PATHS[kind]),
        ]);
        if (cancelled || !res.ok || !containerRef.current) return;
        const animationData: unknown = await res.json();
        if (cancelled || !containerRef.current) return;
        const player = lottieMod.default;
        containerRef.current.innerHTML = "";
        instance = player.loadAnimation({
          container: containerRef.current,
          renderer: "svg",
          loop,
          autoplay: true,
          animationData,
        });
      } catch {
        // Pertahankan konten fallback bila gagal memuat aset JSON
      }
    }

    void mountAnimation();
    return () => {
      cancelled = true;
      instance?.destroy();
    };
  }, [kind, loop]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={cn("flex items-center justify-center", className)}
    >
      {fallback}
    </div>
  );
}
