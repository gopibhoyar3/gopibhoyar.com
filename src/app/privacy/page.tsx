import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy policy for gopibhoyar.com — how we collect, use, and protect your data.",
};

export default function PrivacyPage() {
  const updated = "May 15, 2026";

  return (
    <main className="relative min-h-screen bg-background px-6 py-16 md:px-10">
      <div className="mx-auto max-w-2xl">

        <Link
          href="/"
          className="mb-10 inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-300 transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back to home
        </Link>

        <h1 className="mb-2 text-3xl font-bold tracking-tight text-white">Privacy Policy</h1>
        <p className="mb-12 text-xs text-gray-600">Last updated: {updated}</p>

        <div className="space-y-10 text-sm leading-relaxed text-gray-400">

          <section>
            <h2 className="mb-3 text-base font-semibold text-white">1. Who we are</h2>
            <p>
              This Privacy Policy applies to gopibhoyar.com, a free resource operated by Gopi Bhoyar
              that helps job seekers discover overlooked employers with fewer applicants. By using the
              site you agree to the terms described below. For any privacy-related questions, please use{" "}
              <Link href="/" className="text-gray-300 underline underline-offset-2 hover:text-white transition-colors">
                the Report an Issue form on our homepage
              </Link>.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-base font-semibold text-white">2. What data we collect</h2>
            <p className="mb-4">
              When you submit your email address to access the PDF resource, we generate and send a
              one-time six-digit verification code to the address you provide. This code exists solely
              to confirm that the email belongs to you. It is automatically and permanently deleted
              within ten minutes of generation — or immediately upon successful verification, whichever
              occurs first. It is never stored beyond that purpose.
            </p>
            <p className="mb-4">
              Once your email is verified, we retain it as a subscriber record. This is the only
              personally identifiable information we hold about you. We do not collect passwords,
              payment details, names, phone numbers, or any other personal data.
            </p>
            <p className="mb-4">
              As an incidental consequence of standard web communication, each request to the site
              passively conveys certain technical signals — including an approximate device category
              inferred from the browser, a country of origin resolved from your network connection, and
              a referring URL if one is present. This information is held in aggregate only and is never
              linked to your identity in any way.
            </p>
            <p>
              If you choose to submit a report through the site&apos;s issue-reporting facility, the
              email address and message you provide are collected solely to investigate and resolve the
              matter you described. Submission is entirely voluntary. The site does not use cookies,
              tracking pixels, browser fingerprinting, or any third-party analytics scripts.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-base font-semibold text-white">3. How we use your data</h2>
            <p className="mb-4">
              Your email address is used exclusively to grant you access to the PDF you requested and,
              where applicable, to notify you of meaningful updates to that resource. The verification
              code serves no purpose beyond confirming ownership of the email address and is discarded
              immediately after that confirmation is complete. We do not send newsletters, promotional
              messages, retargeting communications, or any correspondence unrelated to the resource you
              requested.
            </p>
            <p className="mb-4">
              Technical signals such as device category, country, and referrer are used only in
              aggregate to understand how the site is accessed. They are never combined with your email
              address or used to identify, track, or profile any individual.
            </p>
            <p>
              Issue reports are used solely to investigate and resolve the concern raised and are not
              used for any secondary purpose including marketing or product development.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-base font-semibold text-white">4. Legal basis for processing (GDPR)</h2>
            <p>
              For users located in the European Economic Area or the United Kingdom, your email address
              is processed on the basis of consent — expressed by your act of submitting the registration
              form. You may withdraw that consent at any time by unsubscribing as described in Section 6.
              The verification code is processed as necessary to perform the verification service you
              requested. Passive technical signals are processed under our legitimate interest in
              understanding site usage, given that this data is strictly aggregate and non-identifying.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-base font-semibold text-white">5. How data is stored</h2>
            <p>
              All data is stored in encrypted cloud infrastructure. Verification codes are subject to
              automatic deletion no later than ten minutes after generation by a time-to-live mechanism
              enforced at the database level. We do not share your data with advertisers, data brokers,
              analytics platforms, or any other third party for commercial purposes.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-base font-semibold text-white">6. Your rights &amp; unsubscribing</h2>
            <p>
              You may at any time request access to, correction of, or deletion of the data we hold
              about you. Every email we send includes a one-click unsubscribe link; activating it
              immediately stops all further communications. To exercise any of these rights, please
              use{" "}
              <Link href="/" className="text-gray-300 underline underline-offset-2 hover:text-white transition-colors">
                the Report an Issue form on our homepage
              </Link>. We will respond to all substantiated requests within thirty calendar days.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-base font-semibold text-white">7. Data retention</h2>
            <p>
              Email addresses are retained for the duration of your subscription. Verification codes
              are deleted automatically within ten minutes and are purged immediately upon successful
              verification. Records marked inactive after an unsubscribe request are retained for up
              to twelve months for fraud prevention purposes, after which they are permanently deleted.
              Issue reports are retained for up to twelve months from submission, then permanently
              deleted.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-base font-semibold text-white">8. Children&apos;s privacy</h2>
            <p>
              This site is intended for individuals of working age and is not directed at children
              under thirteen. We do not knowingly collect personal data from anyone under that age.
              If you believe a child has submitted data through the site, please contact us via{" "}
              <Link href="/" className="text-gray-300 underline underline-offset-2 hover:text-white transition-colors">
                the Report an Issue form
              </Link>{" "}and we will delete it promptly.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-base font-semibold text-white">9. Changes to this policy</h2>
            <p>
              We may update this policy from time to time. Any changes will be reflected by an updated
              date at the top of this page. Continued use of the site after a revision constitutes
              acceptance of the updated terms.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-base font-semibold text-white">10. Contact</h2>
            <p>
              For any privacy-related enquiries or requests, please use{" "}
              <Link href="/" className="text-gray-300 underline underline-offset-2 hover:text-white transition-colors">
                the Report an Issue form on our homepage
              </Link>. We are committed to resolving all legitimate concerns in a timely manner.
            </p>
          </section>

        </div>

        <div className="mt-16 border-t border-white/[0.06] pt-6 text-xs text-gray-700">
          <Link href="/" className="hover:text-gray-500 transition-colors">← Back to gopibhoyar.com</Link>
        </div>

      </div>
    </main>
  );
}
