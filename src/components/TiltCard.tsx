"use client";

/**
 * TiltCard — 3D perspective tilt + shine overlay on mouse enter/move.
 *
 * How it works:
 *   - onMouseMove: calculates the cursor position relative to the card (0–1).
 *     Converts to a tilt angle (±max degrees) using perspective CSS transform.
 *     Simultaneously repositions a radial-gradient "shine" overlay so it looks
 *     like light is reflecting off the card surface.
 *   - onMouseLeave: resets transforms smoothly with a CSS ease-out transition.
 *
 * Performance notes:
 *   - Style mutations are done imperatively on refs, never via React state.
 *   - During mouse-move the CSS transition is cleared (0.05 s) so updates
 *     are snappy; the ease-out is restored only on leave.
 *   - transformStyle: preserve-3d is on the wrapper so children can be
 *     layered in 3D space if needed.
 */

import { useRef, useCallback } from "react";

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  /** Maximum tilt angle in degrees. Default: 16 */
  maxTilt?: number;
}

export default function TiltCard({
  children,
  className = "",
  maxTilt = 16,
}: TiltCardProps) {
  const cardRef  = useRef<HTMLDivElement>(null);
  const shineRef = useRef<HTMLDivElement>(null);

  const onMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const card  = cardRef.current;
      const shine = shineRef.current;
      if (!card || !shine) return;

      const { left, top, width, height } = card.getBoundingClientRect();
      const x = (e.clientX - left)  / width;  // 0 → 1 (left to right)
      const y = (e.clientY - top)   / height; // 0 → 1 (top to bottom)

      const rotX = (y - 0.5) * -maxTilt; // negative = tilt up when cursor is high
      const rotY = (x - 0.5) *  maxTilt;

      // Snap to pointer during movement — no transition lag
      card.style.transition =
        "transform 0.05s linear, box-shadow 0.05s linear";
      card.style.transform =
        `perspective(700px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale(1.04)`;
      card.style.boxShadow =
        `0 22px 44px -12px rgba(124,58,237,${0.12 + x * 0.08})`;

      // Shine follows cursor like a reflection
      shine.style.opacity = "1";
      shine.style.background =
        `radial-gradient(circle at ${x * 100}% ${y * 100}%, rgba(255,255,255,0.09) 0%, transparent 65%)`;
    },
    [maxTilt]
  );

  const onLeave = useCallback(() => {
    const card  = cardRef.current;
    const shine = shineRef.current;
    if (!card || !shine) return;

    // Ease out slowly on leave for a smooth "settle back" feel
    card.style.transition =
      "transform 0.4s cubic-bezier(0.23,1,0.32,1), box-shadow 0.4s ease-out";
    card.style.transform  = "";
    card.style.boxShadow  = "";
    shine.style.opacity   = "0";
  }, []);

  return (
    <div
      ref={cardRef}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={`relative ${className}`}
      style={{ transformStyle: "preserve-3d" }}
    >
      {/* Shine / glare layer — sits on top of card content */}
      <div
        ref={shineRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] opacity-0 transition-opacity duration-200"
      />
      {children}
    </div>
  );
}
