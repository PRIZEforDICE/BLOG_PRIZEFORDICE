import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Loader2, Lock, ShieldAlert, X } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  authRecordToBlogAdmin,
  type BlogAdminUser,
  signOutAdmin,
  subscribeColdStartStatus,
  subscribePocketBaseAuth,
} from './pocketbase';
import { Header } from './components/Header';
import { EditorialArtwork } from './components/EditorialArtwork';
import { SequentialUnderlineText } from './components/SequentialUnderlineText';
import { DiceBlockCursor } from './components/DiceBlockCursor';
import { ScrollStoryMarqueeSection } from './components/SectionMarquee';
import { ManifestoQuoteSection } from './components/ManifestoQuoteSection';
import { ExpandingBottomBanner } from './components/ExpandingBottomBanner';
import { ArticlePage } from './components/ArticlePage';
import { DiscographyPage } from './components/DiscographyPage';
import { LatestPage } from './components/LatestPage';
import { CriticInterviewPage } from './components/CriticInterviewPage';
import { AllThingsDicePage } from './components/AllThingsDicePage';
import { ArchiveModal } from './components/ReaderModal';
import { AdminPage } from './components/AdminPage';
import {
  getInitialSiteLanguage,
  getUiCopy,
  hasStaticArticleCardTranslation,
  localizeArticleEntry,
  localizeCategoryLabel,
  localizeSiteSettings,
  persistSiteLanguage,
  SiteLanguage,
} from './i18n/translations';
import {
  autoTranslateArticleSummaries,
  subscribeAutoTranslations,
} from './services/translationService';
import {
  AdminCardOverlay,
  AdminFloatingBar,
  AdminSectionBar,
  InlineTextEditor,
} from './components/InlineEditControls';
import {
  QuickAdminAuthModal,
  QuickArticleDrawer,
  QuickSiteAndRolesDrawer,
} from './components/LiveAdminDrawers';
import { useTouchBlogSelect } from './hooks/useTouchBlogSelect';
import {
  fetchAllArticlesForAdmin,
  fetchContentVisibility,
  fetchPublishedArticles,
  fetchSiteSettings,
  saveSiteSettings,
  verifyAdminAccess,
} from './services/cmsService';
import {
  CmsArticle,
  ContentVisibility,
  createBlankCmsArticle,
  DEFAULT_SITE_SETTINGS,
  EditorialCategory,
  EMPTY_CONTENT_VISIBILITY,
  getCategoryDisplayLabel,
  getEffectiveCategories,
  SiteSettings,
} from './types/cms';
import {
  EditorialEntry,
  LATEST_POSTS,
  ARIRANG_LYRICS,
  STORY_CARDS,
  STORY_ARCHIVE_LIST,
  CRITIC_INTERVIEW_ITEMS,
  ALL_THINGS_BTS_ITEMS,
  BTS_SPEECHES,
} from './data/candycloverData';

const CurvedArrow: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    aria-hidden="true"
    width="18"
    height="18"
    viewBox="0 0 22 22"
    fill="none"
    className={`inline-block transition-transform duration-700 ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:translate-x-1 ${className}`}
  >
    <path
      d="M4 11H18M18 11L12.5 5.5M18 11L12.5 16.5"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ALL_THINGS_TABS = [
  'DICE ANNIVERSARY',
  'HOW TO',
  'IN T-POP SCENE',
  'THE LETTER',
] as const;

type CriticTab = 'THE CRITIC' | 'THE INTERVIEW';

function checkIsAdminUrl(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  const params = new URLSearchParams(window.location.search);
  return path === '/admin' || params.get('admin') === '1';
}

function checkIsDiscographyUrl(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  const params = new URLSearchParams(window.location.search);
  return path === '/discography' || params.get('page') === 'discography';
}

function checkIsLatestUrl(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  const params = new URLSearchParams(window.location.search);
  return path === '/the-latest' || path === '/latest' || params.get('page') === 'latest';
}

function checkIsCriticUrl(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  const params = new URLSearchParams(window.location.search);
  return (
    path === '/the-critic-and-interview' ||
    path === '/critic-and-interview' ||
    path === '/critic' ||
    params.get('page') === 'critic'
  );
}

function checkIsAllThingsUrl(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  const params = new URLSearchParams(window.location.search);
  return (
    path === '/all-things-dice' ||
    path === '/all-things' ||
    params.get('page') === 'all-things'
  );
}

function getCriticTabFromUrl(): CriticTab {
  const params = new URLSearchParams(window.location.search);
  return params.get('tab') === 'interview' ? 'THE INTERVIEW' : 'THE CRITIC';
}

function getAllThingsTabFromUrl(): string {
  const params = new URLSearchParams(window.location.search);
  return params.get('cat') || 'ALL';
}

function mergeSectionEntries(
  defaults: EditorialEntry[],
  cmsPublished: CmsArticle[],
  categories: string[],
  blockedIds?: ReadonlySet<string>,
  deletedIds?: ReadonlySet<string>
): EditorialEntry[] {
  const cmsById = new Map(cmsPublished.map((a) => [a.id, a]));
  const defaultIds = new Set(defaults.map((d) => d.id));

  const addedFromCms = cmsPublished
    .filter(
      (a) =>
        categories.includes(a.category) &&
        !defaultIds.has(a.id) &&
        !deletedIds?.has(a.id)
    )
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const overriddenDefaults = defaults
    .map((def) => {
      const cmsOverride = cmsById.get(def.id);
      if (cmsOverride) return deletedIds?.has(def.id) ? null : cmsOverride;
      if (blockedIds?.has(def.id)) return null;
      return def;
    })
    .filter((item): item is EditorialEntry => item !== null);

  return [...addedFromCms, ...overriddenDefaults];
}

