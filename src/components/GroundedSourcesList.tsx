import React from 'react';
import { ExternalLink, Globe } from 'lucide-react';
import type { GroundingSource } from '../types/universe';

interface GroundedSourcesListProps {
  sources?: GroundingSource[];
  verifiedAt?: string;
  compact?: boolean;
}

function isSafeHttpUrl(rawUri: string): boolean {
  try {
    const parsed = new URL(rawUri);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const GroundedSourcesList: React.FC<GroundedSourcesListProps> = ({
  sources,
  verifiedAt,
  compact = false,
}) => {
  const safeSources = (sources ?? []).filter((s) => s.uri && isSafeHttpUrl(s.uri));
  if (safeSources.length === 0) return null;

  const formattedDate = verifiedAt
    ? new Date(verifiedAt).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  return (
    <div className={compact ? 'mt-2.5 pt-2.5 border-t border-[#dedbd2]/80' : 'neu-inset p-4 sm:p-5 space-y-3'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#2B2D2A]">
          <Globe className="w-3.5 h-3.5 text-[#4A7C59]" aria-hidden="true" />
          <span>Verified Live Web Sources (Google Search)</span>
        </div>
        {formattedDate && (
          <span className="font-mono-tabular text-[11px] text-[#63645F]">
            Checked {formattedDate}
          </span>
        )}
      </div>

      <ul className="flex flex-wrap gap-2">
        {safeSources.map((src, idx) => (
          <li key={`${src.uri}-${idx}`}>
            <a
              href={src.uri}
              target="_blank"
              rel="noopener noreferrer"
              className="neu-raised-sm px-3 py-1.5 text-xs font-medium text-[#4A7C59] hover:text-[#2B2D2A] inline-flex items-center gap-1.5 transition-colors max-w-[260px]"
            >
              <span className="truncate">{src.title || src.uri}</span>
              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
};
