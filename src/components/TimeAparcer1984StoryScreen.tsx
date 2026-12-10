import React, { RefObject } from 'react';
import { ArrowLeft, BookOpen, Orbit, Sparkles } from 'lucide-react';
import { Language } from '../types/game';
import { getTimeAparcer1984Lore } from '../i18n/timeAparcer1984Lore';

interface TimeAparcer1984StoryScreenProps {
  language: Language;
  containerRef: RefObject<HTMLDivElement | null>;
  onBack: () => void;
}

export const TimeAparcer1984StoryScreen: React.FC<TimeAparcer1984StoryScreenProps> = ({
  language,
  containerRef,
  onBack,
}) => {
  const copy = getTimeAparcer1984Lore(language);

  return (
    <main
      ref={containerRef}
      className="relative h-[100dvh] w-full overflow-y-auto overflow-x-hidden bg-[#050713] text-white"
    >
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(20,71,112,.38),transparent_52%),radial-gradient(ellipse_at_80%_90%,rgba(76,31,114,.2),transparent_48%)]" />
      <div className="relative mx-auto flex min-h-full w-full max-w-4xl flex-col px-4 py-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8 sm:py-8">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-cyan-200/15 pb-4 sm:mb-10">
          <button
            data-gp-item="true"
            onClick={onBack}
            className="flex min-h-11 items-center gap-2 border border-cyan-200/25 bg-black/45 px-4 text-sm text-cyan-50 transition hover:border-cyan-200/60 hover:bg-cyan-950/55"
          >
            <ArrowLeft className="h-4 w-4" />{copy.back}
          </button>
          <span className="inline-flex items-center gap-2 border border-amber-200/25 bg-amber-950/35 px-3 py-2 font-mono text-[10px] font-bold tracking-[.12em] text-amber-100 sm:text-xs">
            <Sparkles className="h-3.5 w-3.5 text-amber-200" />{copy.unlocked}
          </span>
        </header>

        <section className="mb-6 border border-cyan-200/20 bg-[#07101b]/85 p-5 shadow-[0_0_55px_rgba(34,211,238,.08)] sm:mb-8 sm:p-8">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center border border-cyan-200/35 bg-cyan-950/45 text-cyan-100 shadow-[0_0_25px_rgba(34,211,238,.13)]">
              <Orbit className="h-6 w-6" />
            </span>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[.24em] text-cyan-300">{copy.archiveTitle}</p>
              <h1 className="mt-1 font-display text-2xl text-white sm:text-4xl">{copy.title}</h1>
            </div>
          </div>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">{copy.subtitle}</p>
        </section>

        <div className="space-y-4 sm:space-y-5">
          {copy.chapters.map((chapter, index) => (
            <article
              key={chapter.title}
              className="grid gap-3 border border-white/10 bg-[#080b15]/90 p-4 sm:grid-cols-[2.5rem_1fr] sm:gap-4 sm:p-6"
            >
              <span className="flex h-9 w-9 items-center justify-center border border-cyan-300/25 bg-cyan-950/40 font-mono text-sm font-bold text-cyan-200">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div>
                <h2 className="font-display text-lg text-cyan-100 sm:text-xl">{chapter.title}</h2>
                <p className="mt-2 text-sm leading-7 text-zinc-300">{chapter.body}</p>
              </div>
            </article>
          ))}
        </div>

        <footer className="mt-6 flex items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-zinc-400 sm:mt-8">
          <span className="inline-flex items-center gap-2"><BookOpen className="h-4 w-4 text-amber-200" />{copy.creator}</span>
          <span className="font-mono text-cyan-300/70">1984 / ARCHIVE</span>
        </footer>
      </div>
    </main>
  );
};
