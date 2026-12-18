import React, { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EditorialEntry } from '../data/candycloverData';
import { getUiCopy, localizeCategoryLabel, SiteLanguage } from '../i18n/translations';
import { SiteCategoryItem } from '../types/cms';
import { EditorialArtwork } from './EditorialArtwork';
import { AdminCardOverlay } from './InlineEditControls';
import { SequentialUnderlineText } from './SequentialUnderlineText';
import { useTouchBlogSelect } from '../hooks/useTouchBlogSelect';

export type CriticPageTab = 'THE CRITIC' | 'THE INTERVIEW';

interface CriticInterviewPageProps {
  items: EditorialEntry[];
  categories?: SiteCategoryItem[];
  lang?: SiteLanguage;
  activeTab: CriticPageTab;
  onTabChange: (tab: CriticPageTab) => void;
  onSelectEntry: (entry: EditorialEntry) => void;
  editMode?: boolean;
  onEditArticle?: (entry: EditorialEntry) => void;
  onAddArticle?: (category: CriticPageTab) => void;
}

interface BentoRow {
  kind: 'wide-left' | 'triple' | 'wide-right';
  items: EditorialEntry[];
}

const EASE_SLOW = [0.12, 1, 0.24, 1] as const;
const TABS: readonly CriticPageTab[] = ['THE CRITIC', 'THE INTERVIEW'];

