import { EditorialEntry } from '../data/candycloverData';
import { getCachedArticleTranslation } from '../services/translationService';
import {
  DEFAULT_SITE_SETTINGS,
  getCategoryDisplayLabel,
  normalizeEditorialCategory,
  SiteCategoryItem,
  SiteSettings,
} from '../types/cms';

export type SiteLanguage = 'th' | 'en' | 'zh' | 'ja' | 'ko';

export const LANGUAGE_OPTIONS: ReadonlyArray<{
  code: SiteLanguage;
  shortLabel: string;
  nativeLabel: string;
}> = [
  { code: 'th', shortLabel: 'TH', nativeLabel: 'ภาษาไทย' },
  { code: 'en', shortLabel: 'EN', nativeLabel: 'English' },
  { code: 'zh', shortLabel: 'ZH', nativeLabel: '中文' },
  { code: 'ja', shortLabel: 'JA', nativeLabel: '日本語' },
  { code: 'ko', shortLabel: 'KO', nativeLabel: '한국어' },
];

const STORAGE_KEY = 'pfd_site_lang';

export function getInitialSiteLanguage(): SiteLanguage {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'th' || saved === 'en' || saved === 'zh' || saved === 'ja' || saved === 'ko') {
      return saved;
    }
  } catch {
    // Ignore storage unavailability
  }
  return 'th';
}

export function persistSiteLanguage(lang: SiteLanguage): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Ignore storage unavailability
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
}

export interface UiCopy {
  navDiscography: string;
  navCritic: string;
  navAllThings: string;
  backToMainWebsite: string;
  readMore: string;
  viewAll: string;
  readAllStories: string;
  allTab: string;
  searchAria: string;
  languageAria: string;
  languageLabel: string;
  openMenuAria: string;
  closeMenuAria: string;
  archiveSubtitle: string;
  archiveHomeTitle: string;
  searchPlaceholder: string;
  noSearchResults: string;
  shareArticle: string;
  copiedLink: string;
  backToHome: string;
  backToLatest: string;
  backToDiscography: string;
  backToCritic: string;
  backToAllThings: string;
  editThisArticle: string;
  addArticle: string;
  addTrack: string;
  relatedArticles: string;
  scrollDownAria: string;
  songInfoHeading: string;
  linerNotesHeading: string;
  keyHighlightsHeading: string;
  emptyCategory: string;
  closeLabel: string;
  availableForWork: string;
  collabTitle: string;
  collabSubmit: string;
  collabCancel: string;
  collabSuccess: string;
  supportTitle: string;
  supportBody: string;
  copyLink: string;
  allThingsSubtitle: string;
  autoTranslating: string;
  autoTranslatedLabel: string;
  viewOriginalLabel: string;
  originalBadge: string;
  translateToLabel: string;
}

