import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Pencil, Share2 } from 'lucide-react';
import { motion, useScroll, useSpring, useTransform } from 'motion/react';
import { EditorialEntry } from '../data/candycloverData';
import {
  getUiCopy,
  localizeCategoryLabel,
  SiteLanguage,
} from '../i18n/translations';
import {
  getArticleShareUrl,
  SiteCategoryItem,
} from '../types/cms';
import { EditorialArtwork } from './EditorialArtwork';
import { SequentialUnderlineText } from './SequentialUnderlineText';
import { useTouchBlogSelect } from '../hooks/useTouchBlogSelect';
import { renderRichBodyBlocks } from '../utils/richText';

interface ArticlePageProps {
  entry: EditorialEntry;
  relatedEntries: EditorialEntry[];
  categories?: SiteCategoryItem[];
  lang?: SiteLanguage;
  defaultPhotoCredit?: string;
  isAdmin?: boolean;
  previewMode?: boolean;
  onEditArticle?: (entry: EditorialEntry) => void;
  onBack: () => void;
  backLabel?: string;
  onSelectEntry: (entry: EditorialEntry) => void;
}

export const ArticlePage: React.FC<ArticlePageProps> = ({
  entry,
  relatedEntries,
  categories,
  lang = 'th',
  defaultPhotoCredit = 'Cr. DICE / PRIZE FOR DICE',
  isAdmin = false,
  previewMode = false,
  onEditArticle,
  onBack,
  backLabel,
  onSelectEntry,
}) => {
  const ui = getUiCopy(lang);
  const resolvedBackLabel = backLabel || ui.backToHome;
  const [copied, setCopied] = useState(false);
  const [heroLoaded, setHeroLoaded] = useState(false);
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const heroImgRef = useRef<HTMLImageElement | null>(null);
  const { armedId, handlePointerDown, handleKeyDown, handleActivate } =
    useTouchBlogSelect(onSelectEntry);

  const { scrollYProgress } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start'],
  });

  const smoothHeroProgress = useSpring(scrollYProgress, {
    stiffness: 36,
    damping: 28,
    mass: 0.95,
  });

  useEffect(() => {
    if (heroImgRef.current?.complete && heroImgRef.current.naturalWidth > 0) {
      setHeroLoaded(true);
    } else {
      setHeroLoaded(false);
    }
  }, [entry.id, entry.image]);

  // Fade hero headline, author & scroll indicator out smoothly as user scrolls down
  const titleOpacity = useTransform(smoothHeroProgress, [0, 0.42], [1, 0]);
  const titleTranslateY = useTransform(smoothHeroProgress, [0, 0.48], [0, -36]);
  const bgScale = useTransform(smoothHeroProgress, [0, 0.9], [1, 1.07]);
  const titlePointerEvents = useTransform(titleOpacity, (v) => (v < 0.08 ? 'none' : 'auto'));

  const heroImage =
    entry.image ||
    entry.inlineImage ||
    '/src/assets/images/story_editorial_portrait_1797353476552.jpg';

  const bodyImage = entry.inlineImage || entry.image;

  const handleShare = () => {
    const shareUrl = getArticleShareUrl(entry.id);
    navigator.clipboard?.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <article className="bg-white text-[#111111] overflow-x-clip">
      {/* FULLSCREEN HERO BANNER */}
      <section
        ref={heroSectionRef}
        className={`relative w-full overflow-hidden flex flex-col items-center justify-center bg-[#121016] ${
          previewMode ? 'min-h-[540px] py-20' : 'min-h-[100svh]'
        }`}
      >
        {/* Fullscreen Hero Photography Layer with Measured Editorial Contrast Scrim */}
        <motion.div
          aria-hidden="true"
          className="absolute inset-0 will-change-transform"
          style={previewMode ? undefined : { scale: bgScale }}
        >
          <img
            ref={heroImgRef}
            src={heroImage}
            alt={entry.title}
            referrerPolicy="no-referrer"
            onLoad={() => setHeroLoaded(true)}
            className={`w-full h-full object-cover object-center transition-all duration-[2100ms] ease-[cubic-bezier(0.12,1,0.24,1)] ${
              heroLoaded || previewMode ? 'opacity-85 scale-100' : 'opacity-0 scale-105'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/35 to-black/82" />
        </motion.div>

        {/* Centered Title Block (graceful staggered entrance + fades cleanly on scroll) */}
        <motion.div
          className="relative z-10 max-w-4xl mx-auto px-5 sm:px-8 pt-20 pb-12 text-center flex flex-col items-center gap-5 will-change-transform"
          style={
            previewMode
              ? undefined
              : {
                  opacity: titleOpacity,
                  y: titleTranslateY,
                  pointerEvents: titlePointerEvents,
                }
          }
        >
          <motion.span
            initial={previewMode ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.5, delay: 0.14, ease: [0.12, 1, 0.24, 1] }}
            className="text-xs font-medium tracking-[0.2em] uppercase text-white/80"
          >
            {localizeCategoryLabel(entry.category, categories, lang)}
          </motion.span>

          <motion.h1
            initial={previewMode ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.9, delay: 0.26, ease: [0.12, 1, 0.24, 1] }}
            className="text-2xl sm:text-4xl lg:text-[48px] font-bold text-white leading-[1.3] max-w-3xl text-balance drop-shadow-[0_2px_20px_rgba(0,0,0,0.45)]"
          >
            {entry.title}
          </motion.h1>

          {/* Clean Unboxed Editorial Byline */}
          <motion.div
            initial={previewMode ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.7, delay: 0.42, ease: [0.12, 1, 0.24, 1] }}
            className="flex flex-wrap items-center justify-center gap-2 text-xs text-white/85 pt-2"
          >
            <span className="font-medium text-white">{entry.author}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{entry.date}</span>
            <span aria-hidden="true">·</span>
            <span>{entry.readTime}</span>
          </motion.div>
        </motion.div>

        {/* Bottom-center animated scroll indicator */}
        {!previewMode && (
          <motion.button
            type="button"
            onClick={() =>
              document.getElementById('article-body')?.scrollIntoView({ behavior: 'smooth' })
            }
            aria-label={ui.scrollDownAria}
            className="absolute bottom-7 left-1/2 -translate-x-1/2 z-10 w-6 h-10 rounded-full border border-white/75 flex justify-center pt-2 hover:border-white transition-colors cursor-pointer"
            style={{
              opacity: titleOpacity,
              pointerEvents: titlePointerEvents,
            }}
          >
            <span className="w-1 h-2 rounded-full bg-white animate-bounce" />
          </motion.button>
        )}

        {/* Bottom-left rounded editorial back control */}
        <button
          type="button"
          onClick={onBack}
          className="group absolute bottom-6 left-4 sm:left-8 z-20 inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-black/50 backdrop-blur-md hover:bg-black/80 border border-white/25 text-xs font-medium text-white active:scale-[0.97] transition-all duration-500 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-500 group-hover:-translate-x-0.5" />
          <span>{resolvedBackLabel}</span>
        </button>

        {isAdmin && onEditArticle && !previewMode && (
          <button
            type="button"
            onClick={() => onEditArticle(entry)}
            className="absolute bottom-6 right-4 sm:right-8 z-20 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-[10px] bg-[#111111]/90 hover:bg-[#7C3AED] border border-white/20 text-white text-xs font-medium shadow-lg active:scale-[0.97] transition-all duration-500 cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>{ui.editThisArticle}</span>
          </button>
        )}

        {/* Bottom-right share button */}
        <button
          type="button"
          onClick={handleShare}
          aria-label={ui.shareArticle}
          className={`${
            previewMode ? 'absolute bottom-6 right-5 sm:right-8 z-20' : 'fixed bottom-6 right-5 sm:right-8 z-40'
          } inline-flex items-center justify-center w-11 h-11 rounded-[12px] bg-[#111111] hover:bg-[#7C3AED] text-white border border-white/15 shadow-lg active:scale-[0.95] transition-all duration-500 cursor-pointer`}
        >
          {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
        </button>
      </section>

      {/* ARTICLE EDITORIAL BODY */}
      <section id="article-body" className="bg-white py-14 sm:py-20">
        <div className="max-w-[840px] mx-auto px-4 sm:px-8 space-y-6">
          {/* Bold Lead Heading */}
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 1.6, ease: [0.12, 1, 0.24, 1] }}
            className="text-xl sm:text-[27px] font-bold text-[#111111] leading-[1.42] tracking-tight text-balance"
          >
            {entry.leadHeading || entry.excerpt}
          </motion.h2>

          {/* First 2 Body Paragraphs */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 1.65, delay: 0.14, ease: [0.12, 1, 0.24, 1] }}
            className="space-y-5 text-[15px] sm:text-base text-[#27272A] leading-[1.88]"
          >
            {renderRichBodyBlocks(entry.body.slice(0, 2))}
          </motion.div>

          {/* Bilingual Lyrics Block (if applicable) */}
          {(entry.originalLyrics || entry.thaiLyrics) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 py-3">
              {entry.originalLyrics && (
                <div className="p-5 rounded-lg bg-[#FAF8FF] border border-purple-100 space-y-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    {ui.songInfoHeading}
                  </div>
                  {entry.originalLyrics.map((block, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="text-xs text-[#7C3AED] font-semibold">{block.label}</div>
                      {block.lines.map((line, lIdx) => (
                        <p key={lIdx} className="text-sm text-neutral-800 leading-relaxed">
                          {line}
                        </p>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              {entry.thaiLyrics && (
                <div className="p-5 rounded-lg bg-[#FAF8FF] border border-purple-100 space-y-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    {ui.linerNotesHeading}
                  </div>
                  {entry.thaiLyrics.map((block, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="text-xs text-[#7C3AED] font-semibold">{block.label}</div>
                      {block.lines.map((line, lIdx) => (
                        <p key={lIdx} className="text-sm text-[#111111] leading-relaxed">
                          {line}
                        </p>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Centered Mid-Article Photo + Muted Caption */}
          {bodyImage && (
            <motion.figure
              initial={{ opacity: 0, y: 26, scale: 0.992 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.04 }}
              transition={{ duration: 1.9, ease: [0.12, 1, 0.24, 1] }}
              className="my-12 sm:-mx-10 lg:-mx-20 space-y-3"
            >
              <div className="group w-full aspect-[4/3] sm:aspect-[16/10] rounded-[26px] overflow-hidden isolate bg-[#F4F4F5] ring-1 ring-black/[0.06]">
                <div className="w-full h-full will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.09]">
                  <EditorialArtwork
                    image={bodyImage}
                    alt={entry.inlineCaption || entry.title}
                  />
                </div>
              </div>
              <figcaption className="text-xs text-neutral-500 text-center">
                {entry.inlineCaption || defaultPhotoCredit}
              </figcaption>
            </motion.figure>
          )}

          {/* Remaining Body Paragraphs */}
          {entry.body.length > 2 && (
            <div className="space-y-5 text-[15px] sm:text-base text-[#27272A] leading-[1.88]">
              {renderRichBodyBlocks(entry.body.slice(2))}
            </div>
          )}

          {/* Flat Editorial ICYMI Callout Boxes matching reference article */}
          {entry.callouts?.map((callout, idx) => (
            <div
              key={idx}
              className="my-7 rounded-[18px] bg-[#F5F2FA] px-5 sm:px-7 py-5 space-y-3"
            >
              <div className="text-sm sm:text-[15px] font-semibold text-[#111111] text-center underline decoration-neutral-400 underline-offset-4">
                {callout.title}
              </div>
              <p className="text-sm sm:text-[15px] text-[#3F3F46] leading-[1.8]">
                {callout.body}
              </p>
            </div>
          ))}

          {/* Plain Editorial Bullet List matching reference */}
          {entry.bulletHighlights && entry.bulletHighlights.length > 0 && (
            <ul className="my-6 space-y-3 pl-5 list-disc marker:text-[#111111] text-[15px] sm:text-base text-[#27272A] leading-[1.85]">
              {entry.bulletHighlights.map((item, idx) => (
                <li key={idx}>
                  <span className="font-semibold text-[#111111] underline decoration-neutral-400 underline-offset-2">
                    {item.bold}
                  </span>{' '}
                  {item.text}
                </li>
              ))}
            </ul>
          )}

          {/* Rounded Tactile Back & Share Controls */}
          <div className="pt-8 mt-10 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={onBack}
              className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-white border border-neutral-200 hover:border-[#111111] hover:bg-neutral-50 text-xs font-medium text-[#111111] active:scale-[0.97] transition-all duration-500 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-500 group-hover:-translate-x-0.5" />
              <span>{resolvedBackLabel}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[10px] bg-[#111111] hover:bg-[#7C3AED] text-xs font-medium text-white active:scale-[0.97] transition-all duration-500 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copied ? ui.copiedLink : ui.shareArticle}</span>
            </button>
          </div>
        </div>
      </section>

      {/* RELATED STORIES STRIP */}
      {relatedEntries.length > 0 && (
        <section className="w-full bg-[#FAFAFA] border-t border-neutral-200 py-14 sm:py-20">
          <div className="w-full px-3 sm:px-5 lg:px-6 xl:px-7 space-y-7">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold tracking-tight text-[#111111]">
                {ui.relatedArticles}
              </h3>
              <button
                type="button"
                onClick={onBack}
                className="group inline-flex items-center gap-2 px-4 py-2 rounded-[10px] border border-neutral-200 bg-white text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white hover:border-[#111111] active:scale-[0.97] transition-all duration-500 cursor-pointer"
              >
                <span>{ui.viewAll}</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-500 group-hover:translate-x-0.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-5">
              {relatedEntries.slice(0, 3).map((rel, idx) => (
                <motion.button
                  key={rel.id}
                  type="button"
                  initial={{ opacity: 0, y: 24, scale: 0.992 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.02 }}
                  transition={{
                    duration: 1.85,
                    delay: idx * 0.18,
                    ease: [0.12, 1, 0.24, 1],
                  }}
                  data-blog-card-id={rel.id}
                  data-armed={armedId === rel.id ? 'true' : 'false'}
                  onPointerDown={handlePointerDown}
                  onKeyDown={handleKeyDown}
                  onClick={() => handleActivate(rel)}
                  className="group text-left bg-white rounded-[24px] overflow-hidden isolate border border-neutral-200/80 hover:border-neutral-400 data-[armed=true]:border-neutral-400 transition-colors duration-700 cursor-pointer flex flex-col"
                >
                  <div className="aspect-[4/3.3] w-full overflow-hidden bg-neutral-100">
                    <div className="w-full h-full will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
                      <EditorialArtwork
                        image={rel.image}
                        alt={rel.title}
                      />
                    </div>
                  </div>
                  <div className="p-5 sm:p-6 space-y-2.5 flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                        {localizeCategoryLabel(rel.category, categories, lang)}
                      </div>
                      <h4 className="text-[17px] sm:text-[19px] font-semibold text-[#111111] group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors duration-700 leading-[1.46]">
                        <SequentialUnderlineText text={rel.title} />
                      </h4>
                    </div>
                    <div className="text-xs text-neutral-500 pt-1">
                      {rel.author} · {rel.date}
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
};
