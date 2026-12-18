import React, { useEffect, useRef } from 'react';
import { ALWAYS_VECTOR_PATH } from './alwaysVectorPath';

interface MarqueeRowProps {
  text: string;
  speed?: 'slower' | 'slow';
  size?: 'sm' | 'lg';
  highlight?: boolean;
  subtle?: boolean;
  onClick?: () => void;
}

/**
 * Minimal architectural diamond divider inspired by print zine colophons
 */
const SpinningPrismEmblem: React.FC<{
  className?: string;
  outlined?: boolean;
  reverse?: boolean;
}> = ({ className = '', outlined = false, reverse = false }) => {
  const spinClass = reverse ? 'animate-spin-slow-reverse' : 'animate-spin-slow';

  if (outlined) {
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className={`w-[0.46em] h-[0.46em] shrink-0 ${spinClass} ${className}`}
        fill="none"
      >
        <rect
          x="14"
          y="14"
          width="36"
          height="36"
          rx="6"
          transform="rotate(45 32 32)"
          stroke="#F3E8FF"
          strokeWidth="2.9"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={`w-[0.46em] h-[0.46em] shrink-0 ${spinClass} ${className}`}
      fill="none"
    >
      <rect
        x="14"
        y="14"
        width="36"
        height="36"
        rx="7"
        transform="rotate(45 32 32)"
        fill="#7C3AED"
      />
      <circle cx="32" cy="32" r="4.5" fill="#FFFFFF" />
    </svg>
  );
};

const DiceWordmarkSvg: React.FC<{ outlined?: boolean }> = ({ outlined = false }) => {
  if (!outlined) {
    return (
      <span className="relative inline-flex items-center justify-center w-[2.18em] h-[0.97em] overflow-hidden shrink-0 translate-y-[0.02em]">
        <img
          src="/assets/aistudio/70a3b3a5-ffc0-45a9-93bd-d0d6a72cd7d1_8704abc2.png"
          alt="DICE"
          referrerPolicy="no-referrer"
          className="max-w-none w-[2.84em] h-[1.42em] -translate-y-[0.057em] object-contain select-none pointer-events-none"
        />
      </span>
    );
  }

  return (
    <svg
      viewBox="0 0 1340 593"
      aria-hidden="true"
      className="w-[2.18em] h-[0.97em] inline-block shrink-0 translate-y-[0.02em]"
      fill="none"
    >
      <g
        fill="none"
        stroke="rgba(255,255,255,0.98)"
        strokeWidth="4.2"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {/* D matching exact 1340x593 asset proportions */}
        <path
          fillRule="evenodd"
          d="M 14 38 L 208 38 C 324 38 372 132 372 296 C 372 460 324 559 208 559 L 14 559 Q 1 559 1 546 L 1 51 Q 1 38 14 38 Z M 115 152 L 115 446 L 208 446 C 248 446 268 392 268 296 C 268 200 248 152 208 152 Z"
        />
        {/* i slanted dot and matching stem */}
        <path d="M 374 18 L 496 2 Q 506 1 506 11 L 506 108 L 375 162 Z" />
        <path d="M 375 180 L 506 124 L 506 546 Q 506 559 494 559 L 384 559 Q 372 559 372 546 Z" />
        {/* C hexagon with open notch */}
        <path d="M 514 152 L 752 10 Q 773 1 794 10 L 1025 150 Q 1033 156 1033 166 L 1033 246 Q 1033 256 1023 256 L 936 256 Q 926 256 926 246 L 926 206 L 773 118 L 604 214 L 604 384 L 773 480 L 926 392 L 926 352 Q 926 342 936 342 L 1023 342 Q 1033 342 1033 352 L 1033 432 Q 1033 442 1025 448 L 794 582 Q 773 591 752 582 L 514 444 Q 506 438 506 428 L 506 166 Q 506 158 514 152 Z" />
        {/* E split upper L, center floating block, lower L */}
        <path d="M 1044 38 L 1326 38 Q 1338 38 1338 50 L 1338 141 Q 1338 153 1326 153 L 1154 153 L 1154 238 Q 1154 248 1144 248 L 1044 248 Q 1033 248 1033 238 L 1033 50 Q 1033 38 1044 38 Z" />
        <path d="M 1162 256 L 1283 256 Q 1293 256 1293 266 L 1293 328 Q 1293 338 1283 338 L 1162 338 Q 1152 338 1152 328 L 1152 266 Q 1152 256 1162 256 Z" />
        <path d="M 1044 347 L 1144 347 Q 1154 347 1154 357 L 1154 446 L 1320 446 Q 1330 446 1330 456 L 1330 547 Q 1330 559 1318 559 L 1044 559 Q 1033 559 1033 547 L 1033 357 Q 1033 347 1044 347 Z" />
      </g>
    </svg>
  );
};

