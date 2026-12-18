import React, { useEffect, useRef, useState } from 'react';

interface EditorialArtworkProps {
  image?: string;
  alt: string;
  variant?: 'vinyl' | 'waves' | 'prism' | 'monolith' | 'grid' | 'book';
  accentTone?: string;
  className?: string;
  label?: string;
  darkSurface?: boolean;
}

export const EditorialArtwork: React.FC<EditorialArtworkProps> = ({
  image,
  alt,
  className = '',
  label,
  darkSurface = false,
}) => {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setFailed(false);
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [image]);

  if (image && !failed) {
    return (
      <div
        className={`relative w-full h-full overflow-hidden ${
          darkSurface ? 'bg-[#18181B]' : 'bg-[#F4F4F5]'
        }`}
      >
        <img
          ref={imgRef}
          src={image}
          alt={alt}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover transition-all duration-[1800ms] ease-[cubic-bezier(0.12,1,0.24,1)] ${
            loaded ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.018]'
          } ${className}`}
        />
      </div>
    );
  }

  const bgClass = darkSurface ? 'bg-[#18181B]' : 'bg-[#F4F4F5]';

  return (
    <div
      className={`relative w-full h-full overflow-hidden ${bgClass} flex items-end p-3 ${className}`}
      aria-label={alt}
    >
      {label && (
        <span
          className={`text-[11px] tracking-wider uppercase font-medium ${
            darkSurface ? 'text-white/50' : 'text-neutral-500'
          }`}
        >
          {label}
        </span>
      )}
    </div>
  );
};
