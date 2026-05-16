import Link from "next/link";
import WaitlistForm from "@/components/WaitlistForm";
import MouseScene from "@/components/MouseScene";
import ComplaintBox from "@/components/ComplaintBox";

export default function HomePage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-background flex flex-col">

      {/* ── Mouse-tracked scene: parallax blobs + spotlight + cursor ring ── */}
      <MouseScene />

      {/* Subtle grid lines for depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.012) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.012) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <header className="relative z-10 px-6 py-5 md:px-10" />

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section
        id="hero"
        className="relative z-10 flex flex-col items-center px-6 pb-20 pt-16 text-center md:pt-24"
      >

        <h1 className="animate-slide-up mb-5 max-w-3xl text-4xl font-bold leading-[1.15] tracking-tight text-white md:text-5xl lg:text-6xl">
          Your next interview is probably at a company you{" "}
          <span className="text-shimmer">haven&apos;t heard of.</span>
        </h1>

        <p
          className="animate-slide-up mb-10 max-w-xl text-base leading-relaxed text-gray-400 md:text-lg"
          style={{ animationDelay: "80ms" }}
        >
          Most job seekers spend all their time competing for roles at the same
          recognizable employers. We put together a free PDF of overlooked
          companies that have real job openings and far fewer applicants.
          Enter your email and we&apos;ll send it to you now.
        </p>

        <div
          className="animate-slide-up w-full max-w-md"
          style={{ animationDelay: "160ms" }}
        >
          <WaitlistForm />
        </div>

      </section>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <footer className="relative z-10 mt-auto border-t border-white/[0.06] px-6 py-6">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 text-center text-xs text-gray-700 sm:flex-row sm:text-left">
          <p>© {new Date().getFullYear()} gopibhoyar.com. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <p>A free resource for job seekers.</p>
            <Link href="/privacy" className="text-gray-600 hover:text-gray-400 underline underline-offset-2 transition-colors duration-150">
              Privacy Policy
            </Link>
            <ComplaintBox />
          </div>
        </div>
      </footer>

    </main>
  );
}
