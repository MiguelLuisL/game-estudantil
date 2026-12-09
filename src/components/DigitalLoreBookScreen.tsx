import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Feather } from 'lucide-react';
import { Language } from '../types/game';
import { soundEngine } from '../audio/soundEngine';

interface DigitalLoreBookScreenProps {
  language: Language;
  onBack: () => void;
}

type BookPage = { title: string; text: string };

const PAGES: Record<Language, { title: string; subtitle: string; pages: BookPage[]; back: string; page: string }> = {
  'pt-PT': {
    title: 'O Livro das Horas Ausentes', subtitle: 'Arquivo reservado · Colégio São Julião', back: 'Fechar livro', page: 'Página',
    pages: [
      { title: 'Prólogo — A escola que ficou', text: 'Quando o último autocarro deixou o portão, São Julião continuou acesa por dentro. Não havia alunos nos corredores, mas as lâmpadas demoravam-se sobre carteiras vazias, como se esperassem que alguém regressasse para acabar uma frase. Foi assim que a escola aprendeu a guardar o que os vivos tentavam esquecer.' },
      { title: 'O relógio sem ponteiros', text: 'O relógio do átrio não parou às 00:00. Parou no minuto em que alguém decidiu que o silêncio era mais seguro do que contar a verdade. Desde então, cada divisão conserva uma hora diferente. Os retratos não mostram fantasmas: mostram a memória da escola a tentar reconhecer quem falta.' },
      { title: 'A regra da fita vermelha', text: 'Yumo prendia uma fita vermelha ao pulso antes de atravessar um corredor escuro. Dizia que uma promessa precisava de um fio que pudesse ser seguido de volta. A fita não protege contra a maldição; lembra apenas que ninguém devia enfrentar a noite sozinho.' },
      { title: 'O zelador e as chaves', text: 'O zelador guardava chaves que já não abriam portas. Cada uma pertencia a uma sala demolida, a uma turma dispersa, a uma conversa interrompida. Ele continuou a carregá-las porque temia que, sem esse peso, a escola deixasse de se lembrar dos seus nomes.' },
      { title: 'Epílogo — Depois da última aula', text: 'A maldição nasceu de segredos repetidos, não de um único monstro. Cada segredo encontrou abrigo numa parede, num diário ou numa fotografia. Libertar São Julião não apagou o passado: devolveu-lhe testemunhas. Se este livro chegou às tuas mãos, a escola já não está a contar a história sozinha.' },
    ],
  },
  'pt-BR': {
    title: 'O Livro das Horas Ausentes', subtitle: 'Arquivo reservado · Colégio São Julião', back: 'Fechar livro', page: 'Página',
    pages: [
      { title: 'Prólogo — A escola que ficou', text: 'Quando o último ônibus deixou o portão, São Julião continuou acesa por dentro. Não havia alunos nos corredores, mas as lâmpadas demoravam sobre carteiras vazias, como se esperassem alguém voltar para terminar uma frase. Foi assim que a escola aprendeu a guardar aquilo que os vivos tentavam esquecer.' },
      { title: 'O relógio sem ponteiros', text: 'O relógio do saguão não parou à meia-noite. Parou no minuto em que alguém decidiu que o silêncio era mais seguro do que contar a verdade. Desde então, cada sala conserva uma hora diferente. Os retratos não mostram fantasmas: mostram a memória da escola tentando reconhecer quem está faltando.' },
      { title: 'A regra da fita vermelha', text: 'Yumo amarrava uma fita vermelha no pulso antes de atravessar um corredor escuro. Dizia que uma promessa precisava de um fio que pudesse ser seguido de volta. A fita não protege contra a maldição; apenas lembra que ninguém deveria enfrentar a noite sozinho.' },
      { title: 'O zelador e as chaves', text: 'O zelador guardava chaves que já não abriam portas. Cada uma pertencia a uma sala demolida, uma turma dispersa, uma conversa interrompida. Ele continuava carregando-as porque temia que, sem aquele peso, a escola deixasse de se lembrar dos seus nomes.' },
      { title: 'Epílogo — Depois da última aula', text: 'A maldição nasceu de segredos repetidos, não de um único monstro. Cada segredo encontrou abrigo numa parede, num diário ou numa fotografia. Libertar São Julião não apagou o passado: devolveu-lhe testemunhas. Se este livro chegou às suas mãos, a escola já não conta a história sozinha.' },
    ],
  },
  en: {
    title: 'The Book of Missing Hours', subtitle: 'Restricted archive · São Julião School', back: 'Close book', page: 'Page',
    pages: [
      { title: 'Prologue — The school that stayed', text: 'After the last bus passed the gates, São Julião remained lit from within. No students walked its halls, yet the lamps lingered over empty desks, as if waiting for someone to return and finish a sentence. That was how the school learned to keep what the living tried to forget.' },
      { title: 'The clock without hands', text: 'The atrium clock did not stop at midnight. It stopped at the minute someone decided silence was safer than telling the truth. Since then, every room has kept a different hour. The portraits show no ghosts; they show the school’s memory trying to recognize who is missing.' },
      { title: 'The red ribbon rule', text: 'Yumo tied a red ribbon around her wrist before crossing a dark corridor. A promise, she said, needed a thread that could lead you back. The ribbon cannot ward off the curse; it only reminds us that no one should face the night alone.' },
      { title: 'The caretaker and the keys', text: 'The caretaker kept keys that no longer opened doors. Each belonged to a demolished room, a scattered class, a conversation cut short. He carried them still, afraid that without their weight the school would forget its names.' },
      { title: 'Epilogue — After the final bell', text: 'The curse was born from secrets repeated, not from a single monster. Every secret found shelter in a wall, a diary, or a photograph. Freeing São Julião did not erase the past; it gave the past witnesses. If this book has reached you, the school is no longer telling its story alone.' },
    ],
  },
  es: {
    title: 'El Libro de las Horas Perdidas', subtitle: 'Archivo reservado · Colegio São Julião', back: 'Cerrar libro', page: 'Página',
    pages: [
      { title: 'Prólogo — La escuela que permaneció', text: 'Cuando el último autobús dejó la entrada, São Julião siguió iluminada por dentro. No había alumnos en los pasillos, pero las lámparas se demoraban sobre los pupitres vacíos, como si esperaran que alguien volviera para terminar una frase. Así aprendió la escuela a guardar lo que los vivos intentaban olvidar.' },
      { title: 'El reloj sin agujas', text: 'El reloj del vestíbulo no se detuvo a medianoche. Se detuvo en el minuto en que alguien decidió que callar era más seguro que decir la verdad. Desde entonces, cada sala conserva una hora distinta. Los retratos no muestran fantasmas: muestran a la memoria de la escuela intentando reconocer a quien falta.' },
      { title: 'La regla de la cinta roja', text: 'Yumo se ataba una cinta roja a la muñeca antes de cruzar un pasillo oscuro. Una promesa, decía, necesitaba un hilo que pudiera guiarte de vuelta. La cinta no protege de la maldición; solo recuerda que nadie debería enfrentarse a la noche a solas.' },
      { title: 'El conserje y las llaves', text: 'El conserje guardaba llaves que ya no abrían puertas. Cada una pertenecía a un aula demolida, una clase dispersa, una conversación interrumpida. Seguía llevándolas porque temía que, sin ese peso, la escuela olvidara sus nombres.' },
      { title: 'Epílogo — Tras la última clase', text: 'La maldición nació de secretos repetidos, no de un único monstruo. Cada secreto halló refugio en una pared, un diario o una fotografía. Liberar São Julião no borró el pasado: le devolvió testigos. Si este libro ha llegado a tus manos, la escuela ya no cuenta su historia sola.' },
    ],
  },
  fr: {
    title: 'Le Livre des Heures Absentes', subtitle: 'Archives réservées · École São Julião', back: 'Fermer le livre', page: 'Page',
    pages: [
      { title: 'Prologue — L’école qui est restée', text: 'Après le passage du dernier bus, São Julião resta éclairée de l’intérieur. Aucun élève ne parcourait les couloirs, mais les lampes veillaient sur les pupitres vides, comme si quelqu’un devait revenir terminer une phrase. Ainsi l’école apprit à garder ce que les vivants voulaient oublier.' },
      { title: 'L’horloge sans aiguilles', text: 'L’horloge du hall ne s’arrêta pas à minuit. Elle s’arrêta à la minute où quelqu’un choisit le silence plutôt que la vérité. Depuis, chaque pièce conserve une heure différente. Les portraits ne montrent pas des fantômes : ils montrent la mémoire de l’école cherchant ceux qui manquent.' },
      { title: 'La règle du ruban rouge', text: 'Yumo nouait un ruban rouge à son poignet avant de traverser un couloir sombre. Une promesse, disait-elle, avait besoin d’un fil pour retrouver son chemin. Le ruban ne protège pas de la malédiction ; il rappelle seulement que personne ne devrait affronter la nuit seul.' },
      { title: 'Le concierge et les clés', text: 'Le concierge gardait des clés qui n’ouvraient plus aucune porte. Chacune appartenait à une salle démolie, une classe dispersée, une conversation interrompue. Il les portait encore, de peur que l’école n’oublie leurs noms sans ce poids.' },
      { title: 'Épilogue — Après la dernière sonnerie', text: 'La malédiction est née de secrets répétés, pas d’un monstre unique. Chaque secret s’est réfugié dans un mur, un journal ou une photographie. Libérer São Julião n’a pas effacé le passé : cela lui a rendu des témoins. Si ce livre est arrivé jusqu’à vous, l’école ne raconte plus son histoire seule.' },
    ],
  },
  it: {
    title: 'Il Libro delle Ore Mancanti', subtitle: 'Archivio riservato · Scuola São Julião', back: 'Chiudi il libro', page: 'Pagina',
    pages: [
      { title: 'Prologo — La scuola rimasta', text: 'Dopo il passaggio dell’ultimo autobus, São Julião restò illuminata dall’interno. Nei corridoi non c’erano studenti, ma le lampade indugiavano sui banchi vuoti, come se aspettassero qualcuno per finire una frase. Così la scuola imparò a custodire ciò che i vivi cercavano di dimenticare.' },
      { title: 'L’orologio senza lancette', text: 'L’orologio dell’atrio non si fermò a mezzanotte. Si fermò nel minuto in cui qualcuno decise che tacere fosse più sicuro che dire la verità. Da allora ogni stanza conserva un’ora diversa. I ritratti non mostrano fantasmi: mostrano la memoria della scuola che cerca di riconoscere chi manca.' },
      { title: 'La regola del nastro rosso', text: 'Yumo legava un nastro rosso al polso prima di attraversare un corridoio buio. Una promessa, diceva, aveva bisogno di un filo per ritrovare la strada. Il nastro non protegge dalla maledizione; ricorda soltanto che nessuno dovrebbe affrontare la notte da solo.' },
      { title: 'Il custode e le chiavi', text: 'Il custode conservava chiavi che non aprivano più nessuna porta. Ognuna apparteneva a un’aula demolita, a una classe dispersa, a una conversazione interrotta. Continuava a portarle per paura che, senza quel peso, la scuola dimenticasse i loro nomi.' },
      { title: 'Epilogo — Dopo l’ultima campanella', text: 'La maledizione nacque da segreti ripetuti, non da un solo mostro. Ogni segreto trovò rifugio in un muro, un diario o una fotografia. Liberare São Julião non cancellò il passato: gli restituì dei testimoni. Se questo libro è arrivato a te, la scuola non racconta più la sua storia da sola.' },
    ],
  },
  'zh-CN': {
    title: '《失落时刻之书》', subtitle: '限制阅览档案 · 圣朱利昂学校', back: '合上书', page: '第',
    pages: [
      { title: '序章——留下来的学校', text: '末班车驶离校门后，圣朱利昂仍从内部亮着。走廊里没有学生，灯光却停留在空课桌上，仿佛在等某个人回来写完一句话。学校就这样学会了收藏那些生者试图遗忘的事。' },
      { title: '没有指针的钟', text: '大厅的钟并非在午夜停下。它停在某个人认定沉默比说出真相更安全的那一分钟。从那以后，每个房间都保留着不同的时间。画像里没有鬼魂，只有学校的记忆试图认出那个缺席的人。' },
      { title: '红丝带的约定', text: '穿过黑暗走廊前，优茂会把红丝带系在手腕上。她说，承诺需要一根能指引归途的线。丝带无法驱散诅咒；它只提醒我们，没有人应该独自面对黑夜。' },
      { title: '看门人与钥匙', text: '看门人收藏着已经打不开任何门的钥匙。每一把都属于一间被拆除的教室、一群离散的学生，或一场被打断的谈话。他仍带着它们，因为害怕失去这份重量后，学校会忘记那些名字。' },
      { title: '终章——最后一声铃响之后', text: '诅咒源于反复被掩盖的秘密，而非某一个怪物。每个秘密都躲进墙壁、日记或照片之中。拯救圣朱利昂并未抹去过去，而是为过去找回了见证者。如果这本书到了你手中，学校终于不必独自讲述自己的故事。' },
    ],
  },
};

