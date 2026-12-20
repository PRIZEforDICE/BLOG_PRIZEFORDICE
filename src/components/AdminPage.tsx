import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FolderPlus,
  HardDrive,
  History,
  Languages,
  Loader2,
  Lock,
  LogOut,
  Menu,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { EditorialEntry } from '../data/candycloverData';
import {
  type BlogAdminUser,
  formatPocketBaseError,
  signInBlogAdminWithOAuth2,
  signInBlogAdminWithPassword,
  signOutAdmin,
} from '../pocketbase';
import {
  buildCmsBackupPayload,
  createBlogAdminAccount,
  deleteArticleFromPocketBase,
  fetchActivityLogs,
  fetchAdminProfiles,
  fetchAllArticlesForAdmin,
  fetchContentVisibility,
  importCmsBackupToPocketBase,
  restoreFromActivityLog,
  revokeAdminRole,
  saveArticleCoverImageToPocketBase,
  saveArticleToPocketBase,
  saveSiteSettings,
  seedDefaultArticlesToPocketBase,
  toggleBlogAdminActive,
  verifyAdminAccess,
} from '../services/cmsService';
import { fetchMediaAssets } from '../services/mediaUploadService';
import { autoTranslateArticle } from '../services/translationService';
import {
  ActivityLogAction,
  ActivityLogEntry,
  ADMIN_BOOTSTRAP_EMAIL,
  AdminProfile,
  CategoryPlacement,
  CmsArticle,
  ContentVisibility,
  createBlankCmsArticle,
  DEFAULT_SITE_SETTINGS,
  EMPTY_CONTENT_VISIBILITY,
  getArticleShareUrl,
  getCategoryDisplayLabel,
  getEffectiveCategories,
  MediaAssetItem,
  SiteCategoryItem,
  SiteSettings,
} from '../types/cms';
import { EditorialArtwork } from './EditorialArtwork';
import { FullScreenArticleStudio } from './FullScreenArticleStudio';
import { ScrollStoryMarqueeSection } from './SectionMarquee';
import { SequentialUnderlineText } from './SequentialUnderlineText';

type AdminTab = 'live' | 'articles' | 'categories' | 'logs' | 'settings';
type LivePageView = 'home' | 'latest' | 'discography' | 'critic' | 'all_things';

interface AdminPageProps {
  user: BlogAdminUser | null;
  authReady: boolean;
  siteSettings: SiteSettings;
  defaultEntries: EditorialEntry[];
  onSiteSettingsSaved: (updated: SiteSettings) => void;
  onArticlesUpdated: () => Promise<void>;
  onPreviewArticle: (entry: EditorialEntry) => void;
  onBackToSite: () => void;
  onEnterLiveEditor?: () => void;
}

const PLACEMENT_OPTIONS: Array<{ value: CategoryPlacement; label: string }> = [
  { value: 'all_things', label: 'หมวด ALL THINGS DICE (แท็บหน้าแรก)' },
  { value: 'latest', label: 'หมวด THE LATEST (หน้าแรกด้านบน)' },
  { value: 'lyrics', label: 'หมวด DISCOGRAPHY & LYRICS' },
  { value: 'story', label: 'หมวด THE STORY (Marquee)' },
  { value: 'critic', label: 'หมวด THE CRITIC & INTERVIEW' },
  { value: 'general', label: 'หมวดทั่วไป / คลังบทความ' },
];

const ACTION_LABEL: Record<ActivityLogAction, string> = {
  create: 'เพิ่มใหม่',
  update: 'แก้ไข',
  delete: 'ลบออก',
  restore: 'กู้คืน',
};

