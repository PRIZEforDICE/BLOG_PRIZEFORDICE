import React, { useMemo } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EditorialEntry } from '../data/candycloverData';
import {
  getUiCopy,
  localizeCategoryLabel,
  SiteLanguage,
} from '../i18n/translations';
import { SiteCategoryItem } from '../types/cms';
import { useTouchBlogSelect } from '../hooks/useTouchBlogSelect';
import { EditorialArtwork } from './EditorialArtwork';
import { AdminCardOverlay } from './InlineEditControls';
import { SequentialUnderlineText } from './SequentialUnderlineText';

interface AllThingsDicePageProps {
  items: EditorialEntry[];
  categories: SiteCategoryItem[];
  activeTab: string;
  lang: SiteLanguage;
  onTabChange: (tab: string) => void;
  onSelectEntry: (entry: EditorialEntry) => void;
  editMode?: boolean;
  onEditArticle?: (entry: EditorialEntry) => void;
  onAddArticle?: (categoryId: string) => void;
}

const EASE_SLOW = [0.12, 1, 0.24, 1] as const;

export const AllThingsDicePage: React.FC<AllThingsDicePageProps> = ({
  items,
  categories,
  activeTab,
  lang,
  onTabChange,
  onSelectEntry,
  editMode = false,
  onEditArticle,
  onAddArticle,
}) => {
  const ui = getUiCopy(lang);
  const { armedId, setArmedId, handlePointerDown, handleKeyDown, handleActivate } =
    useTouchBlogSelect(onSelectEntry);

  const tabs = useMemo(
    () => [
      { id: 'ALL', label: ui.allTab },
      ...categories.map((cat) => ({
        id: cat.id,
        label: localizeCategoryLabel(cat.id, categories, lang),
      })),
    ],
    [categories, lang, ui.allTab]
  );

  const filteredItems = useMemo(() => {
    if (activeTab === 'ALL') return items;
    return items.filter((entry) => entry.category === activeTab);
  }, [activeTab, items]);

  const handleSelectTab = (tabId: string) => {
    if (tabId === activeTab) return;
    setArmedId(null);
    onTabChange(tabId);
  };

  const leadItem = filteredItems[0];
  const secondaryPair = filteredItems.slice(1, 3);
  const gridItems = filteredItems.slice(3);

  const targetCreateCategory =
    activeTab !== 'ALL' ? activeTab : categories[0]?.id || 'HOW TO';

  return (
    <section
      aria-label="ALL THINGS DICE"
      className="w-full bg-white text-[#111111] pt-[84px] sm:pt-[96px] lg:pt-[108px] pb-20 sm:pb-28"
    >
      <div className="w-full px-3 sm:px-5 lg:px-6 xl:px-7">
        {/* Editorial Title & Subtitle */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, ease: EASE_SLOW }}
          className="text-center max-w-2xl mx-auto mb-7 sm:mb-9 space-y-2"
        >
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#111111]">
            {ui.navAllThings}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 text-balance">
            {ui.allThingsSubtitle}
          </p>
        </motion.div>

        {/* Centered Minimal Underline Tabs matching CriticInterviewPage */}
        <div className="relative flex items-center justify-center mb-8 sm:mb-10 lg:mb-12">
          <div
            role="tablist"
            aria-label={ui.navAllThings}
            className="flex items-center justify-start sm:justify-center gap-6 sm:gap-9 overflow-x-auto no-scrollbar max-w-full px-2"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`relative pb-2.5 text-[12px] sm:text-[13px] tracking-[0.06em] uppercase whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-4 rounded-[4px] ${
                    active
                      ? 'text-[#111111] font-semibold'
                      : 'text-neutral-500 font-medium hover:text-[#111111]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {active && (
                    <motion.span
                      layoutId="all-things-page-tab-underline"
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
              onClick={() => onAddArticle(targetCreateCategory)}
              className="hidden xl:inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#111111] text-white text-xs font-medium hover:bg-[#7C3AED] active:scale-[0.97] transition-all duration-500 cursor-pointer whitespace-nowrap absolute right-0 top-1/2 -translate-y-1/2"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{ui.addArticle}</span>
            </button>
          )}
        </div>

        {editMode && onAddArticle && (
          <div className="flex xl:hidden justify-end mb-5">
            <button
              type="button"
              onClick={() => onAddArticle(targetCreateCategory)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#111111] text-white text-xs font-medium hover:bg-[#7C3AED] active:scale-[0.97] transition-all duration-500 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{ui.addArticle}</span>
            </button>
          </div>
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeTab}-${lang}`}
            role="tabpanel"
            aria-label={activeTab}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.95, ease: EASE_SLOW }}
            className="space-y-8 lg:space-y-12"
          >
            {filteredItems.length === 0 ? (
              <div className="w-full py-24 text-center text-sm text-neutral-500 border border-dashed border-neutral-200 rounded-[24px]">
                {ui.emptyCategory}
              </div>
            ) : (
              <>
                {/* Top Asymmetric Spotlight Row (1 Wide Feature + 2 Side Cards) */}
                {leadItem && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
                    {/* Center/Left Wide Feature */}
                    <motion.article
                      initial={{ opacity: 0, y: 24, scale: 0.992 }}
                      whileInView={{ opacity: 1, y: 0, scale: 1 }}
                      viewport={{ once: true, amount: 0.02 }}
                      transition={{ duration: 1.85, ease: EASE_SLOW }}
                      data-blog-card-id={leadItem.id}
                      data-armed={armedId === leadItem.id ? 'true' : 'false'}
                      onPointerDown={handlePointerDown}
                      onKeyDown={(e) => {
                        handleKeyDown();
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleActivate(leadItem);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      onClick={() => handleActivate(leadItem)}
                      className={`${
                        secondaryPair.length > 0 ? 'lg:col-span-6' : 'lg:col-span-12'
                      } group relative min-h-[420px] sm:min-h-[520px] lg:min-h-[580px] rounded-[28px] overflow-hidden isolate bg-[#171226] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]`}
                    >
                      <div className="absolute inset-0 will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
                        <EditorialArtwork image={leadItem.image} alt={leadItem.title} darkSurface />
                      </div>
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/32 to-black/15"
                      />
                      <div className="relative z-10 h-full flex flex-col justify-between p-6 sm:p-9 lg:p-10">
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/80">
                            {localizeCategoryLabel(leadItem.category, categories, lang)}
                          </span>
                          {editMode && onEditArticle && (
                            <AdminCardOverlay compact onEdit={() => onEditArticle(leadItem)} />
                          )}
                        </div>
                        <div className="space-y-3">
                          <h2 className="text-xl sm:text-3xl lg:text-[34px] font-bold text-white leading-[1.34] max-w-xl text-balance drop-shadow-[0_2px_14px_rgba(0,0,0,0.38)]">
                            <SequentialUnderlineText text={leadItem.title} thickness="thick" />
                          </h2>
                          <p className="text-xs sm:text-sm text-white/80 line-clamp-2 max-w-xl">
                            {leadItem.excerpt}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-white/80 tabular-nums pt-1">
                            <span>{leadItem.author}</span>
                            <span aria-hidden="true">·</span>
                            <span>{leadItem.date}</span>
                          </div>
                        </div>
                      </div>
                    </motion.article>

                    {/* Right 2 Cards */}
                    {secondaryPair.length > 0 && (
                      <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4 lg:gap-5">
                        {secondaryPair.map((entry, idx) => (
                          <motion.article
                            key={entry.id}
                            initial={{ opacity: 0, y: 24, scale: 0.992 }}
                            whileInView={{ opacity: 1, y: 0, scale: 1 }}
                            viewport={{ once: true, amount: 0.02 }}
                            transition={{
                              duration: 1.85,
                              delay: 0.1 + idx * 0.15,
                              ease: EASE_SLOW,
                            }}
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
                            className="group flex flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-4 rounded-[24px]"
                          >
                            <div className="relative aspect-[4/3.6] w-full rounded-[24px] overflow-hidden isolate bg-[#F4F4F5] mb-4">
                              {editMode && onEditArticle && (
                                <div className="absolute top-3.5 right-3.5 z-20">
                                  <AdminCardOverlay compact onEdit={() => onEditArticle(entry)} />
                                </div>
                              )}
                              <div className="w-full h-full will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
                                <EditorialArtwork image={entry.image} alt={entry.title} />
                              </div>
                            </div>

                            <div className="px-1 space-y-2 flex-1 flex flex-col justify-between">
                              <div className="space-y-1.5">
                                <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#7C3AED]">
                                  {localizeCategoryLabel(entry.category, categories, lang)}
                                </div>
                                <h3 className="text-[17px] sm:text-[18.5px] font-semibold text-[#111111] group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors duration-700 leading-[1.42]">
                                  <SequentialUnderlineText text={entry.title} />
                                </h3>
                              </div>
                              <div className="flex items-center justify-between gap-2 pt-1">
                                <span className="text-xs text-neutral-500 tabular-nums">
                                  {entry.date}
                                </span>
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#111111] group-hover:text-[#7C3AED] transition-colors">
                                  <span>{ui.readMore}</span>
                                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-500 group-hover:translate-x-1" />
                                </span>
                              </div>
                            </div>
                          </motion.article>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Lower Uniform Grid */}
                {gridItems.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 lg:gap-x-5 gap-y-10 pt-2">
                    {gridItems.map((entry, idx) => (
                      <motion.article
                        key={entry.id}
                        initial={{ opacity: 0, y: 24, scale: 0.992 }}
                        whileInView={{ opacity: 1, y: 0, scale: 1 }}
                        viewport={{ once: true, amount: 0.02 }}
                        transition={{
                          duration: 1.8,
                          delay: (idx % 3) * 0.14,
                          ease: EASE_SLOW,
                        }}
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
                        className="group flex flex-col text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-4 rounded-[24px]"
                      >
                        <div className="relative aspect-[4/3.1] w-full rounded-[24px] overflow-hidden isolate bg-[#F4F4F5] mb-4">
                          {editMode && onEditArticle && (
                            <div className="absolute top-3.5 right-3.5 z-20">
                              <AdminCardOverlay compact onEdit={() => onEditArticle(entry)} />
                            </div>
                          )}
                          <div className="w-full h-full will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
                            <EditorialArtwork image={entry.image} alt={entry.title} />
                          </div>
                        </div>
                        <div className="px-1 space-y-2 flex-1 flex flex-col justify-between">
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#7C3AED]">
                              {localizeCategoryLabel(entry.category, categories, lang)}
                            </div>
                            <h3 className="text-[17px] sm:text-[19px] font-semibold text-[#111111] group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors duration-700 leading-[1.42]">
                              <SequentialUnderlineText text={entry.title} />
                            </h3>
                          </div>
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <div className="flex items-center gap-2 text-xs text-neutral-500">
                              <span>{entry.author}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{entry.date}</span>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-[#7C3AED] group-hover:translate-x-1 transition-all duration-500 shrink-0" />
                          </div>
                        </div>
                      </motion.article>
                    ))}
                  </div>
                )}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
};
