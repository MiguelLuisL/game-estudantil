import React from 'react';
import { Gender } from '../types/game';

interface LakeStreetRoadTripSceneProps {
  playerName: string;
  gender: Gender;
  caption: string;
  citySignLabel: string;
}

export const LakeStreetRoadTripScene: React.FC<LakeStreetRoadTripSceneProps> = ({
  playerName,
  gender,
  caption,
  citySignLabel,
}) => {
  const isFemale = gender === 'female';

  return (
    <div className="relative w-full aspect-video overflow-hidden border border-sky-400/50 bg-sky-950">
      <svg
        viewBox="0 0 800 450"
        className="w-full h-full block"
        role="img"
        aria-label={caption}
      >
        <defs>
          <linearGradient id="rtMorningSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="52%" stopColor="#bae6fd" />
            <stop offset="100%" stopColor="#fef3c7" />
          </linearGradient>
          <linearGradient id="rtLakeWater" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0284c7" />
            <stop offset="50%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0369a1" />
          </linearGradient>
          <linearGradient id="rtRoadGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
        </defs>

        {/* Bright morning sky & golden sun */}
        <rect x="0" y="0" width="800" height="270" fill="url(#rtMorningSky)" />
        <circle cx="650" cy="84" r="38" fill="#fef08a" opacity="0.92" />
        <circle cx="650" cy="84" r="56" fill="#fde68a" opacity="0.28" />

        {/* Distant misty hills & Lake Street skyline */}
        <path d="M0 245 Q130 185 270 232 T560 220 T800 240 L800 270 L0 270 Z" fill="#64748b" opacity="0.45" />
        {/* Lake Street skyline buildings on the horizon */}
        <g fill="#334155" opacity="0.82">
          <rect x="465" y="190" width="28" height="62" />
          <rect x="498" y="168" width="36" height="84" />
          <rect x="539" y="182" width="30" height="70" />
          <rect x="574" y="156" width="42" height="96" />
          <rect x="621" y="178" width="32" height="74" />
          <rect x="658" y="196" width="26" height="56" />
        </g>
        {/* Warm sunlit building windows */}
        <g fill="#fef08a" opacity="0.75">
          <rect x="506" y="178" width="7" height="9" />
          <rect x="519" y="178" width="7" height="9" />
          <rect x="506" y="196" width="7" height="9" />
          <rect x="584" y="168" width="8" height="10" />
          <rect x="599" y="168" width="8" height="10" />
          <rect x="584" y="188" width="8" height="10" />
        </g>

        {/* Sparkling Lake along Lake Street */}
        <rect x="0" y="250" width="800" height="36" fill="url(#rtLakeWater)" />
        <line x1="80" y1="264" x2="175" y2="264" stroke="#e0f2fe" strokeWidth="2" opacity="0.7" />
        <line x1="590" y1="268" x2="710" y2="268" stroke="#fef08a" strokeWidth="2" opacity="0.7" />

        {/* Green roadside hills */}
        <rect x="0" y="284" width="800" height="166" fill="#4d7c0f" />
        <rect x="0" y="284" width="800" height="14" fill="#65a30d" />

        {/* Perspective Highway leading toward Lake Street */}
        <polygon points="340,284 475,284 780,450 30,450" fill="url(#rtRoadGrad)" />
        <line x1="340" y1="284" x2="30" y2="450" stroke="#e2e8f0" strokeWidth="3" />
        <line x1="475" y1="284" x2="780" y2="450" stroke="#e2e8f0" strokeWidth="3" />
        <line x1="408" y1="292" x2="408" y2="450" stroke="#facc15" strokeWidth="4" strokeDasharray="16 14" />

        {/* Highway green welcome sign: LAKE STREET */}
        <g transform="translate(558, 198)">
          <rect x="8" y="34" width="6" height="62" fill="#94a3b8" />
          <rect x="116" y="34" width="6" height="62" fill="#94a3b8" />
          <rect x="0" y="0" width="130" height="40" rx="4" fill="#065f46" stroke="#ecfdf5" strokeWidth="2.5" />
          <text
            x="65"
            y="24"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="12"
            fontWeight="700"
            fontFamily="sans-serif"
            letterSpacing="0.8"
          >
            {citySignLabel}
          </text>
        </g>

        {/* Family Sedan driving away along the sunlit road */}
        <g transform="translate(275, 305)">
          {/* Shadow */}
          <ellipse cx="122" cy="82" rx="112" ry="16" fill="rgba(15,23,42,0.48)" />
          {/* Luggage on roof rack */}
          <rect x="74" y="2" width="42" height="14" rx="2" fill="#b45309" stroke="#f59e0b" strokeWidth="1.4" />
          <rect x="122" y="4" width="32" height="12" rx="2" fill="#7c2d12" stroke="#fdba74" strokeWidth="1.2" />
          {/* Car cabin & windows */}
          <path d="M48 42 L78 14 L168 14 L204 42 Z" fill="#1e3a8a" stroke="#60a5fa" strokeWidth="2" />
          <polygon points="82,18 122,18 122,40 58,40" fill="#bae6fd" />
          <polygon points="128,18 164,18 192,40 128,40" fill="#bae6fd" />

          {/* Mother in front seat */}
          <circle cx="152" cy="30" r="7.5" fill="#f5d0b5" />
          <path d="M144 29 C145 20 159 20 160 29 Z" fill="#5c3a21" />

          {/* Protagonist in passenger/back window looking out thoughtfully */}
          <circle cx="96" cy="30" r="7.5" fill="#f2cfb3" />
          <path
            d={isFemale ? 'M88 32 C88 20 104 20 104 32 L105 40 L87 40 Z' : 'M88 29 C89 20 103 20 104 29 Z'}
            fill="#1c1917"
          />

          {/* Car body */}
          <rect x="18" y="40" width="212" height="36" rx="10" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="2" />
          {/* Tail lights & chrome strip */}
          <rect x="18" y="48" width="12" height="11" rx="2" fill="#ef4444" />
          <rect x="218" y="48" width="12" height="11" rx="2" fill="#fef08a" />
          <line x1="34" y1="58" x2="212" y2="58" stroke="#bfdbfe" strokeWidth="2" />

          {/* Wheels */}
          <circle cx="64" cy="76" r="16" fill="#0f172a" stroke="#475569" strokeWidth="3" />
          <circle cx="64" cy="76" r="7" fill="#cbd5e1" />
          <circle cx="182" cy="76" r="16" fill="#0f172a" stroke="#475569" strokeWidth="3" />
          <circle cx="182" cy="76" r="7" fill="#cbd5e1" />
        </g>

        {/* Subtle label */}
        <text
          x="36"
          y="36"
          fill="#0f172a"
          fontSize="12"
          fontWeight="700"
          fontFamily="sans-serif"
          opacity="0.72"
        >
          {playerName}
        </text>
      </svg>

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-4 py-3">
        <p className="text-xs sm:text-sm text-sky-100 font-semibold italic">
          “{caption}”
        </p>
      </div>
    </div>
  );
};
