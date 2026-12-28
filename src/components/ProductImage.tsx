import { useEffect, useState } from 'react';
import { extractDriveFileId } from '../lib/catalog';

interface ProductImageProps {
  src: string;
  alt: string;
  label?: string;
  fit?: 'cover' | 'contain';
  className?: string;
  loading?: 'lazy' | 'eager';
}

function getDriveFallbackSrc(currentSrc: string): string | null {
  const driveId = extractDriveFileId(currentSrc);
  if (!driveId) return null;
  const lh3Url = `https://lh3.googleusercontent.com/d/${encodeURIComponent(driveId)}=w1000`;
  if (currentSrc !== lh3Url) return lh3Url;
  const thumbUrl = `https://drive.google.com/thumbnail?id=${encodeURIComponent(driveId)}&sz=w1000`;
  return currentSrc !== thumbUrl ? thumbUrl : null;
}

export function ProductImage({
  src,
  alt,
  label,
  fit = 'cover',
  className = '',
  loading = 'lazy',
}: ProductImageProps) {
  const [activeSrc, setActiveSrc] = useState(src);
  const [fallbackTried, setFallbackTried] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setActiveSrc(src);
    setFallbackTried(false);
    setHasError(false);
  }, [src]);

  if (!activeSrc || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F2ECE3] px-4 py-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <img
          src="/sujan_store_logo.png"
          alt=""
          aria-hidden="true"
          className="h-12 w-12 object-contain opacity-85"
        />
        <span className="mt-2.5 line-clamp-2 max-w-[160px] text-xs font-medium text-[#61585A]">
          {label || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => {
        if (!fallbackTried) {
          const fb = getDriveFallbackSrc(activeSrc);
          if (fb) {
            setFallbackTried(true);
            setActiveSrc(fb);
            return;
          }
        }
        setHasError(true);
      }}
      className={`${fit === 'contain' ? 'object-contain' : 'object-cover'} ${className}`}
    />
  );
}