const UI_DICTIONARY: Record<SiteLanguage, UiCopy> = {
  th: {
    navDiscography: 'DISCOGRAPHY & LYRICS',
    navCritic: 'THE CRITIC & INTERVIEW',
    navAllThings: 'ALL THINGS DICE',
    backToMainWebsite: 'BACK TO MAIN WEBSITE',
    readMore: 'อ่านต่อ',
    viewAll: 'ดูทั้งหมด',
    readAllStories: 'อ่านเรื่องราวทั้งหมด',
    allTab: 'ทั้งหมด',
    searchAria: 'ค้นหาบทความ',
    languageAria: 'เปลี่ยนภาษาเว็บไซต์',
    languageLabel: 'ภาษา',
    openMenuAria: 'เปิดเมนู',
    closeMenuAria: 'ปิดเมนู',
    archiveSubtitle: 'คลังบทความทั้งหมด',
    archiveHomeTitle: 'THE LATEST — คลังบทความทั้งหมด',
    searchPlaceholder: 'ค้นหาบทความ...',
    noSearchResults: 'ไม่พบรายการที่ตรงกับคำค้นหา',
    shareArticle: 'แชร์บทความ',
    copiedLink: 'คัดลอกแล้ว',
    backToHome: 'กลับหน้าหลัก',
    backToLatest: 'กลับไปหน้า THE LATEST',
    backToDiscography: 'กลับไปหน้า DISCOGRAPHY & LYRICS',
    backToCritic: 'กลับไปหน้า THE CRITIC & INTERVIEW',
    backToAllThings: 'กลับไปหน้า ALL THINGS DICE',
    editThisArticle: 'แก้ไขบทความนี้',
    addArticle: 'เพิ่มบทความ',
    addTrack: 'เพิ่มเพลง',
    relatedArticles: 'บทความที่เกี่ยวข้อง',
    scrollDownAria: 'เลื่อนลงเพื่ออ่านเนื้อหา',
    songInfoHeading: 'ข้อมูลเพลงและเนื้อร้อง',
    linerNotesHeading: 'เรื่องราวและโน้ตเพลง (PRIZE FOR DICE)',
    keyHighlightsHeading: 'ประเด็นสำคัญ',
    emptyCategory: 'ยังไม่มีบทความในหมวดนี้',
    closeLabel: 'ปิดหน้าต่าง',
    availableForWork: 'เปิดรับงานร่วมโปรเจกต์',
    collabTitle: 'ร่วมงานกับเรา',
    collabSubmit: 'ส่งข้อความ',
    collabCancel: 'ยกเลิก',
    collabSuccess: 'ส่งข้อความติดต่อเรียบร้อยแล้ว',
    supportTitle: 'สนับสนุนทีมงาน',
    supportBody: 'ทุกกำลังใจช่วยให้เราบันทึกเรื่องราวของ DICE และ PRIZE ต่อไปได้เสมอ',
    copyLink: 'คัดลอกลิงก์',
    allThingsSubtitle: 'คู่มือแฟนคลับ จดหมาย วันครบรอบ และเรื่องราวรอบวง DICE',
    autoTranslating: 'กำลังแปลบทความอัตโนมัติ...',
    autoTranslatedLabel: 'แปลอัตโนมัติ',
    viewOriginalLabel: 'ดูต้นฉบับ',
    originalBadge: 'ต้นฉบับ',
    translateToLabel: 'แปลบทความ',
  },
  en: {
    navDiscography: 'DISCOGRAPHY & LYRICS',
    navCritic: 'THE CRITIC & INTERVIEW',
    navAllThings: 'ALL THINGS DICE',
    backToMainWebsite: 'BACK TO MAIN WEBSITE',
    readMore: 'Read More',
    viewAll: 'View All',
    readAllStories: 'Read All Stories',
    allTab: 'ALL',
    searchAria: 'Search Articles',
    languageAria: 'Switch Website Language',
    languageLabel: 'Language',
    openMenuAria: 'Open Menu',
    closeMenuAria: 'Close Menu',
    archiveSubtitle: 'Full Editorial Archive',
    archiveHomeTitle: 'THE LATEST — Full Archive',
    searchPlaceholder: 'Search articles...',
    noSearchResults: 'No matching articles found for',
    shareArticle: 'Share Article',
    copiedLink: 'Copied',
    backToHome: 'Back to Home',
    backToLatest: 'Back to THE LATEST',
    backToDiscography: 'Back to DISCOGRAPHY & LYRICS',
    backToCritic: 'Back to THE CRITIC & INTERVIEW',
    backToAllThings: 'Back to ALL THINGS DICE',
    editThisArticle: 'Edit Article',
    addArticle: 'Add Article',
    addTrack: 'Add Track',
    relatedArticles: 'Related Stories',
    scrollDownAria: 'Scroll down to read',
    songInfoHeading: 'Song Profile & Lyrics',
    linerNotesHeading: 'Story & Liner Notes (PRIZE FOR DICE)',
    keyHighlightsHeading: 'Key Highlights',
    emptyCategory: 'No articles in this category yet.',
    closeLabel: 'Close',
    availableForWork: 'Available for Collaboration',
    collabTitle: 'Collab with us',
    collabSubmit: 'Send Message',
    collabCancel: 'Cancel',
    collabSuccess: 'Your message has been sent.',
    supportTitle: 'Support the Team',
    supportBody: 'Every contribution helps us keep documenting DICE & PRIZE stories.',
    copyLink: 'Copy Link',
    allThingsSubtitle: 'Fan guides, open letters, anniversaries, and stories across the T-POP scene.',
    autoTranslating: 'Auto-translating article...',
    autoTranslatedLabel: 'Auto-translated',
    viewOriginalLabel: 'Original',
    originalBadge: 'Original',
    translateToLabel: 'Translate',
  },
  zh: {
    navDiscography: '音乐作品与歌词',
    navCritic: '乐评与专访',
    navAllThings: '关于 DICE 的一切',
    backToMainWebsite: '返回官方网站',
    readMore: '阅读全文',
    viewAll: '查看全部',
    readAllStories: '阅读全部故事',
    allTab: '全部',
    searchAria: '搜索文章',
    languageAria: '切换网站语言',
    languageLabel: '语言',
    openMenuAria: '打开菜单',
    closeMenuAria: '关闭菜单',
    archiveSubtitle: '全部文章档案',
    archiveHomeTitle: 'THE LATEST — 全部文章档案',
    searchPlaceholder: '搜索文章标题或分类...',
    noSearchResults: '未找到匹配的内容',
    shareArticle: '分享文章',
    copiedLink: '已复制链接',
    backToHome: '返回首页',
    backToLatest: '返回 THE LATEST',
    backToDiscography: '返回 音乐作品与歌词',
    backToCritic: '返回 乐评与专访',
    backToAllThings: '返回 关于 DICE 的一切',
    editThisArticle: '编辑文章',
    addArticle: '新增文章',
    addTrack: '新增歌曲',
    relatedArticles: '相关推荐文章',
    scrollDownAria: '向下滚动阅读正文',
    songInfoHeading: '歌曲信息与歌词',
    linerNotesHeading: '音乐故事与笔记 (PRIZE FOR DICE)',
    keyHighlightsHeading: '核心看点',
    emptyCategory: '该分类下暂无文章',
    closeLabel: '关闭窗口',
    availableForWork: '欢迎合作交流',
    collabTitle: '合作联系',
    collabSubmit: '发送消息',
    collabCancel: '取消',
    collabSuccess: '消息已成功发送',
    supportTitle: '支持创作团队',
    supportBody: '每一份支持都能帮助我们持续记录 DICE 与 PRIZE 的故事。',
    copyLink: '复制链接',
    allThingsSubtitle: '面向 PRIZE 的入坑指南、致信、出道周年纪念与 T-POP 观察记录。',
    autoTranslating: '正在自动翻译文章...',
    autoTranslatedLabel: '自动翻译',
    viewOriginalLabel: '查看原文',
    originalBadge: '原文',
    translateToLabel: '翻译文章',
  },
  ja: {
    navDiscography: 'ディスコグラフィ & 歌詞',
    navCritic: '批評 & インタビュー',
    navAllThings: 'ALL THINGS DICE',
    backToMainWebsite: '公式サイトへ戻る',
    readMore: '続きを読む',
    viewAll: 'すべて見る',
    readAllStories: 'ストーリー一覧へ',
    allTab: 'すべて',
    searchAria: '記事を検索',
    languageAria: '言語を切り替え',
    languageLabel: '言語',
    openMenuAria: 'メニューを開く',
    closeMenuAria: 'メニューを閉じる',
    archiveSubtitle: '全記事アーカイブ',
    archiveHomeTitle: 'THE LATEST — 全記事アーカイブ',
    searchPlaceholder: '記事を検索...',
    noSearchResults: '一致する記事が見つかりませんでした',
    shareArticle: '記事をシェア',
    copiedLink: 'コピーしました',
    backToHome: 'ホームへ戻る',
    backToLatest: 'THE LATEST へ戻る',
    backToDiscography: 'ディスコグラフィへ戻る',
    backToCritic: '批評 & インタビューへ戻る',
    backToAllThings: 'ALL THINGS DICE へ戻る',
    editThisArticle: 'この記事を編集',
    addArticle: '記事を追加',
    addTrack: '楽曲を追加',
    relatedArticles: '関連記事',
    scrollDownAria: '下にスクロールして読む',
    songInfoHeading: '楽曲情報 & 歌詞',
    linerNotesHeading: 'ストーリー & ライナーノーツ',
    keyHighlightsHeading: 'ハイライト',
    emptyCategory: 'このカテゴリーの記事はまだありません',
    closeLabel: '閉じる',
    availableForWork: 'コラボレーション受付中',
    collabTitle: 'お問い合わせ・コラボ',
    collabSubmit: '送信する',
    collabCancel: 'キャンセル',
    collabSuccess: 'メッセージを送信しました。',
    supportTitle: '制作チームを応援する',
    supportBody: '皆さまの応援が DICE と PRIZE の記録を続ける力になります。',
    copyLink: 'リンクをコピー',
    allThingsSubtitle: 'ファンガイド、アニバーサリー記録、手紙、T-POP シーン特集。',
    autoTranslating: '記事を自動翻訳中...',
    autoTranslatedLabel: '自動翻訳',
    viewOriginalLabel: '原文',
    originalBadge: '原文',
    translateToLabel: '翻訳',
  },
  ko: {
    navDiscography: '음반 & 가사',
    navCritic: '비평 & 인터뷰',
    navAllThings: 'ALL THINGS DICE',
    backToMainWebsite: '공식 웹사이트로',
    readMore: '더 읽기',
    viewAll: '전체 보기',
    readAllStories: '전체 스토리 보기',
    allTab: '전체',
    searchAria: '기사 검색',
    languageAria: '언어 변경',
    languageLabel: '언어',
    openMenuAria: '메뉴 열기',
    closeMenuAria: '메뉴 닫기',
    archiveSubtitle: '전체 아카이브',
    archiveHomeTitle: 'THE LATEST — 전체 아카이브',
    searchPlaceholder: '기사 검색...',
    noSearchResults: '검색 결과가 없습니다',
    shareArticle: '기사 공유',
    copiedLink: '복사됨',
    backToHome: '홈으로 돌아가기',
    backToLatest: 'THE LATEST로 돌아가기',
    backToDiscography: '음반 & 가사로 돌아가기',
    backToCritic: '비평 & 인터뷰로 돌아가기',
    backToAllThings: 'ALL THINGS DICE로 돌아가기',
    editThisArticle: '글 수정하기',
    addArticle: '새 글 작성',
    addTrack: '트랙 추가',
    relatedArticles: '관련 스토리',
    scrollDownAria: '아래로 스크롤하여 읽기',
    songInfoHeading: '곡 정보 & 가사',
    linerNotesHeading: '스토리 & 라이너 노트',
    keyHighlightsHeading: '주요 포인트',
    emptyCategory: '이 카테고리에 아직 글이 없습니다.',
    closeLabel: '닫기',
    availableForWork: '협업 문의 가능',
    collabTitle: '협업하기',
    collabSubmit: '메시지 보내기',
    collabCancel: '취소',
    collabSuccess: '메시지가 전송되었습니다.',
    supportTitle: '팀 후원하기',
    supportBody: '여러분의 응원이 DICE와 PRIZE의 이야기를 계속 기록하는 힘이 됩니다.',
    copyLink: '링크 복사',
    allThingsSubtitle: 'PRIZE 입문 가이드, 데뷔 기념 아카이브, 팬 레터 및 T-POP 이야기.',
    autoTranslating: '기사를 자동 번역하는 중...',
    autoTranslatedLabel: '자동 번역됨',
    viewOriginalLabel: '원문 보기',
    originalBadge: '원문',
    translateToLabel: '번역',
  },
};

