import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Columns2,
  Eye,
  FileEdit,
  Monitor,
  Save,
  Smartphone,
  X,
} from 'lucide-react';
import { EditorialEntry } from '../data/candycloverData';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import {
  CmsArticle,
  CURATED_EDITORIAL_IMAGES,
  getCategoryDisplayLabel,
  SiteSettings,
} from '../types/cms';
import { ArticlePage } from './ArticlePage';
import { ClassicArticleEditor } from './ClassicArticleEditor';
import { EditorialArtwork } from './EditorialArtwork';
import { SequentialUnderlineText } from './SequentialUnderlineText';

export type StudioLayoutMode = 'split' | 'write' | 'preview';
export type PreviewSurface = 'article' | 'homepage';
export type PreviewViewport = 'desktop' | 'mobile';

interface FullScreenArticleStudioProps {
  article: CmsArticle;
  isNew: boolean;
  saving?: boolean;
  deleting?: boolean;
  errorMsg?: string | null;
  siteSettings: SiteSettings;
  relatedEntries: EditorialEntry[];
  onSave: (updated: CmsArticle) => Promise<void> | void;
  onCancel: () => void;
  onDelete?: () => Promise<void> | void;
  onOpenFullArticleView?: (entry: EditorialEntry) => void;
  onDraftChange?: (draft: CmsArticle) => void;
  onAutoSaveCoverImage?: (imageUrl: string, caption?: string) => Promise<void> | void;
  onPeekMainSite?: () => void;
  lockBodyScroll?: boolean;
}

