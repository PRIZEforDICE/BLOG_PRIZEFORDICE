import React from 'react';

function isSafeHref(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('http://127.0.0.1') ||
    trimmed.startsWith('http://localhost')
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inlineMarkdownToHtml(raw: string): string {
  let out = escapeHtml(raw);

  // Links [label](url)
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label, href) => {
    const cleanHref = href.trim();
    if (!isSafeHref(cleanHref)) return label;
    return `<a href="${escapeHtml(cleanHref)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });

  // Bold **text**
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  // Strikethrough ~~text~~
  out = out.replace(/~~([^~]+)~~/g, '<del>$1</del>');

  // Italic *text*
  out = out.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, '$1<em>$2</em>');

  return out;
}

/**
 * Convert stored Firestore `body: string[]` into clean semantic HTML for the Visual editor.
 */
export function bodyArrayToEditorHtml(body: string[]): string {
  const lines = body && body.length > 0 ? body : [''];
  const htmlParts: string[] = [];
  let listType: 'ul' | 'ol' | null = null;

  const closeList = () => {
    if (listType) {
      htmlParts.push(`</${listType}>`);
      listType = null;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Image block ![caption](url)
    const imgMatch = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      closeList();
      const alt = escapeHtml(imgMatch[1] || '');
      const src = imgMatch[2].trim();
      if (isSafeHref(src)) {
        htmlParts.push(
          `<p data-media="true"><img src="${escapeHtml(src)}" alt="${alt}" /></p>`
        );
      }
      continue;
    }

    if (line === '---') {
      closeList();
      htmlParts.push('<hr />');
      continue;
    }

    if (line.startsWith('## ')) {
      closeList();
      htmlParts.push(`<h2>${inlineMarkdownToHtml(line.slice(3))}</h2>`);
      continue;
    }

    if (line.startsWith('### ')) {
      closeList();
      htmlParts.push(`<h3>${inlineMarkdownToHtml(line.slice(4))}</h3>`);
      continue;
    }

    if (line.startsWith('> ')) {
      closeList();
      htmlParts.push(`<blockquote>${inlineMarkdownToHtml(line.slice(2))}</blockquote>`);
      continue;
    }

    if (line.startsWith('- ')) {
      if (listType !== 'ul') {
        closeList();
        listType = 'ul';
        htmlParts.push('<ul>');
      }
      htmlParts.push(`<li>${inlineMarkdownToHtml(line.slice(2))}</li>`);
      continue;
    }

    const olMatch = line.match(/^\d+\.\s+(.*)$/);
    if (olMatch) {
      if (listType !== 'ol') {
        closeList();
        listType = 'ol';
        htmlParts.push('<ol>');
      }
      htmlParts.push(`<li>${inlineMarkdownToHtml(olMatch[1])}</li>`);
      continue;
    }

    closeList();
    if (line.startsWith('[center] ')) {
      htmlParts.push(
        `<p style="text-align: center">${inlineMarkdownToHtml(line.slice(9))}</p>`
      );
    } else if (line.startsWith('[right] ')) {
      htmlParts.push(
        `<p style="text-align: right">${inlineMarkdownToHtml(line.slice(8))}</p>`
      );
    } else {
      htmlParts.push(`<p>${inlineMarkdownToHtml(line)}</p>`);
    }
  }

  closeList();
  return htmlParts.length > 0 ? htmlParts.join('') : '<p><br></p>';
}

function serializeInlineNode(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return (node.textContent || '').replace(/\u00a0/g, ' ');
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return '';

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  if (tag === 'br') return '\n';
  if (tag === 'img') {
    const src = el.getAttribute('src') || '';
    const alt = el.getAttribute('alt') || 'image';
    return isSafeHref(src) ? `![${alt}](${src})` : '';
  }

  const inner = Array.from(el.childNodes).map(serializeInlineNode).join('');

  if (tag === 'strong' || tag === 'b') {
    const trimmed = inner.trim();
    return trimmed ? `**${trimmed}**` : '';
  }
  if (tag === 'em' || tag === 'i') {
    const trimmed = inner.trim();
    return trimmed ? `*${trimmed}*` : '';
  }
  if (tag === 'del' || tag === 's' || tag === 'strike') {
    const trimmed = inner.trim();
    return trimmed ? `~~${trimmed}~~` : '';
  }
  if (tag === 'a') {
    const href = el.getAttribute('href') || '';
    const label = inner.trim() || href;
    return isSafeHref(href) ? `[${label}](${href})` : label;
  }

  return inner;
}

/**
 * Convert Visual editor DOM safely into bounded `string[]` blocks for Firestore.
 */
export function editorDomToBodyArray(root: HTMLElement): string[] {
  const blocks: string[] = [];

  const pushClean = (text: string) => {
    const clean = text.replace(/\n{2,}/g, '\n').trim().slice(0, 5000);
    if (clean) blocks.push(clean);
  };

  for (const node of Array.from(root.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) {
      pushClean(node.textContent || '');
      continue;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) continue;

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === 'hr') {
      blocks.push('---');
      continue;
    }

    if (tag === 'img') {
      const src = el.getAttribute('src') || '';
      const alt = el.getAttribute('alt') || 'image';
      if (isSafeHref(src)) blocks.push(`![${alt}](${src})`);
      continue;
    }

    if (tag === 'h1' || tag === 'h2') {
      const txt = Array.from(el.childNodes).map(serializeInlineNode).join('').trim();
      if (txt) pushClean(`## ${txt}`);
      continue;
    }

    if (tag === 'h3' || tag === 'h4') {
      const txt = Array.from(el.childNodes).map(serializeInlineNode).join('').trim();
      if (txt) pushClean(`### ${txt}`);
      continue;
    }

    if (tag === 'blockquote') {
      const txt = Array.from(el.childNodes).map(serializeInlineNode).join('').trim();
      if (txt) pushClean(`> ${txt}`);
      continue;
    }

    if (tag === 'ul') {
      const items = Array.from(el.querySelectorAll(':scope > li'));
      for (const li of items) {
        const txt = Array.from(li.childNodes).map(serializeInlineNode).join('').trim();
        if (txt) pushClean(`- ${txt}`);
      }
      continue;
    }

    if (tag === 'ol') {
      const items = Array.from(el.querySelectorAll(':scope > li'));
      items.forEach((li, index) => {
        const txt = Array.from(li.childNodes).map(serializeInlineNode).join('').trim();
        if (txt) pushClean(`${index + 1}. ${txt}`);
      });
      continue;
    }

    const align = el.style?.textAlign;
    const content = Array.from(el.childNodes).map(serializeInlineNode).join('').trim();
    if (!content) continue;

    if (content.startsWith('![') && content.endsWith(')')) {
      pushClean(content);
    } else if (align === 'center') {
      pushClean(`[center] ${content}`);
    } else if (align === 'right') {
      pushClean(`[right] ${content}`);
    } else {
      pushClean(content);
    }
  }

  return blocks.slice(0, 80);
}

