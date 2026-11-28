import { useState, useEffect } from 'react';
import { Camera, Wind } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
  priority?: boolean;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  fallbackSubtitle,
  priority = false,
}: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    const isAwaitingRealPhoto = Boolean(fallbackSubtitle);
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EDF3FB] to-[#DCE6F3] text-[#384B65] p-5 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="w-11 h-11 rounded-xl bg-white border border-[#C2D3E8] shadow-[0_2px_8px_rgba(11,31,66,0.08)] flex items-center justify-center mb-2.5 text-[#1A4BB8]">
          {isAwaitingRealPhoto ? (
            <Camera className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Wind className="w-5 h-5" aria-hidden="true" />
          )}
        </div>
        <span className="text-sm font-semibold text-[#0B1F42] max-w-[240px] leading-snug">
          {fallbackTitle ?? alt}
        </span>
        {fallbackSubtitle && (
          <span className="mt-1.5 text-xs text-[#384B65] max-w-[220px] leading-relaxed">
            {fallbackSubtitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding={priority ? 'sync' : 'async'}
      fetchPriority={priority ? 'high' : 'auto'}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
