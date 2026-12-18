import React, { useMemo, useRef } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'motion/react';

interface ManifestoQuoteSectionProps {
  quote?: string;
}

interface QuoteTokenProps {
  text: string;
  index: number;
  total: number;
  scrollYProgress: ReturnType<typeof useScroll>['scrollYProgress'];
}

const QuoteToken: React.FC<QuoteTokenProps> = ({
  text,
  index,
  total,
  scrollYProgress,
}) => {
  // Overlapping progressive illumination using compositor-only opacity (no CSS transition fighting Motion)
  const revealSpan = 0.24;
  const maxStart = Math.max(0.08, 0.92 - revealSpan);
  const progressStart = total <= 1 ? 0 : (index / (total - 1)) * maxStart;
  const progressEnd = Math.min(1, progressStart + revealSpan);

  const startOpacity = index === 0 ? 0.35 : 0.16;
  const opacity = useTransform(
    scrollYProgress,
    [progressStart, progressEnd],
    [startOpacity, 1]
  );

  return (
    <motion.span style={{ opacity }} className="text-[#111111] will-change-[opacity]">
      {text}
    </motion.span>
  );
};

function segmentLine(line: string): string[] {
  try {
    const SegmenterCtor = (Intl as unknown as {
      Segmenter?: new (
        locale: string,
        opts: { granularity: 'word' | 'grapheme' }
      ) => { segment: (input: string) => Iterable<{ segment: string }> };
    }).Segmenter;

    if (SegmenterCtor) {
      const segmenter = new SegmenterCtor('th', { granularity: 'word' });
      const segs = Array.from(segmenter.segment(line), (s) => s.segment);
      if (segs.length > 0) return segs;
    }
  } catch {
    // Fallback to whitespace / phrase splitting
  }
  return line.split(/(\s+)/).filter(Boolean);
}

export const ManifestoQuoteSection: React.FC<ManifestoQuoteSectionProps> = ({
  quote = '“เพราะเราไม่มีช้อยส์ไม่สำเร็จ\nเราต้องสำเร็จให้ได้สักทาง”',
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 88%', 'center 38%'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 42,
    damping: 30,
    mass: 0.95,
  });

  const hairlineScaleY = useTransform(smoothProgress, [0, 0.45], [0.35, 1]);
  const hairlineOpacity = useTransform(smoothProgress, [0, 0.35], [0.35, 0.75]);
  const quoteY = useTransform(smoothProgress, [0, 0.85], [20, 0]);

  const { lines, totalTokens } = useMemo(() => {
    const rawLines = quote.replace(/\r\n/g, '\n').split('\n');
    let runningIndex = 0;
    const parsedLines = rawLines.map((line) =>
      segmentLine(line).map((text) => {
        const isWhitespace = /^\s+$/.test(text);
        const tokenIndex = isWhitespace ? -1 : runningIndex++;
        return { text, tokenIndex };
      })
    );
    return { lines: parsedLines, totalTokens: runningIndex };
  }, [quote]);

  return (
    <section
      ref={sectionRef}
      aria-label="PRIZE FOR DICE Editorial Statement"
      className="bg-white pt-6 pb-12 sm:pb-20"
    >
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 flex flex-col items-center">
        {/* Centered thin vertical editorial hairline */}
        <motion.div
          aria-hidden="true"
          style={{ scaleY: hairlineScaleY, opacity: hairlineOpacity, originY: 0 }}
          className="w-px h-24 sm:h-32 bg-[#111111] mb-12 sm:mb-16 will-change-transform"
        />

        <motion.blockquote
          style={{ y: quoteY }}
          className="max-w-[1040px] mx-auto text-center font-medium text-[clamp(1.55rem,3.4vw,3.15rem)] leading-[1.55] tracking-[-0.015em] will-change-transform"
        >
          {lines.map((lineTokens, lineIdx) => (
            <span key={lineIdx} className="block">
              {lineTokens.map((token, tIdx) =>
                token.tokenIndex === -1 ? (
                  <React.Fragment key={`${lineIdx}-${tIdx}`}>{token.text}</React.Fragment>
                ) : (
                  <QuoteToken
                    key={`${lineIdx}-${tIdx}-${token.text}`}
                    text={token.text}
                    index={token.tokenIndex}
                    total={totalTokens}
                    scrollYProgress={smoothProgress}
                  />
                )
              )}
            </span>
          ))}
        </motion.blockquote>
      </div>
    </section>
  );
};