/**
 * Pure-React safe inline formatter (bold, italic, strike, https/relative links).
 */
function renderInlineTokens(text: string): React.ReactNode[] {
  const tokenRegex =
    /(\*\*[^*]+\*\*|~~[^~]+~~|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[#111111]">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith('~~') && part.endsWith('~~') && part.length > 4) {
      return (
        <del key={idx} className="text-neutral-500">
          {part.slice(2, -2)}
        </del>
      );
    }

    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }

    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const label = linkMatch[1];
      const href = linkMatch[2].trim();
      if (isSafeHref(href)) {
        return (
          <a
            key={idx}
            href={href}
            target={href.startsWith('https://') ? '_blank' : undefined}
            rel={href.startsWith('https://') ? 'noopener noreferrer' : undefined}
            className="text-[#7C3AED] underline underline-offset-2 hover:text-[#5B21B6]"
          >
            {label}
          </a>
        );
      }
      return <React.Fragment key={idx}>{label}</React.Fragment>;
    }

    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Render an array of stored `body` strings safely into formatted React elements.
 */
export function renderRichBodyBlocks(blocks: string[]): React.ReactNode {
  const nodes: React.ReactNode[] = [];
  let i = 0;

  while (i < blocks.length) {
    const raw = (blocks[i] || '').trim();
    if (!raw) {
      i += 1;
      continue;
    }

    if (raw === '---') {
      nodes.push(<hr key={`hr-${i}`} className="my-6 border-neutral-200" />);
      i += 1;
      continue;
    }

    const imgMatch = raw.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      const alt = imgMatch[1] || 'Editorial Photo';
      const src = imgMatch[2].trim();
      if (isSafeHref(src)) {
        nodes.push(
          <figure key={`img-${i}`} className="my-6 space-y-2">
            <img
              src={src}
              alt={alt}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-full rounded-2xl object-cover shadow-xs"
            />
            {alt && alt !== 'image' && (
              <figcaption className="text-xs text-neutral-500 text-center">
                {alt}
              </figcaption>
            )}
          </figure>
        );
      }
      i += 1;
      continue;
    }

    if (raw.startsWith('## ')) {
      nodes.push(
        <h3
          key={`h2-${i}`}
          className="text-xl sm:text-2xl font-bold text-[#111111] pt-3 pb-1 leading-snug"
        >
          {renderInlineTokens(raw.slice(3))}
        </h3>
      );
      i += 1;
      continue;
    }

    if (raw.startsWith('### ')) {
      nodes.push(
        <h4
          key={`h3-${i}`}
          className="text-lg sm:text-xl font-bold text-[#111111] pt-2 leading-snug"
        >
          {renderInlineTokens(raw.slice(4))}
        </h4>
      );
      i += 1;
      continue;
    }

    if (raw.startsWith('> ')) {
      nodes.push(
        <blockquote
          key={`qt-${i}`}
          className="my-4 pl-4 border-l-3 border-[#7C3AED] italic text-neutral-700 bg-purple-50/40 py-2 pr-3 rounded-r-lg"
        >
          {renderInlineTokens(raw.slice(2))}
        </blockquote>
      );
      i += 1;
      continue;
    }

    if (raw.startsWith('- ')) {
      const ulItems: string[] = [];
      while (i < blocks.length && blocks[i].trim().startsWith('- ')) {
        ulItems.push(blocks[i].trim().slice(2));
        i += 1;
      }
      nodes.push(
        <ul key={`ul-${i}`} className="list-disc pl-6 space-y-2 my-3">
          {ulItems.map((item, idx) => (
            <li key={idx}>{renderInlineTokens(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+\.\s+/.test(raw)) {
      const olItems: string[] = [];
      while (i < blocks.length && /^\d+\.\s+/.test(blocks[i].trim())) {
        olItems.push(blocks[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      nodes.push(
        <ol key={`ol-${i}`} className="list-decimal pl-6 space-y-2 my-3">
          {olItems.map((item, idx) => (
            <li key={idx}>{renderInlineTokens(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    if (raw.startsWith('[center] ')) {
      nodes.push(
        <p key={`p-${i}`} className="text-center">
          {renderInlineTokens(raw.slice(9))}
        </p>
      );
    } else if (raw.startsWith('[right] ')) {
      nodes.push(
        <p key={`p-${i}`} className="text-right">
          {renderInlineTokens(raw.slice(8))}
        </p>
      );
    } else {
      nodes.push(<p key={`p-${i}`}>{renderInlineTokens(raw)}</p>);
    }
    i += 1;
  }

  return nodes;
}