export const CriticInterviewPage: React.FC<CriticInterviewPageProps> = ({
  items,
  categories,
  lang = 'th',
  activeTab,
  onTabChange,
  onSelectEntry,
  editMode = false,
  onEditArticle,
  onAddArticle,
}) => {
  const ui = getUiCopy(lang);
  const { armedId, setArmedId, handlePointerDown, handleKeyDown, handleActivate } =
    useTouchBlogSelect(onSelectEntry);

  const filteredItems = useMemo(
    () => items.filter((entry) => entry.category === activeTab),
    [items, activeTab]
  );

  // Repeating 7-card editorial bento rhythm:
  // Row 1: [2/3 wide] + [1/3]
  // Row 2: [1/3] + [1/3] + [1/3]
  // Row 3: [1/3] + [2/3 wide]
  const rows = useMemo<BentoRow[]>(() => {
    const result: BentoRow[] = [];
    for (let i = 0; i < filteredItems.length; i += 7) {
      const cycle = filteredItems.slice(i, i + 7);
      const r1 = cycle.slice(0, 2);
      const r2 = cycle.slice(2, 5);
      const r3 = cycle.slice(5, 7);
      if (r1.length > 0) result.push({ kind: 'wide-left', items: r1 });
      if (r2.length > 0) result.push({ kind: 'triple', items: r2 });
      if (r3.length > 0) result.push({ kind: 'wide-right', items: r3 });
    }
    return result;
  }, [filteredItems]);

  const handleSelectTab = (tab: CriticPageTab) => {
    if (tab === activeTab) return;
    setArmedId(null);
    onTabChange(tab);
  };

  const renderOverlayCard = (
    entry: EditorialEntry,
    spanClass: string,
    isWide: boolean,
    delay: number
  ) => (
    <motion.article
      key={entry.id}
      initial={{ opacity: 0, y: 24, scale: 0.992 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.02 }}
      transition={{ duration: 1.8, delay, ease: EASE_SLOW }}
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
      className={`group relative h-[300px] sm:h-[340px] lg:h-[clamp(350px,29vw,490px)] w-full rounded-[24px] sm:rounded-[28px] overflow-hidden isolate bg-[#18181B] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-4 ${spanClass}`}
    >
      <div className="absolute inset-0 will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
        <EditorialArtwork image={entry.image} alt={entry.title} darkSurface />
      </div>

      {/* Measured contrast scrim ensuring legibility over both bright and dark photography */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-black/84 via-black/32 to-black/20 transition-opacity duration-700"
      />

      <div className="relative z-10 h-full flex flex-col justify-between p-5 sm:p-6 lg:p-8">
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex items-center px-2.5 py-1 rounded-[6px] bg-black/42 backdrop-blur-md text-[10px] sm:text-[10.5px] font-semibold tracking-[0.06em] uppercase text-white/95 whitespace-nowrap">
            {localizeCategoryLabel(entry.category, categories, lang)}
          </span>

          {editMode && onEditArticle && (
            <AdminCardOverlay compact onEdit={() => onEditArticle(entry)} />
          )}
        </div>

        <h2
          className={`font-bold text-white text-balance drop-shadow-[0_2px_14px_rgba(0,0,0,0.4)] ${
            isWide
              ? 'text-[22px] sm:text-[26px] lg:text-[clamp(1.65rem,2.15vw,2.4rem)] leading-[1.32] max-w-[26ch]'
              : 'text-[19px] sm:text-[21px] lg:text-[clamp(1.25rem,1.55vw,1.72rem)] leading-[1.36] max-w-[19ch]'
          }`}
        >
          <SequentialUnderlineText text={entry.title} thickness="thick" />
        </h2>
      </div>
    </motion.article>
  );

  return (
    <section
      aria-label="THE CRITIC & INTERVIEW"
      className="w-full bg-white text-[#111111] pt-[84px] sm:pt-[96px] lg:pt-[108px] pb-20 sm:pb-28"
    >
      <div className="w-full px-3 sm:px-5 lg:px-6 xl:px-7">
        {/* Centered Minimal Underline Tabs */}
        <div className="relative flex items-center justify-center mb-8 sm:mb-10 lg:mb-12">
          <div
            role="tablist"
            aria-label="เลือกหมวดบทความ"
            className="inline-flex items-center justify-center gap-7 sm:gap-10"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectTab(tab)}
                  className={`relative pb-2.5 text-[12px] sm:text-[13px] tracking-[0.06em] uppercase whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-4 rounded-[4px] ${
                    active
                      ? 'text-[#111111] font-semibold'
                      : 'text-neutral-500 font-medium hover:text-[#111111]'
                  }`}
                >
                  <span>{localizeCategoryLabel(tab, categories, lang)}</span>
                  {active && (
                    <motion.span
                      layoutId="critic-page-tab-underline"
                      transition={{ duration: 0.75, ease: EASE_SLOW }}
                      className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#111111]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {editMode && onAddArticle && (
            <button
              type="button"
              onClick={() => onAddArticle(activeTab)}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#111111] text-white text-xs font-medium hover:bg-[#7C3AED] active:scale-[0.97] transition-all duration-500 cursor-pointer whitespace-nowrap absolute right-0 top-1/2 -translate-y-1/2"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{ui.addArticle}</span>
            </button>
          )}
        </div>

        {editMode && onAddArticle && (
          <div className="flex sm:hidden justify-end mb-5">
            <button
              type="button"
              onClick={() => onAddArticle(activeTab)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#111111] text-white text-xs font-medium hover:bg-[#7C3AED] active:scale-[0.97] transition-all duration-500 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{ui.addArticle}</span>
            </button>
          </div>
        )}

        {/* Tab Panel Bento Overlay Grid */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            role="tabpanel"
            aria-label={activeTab}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.95, ease: EASE_SLOW }}
            className="space-y-3.5 sm:space-y-4 lg:space-y-5"
          >
            {rows.length === 0 ? (
              <div className="w-full py-24 text-center text-sm text-neutral-500 border border-dashed border-neutral-200 rounded-[24px]">
                {ui.emptyCategory}
              </div>
            ) : (
              rows.map((row, rowIdx) => {
                const count = row.items.length;

                if (count === 1) {
                  return (
                    <div
                      key={`${row.kind}-${row.items[0].id}-${rowIdx}`}
                      className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:gap-5"
                    >
                      {renderOverlayCard(row.items[0], 'col-span-1', true, 0.06)}
                    </div>
                  );
                }

                if (row.kind === 'triple' && count === 2) {
                  return (
                    <div
                      key={`${row.kind}-${row.items[0].id}-${rowIdx}`}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 lg:gap-5"
                    >
                      {row.items.map((entry, idx) =>
                        renderOverlayCard(entry, 'col-span-1', false, 0.06 + idx * 0.14)
                      )}
                    </div>
                  );
                }

                if (row.kind === 'triple') {
                  return (
                    <div
                      key={`${row.kind}-${row.items[0].id}-${rowIdx}`}
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 lg:gap-5"
                    >
                      {row.items.map((entry, idx) =>
                        renderOverlayCard(
                          entry,
                          idx === 2 ? 'sm:col-span-2 lg:col-span-1' : 'col-span-1',
                          false,
                          0.06 + idx * 0.14
                        )
                      )}
                    </div>
                  );
                }

                const wideIndex = row.kind === 'wide-left' ? 0 : 1;
                return (
                  <div
                    key={`${row.kind}-${row.items[0].id}-${rowIdx}`}
                    className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 sm:gap-4 lg:gap-5"
                  >
                    {row.items.map((entry, idx) => {
                      const isWide = idx === wideIndex;
                      return renderOverlayCard(
                        entry,
                        isWide ? 'lg:col-span-2' : 'lg:col-span-1',
                        isWide,
                        0.06 + idx * 0.16
                      );
                    })}
                  </div>
                );
              })
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
};
