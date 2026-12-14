import { useState } from 'react';
import type { SportType } from '../types';

interface CourtImageProps {
  src: string;
  alt: string;
  sportType: SportType | 'HERO';
  className?: string;
}

export function CourtImage({ src, alt, sportType, className = '' }: CourtImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    const label =
      sportType === 'TENNIS'
        ? 'Tennis Court'
        : sportType === 'BADMINTON'
          ? 'Badminton Court'
          : 'Apex Sports Club';

    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#0F2942] to-[#109E59] text-white ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="text-center px-4">
          <div className="w-14 h-9 mx-auto mb-2 border-2 border-white/75 grid grid-cols-2">
            <div className="border-r border-white/60" />
            <div />
          </div>
          <span className="text-sm font-semibold tracking-wide">{label}</span>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