export function getUiCopy(lang: SiteLanguage): UiCopy {
  return UI_DICTIONARY[lang] ?? UI_DICTIONARY.th;
}

const DEFAULT_CATEGORY_LOCALIZATIONS: Record<string, Partial<Record<SiteLanguage, string>>> = {
  'THE LATEST': {
    en: 'THE LATEST',
    zh: '最新动态',
    ja: '最新ニュース',
    ko: '최신 소식',
  },
  LYRICS: {
    en: 'LYRICS',
    zh: '歌词与作品',
    ja: '歌詞・作品',
    ko: '가사 & 음반',
  },
  'THE STORY': {
    en: 'THE STORY',
    zh: '深度故事',
    ja: 'ストーリー',
    ko: '스토리',
  },
  'THE CRITIC': {
    en: 'THE CRITIC',
    zh: '深度乐评',
    ja: '音楽批評',
    ko: '음악 비평',
  },
  'THE INTERVIEW': {
    en: 'THE INTERVIEW',
    zh: '人物专访',
    ja: 'インタビュー',
    ko: '인터뷰',
  },
  'DICE ANNIVERSARY': {
    en: 'DICE ANNIVERSARY',
    zh: 'DICE 周年纪念',
    ja: 'DICE アニバーサリー',
    ko: 'DICE 기념일',
  },
  'HOW TO': {
    en: 'HOW TO',
    zh: '入坑指南',
    ja: 'ファンガイド',
    ko: '입문 가이드',
  },
  'IN T-POP SCENE': {
    en: 'IN T-POP SCENE',
    zh: 'T-POP 现场与观察',
    ja: 'T-POP シーン',
    ko: 'T-POP 씬',
  },
  'THE LETTER': {
    en: 'THE LETTER',
    zh: '致 PRIZE 与 DICE 的信',
    ja: 'ファンレター',
    ko: '팬 레터',
  },
  'สุนทรพจน์ DICE': {
    th: 'สุนทรพจน์ DICE',
    en: 'DICE SPEECHES',
    zh: 'DICE 舞台发言',
    ja: 'DICE スピーチ',
    ko: 'DICE 스피치',
  },
};

