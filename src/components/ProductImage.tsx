import { useEffect, useState } from 'react';

interface ProductImageProps {
  src: string;
  alt: string;
  label?: string;
  fit?: 'cover' | 'contain';
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function ProductImage({
  src,
  alt,
  label,
  fit = 'cover',
  className = '',
  loading = 'lazy',
}: ProductImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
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
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`${fit === 'contain' ? 'object-contain' : 'object-cover'} ${className}`}
    />
  );
}
