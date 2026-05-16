"use client";

import { useState, useRef, useCallback } from "react";
import { isValidEmail } from "@/lib/validation";
import Toast from "@/components/Toast";

type FormState = "idle" | "sending" | "otp-sent" | "verifying" | "success";

interface ToastState {
  message: string;
  type: "success" | "error";
}

export default function WaitlistForm() {
  const [email,     setEmail]     = useState("");
  const [otp,       setOtp]       = useState("");
  const [formState, setFormState] = useState<FormState>("idle");
  const [toast,     setToast]     = useState<ToastState | null>(null);
  const [pdfUrl,           setPdfUrl]           = useState("");
  const [alreadySubscribed, setAlreadySubscribed] = useState(false);
  const [touched,          setTouched]          = useState(false);
  const [otpError,         setOtpError]         = useState("");

  const inputRef  = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const emailError =
    touched && email.length > 0 && !isValidEmail(email)
      ? "Please enter a valid email address."
      : "";

  // ── Send OTP ─────────────────────────────────────────────────────────────────
  const sendOtp = useCallback(async (targetEmail: string) => {
    setFormState("sending");
    try {
      const res  = await fetch("/api/send-otp", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email: targetEmail }),
      });
      const data = await res.json() as { success: boolean; alreadySubscribed?: boolean; pdfUrl?: string; error?: string };
      if (res.ok && data.success) {
        if (data.alreadySubscribed) {
          setPdfUrl(data.pdfUrl ?? "");
          setAlreadySubscribed(true);
          setFormState("success");
        } else {
          setOtp("");
          setOtpError("");
          setFormState("otp-sent");
        }
      } else {
        setToast({ type: "error", message: data.error ?? "Failed to send code. Please try again." });
        setFormState("idle");
      }
    } catch {
      setToast({ type: "error", message: "Could not reach the server. Check your connection." });
      setFormState("idle");
    }
  }, []);

  // ── Submit email ──────────────────────────────────────────────────────────────
  const handleEmailSubmit = useCallback(
    async (e: React.SyntheticEvent<HTMLFormElement>) => {
      e.preventDefault();
      setTouched(true);
      if (!isValidEmail(email)) {
        inputRef.current?.focus();
        return;
      }
      await sendOtp(email.trim().toLowerCase());
    },
    [email, sendOtp]
  );

  // ── Verify OTP ────────────────────────────────────────────────────────────────
  const handleOtpSubmit = useCallback(
    async (e: React.SyntheticEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!/^\d{6}$/.test(otp)) {
        setOtpError("Enter the 6-digit code from your email.");
        return;
      }
      setFormState("verifying");
      try {
        const res  = await fetch("/api/verify-otp", {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify({ email: email.trim().toLowerCase(), otp }),
        });
        const data = await res.json() as { success: boolean; pdfUrl?: string; error?: string };
        if (res.ok && data.success) {
          setPdfUrl(data.pdfUrl ?? "");
          setFormState("success");
        } else {
          setOtpError(data.error ?? "Invalid code. Please try again.");
          setFormState("otp-sent");
        }
      } catch {
        setToast({ type: "error", message: "Could not reach the server. Check your connection." });
        setFormState("otp-sent");
      }
    },
    [email, otp]
  );

  // ── Magnetic pull ─────────────────────────────────────────────────────────────
  const onButtonMove = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    const btn = buttonRef.current;
    if (!btn) return;
    const { left, top, width, height } = btn.getBoundingClientRect();
    const x = ((e.clientX - left) / width  - 0.5) * 22;
    const y = ((e.clientY - top)  / height - 0.5) * 12;
    btn.style.transition = "transform 0.08s linear";
    btn.style.transform  = `translate(${x}px, ${y}px)`;
  }, []);

  const onButtonLeave = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn) return;
    btn.style.transition = "transform 0.4s cubic-bezier(0.23,1,0.32,1)";
    btn.style.transform  = "";
  }, []);

  const onButtonClick = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    const btn = buttonRef.current;
    if (!btn) return;
    const { left, top } = btn.getBoundingClientRect();
    const ripple = document.createElement("span");
    ripple.style.cssText = [
      "position:absolute",
      `left:${e.clientX - left}px`,
      `top:${e.clientY - top}px`,
      "width:10px",
      "height:10px",
      "border-radius:50%",
      "background:rgba(255,255,255,0.35)",
      "pointer-events:none",
      "animation:rippleOut 0.55s ease-out forwards",
    ].join(";");
    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  }, []);

  // ── Spinner ───────────────────────────────────────────────────────────────────
  const Spinner = () => (
    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );

  const btnBase = [
    "relative overflow-hidden h-12 px-6 rounded-xl font-semibold text-sm text-black",
    "bg-white hover:bg-gray-100",
    "shadow-lg shadow-white/10",
    "focus:outline-none focus:ring-2 focus:ring-white/40 focus:ring-offset-2 focus:ring-offset-transparent",
    "disabled:opacity-40 disabled:cursor-not-allowed",
    "active:scale-95 whitespace-nowrap transition-colors duration-150",
  ].join(" ");

  // ── Success ───────────────────────────────────────────────────────────────────
  if (formState === "success") {
    return (
      <div className="animate-bounce-in flex flex-col items-center gap-4 py-2">
        {!alreadySubscribed && (
          <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center shadow-lg shadow-white/10">
            <svg className="w-8 h-8 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
        )}
        <div className="text-center">
          {!alreadySubscribed && (
            <h3 className="text-xl font-semibold text-white mb-1">Email verified!</h3>
          )}
          <p className="text-gray-400 text-sm mb-5">
            {alreadySubscribed ? "Here you can download your free PDF." : "Your PDF is ready to download."}
          </p>
          <a
            href={pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            download
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-black font-semibold text-sm hover:bg-gray-100 transition-colors duration-150 shadow-lg shadow-white/10"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download PDF
          </a>
        </div>
      </div>
    );
  }

  // ── OTP step ──────────────────────────────────────────────────────────────────
  if (formState === "otp-sent" || formState === "verifying") {
    const isVerifying = formState === "verifying";
    return (
      <>
        <p className="mb-4 text-sm text-gray-400 text-center">
          We sent a 6-digit code to{" "}
          <span className="text-white font-medium">{email}</span>
        </p>

        <form onSubmit={handleOtpSubmit} noValidate className="w-full max-w-md mx-auto">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <label htmlFor="otp" className="sr-only">Verification code</label>
              <input
                id="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="6-digit code"
                maxLength={6}
                value={otp}
                autoFocus
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                  if (otpError) setOtpError("");
                }}
                disabled={isVerifying}
                className={[
                  "w-full h-12 px-4 rounded-xl text-white text-sm tracking-widest text-center",
                  "bg-white/5 backdrop-blur-sm",
                  "border outline-none transition-all duration-200",
                  "focus:ring-2 focus:ring-white/20",
                  otpError
                    ? "border-red-500/50 focus:border-red-400"
                    : "border-white/10 focus:border-white/40",
                  isVerifying ? "opacity-50 cursor-not-allowed" : "",
                ].join(" ")}
              />
              {otpError && <p className="mt-1.5 text-xs text-red-400">{otpError}</p>}
            </div>

            <button
              ref={buttonRef}
              type="submit"
              disabled={isVerifying || otp.length !== 6}
              onMouseMove={onButtonMove}
              onMouseLeave={onButtonLeave}
              onClick={onButtonClick}
              className={btnBase}
              aria-busy={isVerifying}
            >
              {isVerifying
                ? <span className="flex items-center gap-2"><Spinner /> Verifying…</span>
                : "Verify"}
            </button>
          </div>
        </form>

        <div className="mt-3 flex items-center justify-center gap-4 text-xs text-gray-600">
          <button
            type="button"
            onClick={async () => {
              await sendOtp(email.trim().toLowerCase());
              setToast({ type: "success", message: "A new code has been sent." });
            }}
            disabled={isVerifying}
            className="hover:text-gray-400 transition-colors disabled:opacity-40"
          >
            Resend code
          </button>
          <span>·</span>
          <button
            type="button"
            onClick={() => { setFormState("idle"); setOtp(""); setOtpError(""); }}
            disabled={isVerifying}
            className="hover:text-gray-400 transition-colors disabled:opacity-40"
          >
            Change email
          </button>
        </div>

        {toast && <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />}
      </>
    );
  }

  // ── Idle / sending ────────────────────────────────────────────────────────────
  const isSending = formState === "sending";
  return (
    <>
      <form
        onSubmit={handleEmailSubmit}
        noValidate
        aria-label="Get the free PDF"
        className="w-full max-w-md mx-auto"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label htmlFor="email" className="sr-only">Email address</label>
            <input
              ref={inputRef}
              id="email"
              type="email"
              name="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched(true)}
              autoComplete="email"
              inputMode="email"
              disabled={isSending}
              required
              aria-invalid={!!emailError}
              className={[
                "w-full h-12 px-4 rounded-xl text-white text-sm",
                "bg-white/5 backdrop-blur-sm",
                "border outline-none transition-all duration-200",
                "focus:ring-2 focus:ring-white/20",
                emailError
                  ? "border-red-500/50 focus:border-red-400"
                  : "border-white/10 focus:border-white/40",
                isSending ? "opacity-50 cursor-not-allowed" : "",
              ].join(" ")}
            />
          </div>

          <button
            ref={buttonRef}
            type="submit"
            disabled={isSending || !!emailError}
            onMouseMove={onButtonMove}
            onMouseLeave={onButtonLeave}
            onClick={onButtonClick}
            className={btnBase}
            aria-busy={isSending}
          >
            {isSending
              ? <span className="flex items-center gap-2"><Spinner /> Sending…</span>
              : "Send"}
          </button>
        </div>
      </form>

      {toast && <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />}
    </>
  );
}
