import { MapPin } from 'lucide-react';

interface ApproxMapCardProps {
  city: string;
  area: string;
  orgName?: string;
  listingX?: number;
  listingY?: number;
  orgX?: number;
  orgY?: number;
  distanceNote?: string;
}

export function ApproxMapCard({
  city,
  area,
  orgName,
  listingX = 60,
  listingY = 58,
  orgX = 38,
  orgY = 40,
  distanceNote,
}: ApproxMapCardProps) {
  return (
    <div className="border border-[#E5E3DD] rounded-xl overflow-hidden bg-[#F1F0EC]">
      <div className="relative h-44 w-full">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full"
          aria-label={`Approximate area map for ${area}, ${city}`}
        >
          <rect width="100" height="100" fill="#ECEAE3" />
          {/* Subtle road grid lines */}
          <path d="M 0 28 Q 40 24 100 32" stroke="#DCD8CE" strokeWidth="2.4" fill="none" />
          <path d="M 0 64 Q 50 72 100 58" stroke="#DCD8CE" strokeWidth="2.2" fill="none" />
          <path d="M 28 0 Q 32 50 24 100" stroke="#DCD8CE" strokeWidth="2" fill="none" />
          <path d="M 68 0 Q 64 52 74 100" stroke="#DCD8CE" strokeWidth="2" fill="none" />
          {/* Subtle park blocks */}
          <rect x="8" y="36" width="14" height="18" rx="3" fill="#DDE5DA" />
          <rect x="76" y="10" width="16" height="16" rx="3" fill="#DDE5DA" />
          {/* Dashed route line */}
          {orgName && (
            <line
              x1={orgX}
              y1={orgY}
              x2={listingX}
              y2={listingY}
              stroke="#1B3B5F"
              strokeWidth="0.9"
              strokeDasharray="2.5 2"
            />
          )}
          {/* Approximate radius around listing */}
          <circle cx={listingX} cy={listingY} r="10" fill="#1B3B5F" fillOpacity="0.12" />
          <circle cx={listingX} cy={listingY} r="2.8" fill="#1B3B5F" />
          {orgName && <circle cx={orgX} cy={orgY} r="2.4" fill="#24614B" />}
        </svg>

        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 bg-white/95 backdrop-blur-sm border border-[#E5E3DD] rounded-lg px-3 py-2 text-xs text-[#181A1F]">
          <div className="flex items-center gap-1.5 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-[#1B3B5F] shrink-0" />
            <span className="truncate font-medium">
              {area}, {city} (approx.)
            </span>
          </div>
          {distanceNote && (
            <span className="text-[#5A5F69] shrink-0 hidden sm:inline truncate max-w-[48%]">
              {distanceNote}
            </span>
          )}
        </div>
      </div>
      <div className="px-3 py-2 bg-white border-t border-[#E5E3DD] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#5A5F69]">
        <span>Blue circle: approximate stay zone</span>
        {orgName && (
          <>
            <span aria-hidden="true">·</span>
            <span>Green pin: {orgName}</span>
          </>
        )}
      </div>
    </div>
  );
}
