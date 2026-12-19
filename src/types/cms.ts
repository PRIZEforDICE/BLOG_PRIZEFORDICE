import { EditorialEntry } from '../data/candycloverData';

export const ADMIN_BOOTSTRAP_EMAIL = 'privatekaweesak@gmail.com';
export const SHARE_BASE_URL = 'https://www.blog.prizefordice.com';

export function getArticleShareUrl(articleId: string): string {
  const cleanId = encodeURIComponent((articleId || '').trim());
  return cleanId ? `${SHARE_BASE_URL}/${cleanId}` : SHARE_BASE_URL;
}

export const EDITORIAL_CATEGORIES = [
  'THE LATEST',
  'LYRICS',
  'THE STORY',
  'THE CRITIC',
  'THE INTERVIEW',
  'HOW TO',
  'DICE ANNIVERSARY',
  'IN T-POP SCENE',
  'THE LETTER',
  'สุนทรพจน์ DICE',
] as const;

export type EditorialCategory = string;

export type CategoryPlacement =
  | 'latest'
  | 'lyrics'
  | 'story'
  | 'critic'
  | 'all_things'
  | 'general';

export interface SiteCategoryItem {
  id: string;
  label: string;
  placement: CategoryPlacement;
}

export const DEFAULT_CATEGORIES: SiteCategoryItem[] = [
  { id: 'THE LATEST', label: 'THE LATEST', placement: 'latest' },
  { id: 'LYRICS', label: 'LYRICS', placement: 'lyrics' },
  { id: 'THE STORY', label: 'THE STORY', placement: 'story' },
  { id: 'THE CRITIC', label: 'THE CRITIC', placement: 'critic' },
  { id: 'THE INTERVIEW', label: 'THE INTERVIEW', placement: 'critic' },
  { id: 'DICE ANNIVERSARY', label: 'DICE ANNIVERSARY', placement: 'all_things' },
  { id: 'HOW TO', label: 'HOW TO', placement: 'all_things' },
  { id: 'IN T-POP SCENE', label: 'IN T-POP SCENE', placement: 'all_things' },
  { id: 'THE LETTER', label: 'THE LETTER', placement: 'all_things' },
  { id: 'สุนทรพจน์ DICE', label: 'สุนทรพจน์ DICE', placement: 'general' },
];

export function normalizeEditorialCategory(category: string): string {
  const trimmed = (category || '').trim();
  if (!trimmed) return 'THE LATEST';
  if (trimmed === 'BTS ANNIVERSARY') return 'DICE ANNIVERSARY';
  if (trimmed === 'IN K-POP SCENE') return 'IN T-POP SCENE';
  if (trimmed === 'สุนทรพจน์ BTS') return 'สุนทรพจน์ DICE';
  return trimmed.slice(0, 80);
}

export function getEffectiveCategories(categories?: SiteCategoryItem[]): SiteCategoryItem[] {
  if (!Array.isArray(categories) || categories.length === 0) {
    return DEFAULT_CATEGORIES;
  }
  return categories;
}

export function getCategoryDisplayLabel(
  categoryId: string,
  categories?: SiteCategoryItem[]
): string {
  const normalized = normalizeEditorialCategory(categoryId);
  const list = getEffectiveCategories(categories);
  const match = list.find(
    (c) => c.id === normalized || c.id === categoryId || c.label === normalized
  );
  return match?.label || normalized;
}

export const CURATED_EDITORIAL_IMAGES = [
  {
    label: 'Concert Stage (Hero)',
    path: '/src/assets/images/hero_tour_stage_1797353475567.jpg',
  },
  {
    label: 'Editorial Portrait',
    path: '/src/assets/images/story_editorial_portrait_1797353476552.jpg',
  },
  {
    label: 'Stage Contrast / Critic',
    path: '/src/assets/images/critic_taboo_feature_1797353476774.jpg',
  },
  {
    label: 'Album Artwork',
    path: '/src/assets/images/album_arirang_cover_1797353477256.jpg',
  },
  {
    label: 'Music Studio / Interview',
    path: '/src/assets/images/interview_music_studio_1797353477597.jpg',
  },
  {
    label: 'Archive / Feature',
    path: '/src/assets/images/literature_book_cover_1797353479129.jpg',
  },
] as const;

