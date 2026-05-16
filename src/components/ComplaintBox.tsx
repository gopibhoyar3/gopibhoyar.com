"use client";

import { useState, useRef, useEffect } from "react";
import { isValidEmail } from "@/lib/validation";

type State = "idle" | "loading" | "success" | "error";

export default function ComplaintBox() {
  const [open,    setOpen]    = useState(false);
  const [email,   setEmail]   = useState("");
  const [message, setMessage] = useState("");
  const [state,   setState]   = useState<State>("idle");
  const [touched, setTouched] = useState({ email: false, message: false });

  const emailRef    = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (open) emailRef.current?.focus();
  }, [open]);

  function close() {
    setOpen(false);
    // reset after close animation settles
    setTimeout(() => {
      setEmail("");
      setMessage("");
      setState("idle");
      setTouched({ email: false, message: false });
    }, 200);
  }

  const emailError   = touched.email   && !isValidEmail(email)   ? "Enter a valid email." : "";
  const messageError = touched.message && !message.trim()         ? "Please describe the issue." : "";
  const canSubmit    = isValidEmail(email) && message.trim().length > 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched({ email: true, message: true });
    if (!canSubmit) return;

    setState("loading");
    try {
      const res = await fetch("/api/report-issue", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email: email.trim().toLowerCase(), message: message.trim() }),
      });
      const data = await res.json() as { success: boolean; error?: string };
      if (res.ok && data.success) {
        setState("success");
      } else {
        setState("error");
      }
    } catch {
      setState("error");
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="text-gray-600 hover:text-gray-400 underline underline-offset-2 transition-colors duration-150 text-xs"
      >
        Report an issue
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          onClick={(e) => { if (e.target === e.currentTarget) close(); }}
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

          {/* Modal */}
          <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-[#0f0f1a] p-6 shadow-2xl">

            {/* Close × */}
            <button
              onClick={close}
              className="absolute right-4 top-4 text-gray-600 hover:text-gray-300 transition-colors text-sm"
              aria-label="Close"
            >
              ✕
            </button>

            {state === "success" ? (
              <div className="flex flex-col items-center gap-3 py-4 text-center">
                <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center">
                  <svg className="w-6 h-6 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h2 className="text-base font-semibold text-white">Thanks for reporting!</h2>
                <p className="text-xs text-gray-500">We&apos;ve received your issue and will look into it.</p>
                <button
                  onClick={close}
                  className="mt-2 rounded-lg bg-white px-5 py-2 text-xs font-semibold text-black hover:bg-gray-100 transition-colors"
                >
                  Close
                </button>
              </div>
            ) : (
              <>
                <h2 className="mb-1 text-base font-semibold text-white">Report an issue</h2>
                <p className="mb-4 text-xs text-gray-500">
                  Describe your problem and we&apos;ll look into it.
                </p>

                <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">

                  {/* Email */}
                  <div className="flex flex-col gap-1">
                    <label htmlFor="issue-email" className="text-xs text-gray-400">
                      Your email <span className="text-red-400">*</span>
                    </label>
                    <input
                      ref={emailRef}
                      id="issue-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                      placeholder="you@example.com"
                      disabled={state === "loading"}
                      className={[
                        "w-full rounded-xl border bg-white/5 px-4 py-2.5 text-sm text-white placeholder-gray-600",
                        "outline-none transition-all duration-150 focus:ring-1 focus:ring-white/20",
                        emailError
                          ? "border-red-500/50 focus:border-red-400"
                          : "border-white/10 focus:border-white/30",
                        state === "loading" ? "opacity-50" : "",
                      ].join(" ")}
                    />
                    {emailError && <p className="text-xs text-red-400">{emailError}</p>}
                  </div>

                  {/* Message */}
                  <div className="flex flex-col gap-1">
                    <label htmlFor="issue-message" className="text-xs text-gray-400">
                      Issue description <span className="text-red-400">*</span>
                    </label>
                    <textarea
                      ref={textareaRef}
                      id="issue-message"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      onBlur={() => setTouched((t) => ({ ...t, message: true }))}
                      rows={4}
                      placeholder="What went wrong?"
                      disabled={state === "loading"}
                      className={[
                        "w-full resize-none rounded-xl border bg-white/5 px-4 py-3 text-sm text-white placeholder-gray-600",
                        "outline-none transition-all duration-150 focus:ring-1 focus:ring-white/20",
                        messageError
                          ? "border-red-500/50 focus:border-red-400"
                          : "border-white/10 focus:border-white/30",
                        state === "loading" ? "opacity-50" : "",
                      ].join(" ")}
                    />
                    {messageError && <p className="text-xs text-red-400">{messageError}</p>}
                  </div>

                  {state === "error" && (
                    <p className="text-xs text-red-400">Something went wrong. Please try again.</p>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={close}
                      className="rounded-lg px-4 py-2 text-xs text-gray-500 hover:text-gray-300 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={state === "loading"}
                      className="flex items-center gap-2 rounded-lg bg-white px-5 py-2 text-xs font-semibold text-black hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      {state === "loading" ? (
                        <>
                          <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          Sending…
                        </>
                      ) : "Send"}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
