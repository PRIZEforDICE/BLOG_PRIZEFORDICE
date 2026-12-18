import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Globe, Menu, Pencil, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getUiCopy, LANGUAGE_OPTIONS, SiteLanguage } from '../i18n/translations';

interface HeaderProps {
  onNavigateHome: () => void;
  onNavigateLatest: () => void;
  onNavigateDiscography: () => void;
  onNavigateCritic: () => void;
  onNavigateAllThings: () => void;
  onOpenArchive: () => void;
  lang: SiteLanguage;
  onChangeLang: (lang: SiteLanguage) => void;
  isSubView?: boolean;
  isLatestView?: boolean;
  isDiscographyView?: boolean;
  isCriticView?: boolean;
  isAllThingsView?: boolean;
  navStoryLabel?: string;
  socialXUrl?: string;
  socialFacebookUrl?: string;
  socialInstagramUrl?: string;
  editMode?: boolean;
  onEditHeaderSettings?: () => void;
}

const CONTENT_TAGS = new Set([
  'IMG',
  'VIDEO',
  'CANVAS',
  'ARTICLE',
  'BLOCKQUOTE',
  'H1',
  'H2',
  'H3',
  'H4',
  'P',
  'A',
  'BUTTON',
  'INPUT',
  'FIGURE',
  'LI',
  'TABLE',
  'HR',
]);

function isNonWhiteOpaqueBg(bg: string): boolean {
  if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') return false;
  const match = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (!match) return false;
  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  const a = match[4] !== undefined ? Number(match[4]) : 1;
  if (a < 0.05) return false;
  return r < 248 || g < 248 || b < 248;
}

function hasDirectText(el: Element): boolean {
  for (let i = 0; i < el.childNodes.length; i += 1) {
    const node = el.childNodes[i];
    if (node.nodeType === Node.TEXT_NODE && node.textContent && node.textContent.trim().length > 0) {
      return true;
    }
  }
  return false;
}

