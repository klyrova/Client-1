import { useState } from 'react';

interface BrandMarkProps {
  className?: string;
}

const LOGO_SRC = '/assets/aistudio/arthaprakriya-butterfly-logo_d0a01077.jpg';

export function BrandMark({ className = 'h-8 w-8' }: BrandMarkProps) {
  const [failed, setFailed] = useState(false);

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#f6f6f2] p-0.5 shadow-xs ${className}`}
      aria-hidden="true"
    >
      {failed ? (
        <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none">
          <path
            d="M6.5 9.5C10.4 9.5 13.6 12.1 15 15.8C13.6 19.5 10.4 22.1 6.5 22.1C5.6 22.1 4.9 21.3 4.9 20.4V11.2C4.9 10.3 5.6 9.5 6.5 9.5Z"
            fill="#143326"
          />
          <path
            d="M25.5 9.5C21.6 9.5 18.4 12.1 17 15.8C18.4 19.5 21.6 22.1 25.5 22.1C26.4 22.1 27.1 21.3 27.1 20.4V11.2C27.1 10.3 26.4 9.5 25.5 9.5Z"
            fill="#C99634"
          />
          <rect x="15" y="10" width="2" height="12.5" rx="1" fill="#143326" />
        </svg>
      ) : (
        <img
          src={LOGO_SRC}
          alt=""
          className="h-full w-full object-contain"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}
