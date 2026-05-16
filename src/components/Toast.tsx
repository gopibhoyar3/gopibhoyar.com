"use client";

/**
 * Toast — floating notification for success and error states.
 *
 * Auto-dismisses after `duration` ms (default 5 s).
 * Slides in from the bottom-right on mount.
 */

import { useEffect, useState } from "react";

export type ToastType = "success" | "error";

interface ToastProps {
  message: string;
  type: ToastType;
  onDismiss: () => void;
  duration?: number; // ms before auto-dismiss (default 5000)
}

export default function Toast({
  message,
  type,
  onDismiss,
  duration = 5000,
}: ToastProps) {
  const [visible, setVisible] = useState(false);

  // Animate in on mount
  useEffect(() => {
    const showTimer = setTimeout(() => setVisible(true), 10);
    return () => clearTimeout(showTimer);
  }, []);

  // Auto-dismiss
  useEffect(() => {
    const dismissTimer = setTimeout(() => {
      setVisible(false);
      // Wait for the exit animation before removing from DOM
      setTimeout(onDismiss, 300);
    }, duration);
    return () => clearTimeout(dismissTimer);
  }, [duration, onDismiss]);

  const isSuccess = type === "success";

  return (
    <div
      role="alert"
      aria-live="polite"
      className={[
        // Layout
        "fixed bottom-6 right-6 z-50 flex items-start gap-3",
        "max-w-sm w-full rounded-xl p-4 shadow-2xl",
        // Border + background
        "border backdrop-blur-sm",
        isSuccess
          ? "bg-emerald-950/90 border-emerald-800/60 text-emerald-100"
          : "bg-red-950/90 border-red-800/60 text-red-100",
        // Transition
        "transition-all duration-300 ease-out",
        visible
          ? "translate-y-0 opacity-100"
          : "translate-y-4 opacity-0 pointer-events-none",
      ].join(" ")}
    >
      {/* Icon */}
      <div
        className={[
          "mt-0.5 flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold",
          isSuccess ? "bg-emerald-500 text-white" : "bg-red-500 text-white",
        ].join(" ")}
        aria-hidden="true"
      >
        {isSuccess ? "✓" : "✕"}
      </div>

      {/* Message */}
      <p className="flex-1 text-sm leading-relaxed">{message}</p>

      {/* Dismiss button */}
      <button
        onClick={() => {
          setVisible(false);
          setTimeout(onDismiss, 300);
        }}
        className="flex-shrink-0 ml-1 text-current opacity-50 hover:opacity-100 transition-opacity"
        aria-label="Dismiss notification"
      >
        <svg
          className="w-4 h-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
    </div>
  );
}
