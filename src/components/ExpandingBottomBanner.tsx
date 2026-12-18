import React, { useRef } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'motion/react';

interface ExpandingBottomBannerProps {
  kicker?: string;
  lineOne?: string;
  lineTwoPrefix?: string;
  lineTwoAccent?: string;
}

export const ExpandingBottomBanner: React.FC<ExpandingBottomBannerProps> = ({
  kicker = 'www.prizefordice.com',
  lineOne = "7 8 9 LET'S ROLL",
  lineTwoPrefix = 'สวัสดีครับพวกเรา',
  lineTwoAccent = 'DICE',
}) => {
  const containerRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end end'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 34,
    damping: 28,
    mass: 1.05,
  });

  // Gradually expand from a compact centered lockup into a full-viewport showcase
  const bannerScale = useTransform(smoothProgress, [0.05, 0.86], [0.64, 1]);
  const bannerOpacity = useTransform(smoothProgress, [0.04, 0.42, 0.86], [0.2, 0.92, 1]);
  const lockupScale = useTransform(smoothProgress, [0.08, 0.9], [0.84, 1.04]);
  const kickerY = useTransform(smoothProgress, [0.1, 0.82], [28, 0]);

  return (
    <section
      ref={containerRef}
      aria-label="7 8 9 LET'S ROLL Fullscreen Showcase"
      className="relative h-[160svh] w-full bg-transparent"
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex flex-col items-center justify-center px-4 sm:px-8 lg:px-12 bg-transparent">
        <motion.div
          style={{
            scale: bannerScale,
            opacity: bannerOpacity,
          }}
          className="w-full mx-auto flex flex-col items-center justify-center text-center gap-6 sm:gap-8 will-change-transform bg-transparent"
        >
          {/* Clean Editorial Kicker flanked by Hairlines */}
          <motion.div
            style={{ y: kickerY }}
            className="inline-flex items-center gap-4 text-xs sm:text-[13px] font-medium tracking-[0.2em] text-neutral-500"
          >
            <span aria-hidden="true" className="w-7 sm:w-10 h-px bg-neutral-300" />
            <span>{kicker}</span>
            <span aria-hidden="true" className="w-7 sm:w-10 h-px bg-neutral-300" />
          </motion.div>

          {/* Giant Expanding All-Bold Lockup */}
          <motion.div
            style={{ scale: lockupScale }}
            className="w-full flex flex-col items-center justify-center gap-3 sm:gap-4 will-change-transform select-none"
          >
            <div className="w-full font-extrabold tracking-[-0.02em] text-[#111111] text-[clamp(1.5rem,7vw,6.8rem)] leading-[1.04] whitespace-nowrap">
              {lineOne}
            </div>

            <div className="w-full font-extrabold tracking-[-0.015em] text-[#111111] text-[clamp(1.25rem,5.4vw,5.4rem)] leading-[1.15] whitespace-nowrap">
              {lineTwoPrefix}{' '}
              <span className="text-[#7C3AED]">{lineTwoAccent}</span>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
};
