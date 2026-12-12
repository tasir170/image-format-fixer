import { Lock } from 'lucide-react';
import { Link } from '../lib/router';

export function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="mb-4 flex items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">
        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Your files never leave your device</span>
      </div>

      <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-zinc-100">
        Privacy Policy
      </h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-zinc-400">
        Effective Date: December 2026
      </p>

      <div className="mt-6 space-y-6 text-base leading-relaxed text-slate-700 dark:text-zinc-300">
        <section>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-zinc-100">
            1. Your Images Are Never Uploaded
          </h2>
          <p className="mt-2">
            Image Format Fixer is engineered as a 100% client-side web application. When you select or
            drag images into any tool (such as HEIC to JPG, Compress Image, Remove EXIF, or Images to
            PDF), all reading, decoding, compression, resizing, metadata inspection, and PDF
            generation happen exclusively inside your browser on your own device.
          </p>
          <p className="mt-2">
            We do not upload, transmit, store, inspect, or retain copies of your photos or generated
            files on any server. Once you close or refresh the browser tab, temporary in-memory object
            URLs are released automatically.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-zinc-100">
            2. No Accounts or Personal Registration
          </h2>
          <p className="mt-2">
            You do not need to sign up, log in, or provide your name or email address to use any
            image tool on this website.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-zinc-100">
            3. Local Browser Preferences
          </h2>
          <p className="mt-2">
            We store your light/dark appearance preference locally in your browser&apos;s{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs dark:bg-zinc-800">
              localStorage
            </code>{' '}
            so the interface remembers your theme choice when you return. This preference never
            contains personal data or file information.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-zinc-100">
            4. Advertising & Third-Party Cookies
          </h2>
          <p className="mt-2">
            To keep Image Format Fixer free without paywalls or usage limits, we may display
            third-party advertisements (such as Google AdSense). Third-party vendors, including
            Google, may use cookies or similar technologies to serve ads based on a user&apos;s prior
            visits to this website or other websites. Even when ads are shown, your image files
            remain strictly local inside your browser and are never shared with advertisers.
          </p>
          <p className="mt-2">
            You can opt out of personalized advertising by visiting{' '}
            <a
              href="https://www.google.com/settings/ads"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Google Ads Settings
            </a>{' '}
            or managing cookie settings directly in your browser.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-zinc-100">
            5. Contact Inquiries
          </h2>
          <p className="mt-2">
            If you contact us via our{' '}
            <Link to="/contact" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              Contact page
            </Link>{' '}
            or email, we use the information you voluntarily provide solely to respond to your
            question or bug report.
          </p>
        </section>
      </div>
    </article>
  );
}
