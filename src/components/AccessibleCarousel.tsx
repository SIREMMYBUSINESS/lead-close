import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';

export interface CarouselSlide {
  id: string;
  content: React.ReactNode;
  ariaLabel: string;
}

interface AccessibleCarouselProps {
  slides: CarouselSlide[];
  autoPlay?: boolean;
  intervalMs?: number;
  className?: string;
}

export const AccessibleCarousel: React.FC<AccessibleCarouselProps> = ({
  slides,
  autoPlay = false,
  intervalMs = 5000,
  className = '',
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const slideRegionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const goToSlide = useCallback((index: number) => {
    setCurrentIndex(((index % slides.length) + slides.length) % slides.length);
  }, [slides.length]);

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (!isPlaying || prefersReducedMotion || slides.length <= 1) return;
    const timer = setInterval(nextSlide, intervalMs);
    return () => clearInterval(timer);
  }, [isPlaying, prefersReducedMotion, intervalMs, nextSlide, slides.length]);

  useEffect(() => {
    if (slideRegionRef.current) {
      slideRegionRef.current.setAttribute('aria-live', isPlaying ? 'off' : 'polite');
    }
  }, [isPlaying]);

  if (slides.length === 0) return null;

  return (
    <section
      className={`relative ${className}`}
      aria-label="Image carousel"
      aria-roledescription="carousel"
    >
      <div
        ref={slideRegionRef}
        className="relative overflow-hidden rounded-xl"
        aria-live="polite"
        aria-atomic="false"
      >
        <div
          className="flex transition-transform duration-300 ease-in-out"
          style={{ transform: `translateX(-${currentIndex * 100}%)` }}
          role="list"
        >
          {slides.map((slide, index) => (
            <div
              key={slide.id}
              className="w-full flex-shrink-0"
              role="listitem"
              aria-label={slide.ariaLabel}
              aria-hidden={index !== currentIndex}
              tabIndex={index === currentIndex ? 0 : -1}
            >
              {slide.content}
            </div>
          ))}
        </div>
      </div>

      <button
        onClick={prevSlide}
        className="absolute left-2 top-1/2 -translate-y-1/2 z-10 p-2 bg-gray-800/80 hover:bg-gray-700 rounded-full text-white transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-blue-500"
        aria-label="Previous slide"
        aria-controls="carousel-slides"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      <button
        onClick={nextSlide}
        className="absolute right-2 top-1/2 -translate-y-1/2 z-10 p-2 bg-gray-800/80 hover:bg-gray-700 rounded-full text-white transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-blue-500"
        aria-label="Next slide"
        aria-controls="carousel-slides"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {autoPlay && (
        <button
          onClick={() => setIsPlaying(!isPlaying)}
          className="absolute top-2 right-2 z-10 p-2 bg-gray-800/80 hover:bg-gray-700 rounded-full text-white transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label={isPlaying ? 'Pause auto-rotation' : 'Play auto-rotation'}
          aria-pressed={!isPlaying}
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </button>
      )}

      <div
        className="flex justify-center gap-2 mt-4"
        role="tablist"
        aria-label="Slide navigation"
      >
        {slides.map((slide, index) => (
          <button
            key={slide.id}
            onClick={() => goToSlide(index)}
            role="tab"
            aria-selected={index === currentIndex}
            aria-label={`Go to slide ${index + 1}: ${slide.ariaLabel}`}
            className={`w-2.5 h-2.5 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
              index === currentIndex
                ? 'bg-blue-500 w-8'
                : 'bg-gray-600 hover:bg-gray-500'
            }`}
          />
        ))}
      </div>

      <div className="sr-only" aria-hidden="true">
        Slide {currentIndex + 1} of {slides.length}
      </div>
    </section>
  );
};

export default AccessibleCarousel;
