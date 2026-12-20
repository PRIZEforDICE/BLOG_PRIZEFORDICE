import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Check,
  ChevronDown,
  ChevronRight,
  Columns2,
  Copy,
  Eye,
  Image as ImageIcon,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Languages,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Minus,
  PanelTop,
  Plus,
  Quote,
  Redo2,
  RemoveFormatting,
  Save,
  Sparkles,
  Strikethrough,
  Trash2,
  Undo2,
  Unlink,
  X,
} from 'lucide-react';
import { EditorialEntry } from '../data/candycloverData';
import {
  CmsArticle,
  CURATED_EDITORIAL_IMAGES,
  getEffectiveCategories,
  getArticleShareUrl,
  SHARE_BASE_URL,
  SiteCategoryItem,
} from '../types/cms';
import {
  autoTranslateArticle,
  type TranslationLang,
} from '../services/translationService';
import { editorDomToBodyArray, renderRichBodyBlocks } from '../utils/richText';
import { ImageDeviceUploader } from './ImageDeviceUploader';

interface ClassicArticleEditorProps {
  article: CmsArticle;
  isNew: boolean;
  saving?: boolean;
  deleting?: boolean;
  errorMsg?: string | null;
  categories?: SiteCategoryItem[];
  formId?: string;
  hideInlinePreview?: boolean;
  compactColumns?: boolean;
  onSave: (updated: CmsArticle) => Promise<void> | void;
  onCancel: () => void;
  onDelete?: () => Promise<void> | void;
  onPreview: (entry: EditorialEntry) => void;
  onDraftChange?: (draft: CmsArticle) => void;
  onAutoSaveCoverImage?: (imageUrl: string, caption?: string) => Promise<void> | void;
  submitTriggerRef?: React.MutableRefObject<(() => void) | null>;
  onDirtyChange?: (dirty: boolean) => void;
}

type EditorTabMode = 'visual' | 'text';
type BlockFormatOption = 'p' | 'h2' | 'h3' | 'blockquote';

function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('http://127.0.0.1') ||
    trimmed.startsWith('http://localhost')
  );
}

/**
 * Safely populate a contentEditable DOM container from stored `body: string[]`
 * using DOM node APIs directly (no raw HTML injection).
 */
function appendInlineFormattedNodes(parent: HTMLElement, raw: string) {
  const tokenRegex =
    /(\*\*[^*]+\*\*|~~[^~]+~~|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  const parts = raw.split(tokenRegex);

  for (const part of parts) {
    if (!part) continue;

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      const strong = document.createElement('strong');
      strong.textContent = part.slice(2, -2);
      parent.appendChild(strong);
      continue;
    }

    if (part.startsWith('~~') && part.endsWith('~~') && part.length > 4) {
      const del = document.createElement('del');
      del.textContent = part.slice(2, -2);
      parent.appendChild(del);
      continue;
    }

    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      const em = document.createElement('em');
      em.textContent = part.slice(1, -1);
      parent.appendChild(em);
      continue;
    }

    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const label = linkMatch[1];
      const href = linkMatch[2].trim();
      if (isSafeMediaUrl(href)) {
        const anchor = document.createElement('a');
        anchor.setAttribute('href', href);
        anchor.setAttribute('target', '_blank');
        anchor.setAttribute('rel', 'noopener noreferrer');
        anchor.textContent = label;
        parent.appendChild(anchor);
      } else {
        parent.appendChild(document.createTextNode(label));
      }
      continue;
    }

    parent.appendChild(document.createTextNode(part));
  }
}

function populateEditorFromBody(root: HTMLElement, body: string[]) {
  root.replaceChildren();
  const lines = body && body.length > 0 ? body : [''];
  let activeList: HTMLUListElement | HTMLOListElement | null = null;
  let activeListTag: 'ul' | 'ol' | null = null;

  const flushList = () => {
    if (activeList) {
      root.appendChild(activeList);
      activeList = null;
      activeListTag = null;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const imgMatch = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      flushList();
      const src = imgMatch[2].trim();
      if (isSafeMediaUrl(src)) {
        const p = document.createElement('p');
        p.setAttribute('data-media', 'true');
        const img = document.createElement('img');
        img.setAttribute('src', src);
        img.setAttribute('alt', imgMatch[1] || 'Editorial Photo');
        img.setAttribute('referrerpolicy', 'no-referrer');
        p.appendChild(img);
        root.appendChild(p);
      }
      continue;
    }

    if (line === '---') {
      flushList();
      root.appendChild(document.createElement('hr'));
      continue;
    }

    if (line.startsWith('## ')) {
      flushList();
      const h2 = document.createElement('h2');
      appendInlineFormattedNodes(h2, line.slice(3));
      root.appendChild(h2);
      continue;
    }

    if (line.startsWith('### ')) {
      flushList();
      const h3 = document.createElement('h3');
      appendInlineFormattedNodes(h3, line.slice(4));
      root.appendChild(h3);
      continue;
    }

    if (line.startsWith('> ')) {
      flushList();
      const bq = document.createElement('blockquote');
      appendInlineFormattedNodes(bq, line.slice(2));
      root.appendChild(bq);
      continue;
    }

    if (line.startsWith('- ')) {
      if (activeListTag !== 'ul') {
        flushList();
        activeList = document.createElement('ul');
        activeListTag = 'ul';
      }
      const li = document.createElement('li');
      appendInlineFormattedNodes(li, line.slice(2));
      activeList!.appendChild(li);
      continue;
    }

    const olMatch = line.match(/^\d+\.\s+(.*)$/);
    if (olMatch) {
      if (activeListTag !== 'ol') {
        flushList();
        activeList = document.createElement('ol');
        activeListTag = 'ol';
      }
      const li = document.createElement('li');
      appendInlineFormattedNodes(li, olMatch[1]);
      activeList!.appendChild(li);
      continue;
    }

    flushList();
    const p = document.createElement('p');
    if (line.startsWith('[center] ')) {
      p.style.textAlign = 'center';
      appendInlineFormattedNodes(p, line.slice(9));
    } else if (line.startsWith('[right] ')) {
      p.style.textAlign = 'right';
      appendInlineFormattedNodes(p, line.slice(8));
    } else {
      appendInlineFormattedNodes(p, line);
    }
    root.appendChild(p);
  }

  flushList();

  if (root.childNodes.length === 0) {
    const emptyP = document.createElement('p');
    emptyP.appendChild(document.createElement('br'));
    root.appendChild(emptyP);
  }
}

