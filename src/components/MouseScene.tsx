"use client";

/**
 * MouseScene — page-level pointer tracking effects.
 *
 * Renders three layers, all pointer-events-none:
 *   1. Parallax blobs  — three ambient glow orbs that drift with the cursor
 *                        at different lerp rates to create depth.
 *   2. Cursor spotlight — a large radial gradient that follows the raw mouse
 *                        position (no lerp) so the "lighting" feels immediate.
 *   3. Cursor ring     — a small glowing ring that lags slightly behind the
 *                        cursor (medium lerp), giving the page a game-like feel.
 *
 * All animation runs in a single requestAnimationFrame loop; the DOM is mutated
 * imperatively to stay off React's render cycle.
 *
 * Touch/stylus devices: the ring is hidden and the blobs stay centered.
 */

import { useEffect, useRef } from "react";

export default function MouseScene() {
  const spotlightRef = useRef<HTMLDivElement>(null);
  const ringRef      = useRef<HTMLDivElement>(null);
  const blob1Ref     = useRef<HTMLDivElement>(null);
  const blob2Ref     = useRef<HTMLDivElement>(null);
  const blob3Ref     = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const isTouch = window.matchMedia("(pointer: coarse)").matches;

    // Hide cursor ring on touch devices — no cursor to follow
    if (isTouch && ringRef.current) ringRef.current.style.display = "none";

    // ── Tracked values ────────────────────────────────────────────────────
    let rawX = window.innerWidth  / 2; // actual pointer X (updated on mousemove)
    let rawY = window.innerHeight / 2;
    let blobX = rawX, blobY = rawY;  // slow-lerped — drives blob parallax
    let ringX = rawX, ringY = rawY;  // medium-lerped — drives cursor ring

    let raf: number;

    const onMove = (e: MouseEvent) => {
      rawX = e.clientX;
      rawY = e.clientY;
    };

    // ── Animation loop ─────────────────────────────────────────────────────
    const tick = () => {
      // Blob parallax: very slow lerp = deep / distant feel
      blobX += (rawX - blobX) * 0.045;
      blobY += (rawY - blobY) * 0.045;

      // Cursor ring: medium lerp = "lags behind" like a targeting reticle
      ringX += (rawX - ringX) * 0.13;
      ringY += (rawY - ringY) * 0.13;

      // Spotlight — zero lerp, follows pointer instantly (feels like a torch)
      if (spotlightRef.current) {
        spotlightRef.current.style.background =
          `radial-gradient(650px circle at ${rawX}px ${rawY}px, rgba(255,255,255,0.04), transparent 40%)`;
      }

      // Cursor ring — translate so the ring is centered on the lerped position
      if (!isTouch && ringRef.current) {
        ringRef.current.style.transform =
          `translate3d(${ringX - 14}px, ${ringY - 14}px, 0)`;
      }

      // Blob parallax — each blob has a different speed multiplier
      // so they appear to sit on different depth planes.
      const nx = (blobX / window.innerWidth  - 0.5) * 2; // −1 to +1
      const ny = (blobY / window.innerHeight - 0.5) * 2;

      if (blob1Ref.current)
        blob1Ref.current.style.transform = `translate3d(${nx * 55}px, ${ny * 40}px, 0)`;
      if (blob2Ref.current)
        blob2Ref.current.style.transform = `translate3d(${-nx * 75}px, ${-ny * 60}px, 0)`;
      if (blob3Ref.current)
        blob3Ref.current.style.transform = `translate3d(${nx * 30}px, ${ny * 70}px, 0)`;

      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    raf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      {/* ── Ambient blobs — parallax depth layers ─────────────────────── */}

      {/* Blob 1: large center orb, slowest drift */}
      <div
        ref={blob1Ref}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        style={{ willChange: "transform" }}
      >
        <div className="h-[700px] w-[700px] rounded-full bg-white/[0.04] blur-[140px]" />
      </div>

      {/* Blob 2: top-left accent, moves opposite direction */}
      <div
        ref={blob2Ref}
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-32 h-[480px] w-[480px] rounded-full bg-white/[0.03] blur-[110px]"
        style={{ willChange: "transform" }}
      />

      {/* Blob 3: bottom-right accent, medium drift */}
      <div
        ref={blob3Ref}
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-32 h-[420px] w-[420px] rounded-full bg-white/[0.03] blur-[100px]"
        style={{ willChange: "transform" }}
      />

      {/* ── Cursor spotlight — fixed, sits above all page content ─────── */}
      <div
        ref={spotlightRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20 transition-none"
        style={{
          background:
            "radial-gradient(650px circle at 50% 50%, rgba(124,58,237,0.11), transparent 40%)",
        }}
      />

      {/* ── Cursor ring — glowing reticle that trails the pointer ─────── */}
      <div
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-50 h-7 w-7 rounded-full border border-white/30"
        style={{
          boxShadow: "0 0 8px 2px rgba(255,255,255,0.12)",
          willChange: "transform",
        }}
      />
    </>
  );
}