export interface SiteSettings {
  navStoryLabel: string;
  socialXUrl: string;
  socialFacebookUrl: string;
  socialInstagramUrl: string;
  showLatestSection: boolean;
  latestHeading: string;
  showLyricsSection: boolean;
  lyricsHeading: string;
  showStorySection: boolean;
  marqueeTopText: string;
  marqueeBottomRightPrefix: string;
  showCriticSection: boolean;
  criticHeading: string;
  showAllThingsSection: boolean;
  allThingsHeading: string;
  showManifestoQuote: boolean;
  manifestoQuote: string;
  showExpandingBanner: boolean;
  bannerKicker: string;
  bannerLineOne: string;
  bannerLineTwoPrefix: string;
  bannerLineTwoAccent: string;
  defaultPhotoCredit: string;
  footerCopyright: string;
  categories?: SiteCategoryItem[];
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  navStoryLabel: 'THE LATEST',
  socialXUrl: 'https://x.com/DICE_SONRAY',
  socialFacebookUrl: 'https://www.facebook.com/DICE.SONRAY',
  socialInstagramUrl: 'https://www.instagram.com/dice.sonray/',
  showLatestSection: true,
  latestHeading: 'THE LATEST',
  showLyricsSection: true,
  lyricsHeading: 'DICE’s Discography & Lyrics',
  showStorySection: true,
  marqueeTopText: 'PRIZE FOR DICE',
  marqueeBottomRightPrefix: 'FOR',
  showCriticSection: true,
  criticHeading: 'THE CRITIC & INTERVIEW',
  showAllThingsSection: true,
  allThingsHeading: 'ALL THINGS DICE',
  showManifestoQuote: true,
  manifestoQuote: '“เพราะเราไม่มีช้อยส์ไม่สำเร็จ\nเราต้องสำเร็จให้ได้สักทาง”',
  showExpandingBanner: true,
  bannerKicker: 'www.blog.prizefordice.com',
  bannerLineOne: "7 8 9 LET'S ROLL",
  bannerLineTwoPrefix: 'สวัสดีครับพวกเรา',
  bannerLineTwoAccent: 'DICE',
  defaultPhotoCredit: 'Cr. DICE / PRIZE FOR DICE',
  footerCopyright: '© 2026 blog.prizefordice.com. All rights reserved.',
  categories: DEFAULT_CATEGORIES,
};

export type ArticleStatus = 'published' | 'draft';

export interface CmsArticle extends EditorialEntry {
  status: ArticleStatus;
  sortOrder?: number;
  ownerUid?: string;
  pbRecordId?: string;
  isFromPocketBase?: boolean;
}

export interface ContentVisibility {
  hiddenIds: string[];
  deletedIds: string[];
}

export const EMPTY_CONTENT_VISIBILITY: ContentVisibility = {
  hiddenIds: [],
  deletedIds: [],
};

export interface AdminProfile {
  uid: string;
  email: string;
  displayName?: string;
  role: 'admin' | 'editor';
  isActive?: boolean;
}

export interface MediaAssetItem {
  id: string;
  file: string;
  url: string;
  sha256: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  uploadedBy: string;
  created: string;
}

export type ActivityLogTargetType = 'article' | 'siteSettings' | 'category' | 'adminRole';
export type ActivityLogAction = 'create' | 'update' | 'delete' | 'restore';

export interface ActivityLogEntry {
  id: string;
  targetType: ActivityLogTargetType;
  targetId: string;
  targetTitle: string;
  action: ActivityLogAction;
  summary: string;
  beforeSnapshot?: string;
  afterSnapshot?: string;
  actorUid: string;
  actorEmail: string;
  actorName?: string;
  createdAtMs: number;
}

export function createBlankCmsArticle(
  defaultCredit = 'Cr. DICE / PRIZE FOR DICE',
  defaultCategory: EditorialCategory = 'THE LATEST'
): CmsArticle {
  return {
    id: `post-${Date.now()}`,
    title: '',
    category: defaultCategory,
    status: 'published',
    author: 'PRIZE FOR DICE',
    date: new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    readTime: '4 min read',
    image: CURATED_EDITORIAL_IMAGES[0].path,
    inlineImage: CURATED_EDITORIAL_IMAGES[0].path,
    inlineCaption: defaultCredit || 'Cr. DICE / PRIZE FOR DICE',
    heroBgText: 'PRIZE FOR DICE',
    leadHeading: '',
    excerpt: '',
    body: [''],
    callouts: [],
    bulletHighlights: [],
    originalLyrics: [],
    thaiLyrics: [],
    tags: [],
    sortOrder: 0,
  };
}
