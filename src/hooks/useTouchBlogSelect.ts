import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';

export function useTouchBlogSelect<T extends { id: string }>(
  onOpen: (entry: T) => void
) {
  const [armedId, setArmedId] = useState<string | null>(null);
  const pointerTypeRef = useRef<string>('mouse');

  useEffect(() => {
    if (!armedId) return;

    const handleOutsidePointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      const cardEl = target?.closest('[data-blog-card-id]');
      if (!cardEl || cardEl.getAttribute('data-blog-card-id') !== armedId) {
        setArmedId(null);
      }
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown, true);
    return () =>
      document.removeEventListener('pointerdown', handleOutsidePointerDown, true);
  }, [armedId]);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    pointerTypeRef.current = e.pointerType || 'mouse';
  }, []);

  const handleKeyDown = useCallback(() => {
    pointerTypeRef.current = 'mouse';
  }, []);

  const handleActivate = useCallback(
    (entry: T) => {
      const isTouchOrNoHover =
        pointerTypeRef.current !== 'mouse' ||
        (typeof window !== 'undefined' &&
          window.matchMedia('(hover: none) and (pointer: coarse)').matches);

      if (isTouchOrNoHover && armedId !== entry.id) {
        setArmedId(entry.id);
        return;
      }

      setArmedId(null);
      onOpen(entry);
    },
    [armedId, onOpen]
  );

  return {
    armedId,
    setArmedId,
    handlePointerDown,
    handleKeyDown,
    handleActivate,
  };
}
