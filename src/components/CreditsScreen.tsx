import React, { RefObject } from 'react';
import { ArrowLeft, Code2, Gamepad2, Heart, Sparkles } from 'lucide-react';
import { Language } from '../types/game';

type CreditEntry = { heading: string; name: string; detail: string };
interface CreditsCopy {
  menuLabel: string;
  title: string;
  subtitle: string;
  back: string;
  thanks: string;
  entries: CreditEntry[];
}

const CREDITS: Record<Language, CreditsCopy> = {
  'pt-PT': {
    menuLabel: 'Créditos', title: 'Créditos', subtitle: 'As pessoas, ideias e ferramentas por trás desta aventura.',
    back: 'Voltar ao menu', thanks: 'Obrigado por jogar — e por explorares cada canto escondido.',
    entries: [
      { heading: 'Projeto e universo', name: 'Maldição Estudantil Final Edition', detail: 'Jogo principal e universo original.' },
      { heading: 'Criação de Time Aparcer 1984', name: 'MestreTuga', detail: 'Conceito, jogo arcade e história temporal.' },
      { heading: 'Crishdoom', name: 'FPS 2.5D original', detail: 'Inspirado no automapa, nos mapas interligados e na linguagem visual dos FPS clássicos, incluindo Doom (1993). Mapa, personagens e recursos próprios; sem assets oficiais de Doom.' },
      { heading: 'Tecnologia', name: 'React · TypeScript · Three.js · Vite', detail: 'Interface, lógica de jogo, renderização 3D e ferramentas de desenvolvimento.' },
    ],
  },
  'pt-BR': {
    menuLabel: 'Créditos', title: 'Créditos', subtitle: 'As pessoas, ideias e ferramentas por trás desta aventura.',
    back: 'Voltar ao menu', thanks: 'Obrigado por jogar — e por explorar cada canto escondido.',
    entries: [
      { heading: 'Projeto e universo', name: 'Maldição Estudantil Final Edition', detail: 'Jogo principal e universo original.' },
      { heading: 'Criação de Time Aparcer 1984', name: 'MestreTuga', detail: 'Conceito, jogo arcade e história temporal.' },
      { heading: 'Crishdoom', name: 'FPS 2.5D original', detail: 'Inspirado no automapa, nos mapas interligados e na linguagem visual dos FPS clássicos, incluindo Doom (1993). Mapa, personagens e recursos próprios; sem assets oficiais de Doom.' },
      { heading: 'Tecnologia', name: 'React · TypeScript · Three.js · Vite', detail: 'Interface, lógica de jogo, renderização 3D e ferramentas de desenvolvimento.' },
    ],
  },
  es: {
    menuLabel: 'Créditos', title: 'Créditos', subtitle: 'Personas, ideas y herramientas detrás de esta aventura.',
    back: 'Volver al menú', thanks: 'Gracias por jugar y explorar cada rincón oculto.',
    entries: [
      { heading: 'Proyecto y universo', name: 'Maldição Estudantil Final Edition', detail: 'Juego principal y universo original.' },
      { heading: 'Creación de Time Aparcer 1984', name: 'MestreTuga', detail: 'Concepto, arcade e historia temporal.' },
      { heading: 'Crishdoom', name: 'FPS 2.5D original', detail: 'Inspirado en el automapa, los mapas interconectados y el estilo de los FPS clásicos, incluido Doom (1993). Mapa, personajes y recursos originales; sin assets oficiales de Doom.' },
      { heading: 'Tecnología', name: 'React · TypeScript · Three.js · Vite', detail: 'Interfaz, lógica de juego, renderizado 3D y herramientas de desarrollo.' },
    ],
  },
  fr: {
    menuLabel: 'Crédits', title: 'Crédits', subtitle: 'Les personnes, idées et outils derrière cette aventure.',
    back: 'Retour au menu', thanks: 'Merci de jouer et d’explorer chaque recoin caché.',
    entries: [
      { heading: 'Projet et univers', name: 'Maldição Estudantil Final Edition', detail: 'Jeu principal et univers original.' },
      { heading: 'Création de Time Aparcer 1984', name: 'MestreTuga', detail: 'Concept, jeu d’arcade et récit temporel.' },
      { heading: 'Crishdoom', name: 'FPS 2.5D original', detail: 'Inspiré de la carte, des niveaux interconnectés et du style des FPS classiques, dont Doom (1993). Carte, personnages et ressources originaux ; aucun asset officiel de Doom.' },
      { heading: 'Technologie', name: 'React · TypeScript · Three.js · Vite', detail: 'Interface, logique du jeu, rendu 3D et outils de développement.' },
    ],
  },
  en: {
    menuLabel: 'Credits', title: 'Credits', subtitle: 'The people, ideas, and tools behind this adventure.',
    back: 'Back to menu', thanks: 'Thanks for playing — and for exploring every hidden corner.',
    entries: [
      { heading: 'Project and universe', name: 'Maldição Estudantil Final Edition', detail: 'The main game and its original universe.' },
      { heading: 'Time Aparcer 1984 creator', name: 'MestreTuga', detail: 'Concept, arcade game, and temporal story.' },
      { heading: 'Crishdoom', name: 'An original 2.5D FPS', detail: 'Inspired by classic FPS automaps, interconnected levels, and visual language, including Doom (1993). Original map, characters, and assets; no official Doom assets.' },
      { heading: 'Technology', name: 'React · TypeScript · Three.js · Vite', detail: 'Interface, game logic, 3D rendering, and development tools.' },
    ],
  },
  it: {
    menuLabel: 'Crediti', title: 'Crediti', subtitle: 'Le persone, le idee e gli strumenti dietro questa avventura.',
    back: 'Torna al menu', thanks: 'Grazie per aver giocato e per aver esplorato ogni angolo nascosto.',
    entries: [
      { heading: 'Progetto e universo', name: 'Maldição Estudantil Final Edition', detail: 'Gioco principale e universo originale.' },
      { heading: 'Creatore di Time Aparcer 1984', name: 'MestreTuga', detail: 'Concept, gioco arcade e storia temporale.' },
      { heading: 'Crishdoom', name: 'FPS 2.5D originale', detail: 'Ispirato alle mappe automatiche, ai livelli interconnessi e allo stile degli FPS classici, incluso Doom (1993). Mappa, personaggi e risorse originali; nessun asset ufficiale di Doom.' },
      { heading: 'Tecnologia', name: 'React · TypeScript · Three.js · Vite', detail: 'Interfaccia, logica di gioco, rendering 3D e strumenti di sviluppo.' },
    ],
  },
  'zh-CN': {
    menuLabel: '制作人员', title: '制作人员', subtitle: '这场冒险背后的创作、灵感与技术。',
    back: '返回菜单', thanks: '感谢游玩，也感谢你探索每一个隐藏角落。',
    entries: [
      { heading: '项目与世界观', name: 'Maldição Estudantil Final Edition', detail: '主游戏与原创世界。' },
      { heading: 'Time Aparcer 1984 创作者', name: 'MestreTuga', detail: '创意、街机玩法与时间故事。' },
      { heading: 'Crishdoom', name: '原创 2.5D 第一人称射击游戏', detail: '灵感来自经典射击游戏的自动地图、互通关卡与视觉风格，包括 Doom（1993）。地图、角色与资源均为原创；未使用 Doom 官方素材。' },
      { heading: '技术', name: 'React · TypeScript · Three.js · Vite', detail: '界面、游戏逻辑、3D 渲染与开发工具。' },
    ],
  },
};

