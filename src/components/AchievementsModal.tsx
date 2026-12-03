import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Crosshair,
  Crown,
  Download,
  Ghost,
  Gift,
  KeyRound,
  Lock,
  Palette,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  ACHIEVEMENTS,
  AchievementCategory,
  getAchievementStats,
} from '../game/achievements';
import { ACHIEVEMENT_TRANSLATIONS } from '../i18n/achievementTranslations';
import { Language, SavedProgress } from '../types/game';
import { useDualScreen, useViewportLayout } from '../utils/deviceLayout';
import { DUAL_SCREEN_COPY } from '../utils/dualScreenBridge';
import { useGamepadNav } from '../utils/useGamepadNav';

type ModalTab = 'all' | AchievementCategory | 'certificate';

interface AchievementsModalProps {
  language: Language;
  progress: SavedProgress;
  playerName: string;
  initialTab?: ModalTab;
  onClose: () => void;
}

function formatDuration(secs: number | null): string {
  if (secs === null || !Number.isFinite(secs)) return '--:--';
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(/\s+/);
  let line = '';
  let currY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
    currY += lineHeight;
  }
  return currY;
}

function downloadCertificatePng(
  recipientName: string,
  issuedDate: string,
  bestTimeText: string,
  copy: {
    academy: string;
    title: string;
    subtitle: string;
    awardedTo: string;
    statement: string;
    verification: string;
    issuedOn: string;
    bestTime: string;
    signatureTitle: string;
    signatureNames: string;
  }
) {
  const W = 1600;
  const H = 1100;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background velvet obsidian gradient
  const bg = ctx.createRadialGradient(W / 2, H * 0.42, 80, W / 2, H / 2, W * 0.72);
  bg.addColorStop(0, '#19131c');
  bg.addColorStop(0.55, '#0f0c12');
  bg.addColorStop(1, '#060508');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle parchment panel texture inside frame
  ctx.fillStyle = 'rgba(245, 232, 204, 0.025)';
  ctx.fillRect(72, 72, W - 144, H - 144);

  // Double gold filigree borders
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(68, 68, W - 136, H - 136);

  // Corner gold ornaments
  const corners: [number, number, number, number][] = [
    [68, 68, 1, 1],
    [W - 68, 68, -1, 1],
    [68, H - 68, 1, -1],
    [W - 68, H - 68, -1, -1],
  ];
  ctx.strokeStyle = '#f5d77a';
  ctx.lineWidth = 2.5;
  for (const [cx, cy, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + sy * 42);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + sx * 42, cy);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx + sx * 16, cy + sy * 16, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#f5d77a';
    ctx.fill();
  }

  // Crest emblem at top center
  const crestX = W / 2;
  const crestY = 172;
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(crestX, crestY, 44, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath();
  ctx.arc(crestX, crestY, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(crestX, crestY - 18);
  ctx.lineTo(crestX - 13, crestY + 4);
  ctx.lineTo(crestX, crestY + 20);
  ctx.lineTo(crestX + 13, crestY + 4);
  ctx.closePath();
  ctx.stroke();

  // Academy Header
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e5c158';
  ctx.font = '600 22px Cinzel, Georgia, serif';
  ctx.fillText(copy.academy.toUpperCase(), W / 2, 256);

  // Main Certificate Title
  ctx.fillStyle = '#faf3e4';
  ctx.font = '700 54px Cinzel, Georgia, serif';
  ctx.fillText(copy.title, W / 2, 330);

  // Subtitle
  ctx.fillStyle = '#b7ada0';
  ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(copy.subtitle, W / 2, 376);

  // Horizontal hairline rule
  const gradLine = ctx.createLinearGradient(280, 412, W - 280, 412);
  gradLine.addColorStop(0, 'rgba(212, 175, 55, 0)');
  gradLine.addColorStop(0.5, 'rgba(212, 175, 55, 0.85)');
  gradLine.addColorStop(1, 'rgba(212, 175, 55, 0)');
  ctx.strokeStyle = gradLine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(280, 412);
  ctx.lineTo(W - 280, 412);
  ctx.stroke();

  // Awarded To
  ctx.fillStyle = '#c4b8a8';
  ctx.font = '400 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(copy.awardedTo, W / 2, 468);

  // Recipient Name
  ctx.fillStyle = '#fde68a';
  ctx.font = '700 62px Cinzel, Georgia, serif';
  ctx.fillText(recipientName, W / 2, 548);

  // Name underline
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 260, 570);
  ctx.lineTo(W / 2 + 260, 570);
  ctx.stroke();

  // Body statement wrapped neatly
  ctx.fillStyle = '#e7dfd4';
  ctx.font = '400 24px "Plus Jakarta Sans", system-ui, sans-serif';
  const afterStatementY = wrapCanvasText(ctx, copy.statement, W / 2, 636, 1080, 38);

  // 100% Verification seal line
  ctx.fillStyle = '#6ee7b7';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(`100% · ${copy.verification}`, W / 2, Math.max(afterStatementY + 28, 790));

  // Bottom 3 metadata / seal columns
  const footerY = 930;
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(170, 868);
  ctx.lineTo(W - 170, 868);
  ctx.stroke();

  // Left: Issued Date
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9ca3af';
  ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(copy.issuedOn, 180, footerY - 12);
  ctx.fillStyle = '#f3eee8';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(issuedDate, 180, footerY + 24);

  // Center: Signature
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d4af37';
  ctx.font = '600 22px Cinzel, Georgia, serif';
  ctx.fillText(copy.signatureNames, W / 2, footerY + 12);
  ctx.fillStyle = '#9ca3af';
  ctx.font = '500 16px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(copy.signatureTitle, W / 2, footerY + 42);

  // Right: Best Time
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9ca3af';
  ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(copy.bestTime, W - 180, footerY - 12);
  ctx.fillStyle = '#f3eee8';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(bestTimeText, W - 180, footerY + 24);

  const link = document.createElement('a');
  link.download = 'certificado_melhor_jogador_maldicao_estudantil.png';
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  language,
  progress,
  playerName,
  initialTab = 'all',
  onClose,
}) => {
  const [tab, setTab] = useState<ModalTab>(initialTab);
  const [downloadedNotice, setDownloadedNotice] = useState(false);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const { layout, isLandscapePhone } = useViewportLayout();
  const ds = useDualScreen();
  const dsCopy = DUAL_SCREEN_COPY[language];

  const at = ACHIEVEMENT_TRANSLATIONS[language];
  const stats = useMemo(() => getAchievementStats(progress), [progress]);
  const unlockedSet = useMemo(
    () => new Set(progress.unlockedAchievements ?? []),
    [progress.unlockedAchievements]
  );

  useGamepadNav({
    active: true,
    containerRef: modalRef,
    onBack: onClose,
  });

  const visibleAchievements = useMemo(() => {
    if (tab === 'story') return ACHIEVEMENTS.filter((a) => a.category === 'story');
    if (tab === 'secret') return ACHIEVEMENTS.filter((a) => a.category === 'secret');
    if (tab === 'dlc') return ACHIEVEMENTS.filter((a) => a.category === 'dlc');
    return ACHIEVEMENTS;
  }, [tab]);

  const recipientName = progress.certificatePlayerName || playerName || 'Renato';
  const issuedDate = useMemo(() => {
    const raw = progress.certificateEarnedAt;
    if (!raw) return new Date().toLocaleDateString();
    try {
      return new Date(raw).toLocaleDateString();
    } catch {
      return new Date().toLocaleDateString();
    }
  }, [progress.certificateEarnedAt]);

  const containerWidth =
    layout === 'pc'
      ? 'max-w-4xl h-[88dvh] max-h-[820px]'
      : layout === 'tablet'
        ? 'max-w-2xl h-[88dvh] max-h-[800px]'
        : isLandscapePhone
          ? 'max-w-2xl h-[94dvh]'
          : 'max-w-md h-[90dvh]';

  const handleDownloadCertificate = () => {
    soundEngine.playAchievementUnlock();
    downloadCertificatePng(
      recipientName,
      issuedDate,
      formatDuration(progress.bestTimeSeconds),
      {
        academy: at.certAcademy,
        title: at.certTitle,
        subtitle: at.certSubtitle,
        awardedTo: at.certAwardedTo,
        statement: at.certStatement,
        verification: at.certVerification,
        issuedOn: at.certIssuedOn,
        bestTime: at.certBestTime,
        signatureTitle: at.certSignatureTitle,
        signatureNames: at.certSignatureNames,
      }
    );
    setDownloadedNotice(true);
    window.setTimeout(() => setDownloadedNotice(false), 3500);
  };

  const renderTabsBar = () => (
    <div className="flex items-center gap-1 p-1 bg-[#0a090d] border border-[#241e27] overflow-x-auto">
      <button
        data-gp-item="true"
        onClick={() => {
          soundEngine.playUiClick();
          setTab('all');
        }}
        className={`min-h-[38px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          tab === 'all'
            ? 'bg-[#211b26] text-white border border-[#3e3243]'
            : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
        }`}
      >
        {at.tabAll} ({stats.totalUnlocked}/{stats.totalCount})
      </button>
      <button
        data-gp-item="true"
        onClick={() => {
          soundEngine.playUiClick();
          setTab('story');
        }}
        className={`min-h-[38px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          tab === 'story'
            ? 'bg-[#211b26] text-white border border-[#3e3243]'
            : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
        }`}
      >
        {at.tabStory} ({stats.storyCount}/{stats.storyTotal})
      </button>
      <button
        data-gp-item="true"
        onClick={() => {
          soundEngine.playUiClick();
          setTab('secret');
        }}
        className={`min-h-[38px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          tab === 'secret'
            ? 'bg-[#211b26] text-white border border-[#3e3243]'
            : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
        }`}
      >
        {at.tabSecrets} ({stats.secretCount}/{stats.secretTotal})
      </button>
      <button
        data-gp-item="true"
        onClick={() => {
          soundEngine.playUiClick();
          setTab('dlc');
        }}
        className={`min-h-[38px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          tab === 'dlc'
            ? 'bg-[#211b26] text-white border border-[#3e3243]'
            : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
        }`}
      >
        {at.tabDlc} ({stats.dlcCount}/{stats.dlcTotal})
      </button>
      <button
        data-gp-item="true"
        onClick={() => {
          soundEngine.playUiClick();
          setTab('certificate');
        }}
        className={`min-h-[38px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ml-auto ${
          tab === 'certificate'
            ? stats.is100
              ? 'bg-amber-950/80 text-amber-200 border border-amber-500/70'
              : 'bg-[#211b26] text-white border border-[#3e3243]'
            : stats.is100
              ? 'text-amber-300 hover:text-amber-200 border border-amber-800/40'
              : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
        }`}
      >
        <Award className="w-3.5 h-3.5" />
        {at.tabCertificate}
      </button>
    </div>
  );

  if (ds.active && !ds.externalDisplayActive) {
    return (
      <div
        ref={modalRef}
        className={`fixed inset-0 z-50 bg-[#050408] flex ${
          ds.orientation === 'horizontal' ? 'flex-row' : 'flex-col'
        } overflow-hidden pointer-events-auto`}
      >
        {/* TOP SCREEN: Summary, Stats & Progress Bar */}
        <div
          style={ds.orientation === 'horizontal' ? { width: `${ds.topPanePx}px`, height: '100%' } : { height: `${ds.topPanePx}px` }}
          className="relative shrink-0 bg-[#0c0a10] p-3 sm:p-5 flex flex-col justify-between overflow-y-auto"
        >
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 shrink-0 flex items-center justify-center border ${
                stats.is100
                  ? 'bg-amber-950/60 border-amber-500/70 text-amber-300'
                  : 'bg-red-950/50 border-red-700/60 text-red-300'
              }`}
            >
              <Trophy className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-mono-tabular uppercase tracking-widest text-zinc-400 mb-0.5">
                {dsCopy.topScreenLabel} · {ds.handheldModel || 'DS'}
              </div>
              <h2 className="font-display text-lg sm:text-xl text-[#f5f0ea] leading-tight">
                {at.modalTitle}
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5 leading-snug">{at.modalSubtitle}</p>
            </div>
          </div>

          <div className="space-y-2.5 my-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-zinc-300">
                <span className="font-semibold text-[#f5f0ea]">{at.progressSummary}</span>
                <span className="font-mono-tabular text-amber-300 font-bold">
                  {stats.totalUnlocked}/{stats.totalCount} ({stats.percent}%)
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-zinc-400 font-mono-tabular text-[11px]">
                <span>{at.endingsLabel}: {stats.endingsCount}/5</span>
                <span>·</span>
                <span>{at.passagesLabel}: {stats.passagesFound}/11</span>
                <span>·</span>
                <span className={stats.hasRainbowBook ? 'text-amber-300 font-semibold' : ''}>
                  {at.specialBookLabel}: {stats.hasRainbowBook ? at.foundYes : at.foundNo}
                </span>
              </div>
            </div>

            <div className="w-full h-2.5 bg-[#1a1620] overflow-hidden border border-[#2b232e]">
              <div
                className={`h-full transition-all duration-300 ${
                  stats.is100
                    ? 'bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500'
                    : 'bg-gradient-to-r from-red-800 to-amber-500'
                }`}
                style={{ width: `${stats.percent}%` }}
              />
            </div>

            {stats.is100 && (
              <div className="p-2.5 bg-[#171310] border border-amber-600/60 flex items-center justify-between gap-2">
                <div className="text-xs font-display text-amber-300 truncate">{at.toast100Title}</div>
                <span className="text-[11px] text-amber-200 font-mono-tabular">100%</span>
              </div>
            )}
          </div>

          <div className="text-[11px] text-zinc-500 text-center border-t border-[#241e27] pt-2">
            {dsCopy.modalTopBanner}
          </div>
        </div>

        {/* HINGE */}
        <div
          style={ds.orientation === 'horizontal' ? { width: `${ds.hingePx}px`, height: '100%' } : { height: `${ds.hingePx}px` }}
          className="shrink-0 bg-black flex items-center justify-center border-[#1f1924]"
        >
          <div className={ds.orientation === 'horizontal' ? 'w-px h-14 bg-zinc-800' : 'w-14 h-px bg-zinc-800'} />
        </div>

        {/* BOTTOM SCREEN: Tabs + Close + Scrollable Achievement List */}
        <div
          style={ds.orientation === 'horizontal' ? { width: `${ds.bottomPanePx}px`, height: '100%' } : { height: `${ds.bottomPanePx}px` }}
          className="shrink-0 bg-[#0d0b10] border-t border-[#2a222f] flex flex-col overflow-hidden"
        >
          <div className="px-2.5 py-2 bg-[#120f17] border-b border-[#29222b] flex items-center gap-2 shrink-0">
            <div className="flex-1 min-w-0">{renderTabsBar()}</div>
            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              className="min-w-[40px] min-h-[40px] px-2.5 bg-[#1b1520] hover:bg-red-950/60 border border-[#3a2f42] text-zinc-200 flex items-center justify-center gap-1 text-xs cursor-pointer shrink-0"
              aria-label={at.close}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {tab !== 'certificate' ? (
              visibleAchievements.map((def) => {
                const earned = unlockedSet.has(def.id);
                const copy = at.items[def.id];
                const isMysteryLocked = Boolean(def.isMystery && !earned);
                const displayTitle = isMysteryLocked ? at.mysteryLockedTitle : copy.title;
                const displayDesc = isMysteryLocked ? at.mysteryLockedDesc : copy.desc;
                return (
                  <div
                    key={def.id}
                    className={`p-3 border flex items-start gap-2.5 ${
                      earned
                        ? def.isHardest
                          ? 'bg-[#191410] border-amber-500/70'
                          : def.isMystery
                            ? 'bg-[#131020] border-indigo-500/70'
                            : 'bg-[#141118] border-emerald-700/50'
                        : def.isMystery
                          ? 'bg-[#100d1a] border-indigo-900/60'
                          : 'bg-[#0f0d13] border-[#241e27]'
                    }`}
                  >
                    {def.isMystery && (
                      <div
                        className={`w-7 h-7 shrink-0 flex items-center justify-center border font-display text-sm font-bold ${
                          earned
                            ? 'bg-indigo-950/70 border-indigo-400/70 text-indigo-200'
                            : 'bg-indigo-950/40 border-indigo-700/50 text-indigo-300'
                        }`}
                      >
                        ?
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className={`text-xs font-semibold ${earned ? 'text-[#f5f0ea]' : 'text-zinc-300'}`}>
                          {displayTitle}
                        </h3>
                        {earned ? (
                          <Check className={`w-3.5 h-3.5 shrink-0 ${def.isHardest ? 'text-amber-300' : 'text-emerald-400'}`} />
                        ) : (
                          <Lock className="w-3 h-3 shrink-0 text-zinc-500" />
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-400 leading-snug mt-0.5">{displayDesc}</p>
                    </div>
                  </div>
                );
              })
            ) : !stats.is100 ? (
              <div className="text-center py-4 space-y-2">
                <h3 className="font-display text-base text-[#f5f0ea]">{at.certLockedTitle}</h3>
                <p className="text-xs text-zinc-400">{at.certLockedDesc}</p>
                <div className="font-mono-tabular text-xl font-bold text-amber-300">{stats.percent}% / 100%</div>
              </div>
            ) : (
              <div className="space-y-3 text-center py-2">
                <div className="border border-amber-500/60 bg-[#141018] p-3 space-y-1.5">
                  <div className="text-xs text-amber-300 font-display">{at.certTitle}</div>
                  <div className="text-base font-display text-amber-100">{recipientName}</div>
                  <div className="text-[11px] text-emerald-300 font-mono-tabular">100% · {at.certVerification}</div>
                </div>
                <button
                  data-gp-item="true"
                  onClick={handleDownloadCertificate}
                  className="w-full min-h-[44px] px-4 py-2 bg-amber-600 hover:bg-amber-500 text-black font-semibold text-xs border border-amber-300/70 cursor-pointer flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  {at.certDownloadPng}
                </button>
                {downloadedNotice && <div className="text-xs text-emerald-400">{at.certDownloadedToast}</div>}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-2.5 sm:p-6 pointer-events-auto">
      <div
        ref={modalRef}
        className={`w-full ${containerWidth} bg-[#0d0b10] border border-[#342a34] flex flex-col overflow-hidden shadow-2xl`}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 pt-4 pb-3.5 bg-[#120f17] border-b border-[#29222b] shrink-0 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-10 h-10 shrink-0 flex items-center justify-center border ${
                  stats.is100
                    ? 'bg-amber-950/60 border-amber-500/70 text-amber-300'
                    : 'bg-red-950/50 border-red-700/60 text-red-300'
                }`}
              >
                <Trophy className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-lg sm:text-xl text-[#f5f0ea] leading-tight">
                  {at.modalTitle}
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5 leading-snug">{at.modalSubtitle}</p>
              </div>
            </div>
            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer shrink-0"
              aria-label={at.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Global Progress Meter & Clean Inline Stats */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 text-zinc-300">
                <span className="font-semibold text-[#f5f0ea]">{at.progressSummary}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-amber-300 font-semibold">
                  {stats.totalUnlocked}/{stats.totalCount} ({stats.percent}%)
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-zinc-400 font-mono-tabular">
                <span>
                  {at.endingsLabel}: {stats.endingsCount}/5
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {at.passagesLabel}: {stats.passagesFound}/11
                </span>
                <span aria-hidden="true">·</span>
                <span className={stats.hasRainbowBook ? 'text-amber-300 font-semibold' : ''}>
                  {at.specialBookLabel}: {stats.hasRainbowBook ? at.foundYes : at.foundNo}
                </span>
              </div>
            </div>

            <div className="w-full h-2 bg-[#1a1620] overflow-hidden border border-[#2b232e]">
              <div
                className={`h-full transition-all duration-300 ${
                  stats.is100
                    ? 'bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500'
                    : 'bg-gradient-to-r from-red-800 to-amber-500'
                }`}
                style={{ width: `${stats.percent}%` }}
              />
            </div>
          </div>

          {/* Interactive Filter Tabs */}
          <div className="flex items-center gap-1 p-1 bg-[#0a090d] border border-[#241e27] overflow-x-auto">
            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playUiClick();
                setTab('all');
              }}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                tab === 'all'
                  ? 'bg-[#211b26] text-white border border-[#3e3243]'
                  : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
              }`}
            >
              {at.tabAll} ({stats.totalUnlocked}/{stats.totalCount})
            </button>
            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playUiClick();
                setTab('story');
              }}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                tab === 'story'
                  ? 'bg-[#211b26] text-white border border-[#3e3243]'
                  : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
              }`}
            >
              {at.tabStory} ({stats.storyCount}/{stats.storyTotal})
            </button>
            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playUiClick();
                setTab('secret');
              }}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                tab === 'secret'
                  ? 'bg-[#211b26] text-white border border-[#3e3243]'
                  : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
              }`}
            >
              {at.tabSecrets} ({stats.secretCount}/{stats.secretTotal})
            </button>
            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playUiClick();
                setTab('dlc');
              }}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                tab === 'dlc'
                  ? 'bg-[#211b26] text-white border border-[#3e3243]'
                  : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
              }`}
            >
              {at.tabDlc} ({stats.dlcCount}/{stats.dlcTotal})
            </button>
            <button
              data-gp-item="true"
              onClick={() => {
                soundEngine.playUiClick();
                setTab('certificate');
              }}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ml-auto ${
                tab === 'certificate'
                  ? stats.is100
                    ? 'bg-amber-950/80 text-amber-200 border border-amber-500/70'
                    : 'bg-[#211b26] text-white border border-[#3e3243]'
                  : stats.is100
                    ? 'text-amber-300 hover:text-amber-200 border border-amber-800/40'
                    : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              {at.tabCertificate}
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {tab !== 'certificate' ? (
            <div className="space-y-4">
              {stats.is100 && (
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#171310] border border-amber-600/60">
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-display text-sm sm:text-base text-amber-300">
                      {at.toast100Title}
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">{at.toast100Desc}</p>
                  </div>
                  <button
                    data-gp-item="true"
                    onClick={() => {
                      soundEngine.playUiClick();
                      setTab('certificate');
                    }}
                    className="min-h-[42px] px-4 py-2 bg-amber-700 hover:bg-amber-600 text-black font-semibold text-xs border border-amber-300/60 cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0"
                  >
                    <Award className="w-4 h-4" />
                    {at.viewCertificate}
                  </button>
                </div>
              )}

              <div
                className={`grid gap-3 ${
                  layout === 'pc' ? 'grid-cols-2' : 'grid-cols-1'
                }`}
              >
                {visibleAchievements.map((def) => {
                  const earned = unlockedSet.has(def.id);
                  const copy = at.items[def.id];
                  const isMystery = Boolean(def.isMystery);
                  const isMysteryLocked = isMystery && !earned;
                  const displayTitle = isMysteryLocked ? at.mysteryLockedTitle : copy.title;
                  const displayDesc = isMysteryLocked ? at.mysteryLockedDesc : copy.desc;
                  const IconComp =
                    def.id === 'secret_rainbow_book'
                      ? Sparkles
                      : def.id === 'dlc_ls_pistol'
                        ? Crosshair
                        : def.id === 'dlc_ls_nightmare' ||
                            def.id === 'dlc_rc_nightmare' ||
                            def.id === 'dlc_fg_nightmare' ||
                            def.id === 'dlc_wl_nightmare'
                          ? Crown
                          : def.id === 'dlc_fg_true_justice'
                            ? Swords
                            : def.id === 'dlc_wl_clear'
                              ? Palette
                              : def.id === 'dlc_wl_white_gift'
                                ? Gift
                                : def.id === 'secret_not_for_weak' ||
                                    def.id === 'dlc_ls_clear' ||
                                    def.id === 'dlc_rc_no_death' ||
                                    def.id === 'dlc_fg_everyone_escapes'
                                  ? Ghost
                                  : def.id === 'dlc_rc_clear' || def.id === 'dlc_fg_clear'
                                    ? Skull
                                    : def.id === 'dlc_rc_diary_survivor' ||
                                        def.id === 'dlc_wl_diary_complete'
                                      ? BookOpen
                                      : def.id === 'dlc_ls_hard' ||
                                          def.id === 'dlc_ls_trap_escape' ||
                                          def.id === 'dlc_rc_hard' ||
                                          def.id === 'dlc_fg_all_11_saved' ||
                                          def.id === 'dlc_wl_hard'
                                        ? Shield
                                        : def.category === 'story'
                                          ? BookOpen
                                          : KeyRound;

                  return (
                    <div
                      key={def.id}
                      className={`p-4 border transition-colors flex items-start gap-3.5 ${
                        earned
                          ? def.isHardest
                            ? 'bg-[#191410] border-amber-500/70'
                            : isMystery
                              ? 'bg-[#131020] border-indigo-500/70'
                              : 'bg-[#141118] border-emerald-700/50'
                          : def.isHardest
                            ? 'bg-[#110e15] border-purple-900/60'
                            : isMystery
                              ? 'bg-[#100d1a] border-indigo-900/60'
                              : 'bg-[#0f0d13] border-[#241e27]'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 shrink-0 flex items-center justify-center border ${
                          earned
                            ? def.isHardest
                              ? 'bg-amber-950/70 border-amber-400/70 text-amber-300'
                              : isMystery
                                ? 'bg-indigo-950/70 border-indigo-400/70 text-indigo-200'
                                : 'bg-emerald-950/60 border-emerald-500/60 text-emerald-300'
                            : def.isHardest
                              ? 'bg-purple-950/40 border-purple-700/50 text-purple-300/80'
                              : isMystery
                                ? 'bg-indigo-950/45 border-indigo-700/55 text-indigo-300'
                                : 'bg-[#17131d] border-[#2d2531] text-zinc-500'
                        }`}
                      >
                        {isMystery ? (
                          <span className="font-display text-xl font-bold leading-none" aria-label="?">
                            ?
                          </span>
                        ) : (
                          <IconComp className="w-5 h-5" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3
                            className={`text-sm font-semibold leading-snug ${
                              earned ? 'text-[#f5f0ea]' : 'text-zinc-300'
                            }`}
                          >
                            {displayTitle}
                          </h3>
                          {earned ? (
                            <Check
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                def.isHardest ? 'text-amber-300' : 'text-emerald-400'
                              }`}
                            />
                          ) : (
                            <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-zinc-500" />
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
                          <span>
                            {def.category === 'story'
                              ? at.storyCategoryLabel
                              : def.category === 'dlc'
                                ? def.id.startsWith('dlc_wl_')
                                  ? at.dlc4CategoryLabel
                                  : def.id.startsWith('dlc_fg_')
                                    ? at.dlc3CategoryLabel
                                    : def.id.startsWith('dlc_rc_')
                                      ? at.dlc2CategoryLabel
                                      : at.dlcCategoryLabel
                                : at.secretCategoryLabel}
                          </span>
                          {isMystery && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-indigo-300 font-semibold">
                                {at.mysteryBadgeLabel}
                              </span>
                            </>
                          )}
                          {def.isHardest && def.id === 'secret_rainbow_book' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-300 font-semibold">
                                {at.hardestLabel}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className={earned ? 'text-emerald-400 font-medium' : 'text-zinc-500'}>
                            {earned ? at.unlockedLabel : at.lockedLabel}
                          </span>
                        </div>

                        <p className="text-xs text-zinc-400 leading-relaxed pt-0.5">
                          {displayDesc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : !stats.is100 ? (
            /* Locked Certificate Overview */
            <div className="max-w-lg mx-auto py-6 sm:py-10 text-center space-y-6">
              <div className="w-16 h-16 mx-auto flex items-center justify-center bg-[#15111a] border border-[#3a2d3c] text-zinc-400">
                <Lock className="w-7 h-7" />
              </div>

              <div className="space-y-2">
                <h3 className="font-display text-xl sm:text-2xl text-[#f5f0ea]">
                  {at.certLockedTitle}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                  {at.certLockedDesc}
                </p>
              </div>

              <div className="border-y border-[#272029] py-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-xs text-zinc-400">{at.certRemainingStory}</div>
                  <div className="font-mono-tabular text-lg font-semibold text-[#f5f0ea] mt-0.5">
                    {stats.storyCount} / {stats.storyTotal}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-zinc-400">{at.certRemainingSecrets}</div>
                  <div className="font-mono-tabular text-lg font-semibold text-[#f5f0ea] mt-0.5">
                    {stats.secretCount} / {stats.secretTotal}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-zinc-400">{at.specialBookLabel}</div>
                  <div
                    className={`font-mono-tabular text-lg font-semibold mt-0.5 ${
                      stats.hasRainbowBook ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {stats.hasRainbowBook ? at.foundYes : at.foundNo}
                  </div>
                </div>
              </div>

              <div className="font-mono-tabular text-2xl font-bold text-amber-300">
                {stats.percent}% / 100%
              </div>
            </div>
          ) : (
            /* Unlocked 100% Official Best Player Certificate */
            <div className="max-w-2xl mx-auto space-y-4">
              <div className="relative bg-gradient-to-b from-[#17121b] via-[#0e0b12] to-[#08060a] border-2 border-amber-500/80 p-5 sm:p-8 text-center shadow-2xl">
                <div className="border border-amber-500/35 p-4 sm:p-7 space-y-5">
                  {/* Crest SVG */}
                  <div className="flex justify-center">
                    <svg
                      width="68"
                      height="68"
                      viewBox="0 0 68 68"
                      fill="none"
                      aria-hidden="true"
                    >
                      <circle cx="34" cy="34" r="30" stroke="#d4af37" strokeWidth="1.5" />
                      <circle cx="34" cy="34" r="23" fill="#7f1d1d" stroke="#fde68a" strokeWidth="1.2" />
                      <path
                        d="M34 17L43 34L34 51L25 34L34 17Z"
                        fill="#1f1215"
                        stroke="#fde68a"
                        strokeWidth="1.4"
                      />
                      <circle cx="34" cy="34" r="4" fill="#fde68a" />
                    </svg>
                  </div>

                  <div className="space-y-1">
                    <p className="font-display text-xs tracking-[0.2em] uppercase text-amber-300/90">
                      {at.certAcademy}
                    </p>
                    <h3 className="font-display text-2xl sm:text-3xl text-[#faf3e4] tracking-wide">
                      {at.certTitle}
                    </h3>
                    <p className="text-xs text-zinc-400">{at.certSubtitle}</p>
                  </div>

                  <div className="h-px bg-gradient-to-r from-transparent via-amber-500/60 to-transparent" />

                  <div className="space-y-1.5">
                    <p className="text-xs text-zinc-400">{at.certAwardedTo}</p>
                    <div className="font-display text-2xl sm:text-4xl text-amber-200 tracking-wide break-words">
                      {recipientName}
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-xl mx-auto">
                    {at.certStatement}
                  </p>

                  <div className="text-xs font-mono-tabular text-emerald-300 font-semibold">
                    100% · {at.certVerification}
                  </div>

                  <div className="border-t border-amber-500/25 pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div className="sm:text-left">
                      <div className="text-zinc-400">{at.certIssuedOn}</div>
                      <div className="font-mono-tabular text-[#f5f0ea] font-semibold mt-0.5">
                        {issuedDate}
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="font-display text-amber-300 font-semibold">
                        {at.certSignatureNames}
                      </div>
                      <div className="text-zinc-400 mt-0.5 flex items-center justify-center gap-1">
                        <Shield className="w-3 h-3 text-amber-400" />
                        <span>{at.certSignatureTitle}</span>
                      </div>
                    </div>
                    <div className="sm:text-right">
                      <div className="text-zinc-400">{at.certBestTime}</div>
                      <div className="font-mono-tabular text-[#f5f0ea] font-semibold mt-0.5">
                        {formatDuration(progress.bestTimeSeconds)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-emerald-400 min-h-[1rem]">
                  {downloadedNotice ? at.certDownloadedToast : ''}
                </span>
                <button
                  data-gp-item="true"
                  onClick={handleDownloadCertificate}
                  className="min-h-[44px] px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-black font-semibold text-xs sm:text-sm border border-amber-300/70 cursor-pointer flex items-center gap-2 whitespace-nowrap ml-auto"
                >
                  <Download className="w-4 h-4" />
                  {at.certDownloadPng}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