export function localizeCategoryLabel(
  categoryId: string,
  categories: SiteCategoryItem[] | undefined,
  lang: SiteLanguage
): string {
  const baseLabel = getCategoryDisplayLabel(categoryId, categories);
  if (lang === 'th') return baseLabel;

  const normalized = normalizeEditorialCategory(categoryId);
  const categoryObj = categories?.find(
    (c) => c.id === normalized || c.id === categoryId || c.label === normalized
  );
  // If an admin customized the label away from its default id, respect the custom label
  if (categoryObj && categoryObj.label.trim() !== categoryObj.id.trim()) {
    return categoryObj.label;
  }

  return DEFAULT_CATEGORY_LOCALIZATIONS[normalized]?.[lang] ?? baseLabel;
}

const SITE_SETTINGS_LOCALIZATIONS: Record<
  Exclude<SiteLanguage, 'th'>,
  {
    latestHeading: string;
    lyricsHeading: string;
    criticHeading: string;
    allThingsHeading: string;
    marqueeBottomRightPrefix: string;
    manifestoQuote: string;
    bannerLineTwoPrefix: string;
  }
> = {
  en: {
    latestHeading: 'THE LATEST',
    lyricsHeading: 'DICE’s Discography & Lyrics',
    criticHeading: 'THE CRITIC & INTERVIEW',
    allThingsHeading: 'ALL THINGS DICE',
    marqueeBottomRightPrefix: 'FOR',
    manifestoQuote: '“Because we don’t have the choice to fail—\nwe must find a way to succeed.”',
    bannerLineTwoPrefix: 'Hello, we are',
  },
  zh: {
    latestHeading: '最新焦点 · THE LATEST',
    lyricsHeading: 'DICE 音乐作品与歌词全记录',
    criticHeading: '乐评与深度专访',
    allThingsHeading: '关于 DICE 的一切',
    marqueeBottomRightPrefix: 'FOR',
    manifestoQuote: '“因为我们没有失败的选项，\n无论如何都必须走出一片天地。”',
    bannerLineTwoPrefix: '大家好，我们是',
  },
  ja: {
    latestHeading: '最新ストーリー · THE LATEST',
    lyricsHeading: 'DICE ディスコグラフィ & 歌詞',
    criticHeading: '批評 & インタビュー',
    allThingsHeading: 'ALL THINGS DICE',
    marqueeBottomRightPrefix: 'FOR',
    manifestoQuote: '「失敗という選択肢はないから。\n僕たちは必ずどこかで成功してみせる。」',
    bannerLineTwoPrefix: 'こんにちは、僕たちは',
  },
  ko: {
    latestHeading: '최신 아티클 · THE LATEST',
    lyricsHeading: 'DICE 음반 & 가사 아카이브',
    criticHeading: '비평 & 인터뷰',
    allThingsHeading: 'ALL THINGS DICE',
    marqueeBottomRightPrefix: 'FOR',
    manifestoQuote: '“실패라는 선택지는 없기에,\n우리는 반드시 한 길로 나아가 성공해야 합니다.”',
    bannerLineTwoPrefix: '안녕하세요, 저희는',
  },
};

export function localizeSiteSettings(settings: SiteSettings, lang: SiteLanguage): SiteSettings {
  if (lang === 'th') return settings;
  const loc = SITE_SETTINGS_LOCALIZATIONS[lang];
  return {
    ...settings,
    latestHeading:
      settings.latestHeading === DEFAULT_SITE_SETTINGS.latestHeading
        ? loc.latestHeading
        : settings.latestHeading,
    lyricsHeading:
      settings.lyricsHeading === DEFAULT_SITE_SETTINGS.lyricsHeading
        ? loc.lyricsHeading
        : settings.lyricsHeading,
    criticHeading:
      settings.criticHeading === DEFAULT_SITE_SETTINGS.criticHeading
        ? loc.criticHeading
        : settings.criticHeading,
    allThingsHeading:
      settings.allThingsHeading === DEFAULT_SITE_SETTINGS.allThingsHeading
        ? loc.allThingsHeading
        : settings.allThingsHeading,
    marqueeBottomRightPrefix:
      settings.marqueeBottomRightPrefix === DEFAULT_SITE_SETTINGS.marqueeBottomRightPrefix
        ? loc.marqueeBottomRightPrefix
        : settings.marqueeBottomRightPrefix,
    manifestoQuote:
      settings.manifestoQuote === DEFAULT_SITE_SETTINGS.manifestoQuote
        ? loc.manifestoQuote
        : settings.manifestoQuote,
    bannerLineTwoPrefix:
      settings.bannerLineTwoPrefix === DEFAULT_SITE_SETTINGS.bannerLineTwoPrefix
        ? loc.bannerLineTwoPrefix
        : settings.bannerLineTwoPrefix,
  };
}

export interface ArticleLocalizedContent {
  title?: string;
  leadHeading?: string;
  excerpt?: string;
  body?: string[];
}

const DEFAULT_ARTICLE_TRANSLATIONS: Record<
  string,
  Partial<Record<Exclude<SiteLanguage, 'th'>, ArticleLocalizedContent>>