export default function App() {
  const [criticTab, setCriticTab] = useState<CriticTab>('THE CRITIC');
  const [allThingsTab, setAllThingsTab] = useState<string>('HOW TO');
  const arirangCarouselRef = useRef<HTMLDivElement | null>(null);

  const [user, setUser] = useState<BlogAdminUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [adminDeniedNotice, setAdminDeniedNotice] = useState<string | null>(null);
  const [isPocketBaseWaking, setIsPocketBaseWaking] = useState(false);

  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [contentVisibility, setContentVisibility] = useState<ContentVisibility>(
    EMPTY_CONTENT_VISIBILITY
  );
  const [publishedArticles, setPublishedArticles] = useState<CmsArticle[]>([]);
  const [adminArticles, setAdminArticles] = useState<CmsArticle[]>([]);
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => checkIsAdminUrl());
  const [isDiscographyRoute, setIsDiscographyRoute] = useState<boolean>(
    () => !checkIsAdminUrl() && checkIsDiscographyUrl()
  );
  const [isLatestRoute, setIsLatestRoute] = useState<boolean>(
    () => !checkIsAdminUrl() && !checkIsDiscographyUrl() && checkIsLatestUrl()
  );
  const [lang, setLang] = useState<SiteLanguage>(() => getInitialSiteLanguage());
  const [translationCacheVersion, setTranslationCacheVersion] = useState(0);

  useEffect(() => {
    persistSiteLanguage(lang);
  }, [lang]);

  useEffect(() => {
    return subscribeAutoTranslations(() => {
      setTranslationCacheVersion((v) => v + 1);
    });
  }, []);

  const [isCriticRoute, setIsCriticRoute] = useState<boolean>(
    () =>
      !checkIsAdminUrl() &&
      !checkIsDiscographyUrl() &&
      !checkIsLatestUrl() &&
      checkIsCriticUrl()
  );
  const [isAllThingsRoute, setIsAllThingsRoute] = useState<boolean>(
    () =>
      !checkIsAdminUrl() &&
      !checkIsDiscographyUrl() &&
      !checkIsLatestUrl() &&
      !checkIsCriticUrl() &&
      checkIsAllThingsUrl()
  );
  const [criticPageTab, setCriticPageTab] = useState<CriticTab>(() => getCriticTabFromUrl());
  const [allThingsPageTab, setAllThingsPageTab] = useState<string>(() => getAllThingsTabFromUrl());
  const [returnRoute, setReturnRoute] = useState<
    'home' | 'discography' | 'latest' | 'critic' | 'all-things'
  >('home');

  const [quickEditArticle, setQuickEditArticle] = useState<CmsArticle | null>(null);
  const [quickSettingsTab, setQuickSettingsTab] = useState<'nav' | 'banner' | 'roles' | null>(
    null
  );
  const [showAdminAuthModal, setShowAdminAuthModal] = useState(false);
  const [livePreviewArticle, setLivePreviewArticle] = useState<CmsArticle | null>(null);
  const [livePreviewSettings, setLivePreviewSettings] = useState<SiteSettings | null>(null);

  useEffect(() => {
    return subscribeColdStartStatus((waking) => {
      setIsPocketBaseWaking(waking);
    });
  }, []);

  const userUid = user?.uid ?? null;

  useEffect(() => {
    const unsubscribe = subscribePocketBaseAuth((record) => {
      if (!record) {
        setUser((prev) => (prev === null ? prev : null));
        setAuthReady(true);
        return;
      }
      const admin = authRecordToBlogAdmin(record);
      if (admin) {
        setUser((prev) =>
          prev &&
          prev.uid === admin.uid &&
          prev.email === admin.email &&
          prev.role === admin.role &&
          prev.isActive === admin.isActive &&
          prev.displayName === admin.displayName
            ? prev
            : admin
        );
        setAuthReady(true);
      } else {
        setUser(null);
        setIsAdmin(false);
        setEditMode(false);
        setAdminArticles([]);
        setShowAdminAuthModal(false);
        setArchiveModal(null);
        setSelectedEntry(null);
        setIsAdminRoute(false);
        setIsDiscographyRoute(false);
        setIsLatestRoute(false);
        setIsCriticRoute(false);
        setIsAllThingsRoute(false);
        setReturnRoute('home');
        if (window.location.pathname !== '/' || window.location.search) {
          window.history.replaceState({}, '', '/');
        }
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        setAdminDeniedNotice('ขออภัย คุณไม่มีสิทธิ์ในฐานะแอดมิน');
        signOutAdmin();
        setAuthReady(true);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!adminDeniedNotice) return;
    const timer = window.setTimeout(() => {
      setAdminDeniedNotice(null);
    }, 6500);
    return () => window.clearTimeout(timer);
  }, [adminDeniedNotice]);

  useEffect(() => {
    let active = true;
    async function checkAdminRole() {
      if (!authReady) return;
      if (!userUid) {
        setIsAdmin(false);
        setEditMode(false);
        setAdminArticles([]);
        return;
      }
      setCheckingAdmin(true);
      try {
        const verified = await verifyAdminAccess();
        if (!active) return;
        const hasAdmin = Boolean(verified);
        setIsAdmin(hasAdmin);
        if (hasAdmin) {
          setAdminDeniedNotice(null);
          const allDocs = await fetchAllArticlesForAdmin().catch(() => []);
          if (active) setAdminArticles(allDocs);
          setShowAdminAuthModal((wasOpen) => {
            if (wasOpen) setEditMode(true);
            return false;
          });
        } else {
          setEditMode(false);
          setAdminArticles([]);
          setShowAdminAuthModal(false);
          setArchiveModal(null);
          setSelectedEntry(null);
          setIsAdminRoute(false);
          setIsDiscographyRoute(false);
          setIsLatestRoute(false);
          setIsCriticRoute(false);
          setIsAllThingsRoute(false);
          setReturnRoute('home');
          if (window.location.pathname !== '/' || window.location.search) {
            window.history.replaceState({}, '', '/');
          }
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          setAdminDeniedNotice('ขออภัย คุณไม่มีสิทธิ์ในฐานะแอดมิน');
          signOutAdmin();
        }
      } catch {
        // Keep current authenticated session if transient cold-start network error occurs
      } finally {
        if (active) setCheckingAdmin(false);
      }
    }
    checkAdminRole();
    return () => {
      active = false;
    };
  }, [authReady, userUid]);

  const refreshCmsData = useCallback(async () => {
    try {
      const [settingsResult, articlesResult, visibilityResult] = await Promise.all([
        fetchSiteSettings(),
        fetchPublishedArticles(),
        fetchContentVisibility(),
      ]);
      setSiteSettings(settingsResult);
      setPublishedArticles(articlesResult);
      setContentVisibility(visibilityResult);
      if (isAdmin) {
        const allDocs = await fetchAllArticlesForAdmin();
        setAdminArticles(allDocs);
      }
    } catch (error) {
      console.warn('Could not refresh CMS data:', error);
    }
  }, [isAdmin]);

  useEffect(() => {
    refreshCmsData();
  }, [refreshCmsData]);

  // Refresh public/admin data when user switches back to this tab (throttled, no polling)
  useEffect(() => {
    let lastRefreshAt = Date.now();
    const handleFocusRefresh = () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastRefreshAt < 15000) return;
      lastRefreshAt = now;
      void refreshCmsData();
    };
    window.addEventListener('focus', handleFocusRefresh);
    document.addEventListener('visibilitychange', handleFocusRefresh);
    return () => {
      window.removeEventListener('focus', handleFocusRefresh);
      document.removeEventListener('visibilitychange', handleFocusRefresh);
    };
  }, [refreshCmsData]);

  const saveInlineSetting = useCallback(
    async (patch: Partial<SiteSettings>) => {
      if (!user || !isAdmin) return;
      const next: SiteSettings = { ...siteSettings, ...patch };
      setSiteSettings(next);
      try {
        const saved = await saveSiteSettings(next, user.uid);
        setSiteSettings(saved);
      } catch (error) {
        console.error('Failed to save inline setting:', error);
      }
    },
    [isAdmin, siteSettings, user]
  );

  const openArticleQuickEditor = useCallback(
    (entry: EditorialEntry) => {
      const existing = adminArticles.find((a) => a.id === entry.id);
      if (existing) {
        setQuickEditArticle(existing);
        return;
      }
      setQuickEditArticle({
        ...entry,
        status: 'published',
        isFromPocketBase: false,
      });
    },
    [adminArticles]
  );

  const openNewArticleDrawer = useCallback(
    (category: EditorialCategory = 'THE LATEST') => {
      setQuickEditArticle(
        createBlankCmsArticle(siteSettings.defaultPhotoCredit, category)
      );
    },
    [siteSettings.defaultPhotoCredit]
  );

  const defaultArchiveItems = useMemo(() => {
    const merged = [
      ...LATEST_POSTS,
      ...ARIRANG_LYRICS,
      ...STORY_CARDS,
      ...STORY_ARCHIVE_LIST,
      ...CRITIC_INTERVIEW_ITEMS,
      ...ALL_THINGS_BTS_ITEMS,
      ...BTS_SPEECHES,
    ];
    const seen = new Set<string>();
    return merged.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, []);

  const effectiveSiteSettings = livePreviewSettings ?? siteSettings;

  const effectivePublishedArticles = useMemo(() => {
    if (!livePreviewArticle) return publishedArticles;
    const previewAsPublished: CmsArticle = {
      ...livePreviewArticle,
      title: livePreviewArticle.title.trim()
        ? livePreviewArticle.title
        : 'บทความใหม่ (กำลังเขียน...)',
      status: 'published',
      sortOrder: livePreviewArticle.isFromPocketBase
        ? livePreviewArticle.sortOrder
        : -999999,
    };
    const exists = publishedArticles.some((a) => a.id === previewAsPublished.id);
    if (exists) {
      return publishedArticles.map((a) =>
        a.id === previewAsPublished.id ? previewAsPublished : a
      );
    }
    return [previewAsPublished, ...publishedArticles];
  }, [publishedArticles, livePreviewArticle]);

  const effectiveCategories = useMemo(
    () => getEffectiveCategories(effectiveSiteSettings.categories),
    [effectiveSiteSettings.categories]
  );

  const allThingsCategoryItems = useMemo(() => {
    const items = effectiveCategories.filter((c) => c.placement === 'all_things');
    return items.length > 0
      ? items
      : effectiveCategories.filter((c) => (ALL_THINGS_TABS as readonly string[]).includes(c.id));
  }, [effectiveCategories]);

  useEffect(() => {
    if (
      allThingsCategoryItems.length > 0 &&
      !allThingsCategoryItems.some((c) => c.id === allThingsTab)
    ) {
      setAllThingsTab(allThingsCategoryItems[0].id);
    }
  }, [allThingsCategoryItems, allThingsTab]);

  const deletedArticleIds = useMemo(
    () => new Set(contentVisibility.deletedIds),
    [contentVisibility.deletedIds]
  );

  const blockedDefaultIds = useMemo(
    () => new Set([...contentVisibility.hiddenIds, ...contentVisibility.deletedIds]),
    [contentVisibility.hiddenIds, contentVisibility.deletedIds]
  );

  const visiblePublishedArticles = useMemo(
    () =>
      effectivePublishedArticles.filter((a) => {
        if (livePreviewArticle && a.id === livePreviewArticle.id) return true;
        return !deletedArticleIds.has(a.id);
      }),
    [effectivePublishedArticles, deletedArticleIds, livePreviewArticle]
  );

  const latestPosts = useMemo(() => {
    const cats = new Set([
      'THE LATEST',
      ...effectiveCategories.filter((c) => c.placement === 'latest').map((c) => c.id),
    ]);
    return mergeSectionEntries(
      LATEST_POSTS,
      visiblePublishedArticles,
      Array.from(cats),
      blockedDefaultIds,
      deletedArticleIds
    );
  }, [effectiveCategories, visiblePublishedArticles, blockedDefaultIds, deletedArticleIds]);

  const arirangLyrics = useMemo(() => {
    const cats = new Set([
      'LYRICS',
      ...effectiveCategories.filter((c) => c.placement === 'lyrics').map((c) => c.id),
    ]);
    return mergeSectionEntries(
      ARIRANG_LYRICS,
      visiblePublishedArticles,
      Array.from(cats),
      blockedDefaultIds,
      deletedArticleIds
    );
  }, [effectiveCategories, visiblePublishedArticles, blockedDefaultIds, deletedArticleIds]);

  const storyCards = useMemo(() => {
    const cats = new Set([
      'THE STORY',
      ...effectiveCategories.filter((c) => c.placement === 'story').map((c) => c.id),
    ]);
    return mergeSectionEntries(
      STORY_CARDS,
      visiblePublishedArticles,
      Array.from(cats),
      blockedDefaultIds,
      deletedArticleIds
    );
  }, [effectiveCategories, visiblePublishedArticles, blockedDefaultIds, deletedArticleIds]);

  const storyArchiveList = useMemo(() => {
    const cmsById = new Map(visiblePublishedArticles.map((a) => [a.id, a]));
    return STORY_ARCHIVE_LIST.map((def) => {
      const cmsOverride = cmsById.get(def.id);
      if (cmsOverride) return deletedArticleIds.has(def.id) ? null : cmsOverride;
      if (blockedDefaultIds.has(def.id)) return null;
      return def;
    }).filter((item): item is EditorialEntry => item !== null);
  }, [visiblePublishedArticles, blockedDefaultIds, deletedArticleIds]);

  const criticInterviewItems = useMemo(() => {
    const cats = new Set([
      'THE CRITIC',
      'THE INTERVIEW',
      ...effectiveCategories.filter((c) => c.placement === 'critic').map((c) => c.id),
    ]);
    return mergeSectionEntries(
      CRITIC_INTERVIEW_ITEMS,
      visiblePublishedArticles,
      Array.from(cats),
      blockedDefaultIds,
      deletedArticleIds
    );
  }, [effectiveCategories, visiblePublishedArticles, blockedDefaultIds, deletedArticleIds]);

  const allThingsBtsItems = useMemo(() => {
    const cats = new Set([
      'HOW TO',
      'DICE ANNIVERSARY',
      'IN T-POP SCENE',
      'THE LETTER',
      ...allThingsCategoryItems.map((c) => c.id),
    ]);
    return mergeSectionEntries(
      ALL_THINGS_BTS_ITEMS,
      visiblePublishedArticles,
      Array.from(cats),
      blockedDefaultIds,
      deletedArticleIds
    );
  }, [allThingsCategoryItems, visiblePublishedArticles, blockedDefaultIds, deletedArticleIds]);

  const btsSpeeches = useMemo(
    () =>
      mergeSectionEntries(
        BTS_SPEECHES,
        visiblePublishedArticles,
        ['สุนทรพจน์ DICE'],
        blockedDefaultIds,
        deletedArticleIds
      ),
    [visiblePublishedArticles, blockedDefaultIds, deletedArticleIds]
  );

  const allArchiveItems = useMemo(() => {
    const merged: EditorialEntry[] = [
      ...visiblePublishedArticles,
      ...latestPosts,
      ...arirangLyrics,
      ...storyCards,
      ...storyArchiveList,
      ...criticInterviewItems,
      ...allThingsBtsItems,
      ...btsSpeeches,
    ];
    const seen = new Set<string>();
    return merged.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [
    visiblePublishedArticles,
    latestPosts,
    arirangLyrics,
    storyCards,
    storyArchiveList,
    criticInterviewItems,
    allThingsBtsItems,
    btsSpeeches,
  ]);

  const latestFeedItems = useMemo(() => {
    const merged: EditorialEntry[] = [
      ...visiblePublishedArticles,
      ...latestPosts,
      ...storyCards,
      ...storyArchiveList,
      ...criticInterviewItems,
      ...allThingsBtsItems,
      ...arirangLyrics,
      ...btsSpeeches,
    ];
    const seen = new Set<string>();
    return merged.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [
    visiblePublishedArticles,
    latestPosts,
    storyCards,
    storyArchiveList,
    criticInterviewItems,
    allThingsBtsItems,
    arirangLyrics,
    btsSpeeches,
  ]);

  const getArticleFromUrl = useCallback(() => {
    const params = new URLSearchParams(window.location.search);
    const queryId = params.get('article');
    if (queryId) {
      return allArchiveItems.find((item) => item.id === queryId) || null;
    }
    const cleanPath = window.location.pathname.replace(/^\/+|\/+$/g, '');
    const lowerPath = cleanPath.toLowerCase();
    if (
      cleanPath &&
      lowerPath !== 'api' &&
      !lowerPath.startsWith('api/') &&
      lowerPath !== '_' &&
      !lowerPath.startsWith('_/') &&
      lowerPath !== 'backend' &&
      !lowerPath.startsWith('backend/') &&
      cleanPath !== 'admin' &&
      cleanPath !== 'discography' &&
      cleanPath !== 'the-latest' &&
      cleanPath !== 'latest' &&
      cleanPath !== 'the-critic-and-interview' &&
      cleanPath !== 'critic-and-interview' &&
      cleanPath !== 'critic' &&
      cleanPath !== 'all-things-dice' &&
      cleanPath !== 'all-things'
    ) {
      const decoded = decodeURIComponent(cleanPath);
      return allArchiveItems.find((item) => item.id === decoded) || null;
    }
    return null;
  }, [allArchiveItems]);

  const [selectedEntry, setSelectedEntry] = useState<EditorialEntry | null>(() =>
    checkIsAdminUrl() ? null : getArticleFromUrl()
  );
  const [archiveModal, setArchiveModal] = useState<{
    title: string;
    items: EditorialEntry[];
  } | null>(null);

  useEffect(() => {
    if (isAdminRoute) return;
    const found = getArticleFromUrl();
    if (found) {
      setSelectedEntry((prev) => (prev?.id === found.id ? found : prev ?? found));
    }
  }, [getArticleFromUrl, isAdminRoute]);

  useEffect(() => {
    const handlePopState = () => {
      const adminActive = checkIsAdminUrl();
      const discographyActive = !adminActive && checkIsDiscographyUrl();
      const latestActive = !adminActive && !discographyActive && checkIsLatestUrl();
      const criticActive =
        !adminActive && !discographyActive && !latestActive && checkIsCriticUrl();
      const allThingsActive =
        !adminActive &&
        !discographyActive &&
        !latestActive &&
        !criticActive &&
        checkIsAllThingsUrl();
      setIsAdminRoute(adminActive);
      setIsDiscographyRoute(discographyActive);
      setIsLatestRoute(latestActive);
      setIsCriticRoute(criticActive);
      setIsAllThingsRoute(allThingsActive);
      if (criticActive) {
        setCriticPageTab(getCriticTabFromUrl());
      }
      if (allThingsActive) {
        setAllThingsPageTab(getAllThingsTabFromUrl());
      }
      setSelectedEntry(adminActive ? null : getArticleFromUrl());
      const stateReturn = window.history.state?.returnRoute;
      if (
        stateReturn === 'discography' ||
        stateReturn === 'latest' ||
        stateReturn === 'critic' ||
        stateReturn === 'all-things'
      ) {
        setReturnRoute(stateReturn);
      } else if (window.history.state?.fromDiscography) {
        setReturnRoute('discography');
      } else {
        setReturnRoute('home');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [getArticleFromUrl]);

  const navigateToArticle = useCallback(
    (
      entry: EditorialEntry,
      options?: { from?: 'home' | 'discography' | 'latest' | 'critic' | 'all-things' }
    ) => {
      const from = options?.from ?? 'home';
      const canonical = allArchiveItems.find((item) => item.id === entry.id) ?? entry;
      setArchiveModal(null);
      setIsAdminRoute(false);
      setIsDiscographyRoute(false);
      setIsLatestRoute(false);
      setIsCriticRoute(false);
      setIsAllThingsRoute(false);
      setReturnRoute(from);
      setSelectedEntry(canonical);
      const nextUrl = `/${encodeURIComponent(canonical.id)}`;
      window.history.pushState({ articleId: canonical.id, returnRoute: from }, '', nextUrl);
    },
    [allArchiveItems]
  );

  const navigateToDiscography = useCallback(() => {
    setArchiveModal(null);
    const alreadyThere = isDiscographyRoute && !selectedEntry && !isAdminRoute;
    setIsAdminRoute(false);
    setIsLatestRoute(false);
    setIsCriticRoute(false);
    setIsAllThingsRoute(false);
    setSelectedEntry(null);
    setReturnRoute('home');
    setIsDiscographyRoute(true);
    if (alreadyThere) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({ discography: true }, '', '/discography');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [isAdminRoute, isDiscographyRoute, selectedEntry]);

  const navigateToLatest = useCallback(() => {
    setArchiveModal(null);
    const alreadyThere = isLatestRoute && !selectedEntry && !isAdminRoute;
    setIsAdminRoute(false);
    setIsDiscographyRoute(false);
    setIsCriticRoute(false);
    setIsAllThingsRoute(false);
    setSelectedEntry(null);
    setReturnRoute('home');
    setIsLatestRoute(true);
    if (alreadyThere) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({ latest: true }, '', '/the-latest');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [isAdminRoute, isLatestRoute, selectedEntry]);

  const navigateToCritic = useCallback(
    (tab?: CriticTab) => {
      setArchiveModal(null);
      const nextTab = tab ?? criticPageTab;
      const alreadyThere =
        isCriticRoute && !selectedEntry && !isAdminRoute && nextTab === criticPageTab;
      setIsAdminRoute(false);
      setIsDiscographyRoute(false);
      setIsLatestRoute(false);
      setIsAllThingsRoute(false);
      setSelectedEntry(null);
      setReturnRoute('home');
      setCriticPageTab(nextTab);
      setIsCriticRoute(true);
      if (alreadyThere) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const nextUrl =
        nextTab === 'THE INTERVIEW'
          ? '/the-critic-and-interview?tab=interview'
          : '/the-critic-and-interview';
      window.history.pushState({ critic: true, criticTab: nextTab }, '', nextUrl);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [criticPageTab, isAdminRoute, isCriticRoute, selectedEntry]
  );

  const handleCriticPageTabChange = useCallback((nextTab: CriticTab) => {
    setCriticPageTab(nextTab);
    const nextUrl =
      nextTab === 'THE INTERVIEW'
        ? '/the-critic-and-interview?tab=interview'
        : '/the-critic-and-interview';
    window.history.replaceState({ critic: true, criticTab: nextTab }, '', nextUrl);
  }, []);

  const navigateToAllThings = useCallback(
    (tab?: string) => {
      setArchiveModal(null);
      const nextTab = tab ?? allThingsPageTab;
      const alreadyThere =
        isAllThingsRoute && !selectedEntry && !isAdminRoute && nextTab === allThingsPageTab;
      setIsAdminRoute(false);
      setIsDiscographyRoute(false);
      setIsLatestRoute(false);
      setIsCriticRoute(false);
      setSelectedEntry(null);
      setReturnRoute('home');
      setAllThingsPageTab(nextTab);
      setIsAllThingsRoute(true);
      if (alreadyThere) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const nextUrl =
        nextTab && nextTab !== 'ALL'
          ? `/all-things-dice?cat=${encodeURIComponent(nextTab)}`
          : '/all-things-dice';
      window.history.pushState({ allThings: true, allThingsTab: nextTab }, '', nextUrl);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [allThingsPageTab, isAdminRoute, isAllThingsRoute, selectedEntry]
  );

  const handleAllThingsPageTabChange = useCallback((nextTab: string) => {
    setAllThingsPageTab(nextTab);
    const nextUrl =
      nextTab && nextTab !== 'ALL'
        ? `/all-things-dice?cat=${encodeURIComponent(nextTab)}`
        : '/all-things-dice';
    window.history.replaceState({ allThings: true, allThingsTab: nextTab }, '', nextUrl);
  }, []);

  const navigateHome = useCallback(() => {
    setArchiveModal(null);
    const wasSubView =
      isAdminRoute ||
      isDiscographyRoute ||
      isLatestRoute ||
      isCriticRoute ||
      isAllThingsRoute ||
      Boolean(selectedEntry);
    setIsAdminRoute(false);
    setIsDiscographyRoute(false);
    setIsLatestRoute(false);
    setIsCriticRoute(false);
    setIsAllThingsRoute(false);
    setReturnRoute('home');
    setSelectedEntry(null);
    if (!wasSubView) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', '/');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [
    isAdminRoute,
    isAllThingsRoute,
    isCriticRoute,
    isDiscographyRoute,
    isLatestRoute,
    selectedEntry,
  ]);

  const navigateToAdmin = useCallback(() => {
    setArchiveModal(null);
    setSelectedEntry(null);
    setIsDiscographyRoute(false);
    setIsLatestRoute(false);
    setIsCriticRoute(false);
    setIsAllThingsRoute(false);
    setReturnRoute('home');
    setIsAdminRoute(true);
    window.history.pushState({ admin: true }, '', '/admin');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    const handleAdminShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        navigateToAdmin();
      }
    };
    window.addEventListener('keydown', handleAdminShortcut);
    return () => window.removeEventListener('keydown', handleAdminShortcut);
  }, [navigateToAdmin]);

  const {
    armedId,
    setArmedId,
    handlePointerDown,
    handleKeyDown,
    handleActivate,
  } = useTouchBlogSelect(navigateToArticle);

  const ui = useMemo(() => getUiCopy(lang), [lang]);

  const localizedSiteSettings = useMemo(
    () => localizeSiteSettings(effectiveSiteSettings, lang),
    [effectiveSiteSettings, lang]
  );

  const localizedLatestPosts = useMemo(
    () => latestPosts.map((entry) => localizeArticleEntry(entry, lang)),
    [lang, latestPosts, translationCacheVersion]
  );

  const localizedArirangLyrics = useMemo(
    () => arirangLyrics.map((entry) => localizeArticleEntry(entry, lang)),
    [arirangLyrics, lang, translationCacheVersion]
  );

  const localizedStoryCards = useMemo(
    () => storyCards.map((entry) => localizeArticleEntry(entry, lang)),
    [lang, storyCards, translationCacheVersion]
  );

  const localizedStoryArchiveList = useMemo(
    () => storyArchiveList.map((entry) => localizeArticleEntry(entry, lang)),
    [lang, storyArchiveList, translationCacheVersion]
  );

  const localizedCriticInterviewItems = useMemo(
    () => criticInterviewItems.map((entry) => localizeArticleEntry(entry, lang)),
    [criticInterviewItems, lang, translationCacheVersion]
  );

  const localizedAllThingsBtsItems = useMemo(
    () => allThingsBtsItems.map((entry) => localizeArticleEntry(entry, lang)),
    [allThingsBtsItems, lang, translationCacheVersion]
  );

  const localizedAllArchiveItems = useMemo(
    () => allArchiveItems.map((entry) => localizeArticleEntry(entry, lang)),
    [allArchiveItems, lang, translationCacheVersion]
  );

  const localizedLatestFeedItems = useMemo(
    () => latestFeedItems.map((entry) => localizeArticleEntry(entry, lang)),
    [lang, latestFeedItems, translationCacheVersion]
  );

  useEffect(() => {
    if (lang === 'th' || isAdminRoute || allArchiveItems.length === 0) return;
    const missing = allArchiveItems.filter(
      (entry) => !hasStaticArticleCardTranslation(entry, lang)
    );
    if (missing.length === 0) return;
    void autoTranslateArticleSummaries(missing, lang);
  }, [allArchiveItems, isAdminRoute, lang]);

  const latestLead = localizedLatestPosts[0];
  const latestSecondary = localizedLatestPosts.slice(1, 5);

  const leadStory = localizedStoryCards[0];
  const secondaryStories = localizedStoryCards.slice(1, 3);

  const criticDisplay = useMemo(() => {
    if (criticTab === 'THE INTERVIEW') {
      const interviews = localizedCriticInterviewItems.filter(
        (item) => item.category === 'THE INTERVIEW'
      );
      const rest = localizedCriticInterviewItems.filter(
        (item) => item.category !== 'THE INTERVIEW'
      );
      return {
        left: interviews[0] || localizedCriticInterviewItems[0],
        center: interviews[1] || interviews[0] || localizedCriticInterviewItems[1],
        right: interviews[2] || rest[0] || localizedCriticInterviewItems[2],
        bottomRow: [...interviews.slice(3), ...rest].slice(0, 4),
      };
    }

    // Default THE CRITIC layout matching reference editorial composition
    return {
      left: localizedCriticInterviewItems[0],
      center: localizedCriticInterviewItems[1],
      right: localizedCriticInterviewItems[2],
      bottomRow: localizedCriticInterviewItems.slice(3, 7),
    };
  }, [criticTab, localizedCriticInterviewItems]);

  const allThingsDisplay = useMemo(() => {
    const filtered = localizedAllThingsBtsItems.filter(
      (item) => item.category === allThingsTab
    );
    if (filtered.length >= 3) return filtered.slice(0, 3);
    const others = localizedAllThingsBtsItems.filter(
      (item) => item.category !== allThingsTab
    );
    return [...filtered, ...others].slice(0, 3);
  }, [allThingsTab, localizedAllThingsBtsItems]);

  const scrollCarousel = (direction: 'left' | 'right') => {
    const el = arirangCarouselRef.current;
    if (!el) return;
    const distance = Math.max(280, el.clientWidth * 0.72);
    el.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  const effectiveSelectedEntry = useMemo(() => {
    if (!selectedEntry) return null;
    if (livePreviewArticle && livePreviewArticle.id === selectedEntry.id) {
      return livePreviewArticle;
    }
    return selectedEntry;
  }, [selectedEntry, livePreviewArticle]);

  const localizedSelectedEntry = useMemo(
    () => (effectiveSelectedEntry ? localizeArticleEntry(effectiveSelectedEntry, lang) : null),
    [effectiveSelectedEntry, lang, translationCacheVersion]
  );

  const relatedForSelected = useMemo(() => {
    if (!localizedSelectedEntry) return [];
    return localizedAllArchiveItems.filter((item) => item.id !== localizedSelectedEntry.id);
  }, [localizedAllArchiveItems, localizedSelectedEntry]);

  const handleOpenCanonicalArticleEditor = useCallback(
    (entry: EditorialEntry) => {
      const canonical = allArchiveItems.find((item) => item.id === entry.id) ?? entry;
      openArticleQuickEditor(canonical);
    },
    [allArchiveItems, openArticleQuickEditor]
  );

  const liveEditActive = isAdmin && editMode;

  return (
    <MotionConfig reducedMotion="user">
      <DiceBlockCursor
        routeKey={
          isAdminRoute
            ? 'admin'
            : localizedSelectedEntry
              ? `article-${localizedSelectedEntry.id}`
              : isLatestRoute
                ? 'latest'
                : isCriticRoute
                  ? `critic-${criticPageTab}`
                  : isAllThingsRoute
                    ? `all-things-${allThingsPageTab}`
                    : isDiscographyRoute
                      ? 'discography'
                      : 'home'
        }
      />
      <AnimatePresence mode="wait">
        {isAdminRoute ? (
          <motion.div
            key="admin-route-view"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 1.0, ease: [0.12, 1, 0.24, 1] }}
          >
            <AdminPage
              user={user}
              authReady={authReady}
              siteSettings={siteSettings}
              defaultEntries={defaultArchiveItems}
              onSiteSettingsSaved={setSiteSettings}
              onArticlesUpdated={refreshCmsData}
              onPreviewArticle={navigateToArticle}
              onBackToSite={navigateHome}
              onEnterLiveEditor={() => {
                navigateHome();
                setEditMode(true);
              }}
            />
          </motion.div>
        ) : (
          <motion.div
            key="public-site-shell"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.95, ease: [0.12, 1, 0.24, 1] }}
            className="min-h-screen bg-white text-[#111111] flex flex-col"
          >
            <Header
              onNavigateHome={() => {
                setArmedId(null);
                navigateHome();
              }}
              onNavigateLatest={() => {
                setArmedId(null);
                navigateToLatest();
              }}
              onNavigateDiscography={() => {
                setArmedId(null);
                navigateToDiscography();
              }}
              onNavigateCritic={() => {
                setArmedId(null);
                navigateToCritic('THE CRITIC');
              }}
              onNavigateAllThings={() => {
                setArmedId(null);
                navigateToAllThings('ALL');
              }}
              onOpenArchive={() =>
                setArchiveModal({
                  title: ui.archiveHomeTitle,
                  items: localizedAllArchiveItems,
                })
              }
              lang={lang}
              onChangeLang={setLang}
              isSubView={
                Boolean(localizedSelectedEntry) ||
                isDiscographyRoute ||
                isLatestRoute ||
                isCriticRoute ||
                isAllThingsRoute
              }
              isLatestView={isLatestRoute && !localizedSelectedEntry}
              isDiscographyView={isDiscographyRoute && !localizedSelectedEntry}
              isCriticView={isCriticRoute && !localizedSelectedEntry}
              isAllThingsView={isAllThingsRoute && !localizedSelectedEntry}
              navStoryLabel={localizedSiteSettings.navStoryLabel}
              socialXUrl={effectiveSiteSettings.socialXUrl}
              socialFacebookUrl={effectiveSiteSettings.socialFacebookUrl}
              socialInstagramUrl={effectiveSiteSettings.socialInstagramUrl}
              editMode={liveEditActive}
              onEditHeaderSettings={() => setQuickSettingsTab('nav')}
            />

            <AnimatePresence
              mode="wait"
              onExitComplete={() => {
                window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
              }}
            >
              {localizedSelectedEntry ? (
                <motion.main
                  key={`article-${localizedSelectedEntry.id}`}
                  initial={{ opacity: 0, y: 18, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -14, scale: 0.99 }}
                  transition={{ duration: 1.15, ease: [0.12, 1, 0.24, 1] }}
                  className="flex-1 will-change-transform"
                >
                  <ArticlePage
                    entry={localizedSelectedEntry}
                    sourceEntry={effectiveSelectedEntry ?? undefined}
                    relatedEntries={relatedForSelected}
                    categories={effectiveCategories}
                    lang={lang}
                    defaultPhotoCredit={effectiveSiteSettings.defaultPhotoCredit}
                    isAdmin={isAdmin}
                    onEditArticle={handleOpenCanonicalArticleEditor}
                    onBack={
                      returnRoute === 'discography'
                        ? navigateToDiscography
                        : returnRoute === 'latest'
                          ? navigateToLatest
                          : returnRoute === 'critic'
                            ? () => navigateToCritic()
                            : returnRoute === 'all-things'
                              ? () => navigateToAllThings()
                              : navigateHome
                    }
                    backLabel={
                      returnRoute === 'discography'
                        ? ui.backToDiscography
                        : returnRoute === 'latest'
                          ? ui.backToLatest
                          : returnRoute === 'critic'
                            ? ui.backToCritic
                            : returnRoute === 'all-things'
                              ? ui.backToAllThings
                              : ui.backToHome
                    }
                    onSelectEntry={(entry) =>
                      navigateToArticle(entry, { from: returnRoute })
                    }
                  />
                </motion.main>
              ) : isLatestRoute ? (
                <motion.main
                  key="latest-view"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 1.05, ease: [0.12, 1, 0.24, 1] }}
                  className="flex-1 will-change-transform"
                >
                  <LatestPage
                    items={localizedLatestFeedItems}
                    lang={lang}
                    onSelectEntry={(entry) =>
                      navigateToArticle(entry, { from: 'latest' })
                    }
                    editMode={liveEditActive}
                    onEditArticle={handleOpenCanonicalArticleEditor}
                    onAddArticle={() => openNewArticleDrawer('THE LATEST')}
                  />
                </motion.main>
              ) : isCriticRoute ? (
                <motion.main
                  key="critic-view"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 1.05, ease: [0.12, 1, 0.24, 1] }}
                  className="flex-1 will-change-transform"
                >
                  <CriticInterviewPage
                    items={localizedCriticInterviewItems}
                    categories={effectiveCategories}
                    lang={lang}
                    activeTab={criticPageTab}
                    onTabChange={handleCriticPageTabChange}
                    onSelectEntry={(entry) =>
                      navigateToArticle(entry, { from: 'critic' })
                    }
                    editMode={liveEditActive}
                    onEditArticle={handleOpenCanonicalArticleEditor}
                    onAddArticle={(category) => openNewArticleDrawer(category)}
                  />
                </motion.main>
              ) : isAllThingsRoute ? (
                <motion.main
                  key="all-things-view"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 1.05, ease: [0.12, 1, 0.24, 1] }}
                  className="flex-1 will-change-transform"
                >
                  <AllThingsDicePage
                    items={localizedAllThingsBtsItems}
                    categories={allThingsCategoryItems}
                    activeTab={allThingsPageTab}
                    lang={lang}
                    onTabChange={handleAllThingsPageTabChange}
                    onSelectEntry={(entry) =>
                      navigateToArticle(entry, { from: 'all-things' })
                    }
                    editMode={liveEditActive}
                    onEditArticle={handleOpenCanonicalArticleEditor}
                    onAddArticle={(categoryId) => openNewArticleDrawer(categoryId)}
                  />
                </motion.main>
              ) : isDiscographyRoute ? (
                <motion.main
                  key="discography-view"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 1.05, ease: [0.12, 1, 0.24, 1] }}
                  className="flex-1 will-change-transform"
                >
                  <DiscographyPage
                    items={localizedArirangLyrics}
                    lang={lang}
                    onSelectEntry={(entry) =>
                      navigateToArticle(entry, { from: 'discography' })
                    }
                    editMode={liveEditActive}
                    onEditArticle={handleOpenCanonicalArticleEditor}
                    onAddTrack={() => openNewArticleDrawer('LYRICS')}
                  />
                </motion.main>
              ) : (
                <motion.main
                  key="home-story-view"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ duration: 1.15, ease: [0.12, 1, 0.24, 1] }}
                  className="flex-1 pt-[78px] sm:pt-[88px] lg:pt-[94px] will-change-transform"
                >
                  {/* SECTION 1: FULL-WIDTH EDITORIAL HERO + 2x2 GRID (NO HEADING) */}
                  {liveEditActive && (
                    <AdminSectionBar
                      label="THE LATEST"
                      visible={effectiveSiteSettings.showLatestSection}
                      onToggleVisible={() =>
                        saveInlineSetting({
                          showLatestSection: !effectiveSiteSettings.showLatestSection,
                        })
                      }
                      onAddArticle={() => openNewArticleDrawer('THE LATEST')}
                    />
                  )}
                  {effectiveSiteSettings.showLatestSection && (
                    <section
                      id="latest"
                      aria-label={effectiveSiteSettings.latestHeading}
                      className="w-full px-3 sm:px-5 lg:px-6 xl:px-7 pb-16 sm:pb-22"
                    >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 xl:gap-6 items-stretch">
                {/* Left Tall Featured Card (Top-Left Headline + Author Lockup) */}
                <motion.article
                  initial={{ opacity: 0, y: 26, scale: 0.992 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 2.0, delay: 0.1, ease: [0.12, 1, 0.24, 1] }}
                  data-blog-card-id={latestLead.id}
                  data-armed={armedId === latestLead.id ? 'true' : 'false'}
                  onPointerDown={handlePointerDown}
                  onKeyDown={(e) => {
                    handleKeyDown();
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleActivate(latestLead);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  onClick={() => handleActivate(latestLead)}
                  className="lg:col-span-6 group relative min-h-[540px] sm:min-h-[680px] lg:min-h-[calc(100svh-104px)] xl:min-h-[780px] rounded-[28px] overflow-hidden isolate bg-[#171226] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                >
                  <div className="absolute inset-0 will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
                    <EditorialArtwork
                      image={latestLead.image}
                      alt={latestLead.title}
                      darkSurface
                    />
                  </div>
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-b from-black/62 via-black/22 to-black/10"
                  />
                      <div className="relative z-10 h-full flex flex-col justify-start p-7 sm:p-10 lg:p-12 xl:p-14">
                        {liveEditActive && (
                          <div className="absolute top-5 right-5 z-20">
                            <AdminCardOverlay onEdit={() => handleOpenCanonicalArticleEditor(latestLead)} />
                          </div>
                        )}
                    <h1 className="text-2xl sm:text-3xl lg:text-[clamp(2.35rem,3.2vw,3.45rem)] font-bold text-white leading-[1.3] max-w-[18ch] text-balance drop-shadow-[0_2px_14px_rgba(0,0,0,0.28)]">
                      <SequentialUnderlineText text={latestLead.title} thickness="thick" />
                    </h1>
                    <div className="mt-6 sm:mt-7 flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-[#60A5FA] via-[#8B5CF6] to-[#C084FC] inline-flex items-center justify-center shrink-0 shadow-sm"
                      >
                        <svg viewBox="0 0 24 24" className="w-4 h-4 text-white" fill="currentColor">
                          <path d="M12 2L14.2 9.2L21.5 11.5L14.2 13.8L12 21L9.8 13.8L2.5 11.5L9.8 9.2L12 2Z" />
                        </svg>
                      </span>
                      <div className="flex flex-col leading-tight">
                        <span className="text-xs font-bold uppercase tracking-wide text-white">
                          {latestLead.author}
                        </span>
                        <span className="text-[11px] text-white/85 tabular-nums mt-0.5">
                          {latestLead.date}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.article>

                {/* Right 2x2 Editorial Grid */}
                <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-x-4 lg:gap-x-5 gap-y-8 lg:gap-y-10 content-between">
                  {latestSecondary.map((post, idx) => (
                    <motion.article
                      key={post.id}
                      initial={{ opacity: 0, y: 24, scale: 0.992 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{
                        duration: 1.9,
                        delay: 0.24 + idx * 0.18,
                        ease: [0.12, 1, 0.24, 1],
                      }}
                      data-blog-card-id={post.id}
                      data-armed={armedId === post.id ? 'true' : 'false'}
                      onPointerDown={handlePointerDown}
                      onKeyDown={(e) => {
                        handleKeyDown();
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleActivate(post);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      onClick={() => handleActivate(post)}
                      className="group relative flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-4 rounded-[24px]"
                    >
                      <div className="relative aspect-[4/3.1] w-full rounded-[24px] overflow-hidden isolate bg-neutral-100">
                        {liveEditActive && (
                          <div className="absolute top-3.5 right-3.5 z-20">
                            <AdminCardOverlay compact onEdit={() => handleOpenCanonicalArticleEditor(post)} />
                          </div>
                        )}
                        <div className="w-full h-full will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
                          <EditorialArtwork image={post.image} alt={post.title} />
                        </div>
                      </div>
                      <h3 className="mt-4 sm:mt-4.5 text-[17px] sm:text-[19px] lg:text-[20.5px] xl:text-[22px] font-bold text-[#111111] group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors duration-700 leading-[1.4]">
                        <SequentialUnderlineText text={post.title} />
                      </h3>
                      <span className="mt-2.5 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#111111]/85 group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors duration-700 w-fit">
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
            )}

            {/* SECTION 2: DICE DISCOGRAPHY & LYRICS HORIZONTAL CAROUSEL */}
            {liveEditActive && (
              <AdminSectionBar
                label="LYRICS CAROUSEL"
                visible={effectiveSiteSettings.showLyricsSection}
                onToggleVisible={() =>
                  saveInlineSetting({
                    showLyricsSection: !effectiveSiteSettings.showLyricsSection,
                  })
                }
                onAddArticle={() => openNewArticleDrawer('LYRICS')}
              />
            )}
            {effectiveSiteSettings.showLyricsSection && (
              <section
                id="lyrics"
                aria-label={localizedSiteSettings.lyricsHeading}
                className="w-full px-3 sm:px-5 lg:px-6 xl:px-7 py-14 sm:py-18 border-t border-neutral-200/75"
              >
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.08 }}
                  transition={{ duration: 1.7, ease: [0.12, 1, 0.24, 1] }}
                  className="flex items-center justify-between gap-4 mb-8"
                >
                  <InlineTextEditor
                    as="h2"
                    value={localizedSiteSettings.lyricsHeading}
                    editMode={liveEditActive}
                    maxLength={100}
                    onSave={(val) => saveInlineSetting({ lyricsHeading: val })}
                    className="text-2xl sm:text-[34px] font-bold tracking-tight text-[#111111]"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="hidden sm:flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => scrollCarousel('left')}
                        aria-label="เลื่อนซ้าย"
                        className="w-10 h-10 rounded-[10px] border border-neutral-200/90 bg-white hover:border-[#111111] hover:bg-[#111111] text-neutral-700 hover:text-white active:scale-[0.95] inline-flex items-center justify-center transition-all duration-500 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollCarousel('right')}
                        aria-label="เลื่อนขวา"
                        className="w-10 h-10 rounded-[10px] border border-neutral-200/90 bg-white hover:border-[#111111] hover:bg-[#111111] text-neutral-700 hover:text-white active:scale-[0.95] inline-flex items-center justify-center transition-all duration-500 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={navigateToDiscography}
                      className="group inline-flex items-center gap-2 px-4 py-2 rounded-[10px] border border-neutral-200/90 bg-white text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white hover:border-[#111111] active:scale-[0.97] transition-all duration-500 cursor-pointer whitespace-nowrap"
                    >
                      <span>{ui.viewAll}</span>
                      <CurvedArrow className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>

                <div
                  ref={arirangCarouselRef}
                  onScroll={(e) => {
                    if (e.currentTarget.scrollTop !== 0) {
                      e.currentTarget.scrollTop = 0;
                    }
                  }}
                  className="flex gap-4 lg:gap-5 items-stretch overflow-x-auto overflow-y-hidden overscroll-x-contain no-scrollbar snap-x snap-mandatory py-1"
                >
                  {localizedArirangLyrics.map((track, idx) => (
                    <motion.article
                      key={track.id}
                      initial={{ opacity: 0, scale: 0.985 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true, amount: 0.01 }}
                      transition={{
                        duration: 1.9,
                        delay: Math.min(idx * 0.16, 0.72),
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
                      className="group relative w-[84vw] sm:w-[410px] lg:w-[calc((100%-36px)/2.95)] xl:w-[calc((100%-54px)/3.2)] min-w-[320px] max-w-[560px] aspect-[3/4.15] shrink-0 snap-start rounded-[28px] overflow-hidden isolate bg-[#18181B] ring-1 ring-black/[0.06] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                    >
                      <div className="absolute inset-0 will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
                        <EditorialArtwork
                          image={track.image}
                          alt={track.title}
                          darkSurface
                        />
                      </div>
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent"
                      />
                      <div className="relative z-10 h-full flex flex-col justify-end p-7 sm:p-8 lg:p-9 space-y-2.5">
                        {liveEditActive && (
                          <div className="absolute top-4 right-4 z-20">
                            <AdminCardOverlay compact onEdit={() => handleOpenCanonicalArticleEditor(track)} />
                          </div>
                        )}
                        <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/75">
                          {localizeCategoryLabel(track.category, effectiveCategories, lang)}
                        </span>
                        <h3 className="text-lg sm:text-[22px] lg:text-[24px] font-bold text-white leading-[1.38]">
                          <SequentialUnderlineText text={track.title} />
                        </h3>
                        <div className="text-xs text-white/75 tabular-nums pt-0.5">
                          {track.date}
                        </div>
                      </div>
                    </motion.article>
                  ))}
                </div>
              </section>
            )}

            {/* SECTION 3: WHITE EDITORIAL STORY SECTION WITH SCROLL-REACTIVE OVERLAPPING MARQUEE */}
            {liveEditActive && (
              <AdminSectionBar
                label="THE STORY & MARQUEE"
                visible={effectiveSiteSettings.showStorySection}
                onToggleVisible={() =>
                  saveInlineSetting({
                    showStorySection: !effectiveSiteSettings.showStorySection,
                  })
                }
                onAddArticle={() => openNewArticleDrawer('THE STORY')}
                onEditExtra={() => setQuickSettingsTab('banner')}
                extraLabel="แก้ไข Marquee"
              />
            )}
            {effectiveSiteSettings.showStorySection && (
              <ScrollStoryMarqueeSection
                topText={effectiveSiteSettings.marqueeTopText}
                bottomText="ALWAYS FOR DICE"
                bottomRightPrefix={localizedSiteSettings.marqueeBottomRightPrefix}
              >
              <div className="w-full px-3 sm:px-5 lg:px-6 xl:px-7">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 xl:gap-9 items-start">
                  {/* Left Column: Large Featured Photo overlapping Marquee + 2 cards underneath */}
                  <div className="lg:col-span-6 space-y-4 lg:space-y-5">
                    <motion.article
                      initial={{ opacity: 0, y: 28, scale: 0.992 }}
                      whileInView={{ opacity: 1, y: 0, scale: 1 }}
                      viewport={{ once: true, amount: 0.02 }}
                      transition={{ duration: 2.0, ease: [0.12, 1, 0.24, 1] }}
                      data-blog-card-id={leadStory.id}
                      data-armed={armedId === leadStory.id ? 'true' : 'false'}
                      onPointerDown={handlePointerDown}
                      onKeyDown={(e) => {
                        handleKeyDown();
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleActivate(leadStory);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      onClick={() => handleActivate(leadStory)}
                      className="group relative aspect-[4/4.6] rounded-[28px] overflow-hidden isolate bg-[#171226] ring-1 ring-black/[0.06] shadow-[0_18px_48px_rgba(17,17,17,0.08)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                    >
                      <div className="absolute inset-0 will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
                        <EditorialArtwork image={leadStory.image} alt={leadStory.title} darkSurface />
                      </div>
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent"
                      />
                      <div className="relative z-10 h-full flex flex-col justify-end p-7 sm:p-10 space-y-3">
                        {liveEditActive && (
                          <div className="absolute top-5 right-5 z-20">
                            <AdminCardOverlay onEdit={() => handleOpenCanonicalArticleEditor(leadStory)} />
                          </div>
                        )}
                        <h2 className="text-2xl sm:text-[30px] lg:text-[34px] font-semibold text-white leading-[1.38] text-balance">
                          <SequentialUnderlineText text={leadStory.title} thickness="thick" />
                        </h2>
                        <div className="flex items-center gap-2 text-xs text-white/80">
                          <span>{leadStory.author}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{leadStory.date}</span>
                        </div>
                      </div>
                    </motion.article>

                    <div className="grid grid-cols-2 gap-4 lg:gap-5">
                      {secondaryStories.map((story, idx) => (
                        <motion.article
                          key={story.id}
                          initial={{ opacity: 0, y: 26, scale: 0.992 }}
                          whileInView={{ opacity: 1, y: 0, scale: 1 }}
                          viewport={{ once: true, amount: 0.02 }}
                          transition={{
                            duration: 1.9,
                            delay: 0.18 + idx * 0.18,
                            ease: [0.12, 1, 0.24, 1],
                          }}
                          data-blog-card-id={story.id}
                          data-armed={armedId === story.id ? 'true' : 'false'}
                          onPointerDown={handlePointerDown}
                          onKeyDown={(e) => {
                            handleKeyDown();
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleActivate(story);
                            }
                          }}
                          tabIndex={0}
                          role="button"
                          onClick={() => handleActivate(story)}
                          className="group relative aspect-[4/3.9] rounded-[24px] overflow-hidden isolate bg-[#18181B] ring-1 ring-black/[0.05] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                        >
                          <div className="absolute inset-0 will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
                            <EditorialArtwork
                              image={story.image}
                              alt={story.title}
                              darkSurface
                            />
                          </div>
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/30 to-transparent"
                          />
                          <div className="relative z-10 h-full flex flex-col justify-end p-5 sm:p-6 space-y-2">
                            {liveEditActive && (
                              <div className="absolute top-3.5 right-3.5 z-20">
                                <AdminCardOverlay compact onEdit={() => handleOpenCanonicalArticleEditor(story)} />
                              </div>
                            )}
                            <h3 className="text-sm sm:text-[16.5px] lg:text-[18px] font-semibold text-white leading-[1.42]">
                              <SequentialUnderlineText text={story.title} />
                            </h3>
                            <div className="text-xs text-white/75">{story.author}</div>
                          </div>
                        </motion.article>
                      ))}
                    </div>
                  </div>

                  {/* Right Column: Clean White Editorial List with Large Right Thumbnails */}
                  <div className="lg:col-span-6 lg:pt-24">
                    <div className="divide-y divide-neutral-200/90 border-b border-neutral-200/90">
                      {localizedStoryArchiveList.map((item, idx) => (
                        <motion.div
                          key={item.id}
                          role="button"
                          tabIndex={0}
                          initial={{ opacity: 0, y: 22 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.02 }}
                          transition={{
                            duration: 1.8,
                            delay: 0.1 + idx * 0.14,
                            ease: [0.12, 1, 0.24, 1],
                          }}
                          data-blog-card-id={item.id}
                          data-armed={armedId === item.id ? 'true' : 'false'}
                          onPointerDown={handlePointerDown}
                          onKeyDown={(e) => {
                            handleKeyDown();
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleActivate(item);
                            }
                          }}
                          onClick={() => handleActivate(item)}
                          className="w-full text-left py-6 sm:py-7 group flex items-center justify-between gap-5 sm:gap-6 cursor-pointer"
                        >
                          <div className="space-y-2.5 flex-1">
                            <h3 className="text-base sm:text-[18px] lg:text-[19.5px] font-medium text-[#111111] group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors duration-700 leading-[1.48]">
                              <SequentialUnderlineText text={item.title} />
                            </h3>
                            <div className="flex items-center gap-2 text-xs text-neutral-500">
                              <span>{item.author}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{item.date}</span>
                            </div>
                          </div>

                          <div className="relative w-40 sm:w-56 lg:w-64 xl:w-72 aspect-[4/3] rounded-[18px] overflow-hidden isolate bg-neutral-100 ring-1 ring-black/[0.05] shrink-0">
                            {liveEditActive && (
                              <div className="absolute top-2.5 right-2.5 z-20">
                                <AdminCardOverlay compact onEdit={() => handleOpenCanonicalArticleEditor(item)} />
                              </div>
                            )}
                            <div className="w-full h-full will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
                              <EditorialArtwork
                                image={item.image}
                                alt={item.title}
                              />
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>

                    <div className="pt-8 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={navigateToLatest}
                        className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-[10px] border border-neutral-200/90 bg-white text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white hover:border-[#111111] active:scale-[0.97] transition-all duration-500 cursor-pointer"
                      >
                        <span>{ui.readAllStories}</span>
                        <CurvedArrow className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </ScrollStoryMarqueeSection>
            )}

            {/* SECTION 4: THE CRITIC & INTERVIEW */}
            {liveEditActive && (
              <AdminSectionBar
                label="THE CRITIC & INTERVIEW"
                visible={effectiveSiteSettings.showCriticSection}
                onToggleVisible={() =>
                  saveInlineSetting({
                    showCriticSection: !effectiveSiteSettings.showCriticSection,
                  })
                }
                onAddArticle={() => openNewArticleDrawer('THE CRITIC')}
              />
            )}
            {effectiveSiteSettings.showCriticSection && (
              <section
                id="critic"
                aria-label={localizedSiteSettings.criticHeading}
                className="w-full px-3 sm:px-5 lg:px-6 xl:px-7 py-14 sm:py-18 border-t border-neutral-200/75"
              >
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.08 }}
                  transition={{ duration: 1.7, ease: [0.12, 1, 0.24, 1] }}
                  className="flex items-center justify-between gap-4 mb-8"
                >
                  <InlineTextEditor
                    as="h2"
                    value={localizedSiteSettings.criticHeading}
                    editMode={liveEditActive}
                    maxLength={80}
                    onSave={(val) => saveInlineSetting({ criticHeading: val })}
                    className="text-2xl sm:text-[34px] font-bold tracking-tight text-[#111111]"
                  />
                  <button
                    type="button"
                    onClick={() => navigateToCritic(criticTab)}
                    className="group inline-flex items-center gap-2 px-4 py-2 rounded-[10px] border border-neutral-200/90 bg-white text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white hover:border-[#111111] active:scale-[0.97] transition-all duration-500 cursor-pointer whitespace-nowrap"
                  >
                    <span>{ui.viewAll}</span>
                    <CurvedArrow className="w-3.5 h-3.5" />
                  </button>
                </motion.div>

              {/* Centered Filter Tabs */}
              <div
                role="tablist"
                aria-label="Filter Critic & Interview"
                className="flex items-center justify-center gap-2 mb-10"
              >
                {(['THE CRITIC', 'THE INTERVIEW'] as const).map((tab) => {
                  const active = criticTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setCriticTab(tab)}
                      className={`px-5 py-2.5 rounded-[10px] text-xs tracking-wide uppercase whitespace-nowrap shrink-0 active:scale-[0.97] transition-all duration-500 cursor-pointer ${
                        active
                          ? 'bg-[#111111] text-white font-semibold shadow-sm'
                          : 'bg-neutral-100/85 text-neutral-600 font-medium hover:bg-neutral-200/80 hover:text-[#111111]'
                      }`}
                    >
                      {localizeCategoryLabel(tab, effectiveCategories, lang)}
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={`${criticTab}-${lang}`}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 1.05, ease: [0.12, 1, 0.24, 1] }}
                >
              {/* Top 3-Column Feature Showcase */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
                {/* Left Side Card */}
                <motion.article
                  initial={{ opacity: 0, y: 26, scale: 0.992 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.02 }}
                  transition={{ duration: 1.85, delay: 0.08, ease: [0.12, 1, 0.24, 1] }}
                  data-blog-card-id={criticDisplay.left.id}
                  data-armed={armedId === criticDisplay.left.id ? 'true' : 'false'}
                  onPointerDown={handlePointerDown}
                  onKeyDown={(e) => {
                    handleKeyDown();
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleActivate(criticDisplay.left);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  onClick={() => handleActivate(criticDisplay.left)}
                  className="lg:col-span-3 group flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-[24px]"
                >
                  <div className="relative aspect-[4/3.8] w-full rounded-[24px] overflow-hidden isolate bg-neutral-100 ring-1 ring-black/[0.05] mb-4">
                    {liveEditActive && (
                      <div className="absolute top-3.5 right-3.5 z-20">
                        <AdminCardOverlay compact onEdit={() => handleOpenCanonicalArticleEditor(criticDisplay.left)} />
                      </div>
                    )}
                    <div className="w-full h-full will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
                      <EditorialArtwork
                        image={criticDisplay.left.image}
                        alt={criticDisplay.left.title}
                      />
                    </div>
                  </div>
                  <div className="px-1 space-y-2">
                    <h3 className="text-[17px] sm:text-[18.5px] lg:text-[20px] font-semibold text-[#111111] group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors duration-700 leading-[1.45]">
                      <SequentialUnderlineText text={criticDisplay.left.title} />
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <span>{criticDisplay.left.author}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{criticDisplay.left.date}</span>
                    </div>
                  </div>
                </motion.article>

                {/* Center Wide Feature Overlay Card */}
                <motion.article
                  initial={{ opacity: 0, y: 28, scale: 0.992 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.02 }}
                  transition={{ duration: 1.95, delay: 0.2, ease: [0.12, 1, 0.24, 1] }}
                  data-blog-card-id={criticDisplay.center.id}
                  data-armed={armedId === criticDisplay.center.id ? 'true' : 'false'}
                  onPointerDown={handlePointerDown}
                  onKeyDown={(e) => {
                    handleKeyDown();
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleActivate(criticDisplay.center);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  onClick={() => handleActivate(criticDisplay.center)}
                  className="lg:col-span-6 group relative min-h-[480px] sm:min-h-[600px] lg:min-h-[660px] rounded-[28px] overflow-hidden isolate bg-[#171226] ring-1 ring-black/[0.06] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                >
                  <div className="absolute inset-0 will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
                    <EditorialArtwork
                      image={criticDisplay.center.image}
                      alt={criticDisplay.center.title}
                      darkSurface
                    />
                  </div>
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/20"
                  />
                  <div className="relative z-10 h-full flex flex-col justify-end p-7 sm:p-10 space-y-3">
                    {liveEditActive && (
                      <div className="absolute top-5 right-5 z-20">
                        <AdminCardOverlay onEdit={() => handleOpenCanonicalArticleEditor(criticDisplay.center)} />
                      </div>
                    )}
                    <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/75">
                      {localizeCategoryLabel(criticDisplay.center.category, effectiveCategories, lang)}
                    </div>
                    <h3 className="text-2xl sm:text-[32px] lg:text-[36px] font-bold text-white leading-[1.35] max-w-xl text-balance">
                      <SequentialUnderlineText text={criticDisplay.center.title} thickness="thick" />
                    </h3>
                    <div className="text-xs text-white/80 tabular-nums">
                      {criticDisplay.center.author} · {criticDisplay.center.date}
                    </div>
                  </div>
                </motion.article>

                {/* Right Side Card */}
                <motion.article
                  initial={{ opacity: 0, y: 26, scale: 0.992 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.02 }}
                  transition={{ duration: 1.85, delay: 0.32, ease: [0.12, 1, 0.24, 1] }}
                  data-blog-card-id={criticDisplay.right.id}
                  data-armed={armedId === criticDisplay.right.id ? 'true' : 'false'}
                  onPointerDown={handlePointerDown}
                  onKeyDown={(e) => {
                    handleKeyDown();
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleActivate(criticDisplay.right);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  onClick={() => handleActivate(criticDisplay.right)}
                  className="lg:col-span-3 group flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-[24px]"
                >
                  <div className="relative aspect-[4/3.8] w-full rounded-[24px] overflow-hidden isolate bg-neutral-100 ring-1 ring-black/[0.05] mb-4">
                    {liveEditActive && (
                      <div className="absolute top-3.5 right-3.5 z-20">
                        <AdminCardOverlay compact onEdit={() => handleOpenCanonicalArticleEditor(criticDisplay.right)} />
                      </div>
                    )}
                    <div className="w-full h-full will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
                      <EditorialArtwork
                        image={criticDisplay.right.image}
                        alt={criticDisplay.right.title}
                      />
                    </div>
                  </div>
                  <div className="px-1 space-y-2">
                    <h3 className="text-[17px] sm:text-[18.5px] lg:text-[20px] font-semibold text-[#111111] group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors duration-700 leading-[1.45]">
                      <SequentialUnderlineText text={criticDisplay.right.title} />
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <span>{criticDisplay.right.author}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{criticDisplay.right.date}</span>
                    </div>
                  </div>
                </motion.article>
              </div>

              {/* Bottom 4-Column Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5 pt-10 lg:pt-12">
                {criticDisplay.bottomRow.map((item, idx) => (
                  <motion.article
                    key={item.id}
                    initial={{ opacity: 0, y: 26, scale: 0.992 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.02 }}
                    transition={{
                      duration: 1.85,
                      delay: 0.1 + idx * 0.16,
                      ease: [0.12, 1, 0.24, 1],
                    }}
                    data-blog-card-id={item.id}
                    data-armed={armedId === item.id ? 'true' : 'false'}
                    onPointerDown={handlePointerDown}
                    onKeyDown={(e) => {
                      handleKeyDown();
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleActivate(item);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    onClick={() => handleActivate(item)}
                    className="group flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-[24px]"
                  >
                    <div className="relative aspect-[4/3.45] w-full rounded-[24px] overflow-hidden isolate bg-neutral-100 ring-1 ring-black/[0.05] mb-4">
                      {liveEditActive && (
                        <div className="absolute top-3.5 right-3.5 z-20">
                          <AdminCardOverlay compact onEdit={() => handleOpenCanonicalArticleEditor(item)} />
                        </div>
                      )}
                      <div className="w-full h-full will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
                        <EditorialArtwork image={item.image} alt={item.title} />
                      </div>
                    </div>
                    <div className="space-y-2 flex-1 flex flex-col justify-between px-1">
                      <h3 className="text-[16.5px] sm:text-[18px] lg:text-[19.5px] font-semibold text-[#111111] group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors duration-700 leading-[1.45]">
                        <SequentialUnderlineText text={item.title} />
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-neutral-500">
                        <span>{item.author}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{item.date}</span>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </div>
                </motion.div>
              </AnimatePresence>
              </section>
            )}

            {/* SECTION 5: ALL THINGS DICE */}
            {liveEditActive && (
              <AdminSectionBar
                label="ALL THINGS DICE"
                visible={effectiveSiteSettings.showAllThingsSection}
                onToggleVisible={() =>
                  saveInlineSetting({
                    showAllThingsSection: !effectiveSiteSettings.showAllThingsSection,
                  })
                }
                onAddArticle={() => openNewArticleDrawer('HOW TO')}
              />
            )}
            {effectiveSiteSettings.showAllThingsSection && (
              <section
                id="all-things"
                aria-label={localizedSiteSettings.allThingsHeading}
                className="w-full px-3 sm:px-5 lg:px-6 xl:px-7 py-14 sm:py-18 border-t border-neutral-200/75"
              >
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.08 }}
                  transition={{ duration: 1.7, ease: [0.12, 1, 0.24, 1] }}
                  className="flex items-center justify-between gap-4 mb-8"
                >
                  <InlineTextEditor
                    as="h2"
                    value={localizedSiteSettings.allThingsHeading}
                    editMode={liveEditActive}
                    maxLength={80}
                    onSave={(val) => saveInlineSetting({ allThingsHeading: val })}
                    className="text-2xl sm:text-[34px] font-bold tracking-tight text-[#111111]"
                  />
                  <button
                    type="button"
                    onClick={() => navigateToAllThings(allThingsTab)}
                    className="group inline-flex items-center gap-2 px-4 py-2 rounded-[10px] border border-neutral-200/90 bg-white text-xs font-medium text-[#111111] hover:bg-[#111111] hover:text-white hover:border-[#111111] active:scale-[0.97] transition-all duration-500 cursor-pointer whitespace-nowrap"
                  >
                    <span>{ui.viewAll}</span>
                    <CurvedArrow className="w-3.5 h-3.5" />
                  </button>
                </motion.div>

              {/* Centered Category Tabs */}
              <div
                role="tablist"
                aria-label="ALL THINGS DICE Categories"
                className="flex flex-wrap items-center justify-center gap-2 mb-10"
              >
                {allThingsCategoryItems.map((tab) => {
                  const active = allThingsTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setAllThingsTab(tab.id)}
                      className={`px-5 py-2.5 rounded-[10px] text-xs tracking-wide uppercase whitespace-nowrap shrink-0 active:scale-[0.97] transition-all duration-500 cursor-pointer ${
                        active
                          ? 'bg-[#111111] text-white font-semibold shadow-sm'
                          : 'bg-neutral-100/85 text-neutral-600 font-medium hover:bg-neutral-200/80 hover:text-[#111111]'
                      }`}
                    >
                      {localizeCategoryLabel(tab.id, effectiveCategories, lang)}
                    </button>
                  );
                })}
              </div>

              {/* 3-Card Asymmetric Grid */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${allThingsTab}-${lang}`}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 1.05, ease: [0.12, 1, 0.24, 1] }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch"
                >
                {/* Left Card */}
                {allThingsDisplay[0] && (
                  <motion.article
                    initial={{ opacity: 0, y: 26, scale: 0.992 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.02 }}
                    transition={{ duration: 1.85, delay: 0.08, ease: [0.12, 1, 0.24, 1] }}
                    data-blog-card-id={allThingsDisplay[0].id}
                    data-armed={armedId === allThingsDisplay[0].id ? 'true' : 'false'}
                    onPointerDown={handlePointerDown}
                    onKeyDown={(e) => {
                      handleKeyDown();
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleActivate(allThingsDisplay[0]);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    onClick={() => handleActivate(allThingsDisplay[0])}
                    className="lg:col-span-3 group flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-[24px]"
                  >
                    <div className="relative aspect-[4/3.8] w-full rounded-[24px] overflow-hidden isolate bg-neutral-100 ring-1 ring-black/[0.05] mb-4">
                      {liveEditActive && (
                        <div className="absolute top-3.5 right-3.5 z-20">
                          <AdminCardOverlay compact onEdit={() => handleOpenCanonicalArticleEditor(allThingsDisplay[0])} />
                        </div>
                      )}
                      <div className="w-full h-full will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
                        <EditorialArtwork
                          image={allThingsDisplay[0].image}
                          alt={allThingsDisplay[0].title}
                        />
                      </div>
                    </div>
                    <div className="px-1 space-y-2">
                      <h3 className="text-[17px] sm:text-[18.5px] lg:text-[20px] font-semibold text-[#111111] group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors duration-700 leading-[1.45]">
                        <SequentialUnderlineText text={allThingsDisplay[0].title} />
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-neutral-500">
                        <span>{allThingsDisplay[0].author}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{allThingsDisplay[0].date}</span>
                      </div>
                    </div>
                  </motion.article>
                )}

                {/* Center Wide Feature Card */}
                {allThingsDisplay[1] && (
                  <motion.article
                    initial={{ opacity: 0, y: 28, scale: 0.992 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.02 }}
                    transition={{ duration: 1.95, delay: 0.2, ease: [0.12, 1, 0.24, 1] }}
                    data-blog-card-id={allThingsDisplay[1].id}
                    data-armed={armedId === allThingsDisplay[1].id ? 'true' : 'false'}
                    onPointerDown={handlePointerDown}
                    onKeyDown={(e) => {
                      handleKeyDown();
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleActivate(allThingsDisplay[1]);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    onClick={() => handleActivate(allThingsDisplay[1])}
                    className="lg:col-span-6 group relative min-h-[480px] sm:min-h-[600px] lg:min-h-[660px] rounded-[28px] overflow-hidden isolate bg-[#171226] ring-1 ring-black/[0.06] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
                  >
                    <div className="absolute inset-0 will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
                      <EditorialArtwork
                        image={allThingsDisplay[1].image}
                        alt={allThingsDisplay[1].title}
                        darkSurface
                      />
                    </div>
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/20"
                    />
                    <div className="relative z-10 h-full flex flex-col justify-end p-7 sm:p-10 space-y-3">
                      {liveEditActive && (
                        <div className="absolute top-5 right-5 z-20">
                          <AdminCardOverlay onEdit={() => handleOpenCanonicalArticleEditor(allThingsDisplay[1])} />
                        </div>
                      )}
                      <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/75">
                        {localizeCategoryLabel(allThingsDisplay[1].category, effectiveCategories, lang)}
                      </div>
                      <h3 className="text-2xl sm:text-[32px] lg:text-[36px] font-bold text-white leading-[1.35] max-w-xl text-balance">
                        <SequentialUnderlineText text={allThingsDisplay[1].title} thickness="thick" />
                      </h3>
                      <div className="text-xs text-white/80 tabular-nums">
                        {allThingsDisplay[1].author} · {allThingsDisplay[1].date}
                      </div>
                    </div>
                  </motion.article>
                )}

                {/* Right Card */}
                {allThingsDisplay[2] && (
                  <motion.article
                    initial={{ opacity: 0, y: 26, scale: 0.992 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.02 }}
                    transition={{ duration: 1.85, delay: 0.32, ease: [0.12, 1, 0.24, 1] }}
                    data-blog-card-id={allThingsDisplay[2].id}
                    data-armed={armedId === allThingsDisplay[2].id ? 'true' : 'false'}
                    onPointerDown={handlePointerDown}
                    onKeyDown={(e) => {
                      handleKeyDown();
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleActivate(allThingsDisplay[2]);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    onClick={() => handleActivate(allThingsDisplay[2])}
                    className="lg:col-span-3 group flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] rounded-[24px]"
                  >
                    <div className="relative aspect-[4/3.8] w-full rounded-[24px] overflow-hidden isolate bg-neutral-100 ring-1 ring-black/[0.05] mb-4">
                      {liveEditActive && (
                        <div className="absolute top-3.5 right-3.5 z-20">
                          <AdminCardOverlay compact onEdit={() => handleOpenCanonicalArticleEditor(allThingsDisplay[2])} />
                        </div>
                      )}
                      <div className="w-full h-full will-change-transform transition-transform duration-[2200ms] ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:scale-[1.12] group-data-[armed=true]:scale-[1.12]">
                        <EditorialArtwork
                          image={allThingsDisplay[2].image}
                          alt={allThingsDisplay[2].title}
                        />
                      </div>
                    </div>
                    <div className="px-1 space-y-2">
                      <h3 className="text-[17px] sm:text-[18.5px] lg:text-[20px] font-semibold text-[#111111] group-hover:text-[#7C3AED] group-data-[armed=true]:text-[#7C3AED] transition-colors duration-700 leading-[1.45]">
                        <SequentialUnderlineText text={allThingsDisplay[2].title} />
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-neutral-500">
                        <span>{allThingsDisplay[2].author}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{allThingsDisplay[2].date}</span>
                      </div>
                    </div>
                  </motion.article>
                )}
                </motion.div>
              </AnimatePresence>
              </section>
            )}

            {/* SECTION 6: VERTICAL HAIRLINE + SCROLL-ILLUMINATED MANIFESTO QUOTE */}
            {liveEditActive && (
              <AdminSectionBar
                label="QUOTE หลัก"
                visible={effectiveSiteSettings.showManifestoQuote}
                onToggleVisible={() =>
                  saveInlineSetting({
                    showManifestoQuote: !effectiveSiteSettings.showManifestoQuote,
                  })
                }
                onEditExtra={() => setQuickSettingsTab('banner')}
                extraLabel="แก้ไข Quote"
              />
            )}
            {effectiveSiteSettings.showManifestoQuote && (
              <ManifestoQuoteSection quote={localizedSiteSettings.manifestoQuote} />
            )}

            {/* SECTION 7: SCROLL-EXPANDING FULL-VIEWPORT BOTTOM BANNER (BACKGROUND-FREE) */}
            {liveEditActive && (
              <AdminSectionBar
                label="แบนเนอร์ขยายเต็มจอด้านล่าง"
                visible={effectiveSiteSettings.showExpandingBanner}
                onToggleVisible={() =>
                  saveInlineSetting({
                    showExpandingBanner: !effectiveSiteSettings.showExpandingBanner,
                  })
                }
                onEditExtra={() => setQuickSettingsTab('banner')}
                extraLabel="แก้ไขข้อความแบนเนอร์"
              />
            )}
            {effectiveSiteSettings.showExpandingBanner && (
              <ExpandingBottomBanner
                kicker={localizedSiteSettings.bannerKicker}
                lineOne={localizedSiteSettings.bannerLineOne}
                lineTwoPrefix={localizedSiteSettings.bannerLineTwoPrefix}
                lineTwoAccent={localizedSiteSettings.bannerLineTwoAccent}
              />
            )}
          </motion.main>
        )}
      </AnimatePresence>

      {/* FOOTER */}
      <footer className="bg-transparent border-t border-neutral-200/80">
        <div
          className={`w-full px-3 sm:px-5 lg:px-6 xl:px-7 py-10 flex flex-col sm:flex-row items-center justify-between gap-6 text-xs text-neutral-500 ${
            isAdmin ? 'pb-24 sm:pb-24' : ''
          }`}
        >
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
            <button
              type="button"
              onClick={navigateHome}
              aria-label="PRIZE FOR DICE | BLOG"
              className="inline-flex items-center shrink-0 overflow-hidden h-6 w-[98px] cursor-pointer transition-opacity duration-300 hover:opacity-75"
            >
              <img
                src="/assets/aistudio/d5adcf17-ee54-4ec4-bbed-2cbfff5836bb-Photoroom_744deb93.png"
                alt="PRIZE FOR DICE | BLOG"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center scale-[1.22]"
              />
            </button>
            <span className="hidden sm:inline text-neutral-300" aria-hidden="true">·</span>
            <InlineTextEditor
              as="span"
              value={effectiveSiteSettings.footerCopyright}
              editMode={liveEditActive}
              maxLength={140}
              onSave={(val) => saveInlineSetting({ footerCopyright: val })}
              className="text-xs text-neutral-500"
            />
            <span className="hidden sm:inline text-neutral-300" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={navigateToAdmin}
              aria-label="Admin Studio"
              title="เข้าสู่เมนูแอดมิน (/admin)"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-400 hover:text-[#111111] transition-colors cursor-pointer"
            >
              <Lock className="w-3 h-3" aria-hidden="true" />
              <span>Admin</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <button
              type="button"
              onClick={navigateToLatest}
              className="hover:text-[#7C3AED] transition-colors cursor-pointer uppercase"
            >
              {localizedSiteSettings.navStoryLabel}
            </button>
            <button
              type="button"
              onClick={navigateToDiscography}
              className="hover:text-[#7C3AED] transition-colors cursor-pointer uppercase"
            >
              {ui.navDiscography}
            </button>
            <button
              type="button"
              onClick={() => navigateToCritic('THE CRITIC')}
              className="hover:text-[#7C3AED] transition-colors cursor-pointer uppercase"
            >
              {ui.navCritic}
            </button>
            <button
              type="button"
              onClick={() => navigateToAllThings('ALL')}
              className="hover:text-[#7C3AED] transition-colors cursor-pointer uppercase"
            >
              {ui.navAllThings}
            </button>
            <a
              href="https://www.prizefordice.com"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] border border-neutral-300 bg-white text-[11.5px] font-medium tracking-wide uppercase text-[#111111] hover:bg-[#111111] hover:text-white hover:border-[#111111] active:scale-[0.97] transition-all duration-500 whitespace-nowrap"
            >
              <span>{ui.backToMainWebsite}</span>
              <ArrowUpRight
                className="w-3.5 h-3.5 transition-transform duration-500 ease-[cubic-bezier(0.12,1,0.24,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>
      </footer>

      {/* Interactive Utility Modal */}
      <ArchiveModal
        title={archiveModal?.title || ''}
        items={archiveModal?.items || []}
        categories={effectiveCategories}
        lang={lang}
        isOpen={Boolean(archiveModal)}
        onClose={() => setArchiveModal(null)}
        onSelectEntry={navigateToArticle}
      />

      {/* Live On-Page Admin Floating Bar & Drawers (visible ONLY when signed in with Admin role) */}
      {isAdmin && user && (
        <AdminFloatingBar
          user={user}
          editMode={editMode}
          onToggleEditMode={() => setEditMode((prev) => !prev)}
          onAddArticle={() => openNewArticleDrawer('THE LATEST')}
          onOpenSettings={() => setQuickSettingsTab('nav')}
          onOpenDashboard={navigateToAdmin}
          onSignOut={() => signOutAdmin()}
        />
      )}

      <QuickArticleDrawer
        article={quickEditArticle}
        user={user}
        siteSettings={effectiveSiteSettings}
        relatedEntries={allArchiveItems}
        onClose={() => setQuickEditArticle(null)}
        onSaved={async (saved) => {
          await refreshCmsData();
          if (selectedEntry && selectedEntry.id === saved.id) {
            setSelectedEntry(saved);
          }
        }}
        onDeleted={async () => {
          await refreshCmsData();
        }}
        onPreview={navigateToArticle}
        onDraftChange={setLivePreviewArticle}
      />

      <QuickSiteAndRolesDrawer
        isOpen={quickSettingsTab !== null}
        initialTab={quickSettingsTab || 'nav'}
        user={user}
        siteSettings={siteSettings}
        onClose={() => setQuickSettingsTab(null)}
        onSiteSettingsSaved={setSiteSettings}
        onOpenFullDashboard={navigateToAdmin}
        onDraftChange={setLivePreviewSettings}
      />

      <QuickAdminAuthModal
        isOpen={showAdminAuthModal}
        user={user}
        isAdmin={isAdmin}
        checkingAdmin={checkingAdmin}
        onClose={() => setShowAdminAuthModal(false)}
        onOpenFullDashboard={navigateToAdmin}
      />

      <AnimatePresence>
        {isPocketBaseWaking && (
          <motion.div
            key="pocketbase-cold-start-banner"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            role="status"
            aria-live="polite"
            className="fixed bottom-4 left-4 z-[85] rounded-full bg-[#111111]/92 text-white border border-white/15 shadow-lg px-4 py-2 text-xs font-medium inline-flex items-center gap-2 backdrop-blur-md"
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#A78BFA]" />
            <span>กำลังเชื่อมต่อฐานข้อมูล PocketBase...</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {adminDeniedNotice && (
          <motion.div
            key="admin-denied-alert"
            initial={{ opacity: 0, y: -16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.19, 1, 0.22, 1] }}
            role="alert"
            aria-live="assertive"
            className="fixed top-20 left-1/2 -translate-x-1/2 z-[95] w-[calc(100%-2rem)] max-w-md rounded-2xl bg-[#111111] text-white border border-white/15 shadow-[0_20px_50px_rgba(17,17,17,0.28)] px-4 py-3.5 flex items-start gap-3"
          >
            <span className="mt-0.5 w-8 h-8 rounded-full bg-red-500/20 text-red-400 inline-flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-white leading-snug">
                {adminDeniedNotice}
              </div>
              <div className="mt-0.5 text-xs text-white/70 leading-relaxed">
                บัญชีนี้ยังไม่ได้รับสิทธิ์ผู้ดูแลเว็บไซต์ ระบบได้พากลับมายังหน้าหลักแล้ว
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAdminDeniedNotice(null)}
              aria-label="ปิดการแจ้งเตือน"
              className="w-7 h-7 rounded-full text-white/60 hover:text-white hover:bg-white/10 inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