export const FullScreenArticleStudio: React.FC<FullScreenArticleStudioProps> = ({
  article,
  isNew,
  saving = false,
  deleting = false,
  errorMsg = null,
  siteSettings,
  relatedEntries,
  onSave,
  onCancel,
  onDelete,
  onOpenFullArticleView,
  onDraftChange,
  onAutoSaveCoverImage,
  onPeekMainSite,
  lockBodyScroll = true,
}) => {
  const [liveDraft, setLiveDraft] = useState<CmsArticle>(article);
  const [layoutMode, setLayoutMode] = useState<StudioLayoutMode>('split');
  const [previewSurface, setPreviewSurface] = useState<PreviewSurface>('article');
  const [previewViewport, setPreviewViewport] = useState<PreviewViewport>('desktop');
  const [isDirty, setIsDirty] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const submitTriggerRef = useRef<(() => void) | null>(null);

  useBodyScrollLock(lockBodyScroll);

  const formId = 'fullscreen-studio-article-form';

  const requestClose = () => {
    if (isDirty && !saving) {
      setConfirmExit(true);
      return;
    }
    onCancel();
  };

  const handleHeaderSaveClick = () => {
    if (submitTriggerRef.current) {
      submitTriggerRef.current();
    } else {
      void onSave(liveDraft);
    }
  };

  const previewEntry = useMemo<EditorialEntry>(() => {
    const fallbackTitle = isNew ? 'ชื่อเรื่องบทความใหม่ของคุณ' : 'ชื่อเรื่องบทความ';
    const cleanTitle = liveDraft.title.trim() || fallbackTitle;
    const cleanImage = liveDraft.image || CURATED_EDITORIAL_IMAGES[0].path;
    return {
      ...liveDraft,
      title: cleanTitle,
      image: cleanImage,
      inlineImage: liveDraft.inlineImage || cleanImage,
      leadHeading:
        liveDraft.leadHeading?.trim() ||
        liveDraft.excerpt?.trim() ||
        'พาดหัวรองหรือคำโปรยบทความจะแสดงที่นี่แบบเรียลไทม์',
      excerpt:
        liveDraft.excerpt?.trim() ||
        'คำโปรยสรุปบทความสำหรับแสดงบนหน้าแรกและหน้ารวมบทความ',
      body:
        liveDraft.body && liveDraft.body.some((b) => b.trim().length > 0)
          ? liveDraft.body
          : ['เริ่มพิมพ์เนื้อหาบทความทางด้านซ้าย เพื่อดูหน้าตาบนเว็บไซต์จริงแบบเรียลไทม์...'],
    };
  }, [isNew, liveDraft]);

  const handleDraftUpdate = (next: CmsArticle) => {
    setLiveDraft(next);
    onDraftChange?.(next);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[75] w-screen h-screen bg-white text-[#111111] flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="ห้องเขียนบทความและพรีวิวหน้าเว็บจริงเต็มจอ"
    >
      {/* FULL-SCREEN STUDIO HEADER BAR (Matches main website floating bar aesthetic) */}
      <header className="shrink-0 h-16 bg-white/95 backdrop-blur-xl border-b border-black/[0.08] px-3 sm:px-6 flex items-center justify-between gap-3">
        {/* Left: Back & Article Title */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
          <button
            type="button"
            onClick={requestClose}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border border-neutral-200 bg-white hover:border-[#111111] hover:bg-neutral-50 text-xs font-medium text-[#111111] active:scale-[0.97] transition-all cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">กลับ</span>
          </button>

          <div className="hidden md:flex items-center gap-2.5 min-w-0">
            <div className="h-7 w-[116px] overflow-hidden shrink-0">
              <img
                src="/assets/aistudio/d5adcf17-ee54-4ec4-bbed-2cbfff5836bb-Photoroom_744deb93.png"
                alt="PRIZE FOR DICE | BLOG"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center scale-[1.22]"
              />
            </div>
            <span className="text-neutral-300" aria-hidden="true">/</span>
            <span className="text-xs font-semibold text-[#111111] truncate max-w-[200px] xl:max-w-[280px]">
              {liveDraft.title.trim() || (isNew ? 'เขียนบทความใหม่' : 'แก้ไขบทความ')}
            </span>
            {isDirty && (
              <span className="text-[11px] font-medium text-amber-700 shrink-0">
                · ยังไม่บันทึก
              </span>
            )}
          </div>
        </div>

        {/* Center: View Switcher (Split Real-Time / Write Only / Full Website Preview) */}
        <div className="inline-flex items-center p-1 rounded-[12px] bg-[#F4F4F5] border border-black/[0.05] shrink-0">
          <button
            type="button"
            onClick={() => setLayoutMode('split')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
              layoutMode === 'split'
                ? 'bg-white text-[#111111] shadow-xs font-semibold'
                : 'text-neutral-600 hover:text-[#111111]'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">เขียน + พรีวิวเว็บจริง</span>
            <span className="sm:hidden">แบ่งครึ่ง</span>
          </button>

          <button
            type="button"
            onClick={() => setLayoutMode('write')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
              layoutMode === 'write'
                ? 'bg-white text-[#111111] shadow-xs font-semibold'
                : 'text-neutral-600 hover:text-[#111111]'
            }`}
          >
            <FileEdit className="w-3.5 h-3.5" />
            <span>เขียนอย่างเดียว</span>
          </button>

          <button
            type="button"
            onClick={() => setLayoutMode('preview')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
              layoutMode === 'preview'
                ? 'bg-[#7C3AED] text-white shadow-xs font-semibold'
                : 'text-neutral-600 hover:text-[#111111]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>ดูเว็บจริงเต็มจอ</span>
          </button>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {onPeekMainSite && (
            <button
              type="button"
              onClick={onPeekMainSite}
              className="hidden xl:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-neutral-200 bg-white hover:border-[#111111] text-xs font-medium text-[#111111] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>สลับไปดูบนหน้าเว็บหลัก</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleHeaderSaveClick}
            disabled={saving}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] text-white text-xs font-semibold active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap disabled:opacity-60 ${
              isDirty
                ? 'bg-[#7C3AED] hover:bg-[#6D28D9]'
                : 'bg-[#111111] hover:bg-[#7C3AED]'
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'กำลังบันทึก...' : 'บันทึกบทความ'}</span>
          </button>

          <button
            type="button"
            onClick={requestClose}
            aria-label="ปิดหน้าต่างแก้ไข"
            className="w-9 h-9 rounded-[10px] border border-neutral-200 text-neutral-600 hover:text-[#111111] hover:border-neutral-400 hover:bg-neutral-50 active:scale-[0.95] inline-flex items-center justify-center transition-all cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* PERSISTENT ERROR / UNSAVED EXIT BANNER (Visible even in full-screen preview mode) */}
      {errorMsg && (
        <div className="shrink-0 bg-red-50 border-b border-red-200 px-4 sm:px-6 py-2.5 text-xs text-red-700 font-medium">
          {errorMsg}
        </div>
      )}

      {confirmExit && (
        <div className="shrink-0 bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
          <span className="font-medium">
            คุณมีการแก้ไขหรือรูปภาพที่ยังไม่ได้บันทึก (ระบบเก็บฉบับร่างชั่วคราวในเครื่องไว้ให้แล้ว)
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setConfirmExit(false);
                handleHeaderSaveClick();
              }}
              className="px-3 py-1 rounded-[8px] bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-semibold cursor-pointer"
            >
              บันทึกทันที
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmExit(false);
                onCancel();
              }}
              className="px-3 py-1 rounded-[8px] border border-amber-300 bg-white hover:bg-amber-100 text-amber-900 font-medium cursor-pointer"
            >
              ออกโดยยังไม่บันทึก
            </button>
            <button
              type="button"
              onClick={() => setConfirmExit(false)}
              className="px-2.5 py-1 text-neutral-600 hover:text-[#111111] font-medium cursor-pointer"
            >
              แก้ไขต่อ
            </button>
          </div>
        </div>
      )}

      {/* MAIN FULL-SCREEN WORKSPACE */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* LEFT PANE: EDITORIAL WRITER */}
        <div
          className={`${
            layoutMode === 'preview'
              ? 'hidden'
              : layoutMode === 'split'
                ? 'w-full lg:w-[48%] xl:w-[46%] h-1/2 lg:h-full border-b lg:border-b-0 lg:border-r border-neutral-200'
                : 'w-full h-full'
          } overflow-y-auto overscroll-contain bg-[#FAFAFA]`}
        >
          <div
            className={`mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 ${
              layoutMode === 'write' ? 'max-w-[1220px]' : 'max-w-[820px]'
            }`}
          >
            <ClassicArticleEditor
              article={article}
              isNew={isNew}
              saving={saving}
              deleting={deleting}
              errorMsg={errorMsg}
              categories={siteSettings.categories}
              formId={formId}
              hideInlinePreview
              compactColumns={layoutMode === 'split'}
              onSave={onSave}
              onCancel={requestClose}
              onDelete={onDelete}
              onDraftChange={handleDraftUpdate}
              onAutoSaveCoverImage={onAutoSaveCoverImage}
              submitTriggerRef={submitTriggerRef}
              onDirtyChange={setIsDirty}
              onPreview={(entry) => {
                handleDraftUpdate(entry as CmsArticle);
                if (onOpenFullArticleView) {
                  onOpenFullArticleView(entry);
                } else {
                  setLayoutMode('preview');
                }
              }}
            />
          </div>
        </div>

        {/* RIGHT PANE: REAL-TIME LIVE WEBSITE PREVIEW (หน้าเว็บจริงๆ) */}
        {layoutMode !== 'write' && (
          <div
            className={`${
              layoutMode === 'split'
                ? 'w-full lg:w-[52%] xl:w-[54%] h-1/2 lg:h-full'
                : 'w-full h-full'
            } flex flex-col min-h-0 bg-[#F4F4F5]`}
          >
            {/* Preview Sub-toolbar */}
            <div className="shrink-0 bg-white border-b border-neutral-200 px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-[#111111]">
                  พรีวิวหน้าเว็บจริง (เรียลไทม์)
                </span>
                <span className="text-neutral-300" aria-hidden="true">·</span>
                <span className="text-[11px] text-neutral-500">
                  พิมพ์ปุ๊บ เห็นบนหน้าเว็บจริงทันที
                </span>
              </div>

              <div className="flex items-center gap-2">
                {/* Switch between Article Page view vs Homepage Card view */}
                <div className="inline-flex items-center p-0.5 rounded-[10px] bg-[#F4F4F5]">
                  <button
                    type="button"
                    onClick={() => setPreviewSurface('article')}
                    className={`px-3 py-1 rounded-[8px] text-[11px] font-medium transition-colors cursor-pointer ${
                      previewSurface === 'article'
                        ? 'bg-white text-[#111111] shadow-2xs font-semibold'
                        : 'text-neutral-600 hover:text-[#111111]'
                    }`}
                  >
                    หน้าอ่านบทความจริง
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewSurface('homepage')}
                    className={`px-3 py-1 rounded-[8px] text-[11px] font-medium transition-colors cursor-pointer ${
                      previewSurface === 'homepage'
                        ? 'bg-white text-[#111111] shadow-2xs font-semibold'
                        : 'text-neutral-600 hover:text-[#111111]'
                    }`}
                  >
                    การ์ดบนหน้าแรกจริง
                  </button>
                </div>

                {/* Desktop vs Mobile frame toggle */}
                <div className="hidden sm:inline-flex items-center p-0.5 rounded-[10px] bg-[#F4F4F5]">
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('desktop')}
                    aria-label="มุมมองเดสก์ท็อป"
                    title="มุมมองเดสก์ท็อป"
                    className={`p-1.5 rounded-[8px] transition-colors cursor-pointer ${
                      previewViewport === 'desktop'
                        ? 'bg-white text-[#111111] shadow-2xs'
                        : 'text-neutral-500 hover:text-[#111111]'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewViewport('mobile')}
                    aria-label="มุมมองมือถือ"
                    title="มุมมองมือถือ"
                    className={`p-1.5 rounded-[8px] transition-colors cursor-pointer ${
                      previewViewport === 'mobile'
                        ? 'bg-white text-[#111111] shadow-2xs'
                        : 'text-neutral-500 hover:text-[#111111]'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Scrollable Live Website Canvas */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2 sm:p-4 flex justify-center">
              <div
                className={`bg-white shadow-xl border border-black/[0.08] overflow-hidden transition-all duration-500 ${
                  previewViewport === 'mobile'
                    ? 'w-[390px] max-w-full rounded-[32px] min-h-full h-max'
                    : 'w-full rounded-[20px] min-h-full h-max'
                }`}
              >
                {/* Authentic Site Header Inside Live Preview */}
                <div className="sticky top-0 z-30 px-3 sm:px-5 pt-2.5 pb-1.5 bg-gradient-to-b from-white/90 to-transparent pointer-events-none">
                  <div className="w-full rounded-[14px] border border-black/[0.08] bg-white/85 backdrop-blur-xl px-4 h-13 flex items-center justify-between gap-4 shadow-[0_6px_22px_rgba(17,17,17,0.05)]">
                    <div className="flex items-center gap-5 min-w-0">
                      <div className="h-8 w-[132px] overflow-hidden shrink-0">
                        <img
                          src="/assets/aistudio/d5adcf17-ee54-4ec4-bbed-2cbfff5836bb-Photoroom_744deb93.png"
                          alt="PRIZE FOR DICE | BLOG"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-center scale-[1.22]"
                        />
                      </div>
                      {previewViewport === 'desktop' && (
                        <div className="hidden xl:flex items-center gap-3 text-[10.5px] font-medium tracking-wide uppercase text-[#18181B]">
                          <span>{siteSettings.navStoryLabel}</span>
                          <span>DISCOGRAPHY &amp; LYRICS</span>
                          <span>THE CRITIC &amp; INTERVIEW</span>
                          <span>ALL THINGS DICE</span>
                        </div>
                      )}
                    </div>
                    <div className="text-[11px] text-neutral-500 font-medium whitespace-nowrap">
                      www.blog.prizefordice.com
                    </div>
                  </div>
                </div>

                {/* Actual Website Surface */}
                {previewSurface === 'article' ? (
                  <div className="-mt-[68px]">
                    <ArticlePage
                      entry={previewEntry}
                      relatedEntries={relatedEntries.filter(
                        (item) => item.id !== previewEntry.id
                      )}
                      categories={siteSettings.categories}
                      defaultPhotoCredit={siteSettings.defaultPhotoCredit}
                      previewMode
                      onBack={() => setPreviewSurface('homepage')}
                      backLabel="ดูการ์ดบนหน้าแรก"
                      onSelectEntry={() => {}}
                    />
                  </div>
                ) : (
                  <div className="p-4 sm:p-8 space-y-12 bg-white">
                    {/* 1. How it looks as the Hero Featured Card */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b border-neutral-200 pb-2.5">
                        <span className="text-xs font-semibold text-[#111111]">
                          เมื่อแสดงเป็นการ์ดเด่นหน้าแรก (Lead Card)
                        </span>
                        <span className="text-xs text-neutral-500">
                          หมวด {getCategoryDisplayLabel(previewEntry.category, siteSettings.categories)}
                        </span>
                      </div>

                      <div className="group relative min-h-[420px] sm:min-h-[500px] rounded-[28px] overflow-hidden isolate bg-[#171226]">
                        <EditorialArtwork
                          image={previewEntry.image}
                          alt={previewEntry.title}
                          darkSurface
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-b from-black/62 via-black/22 to-black/10"
                        />
                        <div className="relative z-10 h-full flex flex-col justify-start p-7 sm:p-10">
                          <h2 className="text-2xl sm:text-3xl lg:text-[38px] font-bold text-white leading-[1.3] max-w-[18ch] text-balance drop-shadow-[0_2px_14px_rgba(0,0,0,0.28)]">
                            <SequentialUnderlineText
                              text={previewEntry.title}
                              thickness="thick"
                            />
                          </h2>
                          <div className="mt-5 flex flex-col leading-tight">
                            <span className="text-xs font-bold uppercase tracking-wide text-white">
                              {previewEntry.author}
                            </span>
                            <span className="text-[11px] text-white/85 tabular-nums mt-0.5">
                              {previewEntry.date}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 2. How it looks in the Grid Cards */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b border-neutral-200 pb-2.5">
                        <span className="text-xs font-semibold text-[#111111]">
                          เมื่อแสดงในการ์ดบทความทั่วไป &amp; คลังบทความ
                        </span>
                        <span className="text-xs text-neutral-500">
                          {previewEntry.readTime}
                        </span>
                      </div>

                      <div
                        className={`grid gap-6 ${
                          previewViewport === 'mobile'
                            ? 'grid-cols-1'
                            : 'grid-cols-1 sm:grid-cols-2'
                        }`}
                      >
                        {/* Standard White Card */}
                        <article className="group flex flex-col">
                          <div className="relative aspect-[4/3.1] w-full rounded-[24px] overflow-hidden isolate bg-neutral-100">
                            <EditorialArtwork
                              image={previewEntry.image}
                              alt={previewEntry.title}
                            />
                          </div>
                          <h3 className="mt-4 text-[18px] sm:text-[20px] font-bold text-[#111111] leading-[1.4]">
                            <SequentialUnderlineText text={previewEntry.title} />
                          </h3>
                          <p className="mt-2 text-xs text-neutral-600 line-clamp-2 leading-relaxed">
                            {previewEntry.excerpt}
                          </p>
                          <span className="mt-2.5 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#111111]/85">
                            <span>Read More</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </span>
                        </article>

                        {/* Portrait Carousel / Story Overlay Card */}
                        <article className="group relative aspect-[3/3.6] rounded-[28px] overflow-hidden isolate bg-[#18181B] ring-1 ring-black/[0.06]">
                          <EditorialArtwork
                            image={previewEntry.image}
                            alt={previewEntry.title}
                            darkSurface
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent"
                          />
                          <div className="relative z-10 h-full flex flex-col justify-end p-6 sm:p-7 space-y-2">
                            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/75">
                              {getCategoryDisplayLabel(previewEntry.category, siteSettings.categories)}
                            </span>
                            <h3 className="text-lg sm:text-xl font-bold text-white leading-[1.38]">
                              <SequentialUnderlineText text={previewEntry.title} />
                            </h3>
                            <div className="text-xs text-white/75 tabular-nums">
                              {previewEntry.date}
                            </div>
                          </div>
                        </article>
                      </div>
                    </div>
                  </div>
                )}

                {/* Website Footer Preview */}
                <footer className="bg-white border-t border-neutral-200/80 px-6 py-8 flex flex-wrap items-center justify-between gap-4 text-xs text-neutral-500">
                  <span>{siteSettings.footerCopyright}</span>
                  <span>PRIZE FOR DICE</span>
                </footer>
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};
