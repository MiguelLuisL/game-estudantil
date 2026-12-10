import React from 'react';
import type { Gender } from '../types/game';

interface RpgDuelHeroProps {
  playerName: string;
  gender: Gender;
  guarding: boolean;
  healing: boolean;
  enemyHit: boolean;
}

export const RpgDuelHero: React.FC<RpgDuelHeroProps> = ({
  playerName,
  gender,
  guarding,
  healing,
  enemyHit,
}) => {
  const isFemale = gender === 'female';
  const armorId = isFemale ? 'rpg-hero-armor-girl' : 'rpg-hero-armor-boy';
  const faceId = isFemale ? 'rpg-hero-face-girl' : 'rpg-hero-face-boy';
  const steelId = isFemale ? 'rpg-hero-steel-girl' : 'rpg-hero-steel-boy';
  const trim = isFemale ? '#c4b5fd' : '#93c5fd';
  const hair = isFemale ? '#281522' : '#17191f';

  return (
    <svg
      viewBox="0 0 120 140"
      role="img"
      aria-label={playerName}
      data-hero-style={isFemale ? 'girl' : 'boy'}
      className={`h-full w-auto overflow-visible transition-transform duration-150 drop-shadow-[0_10px_12px_rgba(0,0,0,.72)] ${
        enemyHit ? '-translate-x-2' : ''
      }`}
    >
      <defs>
        <linearGradient id={armorId} x1="0" x2="1" y1="0" y2="1">
          <stop stopColor={isFemale ? '#7c5ce1' : '#3b82f6'} />
          <stop offset=".6" stopColor={isFemale ? '#312e81' : '#172554'} />
          <stop offset="1" stopColor="#080d1a" />
        </linearGradient>
        <linearGradient id={faceId} x1="0" x2="1">
          <stop stopColor="#f5d6bb" />
          <stop offset=".58" stopColor="#d5a587" />
          <stop offset="1" stopColor="#97685b" />
        </linearGradient>
        <linearGradient id={steelId} x1="0" x2="1">
          <stop stopColor="#64748b" />
          <stop offset=".44" stopColor="#f8fafc" />
          <stop offset=".7" stopColor="#bae6fd" />
          <stop offset="1" stopColor="#475569" />
        </linearGradient>
      </defs>

      <ellipse cx="60" cy="131" rx="31" ry="7" fill="rgba(0,0,0,0.68)" />

      {/* Hair behind the head gives the female hero a clearly different silhouette. */}
      {isFemale && (
        <g data-hero-feature="long-hair">
          <path
            d="M46 34 C40 21 49 12 60 13 C74 12 81 22 76 38 L80 58 Q81 67 75 73 L69 70 L70 51 L68 37 C63 32 55 32 50 37 L49 54 L47 72 L41 74 Q38 67 41 57Z"
            fill={hair}
            stroke="#110b16"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M74 26 C84 29 84 38 80 44 L83 49 L78 54 L81 59 L75 67"
            fill="none"
            stroke={hair}
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M78 42 L83 46" fill="none" stroke="#a78bfa" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      <path
        d={
          isFemale
            ? 'M49 88 L46 116 L53 122 L61 118 L62 94Z M65 92 L68 117 L76 122 L84 117 L76 88Z'
            : 'M48 88 L45 119 L52 123 L61 118 L62 92Z M65 91 L69 118 L78 123 L85 118 L77 88Z'
        }
        fill="#111827"
        stroke="#64748b"
        strokeWidth="2"
      />
      <path
        d={
          isFemale
            ? 'M46 115 L62 116 L64 123 L44 125Z M68 116 L84 115 L90 124 L70 125Z'
            : 'M45 118 L62 118 L64 124 L43 126Z M69 118 L85 118 L91 125 L70 126Z'
        }
        fill="#2b2d32"
        stroke={isFemale ? '#c4b5fd' : '#a78b5a'}
        strokeWidth="1.5"
      />

      {/* Broader pauldrons for the boy; tapered lavender armor for the girl. */}
      <path
        d={
          isFemale
            ? 'M40 62 Q42 54 50 52 L70 52 Q78 54 80 62 L84 95 L71 102 L60 96 L49 102 L36 95Z'
            : 'M37 62 Q39 53 48 51 L74 51 Q83 54 84 62 L88 96 L73 103 L61 96 L47 103 L33 96Z'
        }
        fill={`url(#${armorId})`}
        stroke={trim}
        strokeOpacity=".7"
        strokeWidth="1.8"
      />
      <path
        d={
          isFemale
            ? 'M49 54 L60 68 L71 54 L75 92 L60 97 L45 92Z'
            : 'M49 53 L60 68 L73 53 L78 94 L61 89 L44 95Z'
        }
        fill="#26344e"
        stroke={isFemale ? '#a78bfa' : '#64748b'}
        strokeOpacity=".62"
      />
      <path d="M56 55 L61 68 L67 55 L63 88 L58 87Z" fill="#e2e8f0" />
      <path d="M52 60 L60 73 L55 85 L47 71Z" fill={isFemale ? '#a21caf' : '#991b1b'} />
      <path
        d="M44 59 L35 75 L40 87 M78 59 L88 72 L84 84"
        fill="none"
        stroke={`url(#${faceId})`}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d={
          isFemale
            ? 'M48 55 Q60 51 72 55 L76 91 Q60 98 44 91Z'
            : 'M46 54 Q60 49 74 54 L78 91 Q60 101 42 91Z'
        }
        fill={`url(#${armorId})`}
        stroke={trim}
        strokeOpacity=".75"
        strokeWidth="1.7"
      />
      <path d="M47 59 L53 91 M73 59 L67 91" stroke="rgba(226,232,240,.2)" strokeWidth="1.3" />
      <path d="M53 55 L60 72 L68 55 L64 93 L57 93Z" fill="#dbeafe" />
      <polygon points="52,54 68,54 60,72" fill="#e2e8f0" />

      {isFemale ? (
        <g data-hero-feature="split-tabard">
          <path d="M46 91 L60 96 L74 91 L81 108 L69 115 L60 109 L51 115 L39 108Z" fill="#4c1d95" stroke="#c4b5fd" strokeWidth="1.5" />
          <path d="M60 98 L60 109 M46 99 L51 108 M74 99 L69 108" stroke="#ddd6fe" strokeOpacity=".72" strokeWidth="1.4" />
        </g>
      ) : (
        <g data-hero-feature="belt-and-tunic">
          <path d="M46 92 L60 96 L74 92 L76 103 L60 107 L44 103Z" fill="#1e293b" stroke="#60a5fa" strokeWidth="1.5" />
          <path d="M54 96 L60 102 L66 96" fill="none" stroke="#fbbf24" strokeWidth="2" />
        </g>
      )}

      <circle
        cx="60"
        cy="36"
        r={isFemale ? 14 : 15}
        fill={`url(#${faceId})`}
        stroke="#7c5147"
        strokeWidth="1"
      />
      {isFemale ? (
        <g data-hero-feature="braided-ponytail">
          <path
            d="M44 35 C43 21 50 16 60 16 C69 16 76 22 76 35 L70 32 L67 27 Q61 33 54 30 L48 36Z"
            fill={hair}
          />
          <path d="M45 31 L47 45 Q48 50 52 51 L53 38Z M75 31 L73 45 Q72 50 69 51 L68 37Z" fill={hair} />
          <path d="M50 26 Q54 22 58 24 M63 22 Q68 22 71 27" fill="none" stroke="#493044" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M75 40 L78 43" stroke="#a78bfa" strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : (
        <g data-hero-feature="short-hair">
          <path d="M44 36 C43 24 50 18 59 18 C68 18 76 24 76 36 L69 31 L65 32 L60 27 L54 33 L49 30Z" fill={hair} />
          <path d="M44 32 L47 42 M76 32 L73 41" stroke={hair} strokeWidth="3" strokeLinecap="round" />
          <path d="M50 27 L55 23 M60 27 L65 22 M68 28 L72 25" stroke="#393238" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}

      <path d="M51 34 Q55 31 58 34 M63 34 Q67 31 70 34" stroke="#44313a" strokeWidth="1.5" fill="none" />
      <circle cx="55" cy="37" r="1.7" fill="#111827" />
      <circle cx="66" cy="37" r="1.7" fill="#111827" />
      <path d="M60 37 L58 43 L62 44 M56 48 Q61 51 66 47" stroke="#825b50" strokeWidth="1.2" fill="none" strokeLinecap="round" />

      <path d="M78 74 L105 22 L110 24 L83 77Z" fill={`url(#${steelId})`} stroke="#e0f2fe" strokeWidth="1" />
      <line x1="78" y1="74" x2="105" y2="22" stroke="#f8fafc" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="72" y1="68" x2="86" y2="78" stroke={isFemale ? '#c4b5fd' : '#f59e0b'} strokeWidth="4" strokeLinecap="round" />

      {guarding && (
        <circle cx="64" cy="64" r="42" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" strokeWidth="2.5" />
      )}
      {healing && (
        <circle cx="60" cy="60" r="40" fill="rgba(52,211,153,0.22)" stroke="#34d399" strokeWidth="2.5" />
      )}
    </svg>
  );
};
