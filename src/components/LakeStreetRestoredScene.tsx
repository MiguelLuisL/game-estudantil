import React from 'react';
import { Gender } from '../types/game';

interface LakeStreetRestoredSceneProps {
  playerName: string;
  gender: Gender;
  caption: string;
}

export const LakeStreetRestoredScene: React.FC<LakeStreetRestoredSceneProps> = ({
  playerName,
  gender,
  caption,
}) => {
  const isFemale = gender === 'female';

  return (
    <div className="relative w-full aspect-video overflow-hidden border border-amber-300/45 bg-sky-950">
      <svg
        viewBox="0 0 800 450"
        className="w-full h-full block"
        role="img"
        aria-label={caption}
      >
        <defs>
          <linearGradient id="lsMorningSky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#bae6fd" />
            <stop offset="55%" stopColor="#e0f2fe" />
            <stop offset="100%" stopColor="#fef3c7" />
          </linearGradient>
          <linearGradient id="lsWallGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="68%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id="lsFloorGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="45%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id="lsSunBeam" x1="0" y1="0" x2="1" y2="0.8">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.52" />
            <stop offset="55%" stopColor="#fde68a" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#fef9c3" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="lsCeiling" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#f8fafc" />
          </linearGradient>
        </defs>

        {/* Ceiling & bright LED corridor panels */}
        <polygon points="0,0 800,0 640,88 160,88" fill="url(#lsCeiling)" />
        <polygon points="330,14 470,14 452,32 348,32" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
        <polygon points="355,46 445,46 436,58 364,58" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />

        {/* Back hallway wall (far end sunlit entrance) */}
        <rect x="160" y="88" width="480" height="192" fill="#f1f5f9" />
        <rect x="160" y="218" width="480" height="62" fill="#dbeafe" />
        <line x1="160" y1="218" x2="640" y2="218" stroke="#94a3b8" strokeWidth="2.5" />

        {/* Back glass double doors looking onto sunny courtyard */}
        <rect x="336" y="128" width="128" height="152" fill="#334155" rx="2" />
        <rect x="342" y="134" width="56" height="142" fill="url(#lsMorningSky)" />
        <rect x="402" y="134" width="56" height="142" fill="url(#lsMorningSky)" />
        {/* Courtyard trees silhouette in morning sunlight */}
        <circle cx="366" cy="224" r="24" fill="#86efac" opacity="0.7" />
        <circle cx="434" cy="228" r="20" fill="#4ade80" opacity="0.65" />
        <rect x="342" y="206" width="56" height="4" fill="#475569" />
        <rect x="402" y="206" width="56" height="4" fill="#475569" />

        {/* Wall clock showing 07:50 before classes begin */}
        <circle cx="400" cy="108" r="14" fill="#ffffff" stroke="#334155" strokeWidth="2.5" />
        <line x1="400" y1="108" x2="400" y2="99" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
        <line x1="400" y1="108" x2="408" y2="112" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
        <circle cx="400" cy="108" r="2" fill="#ef4444" />

        {/* Left perspective wall with tall modern morning windows */}
        <polygon points="0,0 160,88 160,280 0,382" fill="url(#lsWallGrad)" />
        <polygon points="0,282 160,218 160,280 0,382" fill="#dbeafe" />
        {/* Window 1 */}
        <polygon points="22,60 76,84 76,222 22,248" fill="url(#lsMorningSky)" stroke="#64748b" strokeWidth="4" />
        <line x1="49" y1="72" x2="49" y2="235" stroke="#64748b" strokeWidth="2.5" />
        <line x1="22" y1="154" x2="76" y2="152" stroke="#64748b" strokeWidth="2.5" />
        {/* Window 2 */}
        <polygon points="94,92 138,110 138,214 94,230" fill="url(#lsMorningSky)" stroke="#64748b" strokeWidth="3.5" />
        <line x1="116" y1="101" x2="116" y2="222" stroke="#64748b" strokeWidth="2" />

        {/* Right perspective wall with sleek modern steel-blue lockers & bulletin board */}
        <polygon points="800,0 640,88 640,280 800,382" fill="url(#lsWallGrad)" />
        <polygon points="800,282 640,218 640,280 800,382" fill="#dbeafe" />
        {/* Lockers bank */}
        <polygon points="656,120 778,86 778,342 656,272" fill="#3b82f6" opacity="0.88" stroke="#1e3a8a" strokeWidth="2.5" />
        <line x1="686" y1="112" x2="686" y2="289" stroke="#1e40af" strokeWidth="2" />
        <line x1="716" y1="103" x2="716" y2="306" stroke="#1e40af" strokeWidth="2" />
        <line x1="747" y1="95" x2="747" y2="324" stroke="#1e40af" strokeWidth="2" />
        {/* Locker vents */}
        {[664, 694, 724, 755].map((lx, idx) => (
          <g key={lx}>
            <line x1={lx} y1={134 - idx * 7} x2={lx + 14} y2={130 - idx * 7} stroke="#bfdbfe" strokeWidth="2" />
            <line x1={lx} y1={141 - idx * 7} x2={lx + 14} y2={137 - idx * 7} stroke="#bfdbfe" strokeWidth="2" />
            <rect x={lx + 14} y={190 - idx * 4} width="3" height="10" fill="#e2e8f0" rx="1" />
          </g>
        ))}

        {/* Clean polished terrazzo floor */}
        <polygon points="0,382 160,280 640,280 800,382 800,450 0,450" fill="url(#lsFloorGrad)" />
        {/* Corridor runner stripe */}
        <polygon points="210,280 590,280 680,450 120,450" fill="#eff6ff" opacity="0.65" />
        <line x1="210" y1="280" x2="120" y2="450" stroke="#60a5fa" strokeWidth="3" opacity="0.55" />
        <line x1="590" y1="280" x2="680" y2="450" stroke="#60a5fa" strokeWidth="3" opacity="0.55" />
        {/* Tile perspective lines */}
        <line x1="160" y1="280" x2="0" y2="382" stroke="#94a3b8" strokeWidth="1.5" />
        <line x1="640" y1="280" x2="800" y2="382" stroke="#94a3b8" strokeWidth="1.5" />
        <line x1="65" y1="340" x2="735" y2="340" stroke="#cbd5e1" strokeWidth="1.5" />
        <line x1="25" y1="395" x2="775" y2="395" stroke="#cbd5e1" strokeWidth="1.5" />

        {/* Warm sunlight beams across corridor floor */}
        <polygon points="22,120 76,120 360,445 120,445" fill="url(#lsSunBeam)" />
        <polygon points="94,140 138,140 440,410 230,410" fill="url(#lsSunBeam)" />

        {/* Background students walking cheerfully in far corridor */}
        <g opacity="0.7">
          <circle cx="290" cy="236" r="7" fill="#fde68a" />
          <rect x="283" y="244" width="14" height="24" rx="4" fill="#1e3a8a" />
          <rect x="284" y="268" width="5" height="14" fill="#334155" />
          <rect x="291" y="268" width="5" height="14" fill="#334155" />

          <circle cx="515" cy="238" r="7" fill="#fed7aa" />
          <rect x="508" y="246" width="14" height="22" rx="4" fill="#0f766e" />
          <rect x="509" y="268" width="5" height="14" fill="#334155" />
          <rect x="516" y="268" width="5" height="14" fill="#334155" />
        </g>

        {/* FRIEND 1 (Left - smiling male classmate holding notebook) */}
        <g transform="translate(275, 290)">
          <ellipse cx="0" cy="112" rx="28" ry="8" fill="#64748b" opacity="0.28" />
          {/* Legs & sneakers */}
          <rect x="-14" y="54" width="11" height="52" rx="3" fill="#1e293b" />
          <rect x="3" y="54" width="11" height="52" rx="3" fill="#1e293b" />
          <rect x="-16" y="102" width="15" height="8" rx="3" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />
          <rect x="2" y="102" width="15" height="8" rx="3" fill="#f8fafc" stroke="#334155" strokeWidth="1.5" />
          {/* Blazer torso */}
          <rect x="-19" y="4" width="38" height="54" rx="8" fill="#1e3a8a" />
          <polygon points="-8,4 8,4 0,24" fill="#f8fafc" />
          <rect x="-2" y="12" width="4" height="16" fill="#0284c7" />
          {/* Left arm gesturing happily toward protagonist */}
          <path d="M18,12 Q36,22 44,4" stroke="#1e3a8a" strokeWidth="11" strokeLinecap="round" fill="none" />
          <circle cx="45" cy="3" r="6" fill="#f8d8be" />
          {/* Right arm holding blue notebook */}
          <path d="M-18,14 L-24,42" stroke="#1e3a8a" strokeWidth="10" strokeLinecap="round" />
          <rect x="-32" y="34" width="16" height="22" rx="2" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.5" />
          {/* Head & happy smile */}
          <circle cx="0" cy="-16" r="19" fill="#f8d8be" />
          <path d="M-20,-18 C-18,-39 18,-39 20,-18 C14,-25 4,-26 -8,-23 Z" fill="#451a03" />
          <circle cx="-6" cy="-16" r="2.4" fill="#0f172a" />
          <circle cx="7" cy="-16" r="2.4" fill="#0f172a" />
          <path d="M-4,-8 Q1,-3 8,-8" stroke="#991b1b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <circle cx="-11" cy="-11" r="3" fill="#fda4af" opacity="0.55" />
          <circle cx="11" cy="-11" r="3" fill="#fda4af" opacity="0.55" />
        </g>

        {/* PROTAGONIST (Center - smiling brightly, matching gender) */}
        <g transform="translate(402, 282)">
          <ellipse cx="0" cy="122" rx="32" ry="9" fill="#475569" opacity="0.32" />
          {isFemale ? (
            <>
              {/* Skirt & socks */}
              <rect x="-12" y="64" width="9" height="50" rx="2" fill="#fde6d2" />
              <rect x="3" y="64" width="9" height="50" rx="2" fill="#fde6d2" />
              <rect x="-12" y="92" width="9" height="20" fill="#f8fafc" />
              <rect x="3" y="92" width="9" height="20" fill="#f8fafc" />
              <rect x="-14" y="110" width="13" height="8" rx="3" fill="#1e293b" />
              <rect x="2" y="110" width="13" height="8" rx="3" fill="#1e293b" />
              <polygon points="-18,48 18,48 24,78 -24,78" fill="#1e293b" />
            </>
          ) : (
            <>
              <rect x="-15" y="56" width="12" height="58" rx="3" fill="#0f172a" />
              <rect x="3" y="56" width="12" height="58" rx="3" fill="#0f172a" />
              <rect x="-17" y="110" width="16" height="8" rx="3" fill="#f8fafc" stroke="#1e293b" strokeWidth="1.5" />
              <rect x="2" y="110" width="16" height="8" rx="3" fill="#f8fafc" stroke="#1e293b" strokeWidth="1.5" />
            </>
          )}

          {/* Crisp blazer & ribbon/tie */}
          <rect x="-20" y="2" width="40" height="54" rx="9" fill="#1e293b" />
          <polygon points="-9,2 9,2 0,24" fill="#ffffff" />
          <rect x="-3" y="10" width="6" height="18" rx="1" fill="#e11d48" />

          {/* Arms relaxed & happy wave */}
          <path d="M-20,12 Q-34,26 -24,44" stroke="#1e293b" strokeWidth="10" strokeLinecap="round" fill="none" />
          <circle cx="-24" cy="46" r="5.5" fill="#f5d0b5" />
          <path d="M20,12 Q36,4 42,-12" stroke="#1e293b" strokeWidth="10" strokeLinecap="round" fill="none" />
          <circle cx="43" cy="-14" r="5.5" fill="#f5d0b5" />

          {/* Hair back if female */}
          {isFemale && (
            <path d="M-22,-18 L-24,18 L24,18 L22,-18 Z" fill="#291d19" />
          )}

          {/* Face */}
          <circle cx="0" cy="-18" r="20" fill="#f5d0b5" />
          <path d="M-21,-20 C-18,-42 18,-42 21,-20 C12,-28 -10,-28 -21,-20 Z" fill="#291d19" />
          {/* Happy squinting-bright eyes & big smile */}
          <circle cx="-7" cy="-18" r="2.6" fill="#0f172a" />
          <circle cx="7" cy="-18" r="2.6" fill="#0f172a" />
          <circle cx="-6" cy="-19" r="0.9" fill="#ffffff" />
          <circle cx="8" cy="-19" r="0.9" fill="#ffffff" />
          <path d="M-7,-9 Q0,-1 7,-9" stroke="#991b1b" strokeWidth="2.5" fill="#fda4af" strokeLinecap="round" />
          <circle cx="-12" cy="-12" r="3.2" fill="#fb7185" opacity="0.5" />
          <circle cx="12" cy="-12" r="3.2" fill="#fb7185" opacity="0.5" />
        </g>

        {/* FRIEND 2 (Right - smiling female classmate laughing along) */}
        <g transform="translate(525, 294)">
          <ellipse cx="0" cy="110" rx="28" ry="8" fill="#64748b" opacity="0.28" />
          <rect x="-11" y="62" width="8" height="44" fill="#f8d8be" />
          <rect x="3" y="62" width="8" height="44" fill="#f8d8be" />
          <rect x="-11" y="88" width="8" height="16" fill="#ffffff" />
          <rect x="3" y="88" width="8" height="16" fill="#ffffff" />
          <rect x="-13" y="102" width="12" height="7" rx="3" fill="#1e293b" />
          <rect x="2" y="102" width="12" height="7" rx="3" fill="#1e293b" />
          <polygon points="-16,46 16,46 21,72 -21,72" fill="#334155" />
          {/* Torso */}
          <rect x="-17" y="4" width="34" height="46" rx="8" fill="#0f766e" />
          <polygon points="-7,4 7,4 0,21" fill="#f8fafc" />
          <rect x="-5" y="10" width="10" height="5" rx="2" fill="#fbbf24" />
          {/* Arms */}
          <path d="M-17,12 Q-34,16 -40,2" stroke="#0f766e" strokeWidth="9.5" strokeLinecap="round" fill="none" />
          <circle cx="-41" cy="1" r="5" fill="#f8d8be" />
          <path d="M17,12 L22,42" stroke="#0f766e" strokeWidth="9.5" strokeLinecap="round" />
          <circle cx="22" cy="44" r="5" fill="#f8d8be" />
          {/* Ponytail & face */}
          <ellipse cx="18" cy="-16" rx="7" ry="14" transform="rotate(15 18 -16)" fill="#7c2d12" />
          <circle cx="0" cy="-16" r="18.5" fill="#f8d8be" />
          <path d="M-19,-18 C-16,-38 16,-38 19,-18 C10,-26 -8,-26 -19,-18 Z" fill="#7c2d12" />
          <circle cx="-6" cy="-16" r="2.3" fill="#0f172a" />
          <circle cx="6" cy="-16" r="2.3" fill="#0f172a" />
          <path d="M-5,-8 Q0,-2 5,-8" stroke="#991b1b" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <circle cx="-10" cy="-11" r="2.8" fill="#fda4af" opacity="0.55" />
          <circle cx="10" cy="-11" r="2.8" fill="#fda4af" opacity="0.55" />
        </g>

        {/* Friendly chat speech bubbles above the trio */}
        <g transform="translate(318, 198)">
          <rect x="0" y="0" width="58" height="28" rx="10" fill="#ffffff" stroke="#38bdf8" strokeWidth="2" />
          <polygon points="16,28 24,28 14,37" fill="#ffffff" stroke="#38bdf8" strokeWidth="1.5" />
          <circle cx="17" cy="14" r="3" fill="#38bdf8" />
          <circle cx="29" cy="14" r="3" fill="#38bdf8" />
          <circle cx="41" cy="14" r="3" fill="#38bdf8" />
        </g>
        <g transform="translate(454, 206)">
          <rect x="0" y="0" width="56" height="28" rx="10" fill="#ffffff" stroke="#f59e0b" strokeWidth="2" />
          <polygon points="34,28 42,28 44,37" fill="#ffffff" stroke="#f59e0b" strokeWidth="1.5" />
          <path d="M16,12 Q28,22 40,12" stroke="#f59e0b" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        </g>

        {/* Protagonist subtle name tag pill-free label */}
        <text
          x="402"
          y="224"
          textAnchor="middle"
          fill="#0f172a"
          fontSize="12"
          fontWeight="700"
          fontFamily="sans-serif"
          opacity="0.82"
        >
          {playerName}
        </text>
      </svg>

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3.5 py-2.5">
        <p className="text-[11px] sm:text-xs text-amber-100 font-medium">{caption}</p>
      </div>
    </div>
  );
};