export const AlwaysWordmarkSvg: React.FC<{ outlined?: boolean }> = ({
  outlined = false,
}) => {
  return (
    <span className="relative inline-block w-[3.86em] h-[0.89em] shrink-0 overflow-visible select-none pointer-events-none">
      <svg
        viewBox="0 0 534 190"
        aria-label="ALWAYS"
        className="absolute left-0 top-[0.03em] w-full h-auto overflow-visible"
        fill="none"
      >
        <path
          d={ALWAYS_VECTOR_PATH}
          fillRule="evenodd"
          clipRule="evenodd"
          fill={outlined ? 'none' : '#111111'}
          stroke={outlined ? 'rgba(255,255,255,0.98)' : 'none'}
          strokeWidth={outlined ? 2.55 : undefined}
          vectorEffect={outlined ? 'non-scaling-stroke' : undefined}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
};

export const EditorialAccentPhrase: React.FC<{
  text: string;
  outlined?: boolean;
  prefixText?: string;
}> = ({ text, outlined = false, prefixText = 'FOR' }) => {
  if (text !== 'ALWAYS FOR DICE') {
    return <span>{text}</span>;
  }

  return (
    <span className="inline-flex items-baseline gap-[0.16em] whitespace-nowrap flex-nowrap">
      {/* Extracted crisp vector ALWAYS calligraphic lettering */}
      <AlwaysWordmarkSvg outlined={outlined} />

      {/* Condensed bold italic prefix (default: FOR) */}
      <span
        className="inline-block uppercase italic font-extrabold text-[0.68em] tracking-[0.01em] leading-none shrink-0"
        style={{
          fontFamily: "'Barlow Condensed', sans-serif",
          color: outlined ? 'transparent' : '#111111',
          WebkitTextStroke: outlined ? '2.2px rgba(255,255,255,0.98)' : undefined,
          paintOrder: outlined ? 'stroke fill' : undefined,
        }}
      >
        {prefixText}
      </span>

      {/* Geometric slanted royal-purple DICE with diagonal speed-cuts */}
      <DiceWordmarkSvg outlined={outlined} />
    </span>
  );
};

export const MarqueeRow: React.FC<MarqueeRowProps> = ({
  text,
  speed = 'slower',
  size = 'lg',
  highlight = false,
  subtle = false,
  onClick,
}) => {
  const items = [0, 1, 2, 3, 4, 5];

  const textSizeClass =
    size === 'sm'
      ? 'text-[clamp(1.35rem,2.4vw,2.3rem)]'
      : 'text-[clamp(2.5rem,4.8vw,4.75rem)]';
  const iconSizeClass =
    size === 'sm'
      ? 'text-[clamp(1.1rem,1.7vw,1.65rem)]'
      : 'text-[clamp(1.85rem,3.2vw,3.1rem)]';

  return (
    <div
      className={`cc-marquee-group relative w-full overflow-x-clip overflow-y-visible select-none ${
        highlight ? 'pt-2 pb-12 sm:pb-16' : 'py-2'
      }`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      <div
        className={`flex w-max items-center ${
          speed === 'slower' ? 'animate-marquee-ltr' : 'animate-marquee-rtl'
        } ${onClick ? 'cursor-pointer' : ''}`}
      >
        {[0, 1].map((dup) => (
          <div key={dup} className="flex items-center shrink-0">
            {items.map((idx) => (
              <div key={`${dup}-${idx}`} className="flex items-center shrink-0">
                <span
                  className={`${
                    highlight
                      ? 'font-bold tracking-[-0.03em]'
                      : subtle
                        ? 'cc-outline-text-subtle font-medium tracking-[0.06em]'
                        : 'cc-outline-text font-semibold'
                  } ${textSizeClass} leading-none whitespace-nowrap px-4`}
                >
                  {highlight ? <EditorialAccentPhrase text={text} /> : text}
                </span>
                <span
                  aria-hidden="true"
                  className={`inline-flex items-center justify-center ${iconSizeClass} px-3`}
                >
                  <SpinningPrismEmblem reverse={speed === 'slower'} />
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

interface ScrollStoryMarqueeProps {
  topText?: string;
  bottomText?: string;
  bottomRightPrefix?: string;
  children?: React.ReactNode;
}

/**
 * White-background overlapping dual-marquee section:
 * - Row 1 (PRIZE FOR DICE): compact understated editorial kicker
 * - Row 2 (ALWAYS FOR DICE): crisp high-contrast black + vibrant purple gradient typography
 * - Separated by rotating geometric prism emblems
 * - Idle: Row 1 glides slowly LEFT while Row 2 glides slowly RIGHT (opposite directions).
 * - Scroll: both rows respond smoothly in opposing directions with exponential inertia damping.
 */
export const ScrollStoryMarqueeSection: React.FC<ScrollStoryMarqueeProps> = ({
  topText = 'PRIZE FOR DICE',
  bottomText = 'ALWAYS FOR DICE',
  bottomRightPrefix = 'FOR',
  children,
}) => {
  const topSolidRef = useRef<HTMLDivElement | null>(null);
  const topOutlineRef = useRef<HTMLDivElement | null>(null);
  const bottomSolidRef = useRef<HTMLDivElement | null>(null);
  const bottomOutlineRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastScrollY = window.scrollY;

    // Two-stage smoothed scroll velocity (px/sec) for silky inertia across all refresh rates
    let targetScrollVelocity = 0;
    let smoothScrollVelocity = 0;

    let topOffset = 0;
    let bottomOffset = 0;
    let topHalf = topSolidRef.current ? topSolidRef.current.scrollWidth / 2 : 1200;
    let bottomHalf = bottomSolidRef.current ? bottomSolidRef.current.scrollWidth / 2 : 1200;

    // Lively, smooth idle drift (px/sec): top moves LEFT (-), bottom moves RIGHT (+)
    const topIdleSpeed = -58;
    const bottomIdleSpeed = 76;

    const measureTracks = () => {
      if (topSolidRef.current && topSolidRef.current.scrollWidth > 0) {
        topHalf = topSolidRef.current.scrollWidth / 2;
      }
      if (bottomSolidRef.current && bottomSolidRef.current.scrollWidth > 0) {
        bottomHalf = bottomSolidRef.current.scrollWidth / 2;
      }
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measureTracks) : null;
    if (resizeObserver) {
      if (topSolidRef.current) resizeObserver.observe(topSolidRef.current);
      if (bottomSolidRef.current) resizeObserver.observe(bottomSolidRef.current);
    }

    document.fonts?.ready.then(measureTracks).catch(() => {});

    const handleScroll = () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY;
      lastScrollY = currentY;
      targetScrollVelocity += delta * 1.45;
      targetScrollVelocity = Math.max(-135, Math.min(135, targetScrollVelocity));
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', measureTracks, { passive: true });

    const wrapOffset = (val: number, halfWidth: number) => {
      if (halfWidth <= 0) return 0;
      return (((val % halfWidth) + halfWidth) % halfWidth) - halfWidth;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Exponential decay keeps motion smooth and identical on 60Hz, 120Hz, and 144Hz screens
      targetScrollVelocity *= Math.exp(-dt * 3.4);
      if (Math.abs(targetScrollVelocity) < 0.05) targetScrollVelocity = 0;

      const blend = 1 - Math.exp(-dt * 5.2);
      smoothScrollVelocity += (targetScrollVelocity - smoothScrollVelocity) * blend;
      if (Math.abs(smoothScrollVelocity) < 0.05 && targetScrollVelocity === 0) {
        smoothScrollVelocity = 0;
      }

      // Opposite directions both at rest and during scroll
      topOffset += (topIdleSpeed - smoothScrollVelocity * 0.7) * dt;
      bottomOffset += (bottomIdleSpeed + smoothScrollVelocity * 1.0) * dt;

      const wrappedTop = wrapOffset(topOffset, topHalf);
      const wrappedBottom = wrapOffset(bottomOffset, bottomHalf);

      const topTransform = `translate3d(${wrappedTop.toFixed(2)}px, 0, 0)`;
      const bottomTransform = `translate3d(${wrappedBottom.toFixed(2)}px, 0, 0)`;

      if (topSolidRef.current) topSolidRef.current.style.transform = topTransform;
      if (topOutlineRef.current) topOutlineRef.current.style.transform = topTransform;
      if (bottomSolidRef.current) bottomSolidRef.current.style.transform = bottomTransform;
      if (bottomOutlineRef.current) bottomOutlineRef.current.style.transform = bottomTransform;

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', measureTracks);
    };
  }, [topText, bottomText, bottomRightPrefix]);

  const renderTrackItems = (label: string, outlined: boolean, isTopRow: boolean) => {
    const repeats = [0, 1, 2, 3, 4, 5];
    const textClass = isTopRow
      ? 'text-[clamp(1.5rem,3.4vw,3rem)] font-medium tracking-[0.12em]'
      : 'text-[clamp(3.6rem,9.2vw,8.4rem)] font-bold tracking-[-0.035em]';
    const iconClass = isTopRow
      ? 'text-[clamp(1.25rem,2.4vw,2.2rem)]'
      : 'text-[clamp(2.4rem,5vw,4.5rem)]';

    return (
      <>
        {[0, 1].map((dup) => (
          <div key={dup} className="flex items-center shrink-0">
            {repeats.map((i) => (
              <div key={`${dup}-${i}`} className="flex items-center shrink-0">
                <span
                  className={`${textClass} leading-[0.96] whitespace-nowrap px-4 sm:px-6`}
                  style={
                    outlined
                      ? isTopRow
                        ? {
                            color: 'transparent',
                            WebkitTextStroke: '1.85px #FFFFFF',
                          }
                        : undefined
                      : isTopRow
                        ? {
                            color: '#71717A',
                          }
                        : undefined
                  }
                >
                  {isTopRow ? (
                    label
                  ) : (
                    <EditorialAccentPhrase
                      text={label}
                      outlined={outlined}
                      prefixText={bottomRightPrefix}
                    />
                  )}
                </span>
                <span className={`inline-flex items-center justify-center ${iconClass} px-3 sm:px-5`}>
                  <SpinningPrismEmblem outlined={outlined} reverse={isTopRow} />
                </span>
              </div>
            ))}
          </div>
        ))}
      </>
    );
  };

  return (
    <section
      id="story"
      className="relative bg-transparent text-[#111111] overflow-x-clip overflow-y-visible pt-10 sm:pt-14 pb-20 sm:pb-28"
    >
      <div className="relative">
        {/* Layer 1 (Solid text behind cards) */}
        <div className="relative z-0 select-none overflow-x-clip overflow-y-visible">
          <div className="overflow-x-clip overflow-y-visible py-1">
            <div ref={topSolidRef} className="flex w-max will-change-transform backface-hidden">
              {renderTrackItems(topText, false, true)}
            </div>
          </div>
          <div className="overflow-x-clip overflow-y-visible pt-8 sm:pt-10 lg:pt-12 pb-[clamp(3.75rem,6.8vw,6rem)]">
            <div ref={bottomSolidRef} className="flex w-max will-change-transform backface-hidden">
              {renderTrackItems(bottomText, false, false)}
            </div>
          </div>
        </div>

        {/* Layer 2 (Synchronized hollow outline text overlapping top of cards) */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-20 select-none overflow-x-clip overflow-y-visible"
          aria-hidden="true"
        >
          <div className="overflow-x-clip overflow-y-visible py-1">
            <div ref={topOutlineRef} className="flex w-max will-change-transform backface-hidden">
              {renderTrackItems(topText, true, true)}
            </div>
          </div>
          <div className="overflow-x-clip overflow-y-visible pt-8 sm:pt-10 lg:pt-12 pb-[clamp(3.75rem,6.8vw,6rem)]">
            <div
              ref={bottomOutlineRef}
              className="flex w-max will-change-transform backface-hidden [filter:drop-shadow(0_0_1px_rgba(17,17,17,0.72))_drop-shadow(0_2px_6px_rgba(17,17,17,0.38))]"
            >
              {renderTrackItems(bottomText, true, false)}
            </div>
          </div>
        </div>

        {/* Main Story Grid overlapping the lower edge of Row 2 */}
        <div className="relative z-10 -mt-[clamp(5rem,10vw,9.25rem)]">{children}</div>
      </div>
    </section>
  );
};