> = {
  'latest-dice-fancon-tour': {
    en: {
      title: 'DICE THE ENTERTAINER: 1st Thailand Fancon Tour — Memories Across Every Region',
      leadHeading:
        'Ten members of DICE bring full-scale stages, live vocals, and playful moments to PRIZE across Thailand.',
      excerpt:
        'Highlights from DICE’s first nationwide fancon tour—hit performances, city-exclusive stages, and heartfelt messages for PRIZE.',
      body: [
        'A milestone chapter for the 10-member T-POP group under SONRAY MUSIC as DICE embarked on DICE THE ENTERTAINER: THE 1st THAILAND FANCON TOUR, visiting Korat, Phitsanulok, Chiang Mai, and Hat Yai.',
        'Across every stop, Min, Alex, Jay, Apo, Jisung, Obo, Cheese, Maddoc, Otto, and Frame proved their title as true entertainers with razor-sharp choreography, steady live harmonies, and candid banter tailored for local PRIZE crowds.',
        'This feature gathers setlist highlights, special regional stages, and the members’ closing gratitude letters preserved in the PRIZE FOR DICE archive.',
      ],
    },
    zh: {
      title: 'DICE THE ENTERTAINER：首次泰国巡回 Fancon 全记录',
      leadHeading: 'DICE 十位成员带着高燃舞台与诚意互动，前往泰国各地与 PRIZE 相见。',
      excerpt: '盘点 DICE 首轮全国巡回 Fancon 的热门歌单、城市限定舞台以及成员们写给粉丝的暖心感言。',
    },
    ja: {
      title: 'DICE THE ENTERTAINER：初のタイ全国ファンコンツアー記録',
      leadHeading: 'DICEの10人が圧倒的なパフォーマンスと笑顔を届けに、タイ各地のPRIZEのもとへ。',
      excerpt: '初の全国ツアーより、セットリストの見どころや地域限定ステージ、PRIZEへの感謝の言葉をお届けします。',
    },
    ko: {
      title: 'DICE THE ENTERTAINER : 첫 번째 태국 전국 팬콘 투어 기록',
      leadHeading: '10명의 DICE 멤버들이 완성도 높은 라이브 퍼포먼스로 태국 전역의 PRIZE를 만났습니다.',
      excerpt: '첫 전국 투어의 주요 세트리스트와 지역별 스페셜 스테이지, 팬들에게 전한 진심 어린 소감을 모았습니다.',
    },
  },
  'latest-dice-possibilities': {
    en: {
      title: 'Inside ‘POSSIBILITIES’: DICE’s Debut Album Opening Limitless Musical Doors',
      leadHeading:
        'Tracing the sonic variety and concept behind DICE’s debut full project at SONRAY MUSIC.',
      excerpt:
        'Exploring how each side of the die inspires tracks ranging from explosive dance pop like BANG! and BILLIONAIRE to the warmth of y(our) song.',
      body: [
        '‘POSSIBILITIES’ captures DICE’s bold experimentation and artistic growth under SONRAY MUSIC, presenting ten young performers who refuse to be boxed into a single style.',
        'Inspired by the many faces of a die, the album flows seamlessly from high-octane anthems like BANG! and BILLIONAIRE into intimate fan favorites such as y(our) song.',
      ],
    },
    zh: {
      title: '深度解析首张专辑《POSSIBILITIES》：开启 DICE 无限可能的新篇章',
      excerpt: '从舞曲爆发力十足的《BANG!》《BILLIONAIRE》到温柔动人的《y(our) song》，感受骰子每一面的音乐色彩。',
    },
    ja: {
      title: '1stアルバム『POSSIBILITIES』徹底解説：無限の可能性を開くサウンド',
      excerpt: 'サイコロの多面性をテーマに、力強いダンスナンバーから心温まる楽曲までDICEの魅力が詰まった一作。',
    },
    ko: {
      title: '첫 앨범 ‘POSSIBILITIES’ 집중 조명: 무한한 가능성을 여는 DICE의 음악',
      excerpt: '강렬한 댄스 트랙 ‘BANG!’, ‘BILLIONAIRE’부터 따뜻한 ‘y(our) song’까지 다채로운 색을 담아낸 앨범.',
    },
  },
  'latest-dice-subunits-2026': {
    en: {
      title: 'Many Sides of the Die: Meet the DICEBLUE & DICERED Sub-Units in 2026',
      excerpt:
        'Discovering new chemistry through two contrasting palettes—DICEBLUE’s cool R&B depth and DICERED’s sharp high-voltage energy.',
      body: [
        'One of the brightest highlights of DICE’s 2026 era is the launch of sub-units DICEBLUE and DICERED, showcasing distinct vocal textures and fresh duo/unit pairings.',
        'DICEBLUE embraces sleek emotional grooves on tracks like ลองกอด (smoke) and รอ SIS (TER), while DICERED strikes hard with bold energy in ล็อกเป้า (LOCK PAO).',
      ],
    },
    zh: {
      title: '当骰子掷出多面魅力：认识 2026 小分队企划 DICEBLUE 与 DICERED',
      excerpt: '一边是温柔深邃的 DICEBLUE，一边是锋芒炽热的 DICERED，解锁成员全新的化学反应。',
    },
    ja: {
      title: '多面体の輝き：2026年サブユニット DICEBLUE & DICERED を紐解く',
      excerpt: 'クールで深みのある DICEBLUE と情熱的な DICERED、二つの対照的なカラーが魅せる新たなケミストリー。',
    },
    ko: {
      title: '주사위의 또 다른 면: 2026년 유닛 DICEBLUE & DICERED 탐구',
      excerpt: '깊이 있는 감성의 DICEBLUE와 강렬한 에너지의 DICERED가 보여주는 새로운 조합과 매력.',
    },
  },
  'latest-dice-teach-me': {
    en: {
      title: '‘Teach Me’ — DICE feat. GALCHANIE: Playful Charm & Effortless R&B Chemistry',
      excerpt:
        'How DICE and GALCHANIE blended breezy pop rhythm with smooth vocal interplay in one of 2026’s most replayable tracks.',
    },
    zh: {
      title: '《Teach Me》DICE feat. GALCHANIE：俏皮灵魂与柔和声线的默契碰撞',
      excerpt: '轻松律动搭配细腻 R&B 声线，带来令人忍不住单曲循环的夏日心动感。',
    },
    ja: {
      title: '「Teach Me」DICE feat. GALCHANIE — 軽やかなグルーヴと声のケミストリー',
      excerpt: 'R&Bの心地よいリズムと遊び心あふれる掛け合いが魅力のコラボレーション曲。',
    },
    ko: {
      title: '‘Teach Me’ DICE feat. GALCHANIE — 유쾌한 매력과 감각적인 보컬 케미',
      excerpt: '부드러운 R&B 그루브와 두 아티스트의 매력적인 음색이 어우러진 2026년 대표 트랙.',
    },
  },
  'latest-dice-anniversary-2026': {
    en: {
      title: '2 Years Since ‘Mona Lisa’ — Tracing Every Step of DICE from Debut Day to Now',
      excerpt:
        'From March 19, 2024 to today: how ten trainees from 789TRAINEE grew into a beloved T-POP powerhouse alongside PRIZE.',
    },
    zh: {
      title: '《Mona Lisa》出道两周年：回顾 DICE 十位少年从练习室走向广阔舞台的足迹',
      excerpt: '从 2024 年 3 月 19 日初次亮相到今天，DICE 与 PRIZE 携手走过的音乐、舞台与感动瞬间。',
    },
    ja: {
      title: '「Mona Lisa」デビュー2周年：10人がPRIZEと歩んだ軌跡を振り返る',
      excerpt: '2024年3月19日のデビューから現在まで、成長を続けるDICEのステージと音楽の歩み。',
    },
    ko: {
      title: '‘Mona Lisa’ 데뷔 2주년 — 첫 무대부터 지금까지 10명의 DICE가 걸어온 길',
      excerpt: '2024년 3월 19일 데뷔 이후 PRIZE와 함께 성장해 온 DICE의 모든 순간을 되짚어봅니다.',
    },
  },
  'story-dice-789-journey': {
    en: {
      title: 'From 789TRAINEE Rehearsal Rooms to Concert Spotlights: The 10-Member Journey',
      leadHeading: 'The story of perseverance, friendship, and the motto “failure is never an option.”',
      excerpt:
        'How ten distinct personalities united through years of training to form DICE and build a shared home with PRIZE.',
    },
    zh: {
      title: '从 789TRAINEE 练习室到闪耀舞台：DICE 十位少年的逐梦之路',
      excerpt: '回顾他们日复一日的汗水、并肩成长的友情，以及“没有失败退路”的坚定信念。',
    },
    ja: {
      title: '789TRAINEEの練習室からスポットライトへ：10人がDICEになるまで',
      excerpt: '汗と涙の日々、固い絆、そして「失敗という選択肢はない」という決意のストーリー。',
    },
    ko: {
      title: '789TRAINEE 연습실에서 무대 조명 아래로: 10명의 DICE 성장 스토리',
      excerpt: '치열한 연습과 우정, 그리고 “실패란 선택지는 없다”는 다짐으로 완성된 데뷔 서사.',
    },
  },
  'story-dice-your-song': {
    en: {
      title: 'y(our) song — A Love Song Dedicated to PRIZE for Every Ordinary Day',
      excerpt:
        'Why this heartfelt track became an emotional anchor between DICE and PRIZE during live shows and quiet evenings alike.',
    },
    zh: {
      title: '《y(our) song》——想每天循环分享给 PRIZE 的温暖情歌',
      excerpt: '串联起歌手与听众心跳的旋律，在每一个平凡日子里陪伴彼此。',
    },
    ja: {
      title: '「y(our) song」— 毎日の暮らしの中でPRIZEへ贈る大切なラブソング',
      excerpt: 'ライブ会場でも日常のひとときでも、DICEとPRIZEの心をつなぐ特別な一曲。',
    },
    ko: {
      title: 'y(our) song — 평범한 매일 속에서 PRIZE에게 건네는 진심 어린 노래',
      excerpt: '공연장에서도 일상에서도 DICE와 PRIZE를 하나로 이어주는 따뜻한 팬송.',
    },
  },
  'story-dice-rotating-leader': {
    en: {
      title: 'The Rotating Leader System — How Shared Responsibility Shapes DICE',
      excerpt:
        'Inside DICE’s unique approach where members take turns leading eras, sharpening empathy, teamwork, and individual growth.',
    },
    zh: {
      title: '轮值队长制度：属于 DICE 独特的共同成长与团队默契',
      excerpt: '让每一位成员都有机会承担领导责任，在彼此支撑中激发出更成熟的团队凝聚力。',
    },
    ja: {
      title: '交代制リーダーという選択：全員で支え合い成長するDICEのスタイル',
      excerpt: '期間ごとにリーダーを担うことで生まれる深い信頼関係とチームワークの秘密。',
    },
    ko: {
      title: '순환 리더 시스템 — 서로를 믿고 성장하는 DICE만의 팀워크',
      excerpt: '돌아가며 리더를 맡는 독특한 방식이 어떻게 멤버 모두의 책임감과 결속력을 키웠는지 살펴봅니다.',
    },
  },
  'critic-dice-possibilities': {
    en: {
      title: 'From ‘Mona Lisa’ to ‘POSSIBILITIES’ — How DICE Expands the Sound of T-POP',
      excerpt:
        'An editorial critique examining DICE’s rapid evolution across synth-pop, hip-hop breaks, R&B, and theatrical live arrangements.',
    },
    zh: {
      title: '从《Mona Lisa》到《POSSIBILITIES》：DICE 如何拓宽 T-POP 的音乐边界',
      excerpt: '从编曲质感、声音层次到现场张力，解析这支十人男团带来的新世代流行能量。',
    },
    ja: {
      title: '「Mona Lisa」から『POSSIBILITIES』へ — T-POPの地平を広げるDICEの進化',
      excerpt: 'ジャンルを横断するサウンドメイキングと緻密なパフォーマンスを音楽批評の視点から分析。',
    },
    ko: {
      title: '‘Mona Lisa’에서 ‘POSSIBILITIES’까지 — T-POP의 지평을 넓힌 DICE의 음악적 진화',
      excerpt: '다채로운 장르 시도와 입체적인 라이브 편곡으로 주목받는 DICE의 디스코그래피 비평.',
    },
  },
  'interview-dice-debut-dream': {
    en: {
      title: '“Failure Is Never an Option” — Revisiting the Conviction Behind DICE’s Debut',
      excerpt:
        'Reflections on hunger, discipline, and what keeps all ten members rolling forward with gratitude.',
    },
    zh: {
      title: '“我们没有失败的退路”——重读 DICE 初登舞台背后的初心与信念',
      excerpt: '围绕坚持、自律与团队信任的深度对话记录。',
    },
    ja: {
      title: '「失敗する選択肢はない」— デビューの裏にあった10人の揺るぎない覚悟',
      excerpt: '夢を掴み取るまでの葛藤と、今なお持ち続ける感謝の想いに迫るインタビュー記録。',
    },
    ko: {
      title: '“우리에게 실패란 선택지는 없어요” — DICE 데뷔의 원동력이 된 신념',
      excerpt: '무대를 향한 간절함과 끈기, 멤버들이 나누었던 솔직한 이야기.',
    },
  },
  'all-dice-newbie-guide': {
    en: {
      title: 'PRIZE Starter Guide: Meet All 10 Members of DICE in 5 Minutes',
      excerpt:
        'Everything new fans need to know—from member names (Min, Alex, Jay, Apo, Jisung, Obo, Cheese, Maddoc, Otto, Frame) to signature tracks.',
    },
    zh: {
      title: '新手 PRIZE 入坑指南：5 分钟快速认识 DICE 十位成员',
      excerpt: '从成员名字与担当特色，到必听代表作与粉丝应援文化一次收藏。',
    },
    ja: {
      title: 'ビギナーPRIZEガイド：DICEメンバー10人を5分で丸わかり',
      excerpt: 'ミン、アレックス、ジェイ、アポ、ジソン、オボ、チーズ、マドック、オットー、フレームの魅力と代表曲を紹介。',
    },
    ko: {
      title: '신규 PRIZE 입문 가이드: 5분 만에 알아보는 DICE 멤버 10인',
      excerpt: '멤버별 매력 포인트부터 입덕 추천곡, 팬덤 이름 PRIZE의 의미까지 한눈에 정리했습니다.',
    },
  },
  'all-dice-official-channels': {
    en: {
      title: 'Official DICE (SONRAY MUSIC) Social Channels, Variety Shows & Streaming Links',
      excerpt:
        'Complete directory of verified X, Instagram, Facebook, YouTube, and streaming platforms for DICE.',
    },
    zh: {
      title: 'DICE（SONRAY MUSIC）官方社交账号、综艺企划与全平台音源索引',
      excerpt: '一站式汇总 X、Instagram、Facebook、官方舞台视频与流媒体试听入口。',
    },
    ja: {
      title: 'DICE (SONRAY MUSIC) 公式SNS・バラエティ・ストリーミングリンクまとめ',
      excerpt: 'X、Instagram、Facebook、音楽配信サービスなど公式アカウント一覧。',
    },
    ko: {
      title: 'DICE (SONRAY MUSIC) 공식 SNS, 예능 콘텐츠 및 음원 스트리밍 채널 안내',
      excerpt: 'X, 인스타그램, 페이스북, 주요 음원 플랫폼 공식 계정을 한곳에 정리했습니다.',
    },
  },
  'all-dice-fancon-checklist': {
    en: {
      title: 'Concert & Fancon Checklist: Prepare for an Unforgettable Day with DICE',
      excerpt:
        'What to bring, fanchant tips, venue check-in schedules, and etiquette for DICE live events.',
    },
    zh: {
      title: 'DICE Fancon 与线下活动行前清单：让每一次见面都满分尽兴',
      excerpt: '随身物品准备、应援口号预习以及入场时间规划小贴士。',
    },
    ja: {
      title: 'DICEファンコン＆イベント参戦チェックリスト',
      excerpt: '持ち物、掛け声の準備、当日のタイムスケジュール確認ポイントをまとめました。',
    },
    ko: {
      title: 'DICE 팬콘 & 오프라인 이벤트 준비 체크리스트',
      excerpt: '공연 당일 필수 준비물, 응원법 연습, 입장 시간 체크까지 완벽 가이드.',
    },
  },
  'all-dice-letter-anniv': {
    en: {
      title: 'A Letter from PRIZE to DICE: Thank You for Never Stopping the Roll',
      excerpt:
        'Wishes and gratitude collected from fans celebrating every milestone with all ten members.',
    },
    zh: {
      title: 'PRIZE 写给 DICE 的一封信：谢谢你们从未停下追梦的脚步',
      excerpt: '粉丝在周年之际写给十位成员的真诚祝福与回忆录。',
    },
    ja: {
      title: 'PRIZEからDICEへの手紙：夢のサイコロを回し続けてくれてありがとう',
      excerpt: 'デビュー記念日に寄せられたファンからの温かなメッセージ集。',
    },
    ko: {
      title: 'PRIZE가 DICE에게 보내는 편지: 꿈의 주사위를 멈추지 않아 줘서 고마워',
      excerpt: '데뷔 기념일을 맞아 팬들이 10명의 멤버에게 전하는 따뜻한 마음.',
    },
  },
  'all-dice-anniv-2024': {
    en: {
      title: 'March 19, 2024: DICE’s Birthdate & Debut-Era Memories',
      excerpt:
        'Reliving teaser reveals, showcase photos, and the excitement surrounding debut single Mona Lisa.',
    },
    zh: {
      title: '2024 年 3 月 19 日：DICE 成军日与《Mona Lisa》出道时期回忆档案',
      excerpt: '重温概念预告发布、首秀舞台与“PRIZE”诞生的珍贵瞬间。',
    },
    ja: {
      title: '2024年3月19日：DICE誕生の日と「Mona Lisa」デビュー期の記録',
      excerpt: 'ティザー公開からデビューショーケースまでの軌跡をまとめたアーカイブ。',
    },
    ko: {
      title: '2024년 3월 19일: DICE 탄생일과 데뷔 시절 기록',
      excerpt: '티저 공개부터 데뷔 싱글 ‘Mona Lisa’ 쇼케이스까지의 소중한 타임라인.',
    },
  },
  'all-tpop-performance': {
    en: {
      title: 'The New Wave of T-POP & The Rise of Performance-Driven Boy Groups',
      excerpt:
        'How Thai pop groups are raising the bar in live vocals, choreography, and global production values.',
    },
    zh: {
      title: '新世代 T-POP 浪潮：唱跳实力男团如何引领泰国流行舞台升级',
      excerpt: '从编舞水准、现场唱功到视觉舞台美学，剖析正走向国际视野的泰国新生代艺人。',
    },
    ja: {
      title: '次世代T-POPの潮流とパフォーマンス特化型ボーイズグループの躍進',
      excerpt: 'ダンス、ライブ歌唱力、演出すべてにおいて進化を遂げるタイ・ポップシーンの現在。',
    },
    ko: {
      title: '새로운 T-POP 물결과 퍼포먼스 중심 보이그룹의 약진',
      excerpt: '안무 완성도와 라이브 실력, 무대 연출로 국내외 리스너를 사로잡고 있는 태국 팝 씬 분석.',
    },
  },
};

