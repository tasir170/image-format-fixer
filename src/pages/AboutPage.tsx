import { Lock } from 'lucide-react';
import { Link } from '../lib/router';

export function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div className="mb-4 flex items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">
        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
        <span>100% client-side · Your files never leave your device</span>
      </div>

      <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-zinc-100">
        About Image Format Fixer
      </h1>

      <div className="mt-6 space-y-6 text-base leading-relaxed text-slate-700 dark:text-zinc-300">
        <p>
          Image Format Fixer was created to solve an everyday frustration: opening a photo from an
          iPhone or saving an image from the web only to find that a form, email client, or desktop
          program rejects formats like HEIC, WebP, or AVIF—or demands a photo strictly under 100KB.
        </p>

        <p>
          Most online converters force you to upload personal photos, scans, or ID documents to an
          unknown third-party server, wait in processing queues, and pay for batch downloads. We built
          Image Format Fixer to work differently: every single tool runs 100% locally inside your
          web browser.
        </p>

        <h2 className="pt-2 font-display text-xl font-bold text-slate-900 dark:text-zinc-100">
          How our zero-upload architecture works
        </h2>
        <p>
          Modern web browsers include powerful graphics and WebAssembly engines. When you drop an
          image into any tool on Image Format Fixer, your browser reads the file directly from local
          memory, decodes it (using WebAssembly for HEIC/HEIF and native browser decoders for WebP,
          AVIF, PNG, and JPG), transforms or compresses the pixels locally via HTML5 Canvas, and
          generates your downloadable file or ZIP archive without a single byte touching a remote
          server.
        </p>

        <h2 className="pt-2 font-display text-xl font-bold text-slate-900 dark:text-zinc-100">
          What you can do here for free
        </h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Convert iPhone{' '}
            <Link to="/heic-to-jpg" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              HEIC to JPG
            </Link>{' '}
            or{' '}
            <Link to="/heic-to-png" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              HEIC to PNG
            </Link>{' '}
            on Windows, Mac, Android, or Linux.
          </li>
          <li>
            Convert between{' '}
            <Link to="/webp-to-jpg" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              WebP to JPG
            </Link>
            ,{' '}
            <Link to="/webp-to-png" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              WebP to PNG
            </Link>
            ,{' '}
            <Link to="/avif-to-jpg" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              AVIF to JPG
            </Link>
            ,{' '}
            <Link to="/jpg-to-webp" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              JPG to WebP
            </Link>
            , and{' '}
            <Link to="/png-to-webp" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              PNG to WebP
            </Link>
            .
          </li>
          <li>
            <Link to="/compress-image" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              Compress images to exact target sizes
            </Link>{' '}
            such as 20KB, 50KB, 100KB, 200KB, 500KB, or 1MB.
          </li>
          <li>
            <Link to="/resize-image" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              Resize images
            </Link>{' '}
            by exact pixels, percentage, or social/HD presets with aspect-ratio lock.
          </li>
          <li>
            Inspect and{' '}
            <Link to="/remove-exif" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              remove hidden EXIF metadata
            </Link>{' '}
            (GPS location, camera model, timestamps) before sharing photos online.
          </li>
          <li>
            Merge photos into one document with{' '}
            <Link to="/images-to-pdf" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              Images to PDF
            </Link>
            .
          </li>
        </ul>

        <p className="pt-2">
          Have feedback or spotted an edge case? Reach out anytime on our{' '}
          <Link to="/contact" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
            Contact page
          </Link>
          .
        </p>
      </div>
    </article>
  );
}
