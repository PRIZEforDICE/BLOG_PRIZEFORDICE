import React from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { EditorialEntry } from '../data/candycloverData';
import { getUiCopy, SiteLanguage } from '../i18n/translations';
import { EditorialArtwork } from './EditorialArtwork';
import { AdminCardOverlay } from './InlineEditControls';
import { SequentialUnderlineText } from './SequentialUnderlineText';
import { useTouchBlogSelect } from '../hooks/useTouchBlogSelect';

interface DiscographyPageProps {
  items: EditorialEntry[];
  lang?: SiteLanguage;
  onSelectEntry: (entry: EditorialEntry) => void;
  editMode?: boolean;
  onEditArticle?: (entry: EditorialEntry) => void;
  onAddTrack?: () => void;
}

export const DiscographyPage: React.FC<DiscographyPageProps> = ({
  items,
  lang = 'th',
  onSelectEntry,
  editMode = false,
  onEditArticle,
  onAddTrack,
}) => {
  const ui = getUiCopy(lang);
  const { armedId, handlePointerDown, handleKeyDown, handleActivate } =
    useTouchBlogSelect(onSelectEntry);

  return (
    <section
      aria-label="DISCOGRAPHY & LYRICS"
      className="w-full bg-white text-[#111111] pt-[80px] sm:pt-[90px] lg:pt-[96px] pb-20 sm:pb-28"
    >
      <div className="w-full px-3 sm:px-5 lg:px-6 xl:px-7">
        {editMode && onAddTrack && (
          <div className="flex justify-end mb-5">
            <button
              type="button"
              onClick={onAddTrack}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#111111] text-white text-xs font-medium hover:bg-[#7C3AED] active:scale-[0.97] transition-all duration-500 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{ui.addTrack}</span>
            </button>
          </div>
        )}

        {/* Full-Width 3-Column Editorial Portrait Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-x-3.5 sm:gap-x-5 gap-y-10 sm:gap-y-14 lg:gap-y-16">
          {items.map((track, idx) => (
            <motion.article
              key={track.id}
              initial={{ opacity: 0, y: 22, scale: 0.992 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.02 }}
              transition={{
                duration: 1.85,
                delay: (idx % 3) * 0.18,
                ease: [0.12, 1, 0.24, 1],
              }}
              data-blog-card-id={track.id}
              data-armed={armedId === track.id ? 'true' : 'false'}
              onPointerDown={handlePointerDown}
              onKeyDown={(e) => {
                handleKeyDown();
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleActivate(track);
                }
              }}
              tabIndex={0}
              role="button"
              onClick={() => handleActivate(track)}
              className="group relative flex flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-4 rounded-[24px]"
            >
              <div className="relative aspect-[3/4.2] w-full overflow-hidden isolate rounded-[24px] bg-[#F4F4F5]">
                {editMode && onEditArticle && (
                  <div className="absolute top-3.5 right-3.5 z-20">
                    <AdminCardOverlay compact onEdit={() => onEditArticle(track)} />
                  </div>
                )}
                <div className="w-full h-full will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
                  <EditorialArtwork image={track.image} alt={track.title} />
                </div>
              </div>

              <h2 className="mt-4 sm:mt-4.5 text-[15.5px] sm:text-[18px] lg:text-[20px] xl:text-[21.5px] font-semibold text-[#111111] group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors duration-700 leading-[1.4]">
                <SequentialUnderlineText text={track.title} />
              </h2>

              <span className="mt-2 inline-flex items-center gap-1.5 text-[12px] sm:text-[13px] font-medium text-neutral-500 group-hover:text-[#111111] group-data-[armed=true]:text-[#111111] transition-colors duration-700 w-fit">
                <span>{ui.readMore}</span>
                <ArrowRight
                  className="w-3.5 h-3.5 transition-transform duration-700 ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:translate-x-1 group-data-[armed=true]:translate-x-1"
                  aria-hidden="true"
                />
              </span>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
};
