import React, { useMemo } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { EditorialEntry } from '../data/candycloverData';
import { getUiCopy, SiteLanguage } from '../i18n/translations';
import { EditorialArtwork } from './EditorialArtwork';
import { AdminCardOverlay } from './InlineEditControls';
import { SequentialUnderlineText } from './SequentialUnderlineText';
import { useTouchBlogSelect } from '../hooks/useTouchBlogSelect';

interface LatestPageProps {
  items: EditorialEntry[];
  lang?: SiteLanguage;
  onSelectEntry: (entry: EditorialEntry) => void;
  editMode?: boolean;
  onEditArticle?: (entry: EditorialEntry) => void;
  onAddArticle?: () => void;
}

const EASE_SLOW = [0.12, 1, 0.24, 1] as const;

export const LatestPage: React.FC<LatestPageProps> = ({
  items,
  lang = 'th',
  onSelectEntry,
  editMode = false,
  onEditArticle,
  onAddArticle,
}) => {
  const ui = getUiCopy(lang);
  const { armedId, handlePointerDown, handleKeyDown, handleActivate } =
    useTouchBlogSelect(onSelectEntry);

  // Repeating 7-card editorial rhythm: Row A (3-col asymmetric 3+6+3) + Row B (4-col uniform)
  const cycles = useMemo(() => {
    const groups: Array<{ topRow: EditorialEntry[]; bottomRow: EditorialEntry[] }> = [];
    for (let i = 0; i < items.length; i += 7) {
      const slice = items.slice(i, i + 7);
      groups.push({
        topRow: slice.slice(0, 3),
        bottomRow: slice.slice(3, 7),
      });
    }
    return groups;
  }, [items]);

  const renderStandardCard = (
    entry: EditorialEntry,
    aspectClass: string,
    titleSizeClass: string,
    delay: number,
    extraClass = ''
  ) => (
    <motion.article
      key={entry.id}
      initial={{ opacity: 0, y: 24, scale: 0.992 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.02 }}
      transition={{ duration: 1.85, delay, ease: EASE_SLOW }}
      data-blog-card-id={entry.id}
      data-armed={armedId === entry.id ? 'true' : 'false'}
      onPointerDown={handlePointerDown}
      onKeyDown={(e) => {
        handleKeyDown();
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleActivate(entry);
        }
      }}
      tabIndex={0}
      role="button"
      onClick={() => handleActivate(entry)}
      className={`group relative flex flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-4 rounded-[24px] ${extraClass}`}
    >
      <div
        className={`relative ${aspectClass} w-full overflow-hidden isolate rounded-[24px] bg-[#F4F4F5]`}
      >
        {editMode && onEditArticle && (
          <div className="absolute top-3.5 right-3.5 z-20">
            <AdminCardOverlay compact onEdit={() => onEditArticle(entry)} />
          </div>
        )}
        <div className="w-full h-full will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
          <EditorialArtwork image={entry.image} alt={entry.title} />
        </div>
      </div>

      <h2
        className={`mt-4 sm:mt-4.5 ${titleSizeClass} font-bold text-[#111111] group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors duration-700 leading-[1.42]`}
      >
        <SequentialUnderlineText text={entry.title} />
      </h2>

      <span className="mt-2.5 inline-flex items-center gap-1.5 text-[12px] sm:text-[13px] font-medium text-[#111111]/85 group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors duration-700 w-fit">
        <span>{ui.readMore}</span>
        <ArrowRight
          className="w-3.5 h-3.5 transition-transform duration-700 ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:translate-x-1 group-data-[armed=true]:translate-x-1"
          aria-hidden="true"
        />
      </span>
    </motion.article>
  );

  const renderCenterFeatureCard = (entry: EditorialEntry, delay: number) => (
    <motion.article
      key={entry.id}
      initial={{ opacity: 0, y: 26, scale: 0.992 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.02 }}
      transition={{ duration: 1.95, delay, ease: EASE_SLOW }}
      data-blog-card-id={entry.id}
      data-armed={armedId === entry.id ? 'true' : 'false'}
      onPointerDown={handlePointerDown}
      onKeyDown={(e) => {
        handleKeyDown();
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleActivate(entry);
        }
      }}
      tabIndex={0}
      role="button"
      onClick={() => handleActivate(entry)}
      className="lg:col-span-6 group relative min-h-[440px] sm:min-h-[540px] lg:min-h-[560px] h-full rounded-[28px] overflow-hidden isolate bg-[#171226] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
    >
      <div className="absolute inset-0 will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
        <EditorialArtwork image={entry.image} alt={entry.title} darkSurface />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-black/72 via-black/26 to-black/10"
      />
      <div className="relative z-10 h-full flex flex-col justify-start p-7 sm:p-10 lg:p-12">
        {editMode && onEditArticle && (
          <div className="absolute top-5 right-5 z-20">
            <AdminCardOverlay onEdit={() => onEditArticle(entry)} />
          </div>
        )}
        <h2 className="text-2xl sm:text-3xl lg:text-[clamp(2rem,2.85vw,3.05rem)] font-bold text-white leading-[1.32] max-w-[18ch] text-balance drop-shadow-[0_2px_14px_rgba(0,0,0,0.3)]">
          <SequentialUnderlineText text={entry.title} thickness="thick" />
        </h2>
        <div className="mt-3.5 text-xs sm:text-[13px] font-medium text-white/90 tabular-nums">
          {entry.date}
        </div>
      </div>
    </motion.article>
  );

  return (
    <section
      aria-label="THE LATEST"
      className="w-full bg-white text-[#111111] pt-[80px] sm:pt-[90px] lg:pt-[96px] pb-20 sm:pb-28"
    >
      <div className="w-full px-3 sm:px-5 lg:px-6 xl:px-7">
        {editMode && onAddArticle && (
          <div className="flex justify-end mb-5">
            <button
              type="button"
              onClick={onAddArticle}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#111111] text-white text-xs font-medium hover:bg-[#7C3AED] active:scale-[0.97] transition-all duration-500 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{ui.addArticle}</span>
            </button>
          </div>
        )}

        <div className="space-y-10 sm:space-y-14 lg:space-y-16">
          {cycles.map((cycle, cycleIdx) => (
            <React.Fragment key={cycle.topRow[0]?.id ?? cycleIdx}>
              {cycle.topRow.length === 3 ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
                  {renderStandardCard(
                    cycle.topRow[0],
                    'aspect-[4/4.2]',
                    'text-[17px] sm:text-[18.5px] lg:text-[19.5px] xl:text-[21px]',
                    0.06,
                    'lg:col-span-3'
                  )}
                  {renderCenterFeatureCard(cycle.topRow[1], 0.18)}
                  {renderStandardCard(
                    cycle.topRow[2],
                    'aspect-[4/4.2]',
                    'text-[17px] sm:text-[18.5px] lg:text-[19.5px] xl:text-[21px]',
                    0.3,
                    'lg:col-span-3'
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 lg:gap-x-5 gap-y-10">
                  {cycle.topRow.map((entry, idx) =>
                    renderStandardCard(
                      entry,
                      'aspect-square',
                      'text-[16.5px] sm:text-[18px] lg:text-[19px] xl:text-[20px]',
                      0.08 + idx * 0.16
                    )
                  )}
                </div>
              )}

              {cycle.bottomRow.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 lg:gap-x-5 gap-y-10">
                  {cycle.bottomRow.map((entry, idx) =>
                    renderStandardCard(
                      entry,
                      'aspect-square',
                      'text-[16.5px] sm:text-[18px] lg:text-[19px] xl:text-[20px]',
                      0.08 + idx * 0.16
                    )
                  )}
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </section>
  );
};