export const getCreditsCopy = (language: Language): CreditsCopy => CREDITS[language];

interface CreditsScreenProps {
  language: Language;
  containerRef: RefObject<HTMLDivElement | null>;
  onBack: () => void;
}

export const CreditsScreen: React.FC<CreditsScreenProps> = ({ language, containerRef, onBack }) => {
  const copy = getCreditsCopy(language);

  return (
    <main ref={containerRef} className="relative h-[100dvh] w-full overflow-y-auto overflow-x-hidden bg-[#08070b] text-zinc-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(126,29,29,.22),transparent_56%)]" />
      <div className="relative mx-auto flex min-h-full w-full max-w-3xl flex-col px-4 py-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:justify-center sm:px-8 sm:py-10">
        <header className="mb-6 flex items-center justify-between gap-3 sm:mb-8">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center border border-red-300/25 bg-red-950/40 text-red-200"><Sparkles className="h-5 w-5" /></span>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[.28em] text-red-300">Maldição Estudantil Final Edition</p>
              <h1 className="font-display text-2xl text-white sm:text-3xl">{copy.title}</h1>
            </div>
          </div>
          <button data-gp-item="true" onClick={onBack} className="flex min-h-11 shrink-0 items-center gap-2 border border-white/15 bg-black/45 px-3 text-xs text-zinc-200 transition hover:border-red-200/50 hover:bg-red-950/45 sm:px-4 sm:text-sm">
            <ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">{copy.back}</span>
          </button>
        </header>

        <p className="mb-6 max-w-2xl text-sm leading-relaxed text-zinc-400 sm:mb-8">{copy.subtitle}</p>
        <section className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          {copy.entries.map((entry, index) => (
            <article key={entry.heading} className="border border-white/10 bg-[#100e14]/90 p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between">
                <span className="font-mono text-[10px] tracking-[.2em] text-red-300/80">0{index + 1}</span>
                {index === 3 ? <Code2 className="h-4 w-4 text-cyan-200" /> : <Gamepad2 className="h-4 w-4 text-amber-200" />}
              </div>
              <p className="font-mono text-[10px] uppercase tracking-[.18em] text-zinc-500">{entry.heading}</p>
              <h2 className="mt-1 font-display text-lg text-zinc-100">{entry.name}</h2>
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">{entry.detail}</p>
            </article>
          ))}
        </section>
        <footer className="mt-6 flex items-start gap-2 border-t border-white/10 pt-4 text-xs leading-relaxed text-zinc-400 sm:mt-8">
          <Heart className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />{copy.thanks}
        </footer>
      </div>
    </main>
  );
};
