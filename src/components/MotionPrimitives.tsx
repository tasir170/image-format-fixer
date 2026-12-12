import { motion, useInView } from 'motion/react';
import React, { useEffect, useRef, useState } from 'react';

export function HeroAurora() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -top-24 -z-10 mx-auto h-[520px] max-w-6xl overflow-hidden"
    >
      <div className="animate-aurora-a absolute left-[8%] top-6 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl dark:bg-indigo-600/25" />
      <div className="animate-aurora-b absolute right-[10%] top-16 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl dark:bg-violet-600/20" />
      <div className="animate-aurora-a absolute left-1/2 top-28 h-64 w-96 -translate-x-1/2 rounded-full bg-fuchsia-400/15 blur-3xl dark:bg-indigo-500/15" />
    </div>
  );
}

export function TiltCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 9;
    const rx = (0.5 - py) * 9;
    setTilt({
      rx,
      ry,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const handleLeave = () => {
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`relative overflow-hidden transition-transform duration-200 will-change-transform ${className}`}
      style={{
        transform: tilt.active
          ? `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-3px)`
          : 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)',
      }}
    >
      {/* Subtle glare overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-200"
        style={{
          opacity: tilt.active ? 1 : 0,
          background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(99, 102, 241, 0.14), transparent 60%)`,
        }}
      />
      {children}
    </div>
  );
}

export function MagneticButton({
  children,
  className = '',
  onClick,
  type = 'button',
  disabled = false,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || e.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
    setOffset({ x: dx, y: dy });
  };

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onPointerMove={handleMove}
      onPointerLeave={() => setOffset({ x: 0, y: 0 })}
      className={`btn-shine transition-transform duration-150 ${className}`}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
      }}
    >
      {children}
    </button>
  );
}

export function AnimatedCounter({
  to,
  suffix = '',
  prefix = '',
}: {
  to: number;
  suffix?: string;
  prefix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const start = performance.now();
    const duration = 700;
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(to * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, to]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {value}
      {suffix}
    </span>
  );
}

export function FormatMarquee() {
  const formats = [
    'HEIC / HEIF',
    'JPG / JPEG',
    'PNG (Lossless)',
    'WebP',
    'AVIF',
    'Multi-Page PDF',
    'EXIF / GPS Strip',
    'Exact-KB Compression',
    'Pixel & % Resize',
  ];

  return (
    <div
      aria-label="Supported image formats and capabilities"
      className="relative mt-10 overflow-hidden border-y border-slate-200/80 bg-white/70 py-3 dark:border-zinc-800/80 dark:bg-zinc-900/50"
    >
      <div className="animate-marquee flex w-max items-center gap-8 whitespace-nowrap text-xs font-semibold tracking-wide text-slate-600 dark:text-zinc-400">
        {[...formats, ...formats].map((item, idx) => (
          <span key={`${item}-${idx}`} className="flex items-center gap-8">
            <span>{item}</span>
            <span aria-hidden="true" className="text-indigo-500">
              ·
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function ShimmerProgressBar({ label }: { label?: string }) {
  return (
    <div className="w-48">
      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
        <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600" />
        <div className="animate-shimmer absolute inset-0 bg-gradient-to-r from-transparent via-white/45 to-transparent" />
      </div>
      {label && (
        <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400">{label}</p>
      )}
    </div>
  );
}

export function AnimatedCheckmark() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
      fill="none"
      aria-hidden="true"
    >
      <motion.circle
        cx="10"
        cy="10"
        r="8.5"
        stroke="currentColor"
        strokeWidth="1.6"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      />
      <motion.path
        d="M6.2 10.2 8.7 12.7 13.8 7.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.28, delay: 0.12, ease: 'easeOut' }}
      />
    </svg>
  );
}

export function ScrollReveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.4, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
