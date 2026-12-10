import { Language } from '../types/game';

export interface TimeAparcer1984LoreCopy {
  archiveTitle: string;
  archiveDescription: string;
  back: string;
  unlocked: string;
  title: string;
  subtitle: string;
  creator: string;
  chapters: { title: string; body: string }[];
}

const PORTUGUESE: TimeAparcer1984LoreCopy = {
  archiveTitle: 'Arquivo temporal · Time Aparcer 1984',
  archiveDescription: 'História desbloqueada — lê o registo completo da missão fora do minijogo.',
  back: 'Voltar aos minijogos',
  unlocked: 'ARQUIVO DESBLOQUEADO · 100 PONTOS',
  title: 'TIME APARCER 1984',
  subtitle: 'Registo completo da transmissão e da missão temporal.',
  creator: 'Criado por MestreTuga',
  chapters: [
    {
      title: 'O sinal de 1984',
      body: 'Numa noite sem estrelas, um sinal atravessou o ruído de um velho ecrã: 1984. Não era uma chamada de socorro comum. Cada número repetia-se como um eco vindo de outro tempo, e pequenas naves surgiram no horizonte.',
    },
    {
      title: 'A batalha temporal',
      body: 'Os invasores, conhecidos como Ecos, tentavam apagar os fragmentos que mantinham a linha temporal estável. A bordo de um caça de luz azul, o piloto enfrenta vagas de naves e recolhe energia para impedir que o ano desapareça. Cada inimigo derrotado devolve um fragmento ao sinal.',
    },
    {
      title: 'A missão',
      body: 'A batalha não termina com uma única vitória: a missão é resistir, aprender os movimentos da formação e alcançar pelo menos 100 pontos. Ao chegar ao centésimo ponto, o sinal estabiliza, os Ecos perdem a ligação com a nossa época e o ano deixa de estar em risco. A transmissão fica finalmente nítida: não era uma invasão sem motivo, mas um pedido para que alguém se lembrasse de 1984. O arquivo da História abre-se e guarda o relato completo da missão.',
    },
    {
      title: 'MestreTuga e a criação',
      body: 'MestreTuga é o criador de Time Aparcer 1984. A criação começou com a vontade de juntar a ação arcade de esquivar e disparar, inspirada nos clássicos de invasores espaciais, a uma apresentação tridimensional e a um mistério preso ao ano de 1984. A ideia passou a um protótipo com uma formação inimiga, um caça controlado pelo jogador e vagas de adversários. Na versão do jogo, a arena, as naves e os projéteis são construídos com geometria 3D; depois foram acrescentados os controlos, o sistema de pontos, as vidas e a condição dos 100 pontos que revela a história. Assim nasceu esta pequena aventura de ficção científica, assinada por MestreTuga.',
    },
  ],
};

const ENGLISH: TimeAparcer1984LoreCopy = {
  archiveTitle: 'Time Aparcer 1984 · Story archive',
  archiveDescription: 'Story unlocked — read the complete mission record outside the minigame.',
  back: 'Back to minigames',
  unlocked: 'ARCHIVE UNLOCKED · 100 POINTS',
  title: 'TIME APARCER 1984',
  subtitle: 'The complete record of the transmission and temporal mission.',
  creator: 'Created by MestreTuga',
  chapters: [
    {
      title: 'The 1984 signal',
      body: 'On a starless night, a signal cut through the static of an old screen: 1984. It was no ordinary distress call. Each digit repeated like an echo from another time, and strange ships appeared on the horizon.',
    },
    {
      title: 'The temporal battle',
      body: 'The invaders, known as Echoes, are trying to erase the fragments holding the timeline together. At the controls of a blue-lit fighter, the pilot faces waves of ships and gathers energy before the year vanishes. Every enemy defeated restores a piece of the signal.',
    },
    {
      title: 'The mission',
      body: 'The battle is not over after a single victory: survive, learn the formation’s movements, and score at least 100 points. At the hundredth point, the signal stabilizes, the Echoes lose their link to our era, and the year is no longer in danger. The transmission becomes clear at last: it was not a pointless invasion, but a plea for someone to remember 1984. The Story archive opens and preserves the full mission.',
    },
    {
      title: 'MestreTuga and its creation',
      body: 'MestreTuga is the creator of Time Aparcer 1984. The project began with the idea of combining the dodge-and-shoot action of classic space-invader arcades with a three-dimensional presentation and a mystery tied to 1984. That idea became a prototype with an advancing enemy formation, a player-controlled fighter, and waves of attackers. In the game, the arena, ships, and projectiles are built from 3D geometry; controls, scoring, lives, and the 100-point story unlock were added around that core. This is how the small science-fiction adventure signed by MestreTuga took shape.',
    },
  ],
};

export function getTimeAparcer1984Lore(language: Language): TimeAparcer1984LoreCopy {
  return language === 'pt-PT' || language === 'pt-BR' ? PORTUGUESE : ENGLISH;
}
