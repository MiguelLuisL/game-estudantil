# Auditoria de bugs — Maldição Estudantil 1.0.4

Data: 2026-12-10 · Branch: `arena/e679d32a-game-estudantil` · Base: `387a5eb`

> **Estado:** todos os pontos abaixo foram corrigidos nesta branch. Ver
> [Correções aplicadas](#correções-aplicadas).

## O que foi verificado

| Verificação | Resultado |
|---|---|
| `tsc --noEmit` (typecheck) | ✅ 0 erros |
| 7 scripts de validação do projeto | ✅ todos passam |
| `npm run build` (Vite + PWA + build offline) | ✅ conclui em ~1 s |
| Alcançabilidade de 187 salas (simulação de colisão real: raio 13 px, props com margem de 3 px, cutouts) | ⚠️ 1 interativo inalcançável |
| Portas: destino dentro da sala e livre de colisão | ✅ 0 problemas |
| Chaves (`lockedBy`) com origem de pickup | ✅ todas têm |
| Achievements vs. milestones/segredos registados | ✅ todos registados |
| Escolhas de diálogo (`actionId`) com handler | ✅ (exceto `stay_explore`, que é um "cancelar" intencional) |
| Imagens/áudio referenciados no código existem | ✅ |
| Comparação da build offline publicada vs. build atual | ⚠️ desatualizada |

---

## P1 — Progresso perdido ao fechar, atualizar ou ser interrompido

**Evidência:** não existe autosave. O jogo só grava em `maldicao_estudantil_saves_v1` quando:

- o jogador grava manualmente num slot (`handleSaveToSlot`, `src/App.tsx`);
- termina um DLC/extra (`handleDlcComplete` / `handleExtraComplete`);
- repõe o progresso.

Não há gravação em `visibilitychange`, `pagehide`/`beforeunload`, mudança de sala nem por temporizador.

**Impacto:** no telemóvel (APK/WebView) e no PWA, se o sistema matar a app, se o utilizador fechar o separador ou se a app recarregar, perde-se toda a partida desde a última gravação manual — que pode ser dezenas de minutos.

**Correção proposta:** slot de autosave dedicado, gravado ao mudar de sala, a cada ~60 s e em `visibilitychange`/`pagehide`; o menu mostra-o como "Continuar (automático)" e nunca sobrepõe os slots manuais.

---

## P1 — A build offline publicada está desatualizada

**Evidência:**

| Ficheiro | Tamanho |
|---|---|
| `HTML jogo/Maldicao-Estudantil-Offline.html` (no repositório) | 22 449 953 B |
| `dist/downloads/Maldicao-Estudantil-Offline.html` (build atual) | 22 719 394 B |

A build do repositório tem **23 imagens JPEG embutidas**; a build atual tem **24**. A imagem em falta é `src/assets/images/dlc_lily_escape_library_cinematic.jpg` (181 508 B → 242 012 caracteres em base64), usada em `src/components/DlcMenuScreen.tsx:416`.

**Impacto:** no HTML offline (e nos ZIP/EXE/APK gerados a partir desse artefacto) a imagem cinematográfica do DLC "Lily Escape" fica em branco/partida. Também significa que a build distribuída não corresponde ao código-fonte atual.

**Correção proposta:** regenerar o artefacto (`npm run build` → copiar `dist/downloads/Maldicao-Estudantil-Offline.html` para `HTML jogo/`) e adicionar uma verificação na CI que compara a build com o ficheiro versionado (ou deixa de o versionar).

---

## P2 — Comprimido calmante inalcançável no corredor do 2.º piso

**Evidência:** em `src/game/worldData.ts:546` o prop `f2_candle` está em `(5, 8)`, sólido, e sobrepõe-se ao prop `f2_lockers_left` (`x: 4, y: 7, w: 3, h: 2`). O tile abaixo (`y = 9`) também não é alcançável: com raio de 13 px, o limite vertical do jogador é `(height - 1) * TILE_SIZE - 13 = 275 px`, enquanto o centro do tile 9 está a 304 px. A simulação de alcançabilidade nas 187 salas assinala **apenas** este interativo como inacessível.

**Impacto:** a interação `f2_corridor_pill` (`grantPickup('calming_pill')`) nunca pode ser acionada — item de cura perdido.

**Correção proposta:** mover o prop para um tile livre e alcançável da mesma sala (por exemplo `(9, 8)` ou `(2, 8)`), mantendo o aspeto visual junto às janelas.

---

## P2 — O PWA pode recarregar a meio de uma partida

**Evidência:** `vite.config.ts` usa `VitePWA({ registerType: 'autoUpdate' })` com `workbox.skipWaiting: true` e `clientsClaim: true`. Quando é publicado um novo build, o novo service worker toma controlo imediatamente e o `registerSW` do `vite-plugin-pwa` faz `location.reload()`.

**Impacto:** um jogador a meio de uma perseguição pode ver a página recarregar e perder a partida (agravado pela ausência de autosave).

**Correção proposta:** intercetar `controllerchange`/`onNeedRefresh` e adiar o reload enquanto o ecrã for `PLAYING`, mostrando "nova versão disponível — atualizar ao sair", com autosave antes do reload.

---

## P3 — Funcionalidade de voz morta e nunca persistida

**Evidência:** `src/audio/voiceEngine.ts` (≈600 linhas) nunca é importado. `loadSettings` força `voiceEnabled: false` (`src/App.tsx:198`) e `GameViewport` passa `voiceEnabled={false}` (`src/components/GameViewport.tsx:9293`).

**Impacto:** nenhum para o jogador, mas é código/configuração morta que induz erro (a opção parece existir e não funciona). O servidor ainda expõe `/api/tts` com Gemini, que não é chamado por ninguém e não funciona offline/APK.

**Correção proposta:** remover `voiceEngine.ts`, o campo `voiceEnabled` e a rota `/api/tts`, ou então religar a funcionalidade apenas na versão web.

---

## P3 — `safeStorage` grava os saves também em `window.name`

**Evidência:** `src/utils/safeStorage.ts` escreve cada chave em `localStorage`, `sessionStorage` **e** num mapa JSON dentro de `window.name` (até ~512 KB).

**Impacto:** os saves (com o nome do jogador e progresso) ficam no `window.name` do separador e sobrevivem à navegação para outros sites no mesmo separador; alguns sites usam `window.name` para os seus próprios dados e podem ser afetados. Além disso, um save "ressuscita" a partir do `window.name` se o `localStorage` for limpo sem limpar esse canal.

**Correção proposta:** usar o fallback de `window.name` apenas quando `localStorage` e `sessionStorage` falharem de facto (teste de escrita ativo), e limpar todas as cópias em "Repor progresso".

---

## P3 — "Continuar" no menu principal pode abrir um DLC/extra

**Evidência:** `getLatestSave` (`src/App.tsx:835`) devolve a gravação mais recente de **qualquer** capítulo (slots manuais, `main`, DLC e extras). O botão mostra o capítulo na linha secundária, mas o rótulo é apenas "Continuar".

**Impacto:** um jogador que gravou num DLC e volta ao menu principal entra no DLC em vez da história principal — comportamento defensável, mas ambíguo.

**Correção proposta:** manter o botão atual e acrescentar "Continuar história principal" (usando `getChapterLatestSave(slots, 'main')`) quando a gravação mais recente for de um capítulo.

---

## Notas

- O jogo está globalmente bem validado: não encontrei portas inacessíveis, chaves sem origem, achievements impossíveis, `actionId` sem handler, nem assets em falta no código-fonte.
- Os problemas que dependem de sensação de jogo (dificuldade do stalker, tempos, colisões "a raspar" nas esquinas, controlos táteis) não são detetáveis por análise estática; se notou algum comportamento estranho, descreva o sintoma e o local que eu investigo.


---

# Correções aplicadas

## Autosave (P1)

- Novo slot dedicado `auto` (`AUTOSAVE_SLOT`) em `src/types/game.ts` e `src/App.tsx`. Nunca sobrepõe os 3 slots manuais.
- Gravação automática:
  - a cada 60 s durante `PLAYING`;
  - ao abrir a pausa;
  - quando a app fica oculta (`visibilitychange`) ou é fechada (`pagehide`);
  - imediatamente antes de aplicar uma atualização do PWA.
- O autosave é apagado ao começar uma nova partida/capítulo e ao terminar um capítulo/final (para não oferecer um checkpoint de uma run concluída).
- No menu principal, "Continuar" pode agora carregar o autosave e mostra o rótulo "Automático".
- Novo botão "Continuar história principal" aparece quando a gravação mais recente é de um capítulo DLC/extra.

## Atualização do PWA (P2)

- `vite.config.ts`: `registerType` passou de `autoUpdate` para `prompt` — o novo service worker deixa de forçar `location.reload()` sozinho.
- `src/utils/usePWA.ts`: expõe `usePWAUpdate()` / `applyPendingUpdate()`; o pedido de atualização fica pendente até o jogo estar num ecrã seguro (título/menu/opções), nunca a meio de uma partida.

## Prop inalcançável (P2)

- `f2_candle` movido de `(5, 8)` (dentro dos cacifos e encostado à parede) para `(9, 8)` em `src/game/worldData.ts`.
- Verificado por simulação de colisão em todas as 187 salas: 0 interativos inalcançáveis.

## Limpeza (P3)

- Removido `src/audio/voiceEngine.ts` (nunca importado) e o campo `voiceEnabled` de `GameSettings`, `DialogueBox` e `GameViewport`.
- `src/utils/safeStorage.ts`: escreve apenas no canal que funciona (localStorage → sessionStorage → `window.name` só como último recurso) e continua a ler todos os canais para não perder saves antigos. Já não duplica o progresso no `window.name` quando o `localStorage` funciona.
- O servidor mantém `/api/tts` (capacidade opcional, inativa sem `GEMINI_API_KEY`); apenas o cliente morto foi removido.

## Artefactos

- `HTML jogo/Maldicao-Estudantil-Offline.html` regenerado: 22 722 872 B e 24 imagens embutidas (inclui `dlc_lily_escape_library_cinematic.jpg`, que faltava).
- ZIP PC/tablet/Android gerados em `dist/downloads/` pelo `npm run build`.
- APK e EXE gerados pelos workflows do GitHub Actions (`build-apk.yml`, `build-desktop-exe.yml`).

## Verificação

- `tsc --noEmit`: 0 erros.
- 7 validadores do projeto: todos passam.
- `npm run build`: conclui; servidor em modo produção responde 200 no `/` e no `/downloads/Maldicao-Estudantil-Offline.html`.
- Simulação de alcançabilidade (colisão real, 187 salas): 0 problemas; portas com destino livre: 0 problemas.