function formatThaiDateTime(ms: number): string {
  if (!ms) return '-';
  try {
    return new Date(ms).toLocaleString('th-TH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return String(ms);
  }
}

export const AdminPage: React.FC<AdminPageProps> = ({
  user,
  authReady,
  siteSettings,
  defaultEntries,
  onSiteSettingsSaved,
  onArticlesUpdated,
  onPreviewArticle,
  onBackToSite,
  onEnterLiveEditor,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('live');
  const [livePageView, setLivePageView] = useState<LivePageView>('home');
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [pocketBaseArticles, setPocketBaseArticles] = useState<CmsArticle[]>([]);
  const [contentVisibility, setContentVisibility] = useState<ContentVisibility>(
    EMPTY_CONTENT_VISIBILITY
  );
  const [loadingArticles, setLoadingArticles] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'published' | 'draft'>('ALL');

  const [editingArticle, setEditingArticle] = useState<CmsArticle | null>(null);
  const [isNewArticle, setIsNewArticle] = useState(false);
  const [savingArticle, setSavingArticle] = useState(false);
  const [deletingArticle, setDeletingArticle] = useState(false);
  const [pendingDeleteArticle, setPendingDeleteArticle] = useState<CmsArticle | null>(null);
  const [articleError, setArticleError] = useState<string | null>(null);

  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(siteSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Live homepage preview states
  const [liveCriticTab, setLiveCriticTab] = useState<'THE CRITIC' | 'THE INTERVIEW'>('THE CRITIC');
  const [liveAllThingsTab, setLiveAllThingsTab] = useState<string>('HOW TO');
  const [liveAllThingsPageTab, setLiveAllThingsPageTab] = useState<string>('ALL');
  const [editingInlineField, setEditingInlineField] = useState<string | null>(null);

  // Header scroll-fold & responsive collapse states
  const [isAdminScrollFolded, setIsAdminScrollFolded] = useState(false);
  const [adminMobileMenuOpen, setAdminMobileMenuOpen] = useState(false);
  const [isAdminNavFolded, setIsAdminNavFolded] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1200 : false
  );
  const adminHeaderRef = useRef<HTMLElement | null>(null);
  const adminBarRef = useRef<HTMLDivElement | null>(null);
  const adminLogoRef = useRef<HTMLButtonElement | null>(null);
  const adminRightRef = useRef<HTMLDivElement | null>(null);
  const adminMeasureNavRef = useRef<HTMLDivElement | null>(null);
  const adminSearchInputRef = useRef<HTMLInputElement | null>(null);
  const adminLastScrollYRef = useRef<number>(
    typeof window !== 'undefined' ? window.scrollY : 0
  );

  // Category editor states
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryPlacement, setNewCategoryPlacement] = useState<CategoryPlacement>('all_things');
  const [savingCategories, setSavingCategories] = useState(false);

  // Audit Log & Restore states
  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [logActionFilter, setLogActionFilter] = useState<'ALL' | ActivityLogAction>('ALL');
  const [restoringLogId, setRestoringLogId] = useState<string | null>(null);

  // Team Admin Roles & PocketBase Media summary states
  const [adminProfiles, setAdminProfiles] = useState<AdminProfile[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<'admin' | 'editor'>('admin');
  const [savingAdminRole, setSavingAdminRole] = useState(false);
  const [mediaAssets, setMediaAssets] = useState<MediaAssetItem[]>([]);
  const [backupBusy, setBackupBusy] = useState(false);
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSettingsDraft(siteSettings);
  }, [siteSettings]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3400);
  };

  const refreshLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const logs = await fetchActivityLogs(80);
      setActivityLogs(logs);
    } catch {
      // Ignore if offline or permissions pending
    } finally {
      setLoadingLogs(false);
    }
  }, []);

  const [translatingArticleId, setTranslatingArticleId] = useState<string | null>(null);

  const userUid = user?.uid ?? null;

  useEffect(() => {
    let active = true;
    async function verifyAndLoad() {
      if (!authReady) return;
      if (!userUid) {
        setIsAdmin(false);
        setPocketBaseArticles([]);
        setAdminProfiles([]);
        setActivityLogs([]);
        setMediaAssets([]);
        return;
      }

      setCheckingAdmin(true);
      setAuthError(null);
      try {
        const verifiedAdmin = await verifyAdminAccess();
        if (!active) return;
        const hasAccess = Boolean(verifiedAdmin);
        setIsAdmin(hasAccess);
        if (hasAccess) {
          setLoadingArticles(true);
          setLoadingAdmins(true);
          setLoadingLogs(true);
          const [loaded, visibility, admins, logs, media] = await Promise.all([
            fetchAllArticlesForAdmin(),
            fetchContentVisibility(),
            fetchAdminProfiles(),
            fetchActivityLogs(80).catch(() => [] as ActivityLogEntry[]),
            fetchMediaAssets(100).catch(() => [] as MediaAssetItem[]),
          ]);
          if (!active) return;
          setPocketBaseArticles(loaded);
          setContentVisibility(visibility);
          setAdminProfiles(admins);
          setActivityLogs(logs);
          setMediaAssets(media);
        }
      } catch (err) {
        if (!active) return;
        setAuthError(
          formatPocketBaseError(err, 'ไม่สามารถตรวจสอบสิทธิ์แอดมินได้')
        );
      } finally {
        if (active) {
          setCheckingAdmin(false);
          setLoadingArticles(false);
          setLoadingAdmins(false);
          setLoadingLogs(false);
        }
      }
    }
    verifyAndLoad();
    return () => {
      active = false;
    };
  }, [authReady, userUid]);

  const effectiveCategories = useMemo(
    () => getEffectiveCategories(settingsDraft.categories),
    [settingsDraft.categories]
  );

  const allThingsCategoryItems = useMemo(() => {
    const list = effectiveCategories.filter((c) => c.placement === 'all_things');
    return list.length > 0 ? list : effectiveCategories.slice(0, 4);
  }, [effectiveCategories]);

  useEffect(() => {
    if (
      allThingsCategoryItems.length > 0 &&
      !allThingsCategoryItems.some((c) => c.id === liveAllThingsTab)
    ) {
      setLiveAllThingsTab(allThingsCategoryItems[0].id);
    }
  }, [allThingsCategoryItems, liveAllThingsTab]);

  // Responsive collapse of primary website navigation tabs inside Admin Top Bar
  useEffect(() => {
    const updateNavFold = () => {
      const bar = adminBarRef.current;
      const logo = adminLogoRef.current;
      const right = adminRightRef.current;
      const measureNav = adminMeasureNavRef.current;
      if (!bar || !logo || !right || !measureNav) return;
      const barInnerWidth = bar.clientWidth - 48;
      const requiredWidth =
        logo.offsetWidth + measureNav.offsetWidth + right.offsetWidth + 56;
      const shouldFold = window.innerWidth < 1180 || barInnerWidth < requiredWidth;
      setIsAdminNavFolded((prev) => (prev === shouldFold ? prev : shouldFold));
    };

    updateNavFold();
    document.fonts?.ready.then(updateNavFold).catch(() => {});

    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateNavFold) : null;
    if (ro && adminBarRef.current) ro.observe(adminBarRef.current);
    window.addEventListener('resize', updateNavFold, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateNavFold);
    };
  }, [isAdmin, settingsDraft.navStoryLabel, onEnterLiveEditor]);

  useEffect(() => {
    if (!isAdminNavFolded && adminMobileMenuOpen) {
      setAdminMobileMenuOpen(false);
    }
  }, [isAdminNavFolded, adminMobileMenuOpen]);

  // Smooth scroll-down fold for Admin Header matching the public website
  useEffect(() => {
    setIsAdminScrollFolded(false);
    adminLastScrollYRef.current = typeof window !== 'undefined' ? window.scrollY : 0;
  }, [activeTab, livePageView]);

  useEffect(() => {
    if (adminMobileMenuOpen || editingInlineField) {
      setIsAdminScrollFolded(false);
    }
  }, [adminMobileMenuOpen, editingInlineField]);

  useEffect(() => {
    const handleScrollDirection = () => {
      const currentY = Math.max(0, window.scrollY || window.pageYOffset || 0);
      const prevY = adminLastScrollYRef.current;
      const delta = currentY - prevY;
      adminLastScrollYRef.current = currentY;

      if (adminMobileMenuOpen || editingInlineField || currentY <= 60) {
        setIsAdminScrollFolded(false);
        return;
      }

      if (delta > 4 && currentY > 104) {
        setIsAdminScrollFolded(true);
      } else if (delta < -4) {
        setIsAdminScrollFolded(false);
      }
    };

    const handleTopHover = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.clientY <= 28) {
        setIsAdminScrollFolded(false);
      }
    };

    window.addEventListener('scroll', handleScrollDirection, { passive: true });
    window.addEventListener('pointermove', handleTopHover, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScrollDirection);
      window.removeEventListener('pointermove', handleTopHover);
    };
  }, [adminMobileMenuOpen, editingInlineField]);

  useEffect(() => {
    if (!adminMobileMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (adminHeaderRef.current && !adminHeaderRef.current.contains(e.target as Node)) {
        setAdminMobileMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAdminMobileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [adminMobileMenuOpen]);

  // Combine PocketBase articles + bundled defaults (respecting hidden/deleted IDs)
  const mergedAdminArticles = useMemo<CmsArticle[]>(() => {
    const deletedSet = new Set(contentVisibility.deletedIds);
    const hiddenSet = new Set(contentVisibility.hiddenIds);
    const byId = new Map<string, CmsArticle>();
    for (const def of defaultEntries) {
      if (deletedSet.has(def.id)) continue;
      byId.set(def.id, {
        ...def,
        status: hiddenSet.has(def.id) ? 'draft' : 'published',
        isFromPocketBase: false,
      });
    }
    for (const pbDoc of pocketBaseArticles) {
      if (deletedSet.has(pbDoc.id)) continue;
      byId.set(pbDoc.id, {
        ...pbDoc,
        isFromPocketBase: true,
      });
    }
    return Array.from(byId.values());
  }, [defaultEntries, pocketBaseArticles, contentVisibility]);

  // Section groupings matching App.tsx so Admin Live Canvas mirrors the real website 1:1
  const liveSections = useMemo(() => {
    const latestCats = new Set([
      'THE LATEST',
      ...effectiveCategories.filter((c) => c.placement === 'latest').map((c) => c.id),
    ]);
    const lyricCats = new Set([
      'LYRICS',
      ...effectiveCategories.filter((c) => c.placement === 'lyrics').map((c) => c.id),
    ]);
    const storyCats = new Set([
      'THE STORY',
      ...effectiveCategories.filter((c) => c.placement === 'story').map((c) => c.id),
    ]);
    const criticCats = new Set([
      'THE CRITIC',
      'THE INTERVIEW',
      ...effectiveCategories.filter((c) => c.placement === 'critic').map((c) => c.id),
    ]);
    const allThingsCats = new Set([
      'HOW TO',
      'DICE ANNIVERSARY',
      'IN T-POP SCENE',
      'THE LETTER',
      ...allThingsCategoryItems.map((c) => c.id),
    ]);

    const latest = mergedAdminArticles.filter((a) => latestCats.has(a.category));
    const lyrics = mergedAdminArticles.filter((a) => lyricCats.has(a.category));
    const stories = mergedAdminArticles.filter((a) => storyCats.has(a.category));
    const critic = mergedAdminArticles.filter((a) => criticCats.has(a.category));
    const allThings = mergedAdminArticles.filter((a) => allThingsCats.has(a.category));

    const criticFiltered =
      liveCriticTab === 'THE INTERVIEW'
        ? [
            ...critic.filter((a) => a.category === 'THE INTERVIEW'),
            ...critic.filter((a) => a.category !== 'THE INTERVIEW'),
          ]
        : critic;

    const criticAllFiltered =
      liveCriticTab === 'THE INTERVIEW'
        ? critic.filter((a) => a.category === 'THE INTERVIEW')
        : critic.filter((a) => a.category !== 'THE INTERVIEW');

    const criticPageItems =
      criticAllFiltered.length > 0 ? criticAllFiltered : critic;

    const allThingsFiltered = [
      ...allThings.filter((a) => a.category === liveAllThingsTab),
      ...allThings.filter((a) => a.category !== liveAllThingsTab),
    ];

    const allThingsPageItems =
      liveAllThingsPageTab === 'ALL'
        ? allThings
        : allThings.filter((a) => a.category === liveAllThingsPageTab);

    return {
      latestAll: latest,
      latestLead: latest[0] || mergedAdminArticles[0],
      latestSecondary: latest.slice(1, 5),
      lyrics,
      storiesAll: stories,
      leadStory: stories[0] || latest[0],
      secondaryStories: stories.slice(1, 3),
      storyList: stories.slice(3, 8),
      criticTop3: criticFiltered.slice(0, 3),
      criticBottom4: criticFiltered.slice(3, 7),
      criticPageItems,
      allThingsTop3: allThingsFiltered.slice(0, 3),
      allThingsPageItems,
    };
  }, [
    allThingsCategoryItems,
    effectiveCategories,
    liveAllThingsPageTab,
    liveAllThingsTab,
    liveCriticTab,
    mergedAdminArticles,
  ]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mergedAdminArticles.filter((item) => {
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (!q) return true;
      const catLabel = getCategoryDisplayLabel(item.category, effectiveCategories).toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q) ||
        catLabel.includes(q)
      );
    });
  }, [mergedAdminArticles, searchQuery, categoryFilter, statusFilter, effectiveCategories]);

  const filteredLogs = useMemo(() => {
    if (logActionFilter === 'ALL') return activityLogs;
    return activityLogs.filter((l) => l.action === logActionFilter);
  }, [activityLogs, logActionFilter]);

  const counts = useMemo(() => {
    const total = mergedAdminArticles.length;
    const published = mergedAdminArticles.filter((a) => a.status === 'published').length;
    const draft = mergedAdminArticles.filter((a) => a.status === 'draft').length;
    return { total, published, draft };
  }, [mergedAdminArticles]);

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setLoggingIn(true);
    try {
      await signInBlogAdminWithPassword(loginEmail, loginPassword);
      setLoginPassword('');
    } catch (err) {
      setAuthError(
        formatPocketBaseError(err, 'อีเมลหรือรหัสผ่านไม่ถูกต้อง หรือบัญชีนี้ไม่มีสิทธิ์แอดมิน')
      );
    } finally {
      setLoggingIn(false);
    }
  };

  const handleOAuthLogin = async () => {
    setAuthError(null);
    setLoggingIn(true);
    try {
      await signInBlogAdminWithOAuth2();
    } catch (err) {
      setAuthError(
        formatPocketBaseError(err, 'เข้าสู่ระบบด้วย Google OAuth2 ไม่สำเร็จ')
      );
    } finally {
      setLoggingIn(false);
    }
  };

  const handleOpenEditArticle = (item: CmsArticle) => {
    setArticleError(null);
    setEditingArticle({
      ...item,
      body: item.body?.length ? [...item.body] : [''],
      callouts: item.callouts ? [...item.callouts] : [],
      bulletHighlights: item.bulletHighlights ? [...item.bulletHighlights] : [],
      originalLyrics: item.originalLyrics ? [...item.originalLyrics] : [],
      thaiLyrics: item.thaiLyrics ? [...item.thaiLyrics] : [],
      tags: item.tags ? [...item.tags] : [],
    });
    setIsNewArticle(false);
  };

  const handleOpenNewArticle = (defaultCategory = 'THE LATEST') => {
    setArticleError(null);
    setEditingArticle(createBlankCmsArticle(settingsDraft.defaultPhotoCredit, defaultCategory));
    setIsNewArticle(true);
  };

  const handleSaveArticle = async (updatedArticle: CmsArticle) => {
    if (!user) return;
    if (!updatedArticle.title.trim()) {
      setArticleError('กรุณากรอกชื่อเรื่องบทความ');
      return;
    }

    setSavingArticle(true);
    setArticleError(null);
    try {
      const saved = await saveArticleToPocketBase(updatedArticle, user.uid);
      setPocketBaseArticles((prev) => {
        const filtered = prev.filter((item) => item.id !== saved.id);
        return [saved, ...filtered];
      });
      setContentVisibility((prev) => {
        const nextHidden = new Set(prev.hiddenIds);
        const nextDeleted = new Set(prev.deletedIds);
        nextDeleted.delete(saved.id);
        if (saved.status === 'draft') nextHidden.add(saved.id);
        else nextHidden.delete(saved.id);
        return {
          hiddenIds: Array.from(nextHidden),
          deletedIds: Array.from(nextDeleted),
        };
      });
      await Promise.all([onArticlesUpdated(), refreshLogs()]);
      setEditingArticle(null);
      setIsNewArticle(false);
      showToast(
        saved.status === 'draft'
          ? 'บันทึกและซ่อนบทความไว้เป็นฉบับร่างแล้ว'
          : 'บันทึกและเผยแพร่บทความเรียบร้อยแล้ว'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'บันทึกบทความไม่สำเร็จ';
      setArticleError(msg);
      showToast(msg);
    } finally {
      setSavingArticle(false);
    }
  };

  const handleAutoSaveCoverImage = async (imageUrl: string, caption?: string) => {
    if (!user || !editingArticle || isNewArticle) return;
    const saved = await saveArticleCoverImageToPocketBase(
      editingArticle,
      imageUrl,
      user.uid,
      caption
    );
    setPocketBaseArticles((prev) => {
      const filtered = prev.filter((item) => item.id !== saved.id);
      return [saved, ...filtered];
    });
    setEditingArticle((cur) =>
      cur && cur.id === saved.id
        ? {
            ...cur,
            pbRecordId: saved.pbRecordId,
            isFromPocketBase: true,
            image: saved.image,
            inlineImage: saved.inlineImage,
            inlineCaption: saved.inlineCaption,
          }
        : cur
    );
    await Promise.all([onArticlesUpdated(), refreshLogs()]);
    showToast('บันทึกรูปปกลงบทความเรียบร้อยแล้ว');
  };

  const handleExportBackupJson = () => {
    try {
      const payload = buildCmsBackupPayload({
        siteSettings: settingsDraft,
        contentVisibility,
        articles: mergedAdminArticles,
      });
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `prizefordice-backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('ส่งออกไฟล์สำรองข้อมูล (.json) เรียบร้อยแล้ว');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ส่งออกไฟล์สำรองไม่สำเร็จ');
    }
  };

  const handleImportBackupJson = async (file: File | undefined | null) => {
    if (!file || !user || backupBusy) return;
    setBackupBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const result = await importCmsBackupToPocketBase(parsed, user.uid);
      if (result.siteSettings) {
        setSettingsDraft(result.siteSettings);
        onSiteSettingsSaved(result.siteSettings);
      }
      if (result.contentVisibility) {
        setContentVisibility(result.contentVisibility);
      }
      const refreshed = await fetchAllArticlesForAdmin();
      setPocketBaseArticles(refreshed);
      await Promise.all([onArticlesUpdated(), refreshLogs()]);
      showToast(`นำเข้าข้อมูลสำเร็จ (${result.articlesCount} บทความ)`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'นำเข้าไฟล์สำรองไม่สำเร็จ');
    } finally {
      setBackupBusy(false);
      if (backupFileInputRef.current) {
        backupFileInputRef.current.value = '';
      }
    }
  };

  const handleToggleStatus = async (item: CmsArticle) => {
    if (!user) return;
    const nextStatus = item.status === 'published' ? 'draft' : 'published';
    try {
      const saved = await saveArticleToPocketBase(
        { ...item, status: nextStatus },
        user.uid,
        {
          customSummary:
            nextStatus === 'published'
              ? `เปิดเผยแพร่บทความ “${item.title}”`
              : `ซ่อนบทความ “${item.title}” (เก็บเป็นฉบับร่าง)`,
        }
      );
      setPocketBaseArticles((prev) => {
        const filtered = prev.filter((a) => a.id !== saved.id);
        return [saved, ...filtered];
      });
      setContentVisibility((prev) => {
        const nextHidden = new Set(prev.hiddenIds);
        const nextDeleted = new Set(prev.deletedIds);
        nextDeleted.delete(saved.id);
        if (nextStatus === 'draft') nextHidden.add(saved.id);
        else nextHidden.delete(saved.id);
        return {
          hiddenIds: Array.from(nextHidden),
          deletedIds: Array.from(nextDeleted),
        };
      });
      await Promise.all([onArticlesUpdated(), refreshLogs()]);
      showToast(
        nextStatus === 'published'
          ? 'เปิดเผยแพร่บทความบนหน้าเว็บแล้ว'
          : 'ซ่อนเนื้อหาออกจากหน้าเว็บแล้ว (เก็บเป็นฉบับร่าง)'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'เปลี่ยนสถานะไม่สำเร็จ');
    }
  };

  const handleDeleteArticle = (item: CmsArticle) => {
    setPendingDeleteArticle(item);
  };

  const executeDeleteArticle = async (item: CmsArticle) => {
    if (!user) return;
    setDeletingArticle(true);
    try {
      await deleteArticleFromPocketBase(item.id, {
        uid: user.uid,
        fallbackSnapshot: item,
        markAsDeletedDefault: true,
      });
      setPocketBaseArticles((prev) => prev.filter((a) => a.id !== item.id));
      setContentVisibility((prev) => ({
        hiddenIds: prev.hiddenIds.filter((id) => id !== item.id),
        deletedIds: Array.from(new Set([...prev.deletedIds, item.id])),
      }));
      await Promise.all([onArticlesUpdated(), refreshLogs()]);
      setPendingDeleteArticle(null);
      setEditingArticle((cur) => (cur?.id === item.id ? null : cur));
      setIsNewArticle(false);
      showToast('ลบเนื้อหาแล้ว (กู้คืนได้จากหน้าประวัติ LOG)');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ลบบทความไม่สำเร็จ');
    } finally {
      setDeletingArticle(false);
    }
  };

  const handleSeedDefaults = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      const added = await seedDefaultArticlesToPocketBase(defaultEntries, user.uid);
      const refreshed = await fetchAllArticlesForAdmin();
      setPocketBaseArticles(refreshed);
      await Promise.all([onArticlesUpdated(), refreshLogs()]);
      showToast(
        added > 0
          ? `นำเข้าบทความตั้งต้นเพิ่ม ${added} รายการแล้ว`
          : 'บทความตั้งต้นทั้งหมดอยู่ในฐานข้อมูล PocketBase แล้ว'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'นำเข้าข้อมูลไม่สำเร็จ');
    } finally {
      setSeeding(false);
    }
  };

  const persistSettings = async (
    nextSettings: SiteSettings,
    summary: string,
    targetType: 'siteSettings' | 'category' = 'siteSettings'
  ) => {
    if (!user) return;
    setSavingSettings(true);
    try {
      const saved = await saveSiteSettings(nextSettings, user.uid, {
        logSummary: summary,
        logTargetType: targetType,
      });
      setSettingsDraft(saved);
      onSiteSettingsSaved(saved);
      await refreshLogs();
      showToast('บันทึกการเปลี่ยนแปลงเรียบร้อยแล้ว');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'บันทึกไม่สำเร็จ');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveSettingsForm = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistSettings(settingsDraft, 'อัปเดตการตั้งค่าหน้าเว็บไซต์หลักและแบรนด์');
  };

  const handleUpdateCategoryItem = async (
    catId: string,
    patch: Partial<SiteCategoryItem>
  ) => {
    const prev = effectiveCategories.find((c) => c.id === catId);
    const updatedList = effectiveCategories.map((c) =>
      c.id === catId ? { ...c, ...patch } : c
    );
    const nextSettings: SiteSettings = { ...settingsDraft, categories: updatedList };
    setSettingsDraft(nextSettings);
    if (!user) return;
    setSavingCategories(true);
    try {
      const saved = await saveSiteSettings(nextSettings, user.uid, {
        logTargetType: 'category',
        logSummary:
          patch.label && prev && patch.label !== prev.label
            ? `เปลี่ยนชื่อหมวดหมู่ “${prev.label}” เป็น “${patch.label}”`
            : `แก้ไขหมวดหมู่ “${prev?.label || catId}”`,
      });
      setSettingsDraft(saved);
      onSiteSettingsSaved(saved);
      await refreshLogs();
      showToast('บันทึกชื่อหมวดหมู่เรียบร้อยแล้ว');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'เปลี่ยนชื่อหมวดหมู่ไม่สำเร็จ');
    } finally {
      setSavingCategories(false);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim().slice(0, 80);
    if (!trimmed) {
      showToast('กรุณากรอกชื่อหมวดหมู่ใหม่');
      return;
    }
    if (effectiveCategories.some((c) => c.id.toLowerCase() === trimmed.toLowerCase() || c.label.toLowerCase() === trimmed.toLowerCase())) {
      showToast('มีหมวดหมู่ชื่อนี้อยู่แล้ว');
      return;
    }
    const newItem: SiteCategoryItem = {
      id: trimmed,
      label: trimmed,
      placement: newCategoryPlacement,
    };
    const nextSettings: SiteSettings = {
      ...settingsDraft,
      categories: [...effectiveCategories, newItem],
    };
    setSavingCategories(true);
    try {
      if (!user) return;
      const saved = await saveSiteSettings(nextSettings, user.uid, {
        logTargetType: 'category',
        logSummary: `เพิ่มหมวดหมู่ใหม่ “${trimmed}”`,
      });
      setSettingsDraft(saved);
      onSiteSettingsSaved(saved);
      setNewCategoryName('');
      await refreshLogs();
      showToast(`เพิ่มหมวดหมู่ “${trimmed}” เรียบร้อยแล้ว`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'เพิ่มหมวดหมู่ไม่สำเร็จ');
    } finally {
      setSavingCategories(false);
    }
  };

  const handleDeleteCategory = async (cat: SiteCategoryItem) => {
    if (effectiveCategories.length <= 1) {
      showToast('ต้องมีหมวดหมู่เหลืออยู่อย่างน้อย 1 หมวดหมู่');
      return;
    }
    const nextSettings: SiteSettings = {
      ...settingsDraft,
      categories: effectiveCategories.filter((c) => c.id !== cat.id),
    };
    setSavingCategories(true);
    try {
      if (!user) return;
      const saved = await saveSiteSettings(nextSettings, user.uid, {
        logTargetType: 'category',
        logSummary: `ลบหมวดหมู่ “${cat.label}”`,
      });
      setSettingsDraft(saved);
      onSiteSettingsSaved(saved);
      if (categoryFilter === cat.id) setCategoryFilter('ALL');
      await refreshLogs();
      showToast(`ลบหมวดหมู่ “${cat.label}” แล้ว (กู้คืนได้ในประวัติ LOG)`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ลบหมวดหมู่ไม่สำเร็จ');
    } finally {
      setSavingCategories(false);
    }
  };

  const handleRestoreLog = async (log: ActivityLogEntry) => {
    if (!user) return;
    setRestoringLogId(log.id);
    try {
      const result = await restoreFromActivityLog(log, user.uid);
      if (result.updatedSettings) {
        setSettingsDraft(result.updatedSettings);
        onSiteSettingsSaved(result.updatedSettings);
      }
      const [refreshed, visibility] = await Promise.all([
        fetchAllArticlesForAdmin(),
        fetchContentVisibility(),
      ]);
      setPocketBaseArticles(refreshed);
      setContentVisibility(visibility);
      await Promise.all([onArticlesUpdated(), refreshLogs()]);
      showToast(result.message);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ไม่สามารถกู้คืนรายการนี้ได้');
    } finally {
      setRestoringLogId(null);
    }
  };

  const handleCopyArticleLink = async (id: string) => {
    try {
      await navigator.clipboard.writeText(getArticleShareUrl(id));
      setCopiedId(id);
      showToast('คัดลอกลิงก์แชร์ blog.prizefordice.com แล้ว');
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Safe fallback
    }
  };

  const handleAutoTranslateArticle = async (target: CmsArticle) => {
    if (!user?.uid || translatingArticleId) return;
    setTranslatingArticleId(target.id);
    try {
      const translated = await autoTranslateArticle(target, ['en', 'zh', 'ja', 'ko'], {
        bypassCache: true,
      });
      const updated: CmsArticle = {
        ...target,
        translations: {
          ...(target.translations || {}),
          ...translated,
        },
      };
      const saved = await saveArticleToPocketBase(updated, user.uid, {
        customSummary: 'แปลบทความอัตโนมัติ (EN · ZH · JA · KO)',
      });
      setPocketBaseArticles((prev) => {
        const idx = prev.findIndex((p) => p.id === saved.id);
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = saved;
          return copy;
        }
        return [saved, ...prev];
      });
      await Promise.all([onArticlesUpdated(), refreshLogs()]);
      showToast(`แปลและบันทึก 4 ภาษาสำหรับ "${saved.title}" แล้ว`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'แปลบทความอัตโนมัติไม่สำเร็จ');
    } finally {
      setTranslatingArticleId(null);
    }
  };

  const handleCreateAdminAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAdminRole(true);
    try {
      await createBlogAdminAccount({
        email: newAdminEmail,
        password: newAdminPassword,
        displayName: newAdminName,
        role: newAdminRole,
      });
      const updated = await fetchAdminProfiles();
      setAdminProfiles(updated);
      setNewAdminEmail('');
      setNewAdminPassword('');
      setNewAdminName('');
      setNewAdminRole('admin');
      await refreshLogs();
      showToast('เพิ่มบัญชีแอดมินเรียบร้อยแล้ว');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'เพิ่มบัญชีแอดมินไม่สำเร็จ');
    } finally {
      setSavingAdminRole(false);
    }
  };

  const handleToggleAdminActive = async (uid: string, nextActive: boolean) => {
    setSavingAdminRole(true);
    try {
      await toggleBlogAdminActive(uid, nextActive);
      setAdminProfiles((prev) =>
        prev.map((p) => (p.uid === uid ? { ...p, isActive: nextActive } : p))
      );
      await refreshLogs();
      showToast(nextActive ? 'เปิดสิทธิ์แอดมินแล้ว' : 'ระงับสิทธิ์แอดมินแล้ว');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'อัปเดตสิทธิ์ไม่สำเร็จ');
    } finally {
      setSavingAdminRole(false);
    }
  };

  const handleRevokeAdminRole = async (uid: string) => {
    try {
      await revokeAdminRole(uid);
      setAdminProfiles((prev) => prev.filter((p) => p.uid !== uid));
      await refreshLogs();
      showToast('ลบบัญชีแอดมินออกแล้ว');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'ลบบัญชีไม่สำเร็จ');
    }
  };

  if (!authReady || checkingAdmin) {
    return (
      <div className="min-h-screen bg-white text-[#111111] flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <div className="h-10 w-[166px] overflow-hidden mx-auto">
            <img
              src="/assets/aistudio/d5adcf17-ee54-4ec4-bbed-2cbfff5836bb-Photoroom_744deb93.png"
              alt="PRIZE FOR DICE | BLOG"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center scale-[1.22]"
            />
          </div>
          <p className="text-xs text-neutral-500">กำลังตรวจสอบสิทธิ์เข้าสู่ห้องจัดการเนื้อหา...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-white text-[#111111] flex flex-col">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-5 flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-2 text-xs font-medium text-neutral-600 hover:text-[#111111] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>กลับหน้าเว็บไซต์หลัก</span>
          </button>
        </div>

        <div className="flex-1 flex items-center justify-center p-5">
          <div className="max-w-md w-full bg-white border border-black/[0.08] rounded-[28px] shadow-[0_24px_60px_rgba(17,17,17,0.08)] overflow-hidden">
            <div className="px-7 pt-8 pb-5 border-b border-neutral-100 space-y-3 text-center">
              <div className="h-11 w-[182px] overflow-hidden mx-auto">
                <img
                  src="/assets/aistudio/d5adcf17-ee54-4ec4-bbed-2cbfff5836bb-Photoroom_744deb93.png"
                  alt="PRIZE FOR DICE | BLOG"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center scale-[1.22]"
                />
              </div>
              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500">
                  Editorial Studio · PocketBase
                </div>
                <h1 className="mt-1 text-xl font-bold text-[#111111] tracking-tight">
                  เข้าสู่ระบบจัดการหลังบ้าน
                </h1>
              </div>
            </div>

            <div className="p-7 space-y-5">
              <p className="text-xs text-neutral-600 leading-relaxed text-center">
                เข้าสู่ระบบด้วยบัญชีทีมงาน <span className="font-mono text-neutral-800">blog_admins</span> บน PocketBase เพื่อจัดการบทความ รูปภาพ WebP และประวัติการแก้ไข
              </p>

              {typeof window !== 'undefined' &&
                window.location.hostname.endsWith('.run.app') &&
                !(import.meta.env.VITE_POCKETBASE_URL as string | undefined)?.trim() && (
                  <div className="p-3.5 rounded-[14px] bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                    <strong>โหมดพรีวิว Google AI Studio:</strong> ฐานข้อมูล PocketBase จริงอยู่บนเซิร์ฟเวอร์ Hostinger (<span className="font-mono">blog.prizefordice.com</span>) จึงไม่สามารถล็อกอินเชื่อมฐานข้อมูลจริงจากหน้าพรีวิวนี้ได้โดยตรง หากต้องการจัดการบทความจริงกรุณาเข้าที่{' '}
                    <a
                      href="https://blog.prizefordice.com/admin"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-semibold"
                    >
                      blog.prizefordice.com/admin
                    </a>
                  </div>
                )}

              {authError && (
                <div className="p-3.5 rounded-[14px] bg-red-50 border border-red-200 text-xs text-red-700">
                  {authError}
                </div>
              )}

              <form onSubmit={handlePasswordLogin} className="space-y-3">
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="อีเมลแอดมิน"
                  className="w-full px-4 py-3 rounded-[12px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-sm focus:outline-none focus:border-[#7C3AED]"
                />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="รหัสผ่าน"
                  className="w-full px-4 py-3 rounded-[12px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-sm focus:outline-none focus:border-[#7C3AED]"
                />
                <button
                  type="submit"
                  disabled={loggingIn}
                  className="w-full py-3 px-5 rounded-[12px] bg-[#111111] hover:bg-[#7C3AED] text-white text-sm font-semibold active:scale-[0.98] transition-all cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <Lock className="w-4 h-4" />
                  <span>{loggingIn ? 'กำลังตรวจสอบสิทธิ์...' : 'เข้าสู่ระบบแอดมิน'}</span>
                </button>
              </form>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  disabled={loggingIn}
                  onClick={handleOAuthLogin}
                  className="w-full py-2.5 px-5 rounded-[12px] border border-black/[0.1] hover:border-[#111111] text-neutral-700 hover:text-[#111111] text-xs font-medium inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
                >
                  <span>เข้าสู่ระบบด้วย Google (OAuth2)</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToSite}
                  className="w-full py-2 px-5 rounded-[12px] text-neutral-500 hover:text-[#111111] text-xs font-medium inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <span>กลับหน้าเว็บไซต์หลัก</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-white text-[#111111] flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <div className="h-10 w-[166px] overflow-hidden mx-auto">
            <img
              src="/assets/aistudio/d5adcf17-ee54-4ec4-bbed-2cbfff5836bb-Photoroom_744deb93.png"
              alt="PRIZE FOR DICE | BLOG"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center scale-[1.22]"
            />
          </div>
          <p className="text-xs text-neutral-500">
            กำลังตรวจสอบสิทธิ์และพากลับสู่หน้าหลัก...
          </p>
        </div>
      </div>
    );
  }

  const websiteMenuItems: Array<{
    id: Exclude<LivePageView, 'home'>;
    label: string;
    defaultCategory: string;
  }> = [
    {
      id: 'latest',
      label: settingsDraft.navStoryLabel || 'THE LATEST',
      defaultCategory: 'THE LATEST',
    },
    {
      id: 'discography',
      label: 'DISCOGRAPHY & LYRICS',
      defaultCategory: 'LYRICS',
    },
    {
      id: 'critic',
      label: 'THE CRITIC & INTERVIEW',
      defaultCategory: liveCriticTab,
    },
    {
      id: 'all_things',
      label: 'ALL THINGS DICE',
      defaultCategory:
        liveAllThingsPageTab === 'ALL'
          ? allThingsCategoryItems[0]?.id || 'HOW TO'
          : liveAllThingsPageTab,
    },
  ];

  const studioTabs: Array<{ id: AdminTab; label: string; count?: number }> = [
    { id: 'live', label: 'หน้าแรกเว็บ' },
    { id: 'articles', label: 'คลังบทความ', count: counts.total },
    { id: 'categories', label: 'หมวดหมู่', count: effectiveCategories.length },
    { id: 'logs', label: 'ประวัติ LOG & กู้คืน', count: activityLogs.length },
    { id: 'settings', label: 'ตั้งค่า & ทีมงาน' },
  ];

  const openWebsiteMenuView = (view: LivePageView) => {
    setActiveTab('live');
    setLivePageView(view);
    setAdminMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getDefaultCategoryForCurrentView = () => {
    if (activeTab === 'live') {
      if (livePageView === 'discography') return 'LYRICS';
      if (livePageView === 'critic') return liveCriticTab;
      if (livePageView === 'all_things') {
        return liveAllThingsPageTab === 'ALL'
          ? allThingsCategoryItems[0]?.id || 'HOW TO'
          : liveAllThingsPageTab;
      }
    }
    return 'THE LATEST';
  };

  const websiteNavItemClass =
    'group relative inline-flex items-center px-2.5 xl:px-3 py-1.5 rounded-[8px] text-[11.5px] xl:text-[12.5px] font-medium tracking-wide uppercase text-[#18181B] hover:text-[#111111] transition-colors duration-500 whitespace-nowrap shrink-0 cursor-pointer';

  const renderSectionControlBar = (
    title: string,
    visible: boolean,
    onToggle: () => void,
    addCategory: string,
    addLabel = 'เพิ่มบทความ'
  ) => (
    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-5 border-b border-neutral-200/80">
      <div className="flex items-center gap-2.5 text-xs">
        <span className="font-bold uppercase tracking-[0.12em] text-[#111111]">{title}</span>
        <span className="text-neutral-300" aria-hidden="true">/</span>
        <span className={visible ? 'text-neutral-500 font-medium' : 'text-amber-700 font-medium'}>
          {visible ? 'แสดงบนหน้าเว็บ' : 'ซ่อนอยู่'}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-black/[0.08] bg-white hover:border-[#111111] text-[11.5px] font-medium text-neutral-700 hover:text-[#111111] transition-colors cursor-pointer whitespace-nowrap"
        >
          {visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          <span>{visible ? 'ซ่อนหมวด' : 'เปิดแสดง'}</span>
        </button>
        <button
          type="button"
          onClick={() => handleOpenNewArticle(addCategory)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[8px] bg-[#111111] hover:bg-[#7C3AED] text-white text-[11.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{addLabel}</span>
        </button>
      </div>
    </div>
  );

  const renderQuickCardActions = (item: CmsArticle, compact = true) => (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleOpenEditArticle(item);
        }}
        className={`inline-flex items-center gap-1 ${
          compact ? 'px-2.5 py-1.5 text-[11px] rounded-[9px]' : 'px-3.5 py-2 text-xs rounded-[10px]'
        } bg-white/95 backdrop-blur-md text-[#111111] hover:bg-[#7C3AED] hover:text-white font-semibold shadow-md transition-colors cursor-pointer whitespace-nowrap`}
      >
        <Pencil className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
        <span>แก้ไข</span>
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleToggleStatus(item);
        }}
        title={item.status === 'published' ? 'ซ่อนเนื้อหา (เก็บเป็นฉบับร่าง)' : 'เปิดเผยแพร่เนื้อหานี้'}
        aria-label={item.status === 'published' ? 'ซ่อนเนื้อหา' : 'เปิดเผยแพร่'}
        className={`${
          compact ? 'w-7 h-7 rounded-[9px]' : 'w-9 h-9 rounded-[10px]'
        } bg-white/95 backdrop-blur-md text-neutral-700 hover:text-[#7C3AED] inline-flex items-center justify-center shadow-md transition-colors cursor-pointer`}
      >
        {item.status === 'published' ? (
          <EyeOff className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
        ) : (
          <Eye className={compact ? 'w-3.5 h-3.5 text-amber-600' : 'w-4 h-4 text-amber-600'} />
        )}
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleDeleteArticle(item);
        }}
        title="ลบเนื้อหานี้"
        aria-label="ลบเนื้อหา"
        className={`${
          compact ? 'w-7 h-7 rounded-[9px]' : 'w-9 h-9 rounded-[10px]'
        } bg-white/95 backdrop-blur-md text-neutral-600 hover:text-red-600 inline-flex items-center justify-center shadow-md transition-colors cursor-pointer`}
      >
        <Trash2 className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-white text-[#111111]">
      {/* FULL-SCREEN LIVE WEBSITE ARTICLE STUDIO */}
      <AnimatePresence>
        {editingArticle && (
          <FullScreenArticleStudio
            key={editingArticle.id}
            article={editingArticle}
            isNew={isNewArticle}
            saving={savingArticle}
            deleting={deletingArticle}
            errorMsg={articleError}
            siteSettings={{ ...settingsDraft, categories: effectiveCategories }}
            relatedEntries={mergedAdminArticles}
            onSave={handleSaveArticle}
            onAutoSaveCoverImage={!isNewArticle ? handleAutoSaveCoverImage : undefined}
            onCancel={() => {
              setEditingArticle(null);
              setIsNewArticle(false);
              setArticleError(null);
            }}
            onDelete={
              !isNewArticle
                ? () => handleDeleteArticle(editingArticle)
                : undefined
            }
            onOpenFullArticleView={onPreviewArticle}
          />
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {pendingDeleteArticle && (
          <motion.div
            key="delete-confirm-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[95] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => !deletingArticle && setPendingDeleteArticle(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-article-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[22px] bg-white p-6 shadow-2xl border border-black/[0.08] space-y-5"
            >
              <div className="space-y-1.5">
                <h2 id="delete-article-title" className="text-base font-bold text-[#111111]">
                  ยืนยันการลบเนื้อหา
                </h2>
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  ต้องการลบ <span className="font-semibold text-[#111111]">“{pendingDeleteArticle.title || pendingDeleteArticle.id}”</span> ออกจากหน้าเว็บและคลังบทความใช่ไหมครับ? (สามารถกู้คืนได้จากแท็บประวัติ LOG)
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={deletingArticle}
                  onClick={() => setPendingDeleteArticle(null)}
                  className="px-3.5 py-2 rounded-[10px] border border-black/[0.1] text-xs font-medium text-neutral-700 hover:border-[#111111] cursor-pointer disabled:opacity-50"
                >
                  ยกเลิก
                </button>
                {pendingDeleteArticle.status === 'published' && (
                  <button
                    type="button"
                    disabled={deletingArticle}
                    onClick={async () => {
                      const target = pendingDeleteArticle;
                      setPendingDeleteArticle(null);
                      await handleToggleStatus(target);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>ซ่อนไว้แทน</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={deletingArticle}
                  onClick={() => executeDeleteArticle(pendingDeleteArticle)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{deletingArticle ? 'กำลังลบ...' : 'ยืนยันลบ'}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            key="admin-toast"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            role="status"
            className="fixed bottom-5 right-5 z-[85] bg-[#111111] text-white px-4 py-2.5 rounded-[12px] text-xs font-medium shadow-xl flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-[#A78BFA] shrink-0" />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* WEBSITE-MATCHED SINGLE FLOATING HEADER (Matches src/components/Header.tsx cleanly + Scroll-Down Fold) */}
      <header
        ref={adminHeaderRef}
        aria-hidden={isAdminScrollFolded || undefined}
        className="fixed top-2.5 sm:top-3 inset-x-0 z-30 w-full px-3 sm:px-5 lg:px-6 xl:px-7 pointer-events-none"
      >
        <motion.div
          animate={isAdminScrollFolded ? { opacity: 0, y: -96 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className={isAdminScrollFolded ? 'pointer-events-none' : 'pointer-events-auto'}
        >
          <div
            ref={adminBarRef}
            className="w-full rounded-[14px] border border-black/[0.08] bg-white/88 backdrop-blur-xl px-3.5 sm:px-5 lg:px-6 h-14 sm:h-[60px] flex items-center justify-between gap-4 shadow-[0_8px_28px_rgba(17,17,17,0.06)]"
          >
            {/* Off-flow twin to measure intrinsic width of the 4 website nav links */}
            <div
              ref={adminMeasureNavRef}
              aria-hidden="true"
              className="pointer-events-none fixed -top-[9999px] -left-[9999px] invisible flex items-center gap-1 whitespace-nowrap"
            >
              {websiteMenuItems.map((item) => (
                <span key={item.id} className={websiteNavItemClass}>
                  {item.label}
                </span>
              ))}
            </div>

            {/* Left: Brand Logo + Real Website Menu Links */}
            <div className="flex items-center gap-3 xl:gap-6 min-w-0">
              <button
                ref={adminLogoRef}
                type="button"
                onClick={() => openWebsiteMenuView('home')}
                aria-label="หน้าแรกทั้งหมด (PRIZE FOR DICE | BLOG)"
                className="inline-flex items-center shrink-0 overflow-hidden h-9 sm:h-10 w-[138px] sm:w-[154px] xl:w-[168px] rounded-[6px] transition-opacity duration-300 hover:opacity-75 cursor-pointer"
              >
                <img
                  src="/assets/aistudio/d5adcf17-ee54-4ec4-bbed-2cbfff5836bb-Photoroom_744deb93.png"
                  alt="PRIZE FOR DICE | BLOG"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center scale-[1.22]"
                />
              </button>

              {!isAdminNavFolded && (
                <nav aria-label="เมนูหน้าเว็บไซต์ (โหมดแอดมิน)" className="flex items-center gap-0.5 xl:gap-1.5">
                  {websiteMenuItems.map((item) => {
                    const isActive = activeTab === 'live' && livePageView === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openWebsiteMenuView(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`${websiteNavItemClass} ${
                          isActive ? 'bg-black/[0.08] font-semibold text-[#111111]' : ''
                        }`}
                      >
                        {!isActive && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-2.5 right-2.5 bottom-0.5 h-[1.5px] rounded-full bg-[#111111] transition-all duration-700 ease-[cubic-bezier(0.12,1,0.24,1)] origin-left scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-100"
                          />
                        )}
                        <span className="relative z-10">{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              )}
            </div>

            {/* Right: Search + New Article CTA + View Site + Mobile Menu + Logout */}
            <div ref={adminRightRef} className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('articles');
                  setAdminMobileMenuOpen(false);
                  window.setTimeout(() => adminSearchInputRef.current?.focus(), 140);
                }}
                aria-label="ค้นหาบทความในคลัง"
                title="ค้นหาในคลังบทความ"
                className={`w-9 h-9 inline-flex items-center justify-center rounded-[8px] border transition-colors cursor-pointer shrink-0 ${
                  activeTab === 'articles'
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : 'border-black/[0.08] bg-white text-[#18181B] hover:border-[#111111]'
                }`}
              >
                <Search className="w-[15px] h-[15px]" />
              </button>

              <button
                type="button"
                onClick={() => handleOpenNewArticle(getDefaultCategoryForCurrentView())}
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-[9px] bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เขียนบทความ</span>
              </button>

              <button
                type="button"
                onClick={onBackToSite}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-[9px] border border-black/[0.1] bg-white hover:border-[#111111] text-xs font-medium text-[#111111] transition-colors cursor-pointer whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>หน้าเว็บจริง</span>
              </button>

              {isAdminNavFolded && (
                <button
                  type="button"
                  onClick={() => setAdminMobileMenuOpen((prev) => !prev)}
                  aria-label={adminMobileMenuOpen ? 'ปิดเมนู' : 'เปิดเมนูหน้าเว็บไซต์'}
                  aria-expanded={adminMobileMenuOpen}
                  className="w-9 h-9 inline-flex items-center justify-center rounded-[8px] border border-black/[0.08] bg-white text-[#18181B] hover:border-[#111111] transition-colors cursor-pointer shrink-0"
                >
                  {adminMobileMenuOpen ? (
                    <X className="w-[17px] h-[17px]" />
                  ) : (
                    <Menu className="w-[17px] h-[17px]" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => signOutAdmin()}
                aria-label="ออกจากระบบ"
                title={`ออกจากระบบ (${user.email || ''})`}
                className="w-9 h-9 rounded-[8px] border border-black/[0.08] bg-white text-neutral-600 hover:text-red-600 hover:border-red-300 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Responsive Hamburger Drawer when top nav links fold */}
          <AnimatePresence>
            {isAdminNavFolded && adminMobileMenuOpen && (
              <motion.nav
                key="admin-collapsed-menu"
                aria-label="เมนูหน้าเว็บไซต์ที่พับเก็บ"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.35, ease: [0.12, 1, 0.24, 1] }}
                className="w-full sm:w-[340px] sm:ml-auto mt-2 rounded-[14px] bg-white/95 backdrop-blur-xl border border-black/[0.08] shadow-[0_14px_36px_rgba(17,17,17,0.1)] p-2.5 flex flex-col gap-1"
              >
                <button
                  type="button"
                  onClick={() => openWebsiteMenuView('home')}
                  className={`px-4 py-2.5 rounded-[8px] text-left text-xs uppercase tracking-wide transition-colors cursor-pointer ${
                    activeTab === 'live' && livePageView === 'home'
                      ? 'bg-black/[0.08] font-semibold text-[#111111]'
                      : 'font-medium text-[#18181B] hover:bg-black/[0.05]'
                  }`}
                >
                  หน้าแรกเว็บทั้งหมด
                </button>
                {websiteMenuItems.map((item) => {
                  const active = activeTab === 'live' && livePageView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openWebsiteMenuView(item.id)}
                      className={`px-4 py-2.5 rounded-[8px] text-left text-sm uppercase tracking-wide transition-colors cursor-pointer ${
                        active
                          ? 'bg-black/[0.08] font-semibold text-[#111111]'
                          : 'font-medium text-[#18181B] hover:bg-black/[0.05]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
                <div className="mt-1 pt-2 border-t border-black/[0.07] flex items-center justify-between gap-2 px-2">
                  {onEnterLiveEditor && (
                    <button
                      type="button"
                      onClick={() => {
                        setAdminMobileMenuOpen(false);
                        onEnterLiveEditor();
                      }}
                      className="text-xs font-medium text-[#7C3AED] hover:underline cursor-pointer"
                    >
                      จิ้มแก้บนหน้าเว็บ
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onBackToSite}
                    className="text-xs font-medium text-neutral-600 hover:text-[#111111] cursor-pointer"
                  >
                    ดูหน้าเว็บจริง
                  </button>
                </div>
              </motion.nav>
            )}
          </AnimatePresence>
        </motion.div>
      </header>

      {/* MAIN WORKSPACE */}
      <main className="w-full pt-[78px] sm:pt-[88px] lg:pt-[94px]">
        {/* Grounded Editorial Studio Sub-Navigation (Scrolls cleanly with content) */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200">
            <nav
              aria-label="เครื่องมือจัดการหลังบ้าน"
              className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar"
            >
              {studioTabs.map((tab) => {
                const isActive =
                  tab.id === 'live'
                    ? activeTab === 'live' && livePageView === 'home'
                    : activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      if (tab.id === 'live') {
                        openWebsiteMenuView('home');
                      } else {
                        setActiveTab(tab.id);
                        setAdminMobileMenuOpen(false);
                      }
                    }}
                    className={`py-3 text-xs sm:text-[13px] whitespace-nowrap border-b-2 -mb-[1px] transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1.5 ${
                      isActive
                        ? 'border-[#111111] text-[#111111] font-semibold'
                        : 'border-transparent text-neutral-500 hover:text-[#111111] font-medium'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {typeof tab.count === 'number' && (
                      <span className="text-[11px] text-neutral-400 tabular-nums font-normal">
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="hidden lg:flex items-center gap-4 pb-1 text-xs">
              {activeTab === 'live' && livePageView !== 'home' && (
                <button
                  type="button"
                  onClick={() => openWebsiteMenuView('home')}
                  className="inline-flex items-center gap-1 text-neutral-600 hover:text-[#111111] font-medium cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>หน้าแรกทุกหมวด</span>
                </button>
              )}
              {onEnterLiveEditor && (
                <button
                  type="button"
                  onClick={onEnterLiveEditor}
                  className="inline-flex items-center gap-1.5 text-[#7C3AED] hover:text-[#111111] font-medium cursor-pointer whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>เปิดโหมดจิ้มแก้บนหน้าเว็บ</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeTab}-${activeTab === 'live' ? livePageView : 'panel'}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* ====================================================================
                TAB 1: LIVE WEBSITE MIRROR & FOCUSED MENU PAGE VIEWS
                (Mirrors every real menu & section of PRIZE FOR DICE with click-to-edit)
               ==================================================================== */}
            {activeTab === 'live' && livePageView === 'home' && (
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-16 space-y-14">
                {/* SECTION 1: HERO LEAD + 2x2 LATEST GRID */}
                <section>
                  {renderSectionControlBar(
                    settingsDraft.latestHeading || 'THE LATEST',
                    settingsDraft.showLatestSection,
                    () =>
                      persistSettings(
                        { ...settingsDraft, showLatestSection: !settingsDraft.showLatestSection },
                        `${!settingsDraft.showLatestSection ? 'เปิด' : 'ซ่อน'}หมวด THE LATEST`
                      ),
                    'THE LATEST',
                    'เพิ่มข่าวใหม่'
                  )}

                  {liveSections.latestLead && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 xl:gap-6 items-stretch">
                      {/* Left Tall Featured Card */}
                      <div className="lg:col-span-6 group relative min-h-[440px] sm:min-h-[580px] rounded-[28px] overflow-hidden isolate bg-[#171226]">
                        <EditorialArtwork
                          image={liveSections.latestLead.image}
                          alt={liveSections.latestLead.title}
                          darkSurface
                          className="transition-transform duration-[1800ms] ease-out group-hover:scale-[1.06]"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-b from-black/68 via-black/25 to-black/15"
                        />

                        {/* Quick Card Controls */}
                        <div className="absolute top-5 right-5 z-20 flex items-center gap-2">
                          {renderQuickCardActions(liveSections.latestLead, false)}
                          <button
                            type="button"
                            onClick={() => handleCopyArticleLink(liveSections.latestLead.id)}
                            title="คัดลอกลิงก์แชร์"
                            className="w-9 h-9 rounded-[10px] bg-black/55 backdrop-blur-md text-white hover:bg-[#7C3AED] inline-flex items-center justify-center transition-colors cursor-pointer"
                          >
                            {copiedId === liveSections.latestLead.id ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenEditArticle(liveSections.latestLead)}
                          className="relative z-10 h-full w-full flex flex-col justify-start p-7 sm:p-10 text-left cursor-pointer"
                        >
                          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/75 mb-2">
                            {getCategoryDisplayLabel(liveSections.latestLead.category, effectiveCategories)}
                          </span>
                          <h2 className="text-2xl sm:text-3xl lg:text-[36px] font-bold text-white leading-[1.32] max-w-[18ch] text-balance drop-shadow-[0_2px_14px_rgba(0,0,0,0.3)]">
                            <SequentialUnderlineText text={liveSections.latestLead.title} thickness="thick" />
                          </h2>
                          <div className="mt-5 text-xs text-white/85">
                            {liveSections.latestLead.author} · {liveSections.latestLead.date}
                          </div>
                        </button>
                      </div>

                      {/* Right 2x2 Grid */}
                      <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-x-4 lg:gap-x-5 gap-y-8">
                        {liveSections.latestSecondary.map((post) => (
                          <article key={post.id} className="group flex flex-col">
                            <div className="relative aspect-[4/3.1] w-full rounded-[24px] overflow-hidden isolate bg-neutral-100">
                              <button
                                type="button"
                                onClick={() => handleOpenEditArticle(post)}
                                className="w-full h-full block cursor-pointer"
                              >
                                <EditorialArtwork
                                  image={post.image}
                                  alt={post.title}
                                  className="transition-transform duration-[1800ms] ease-out group-hover:scale-[1.06]"
                                />
                              </button>
                              <div className="absolute top-3 right-3 z-20">
                                {renderQuickCardActions(post)}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleOpenEditArticle(post)}
                              className="mt-3.5 text-left cursor-pointer"
                            >
                              <h3 className="text-[17px] sm:text-[18.5px] font-bold text-[#111111] group-hover:text-[#7C3AED] transition-colors leading-[1.4]">
                                <SequentialUnderlineText text={post.title} />
                              </h3>
                            </button>
                            <div className="mt-1.5 text-[11px] text-neutral-500">
                              {getCategoryDisplayLabel(post.category, effectiveCategories)} · {post.date}
                              {post.status === 'draft' ? ' · ซ่อนอยู่ (ร่าง)' : ''}
                            </div>
                          </article>
                        ))}
                      </div>
                    </div>
                  )}
                </section>

                {/* SECTION 2: DISCOGRAPHY & LYRICS CAROUSEL */}
                <section className="pt-4">
                  {renderSectionControlBar(
                    settingsDraft.lyricsHeading || 'DISCOGRAPHY & LYRICS',
                    settingsDraft.showLyricsSection,
                    () =>
                      persistSettings(
                        { ...settingsDraft, showLyricsSection: !settingsDraft.showLyricsSection },
                        `${!settingsDraft.showLyricsSection ? 'เปิด' : 'ซ่อน'}หมวด Discography & Lyrics`
                      ),
                    'LYRICS',
                    'เพิ่มเพลง & คำแปล'
                  )}

                  <div className="flex items-center justify-between gap-4 mb-6">
                    {editingInlineField === 'lyricsHeading' ? (
                      <div className="flex items-center gap-2 flex-1 max-w-md">
                        <input
                          type="text"
                          value={settingsDraft.lyricsHeading}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, lyricsHeading: e.target.value })
                          }
                          className="flex-1 px-3 py-1.5 rounded-[10px] border border-[#7C3AED] text-lg font-bold"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await persistSettings(settingsDraft, 'แก้ไขหัวข้อหมวด Discography & Lyrics');
                            setEditingInlineField(null);
                          }}
                          className="px-3 py-1.5 rounded-[10px] bg-[#111111] text-white text-xs font-semibold cursor-pointer"
                        >
                          บันทึก
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditingInlineField('lyricsHeading')}
                        className="group inline-flex items-center gap-2 text-2xl sm:text-[32px] font-bold tracking-tight text-[#111111] hover:text-[#7C3AED] cursor-pointer text-left"
                      >
                        <span>{settingsDraft.lyricsHeading}</span>
                        <Pencil className="w-4 h-4 opacity-40 group-hover:opacity-100" />
                      </button>
                    )}
                  </div>

                  <div className="flex gap-4 lg:gap-5 overflow-x-auto no-scrollbar pb-2">
                    {liveSections.lyrics.map((track) => (
                      <article
                        key={track.id}
                        className="group relative w-[265px] sm:w-[300px] aspect-[3/4.15] shrink-0 rounded-[28px] overflow-hidden isolate bg-[#18181B]"
                      >
                        <EditorialArtwork
                          image={track.image}
                          alt={track.title}
                          darkSurface
                          className="transition-transform duration-[1800ms] ease-out group-hover:scale-[1.06]"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent"
                        />
                        <div className="absolute top-3.5 right-3.5 z-20">
                          {renderQuickCardActions(track)}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenEditArticle(track)}
                          className="relative z-10 h-full w-full flex flex-col justify-end p-6 text-left space-y-2 cursor-pointer"
                        >
                          <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/75">
                            {getCategoryDisplayLabel(track.category, effectiveCategories)}
                          </span>
                          <h3 className="text-lg font-bold text-white leading-[1.35]">
                            <SequentialUnderlineText text={track.title} />
                          </h3>
                          <div className="text-xs text-white/75 tabular-nums">{track.date}</div>
                        </button>
                      </article>
                    ))}
                  </div>
                </section>

                {/* SECTION 3: MARQUEE & THE STORY */}
                <div className="pt-4">
                  {renderSectionControlBar(
                    'THE STORY & MARQUEE',
                    settingsDraft.showStorySection,
                    () =>
                      persistSettings(
                        { ...settingsDraft, showStorySection: !settingsDraft.showStorySection },
                        `${!settingsDraft.showStorySection ? 'เปิด' : 'ซ่อน'}หมวด THE STORY & Marquee`
                      ),
                    'THE STORY',
                    'เพิ่มเรื่องราว'
                  )}

                  <ScrollStoryMarqueeSection
                    topText={settingsDraft.marqueeTopText}
                    bottomText="ALWAYS FOR DICE"
                    bottomRightPrefix={settingsDraft.marqueeBottomRightPrefix}
                  >
                    <div className="w-full">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
                        {liveSections.leadStory && (
                          <div className="lg:col-span-6 space-y-4">
                            <div className="group relative aspect-[4/4.3] rounded-[28px] overflow-hidden isolate bg-[#171226]">
                              <EditorialArtwork
                                image={liveSections.leadStory.image}
                                alt={liveSections.leadStory.title}
                                darkSurface
                              />
                              <div
                                aria-hidden="true"
                                className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/30 to-transparent"
                              />
                              <div className="absolute top-4 right-4 z-20">
                                {renderQuickCardActions(liveSections.leadStory, false)}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleOpenEditArticle(liveSections.leadStory)}
                                className="relative z-10 h-full w-full flex flex-col justify-end p-7 text-left space-y-2 cursor-pointer"
                              >
                                <h3 className="text-2xl font-bold text-white leading-[1.35]">
                                  <SequentialUnderlineText text={liveSections.leadStory.title} thickness="thick" />
                                </h3>
                                <div className="text-xs text-white/80">
                                  {liveSections.leadStory.author} · {liveSections.leadStory.date}
                                </div>
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="lg:col-span-6 lg:pt-12 divide-y divide-neutral-200 border-b border-neutral-200">
                          {liveSections.storyList.slice(0, 5).map((item) => (
                            <div
                              key={item.id}
                              className="py-5 flex items-center justify-between gap-4 group"
                            >
                              <button
                                type="button"
                                onClick={() => handleOpenEditArticle(item)}
                                className="flex-1 text-left space-y-1.5 cursor-pointer"
                              >
                                <h4 className="text-base sm:text-lg font-medium text-[#111111] group-hover:text-[#7C3AED] transition-colors">
                                  <SequentialUnderlineText text={item.title} />
                                </h4>
                                <div className="text-xs text-neutral-500">
                                  {item.author} · {item.date}
                                </div>
                              </button>
                              <div className="flex items-center gap-2 shrink-0">
                                {renderQuickCardActions(item)}
                                <div className="w-24 aspect-[4/3] rounded-[14px] overflow-hidden bg-neutral-100">
                                  <EditorialArtwork image={item.image} alt={item.title} />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </ScrollStoryMarqueeSection>
                </div>

                {/* SECTION 4: THE CRITIC & INTERVIEW */}
                <section className="pt-4">
                  {renderSectionControlBar(
                    settingsDraft.criticHeading || 'THE CRITIC & INTERVIEW',
                    settingsDraft.showCriticSection,
                    () =>
                      persistSettings(
                        { ...settingsDraft, showCriticSection: !settingsDraft.showCriticSection },
                        `${!settingsDraft.showCriticSection ? 'เปิด' : 'ซ่อน'}หมวด THE CRITIC & INTERVIEW`
                      ),
                    liveCriticTab,
                    `เพิ่มใน ${liveCriticTab}`
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <h2 className="text-2xl sm:text-[32px] font-bold tracking-tight text-[#111111]">
                      {settingsDraft.criticHeading}
                    </h2>
                    <div className="flex items-center gap-2">
                      {(['THE CRITIC', 'THE INTERVIEW'] as const).map((tab) => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setLiveCriticTab(tab)}
                          className={`px-4 py-2 rounded-[10px] text-xs font-semibold uppercase cursor-pointer transition-colors ${
                            liveCriticTab === tab
                              ? 'bg-[#111111] text-white'
                              : 'bg-neutral-100 text-neutral-600 hover:text-[#111111]'
                          }`}
                        >
                          {getCategoryDisplayLabel(tab, effectiveCategories)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
                    {liveSections.criticTop3[0] && (
                      <article className="lg:col-span-3 group flex flex-col">
                        <div className="relative aspect-[4/3.8] rounded-[24px] overflow-hidden bg-neutral-100 mb-3">
                          <EditorialArtwork image={liveSections.criticTop3[0].image} alt={liveSections.criticTop3[0].title} />
                          <div className="absolute top-3 right-3 z-20">
                            {renderQuickCardActions(liveSections.criticTop3[0])}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenEditArticle(liveSections.criticTop3[0])}
                          className="text-left cursor-pointer"
                        >
                          <h3 className="text-lg font-semibold text-[#111111] group-hover:text-[#7C3AED]">
                            <SequentialUnderlineText text={liveSections.criticTop3[0].title} />
                          </h3>
                        </button>
                      </article>
                    )}

                    {liveSections.criticTop3[1] && (
                      <article className="lg:col-span-6 group relative min-h-[400px] rounded-[28px] overflow-hidden isolate bg-[#171226]">
                        <EditorialArtwork
                          image={liveSections.criticTop3[1].image}
                          alt={liveSections.criticTop3[1].title}
                          darkSurface
                        />
                        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/15" />
                        <div className="absolute top-4 right-4 z-20">
                          {renderQuickCardActions(liveSections.criticTop3[1], false)}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenEditArticle(liveSections.criticTop3[1])}
                          className="relative z-10 h-full w-full flex flex-col justify-end p-8 text-left space-y-2 cursor-pointer"
                        >
                          <span className="text-[11px] uppercase tracking-[0.14em] text-white/75">
                            {getCategoryDisplayLabel(liveSections.criticTop3[1].category, effectiveCategories)}
                          </span>
                          <h3 className="text-2xl font-bold text-white leading-[1.35]">
                            <SequentialUnderlineText text={liveSections.criticTop3[1].title} thickness="thick" />
                          </h3>
                        </button>
                      </article>
                    )}

                    {liveSections.criticTop3[2] && (
                      <article className="lg:col-span-3 group flex flex-col">
                        <div className="relative aspect-[4/3.8] rounded-[24px] overflow-hidden bg-neutral-100 mb-3">
                          <EditorialArtwork image={liveSections.criticTop3[2].image} alt={liveSections.criticTop3[2].title} />
                          <div className="absolute top-3 right-3 z-20">
                            {renderQuickCardActions(liveSections.criticTop3[2])}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenEditArticle(liveSections.criticTop3[2])}
                          className="text-left cursor-pointer"
                        >
                          <h3 className="text-lg font-semibold text-[#111111] group-hover:text-[#7C3AED]">
                            <SequentialUnderlineText text={liveSections.criticTop3[2].title} />
                          </h3>
                        </button>
                      </article>
                    )}
                  </div>
                </section>

                {/* SECTION 5: ALL THINGS DICE (Dynamic Category Tabs!) */}
                <section className="pt-4">
                  {renderSectionControlBar(
                    settingsDraft.allThingsHeading || 'ALL THINGS DICE',
                    settingsDraft.showAllThingsSection,
                    () =>
                      persistSettings(
                        { ...settingsDraft, showAllThingsSection: !settingsDraft.showAllThingsSection },
                        `${!settingsDraft.showAllThingsSection ? 'เปิด' : 'ซ่อน'}หมวด ALL THINGS DICE`
                      ),
                    liveAllThingsTab,
                    `เพิ่มใน ${getCategoryDisplayLabel(liveAllThingsTab, effectiveCategories)}`
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <h2 className="text-2xl sm:text-[32px] font-bold tracking-tight text-[#111111]">
                      {settingsDraft.allThingsHeading}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('categories')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-black/[0.1] hover:border-[#7C3AED] text-xs font-medium hover:text-[#7C3AED] cursor-pointer"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                      <span>เพิ่ม/เปลี่ยนชื่อ/ลบหมวดหมู่</span>
                    </button>
                  </div>

                  {/* Interactive Category Tabs */}
                  <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
                    {allThingsCategoryItems.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setLiveAllThingsTab(cat.id)}
                        className={`px-4 py-2 rounded-[10px] text-xs uppercase font-semibold transition-colors cursor-pointer ${
                          liveAllThingsTab === cat.id
                            ? 'bg-[#111111] text-white'
                            : 'bg-neutral-100 text-neutral-600 hover:text-[#111111]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
                    {liveSections.allThingsTop3.map((item, idx) => (
                      <article
                        key={item.id}
                        className={`${
                          idx === 1
                            ? 'lg:col-span-6 relative min-h-[380px] rounded-[28px] overflow-hidden isolate bg-[#171226]'
                            : 'lg:col-span-3 flex flex-col'
                        } group`}
                      >
                        {idx === 1 ? (
                          <>
                            <EditorialArtwork image={item.image} alt={item.title} darkSurface />
                            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/15" />
                            <div className="absolute top-4 right-4 z-20">
                              {renderQuickCardActions(item, false)}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleOpenEditArticle(item)}
                              className="relative z-10 h-full w-full flex flex-col justify-end p-8 text-left space-y-2 cursor-pointer"
                            >
                              <span className="text-[11px] uppercase tracking-[0.14em] text-white/75">
                                {getCategoryDisplayLabel(item.category, effectiveCategories)}
                              </span>
                              <h3 className="text-2xl font-bold text-white leading-[1.35]">
                                <SequentialUnderlineText text={item.title} thickness="thick" />
                              </h3>
                            </button>
                          </>
                        ) : (
                          <>
                            <div className="relative aspect-[4/3.8] rounded-[24px] overflow-hidden bg-neutral-100 mb-3">
                              <EditorialArtwork image={item.image} alt={item.title} />
                              <div className="absolute top-3 right-3 z-20">
                                {renderQuickCardActions(item)}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleOpenEditArticle(item)}
                              className="text-left cursor-pointer"
                            >
                              <h3 className="text-lg font-semibold text-[#111111] group-hover:text-[#7C3AED]">
                                <SequentialUnderlineText text={item.title} />
                              </h3>
                            </button>
                          </>
                        )}
                      </article>
                    ))}
                  </div>
                </section>

                {/* SECTION 6 & 7: QUOTE + EXPANDING BOTTOM BANNER */}
                <section className="pt-8 border-t border-neutral-200/80">
                  <div className="p-8 sm:p-12 rounded-[28px] bg-[#FAFAFA] border border-black/[0.07] text-center space-y-5">
                    <div className="w-px h-8 bg-neutral-300 mx-auto" aria-hidden="true" />
                    <p className="text-xl sm:text-2xl font-bold text-[#111111] whitespace-pre-line max-w-2xl mx-auto">
                      {settingsDraft.manifestoQuote}
                    </p>
                    <div className="pt-2 space-y-1">
                      <div className="text-[11px] font-semibold tracking-widest text-neutral-500 uppercase">
                        {settingsDraft.bannerKicker}
                      </div>
                      <div className="text-2xl sm:text-4xl font-black text-[#111111]">
                        {settingsDraft.bannerLineOne}
                      </div>
                      <div className="text-xl sm:text-3xl font-extrabold text-[#111111]">
                        {settingsDraft.bannerLineTwoPrefix}{' '}
                        <span className="text-[#7C3AED]">{settingsDraft.bannerLineTwoAccent}</span>
                      </div>
                    </div>
                    <div className="pt-3 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          persistSettings(
                            { ...settingsDraft, showManifestoQuote: !settingsDraft.showManifestoQuote },
                            `${!settingsDraft.showManifestoQuote ? 'เปิด' : 'ซ่อน'}ข้อความโควตหน้าแรก`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-black/[0.1] bg-white hover:border-[#111111] text-xs font-medium text-neutral-700 cursor-pointer"
                      >
                        {settingsDraft.showManifestoQuote ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                        )}
                        <span>{settingsDraft.showManifestoQuote ? 'ซ่อนโควต' : 'เปิดโควต'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          persistSettings(
                            { ...settingsDraft, showExpandingBanner: !settingsDraft.showExpandingBanner },
                            `${!settingsDraft.showExpandingBanner ? 'เปิด' : 'ซ่อน'}แบนเนอร์ท้ายหน้าแรก`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-black/[0.1] bg-white hover:border-[#111111] text-xs font-medium text-neutral-700 cursor-pointer"
                      >
                        {settingsDraft.showExpandingBanner ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                        )}
                        <span>{settingsDraft.showExpandingBanner ? 'ซ่อนแบนเนอร์' : 'เปิดแบนเนอร์'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('settings')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>แก้ไขข้อความโควต &amp; แบนเนอร์</span>
                      </button>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* ====================================================================
                REAL WEBSITE MENU VIEW: THE LATEST
               ==================================================================== */}
            {activeTab === 'live' && livePageView === 'latest' && (
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-9">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-neutral-200 pb-6">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500">
                      PRIZE FOR DICE · {settingsDraft.navStoryLabel || 'THE LATEST'}
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111]">
                      {settingsDraft.latestHeading || 'THE LATEST'}
                    </h1>
                    <p className="text-xs sm:text-sm text-neutral-500">
                      จำลองหน้าเมนู {settingsDraft.navStoryLabel || 'THE LATEST'} แบบเดียวกับหน้าเว็บจริง — กดที่การ์ดใดก็ได้เพื่อแก้ไขทันที
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenNewArticle('THE LATEST')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>เพิ่มข่าว {settingsDraft.navStoryLabel}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenNewArticle('THE STORY')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] border border-black/[0.1] hover:border-[#7C3AED] text-xs font-medium text-[#111111] hover:text-[#7C3AED] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>เพิ่มเรื่องราว THE STORY</span>
                    </button>
                  </div>
                </div>

                {renderSectionControlBar(
                  `${settingsDraft.latestHeading} (${liveSections.latestAll.length} บทความ)`,
                  settingsDraft.showLatestSection,
                  () =>
                    persistSettings(
                      { ...settingsDraft, showLatestSection: !settingsDraft.showLatestSection },
                      `${!settingsDraft.showLatestSection ? 'เปิด' : 'ซ่อน'}หมวด THE LATEST`
                    ),
                  'THE LATEST',
                  'เพิ่มบทความ THE LATEST'
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">
                  {liveSections.latestAll.map((post) => (
                    <article key={post.id} className="group flex flex-col justify-between">
                      <div>
                        <div className="relative aspect-[4/3.1] w-full rounded-[24px] overflow-hidden isolate bg-neutral-100">
                          <button
                            type="button"
                            onClick={() => handleOpenEditArticle(post)}
                            className="w-full h-full block cursor-pointer"
                          >
                            <EditorialArtwork
                              image={post.image}
                              alt={post.title}
                              className="transition-transform duration-[1400ms] ease-out group-hover:scale-[1.05]"
                            />
                          </button>
                          {post.status === 'draft' && (
                            <div aria-hidden="true" className="absolute inset-0 bg-black/35 pointer-events-none" />
                          )}
                          <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
                            {renderQuickCardActions(post)}
                            <button
                              type="button"
                              onClick={() => handleCopyArticleLink(post.id)}
                              title={getArticleShareUrl(post.id)}
                              className="w-7 h-7 rounded-[9px] bg-white/95 text-neutral-700 hover:text-[#7C3AED] inline-flex items-center justify-center shadow-md cursor-pointer"
                            >
                              {copiedId === post.id ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500">
                          <span className="font-semibold text-[#111111] uppercase tracking-[0.04em]">
                            {getCategoryDisplayLabel(post.category, effectiveCategories)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{post.date}</span>
                          {post.status === 'draft' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-700 font-medium">ซ่อนอยู่ (ร่าง)</span>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenEditArticle(post)}
                          className="mt-1.5 text-left w-full cursor-pointer"
                        >
                          <h2 className="text-[17px] font-bold text-[#111111] group-hover:text-[#7C3AED] transition-colors leading-[1.4] line-clamp-2">
                            <SequentialUnderlineText text={post.title} />
                          </h2>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>

                {liveSections.storiesAll.length > 0 && (
                  <div className="pt-8 border-t border-neutral-200 space-y-5">
                    {renderSectionControlBar(
                      `THE STORY (${liveSections.storiesAll.length} บทความ)`,
                      settingsDraft.showStorySection,
                      () =>
                        persistSettings(
                          { ...settingsDraft, showStorySection: !settingsDraft.showStorySection },
                          `${!settingsDraft.showStorySection ? 'เปิด' : 'ซ่อน'}หมวด THE STORY`
                        ),
                      'THE STORY',
                      'เพิ่มเรื่องราว THE STORY'
                    )}
                    <div className="divide-y divide-neutral-200 border-b border-neutral-200">
                      {liveSections.storiesAll.map((story) => (
                        <div
                          key={story.id}
                          className="py-4 flex items-center justify-between gap-4 group"
                        >
                          <button
                            type="button"
                            onClick={() => handleOpenEditArticle(story)}
                            className="flex-1 text-left space-y-1 cursor-pointer"
                          >
                            <h3 className="text-base font-semibold text-[#111111] group-hover:text-[#7C3AED] transition-colors">
                              <SequentialUnderlineText text={story.title} />
                            </h3>
                            <div className="text-xs text-neutral-500">
                              {story.author} · {story.date}
                              {story.status === 'draft' ? ' · ซ่อนอยู่ (ร่าง)' : ''}
                            </div>
                          </button>
                          <div className="flex items-center gap-2 shrink-0">
                            {renderQuickCardActions(story)}
                            <div className="w-24 aspect-[4/3] rounded-[12px] overflow-hidden bg-neutral-100">
                              <EditorialArtwork image={story.image} alt={story.title} />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ====================================================================
                REAL WEBSITE MENU VIEW: DISCOGRAPHY & LYRICS
               ==================================================================== */}
            {activeTab === 'live' && livePageView === 'discography' && (
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-neutral-200 pb-6">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500">
                      PRIZE FOR DICE · DISCOGRAPHY &amp; LYRICS
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111]">
                      {settingsDraft.lyricsHeading || 'DISCOGRAPHY & LYRICS'}
                    </h1>
                    <p className="text-xs sm:text-sm text-neutral-500">
                      หน้าจัดการผลงานเพลงและคำแปลทั้งหมด ({liveSections.lyrics.length} ผลงาน) เหมือนหน้าเว็บ Discography จริง
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenNewArticle('LYRICS')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap self-start md:self-auto"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>เพิ่มเพลง &amp; คำแปลใหม่</span>
                  </button>
                </div>

                {renderSectionControlBar(
                  settingsDraft.lyricsHeading,
                  settingsDraft.showLyricsSection,
                  () =>
                    persistSettings(
                      { ...settingsDraft, showLyricsSection: !settingsDraft.showLyricsSection },
                      `${!settingsDraft.showLyricsSection ? 'เปิด' : 'ซ่อน'}หมวด Discography & Lyrics`
                    ),
                  'LYRICS',
                  'เพิ่มเพลง & คำแปลใหม่'
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                  {liveSections.lyrics.map((track) => (
                    <article
                      key={track.id}
                      className="group relative aspect-[3/4] rounded-[28px] overflow-hidden isolate bg-[#18181B]"
                    >
                      <EditorialArtwork
                        image={track.image}
                        alt={track.title}
                        darkSurface
                        className="transition-transform duration-[1600ms] ease-out group-hover:scale-[1.06]"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent"
                      />
                      <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5">
                        {renderQuickCardActions(track)}
                        <button
                          type="button"
                          onClick={() => handleCopyArticleLink(track.id)}
                          title={getArticleShareUrl(track.id)}
                          className="w-7 h-7 rounded-[9px] bg-black/55 backdrop-blur-md text-white hover:bg-[#7C3AED] inline-flex items-center justify-center cursor-pointer"
                        >
                          {copiedId === track.id ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenEditArticle(track)}
                        className="relative z-10 h-full w-full flex flex-col justify-end p-6 sm:p-7 text-left space-y-2 cursor-pointer"
                      >
                        <span className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-white/75">
                          {getCategoryDisplayLabel(track.category, effectiveCategories)}
                          {track.status === 'draft' ? ' · ซ่อนอยู่ (ร่าง)' : ''}
                        </span>
                        <h2 className="text-xl font-bold text-white leading-[1.35]">
                          <SequentialUnderlineText text={track.title} />
                        </h2>
                        <div className="text-xs text-white/75 tabular-nums">
                          {track.author} · {track.date}
                        </div>
                      </button>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* ====================================================================
                REAL WEBSITE MENU VIEW: THE CRITIC & INTERVIEW
               ==================================================================== */}
            {activeTab === 'live' && livePageView === 'critic' && (
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-neutral-200 pb-6">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500">
                      PRIZE FOR DICE · EDITORIAL &amp; INTERVIEW
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111]">
                      {settingsDraft.criticHeading || 'THE CRITIC & INTERVIEW'}
                    </h1>
                    <p className="text-xs sm:text-sm text-neutral-500">
                      สลับแท็บ THE CRITIC / THE INTERVIEW และกดแก้ไขบทความในหน้านี้ได้ทันที
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {(['THE CRITIC', 'THE INTERVIEW'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setLiveCriticTab(tab)}
                        className={`px-4 py-2 rounded-[10px] text-xs font-semibold uppercase cursor-pointer transition-colors ${
                          liveCriticTab === tab
                            ? 'bg-[#111111] text-white'
                            : 'bg-neutral-100 text-neutral-600 hover:text-[#111111]'
                        }`}
                      >
                        {getCategoryDisplayLabel(tab, effectiveCategories)}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleOpenNewArticle(liveCriticTab)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>เพิ่มใน {liveCriticTab}</span>
                    </button>
                  </div>
                </div>

                {renderSectionControlBar(
                  `${settingsDraft.criticHeading} · ${liveCriticTab} (${liveSections.criticPageItems.length} บทความ)`,
                  settingsDraft.showCriticSection,
                  () =>
                    persistSettings(
                      { ...settingsDraft, showCriticSection: !settingsDraft.showCriticSection },
                      `${!settingsDraft.showCriticSection ? 'เปิด' : 'ซ่อน'}หมวด THE CRITIC & INTERVIEW`
                    ),
                  liveCriticTab,
                  `เพิ่มบทความใน ${liveCriticTab}`
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
                  {liveSections.criticPageItems.map((item) => (
                    <article key={item.id} className="group flex flex-col justify-between">
                      <div>
                        <div className="relative aspect-[4/3.1] w-full rounded-[24px] overflow-hidden isolate bg-neutral-100">
                          <button
                            type="button"
                            onClick={() => handleOpenEditArticle(item)}
                            className="w-full h-full block cursor-pointer"
                          >
                            <EditorialArtwork
                              image={item.image}
                              alt={item.title}
                              className="transition-transform duration-[1400ms] ease-out group-hover:scale-[1.05]"
                            />
                          </button>
                          {item.status === 'draft' && (
                            <div aria-hidden="true" className="absolute inset-0 bg-black/35 pointer-events-none" />
                          )}
                          <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
                            {renderQuickCardActions(item)}
                            <button
                              type="button"
                              onClick={() => handleCopyArticleLink(item.id)}
                              title={getArticleShareUrl(item.id)}
                              className="w-7 h-7 rounded-[9px] bg-white/95 text-neutral-700 hover:text-[#7C3AED] inline-flex items-center justify-center shadow-md cursor-pointer"
                            >
                              {copiedId === item.id ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500">
                          <span className="font-semibold text-[#111111] uppercase tracking-[0.04em]">
                            {getCategoryDisplayLabel(item.category, effectiveCategories)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{item.date}</span>
                          {item.status === 'draft' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-700 font-medium">ซ่อนอยู่ (ร่าง)</span>
                            </>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenEditArticle(item)}
                          className="mt-1.5 text-left w-full cursor-pointer"
                        >
                          <h2 className="text-lg font-bold text-[#111111] group-hover:text-[#7C3AED] transition-colors leading-[1.4]">
                            <SequentialUnderlineText text={item.title} />
                          </h2>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* ====================================================================
                REAL WEBSITE MENU VIEW: ALL THINGS DICE
               ==================================================================== */}
            {activeTab === 'live' && livePageView === 'all_things' && (
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-neutral-200 pb-6">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500">
                      PRIZE FOR DICE · SPECIAL SERIES
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111]">
                      {settingsDraft.allThingsHeading || 'ALL THINGS DICE'}
                    </h1>
                    <p className="text-xs sm:text-sm text-neutral-500">
                      เลือกดูตามหมวดหมู่หรือกดจัดการหมวดหมู่เพื่อเพิ่ม/เปลี่ยนชื่อ/ลบหมวดหมู่ใน ALL THINGS DICE ได้ทันที
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('categories')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-black/[0.1] hover:border-[#7C3AED] text-xs font-medium hover:text-[#7C3AED] cursor-pointer whitespace-nowrap"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                      <span>เพิ่ม/เปลี่ยนชื่อ/ลบหมวดหมู่</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleOpenNewArticle(
                          liveAllThingsPageTab === 'ALL'
                            ? allThingsCategoryItems[0]?.id || 'HOW TO'
                            : liveAllThingsPageTab
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>เพิ่มบทความใหม่</span>
                    </button>
                  </div>
                </div>

                {renderSectionControlBar(
                  `${settingsDraft.allThingsHeading} (${liveSections.allThingsPageItems.length} บทความ)`,
                  settingsDraft.showAllThingsSection,
                  () =>
                    persistSettings(
                      { ...settingsDraft, showAllThingsSection: !settingsDraft.showAllThingsSection },
                      `${!settingsDraft.showAllThingsSection ? 'เปิด' : 'ซ่อน'}หมวด ALL THINGS DICE`
                    ),
                  liveAllThingsPageTab === 'ALL'
                    ? allThingsCategoryItems[0]?.id || 'HOW TO'
                    : liveAllThingsPageTab,
                  'เพิ่มบทความในหมวดนี้'
                )}

                {/* Dynamic Category Tabs matching AllThingsDicePage */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLiveAllThingsPageTab('ALL')}
                    className={`px-4 py-2 rounded-[10px] text-xs uppercase font-semibold transition-colors cursor-pointer ${
                      liveAllThingsPageTab === 'ALL'
                        ? 'bg-[#111111] text-white'
                        : 'bg-neutral-100 text-neutral-600 hover:text-[#111111]'
                    }`}
                  >
                    ทั้งหมด
                  </button>
                  {allThingsCategoryItems.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setLiveAllThingsPageTab(cat.id)}
                      className={`px-4 py-2 rounded-[10px] text-xs uppercase font-semibold transition-colors cursor-pointer ${
                        liveAllThingsPageTab === cat.id
                          ? 'bg-[#111111] text-white'
                          : 'bg-neutral-100 text-neutral-600 hover:text-[#111111]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {liveSections.allThingsPageItems.length === 0 ? (
                  <div className="py-16 text-center space-y-4 border border-dashed border-neutral-200 rounded-[24px]">
                    <p className="text-sm text-neutral-600">ยังไม่มีบทความในหมวดหมู่นี้</p>
                    <button
                      type="button"
                      onClick={() =>
                        handleOpenNewArticle(
                          liveAllThingsPageTab === 'ALL'
                            ? allThingsCategoryItems[0]?.id || 'HOW TO'
                            : liveAllThingsPageTab
                        )
                      }
                      className="px-4 py-2 rounded-[10px] bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold cursor-pointer"
                    >
                      เขียนบทความแรกในหมวดนี้
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
                    {liveSections.allThingsPageItems.map((item) => (
                      <article key={item.id} className="group flex flex-col justify-between">
                        <div>
                          <div className="relative aspect-[4/3.1] w-full rounded-[24px] overflow-hidden isolate bg-neutral-100">
                            <button
                              type="button"
                              onClick={() => handleOpenEditArticle(item)}
                              className="w-full h-full block cursor-pointer"
                            >
                              <EditorialArtwork
                                image={item.image}
                                alt={item.title}
                                className="transition-transform duration-[1400ms] ease-out group-hover:scale-[1.05]"
                              />
                            </button>
                            {item.status === 'draft' && (
                              <div aria-hidden="true" className="absolute inset-0 bg-black/35 pointer-events-none" />
                            )}
                            <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
                              {renderQuickCardActions(item)}
                              <button
                                type="button"
                                onClick={() => handleCopyArticleLink(item.id)}
                                title={getArticleShareUrl(item.id)}
                                className="w-7 h-7 rounded-[9px] bg-white/95 text-neutral-700 hover:text-[#7C3AED] inline-flex items-center justify-center shadow-md cursor-pointer"
                              >
                                {copiedId === item.id ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500">
                            <span className="font-semibold text-[#111111] uppercase tracking-[0.04em]">
                              {getCategoryDisplayLabel(item.category, effectiveCategories)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{item.date}</span>
                            {item.status === 'draft' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-amber-700 font-medium">ซ่อนอยู่ (ร่าง)</span>
                              </>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleOpenEditArticle(item)}
                            className="mt-1.5 text-left w-full cursor-pointer"
                          >
                            <h2 className="text-lg font-bold text-[#111111] group-hover:text-[#7C3AED] transition-colors leading-[1.4]">
                              <SequentialUnderlineText text={item.title} />
                            </h2>
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ====================================================================
                TAB 2: ALL ARTICLES EDITORIAL GALLERY
               ==================================================================== */}
            {activeTab === 'articles' && (
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-7">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-200 pb-6">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500">
                      PRIZE FOR DICE · ARCHIVE
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111]">
                      คลังบทความทั้งหมด
                    </h1>
                    <p className="text-xs sm:text-sm text-neutral-500">
                      ทั้งหมด <span className="font-semibold text-[#111111] tabular-nums">{counts.total}</span> บทความ
                      <span className="mx-2 text-neutral-300" aria-hidden="true">·</span>
                      เผยแพร่แล้ว <span className="font-semibold text-[#7C3AED] tabular-nums">{counts.published}</span>
                      <span className="mx-2 text-neutral-300" aria-hidden="true">·</span>
                      ซ่อนอยู่ (ร่าง) <span className="font-semibold text-neutral-700 tabular-nums">{counts.draft}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleOpenNewArticle(categoryFilter === 'ALL' ? 'THE LATEST' : categoryFilter)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>เพิ่มเนื้อหาใหม่</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSeedDefaults}
                      disabled={seeding}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] border border-black/[0.1] bg-white hover:border-[#7C3AED] text-xs font-medium text-[#111111] hover:text-[#7C3AED] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      <Database className="w-3.5 h-3.5" />
                      <span>{seeding ? 'กำลังนำเข้า...' : 'นำเข้าบทความตั้งต้น'}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        ref={adminSearchInputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="ค้นหาชื่อบทความ, ผู้เขียน, หรือหมวดหมู่..."
                        className="w-full pl-10 pr-4 py-2.5 rounded-[12px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs sm:text-sm text-[#111111] focus:outline-none focus:border-[#7C3AED]"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      {(['ALL', 'published', 'draft'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setStatusFilter(status)}
                          className={`px-3.5 py-2 rounded-[10px] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            statusFilter === status
                              ? 'bg-[#111111] text-white'
                              : 'bg-[#FAFAFA] text-neutral-600 hover:text-[#111111] border border-black/[0.06]'
                          }`}
                        >
                          {status === 'ALL' ? 'ทุกสถานะ' : status === 'published' ? 'เผยแพร่แล้ว' : 'ซ่อนอยู่ (ร่าง)'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Dynamic Category Underline Filter */}
                  <div className="flex items-center gap-5 overflow-x-auto no-scrollbar border-b border-neutral-200/80 pb-0.5">
                    <button
                      type="button"
                      onClick={() => setCategoryFilter('ALL')}
                      className={`pb-2.5 text-xs uppercase tracking-[0.06em] whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                        categoryFilter === 'ALL'
                          ? 'border-[#111111] text-[#111111] font-semibold'
                          : 'border-transparent text-neutral-500 hover:text-[#7C3AED] font-medium'
                      }`}
                    >
                      ทั้งหมด
                    </button>
                    {effectiveCategories.map((cat) => {
                      const active = categoryFilter === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setCategoryFilter(cat.id)}
                          className={`pb-2.5 text-xs uppercase tracking-[0.06em] whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                            active
                              ? 'border-[#111111] text-[#111111] font-semibold'
                              : 'border-transparent text-neutral-500 hover:text-[#7C3AED] font-medium'
                          }`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {loadingArticles ? (
                  <div className="py-16 text-center text-sm text-neutral-500">
                    กำลังโหลดคลังบทความ...
                  </div>
                ) : filteredArticles.length === 0 ? (
                  <div className="py-16 text-center space-y-4 border border-dashed border-neutral-200 rounded-[24px]">
                    <p className="text-sm text-neutral-600">ไม่พบบทความที่ตรงกับเงื่อนไขการค้นหา</p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setCategoryFilter('ALL');
                        setStatusFilter('ALL');
                      }}
                      className="px-4 py-2 rounded-[10px] border border-black/[0.1] text-xs font-medium text-[#111111] hover:border-[#7C3AED] cursor-pointer"
                    >
                      ล้างตัวกรองทั้งหมด
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
                    {filteredArticles.map((item) => (
                      <article key={item.id} className="group flex flex-col justify-between">
                        <div>
                          <button
                            type="button"
                            onClick={() => handleOpenEditArticle(item)}
                            className="relative block w-full aspect-[4/3.1] rounded-[24px] overflow-hidden isolate bg-neutral-100 text-left cursor-pointer"
                          >
                            <EditorialArtwork
                              image={item.image}
                              alt={item.title}
                              className="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                            />
                            {item.status === 'draft' && (
                              <div aria-hidden="true" className="absolute inset-0 bg-black/35" />
                            )}
                          </button>

                          <div className="mt-3.5 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500">
                            <span className="font-semibold text-[#111111] uppercase tracking-[0.04em]">
                              {getCategoryDisplayLabel(item.category, effectiveCategories)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{item.date}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                item.status === 'published'
                                  ? 'text-[#7C3AED] font-medium'
                                  : 'text-amber-700 font-medium'
                              }
                            >
                              {item.status === 'published' ? 'เผยแพร่แล้ว' : 'ซ่อนอยู่ (ร่าง)'}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleOpenEditArticle(item)}
                            className="mt-2 block text-left w-full cursor-pointer"
                          >
                            <h2 className="text-[17px] font-bold text-[#111111] group-hover:text-[#7C3AED] transition-colors leading-[1.42] line-clamp-2">
                              <SequentialUnderlineText text={item.title} />
                            </h2>
                          </button>
                          <div className="mt-2.5 flex items-center gap-1.5 text-[10px]">
                            {(['en', 'zh', 'ja', 'ko'] as const).map((code) => {
                              const hasLang = Boolean(
                                item.translations?.[code]?.title?.trim()
                              );
                              return (
                                <span
                                  key={code}
                                  className={`px-1.5 py-0.5 rounded uppercase font-semibold ${
                                    hasLang
                                      ? 'bg-[#7C3AED]/10 text-[#7C3AED]'
                                      : 'bg-neutral-100 text-neutral-400'
                                  }`}
                                >
                                  {code}
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEditArticle(item)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>แก้ไข</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleStatus(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[9px] border border-black/[0.08] hover:border-[#111111] text-[11px] font-medium text-neutral-700 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              {item.status === 'published' ? (
                                <>
                                  <EyeOff className="w-3 h-3" />
                                  <span>ซ่อนเนื้อหา</span>
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3 h-3 text-amber-600" />
                                  <span>เผยแพร่</span>
                                </>
                              )}
                            </button>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={Boolean(translatingArticleId)}
                              onClick={() => handleAutoTranslateArticle(item)}
                              aria-label="แปลบทความอัตโนมัติ 4 ภาษา"
                              title="แปลบทความอัตโนมัติ (EN · ZH · JA · KO) และบันทึกทันที"
                              className="w-8 h-8 rounded-[9px] border border-black/[0.08] hover:border-[#7C3AED] text-neutral-600 hover:text-[#7C3AED] inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {translatingArticleId === item.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7C3AED]" />
                              ) : (
                                <Languages className="w-3.5 h-3.5" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleCopyArticleLink(item.id)}
                              aria-label="คัดลอกลิงก์แชร์"
                              title={getArticleShareUrl(item.id)}
                              className="w-8 h-8 rounded-[9px] border border-black/[0.08] hover:border-[#7C3AED] text-neutral-600 hover:text-[#7C3AED] inline-flex items-center justify-center transition-colors cursor-pointer"
                            >
                              {copiedId === item.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => onPreviewArticle(item)}
                              aria-label="ดูหน้าอ่านจริง"
                              title="เปิดหน้าอ่านบทความจริง"
                              className="w-8 h-8 rounded-[9px] border border-black/[0.08] hover:border-[#7C3AED] text-neutral-600 hover:text-[#7C3AED] inline-flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteArticle(item)}
                              aria-label="ลบเนื้อหา"
                              title="ลบเนื้อหา"
                              className="w-8 h-8 rounded-[9px] border border-black/[0.08] hover:border-red-300 text-neutral-500 hover:text-red-600 inline-flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ====================================================================
                TAB 3: CATEGORY MANAGEMENT (Balanced 12-Col Studio Split)
               ==================================================================== */}
            {activeTab === 'categories' && (
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
                <div className="space-y-1.5 border-b border-neutral-200 pb-6">
                  <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500">
                    CATEGORIES STUDIO
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111]">
                    จัดการหมวดหมู่บทความ
                  </h1>
                  <p className="text-xs sm:text-sm text-neutral-500">
                    เปลี่ยนชื่อหมวดหมู่ เพิ่มหมวดหมู่ใหม่ หรือลบหมวดหมู่ได้ทันที — อัปเดตทั้งหน้าแรก ตัวกรอง และห้องเขียนบทความอัตโนมัติ
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                  {/* Left: Add New Category Form */}
                  <form
                    onSubmit={handleAddCategory}
                    className="lg:col-span-4 bg-white border border-black/[0.08] rounded-[24px] p-6 space-y-4 lg:sticky lg:top-6"
                  >
                    <div>
                      <h2 className="text-base font-bold text-[#111111]">เพิ่มหมวดหมู่ใหม่</h2>
                      <p className="text-xs text-neutral-500 mt-1">
                        กำหนดชื่อและตำแหน่งแสดงผลบนหน้าเว็บไซต์หลัก
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-neutral-700">
                          ชื่อหมวดหมู่ใหม่
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={newCategoryName}
                          onChange={(e) => setNewCategoryName(e.target.value)}
                          placeholder="เช่น DICE CONCERT, BEHIND THE SCENE"
                          className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs sm:text-sm focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-neutral-700">
                          ตำแหน่งแสดงบนเว็บไซต์
                        </label>
                        <select
                          value={newCategoryPlacement}
                          onChange={(e) =>
                            setNewCategoryPlacement(e.target.value as CategoryPlacement)
                          }
                          aria-label="ตำแหน่งที่แสดงบนหน้าเว็บ"
                          className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs sm:text-sm focus:outline-none focus:border-[#7C3AED]"
                        >
                          {PLACEMENT_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={savingCategories}
                      className="w-full py-2.5 px-4 rounded-[12px] bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>เพิ่มหมวดหมู่</span>
                    </button>
                  </form>

                  {/* Right: Existing Categories List */}
                  <div className="lg:col-span-8 bg-white border border-black/[0.08] rounded-[24px] divide-y divide-neutral-100 overflow-hidden">
                    <div className="px-6 py-3.5 bg-[#FAFAFA] text-[11px] font-semibold uppercase tracking-[0.1em] text-neutral-500 flex items-center justify-between">
                      <span>หมวดหมู่ทั้งหมด ({effectiveCategories.length})</span>
                      <span className="hidden sm:inline">แก้ไขชื่อ / ย้ายตำแหน่ง / เขียนบทความ</span>
                    </div>
                    {effectiveCategories.map((cat) => (
                      <CategoryRowEditor
                        key={cat.id}
                        category={cat}
                        saving={savingCategories}
                        canDelete={effectiveCategories.length > 1}
                        onSave={(patch) => handleUpdateCategoryItem(cat.id, patch)}
                        onDelete={() => handleDeleteCategory(cat)}
                        onAddArticleHere={() => handleOpenNewArticle(cat.id)}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ====================================================================
                TAB 4: AUDIT LOG & EDIT HISTORY + ONE-CLICK RESTORE
               ==================================================================== */}
            {activeTab === 'logs' && (
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-7">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-200 pb-6">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500">
                      AUDIT LOG &amp; RESTORE
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111]">
                      ประวัติการแก้ไข (LOG) &amp; กู้คืนข้อมูล
                    </h1>
                    <p className="text-xs sm:text-sm text-neutral-500">
                      บันทึกทุกการเพิ่ม แก้ไข ลบ และเปลี่ยนหมวดหมู่ — สามารถกดกู้คืนกลับไปยังสภาพก่อนหน้าได้ทันที
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={refreshLogs}
                    disabled={loadingLogs}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] border border-black/[0.1] bg-white hover:border-[#7C3AED] text-xs font-medium text-[#111111] hover:text-[#7C3AED] cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
                    <span>รีเฟรชประวัติ</span>
                  </button>
                </div>

                {/* Action Filters */}
                <div className="flex flex-wrap items-center gap-2">
                  {(['ALL', 'create', 'update', 'delete', 'restore'] as const).map((act) => (
                    <button
                      key={act}
                      type="button"
                      onClick={() => setLogActionFilter(act)}
                      className={`px-3.5 py-2 rounded-[10px] text-xs font-medium transition-colors cursor-pointer ${
                        logActionFilter === act
                          ? 'bg-[#111111] text-white'
                          : 'bg-[#FAFAFA] text-neutral-600 hover:text-[#111111] border border-black/[0.06]'
                      }`}
                    >
                      {act === 'ALL' ? 'ทั้งหมด' : ACTION_LABEL[act]}
                    </button>
                  ))}
                </div>

                <div className="bg-white border border-black/[0.08] rounded-[24px] divide-y divide-neutral-100 overflow-hidden">
                  {loadingLogs ? (
                    <div className="p-12 text-center text-xs text-neutral-500">
                      กำลังโหลดประวัติการแก้ไข...
                    </div>
                  ) : filteredLogs.length === 0 ? (
                    <div className="p-14 text-center space-y-2">
                      <History className="w-7 h-7 text-neutral-300 mx-auto" />
                      <p className="text-sm font-medium text-neutral-700">
                        ยังไม่มีประวัติการแก้ไขในหมวดนี้
                      </p>
                      <p className="text-xs text-neutral-500">
                        เมื่อมีการเพิ่ม แก้ไข ลบ หรือจัดการหมวดหมู่ ระบบจะบันทึกสแนปช็อตไว้ที่นี่เพื่อให้กู้คืนได้ทุกเมื่อ
                      </p>
                    </div>
                  ) : (
                    filteredLogs.map((log) => {
                      const canRestore = Boolean(
                        log.beforeSnapshot ||
                          (log.action === 'create' && log.targetType === 'article') ||
                          log.afterSnapshot
                      );
                      return (
                        <div
                          key={log.id}
                          className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAFAFA]/70 transition-colors"
                        >
                          <div className="space-y-1.5 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span
                                className={`font-semibold ${
                                  log.action === 'delete'
                                    ? 'text-red-600'
                                    : log.action === 'restore'
                                      ? 'text-emerald-700'
                                      : log.action === 'create'
                                        ? 'text-[#7C3AED]'
                                        : 'text-[#111111]'
                                }`}
                              >
                                {ACTION_LABEL[log.action]}
                              </span>
                              <span aria-hidden="true" className="text-neutral-300">·</span>
                              <span className="text-neutral-500 tabular-nums">
                                {formatThaiDateTime(log.createdAtMs)}
                              </span>
                              <span aria-hidden="true" className="text-neutral-300">·</span>
                              <span className="text-neutral-600 truncate">
                                โดย {log.actorName || log.actorEmail}
                              </span>
                            </div>

                            <div className="text-sm sm:text-[15px] font-semibold text-[#111111]">
                              {log.summary}
                            </div>
                          </div>

                          {canRestore && (
                            <button
                              type="button"
                              disabled={restoringLogId === log.id}
                              onClick={() => handleRestoreLog(log)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] border border-black/[0.12] bg-white hover:bg-[#111111] hover:text-white hover:border-[#111111] text-xs font-semibold text-[#111111] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>
                                {restoringLogId === log.id
                                  ? 'กำลังกู้คืน...'
                                  : log.action === 'delete'
                                    ? 'กู้คืนที่ลบไป'
                                    : log.action === 'create'
                                      ? 'ย้อนกลับการเพิ่ม'
                                      : 'กู้คืนเวอร์ชันก่อนหน้า'}
                              </span>
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* ====================================================================
                TAB 5: SITE BRANDING, BANNER, QUOTE & TEAM ROLES (12-Col Balance)
               ==================================================================== */}
            {activeTab === 'settings' && (
              <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
                <div className="space-y-1.5 border-b border-neutral-200 pb-6">
                  <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-500">
                    SITE &amp; TEAM STUDIO
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111111]">
                    ตั้งค่าหน้าเว็บไซต์ &amp; ทีมงาน
                  </h1>
                  <p className="text-xs sm:text-sm text-neutral-500">
                    ปรับแต่งข้อความเมนู โควต แบนเนอร์ท้ายเว็บ และจัดการสิทธิ์ผู้ดูแลระบบ — ทุกการบันทึกเก็บลง LOG อัตโนมัติ
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                  {/* Left: Website Settings Form */}
                  <form
                    onSubmit={handleSaveSettingsForm}
                    className="lg:col-span-7 bg-white border border-black/[0.08] rounded-[24px] p-6 sm:p-8 space-y-6"
                  >
                    <div>
                      <h2 className="text-base font-bold text-[#111111]">
                        แบรนด์ ข้อความ และโซเชียลมีเดีย
                      </h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-neutral-700">ชื่อเมนูข่าวล่าสุด</label>
                        <input
                          type="text"
                          maxLength={40}
                          value={settingsDraft.navStoryLabel}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, navStoryLabel: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs sm:text-sm focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-neutral-700">ข้อความแถวบน Marquee</label>
                        <input
                          type="text"
                          maxLength={60}
                          value={settingsDraft.marqueeTopText}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, marqueeTopText: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs sm:text-sm focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-neutral-700">ลิงก์ X (Twitter)</label>
                        <input
                          type="url"
                          maxLength={300}
                          value={settingsDraft.socialXUrl}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, socialXUrl: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs sm:text-sm focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-neutral-700">ลิงก์ Instagram</label>
                        <input
                          type="url"
                          maxLength={300}
                          value={settingsDraft.socialInstagramUrl}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              socialInstagramUrl: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs sm:text-sm focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 pt-4 border-t border-neutral-100">
                      <label className="block text-xs font-semibold text-neutral-700">โควตคำคม (Manifesto Quote)</label>
                      <textarea
                        rows={2}
                        maxLength={240}
                        value={settingsDraft.manifestoQuote}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, manifestoQuote: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-sm focus:outline-none focus:border-[#7C3AED]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-neutral-100">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-neutral-700">แบนเนอร์ — เว็บไซต์ (Kicker)</label>
                        <input
                          type="text"
                          maxLength={80}
                          value={settingsDraft.bannerKicker}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, bannerKicker: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-[10px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-neutral-700">แบนเนอร์ — บรรทัดที่ 1</label>
                        <input
                          type="text"
                          maxLength={60}
                          value={settingsDraft.bannerLineOne}
                          onChange={(e) =>
                            setSettingsDraft({ ...settingsDraft, bannerLineOne: e.target.value })
                          }
                          className="w-full px-3.5 py-2 rounded-[10px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs font-bold focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-neutral-700">แบนเนอร์ — บรรทัดที่ 2</label>
                        <input
                          type="text"
                          maxLength={60}
                          value={settingsDraft.bannerLineTwoPrefix}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              bannerLineTwoPrefix: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-[10px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs font-bold focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-neutral-700">แบนเนอร์ — คำเน้นสีม่วง</label>
                        <input
                          type="text"
                          maxLength={30}
                          value={settingsDraft.bannerLineTwoAccent}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              bannerLineTwoAccent: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-[10px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs font-bold text-[#7C3AED] focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-neutral-700">เครดิตรูปภาพเริ่มต้น</label>
                        <input
                          type="text"
                          maxLength={60}
                          value={settingsDraft.defaultPhotoCredit}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              defaultPhotoCredit: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-[10px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-neutral-700">ลิขสิทธิ์ท้ายเว็บ (Footer)</label>
                        <input
                          type="text"
                          maxLength={140}
                          value={settingsDraft.footerCopyright}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              footerCopyright: e.target.value,
                            })
                          }
                          className="w-full px-3.5 py-2 rounded-[10px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>
                    </div>

                    <div className="pt-4 border-t border-neutral-100 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setSettingsDraft(DEFAULT_SITE_SETTINGS)}
                        className="px-4 py-2 rounded-[10px] border border-black/[0.1] hover:border-[#111111] text-xs font-medium cursor-pointer inline-flex items-center gap-1.5 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>คืนค่าเริ่มต้น</span>
                      </button>
                      <button
                        type="submit"
                        disabled={savingSettings}
                        className="px-6 py-2.5 rounded-[10px] bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Save className="w-4 h-4" />
                        <span>{savingSettings ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}</span>
                      </button>
                    </div>
                  </form>

                  {/* Right: Live Quote & Banner Preview + Team Admin Roles */}
                  <div className="lg:col-span-5 space-y-6">
                    {/* Live Preview of Quote & Banner */}
                    <div className="p-6 rounded-[24px] bg-[#FAFAFA] border border-black/[0.07] text-center space-y-3">
                      <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
                        ตัวอย่างโควตและแบนเนอร์ท้ายเว็บ
                      </div>
                      <p className="text-base font-bold text-[#111111] whitespace-pre-line">
                        {settingsDraft.manifestoQuote}
                      </p>
                      <div className="pt-2 border-t border-neutral-200/70 space-y-0.5">
                        <div className="text-[10px] font-semibold tracking-widest text-neutral-500 uppercase">
                          {settingsDraft.bannerKicker}
                        </div>
                        <div className="text-xl font-black text-[#111111]">
                          {settingsDraft.bannerLineOne}
                        </div>
                        <div className="text-lg font-extrabold text-[#111111]">
                          {settingsDraft.bannerLineTwoPrefix}{' '}
                          <span className="text-[#7C3AED]">{settingsDraft.bannerLineTwoAccent}</span>
                        </div>
                      </div>
                    </div>

                    {/* Team Admin Roles */}
                    <div className="bg-white border border-black/[0.08] rounded-[24px] p-6 space-y-5">
                      <div>
                        <h2 className="text-base font-bold text-[#111111]">จัดการทีมงานและยศแอดมิน (blog_admins)</h2>
                        <p className="text-xs text-neutral-500 mt-1 truncate">
                          บัญชีของคุณ: {user.email} ({user.role})
                        </p>
                      </div>

                      <form onSubmit={handleCreateAdminAccount} className="space-y-3">
                        <input
                          type="email"
                          required
                          value={newAdminEmail}
                          onChange={(e) => setNewAdminEmail(e.target.value)}
                          placeholder="อีเมลทีมงาน (admin@prizefordice.com)"
                          className="w-full px-3.5 py-2.5 rounded-[11px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs focus:outline-none focus:border-[#7C3AED]"
                        />
                        <input
                          type="password"
                          required
                          minLength={8}
                          value={newAdminPassword}
                          onChange={(e) => setNewAdminPassword(e.target.value)}
                          placeholder="รหัสผ่าน (อย่างน้อย 8 ตัวอักษร)"
                          className="w-full px-3.5 py-2.5 rounded-[11px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs focus:outline-none focus:border-[#7C3AED]"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            value={newAdminName}
                            onChange={(e) => setNewAdminName(e.target.value)}
                            placeholder="ชื่อเรียก"
                            className="w-full px-3.5 py-2.5 rounded-[11px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs focus:outline-none focus:border-[#7C3AED]"
                          />
                          <select
                            value={newAdminRole}
                            onChange={(e) =>
                              setNewAdminRole(e.target.value === 'editor' ? 'editor' : 'admin')
                            }
                            className="w-full px-3.5 py-2.5 rounded-[11px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs focus:outline-none focus:border-[#7C3AED]"
                          >
                            <option value="admin">ยศ: admin</option>
                            <option value="editor">ยศ: editor</option>
                          </select>
                        </div>
                        <button
                          type="submit"
                          disabled={savingAdminRole}
                          className="w-full py-2.5 px-4 rounded-[11px] bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>{savingAdminRole ? 'กำลังสร้างบัญชี...' : 'เพิ่มบัญชีทีมงาน'}</span>
                        </button>
                      </form>

                      <div className="border-t border-neutral-100 divide-y divide-neutral-100">
                        {loadingAdmins ? (
                          <div className="py-5 text-xs text-neutral-500 text-center">กำลังโหลด...</div>
                        ) : (
                          adminProfiles.map((profile) => {
                            const isPrimary =
                              profile.email === ADMIN_BOOTSTRAP_EMAIL || profile.uid === user.uid;
                            const activeFlag = profile.isActive !== false;
                            return (
                              <div
                                key={profile.uid}
                                className="py-3.5 flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <div className="text-sm font-semibold text-[#111111] truncate flex items-center gap-2">
                                    <span>{profile.displayName || profile.email}</span>
                                    <span className="px-1.5 py-0.5 rounded bg-neutral-100 text-[10px] font-mono text-neutral-600">
                                      {profile.role || 'admin'}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-neutral-500 truncate">
                                    {profile.email}
                                  </div>
                                  {!activeFlag && (
                                    <div className="text-[10px] text-amber-700 font-medium">
                                      ระงับสิทธิ์ชั่วคราว
                                    </div>
                                  )}
                                </div>
                                {isPrimary ? (
                                  <span className="text-xs font-medium text-[#7C3AED] shrink-0">แอดมินหลัก</span>
                                ) : (
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      disabled={savingAdminRole}
                                      onClick={() => handleToggleAdminActive(profile.uid, !activeFlag)}
                                      className="px-2.5 py-1.5 rounded-[9px] border border-black/[0.08] hover:border-[#7C3AED] text-xs font-medium text-neutral-700 cursor-pointer"
                                    >
                                      {activeFlag ? 'ระงับ' : 'เปิดใช้'}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={savingAdminRole}
                                      onClick={() => handleRevokeAdminRole(profile.uid)}
                                      className="px-3 py-1.5 rounded-[9px] border border-red-200 hover:bg-red-50 text-xs font-medium text-red-600 cursor-pointer"
                                    >
                                      ลบบัญชี
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* PocketBase Storage Optimization & Backup / Sync Guide */}
                    <div className="bg-[#FAF8FF] border border-purple-200/70 rounded-[24px] p-6 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-sm font-bold text-[#111111]">
                          <HardDrive className="w-4 h-4 text-[#7C3AED]" />
                          <span>พื้นที่จัดเก็บ PocketBase &amp; สำรอง/ซิงก์ข้อมูล</span>
                        </div>
                        <span className="text-[11px] font-mono text-[#7C3AED] font-semibold">
                          {mediaAssets.length} ไฟล์
                        </span>
                      </div>
                      <div className="text-xs text-neutral-700 space-y-1.5">
                        <div>
                          พื้นที่รูปภาพที่อัปโหลดรวม:{' '}
                          <span className="font-semibold text-[#111111]">
                            {(
                              mediaAssets.reduce((sum, a) => sum + (a.sizeBytes || 0), 0) /
                              (1024 * 1024)
                            ).toFixed(2)}{' '}
                            MB
                          </span>{' '}
                          (เป้าหมายบีบอัด WebP ~100–250 KB/รูป, พื้นที่โฮสต์รวม 20 GB)
                        </div>
                        <p className="text-[11px] text-neutral-500 leading-relaxed">
                          ระบบตรวจสอบชื่อแฮชซ้ำอัตโนมัติ (SHA-256) และป้องกันการลบรูปที่ยังถูกอ้างอิงในบทความ สามารถสำรองฐานข้อมูล + ไฟล์ทั้งหมดได้ที่{' '}
                          <span className="font-mono text-[#111111]">/_/ → Settings → Backups</span>
                        </p>
                      </div>

                      <div className="pt-3 border-t border-purple-200/60 space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={handleExportBackupJson}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-white border border-purple-200 hover:border-[#7C3AED] text-xs font-semibold text-[#111111] transition-colors cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5 text-[#7C3AED]" />
                            <span>ส่งออกข้อมูล (JSON)</span>
                          </button>

                          <input
                            ref={backupFileInputRef}
                            type="file"
                            accept="application/json,.json"
                            className="hidden"
                            onChange={(e) => void handleImportBackupJson(e.target.files?.[0])}
                          />
                          <button
                            type="button"
                            disabled={backupBusy}
                            onClick={() => backupFileInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#111111] hover:bg-[#7C3AED] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>{backupBusy ? 'กำลังนำเข้า...' : 'นำเข้าข้อมูล (JSON)'}</span>
                          </button>
                        </div>
                        <p className="text-[11px] text-neutral-500 leading-relaxed">
                          หมายเหตุการซิงก์: หน้าเว็บจริง (<span className="font-mono">blog.prizefordice.com</span>) กับหน้าพรีวิว Google AI Studio (<span className="font-mono">*.run.app</span>) แยกโดเมนกัน และ Hostinger มีระบบป้องกัน <span className="font-mono">hcdn</span> บล็อกการเชื่อมต่อข้ามโดเมน หากต้องการซิงก์อัตโนมัติต้องตั้งค่า <span className="font-mono">VITE_POCKETBASE_URL</span> และเปิดยกเว้น CORS/hcdn บน <span className="font-mono">/api/*</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
};

/* =========================================================================
 * Subcomponent: Inline Category Row Editor (Rename / Placement / Delete)
 * ========================================================================= */
const CategoryRowEditor: React.FC<{
  category: SiteCategoryItem;
  saving: boolean;
  canDelete: boolean;
  onSave: (patch: Partial<SiteCategoryItem>) => Promise<void>;
  onDelete: () => Promise<void>;
  onAddArticleHere: () => void;
}> = ({ category, saving, canDelete, onSave, onDelete, onAddArticleHere }) => {
  const [labelInput, setLabelInput] = useState(category.label);
  const [placementInput, setPlacementInput] = useState<CategoryPlacement>(category.placement);

  useEffect(() => {
    setLabelInput(category.label);
    setPlacementInput(category.placement);
  }, [category]);

  const dirty =
    labelInput.trim() !== category.label || placementInput !== category.placement;

  return (
    <div className="p-4 sm:px-6 flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
        <div className="sm:col-span-6">
          <input
            type="text"
            maxLength={80}
            value={labelInput}
            onChange={(e) => setLabelInput(e.target.value)}
            aria-label={`เปลี่ยนชื่อหมวดหมู่ ${category.label}`}
            className="w-full px-3.5 py-2 rounded-[10px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs sm:text-sm font-semibold text-[#111111] focus:outline-none focus:border-[#7C3AED]"
          />
        </div>
        <div className="sm:col-span-6">
          <select
            value={placementInput}
            onChange={(e) => setPlacementInput(e.target.value as CategoryPlacement)}
            aria-label={`ตำแหน่งแสดงของ ${category.label}`}
            className="w-full px-3.5 py-2 rounded-[10px] bg-[#FAFAFA] focus:bg-white border border-black/[0.08] text-xs text-neutral-700 focus:outline-none focus:border-[#7C3AED]"
          >
            {PLACEMENT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {dirty && (
          <button
            type="button"
            disabled={saving || !labelInput.trim()}
            onClick={() =>
              onSave({
                label: labelInput.trim(),
                placement: placementInput,
              })
            }
            className="px-3.5 py-2 rounded-[10px] bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>บันทึกชื่อ</span>
          </button>
        )}

        <button
          type="button"
          onClick={onAddArticleHere}
          className="px-3 py-2 rounded-[10px] border border-black/[0.08] hover:border-[#111111] text-xs font-medium text-[#111111] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>เขียนในหมวดนี้</span>
        </button>

        {canDelete && (
          <button
            type="button"
            disabled={saving}
            onClick={onDelete}
            aria-label={`ลบหมวดหมู่ ${category.label}`}
            className="w-9 h-9 rounded-[10px] border border-black/[0.08] hover:border-red-300 text-neutral-500 hover:text-red-600 inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
