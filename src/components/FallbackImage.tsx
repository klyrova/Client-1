import { useState, type ReactNode } from 'react';

interface FallbackImageProps {
  src: string | null;
  alt: string;
  className?: string;
  fallback: ReactNode;
}

export function FallbackImage({
  src,
  alt,
  className = '',
  fallback,
}: FallbackImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