export function localizeReadTime(readTime: string, lang: SiteLanguage): string {
  const numMatch = (readTime || '').match(/\d+/);
  const mins = numMatch ? numMatch[0] : '4';
  switch (lang) {
    case 'th':
      return `อ่าน ${mins} นาที`;
    case 'zh':
      return `${mins} 分钟阅读`;
    case 'ja':
      return `${mins}分で読める`;
    case 'ko':
      return `${mins}분 읽기`;
    default:
      return `${mins} min read`;
  }
}

export function hasStaticArticleCardTranslation(
  entry: EditorialEntry,
  lang: SiteLanguage
): boolean {
  if (lang === 'th') return true;
  if (entry.translations?.[lang]?.title?.trim()) return true;
  if (DEFAULT_ARTICLE_TRANSLATIONS[entry.id]?.[lang]?.title) return true;
  const cached = getCachedArticleTranslation(entry, lang);
  return Boolean(cached?.title?.trim());
}

export function hasFullArticleTranslation(
  entry: EditorialEntry,
  lang: SiteLanguage
): boolean {
  if (lang === 'th') return true;
  const custom = entry.translations?.[lang];
  if (custom?.title?.trim() && Array.isArray(custom.body) && custom.body.some((p) => p.trim().length > 0)) {
    return true;
  }
  const fallback = DEFAULT_ARTICLE_TRANSLATIONS[entry.id]?.[lang];
  if (fallback?.title && Array.isArray(fallback.body) && fallback.body.length > 0) {
    return true;
  }
  const cached = getCachedArticleTranslation(entry, lang);
  return Boolean(
    cached?.title?.trim() && Array.isArray(cached.body) && cached.body.some((p) => p.trim().length > 0)
  );
}

