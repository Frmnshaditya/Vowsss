import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { MonochromeImage } from './MonochromeImage';

interface VentureImageCarouselProps {
  images: string[];
  alt: string;
  surface?: 'dark' | 'light';
  frameClassName?: string;
  intervalMs?: number;
  priority?: boolean;
  hoverZoom?: boolean;
}

export function VentureImageCarousel({
  images,
  alt,
  surface = 'light',
  frameClassName = 'h-[460px] w-full max-w-[260px] bg-white border border-[#D4D4D4] sm:h-[520px] sm:max-w-[290px]',
  intervalMs = 3400,
  priority = false,
  hoverZoom = false,
}: VentureImageCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const total = images.length;

  useEffect(() => {
    if (total <= 1 || isPaused || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [total, isPaused, prefersReducedMotion, intervalMs]);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % total);
  };

  const currentSrc = images[activeIndex] ?? images[0];
  const isDark = surface === 'dark';

  const padIndex = (idx: number) => (idx + 1 < 10 ? `0${idx + 1}` : `${idx + 1}`);

  return (
    <div
      className="flex w-full flex-col items-center gap-4"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="relative flex w-full items-center justify-center">
        {total > 1 && (
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Lihat tema sebelumnya"
            className={`absolute left-0 z-10 inline-flex h-9 w-9 items-center justify-center border transition-colors sm:left-2 ${
              isDark
                ? 'border-[#1b3a40] bg-[#040d0f]/90 text-white/80 hover:border-[#5ce1e6] hover:text-[#5ce1e6]'
                : 'border-[#D4D4D4] bg-white/95 text-black/75 hover:border-black hover:text-black'
            }`}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}

        <div className={`relative overflow-hidden ${frameClassName}`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSrc}
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="h-full w-full"
            >
              <MonochromeImage
                src={currentSrc}
                alt={`${alt} — Tema ${activeIndex + 1}`}
                priority={priority || activeIndex === 0}
                hoverZoom={hoverZoom}
                className="h-full w-full bg-transparent"
                imgClassName="object-contain"
              />
            </motion.div>
          </AnimatePresence>
        </div>

        {total > 1 && (
          <button
            type="button"
            onClick={handleNext}
            aria-label="Lihat tema berikutnya"
            className={`absolute right-0 z-10 inline-flex h-9 w-9 items-center justify-center border transition-colors sm:right-2 ${
              isDark
                ? 'border-[#1b3a40] bg-[#040d0f]/90 text-white/80 hover:border-[#5ce1e6] hover:text-[#5ce1e6]'
                : 'border-[#D4D4D4] bg-white/95 text-black/75 hover:border-black hover:text-black'
            }`}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>

      {total > 1 && (
        <div className="flex items-center gap-3">
          <span
            className={`font-display text-[11px] tabular-nums tracking-[0.18em] ${
              isDark ? 'text-[#5ce1e6]' : 'text-[#171717]'
            }`}
          >
            {padIndex(activeIndex)} / {padIndex(total - 1)}
          </span>
          <div className="flex items-center gap-1.5">
            {images.map((src, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={src}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Pilih tema ${idx + 1}`}
                  aria-pressed={active}
                  className={`h-1.5 transition-all duration-300 ${
                    active
                      ? isDark
                        ? 'w-5 bg-[#5ce1e6]'
                        : 'w-5 bg-black'
                      : isDark
                        ? 'w-2 bg-white/25 hover:bg-white/50'
                        : 'w-2 bg-black/20 hover:bg-black/45'
                  }`}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
