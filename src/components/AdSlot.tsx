import React from 'react';

interface AdSlotProps {
  variant: 'leaderboard' | 'rectangle';
  className?: string;
}

/**
 * Google AdSense-compliant non-intrusive ad container.
 * Enforces >= 24px separation from interactive buttons/forms via parent margins
 * and clear "Advertisement" disclosure labeling.
 */
export const AdSlot: React.FC<AdSlotProps> = ({ variant, className = '' }) => {
  if (variant === 'leaderboard') {
    return (
      <aside
        aria-label="Sponsored advertisement banner"
        className={`my-8 w-full flex flex-col items-center justify-center ${className}`}
      >
        <div className="w-full max-w-[728px] min-h-[90px] neu-inset-sm px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 border border-white/60">
          <div className="flex flex-col items-start gap-0.5 text-left">
            <span className="text-[11px] font-medium tracking-wide text-[#63645F]">
              Advertisement · 728 × 90 Responsive AdSense Slot
            </span>
            <p className="text-xs text-[#63645F]/90">
              Non-intrusive academic partner placement — separated from interactive controls for AdSense compliance.
            </p>
          </div>
          <span className="font-mono-tabular text-[11px] text-[#63645F] px-2.5 py-1 neu-raised-sm whitespace-nowrap shrink-0">
            ca-pub-slot-leaderboard
          </span>
        </div>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Sidebar advertisement unit"
      className={`mt-8 mb-6 w-full flex flex-col items-center ${className}`}
    >
      <div className="w-full max-w-[300px] min-h-[250px] neu-inset-sm p-5 flex flex-col items-center justify-between text-center border border-white/60">
        <span className="text-[11px] font-medium tracking-wide text-[#63645F]">
          Advertisement · 300 × 250
        </span>
        <div className="my-auto py-4 space-y-2">
          <div className="w-10 h-10 mx-auto rounded-xl neu-raised-sm flex items-center justify-center text-[#4A7C59] font-bold text-sm">
            Ad
          </div>
          <p className="text-xs font-semibold text-[#2B2D2A]">
            Editorial AdSense Container
          </p>
          <p className="text-[11px] leading-relaxed text-[#63645F] max-w-[210px] mx-auto">
            Dedicated 300×250 unit spaced 32px clear of action buttons to prevent accidental clicks.
          </p>
        </div>
        <span className="font-mono-tabular text-[11px] text-[#63645F]">
          ca-pub-slot-300x250
        </span>
      </div>
    </aside>
  );
};