export function localizeArticleEntry<T extends EditorialEntry>(entry: T, lang: SiteLanguage): T {
  const readTime = localizeReadTime(entry.readTime, lang);
  const cachedLoc = getCachedArticleTranslation(entry, lang);

  if (lang === 'th') {
    const customTh = entry.translations?.th;
    if (!customTh && !cachedLoc) return { ...entry, readTime };
    return {
      ...entry,
      title: customTh?.title?.trim() || cachedLoc?.title?.trim() || entry.title,
      leadHeading: customTh?.leadHeading?.trim() || cachedLoc?.leadHeading?.trim() || entry.leadHeading,
      excerpt: customTh?.excerpt?.trim() || cachedLoc?.excerpt?.trim() || entry.excerpt,
      body:
        customTh?.body && customTh.body.some((p) => p.trim().length > 0)
          ? customTh.body
          : cachedLoc?.body && cachedLoc.body.some((p) => p.trim().length > 0)
            ? cachedLoc.body
            : entry.body,
      readTime,
    };
  }

  const customLoc = entry.translations?.[lang];
  const fallbackLoc = DEFAULT_ARTICLE_TRANSLATIONS[entry.id]?.[lang];

  return {
    ...entry,
    title: customLoc?.title?.trim() || cachedLoc?.title?.trim() || fallbackLoc?.title || entry.title,
    leadHeading:
      customLoc?.leadHeading?.trim() ||
      cachedLoc?.leadHeading?.trim() ||
      fallbackLoc?.leadHeading ||
      entry.leadHeading,
    excerpt: customLoc?.excerpt?.trim() || cachedLoc?.excerpt?.trim() || fallbackLoc?.excerpt || entry.excerpt,
    body:
      customLoc?.body && customLoc.body.some((p) => p.trim().length > 0)
        ? customLoc.body
        : cachedLoc?.body && cachedLoc.body.some((p) => p.trim().length > 0)
          ? cachedLoc.body
          : fallbackLoc?.body && fallbackLoc.body.length > 0
            ? fallbackLoc.body
            : entry.body,
    readTime,
  };
}