export const Header: React.FC<HeaderProps> = ({
  onNavigateHome,
  onNavigateLatest,
  onNavigateDiscography,
  onNavigateCritic,
  onNavigateAllThings,
  onOpenArchive,
  lang,
  onChangeLang,
  isSubView = false,
  isLatestView = false,
  isDiscographyView = false,
  isCriticView = false,
  isAllThingsView = false,
  navStoryLabel = 'THE LATEST',
  socialXUrl = 'https://x.com/DICE_SONRAY',
  socialFacebookUrl = 'https://www.facebook.com/DICE.SONRAY',
  socialInstagramUrl = 'https://www.instagram.com/dice.sonray/',
  editMode = false,
  onEditHeaderSettings,
}) => {
  const [isOverContent, setIsOverContent] = useState(false);
  const [isScrollFolded, setIsScrollFolded] = useState(false);
  const [hasEntranceSettled, setHasEntranceSettled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [isNavFolded, setIsNavFolded] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1240 : false
  );
  const headerRef = useRef<HTMLElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const logoRef = useRef<HTMLAnchorElement | null>(null);
  const rightControlsRef = useRef<HTMLDivElement | null>(null);
  const measureNavRef = useRef<HTMLDivElement | null>(null);
  const langMenuRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScrollYRef = useRef<number>(
    typeof window !== 'undefined' ? window.scrollY : 0
  );

  const ui = getUiCopy(lang);
  const currentLangOption =
    LANGUAGE_OPTIONS.find((opt) => opt.code === lang) ?? LANGUAGE_OPTIONS[0];

  useEffect(() => {
    const timer = window.setTimeout(() => setHasEntranceSettled(true), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  // Unfold header whenever route switches or an interactive header menu is open
  useEffect(() => {
    setIsScrollFolded(false);
    lastScrollYRef.current = typeof window !== 'undefined' ? window.scrollY : 0;
  }, [isSubView, isLatestView, isDiscographyView, isCriticView, isAllThingsView]);

  useEffect(() => {
    if (mobileMenuOpen || langMenuOpen) {
      setIsScrollFolded(false);
    }
  }, [mobileMenuOpen, langMenuOpen]);

  useEffect(() => {
    const handleScrollDirection = () => {
      const currentY = Math.max(0, window.scrollY || window.pageYOffset || 0);
      const prevY = lastScrollYRef.current;
      const delta = currentY - prevY;
      lastScrollYRef.current = currentY;

      if (mobileMenuOpen || langMenuOpen || currentY <= 56) {
        setIsScrollFolded(false);
        return;
      }

      if (delta > 4 && currentY > 88) {
        setIsScrollFolded(true);
      } else if (delta < -4) {
        setIsScrollFolded(false);
      }
    };

    const handleTopHover = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.clientY <= 28) {
        setIsScrollFolded(false);
      }
    };

    window.addEventListener('scroll', handleScrollDirection, { passive: true });
    window.addEventListener('pointermove', handleTopHover, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScrollDirection);
      window.removeEventListener('pointermove', handleTopHover);
    };
  }, [mobileMenuOpen, langMenuOpen]);

  const checkOverlap = useCallback(() => {
    const bar = barRef.current;
    const header = headerRef.current;
    if (!bar || !header) return;

    const rect = bar.getBoundingClientRect();
    const sampleXs = [0.1, 0.24, 0.38, 0.5, 0.62, 0.76, 0.9].map(
      (ratio) => rect.left + rect.width * ratio
    );
    const sampleYs = [
      Math.max(2, rect.top + rect.height * 0.4),
      Math.max(2, rect.bottom - 5),
    ];

    let overlapping = false;

    outer: for (const y of sampleYs) {
      for (const x of sampleXs) {
        const stack = document.elementsFromPoint(x, y);
        for (const el of stack) {
          if (header.contains(el)) continue;
          const tag = el.tagName;
          if (tag === 'HTML' || tag === 'BODY' || tag === 'MAIN') continue;
          if (el.id === 'root') continue;

          if (CONTENT_TAGS.has(tag)) {
            overlapping = true;
            break outer;
          }

          if (tag === 'SVG' || tag === 'svg') {
            const svgRect = el.getBoundingClientRect();
            if (svgRect.height > 18 && svgRect.width > 18) {
              overlapping = true;
              break outer;
            }
          }

          if (tag === 'SPAN' && hasDirectText(el)) {
            overlapping = true;
            break outer;
          }

          if (isNonWhiteOpaqueBg(window.getComputedStyle(el).backgroundColor)) {
            overlapping = true;
            break outer;
          }
        }
      }
    }

    setIsOverContent(overlapping);
  }, []);

  useEffect(() => {
    const scheduleCheck = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        checkOverlap();
      });
    };

    scheduleCheck();
    const t1 = window.setTimeout(checkOverlap, 320);
    const t2 = window.setTimeout(checkOverlap, 1200);

    window.addEventListener('scroll', scheduleCheck, { passive: true });
    window.addEventListener('resize', scheduleCheck, { passive: true });

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('scroll', scheduleCheck);
      window.removeEventListener('resize', scheduleCheck);
    };
  }, [checkOverlap, isSubView, isLatestView, isDiscographyView, isCriticView, isAllThingsView]);

  useEffect(() => {
    const updateNavFold = () => {
      const bar = barRef.current;
      const logo = logoRef.current;
      const right = rightControlsRef.current;
      const measureNav = measureNavRef.current;
      if (!bar || !logo || !right || !measureNav) return;

      const barInnerWidth = bar.clientWidth - 48; // horizontal padding budget
      const requiredWidth =
        logo.offsetWidth + measureNav.offsetWidth + right.offsetWidth + 56;
      const shouldFold = window.innerWidth < 1180 || barInnerWidth < requiredWidth;

      setIsNavFolded((prev) => (prev === shouldFold ? prev : shouldFold));
    };

    updateNavFold();
    document.fonts?.ready.then(updateNavFold).catch(() => {});

    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateNavFold) : null;
    if (ro && barRef.current) ro.observe(barRef.current);
    window.addEventListener('resize', updateNavFold, { passive: true });

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateNavFold);
    };
  }, [lang, navStoryLabel, editMode, socialXUrl, socialFacebookUrl, socialInstagramUrl]);

  useEffect(() => {
    if (!isNavFolded && mobileMenuOpen) {
      setMobileMenuOpen(false);
    }
  }, [isNavFolded, mobileMenuOpen]);

  useEffect(() => {
    if (!langMenuOpen && !mobileMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (langMenuOpen && langMenuRef.current && !langMenuRef.current.contains(target)) {
        setLangMenuOpen(false);
      }
      if (mobileMenuOpen && headerRef.current && !headerRef.current.contains(target)) {
        setMobileMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLangMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [langMenuOpen, mobileMenuOpen]);

  const handleLatestClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigateLatest();
  };

  const handleDiscographyClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigateDiscography();
  };

  const handleCriticClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigateCritic();
  };

  const handleAllThingsClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigateAllThings();
  };

  const navItemClass =
    'group relative inline-flex items-center px-2.5 xl:px-3 py-1.5 rounded-[8px] text-[11.5px] xl:text-[12.5px] font-medium tracking-wide uppercase text-[#18181B] hover:text-[#111111] transition-colors duration-500 whitespace-nowrap shrink-0 cursor-pointer';

  const renderNavUnderline = (active = false) => (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute left-2.5 right-2.5 bottom-0.5 h-[1.5px] rounded-full bg-[#111111] transition-all duration-700 ease-[cubic-bezier(0.12,1,0.24,1)] origin-left ${
        active
          ? 'scale-x-100 opacity-100'
          : 'scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-100'
      }`}
    />
  );

  const frosted = isOverContent || mobileMenuOpen;

  return (
    <header
      ref={headerRef}
      id="top"
      aria-hidden={isScrollFolded || undefined}
      className="fixed top-2.5 sm:top-3 inset-x-0 z-50 w-full px-3 sm:px-5 lg:px-6 xl:px-7 pointer-events-none"
    >
      <motion.div
        ref={barRef}
        initial={{ opacity: 0, y: -12 }}
        animate={isScrollFolded ? { opacity: 0, y: -96 } : { opacity: 1, y: 0 }}
        transition={
          hasEntranceSettled
            ? { duration: 0.38, ease: [0.16, 1, 0.3, 1] }
            : { duration: 1.35, ease: [0.12, 1, 0.24, 1] }
        }
        className={`${
          isScrollFolded ? 'pointer-events-none' : 'pointer-events-auto'
        } w-full rounded-[14px] border transition-[background-color,border-color,box-shadow] duration-1000 ease-[cubic-bezier(0.12,1,0.24,1)] px-3.5 sm:px-5 lg:px-6 h-14 sm:h-[60px] flex items-center justify-between gap-4 ${
          frosted
            ? 'bg-white/70 backdrop-blur-xl backdrop-saturate-150 border-black/[0.08] shadow-[0_8px_28px_rgba(17,17,17,0.06)]'
            : 'bg-white/80 backdrop-blur-md border-transparent shadow-none'
        }`}
      >
        {/* Off-flow width twin to measure true intrinsic width of translated NAV tabs */}
        <div
          ref={measureNavRef}
          aria-hidden="true"
          className="pointer-events-none fixed -top-[9999px] -left-[9999px] invisible flex items-center gap-0.5 xl:gap-1.5 whitespace-nowrap"
        >
          <span className={navItemClass}>{navStoryLabel}</span>
          <span className={navItemClass}>{ui.navDiscography}</span>
          <span className={navItemClass}>{ui.navCritic}</span>
          <span className={navItemClass}>{ui.navAllThings}</span>
        </div>

        {/* Left: Brand Logo + Navigation Links */}
        <div className="flex items-center gap-3 xl:gap-6 min-w-0">
          <a
            ref={logoRef}
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setMobileMenuOpen(false);
              onNavigateHome();
            }}
            aria-label="PRIZE FOR DICE | BLOG"
            className="inline-flex items-center shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-[6px] overflow-hidden h-9 sm:h-10 w-[138px] sm:w-[154px] xl:w-[168px] transition-opacity duration-400 hover:opacity-75"
          >
            <img
              src="/assets/aistudio/d5adcf17-ee54-4ec4-bbed-2cbfff5836bb-Photoroom_744deb93.png"
              alt="PRIZE FOR DICE | BLOG"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center scale-[1.22]"
            />
          </a>

          {!isNavFolded && (
            <nav aria-label="Main Menu" className="flex items-center gap-0.5 xl:gap-1.5">
              <a
                href="/the-latest"
                onClick={handleLatestClick}
                aria-current={isLatestView ? 'page' : undefined}
                className={`${navItemClass} ${
                  isLatestView ? 'bg-black/[0.08] font-semibold text-[#111111]' : ''
                }`}
              >
                {!isLatestView && renderNavUnderline(false)}
                <span className="relative z-10">{navStoryLabel}</span>
              </a>
              <a
                href="/discography"
                onClick={handleDiscographyClick}
                aria-current={isDiscographyView ? 'page' : undefined}
                className={`${navItemClass} ${
                  isDiscographyView ? 'bg-black/[0.08] font-semibold text-[#111111]' : ''
                }`}
              >
                {!isDiscographyView && renderNavUnderline(false)}
                <span className="relative z-10">{ui.navDiscography}</span>
              </a>
              <a
                href="/the-critic-and-interview"
                onClick={handleCriticClick}
                aria-current={isCriticView ? 'page' : undefined}
                className={`${navItemClass} ${
                  isCriticView ? 'bg-black/[0.08] font-semibold text-[#111111]' : ''
                }`}
              >
                {!isCriticView && renderNavUnderline(false)}
                <span className="relative z-10">{ui.navCritic}</span>
              </a>
              <a
                href="/all-things-dice"
                onClick={handleAllThingsClick}
                aria-current={isAllThingsView ? 'page' : undefined}
                className={`${navItemClass} ${
                  isAllThingsView ? 'bg-black/[0.08] font-semibold text-[#111111]' : ''
                }`}
              >
                {!isAllThingsView && renderNavUnderline(false)}
                <span className="relative z-10">{ui.navAllThings}</span>
              </a>
            </nav>
          )}
        </div>

        {/* Right: Minimal Social Icons + Language Switcher + Search Trigger */}
        <div ref={rightControlsRef} className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <div className="hidden xl:flex items-center gap-0.5 text-[#18181B]">
            {socialXUrl && (
              <a
                href={socialXUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="X (Twitter)"
                className="w-9 h-9 inline-flex items-center justify-center rounded-[6px] hover:bg-black/[0.05] hover:text-[#111111] transition-colors duration-300"
              >
                <svg viewBox="0 0 24 24" className="w-[15px] h-[15px]" fill="currentColor" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
            )}
            {socialFacebookUrl && (
              <a
                href={socialFacebookUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="w-9 h-9 inline-flex items-center justify-center rounded-[6px] hover:bg-black/[0.05] hover:text-[#111111] transition-colors duration-300"
              >
                <svg viewBox="0 0 24 24" className="w-[15px] h-[15px]" fill="currentColor" aria-hidden="true">
                  <path d="M13.5 22v-8.2h2.75l.41-3.2H13.5V8.55c0-.93.26-1.56 1.59-1.56h1.7V4.12c-.29-.04-1.3-.12-2.47-.12-2.45 0-4.12 1.49-4.12 4.24v2.36H7.43v3.2h2.77V22h3.3z" />
                </svg>
              </a>
            )}
            {socialInstagramUrl && (
              <a
                href={socialInstagramUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="w-9 h-9 inline-flex items-center justify-center rounded-[6px] hover:bg-black/[0.05] hover:text-[#111111] transition-colors duration-300"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-[15px] h-[15px]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
            )}
          </div>

          {/* Multi-language Dropdown Switcher */}
          <div ref={langMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setLangMenuOpen((prev) => !prev)}
              aria-label={ui.languageAria}
              aria-expanded={langMenuOpen}
              aria-haspopup="listbox"
              className={`h-9 px-2.5 inline-flex items-center gap-1.5 rounded-[8px] text-[11.5px] font-semibold text-[#18181B] hover:bg-black/[0.06] hover:text-[#111111] active:scale-[0.97] transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0 ${
                frosted ? 'border border-black/[0.08] bg-white/50' : 'border border-transparent'
              }`}
            >
              <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{currentLangOption.shortLabel}</span>
            </button>

            <AnimatePresence>
              {langMenuOpen && (
                <motion.div
                  key="lang-dropdown-menu"
                  role="listbox"
                  aria-label={ui.languageAria}
                  initial={{ opacity: 0, y: 6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.97 }}
                  transition={{ duration: 0.22, ease: [0.12, 1, 0.24, 1] }}
                  className="absolute right-0 mt-2 w-40 rounded-[14px] bg-white/95 backdrop-blur-xl border border-black/[0.08] shadow-[0_14px_34px_rgba(17,17,17,0.12)] p-1.5 z-50"
                >
                  {LANGUAGE_OPTIONS.map((opt) => {
                    const active = opt.code === lang;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          onChangeLang(opt.code);
                          setLangMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-[9px] text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#111111] text-white font-semibold'
                            : 'text-[#18181B] hover:bg-black/[0.05] font-medium'
                        }`}
                      >
                        <span className="truncate">{opt.nativeLabel}</span>
                        <span className="flex items-center gap-1 shrink-0 text-[10.5px] opacity-75">
                          <span>{opt.shortLabel}</span>
                          {active && <Check className="w-3 h-3" aria-hidden="true" />}
                        </span>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setLangMenuOpen(false);
              onOpenArchive();
            }}
            aria-label={ui.searchAria}
            className={`w-9 h-9 inline-flex items-center justify-center rounded-[8px] text-[#18181B] hover:bg-black/[0.06] hover:text-[#111111] active:scale-[0.96] transition-all duration-300 cursor-pointer shrink-0 ${
              frosted ? 'border border-black/[0.08] bg-white/50' : 'border border-transparent'
            }`}
          >
            <Search className="w-[16px] h-[16px]" />
          </button>

          {isNavFolded && (
            <button
              type="button"
              onClick={() => {
                setLangMenuOpen(false);
                setMobileMenuOpen((prev) => !prev);
              }}
              aria-label={mobileMenuOpen ? ui.closeMenuAria : ui.openMenuAria}
              aria-expanded={mobileMenuOpen}
              className={`w-9 h-9 inline-flex items-center justify-center rounded-[8px] text-[#18181B] hover:bg-black/[0.06] hover:text-[#111111] active:scale-[0.96] transition-all duration-300 cursor-pointer shrink-0 ${
                frosted ? 'border border-black/[0.08] bg-white/50' : 'border border-transparent'
              }`}
            >
              {mobileMenuOpen ? (
                <X className="w-[17px] h-[17px]" />
              ) : (
                <Menu className="w-[17px] h-[17px]" />
              )}
            </button>
          )}

          {editMode && onEditHeaderSettings && (
            <button
              type="button"
              onClick={onEditHeaderSettings}
              aria-label="แก้ไขเมนูและโซเชียลบนแถบด้านบน"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] bg-[#111111] text-white text-[11px] font-medium hover:bg-[#7C3AED] active:scale-[0.97] transition-all duration-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Pencil className="w-3 h-3" />
              <span className="hidden md:inline">แก้ไขเมนู</span>
            </button>
          )}
        </div>
      </motion.div>

      <AnimatePresence>
        {isNavFolded && mobileMenuOpen && (
          <motion.nav
            key="mobile-menu-panel"
            aria-label="Collapsed Navigation Menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.45, ease: [0.12, 1, 0.24, 1] }}
            className="pointer-events-auto w-full sm:w-[340px] sm:ml-auto mt-2 rounded-[14px] bg-white/92 backdrop-blur-xl backdrop-saturate-150 border border-black/[0.08] shadow-[0_14px_36px_rgba(17,17,17,0.1)] p-2.5 flex flex-col gap-1"
          >
            <a
              href="/the-latest"
              onClick={handleLatestClick}
              aria-current={isLatestView ? 'page' : undefined}
              className={`px-4 py-3 rounded-[8px] text-sm uppercase tracking-wide transition-colors duration-300 ${
                isLatestView
                  ? 'bg-black/[0.08] font-semibold text-[#111111]'
                  : 'font-medium text-[#18181B] hover:bg-black/[0.05]'
              }`}
            >
              {navStoryLabel}
            </a>
            <a
              href="/discography"
              onClick={handleDiscographyClick}
              aria-current={isDiscographyView ? 'page' : undefined}
              className={`px-4 py-3 rounded-[8px] text-sm uppercase tracking-wide transition-colors duration-300 ${
                isDiscographyView
                  ? 'bg-black/[0.08] font-semibold text-[#111111]'
                  : 'font-medium text-[#18181B] hover:bg-black/[0.05]'
              }`}
            >
              {ui.navDiscography}
            </a>
            <a
              href="/the-critic-and-interview"
              onClick={handleCriticClick}
              aria-current={isCriticView ? 'page' : undefined}
              className={`px-4 py-3 rounded-[8px] text-sm uppercase tracking-wide transition-colors duration-300 ${
                isCriticView
                  ? 'bg-black/[0.08] font-semibold text-[#111111]'
                  : 'font-medium text-[#18181B] hover:bg-black/[0.05]'
              }`}
            >
              {ui.navCritic}
            </a>
            <a
              href="/all-things-dice"
              onClick={handleAllThingsClick}
              aria-current={isAllThingsView ? 'page' : undefined}
              className={`px-4 py-3 rounded-[8px] text-sm uppercase tracking-wide transition-colors duration-300 ${
                isAllThingsView
                  ? 'bg-black/[0.08] font-semibold text-[#111111]'
                  : 'font-medium text-[#18181B] hover:bg-black/[0.05]'
              }`}
            >
              {ui.navAllThings}
            </a>

            <div className="px-4 pt-2.5 pb-1.5 mt-1 border-t border-black/[0.07] flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-neutral-500">{ui.languageLabel}</span>
              <div className="flex flex-wrap items-center gap-1">
                {LANGUAGE_OPTIONS.map((opt) => {
                  const active = opt.code === lang;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => {
                        onChangeLang(opt.code);
                        setMobileMenuOpen(false);
                      }}
                      className={`px-2.5 py-1 rounded-[7px] text-[11px] transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#111111] text-white font-semibold'
                          : 'bg-black/[0.04] text-[#18181B] hover:bg-black/[0.08]'
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {(socialXUrl || socialFacebookUrl || socialInstagramUrl) && (
              <div className="xl:hidden flex items-center gap-4 px-4 pt-2 pb-1.5 border-t border-black/[0.07] text-xs text-neutral-600">
                {socialXUrl && (
                  <a href={socialXUrl} target="_blank" rel="noreferrer" className="hover:text-[#111111]">
                    X (Twitter)
                  </a>
                )}
                {socialFacebookUrl && (
                  <a href={socialFacebookUrl} target="_blank" rel="noreferrer" className="hover:text-[#111111]">
                    Facebook
                  </a>
                )}
                {socialInstagramUrl && (
                  <a href={socialInstagramUrl} target="_blank" rel="noreferrer" className="hover:text-[#111111]">
                    Instagram
                  </a>
                )}
              </div>
            )}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
};