function stripMarkdownForExcerpt(raw: string): string {
  return raw
    .replace(/^#{1,4}\s+/, '')
    .replace(/^>\s+/, '')
    .replace(/^-\s+/, '')
    .replace(/^\d+\.\s+/, '')
    .replace(/^\[(center|right)\]\s+/, '')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .trim();
}

export const ClassicArticleEditor: React.FC<ClassicArticleEditorProps> = ({
  article,
  isNew,
  saving = false,
  deleting = false,
  errorMsg = null,
  categories,
  formId = 'classic-article-editor-form',
  hideInlinePreview = false,
  compactColumns = false,
  onSave,
  onCancel,
  onDelete,
  onPreview,
  onDraftChange,
  onAutoSaveCoverImage,
  submitTriggerRef,
  onDirtyChange,
}) => {
  const effectiveCategories = useMemo(
    () => getEffectiveCategories(categories),
    [categories]
  );
  const [draft, setDraft] = useState<CmsArticle>(article);
  const [localError, setLocalError] = useState<string | null>(null);
  const [coverImgBroken, setCoverImgBroken] = useState(false);
  const [coverSaveState, setCoverSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [coverSaveMessage, setCoverSaveMessage] = useState<string | null>(null);
  const [pendingRecoveryDraft, setPendingRecoveryDraft] = useState<CmsArticle | null>(null);
  const initialSnapshotRef = useRef<string>('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [mode, setMode] = useState<EditorTabMode>('visual');
  const [showLivePreview, setShowLivePreview] = useState(false);
  const [textBuffer, setTextBuffer] = useState<string>(() =>
    (article.body || []).join('\n\n')
  );
  const [showRowTwo, setShowRowTwo] = useState(true);
  const [blockFormat, setBlockFormat] = useState<BlockFormatOption>('p');
  const [showTranslationsBox, setShowTranslationsBox] = useState(false);
  const [translationLangTab, setTranslationLangTab] = useState<TranslationLang>('en');
  const [translatingTarget, setTranslatingTarget] = useState<'all' | TranslationLang | null>(null);
  const [translateNotice, setTranslateNotice] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Permalink state
  const [editingSlug, setEditingSlug] = useState(false);
  const [slugInput, setSlugInput] = useState(article.id);
  const [copiedLink, setCopiedLink] = useState(false);

  // Add Media panel state
  const [showMediaPanel, setShowMediaPanel] = useState(false);
  const [mediaUrlInput, setMediaUrlInput] = useState<string>(
    CURATED_EDITORIAL_IMAGES[0].path
  );
  const [mediaCaptionInput, setMediaCaptionInput] = useState('');
  const [mediaError, setMediaError] = useState<string | null>(null);

  // Insert Link popover state
  const [showLinkPopover, setShowLinkPopover] = useState(false);
  const [linkUrlInput, setLinkUrlInput] = useState('https://');
  const [linkTextInput, setLinkTextInput] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);

  // Collapsible optional sections
  const [openExcerpt, setOpenExcerpt] = useState(
    Boolean(article.leadHeading || article.excerpt)
  );
  const [openLyrics, setOpenLyrics] = useState(
    article.category === 'LYRICS' ||
      Boolean(article.originalLyrics?.length || article.thaiLyrics?.length)
  );
  const [openExtras, setOpenExtras] = useState(
    Boolean(article.callouts?.length || article.bulletHighlights?.length)
  );

  // Featured cover image quick URL toggle
  const [showCoverPicker, setShowCoverPicker] = useState(false);

  // Visual editor DOM + saved Selection range
  const editorRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const lastArticleKeyRef = useRef<string>('');

  // Sync ONLY when switching to a different article (never wipe active unsaved edits on parent re-render)
  useEffect(() => {
    const nextKey = `${article.id}::${isNew ? 'new' : 'edit'}`;
    if (lastArticleKeyRef.current === nextKey) return;

    setDraft(article);
    setLocalError(null);
    setCoverImgBroken(false);
    setCoverSaveState('idle');
    setCoverSaveMessage(null);
    setSlugInput(article.id);
    setEditingSlug(false);
    setTextBuffer((article.body || []).join('\n\n'));
    setOpenExcerpt(Boolean(article.leadHeading || article.excerpt));
    setOpenLyrics(
      article.category === 'LYRICS' ||
        Boolean(article.originalLyrics?.length || article.thaiLyrics?.length)
    );
    setOpenExtras(
      Boolean(article.callouts?.length || article.bulletHighlights?.length)
    );

    initialSnapshotRef.current = JSON.stringify({
      title: article.title,
      category: article.category,
      status: article.status,
      author: article.author,
      date: article.date,
      readTime: article.readTime,
      image: article.image || '',
      inlineImage: article.inlineImage || '',
      inlineCaption: article.inlineCaption || '',
      heroBgText: article.heroBgText || '',
      leadHeading: article.leadHeading || '',
      excerpt: article.excerpt || '',
      body: article.body || [''],
    });

    // Check if there is an unsaved local draft backup from a prior accidental close/refresh
    try {
      const storageKey = `pfd_unsaved_draft_v1:${article.id}`;
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { savedAt?: number; draft?: CmsArticle };
        if (parsed?.draft && typeof parsed.draft === 'object' && parsed.draft.id === article.id) {
          const parsedSig = JSON.stringify({
            title: parsed.draft.title,
            category: parsed.draft.category,
            status: parsed.draft.status,
            author: parsed.draft.author,
            date: parsed.draft.date,
            readTime: parsed.draft.readTime,
            image: parsed.draft.image || '',
            inlineImage: parsed.draft.inlineImage || '',
            inlineCaption: parsed.draft.inlineCaption || '',
            heroBgText: parsed.draft.heroBgText || '',
            leadHeading: parsed.draft.leadHeading || '',
            excerpt: parsed.draft.excerpt || '',
            body: parsed.draft.body || [''],
          });
          setPendingRecoveryDraft(parsedSig !== initialSnapshotRef.current ? parsed.draft : null);
        } else {
          setPendingRecoveryDraft(null);
        }
      } else {
        setPendingRecoveryDraft(null);
      }
    } catch {
      setPendingRecoveryDraft(null);
    }

    if (editorRef.current) {
      populateEditorFromBody(editorRef.current, article.body || ['']);
    }
    lastArticleKeyRef.current = nextKey;
  }, [article, isNew]);

  // Repopulate visual DOM whenever entering Visual mode
  useEffect(() => {
    if (mode === 'visual' && editorRef.current) {
      populateEditorFromBody(editorRef.current, draft.body || ['']);
    }
  }, [mode]);

  const saveSelection = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !editorRef.current) return;
    const range = sel.getRangeAt(0);
    if (editorRef.current.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  };

  const restoreSelection = () => {
    const sel = window.getSelection();
    if (!sel || !editorRef.current) return;
    editorRef.current.focus();
    if (savedRangeRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  const syncVisualToDraft = (): string[] => {
    if (!editorRef.current) return draft.body || [''];
    const parsed = editorDomToBodyArray(editorRef.current);
    const nextBody = parsed.length > 0 ? parsed : [''];
    setDraft((prev) => ({ ...prev, body: nextBody }));
    return nextBody;
  };

  const handleModeSwitch = (nextMode: EditorTabMode) => {
    if (nextMode === mode) return;
    if (mode === 'visual') {
      const synced = syncVisualToDraft();
      setTextBuffer(synced.join('\n\n'));
    } else {
      const blocks = textBuffer
        .split(/\n{2,}/)
        .map((b) => b.trim())
        .filter(Boolean)
        .slice(0, 80);
      const nextBody = blocks.length > 0 ? blocks : [''];
      setDraft((prev) => ({ ...prev, body: nextBody }));
    }
    setMode(nextMode);
  };

  const updateToolbarBlockState = () => {
    saveSelection();
    try {
      const val = (document.queryCommandValue('formatBlock') || '').toLowerCase();
      if (val.includes('h2')) setBlockFormat('h2');
      else if (val.includes('h3')) setBlockFormat('h3');
      else if (val.includes('blockquote')) setBlockFormat('blockquote');
      else setBlockFormat('p');
    } catch {
      // Ignore browser command query quirks
    }
  };

  const runVisualCommand = (command: string, value?: string) => {
    if (mode !== 'visual') return;
    restoreSelection();
    document.execCommand(command, false, value);
    saveSelection();
    updateToolbarBlockState();
    syncVisualToDraft();
  };

  const handleBlockFormatChange = (next: BlockFormatOption) => {
    setBlockFormat(next);
    if (mode === 'visual') {
      const tag = next === 'blockquote' ? 'BLOCKQUOTE' : next.toUpperCase();
      runVisualCommand('formatBlock', tag);
    } else {
      const prefix =
        next === 'h2' ? '## ' : next === 'h3' ? '### ' : next === 'blockquote' ? '> ' : '';
      if (!prefix) return;
      setTextBuffer((prev) => (prev ? `${prev}\n\n${prefix}` : prefix));
    }
  };

  const handleOpenLinkPopover = () => {
    saveSelection();
    setLinkError(null);
    const sel = window.getSelection();
    const selectedText = sel ? sel.toString().trim() : '';
    setLinkTextInput(selectedText);
    setLinkUrlInput('https://');
    setShowLinkPopover((prev) => !prev);
  };

  const handleApplyLink = () => {
    const cleanUrl = linkUrlInput.trim();
    if (!isSafeMediaUrl(cleanUrl)) {
      setLinkError('กรุณาใส่ลิงก์ที่ขึ้นต้นด้วย https:// หรือ / เท่านั้น');
      return;
    }

    if (mode === 'visual') {
      restoreSelection();
      const sel = window.getSelection();
      const label = linkTextInput.trim() || sel?.toString().trim() || cleanUrl;
      if (sel && sel.isCollapsed) {
        const a = document.createElement('a');
        a.setAttribute('href', cleanUrl);
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
        a.textContent = label;
        const range = sel.getRangeAt(0);
        range.insertNode(a);
        range.setStartAfter(a);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      } else {
        document.execCommand('createLink', false, cleanUrl);
      }
      syncVisualToDraft();
    } else {
      const label = linkTextInput.trim() || cleanUrl;
      const md = `[${label}](${cleanUrl})`;
      setTextBuffer((prev) => (prev ? `${prev} ${md}` : md));
    }
    setShowLinkPopover(false);
    setLinkError(null);
  };

  const handleInsertMediaIntoBody = () => {
    const cleanSrc = mediaUrlInput.trim();
    if (!isSafeMediaUrl(cleanSrc)) {
      setMediaError('กรุณาใส่ลิงก์รูปภาพที่ขึ้นต้นด้วย https:// หรือ /');
      return;
    }
    const alt = mediaCaptionInput.trim() || 'Editorial Photo';
    setMediaError(null);

    if (mode === 'visual' && editorRef.current) {
      restoreSelection();
      const figureP = document.createElement('p');
      figureP.setAttribute('data-media', 'true');
      const img = document.createElement('img');
      img.setAttribute('src', cleanSrc);
      img.setAttribute('alt', alt);
      img.setAttribute('referrerpolicy', 'no-referrer');
      figureP.appendChild(img);

      const sel = window.getSelection();
      if (
        sel &&
        sel.rangeCount > 0 &&
        editorRef.current.contains(sel.getRangeAt(0).commonAncestorContainer)
      ) {
        const range = sel.getRangeAt(0);
        range.collapse(false);
        range.insertNode(figureP);
        const afterP = document.createElement('p');
        afterP.appendChild(document.createElement('br'));
        figureP.after(afterP);
        range.setStart(afterP, 0);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      } else {
        editorRef.current.appendChild(figureP);
      }
      syncVisualToDraft();
    } else {
      const md = `![${alt}](${cleanSrc})`;
      const nextText = textBuffer ? `${textBuffer}\n\n${md}` : md;
      setTextBuffer(nextText);
    }

    setShowMediaPanel(false);
    setMediaCaptionInput('');
  };

  const handleSetMediaAsCover = () => {
    const cleanSrc = mediaUrlInput.trim();
    if (!isSafeMediaUrl(cleanSrc)) {
      setMediaError('กรุณาใส่ลิงก์รูปภาพที่ขึ้นต้นด้วย https:// หรือ /');
      return;
    }
    setMediaError(null);
    setDraft((prev) => ({
      ...prev,
      image: cleanSrc,
      inlineImage: cleanSrc,
      inlineCaption: mediaCaptionInput.trim() || prev.inlineCaption,
    }));
    setShowMediaPanel(false);
  };

  const buildPreparedDraft = (): CmsArticle => {
    let latestBody: string[];
    if (mode === 'visual' && editorRef.current) {
      latestBody = editorDomToBodyArray(editorRef.current);
    } else {
      latestBody = textBuffer
        .split(/\n{2,}/)
        .map((b) => b.trim())
        .filter(Boolean)
        .slice(0, 80);
    }

    if (latestBody.length === 0) {
      latestBody = [''];
    }

    // Auto-derive concise excerpt from first plain paragraph if left blank
    let finalExcerpt = draft.excerpt.trim();
    if (!finalExcerpt) {
      const firstPlain =
        latestBody.map(stripMarkdownForExcerpt).find((s) => s.length > 0) ||
        draft.title.trim();
      finalExcerpt = firstPlain.slice(0, 220);
    }

    return {
      ...draft,
      body: latestBody,
      excerpt: finalExcerpt.slice(0, 500),
    };
  };

  const clearSavedDraftBackup = (targetId: string) => {
    try {
      window.localStorage.removeItem(`pfd_unsaved_draft_v1:${targetId}`);
    } catch {
      // Ignore storage quota errors
    }
  };

  const executeSave = async () => {
    const prepared = buildPreparedDraft();
    if (!prepared.title.trim()) {
      setLocalError('กรุณากรอกชื่อเรื่องบทความก่อนบันทึก');
      return;
    }
    if (!prepared.date.trim()) {
      setLocalError('กรุณากรอกวันที่เผยแพร่บทความก่อนบันทึก');
      return;
    }
    const rawImg = (prepared.image || '').trim();
    if (
      rawImg &&
      !isSafeMediaUrl(rawImg)
    ) {
      setLocalError('ลิงก์รูปปกไม่ถูกต้อง กรุณาใช้ลิงก์ที่ขึ้นต้นด้วย https:// หรือ / เท่านั้น');
      return;
    }
    setLocalError(null);
    await onSave(prepared);
    clearSavedDraftBackup(article.id);
    clearSavedDraftBackup(prepared.id);
    initialSnapshotRef.current = JSON.stringify({
      title: prepared.title,
      category: prepared.category,
      status: prepared.status,
      author: prepared.author,
      date: prepared.date,
      readTime: prepared.readTime,
      image: prepared.image || '',
      inlineImage: prepared.inlineImage || '',
      inlineCaption: prepared.inlineCaption || '',
      heroBgText: prepared.heroBgText || '',
      leadHeading: prepared.leadHeading || '',
      excerpt: prepared.excerpt || '',
      body: prepared.body || [''],
    });
    setPendingRecoveryDraft(null);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeSave();
  };

  useEffect(() => {
    if (!submitTriggerRef) return;
    submitTriggerRef.current = () => {
      void executeSave();
    };
    return () => {
      submitTriggerRef.current = null;
    };
  });

  const handleCopyPermalink = async () => {
    const url = getArticleShareUrl(draft.id);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard blocked in sandboxed iframe — safe no-op
    }
  };

  const handleApplySlug = () => {
    const cleaned = slugInput
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 120);
    if (cleaned) {
      setDraft((prev) => ({ ...prev, id: cleaned }));
      setSlugInput(cleaned);
    } else {
      setSlugInput(draft.id);
    }
    setEditingSlug(false);
  };

  const preparedLiveDraft = useMemo<CmsArticle>(() => {
    const activeBody =
      mode === 'text'
        ? textBuffer
            .split(/\n{2,}/)
            .map((b) => b.trim())
            .filter(Boolean)
            .slice(0, 80)
        : draft.body || [''];

    const normalizedBody = activeBody.length > 0 ? activeBody : [''];
    let finalExcerpt = draft.excerpt.trim();
    if (!finalExcerpt) {
      const firstPlain =
        normalizedBody.map(stripMarkdownForExcerpt).find((s) => s.length > 0) ||
        draft.title.trim();
      finalExcerpt = firstPlain.slice(0, 220);
    }
    return {
      ...draft,
      body: normalizedBody,
      excerpt: finalExcerpt.slice(0, 500),
    };
  }, [draft, mode, textBuffer]);

  useEffect(() => {
    onDraftChange?.(preparedLiveDraft);
  }, [preparedLiveDraft, onDraftChange]);

  const currentSig = useMemo(
    () =>
      JSON.stringify({
        title: preparedLiveDraft.title,
        category: preparedLiveDraft.category,
        status: preparedLiveDraft.status,
        author: preparedLiveDraft.author,
        date: preparedLiveDraft.date,
        readTime: preparedLiveDraft.readTime,
        image: preparedLiveDraft.image || '',
        inlineImage: preparedLiveDraft.inlineImage || '',
        inlineCaption: preparedLiveDraft.inlineCaption || '',
        heroBgText: preparedLiveDraft.heroBgText || '',
        leadHeading: preparedLiveDraft.leadHeading || '',
        excerpt: preparedLiveDraft.excerpt || '',
        body: preparedLiveDraft.body || [''],
      }),
    [preparedLiveDraft]
  );

  const isDirty = Boolean(initialSnapshotRef.current && currentSig !== initialSnapshotRef.current);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  // Debounced localStorage backup of unsaved edits so closing/refreshing never loses work
  useEffect(() => {
    if (!isDirty) return;
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(
          `pfd_unsaved_draft_v1:${article.id}`,
          JSON.stringify({ savedAt: Date.now(), draft: preparedLiveDraft })
        );
      } catch {
        // Ignore storage quota errors
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [article.id, isDirty, preparedLiveDraft]);

  const stats = useMemo(() => {
    const blocks = (preparedLiveDraft.body || []).filter(
      (s) => s.trim().length > 0
    );
    const plain = blocks.map(stripMarkdownForExcerpt).join(' ').trim();
    const chars = plain.length;
    const words = plain ? plain.split(/\s+/).length : 0;
    return { blocks: blocks.length, chars, words };
  }, [preparedLiveDraft.body]);

  const combinedError = localError || errorMsg;

  return (
    <form id={formId} noValidate onSubmit={handleFormSubmit} className="space-y-5">
      {pendingRecoveryDraft && (
        <div className="px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
          <span>พบฉบับร่างและรูปภาพที่คุณแก้ค้างไว้ล่าสุดในเครื่องนี้</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setDraft(pendingRecoveryDraft);
                setTextBuffer((pendingRecoveryDraft.body || []).join('\n\n'));
                if (editorRef.current && mode === 'visual') {
                  populateEditorFromBody(editorRef.current, pendingRecoveryDraft.body || ['']);
                }
                setPendingRecoveryDraft(null);
              }}
              className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold cursor-pointer"
            >
              กู้คืนฉบับร่าง
            </button>
            <button
              type="button"
              onClick={() => {
                clearSavedDraftBackup(article.id);
                setPendingRecoveryDraft(null);
              }}
              className="px-2.5 py-1 rounded-lg border border-amber-300 text-amber-900 hover:bg-amber-100 font-medium cursor-pointer"
            >
              ละทิ้ง
            </button>
          </div>
        </div>
      )}

      {combinedError && (
        <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {combinedError}
        </div>
      )}

      {/* WordPress Classic Workspace */}
      <div
        className={
          compactColumns
            ? 'space-y-6'
            : 'flex flex-col lg:flex-row gap-6 items-start'
        }
      >
        {/* ============================================================
         * LEFT MAIN COLUMN: Title + Permalink + Add Media + Toolbar + Content
         * ============================================================ */}
        <div className="flex-1 min-w-0 w-full space-y-4">
          {/* 1. TITLE INPUT (ชื่อเรื่อง) */}
          <div className="space-y-2">
            <input
              type="text"
              required
              maxLength={240}
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              placeholder="เพิ่มชื่อเรื่อง (เช่น 10 บทเรียน จาก Agust D สู่ D-DAY)..."
              className="w-full px-4 py-3 rounded-xl bg-white border border-neutral-200 text-lg sm:text-[21px] font-semibold text-[#111111] placeholder:text-neutral-400 focus:outline-none focus:border-[#7C3AED] focus:ring-2 focus:ring-[#7C3AED]/15 shadow-2xs transition-colors"
            />

            {/* 2. PERMALINK ROW (URL) */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600 px-0.5">
              <span className="font-semibold text-neutral-700">Permalink:</span>
              {editingSlug && isNew ? (
                <div className="inline-flex flex-wrap items-center gap-1.5">
                  <span className="text-neutral-500 font-mono text-[11px]">
                    {SHARE_BASE_URL}/
                  </span>
                  <input
                    type="text"
                    value={slugInput}
                    maxLength={120}
                    onChange={(e) => setSlugInput(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-[#7C3AED] bg-white text-[11px] font-mono text-[#111111] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplySlug}
                    className="px-2.5 py-1 rounded-lg bg-[#7C3AED] text-white text-[11px] font-semibold hover:bg-[#6D28D9] transition-colors cursor-pointer"
                  >
                    ตกลง
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSlugInput(draft.id);
                      setEditingSlug(false);
                    }}
                    className="px-2.5 py-1 rounded-lg border border-neutral-200 bg-white text-[11px] text-neutral-600 hover:bg-neutral-50 transition-colors cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                </div>
              ) : (
                <>
                  <span className="font-mono text-[11px] sm:text-xs text-[#5B21B6] underline underline-offset-2 break-all">
                    {getArticleShareUrl(draft.id)}
                  </span>
                  {isNew && (
                    <button
                      type="button"
                      onClick={() => {
                        setSlugInput(draft.id);
                        setEditingSlug(true);
                      }}
                      className="px-2.5 py-0.5 rounded-lg border border-neutral-200 bg-white hover:border-[#7C3AED] hover:text-[#7C3AED] text-[11px] font-medium text-neutral-700 transition-colors cursor-pointer"
                    >
                      Edit
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCopyPermalink}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border border-neutral-200 bg-white hover:border-[#7C3AED] hover:text-[#7C3AED] text-[11px] font-medium text-neutral-700 transition-colors cursor-pointer"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span>คัดลอกแล้ว</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>คัดลอกลิงก์</span>
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* 3. ADD MEDIA BUTTON + VISUAL/TEXT MODE TABS */}
          <div className="space-y-0">
            <div className="flex flex-wrap items-end justify-between gap-2 pb-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowMediaPanel((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                    showMediaPanel
                      ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                      : 'bg-white text-[#7C3AED] border-neutral-200 hover:border-[#7C3AED] hover:bg-[#FAF8FF]'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Add Media</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {!hideInlinePreview && (
                  <button
                    type="button"
                    onClick={() => setShowLivePreview((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      showLivePreview
                        ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                        : 'bg-white text-[#7C3AED] border-purple-200 hover:bg-[#FAF8FF]'
                    }`}
                  >
                    <Columns2 className="w-3.5 h-3.5" />
                    <span>พรีวิวเรียลทาม</span>
                  </button>
                )}
                <div className="inline-flex items-center p-0.5 rounded-lg bg-neutral-200/70">
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('visual')}
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      mode === 'visual'
                        ? 'bg-white text-[#111111] shadow-2xs'
                        : 'text-neutral-600 hover:text-[#111111]'
                    }`}
                  >
                    Visual
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('text')}
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      mode === 'text'
                        ? 'bg-white text-[#111111] shadow-2xs'
                        : 'text-neutral-600 hover:text-[#111111]'
                    }`}
                  >
                    Text
                  </button>
                </div>
              </div>
            </div>

            {/* Inline Add Media Picker Panel */}
            <AnimatePresence initial={false}>
            {showMediaPanel && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.99 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="mb-3 p-4 rounded-xl bg-white border border-purple-200 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-[#111111] flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-[#7C3AED]" />
                    <span>แทรกรูปภาพในบทความ หรือตั้งเป็นรูปปก</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowMediaPanel(false)}
                    className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {mediaError && (
                  <div className="text-[11px] text-red-600 font-medium">
                    {mediaError}
                  </div>
                )}

                <ImageDeviceUploader
                  variant="panel"
                  buttonLabel="อัปโหลดรูปภาพจากเครื่อง (PocketBase)"
                  onUploaded={(uploadedUrl) => {
                    setMediaUrlInput(uploadedUrl);
                    setMediaError(null);
                  }}
                />

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {CURATED_EDITORIAL_IMAGES.map((img) => {
                    const active = mediaUrlInput === img.path;
                    return (
                      <button
                        key={img.path}
                        type="button"
                        onClick={() => setMediaUrlInput(img.path)}
                        title={img.label}
                        className={`relative aspect-[16/10] rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                          active
                            ? 'border-[#7C3AED] ring-2 ring-[#7C3AED]/25'
                            : 'border-neutral-200 hover:border-neutral-400'
                        }`}
                      >
                        <img
                          src={img.path}
                          alt={img.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>

                {isSafeMediaUrl(mediaUrlInput) && (
                  <div className="flex items-center gap-3 p-2 rounded-lg bg-[#FAF8FF] border border-purple-100">
                    <img
                      src={mediaUrlInput.trim()}
                      alt="ตัวอย่างรูปที่เลือก"
                      referrerPolicy="no-referrer"
                      className="w-16 h-11 rounded object-cover border border-neutral-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1 text-[11px] text-neutral-600 truncate">
                      {mediaUrlInput.trim()}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={mediaUrlInput}
                    onChange={(e) => setMediaUrlInput(e.target.value)}
                    placeholder="วางลิงก์รูป https://... หรือเลือกจากคลังด้านบน"
                    className="px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED] transition-colors"
                  />
                  <input
                    type="text"
                    value={mediaCaptionInput}
                    onChange={(e) => setMediaCaptionInput(e.target.value)}
                    placeholder="คำอธิบายใต้ภาพ / เครดิต (ไม่บังคับ)"
                    className="px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED] transition-colors"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleSetMediaAsCover}
                    className="px-3 py-1.5 rounded-lg border border-neutral-200 text-xs font-medium text-neutral-700 hover:border-[#7C3AED] hover:text-[#7C3AED] transition-colors cursor-pointer"
                  >
                    ตั้งเป็นรูปปกบทความ
                  </button>
                  <button
                    type="button"
                    onClick={handleInsertMediaIntoBody}
                    className="px-3.5 py-1.5 rounded-lg bg-[#7C3AED] text-white text-xs font-semibold hover:bg-[#6D28D9] transition-colors cursor-pointer"
                  >
                    แทรกลงในเนื้อเรื่อง
                  </button>
                </div>
              </motion.div>
            )}
            </AnimatePresence>

            {/* 4. CLASSIC DUAL-ROW TOOLBAR + CONTENT EDITOR CONTAINER */}
            <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden shadow-2xs">
              {/* Toolbar Surface */}
              <div className="bg-[#FAF8FF] border-b border-neutral-200 px-3 py-2 space-y-1.5 select-none">
                {/* Toolbar Row 1 */}
                <div className="flex flex-wrap items-center gap-1">
                  <select
                    aria-label="รูปแบบย่อหน้า"
                    value={blockFormat}
                    onChange={(e) =>
                      handleBlockFormatChange(e.target.value as BlockFormatOption)
                    }
                    className="h-7 px-2.5 rounded-lg border border-neutral-200 bg-white text-xs font-medium text-[#111111] focus:outline-none focus:border-[#7C3AED] cursor-pointer mr-1"
                  >
                    <option value="p">Paragraph</option>
                    <option value="h2">Heading 2</option>
                    <option value="h3">Heading 3</option>
                    <option value="blockquote">Quote</option>
                  </select>

                  <ToolbarBtn
                    title="ตัวหนา (Bold)"
                    onMouseDown={() =>
                      mode === 'visual'
                        ? runVisualCommand('bold')
                        : setTextBuffer((p) => `${p}**ตัวหนา**`)
                    }
                  >
                    <Bold className="w-3.5 h-3.5" />
                  </ToolbarBtn>

                  <ToolbarBtn
                    title="ตัวเอียง (Italic)"
                    onMouseDown={() =>
                      mode === 'visual'
                        ? runVisualCommand('italic')
                        : setTextBuffer((p) => `${p}*ตัวเอียง*`)
                    }
                  >
                    <Italic className="w-3.5 h-3.5" />
                  </ToolbarBtn>

                  <ToolbarDivider />

                  <ToolbarBtn
                    title="รายการแบบจุด (Bulleted List)"
                    onMouseDown={() =>
                      mode === 'visual'
                        ? runVisualCommand('insertUnorderedList')
                        : setTextBuffer((p) => (p ? `${p}\n\n- รายการ` : '- รายการ'))
                    }
                  >
                    <List className="w-3.5 h-3.5" />
                  </ToolbarBtn>

                  <ToolbarBtn
                    title="รายการแบบตัวเลข (Numbered List)"
                    onMouseDown={() =>
                      mode === 'visual'
                        ? runVisualCommand('insertOrderedList')
                        : setTextBuffer((p) => (p ? `${p}\n\n1. รายการ` : '1. รายการ'))
                    }
                  >
                    <ListOrdered className="w-3.5 h-3.5" />
                  </ToolbarBtn>

                  <ToolbarBtn
                    title="คำคม / อ้างอิง (Blockquote)"
                    onMouseDown={() => handleBlockFormatChange('blockquote')}
                  >
                    <Quote className="w-3.5 h-3.5" />
                  </ToolbarBtn>

                  <ToolbarDivider />

                  <ToolbarBtn
                    title="จัดชิดซ้าย"
                    onMouseDown={() => runVisualCommand('justifyLeft')}
                  >
                    <AlignLeft className="w-3.5 h-3.5" />
                  </ToolbarBtn>
                  <ToolbarBtn
                    title="จัดกึ่งกลาง"
                    onMouseDown={() => runVisualCommand('justifyCenter')}
                  >
                    <AlignCenter className="w-3.5 h-3.5" />
                  </ToolbarBtn>
                  <ToolbarBtn
                    title="จัดชิดขวา"
                    onMouseDown={() => runVisualCommand('justifyRight')}
                  >
                    <AlignRight className="w-3.5 h-3.5" />
                  </ToolbarBtn>

                  <ToolbarDivider />

                  <ToolbarBtn
                    title="แทรกหรือแก้ไขลิงก์"
                    active={showLinkPopover}
                    onMouseDown={handleOpenLinkPopover}
                  >
                    <Link2 className="w-3.5 h-3.5" />
                  </ToolbarBtn>

                  <ToolbarBtn
                    title="ลบลิงก์"
                    onMouseDown={() => runVisualCommand('unlink')}
                  >
                    <Unlink className="w-3.5 h-3.5" />
                  </ToolbarBtn>

                  <ToolbarBtn
                    title="เส้นคั่นแบ่งตอน (Divider)"
                    onMouseDown={() =>
                      mode === 'visual'
                        ? runVisualCommand('insertHorizontalRule')
                        : setTextBuffer((p) => (p ? `${p}\n\n---` : '---'))
                    }
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </ToolbarBtn>

                  <ToolbarDivider />

                  <ToolbarBtn
                    title="แสดง/ซ่อนแถบเครื่องมือแถวที่ 2 (Toolbar Toggle)"
                    active={showRowTwo}
                    onMouseDown={() => setShowRowTwo((prev) => !prev)}
                  >
                    <PanelTop className="w-3.5 h-3.5" />
                  </ToolbarBtn>
                </div>

                {/* Toolbar Row 2 */}
                {showRowTwo && (
                  <div className="flex flex-wrap items-center gap-1 pt-1.5 border-t border-purple-100/80">
                    <ToolbarBtn
                      title="ขีดฆ่า (Strikethrough)"
                      onMouseDown={() =>
                        mode === 'visual'
                          ? runVisualCommand('strikeThrough')
                          : setTextBuffer((p) => `${p}~~ข้อความ~~`)
                      }
                    >
                      <Strikethrough className="w-3.5 h-3.5" />
                    </ToolbarBtn>

                    <ToolbarBtn
                      title="ล้างการจัดรูปแบบ (Clear Formatting)"
                      onMouseDown={() => runVisualCommand('removeFormat')}
                    >
                      <RemoveFormatting className="w-3.5 h-3.5" />
                    </ToolbarBtn>

                    <ToolbarDivider />

                    <ToolbarBtn
                      title="ลดระยะเยื้อง"
                      onMouseDown={() => runVisualCommand('outdent')}
                    >
                      <IndentDecrease className="w-3.5 h-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn
                      title="เพิ่มระยะเยื้อง"
                      onMouseDown={() => runVisualCommand('indent')}
                    >
                      <IndentIncrease className="w-3.5 h-3.5" />
                    </ToolbarBtn>

                    <ToolbarDivider />

                    <ToolbarBtn
                      title="ย้อนกลับ (Undo)"
                      onMouseDown={() => runVisualCommand('undo')}
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn
                      title="ทำซ้ำ (Redo)"
                      onMouseDown={() => runVisualCommand('redo')}
                    >
                      <Redo2 className="w-3.5 h-3.5" />
                    </ToolbarBtn>
                  </div>
                )}

                {/* Inline Link Popover */}
                <AnimatePresence initial={false}>
                {showLinkPopover && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="mt-1.5 p-2.5 rounded-lg bg-white border border-purple-200 flex flex-wrap items-center gap-2"
                  >
                    <input
                      type="text"
                      value={linkUrlInput}
                      onChange={(e) => setLinkUrlInput(e.target.value)}
                      placeholder="https://www.prizefordice.com/..."
                      className="flex-1 min-w-[180px] px-2.5 py-1.5 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                    />
                    <input
                      type="text"
                      value={linkTextInput}
                      onChange={(e) => setLinkTextInput(e.target.value)}
                      placeholder="ข้อความที่แสดง (ถ้ามี)"
                      className="w-40 px-2.5 py-1.5 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                    />
                    <button
                      type="button"
                      onClick={handleApplyLink}
                      className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white text-xs font-semibold hover:bg-[#6D28D9] transition-colors cursor-pointer"
                    >
                      แทรกลิงก์
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowLinkPopover(false)}
                      className="px-2.5 py-1.5 rounded-lg border border-neutral-200 text-xs text-neutral-600 hover:bg-neutral-50 transition-colors cursor-pointer"
                    >
                      ปิด
                    </button>
                    {linkError && (
                      <div className="w-full text-[11px] text-red-600">
                        {linkError}
                      </div>
                    )}
                  </motion.div>
                )}
                </AnimatePresence>
              </div>

              {/* 5. UNIFIED CONTENT AREA (เนื้อเรื่อง) */}
              {mode === 'visual' ? (
                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  onInput={() => {
                    saveSelection();
                    syncVisualToDraft();
                  }}
                  onKeyUp={updateToolbarBlockState}
                  onMouseUp={updateToolbarBlockState}
                  onBlur={syncVisualToDraft}
                  aria-label="เนื้อเรื่องบทความ"
                  className="min-h-[380px] sm:min-h-[440px] max-h-[68vh] overflow-y-auto px-5 py-4 text-[15px] leading-[1.85] text-[#111111] focus:outline-none [&_p]:mb-3 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mt-5 [&_h2]:mb-2.5 [&_h2]:text-[#111111] [&_h3]:text-xl [&_h3]:font-bold [&_h3]:mt-4 [&_h3]:mb-2 [&_h3]:text-[#111111] [&_blockquote]:rounded-xl [&_blockquote]:border [&_blockquote]:border-purple-200 [&_blockquote]:bg-[#FAF8FF] [&_blockquote]:px-4 [&_blockquote]:py-3 [&_blockquote]:my-3 [&_blockquote]:italic [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:my-3 [&_li]:mb-1 [&_a]:text-[#7C3AED] [&_a]:underline [&_hr]:my-5 [&_hr]:border-neutral-200 [&_img]:rounded-xl [&_img]:max-h-80 [&_img]:w-auto [&_img]:my-3 [&_img]:border [&_img]:border-neutral-200"
                />
              ) : (
                <textarea
                  value={textBuffer}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTextBuffer(val);
                    const blocks = val
                      .split(/\n{2,}/)
                      .map((b) => b.trim())
                      .filter(Boolean)
                      .slice(0, 80);
                    setDraft((prev) => ({
                      ...prev,
                      body: blocks.length > 0 ? blocks : [''],
                    }));
                  }}
                  placeholder="เขียนเนื้อเรื่องบทความที่นี่... เว้น 1 บรรทัดว่างเพื่อขึ้นย่อหน้าใหม่ (รองรับ ## หัวข้อ, > คำคม, - รายการ, **ตัวหนา**)"
                  className="w-full min-h-[380px] sm:min-h-[440px] px-5 py-4 font-mono text-xs sm:text-[13px] leading-[1.8] text-[#111111] bg-white focus:outline-none resize-y"
                />
              )}

              {/* Bottom Status Bar */}
              <div className="bg-[#FAF8FF] border-t border-neutral-200 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500">
                <span>
                  จำนวนย่อหน้า: <strong className="text-[#111111]">{stats.blocks}</strong>{' '}
                  • ตัวอักษร: <strong className="text-[#111111]">{stats.chars}</strong>
                </span>
                <span className="hidden sm:inline">
                  เขียนต่อเนื่องได้ในช่องเดียว — กด Enter เพื่อขึ้นย่อหน้าใหม่
                </span>
              </div>
            </div>

            {/* Real-Time Live Split Preview Panel */}
            <AnimatePresence initial={false}>
              {!hideInlinePreview && showLivePreview && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.99 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="mt-4 rounded-xl border border-[#7C3AED]/35 bg-white shadow-sm overflow-hidden"
                >
                  <div className="px-4 py-2.5 bg-[#FAF8FF] border-b border-purple-100 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#5B21B6]">
                      <Eye className="w-4 h-4 text-[#7C3AED]" />
                      <span>ตัวอย่างแบบเรียลทาม (อัปเดตทันทีตามที่พิมพ์)</span>
                    </div>
                    <span className="text-[11px] text-neutral-500">
                      หมวด: <strong className="text-[#111111]">{preparedLiveDraft.category}</strong>
                    </span>
                  </div>

                  <div className="p-5 sm:p-7 space-y-6 max-h-[520px] overflow-y-auto overscroll-contain">
                    {/* Live Homepage Card Preview */}
                    <div className="p-3.5 rounded-xl bg-[#FAFAFA] border border-neutral-200 flex items-center gap-4">
                      <div className="w-28 sm:w-36 aspect-[16/10] rounded-lg overflow-hidden bg-neutral-200 shrink-0">
                        <img
                          src={preparedLiveDraft.image || CURATED_EDITORIAL_IMAGES[0].path}
                          alt={preparedLiveDraft.title || 'Preview'}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#7C3AED]">
                          ตัวอย่างการ์ดหน้าแรก · {preparedLiveDraft.category}
                        </div>
                        <div className="text-sm sm:text-base font-bold text-[#111111] line-clamp-2">
                          {preparedLiveDraft.title || 'ยังไม่ได้ใส่ชื่อเรื่อง...'}
                        </div>
                        <div className="text-[11px] text-neutral-500">
                          {preparedLiveDraft.author} · {preparedLiveDraft.date} · {preparedLiveDraft.readTime}
                        </div>
                      </div>
                    </div>

                    {/* Live Full Article Reading Preview */}
                    <div className="space-y-4">
                      <div className="space-y-2 border-b border-neutral-200 pb-4">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7C3AED]">
                          {preparedLiveDraft.category}
                        </div>
                        <h3 className="text-xl sm:text-2xl font-bold text-[#111111] leading-snug">
                          {preparedLiveDraft.title || 'ชื่อเรื่องบทความของคุณ'}
                        </h3>
                        <p className="text-sm text-neutral-600 leading-relaxed">
                          {preparedLiveDraft.leadHeading || preparedLiveDraft.excerpt}
                        </p>
                      </div>

                      <div className="space-y-4 text-sm sm:text-[15px] text-[#27272A] leading-[1.85]">
                        {renderRichBodyBlocks(preparedLiveDraft.body)}
                      </div>

                      {(preparedLiveDraft.originalLyrics?.length ||
                        preparedLiveDraft.thaiLyrics?.length) ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                          {preparedLiveDraft.originalLyrics?.length ? (
                            <div className="p-4 rounded-lg bg-[#FAF8FF] border border-purple-100 space-y-2">
                              <div className="text-[11px] font-semibold uppercase text-neutral-500">
                                Original Lyrics
                              </div>
                              {preparedLiveDraft.originalLyrics.map((blk, i) => (
                                <div key={i} className="space-y-1">
                                  <div className="text-xs font-semibold text-[#7C3AED]">{blk.label}</div>
                                  {blk.lines.map((line, lIdx) => (
                                    <p key={lIdx} className="text-xs text-neutral-800">{line}</p>
                                  ))}
                                </div>
                              ))}
                            </div>
                          ) : null}
                          {preparedLiveDraft.thaiLyrics?.length ? (
                            <div className="p-4 rounded-lg bg-[#FAF8FF] border border-purple-100 space-y-2">
                              <div className="text-[11px] font-semibold uppercase text-neutral-500">
                                คำแปลภาษาไทย
                              </div>
                              {preparedLiveDraft.thaiLyrics.map((blk, i) => (
                                <div key={i} className="space-y-1">
                                  <div className="text-xs font-semibold text-[#7C3AED]">{blk.label}</div>
                                  {blk.lines.map((line, lIdx) => (
                                    <p key={lIdx} className="text-xs text-[#111111]">{line}</p>
                                  ))}
                                </div>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 6. COLLAPSIBLE OPTIONAL EDITORIAL PANELS */}
          <div className="space-y-3 pt-1">
            {/* Accordion 1: Excerpt & Lead Heading */}
            <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden shadow-2xs">
              <button
                type="button"
                onClick={() => setOpenExcerpt((prev) => !prev)}
                className="w-full px-4 py-3 bg-[#FAF8FF] flex items-center justify-between text-xs font-bold text-[#111111] hover:bg-purple-50/70 transition-colors cursor-pointer"
              >
                <span>คำโปรยสรุป &amp; พาดหัวรอง (Excerpt / Lead Heading)</span>
                {openExcerpt ? (
                  <ChevronDown className="w-4 h-4 text-[#7C3AED]" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-neutral-500" />
                )}
              </button>
              {openExcerpt && (
                <div className="p-4 space-y-3 border-t border-neutral-200">
                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                      พาดหัวรองตัวใหญ่เหนือเนื้อหา (Lead Heading)
                    </label>
                    <input
                      type="text"
                      maxLength={320}
                      value={draft.leadHeading || ''}
                      onChange={(e) =>
                        setDraft({ ...draft, leadHeading: e.target.value })
                      }
                      placeholder="เว้นว่างได้ ระบบจะใช้คำโปรยสรุปแทน..."
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-neutral-600 mb-1">
                      คำโปรยสรุปหน้าแรก (Excerpt — หากเว้นว่างจะดึงจากย่อหน้าแรกอัตโนมัติ)
                    </label>
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={draft.excerpt}
                      onChange={(e) =>
                        setDraft({ ...draft, excerpt: e.target.value })
                      }
                      placeholder="คำโปรยสั้นๆ สำหรับการ์ดบนหน้าแรก..."
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Accordion 2: Bilingual Lyrics */}
            <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden shadow-2xs">
              <button
                type="button"
                onClick={() => setOpenLyrics((prev) => !prev)}
                className="w-full px-4 py-3 bg-[#FAF8FF] flex items-center justify-between text-xs font-bold text-[#111111] hover:bg-purple-50/70 transition-colors cursor-pointer"
              >
                <span>เนื้อเพลงสองภาษา (Original &amp; คำแปลภาษาไทย — สำหรับบทความเพลง)</span>
                {openLyrics ? (
                  <ChevronDown className="w-4 h-4 text-[#7C3AED]" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-neutral-500" />
                )}
              </button>
              {openLyrics && (
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-neutral-200">
                  <LyricsBlockEditor
                    title="Original Lyrics"
                    blocks={draft.originalLyrics || []}
                    onChange={(next) =>
                      setDraft({ ...draft, originalLyrics: next })
                    }
                  />
                  <LyricsBlockEditor
                    title="คำแปลภาษาไทย"
                    blocks={draft.thaiLyrics || []}
                    onChange={(next) => setDraft({ ...draft, thaiLyrics: next })}
                  />
                </div>
              )}
            </div>

            {/* Accordion 3: ICYMI Callouts & Bullet Highlights */}
            <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden shadow-2xs">
              <button
                type="button"
                onClick={() => setOpenExtras((prev) => !prev)}
                className="w-full px-4 py-3 bg-[#FAF8FF] flex items-center justify-between text-xs font-bold text-[#111111] hover:bg-purple-50/70 transition-colors cursor-pointer"
              >
                <span>กล่องข้อความเด่น (ICYMI Callouts) &amp; จุดเน้นท้ายบทความ</span>
                {openExtras ? (
                  <ChevronDown className="w-4 h-4 text-[#7C3AED]" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-neutral-500" />
                )}
              </button>
              {openExtras && (
                <div className="p-4 space-y-5 border-t border-neutral-200">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#111111]">
                        กล่องข้อความเด่น (ICYMI Callouts)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            callouts: [
                              ...(draft.callouts || []),
                              { title: 'ICYMI: ', body: '' },
                            ],
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-neutral-200 bg-white text-[11px] font-medium hover:border-[#7C3AED] hover:text-[#7C3AED] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>เพิ่ม Callout</span>
                      </button>
                    </div>
                    {(draft.callouts || []).map((c, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-[#FAF8FF] border border-purple-100 space-y-2"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={c.title}
                            onChange={(e) => {
                              const next = [...(draft.callouts || [])];
                              next[idx] = { ...next[idx], title: e.target.value };
                              setDraft({ ...draft, callouts: next });
                            }}
                            placeholder="หัวข้อ Callout"
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white text-xs font-medium focus:outline-none focus:border-[#7C3AED]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                callouts: (draft.callouts || []).filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={c.body}
                          onChange={(e) => {
                            const next = [...(draft.callouts || [])];
                            next[idx] = { ...next[idx], body: e.target.value };
                            setDraft({ ...draft, callouts: next });
                          }}
                          placeholder="ข้อความในกล่อง..."
                          className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white text-xs focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2.5 pt-3 border-t border-neutral-100">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#111111]">
                        จุดเน้นแบบรายการ (Bullet Highlights)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            bulletHighlights: [
                              ...(draft.bulletHighlights || []),
                              { bold: '', text: '' },
                            ],
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-neutral-200 bg-white text-[11px] font-medium hover:border-[#7C3AED] hover:text-[#7C3AED] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>เพิ่มรายการ</span>
                      </button>
                    </div>
                    {(draft.bulletHighlights || []).map((b, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={b.bold}
                          onChange={(e) => {
                            const next = [...(draft.bulletHighlights || [])];
                            next[idx] = { ...next[idx], bold: e.target.value };
                            setDraft({ ...draft, bulletHighlights: next });
                          }}
                          placeholder="คำนำหน้าตัวหนา:"
                          className="col-span-4 px-2.5 py-1.5 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs font-medium focus:outline-none focus:border-[#7C3AED]"
                        />
                        <input
                          type="text"
                          value={b.text}
                          onChange={(e) => {
                            const next = [...(draft.bulletHighlights || [])];
                            next[idx] = { ...next[idx], text: e.target.value };
                            setDraft({ ...draft, bulletHighlights: next });
                          }}
                          placeholder="รายละเอียด"
                          className="col-span-7 px-2.5 py-1.5 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              bulletHighlights: (draft.bulletHighlights || []).filter(
                                (_, i) => i !== idx
                              ),
                            })
                          }
                          className="col-span-1 p-1.5 rounded-lg text-neutral-400 hover:text-red-600 cursor-pointer justify-self-end"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ============================================================
         * RIGHT META SIDEBAR: Publish Box + Categories + Featured Image
         * ============================================================ */}
        <aside
          className={
            compactColumns
              ? 'w-full grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 items-start'
              : 'w-full lg:w-[290px] xl:w-[310px] shrink-0 space-y-4'
          }
        >
          {/* BOX 1: PUBLISH */}
          <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden shadow-2xs">
            <div className="px-4 py-2.5 bg-[#FAF8FF] border-b border-neutral-200 flex items-center justify-between">
              <span className="text-xs font-bold text-[#111111]">เผยแพร่ (Publish)</span>
              <button
                type="button"
                onClick={() => onPreview(buildPreparedDraft())}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-neutral-200 bg-white text-[11px] font-medium text-neutral-700 hover:border-[#7C3AED] hover:text-[#7C3AED] transition-colors cursor-pointer"
              >
                <Eye className="w-3 h-3" />
                <span>ดูตัวอย่าง</span>
              </button>
            </div>

            <div className="p-4 space-y-3 text-xs">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-neutral-600">
                  สถานะ (Status)
                </label>
                <select
                  value={draft.status}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      status: e.target.value === 'draft' ? 'draft' : 'published',
                    })
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 bg-[#FAF8FF]/70 focus:bg-white text-xs focus:outline-none focus:border-[#7C3AED]"
                >
                  <option value="published">เผยแพร่ทันที (Published)</option>
                  <option value="draft">ซ่อน / ฉบับร่าง (Hidden / Draft)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-neutral-600">
                    ผู้เขียน (Author)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={draft.author}
                    onChange={(e) =>
                      setDraft({ ...draft, author: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-neutral-600">
                    เวลาอ่าน
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={draft.readTime}
                    onChange={(e) =>
                      setDraft({ ...draft, readTime: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-neutral-600">
                  วันที่เผยแพร่ (Date)
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                />
              </div>
            </div>

            <div className="px-4 py-3 bg-[#FAF8FF] border-t border-neutral-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {!isNew && onDelete && (
                  confirmingDelete ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={async () => {
                          await onDelete();
                          setConfirmingDelete(false);
                        }}
                        className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold hover:bg-red-700 cursor-pointer disabled:opacity-50"
                      >
                        {deleting ? 'กำลังลบ...' : 'ยืนยันลบ'}
                      </button>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => setConfirmingDelete(false)}
                        className="text-[11px] font-medium text-neutral-500 hover:text-neutral-800 cursor-pointer"
                      >
                        ยกเลิก
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setConfirmingDelete(true)}
                      className="text-[11px] font-medium text-red-600 hover:underline cursor-pointer disabled:opacity-50"
                    >
                      ลบบทความ
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={onCancel}
                  className="text-[11px] font-medium text-neutral-500 hover:text-[#111111] cursor-pointer"
                >
                  ยกเลิก
                </button>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'กำลังบันทึก...' : 'อัปเดต / เผยแพร่'}</span>
              </button>
            </div>
          </div>

          {/* BOX 2: CATEGORIES */}
          <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden shadow-2xs">
            <div className="px-4 py-2.5 bg-[#FAF8FF] border-b border-neutral-200 text-xs font-bold text-[#111111]">
              หมวดหมู่ (Categories)
            </div>
            <div className="p-3.5 max-h-56 overflow-y-auto space-y-1.5">
              {effectiveCategories.map((cat) => {
                const checked = draft.category === cat.id || draft.category === cat.label;
                return (
                  <label
                    key={cat.id}
                    className="flex items-center gap-2 text-xs text-[#111111] cursor-pointer hover:text-[#7C3AED]"
                  >
                    <input
                      type="radio"
                      name="classic-editor-category"
                      checked={checked}
                      onChange={() => setDraft({ ...draft, category: cat.id })}
                      className="accent-[#7C3AED]"
                    />
                    <span className={checked ? 'font-semibold text-[#7C3AED]' : ''}>
                      {cat.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* BOX 3: FEATURED IMAGE */}
          <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden shadow-2xs">
            <div className="px-4 py-2.5 bg-[#FAF8FF] border-b border-neutral-200 text-xs font-bold text-[#111111]">
              รูปปกบทความ (Featured Image)
            </div>
            <div className="p-4 space-y-3">
              <div className="relative aspect-[16/10] rounded-lg overflow-hidden bg-neutral-100 border border-neutral-200">
                <img
                  src={draft.image || CURATED_EDITORIAL_IMAGES[0].path}
                  alt={draft.title || 'Featured Image'}
                  referrerPolicy="no-referrer"
                  onLoad={() => setCoverImgBroken(false)}
                  onError={() => setCoverImgBroken(true)}
                  className="w-full h-full object-cover"
                />
              </div>

              {coverImgBroken && (
                <div className="px-2.5 py-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 leading-snug">
                  โหลดรูปตัวอย่างจากลิงก์นี้ไม่สำเร็จ (หากเปิดในพรีวิว Google AI Studio ไฟล์ที่อยู่บนเซิร์ฟเวอร์ Hostinger อาจต้องตั้งค่า <span className="font-mono">VITE_POCKETBASE_URL</span> หรือตรวจสอบลิงก์รูป)
                </div>
              )}

              <ImageDeviceUploader
                variant="compact"
                buttonLabel="อัปโหลดรูปปกจากเครื่อง"
                onUploaded={async (uploadedUrl) => {
                  setCoverImgBroken(false);
                  setDraft((prev) => ({
                    ...prev,
                    image: uploadedUrl,
                    inlineImage: uploadedUrl,
                  }));
                  if (!isNew && onAutoSaveCoverImage) {
                    setCoverSaveState('saving');
                    setCoverSaveMessage('กำลังบันทึกรูปปกลงบทความ...');
                    try {
                      await onAutoSaveCoverImage(uploadedUrl, draft.inlineCaption);
                      setCoverSaveState('saved');
                      setCoverSaveMessage('บันทึกรูปปกลงบทความเรียบร้อยแล้ว');
                    } catch (err) {
                      setCoverSaveState('error');
                      setCoverSaveMessage(
                        err instanceof Error
                          ? `บันทึกรูปปกลงบทความไม่สำเร็จ: ${err.message}`
                          : 'บันทึกรูปปกลงบทความไม่สำเร็จ'
                      );
                    }
                  } else {
                    setCoverSaveState('saved');
                    setCoverSaveMessage('เลือกรูปปกแล้ว — กด “บันทึกบทความ” เพื่อบันทึกขึ้นเว็บ');
                  }
                }}
              />

              {coverSaveMessage && (
                <div
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] leading-snug ${
                    coverSaveState === 'error'
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : coverSaveState === 'saving'
                        ? 'bg-purple-50 text-[#6D28D9] border border-purple-200'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {coverSaveMessage}
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowCoverPicker((prev) => !prev)}
                className="text-xs font-semibold text-[#7C3AED] hover:text-[#5B21B6] underline underline-offset-2 cursor-pointer"
              >
                {showCoverPicker ? 'ซ่อนคลังรูปปก' : 'เลือกรูปปกจากคลัง'}
              </button>

              {showCoverPicker && (
                <div className="grid grid-cols-3 gap-1.5">
                  {CURATED_EDITORIAL_IMAGES.map((img) => {
                    const selected = draft.image === img.path;
                    return (
                      <button
                        key={img.path}
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            image: img.path,
                            inlineImage: img.path,
                          })
                        }
                        title={img.label}
                        className={`relative aspect-[4/3] rounded-lg overflow-hidden border-2 cursor-pointer ${
                          selected
                            ? 'border-[#7C3AED]'
                            : 'border-transparent hover:border-neutral-300'
                        }`}
                      >
                        <img
                          src={img.path}
                          alt={img.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-neutral-600">
                  ลิงก์รูปปก (URL / Path)
                </label>
                <input
                  type="text"
                  maxLength={500}
                  value={draft.image || ''}
                  onChange={(e) => {
                    setCoverImgBroken(false);
                    setCoverSaveState('idle');
                    setCoverSaveMessage(null);
                    setDraft({
                      ...draft,
                      image: e.target.value,
                      inlineImage: e.target.value,
                    });
                  }}
                  placeholder="/src/assets/... หรือ https://..."
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-[11px] focus:outline-none focus:border-[#7C3AED]"
                />
                {Boolean(draft.image?.trim()) && !isSafeMediaUrl(draft.image || '') && (
                  <p className="text-[10.5px] text-red-600 leading-snug">
                    ลิงก์รูปต้องขึ้นต้นด้วย https:// หรือ / เท่านั้น (เช่น /api/files/...)
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-neutral-600">
                  เครดิตรูปภาพ (Photo Credit)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={draft.inlineCaption || ''}
                  onChange={(e) =>
                    setDraft({ ...draft, inlineCaption: e.target.value })
                  }
                  placeholder="Cr. DICE / PRIZE FOR DICE"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-neutral-600">
                  ลายน้ำหลังแบนเนอร์ (Hero Bg)
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={draft.heroBgText || ''}
                  onChange={(e) =>
                    setDraft({ ...draft, heroBgText: e.target.value })
                  }
                  placeholder="PRIZE FOR DICE"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs uppercase focus:outline-none focus:border-[#7C3AED]"
                />
              </div>
            </div>
          </div>

          {/* BOX 4: AUTO-TRANSLATE & MULTI-LANGUAGE OVERRIDES */}
          <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden shadow-2xs">
            <button
              type="button"
              onClick={() => setShowTranslationsBox((prev) => !prev)}
              className="w-full px-4 py-2.5 bg-[#FAF8FF] border-b border-neutral-200 flex items-center justify-between text-xs font-bold text-[#111111] cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Languages className="w-3.5 h-3.5 text-[#7C3AED]" />
                <span>แปลบทความอัตโนมัติ (หลายภาษา)</span>
              </span>
              {showTranslationsBox ? (
                <ChevronDown className="w-3.5 h-3.5 text-neutral-500" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-neutral-500" />
              )}
            </button>

            <div className="p-3.5 border-b border-neutral-100 bg-white space-y-2">
              <button
                type="button"
                disabled={Boolean(translatingTarget)}
                onClick={async () => {
                  const prepared = buildPreparedDraft();
                  if (!prepared.title.trim() && prepared.body.every((b) => !b.trim())) {
                    setTranslateNotice({
                      type: 'err',
                      text: 'กรุณาพิมพ์หัวข้อหรือเนื้อหาบทความก่อนแปลอัตโนมัติ',
                    });
                    return;
                  }
                  setShowTranslationsBox(true);
                  setTranslatingTarget('all');
                  setTranslateNotice(null);
                  try {
                    const targets: TranslationLang[] = ['en', 'zh', 'ja', 'ko'];
                    const translated = await autoTranslateArticle(prepared, targets, {
                      bypassCache: true,
                    });
                    setDraft((prev) => ({
                      ...prev,
                      translations: {
                        ...(prev.translations || {}),
                        ...translated,
                      },
                    }));
                    setTranslateNotice({
                      type: 'ok',
                      text: 'แปลครบ 4 ภาษา (EN · ZH · JA · KO) แล้ว — กด "อัปเดต / เผยแพร่" เพื่อบันทึก',
                    });
                  } catch (err) {
                    setTranslateNotice({
                      type: 'err',
                      text: err instanceof Error ? err.message : 'แปลบทความไม่สำเร็จ',
                    });
                  } finally {
                    setTranslatingTarget(null);
                  }
                }}
                className="w-full py-2 px-3 rounded-lg bg-[#111111] hover:bg-[#7C3AED] text-white text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                {translatingTarget === 'all' ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>กำลังแปลทั้ง 4 ภาษาอัตโนมัติ...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>แปลอัตโนมัติทั้งหมด (EN · ZH · JA · KO)</span>
                  </>
                )}
              </button>

              {translateNotice && (
                <div
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] leading-snug ${
                    translateNotice.type === 'ok'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-red-50 text-red-700 border border-red-200'
                  }`}
                >
                  {translateNotice.text}
                </div>
              )}
            </div>

            {showTranslationsBox && (
              <div className="p-4 space-y-3">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F4F4F5]">
                  {(['en', 'zh', 'ja', 'ko', 'th'] as const).map((code) => {
                    const hasLoc = Boolean(
                      draft.translations?.[code]?.title?.trim() ||
                        (draft.translations?.[code]?.body && draft.translations[code]!.body!.length > 0)
                    );
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setTranslationLangTab(code)}
                        className={`flex-1 py-1 rounded-md text-[11px] font-semibold uppercase transition-colors cursor-pointer inline-flex items-center justify-center gap-1 ${
                          translationLangTab === code
                            ? 'bg-white text-[#111111] shadow-2xs'
                            : 'text-neutral-500 hover:text-[#111111]'
                        }`}
                      >
                        <span>{code}</span>
                        {hasLoc && (
                          <span
                            aria-hidden="true"
                            className="w-1.5 h-1.5 rounded-full bg-emerald-500"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {(() => {
                  const activeLoc = draft.translations?.[translationLangTab] ?? {};
                  const updateLoc = (patch: Partial<typeof activeLoc>) => {
                    const nextTranslations = {
                      ...(draft.translations || {}),
                      [translationLangTab]: {
                        ...activeLoc,
                        ...patch,
                      },
                    };
                    setDraft({ ...draft, translations: nextTranslations });
                  };

                  return (
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        disabled={Boolean(translatingTarget)}
                        onClick={async () => {
                          const prepared = buildPreparedDraft();
                          if (!prepared.title.trim() && prepared.body.every((b) => !b.trim())) {
                            setTranslateNotice({
                              type: 'err',
                              text: 'กรุณาพิมพ์หัวข้อหรือเนื้อหาบทความก่อนแปล',
                            });
                            return;
                          }
                          setTranslatingTarget(translationLangTab);
                          setTranslateNotice(null);
                          try {
                            const translated = await autoTranslateArticle(
                              prepared,
                              [translationLangTab],
                              { bypassCache: true }
                            );
                            if (translated[translationLangTab]) {
                              setDraft((prev) => ({
                                ...prev,
                                translations: {
                                  ...(prev.translations || {}),
                                  [translationLangTab]: translated[translationLangTab],
                                },
                              }));
                              setTranslateNotice({
                                type: 'ok',
                                text: `แปลเป็น ${translationLangTab.toUpperCase()} เรียบร้อยแล้ว`,
                              });
                            }
                          } catch (err) {
                            setTranslateNotice({
                              type: 'err',
                              text: err instanceof Error ? err.message : 'แปลภาษาไม่สำเร็จ',
                            });
                          } finally {
                            setTranslatingTarget(null);
                          }
                        }}
                        className="w-full py-1.5 px-3 rounded-lg border border-[#7C3AED]/35 bg-[#FAF8FF] hover:bg-[#7C3AED] text-[#7C3AED] hover:text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {translatingTarget === translationLangTab ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>กำลังแปลเป็น {translationLangTab.toUpperCase()}...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3 h-3" />
                            <span>แปลเป็น {translationLangTab.toUpperCase()} อัตโนมัติ</span>
                          </>
                        )}
                      </button>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-neutral-600">
                          ชื่อเรื่อง ({translationLangTab.toUpperCase()})
                        </label>
                        <input
                          type="text"
                          maxLength={240}
                          value={activeLoc.title || ''}
                          onChange={(e) => updateLoc({ title: e.target.value })}
                          placeholder={`Title in ${translationLangTab.toUpperCase()}...`}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-neutral-600">
                          หัวข้อนำ ({translationLangTab.toUpperCase()})
                        </label>
                        <input
                          type="text"
                          maxLength={320}
                          value={activeLoc.leadHeading || ''}
                          onChange={(e) => updateLoc({ leadHeading: e.target.value })}
                          placeholder={`Lead heading in ${translationLangTab.toUpperCase()}...`}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-neutral-600">
                          คำโปรย ({translationLangTab.toUpperCase()})
                        </label>
                        <textarea
                          rows={2}
                          maxLength={500}
                          value={activeLoc.excerpt || ''}
                          onChange={(e) => updateLoc({ excerpt: e.target.value })}
                          placeholder={`Excerpt in ${translationLangTab.toUpperCase()}...`}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-neutral-600">
                          เนื้อเรื่อง ({translationLangTab.toUpperCase()} — แยกย่อหน้าด้วยการเว้นบรรทัด)
                        </label>
                        <textarea
                          rows={4}
                          value={(activeLoc.body || []).join('\n\n')}
                          onChange={(e) =>
                            updateLoc({
                              body: e.target.value
                                .split(/\n{2,}/)
                                .map((p) => p.trim())
                                .filter(Boolean),
                            })
                          }
                          placeholder={`Article body in ${translationLangTab.toUpperCase()}...`}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#FAF8FF]/70 focus:bg-white border border-neutral-200 text-xs leading-relaxed focus:outline-none focus:border-[#7C3AED]"
                        />
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </aside>
      </div>
    </form>
  );
};

/* =========================================================================
 * Helper Subcomponents
 * ========================================================================= */

const ToolbarBtn: React.FC<{
  title: string;
  active?: boolean;
  onMouseDown: () => void;
  children: React.ReactNode;
}> = ({ title, active = false, onMouseDown, children }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    onMouseDown={(e) => {
      e.preventDefault();
      onMouseDown();
    }}
    className={`w-7 h-7 rounded-lg inline-flex items-center justify-center border transition-colors cursor-pointer ${
      active
        ? 'bg-[#7C3AED]/12 text-[#7C3AED] border-[#7C3AED]/40'
        : 'border-transparent text-neutral-700 hover:bg-white hover:border-neutral-200 hover:text-[#111111]'
    }`}
  >
    {children}
  </button>
);

const ToolbarDivider: React.FC = () => (
  <span className="h-5 w-px bg-neutral-200 mx-0.5" aria-hidden="true" />
);

const LyricsBlockEditor: React.FC<{
  title: string;
  blocks: Array<{ label: string; lines: string[] }>;
  onChange: (next: Array<{ label: string; lines: string[] }>) => void;
}> = ({ title, blocks, onChange }) => (
  <div className="space-y-2.5">
    <div className="flex items-center justify-between">
      <span className="text-xs font-bold text-[#111111]">{title}</span>
      <button
        type="button"
        onClick={() =>
          onChange([
            ...blocks,
            { label: `[Verse ${blocks.length + 1}]`, lines: [''] },
          ])
        }
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-neutral-200 bg-white text-[11px] font-medium hover:border-[#7C3AED] hover:text-[#7C3AED] cursor-pointer"
      >
        <Plus className="w-3 h-3" />
        <span>เพิ่มท่อน</span>
      </button>
    </div>

    {blocks.length === 0 ? (
      <div className="text-[11px] text-neutral-400 italic py-2">
        ยังไม่มีท่อนเนื้อเพลง — กด “เพิ่มท่อน” เพื่อเริ่มใส่เนื้อร้อง
      </div>
    ) : (
      <div className="space-y-2.5">
        {blocks.map((blk, idx) => (
          <div
            key={idx}
            className="p-3 rounded-xl bg-[#FAF8FF] border border-purple-100 space-y-2"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={blk.label}
                onChange={(e) => {
                  const next = [...blocks];
                  next[idx] = { ...next[idx], label: e.target.value };
                  onChange(next);
                }}
                placeholder="[Verse 1 / Chorus]"
                className="flex-1 px-2.5 py-1 rounded-lg border border-neutral-200 bg-white text-xs font-semibold text-[#7C3AED] focus:outline-none focus:border-[#7C3AED]"
              />
              <button
                type="button"
                onClick={() => onChange(blocks.filter((_, i) => i !== idx))}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <textarea
              rows={3}
              value={blk.lines.join('\n')}
              onChange={(e) => {
                const next = [...blocks];
                next[idx] = {
                  ...next[idx],
                  lines: e.target.value.split('\n'),
                };
                onChange(next);
              }}
              placeholder="วางเนื้อร้อง (1 บรรทัดต่อ 1 ท่อนย่อย)"
              className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white text-xs leading-relaxed focus:outline-none focus:border-[#7C3AED]"
            />
          </div>
        ))}
      </div>
    )}
  </div>
);