export const DigitalLoreBookScreen: React.FC<DigitalLoreBookScreenProps> = ({ language, onBack }) => {
  const [pageIndex, setPageIndex] = useState(0);
  const copy = PAGES[language];
  const changePage = (next: number) => {
    soundEngine.playUiClick();
    setPageIndex(Math.max(0, Math.min(copy.pages.length - 1, next)));
  };

  return (
    <main className="w-full h-[100dvh] overflow-y-auto bg-[#09070b] text-[#eee7d9] flex items-center justify-center p-4 sm:p-8">
      <section className="w-full max-w-3xl border border-amber-900/70 bg-[#110e12] shadow-[0_24px_100px_rgba(0,0,0,.55)]">
        <header className="flex items-start justify-between gap-4 border-b border-amber-900/50 p-5 sm:p-7">
          <div className="flex gap-3">
            <BookOpen className="mt-1 h-6 w-6 shrink-0 text-amber-400" />
            <div><p className="text-[10px] uppercase tracking-[.24em] text-amber-500">{copy.subtitle}</p><h1 className="mt-1 font-display text-2xl sm:text-3xl">{copy.title}</h1></div>
          </div>
          <button onClick={() => { soundEngine.playUiClick(); onBack(); }} className="min-h-11 shrink-0 border border-zinc-700 px-3 text-sm text-zinc-300 hover:bg-zinc-800">{copy.back}</button>
        </header>
        <article aria-live="polite" className="min-h-[300px] px-6 py-10 sm:px-12 sm:py-14">
          <div className="mb-5 flex items-center gap-2 text-xs uppercase tracking-[.22em] text-red-300"><Feather className="h-4 w-4" />{copy.page} {pageIndex + 1} / {copy.pages.length}</div>
          <h2 className="font-display text-xl text-amber-100 sm:text-2xl">{copy.pages[pageIndex].title}</h2>
          <p className="mt-6 whitespace-pre-line text-base leading-8 text-zinc-300 sm:text-lg">{copy.pages[pageIndex].text}</p>
        </article>
        <footer className="flex items-center justify-between border-t border-amber-900/50 p-4 sm:px-7">
          <button disabled={pageIndex === 0} onClick={() => changePage(pageIndex - 1)} className="inline-flex min-h-11 items-center gap-2 border border-zinc-700 px-4 text-sm disabled:opacity-35"><ArrowLeft className="h-4 w-4" />{copy.page} {Math.max(1, pageIndex)}</button>
          <button disabled={pageIndex === copy.pages.length - 1} onClick={() => changePage(pageIndex + 1)} className="inline-flex min-h-11 items-center gap-2 border border-amber-700/70 bg-amber-950/40 px-4 text-sm text-amber-100 disabled:opacity-35">{copy.page} {Math.min(copy.pages.length, pageIndex + 2)}<ArrowRight className="h-4 w-4" /></button>
        </footer>
      </section>
    </main>
  );
};
