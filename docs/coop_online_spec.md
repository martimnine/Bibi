# Bibitopia TD — Especificação de Co-op Online (2 Jogadores / 1 Mapa)

## 1. Visão Macro (O Porquê & Onde Queremos Chegar)
- **Sentimento do Jogador:** *"Juntos contra a horda"* — transformar a defesa solo em uma parceria tática viva no mesmo tabuleiro, onde cada jogador tem seu próprio território e economia, mas precisa do parceiro para dominar o centro e derrubar bosses.
- **Benchmarks Comerciais:**
  - **Bloons TD 6 Co-op:** divisão clara de mapa por jogador, botão rápido de envio de ouro e sinergia de posicionamento sem conflito de controle.
  - **Brawl Stars (Duo Showdown / Pós-partida):** entrada instantânea por código de sala e tela final com **MVP / Destaques** que gera senso de contribuição e vontade de jogar outra partida.
- **Identidade & Game-Feel Unificado:**
  - Preservar integralmente a marca **Bibitopia TD** e a paleta oficial (`#5B3A92`, `#30204E`, `#E8A317`, `#F6F4EF`).
  - Integrar a camada recente de game-feel às ações cooperativas: silhuetas *chunky* legíveis com anel de posse no chão (Dourado `#E8A317` para P1, Azul-Celeste `#38BDF8` para P2), **hit-stop** curto (`40–60ms`) e **camera shake** sutil em combos elementais de dupla e abates de Boss, além de **damage popups** com cor do elemento + selo do combo.

---

## 2. Especificação Micro — Mecânicas que Deixam Divertido

### 2.1. Zonas de Posse Dividida + Zona Central do Farol Compartilhada
- **Divisão do Mapa:**
  - **Zona P1 (Host):** flanco esquerdo/superior do caminho, exclusiva para guardiões do Jogador 1.
  - **Zona P2 (Guest):** flanco direito/inferior do caminho, exclusiva para guardiões do Jogador 2.
  - **Shared Farol Center Zone:** 2 a 4 slots estratégicos de alto valor no centro do mapa (ao redor do Farol/curva principal) onde **ambos** os jogadores podem posicionar guardiões lado a lado.
- **Regra de Propriedade (`PlacedTower` em `src/types/game.ts`):**
  - Adicionar `ownerId?: 'p1' | 'p2'` em `PlacedTower`.
  - Cada jogador só pode promover, evoluir, mudar targeting ou remover os guardiões em que `tower.ownerId === localPlayerId`.

### 2.2. Economia Cooperativa (`+25 Ouro`)
- Botão rápido `+25 Ouro` junto ao badge de ouro / card do parceiro com cooldown anti-spam de `0.5s` (desabilitado se `gold < 25`).
- Feedback imediato: popup flutuante `+25 Ouro` no HUD do parceiro, efeito sonoro em `soundEngine` e incremento no contador `goldSent` da partida.

### 2.3. Combos Elementais Cruzados (Sinergia Real de Dupla)
- Quando um guardião de **P1** aplica um status elemental e um guardião de **P2** atinge o mesmo alvo com elemento complementar:
  - **Molhado + Elétrico → `⚡ CHOQUE DUPLO`:** dano bônus em área curta + micro-atordoamento.
  - **Molhado + Fogo → `💨 VAPOR`:** explosão de dano instantâneo + redução temporária de armadura.
  - **Molhado/Veneno + Planta/Raiz → `🌿 CRESCIMENTO`:** enraizamento prolongado no caminho.
- Recompensa de `+20%` de eficácia na **Shared Farol Center Zone** + popup destacado e *camera shake* curto.

### 2.4. Boss-Wave Dual Ready Ping & 4 Emotes Rápidos
- **Dual Ready em Boss Waves:** confirmações `1/2 Pronto` → `2/2 Pronto!` com pulso dourado `#E8A317` para ambos se prepararem.
- **4 Emotes Rápidos (sem chat de texto):** `Preciso de Ouro!`, `Olha o Farol!`, `Segura o Boss!`, `Boa!` (cooldown de `2s`).

### 2.5. Tela Pós-Partida: MVP / Destaques (Estilo Brawl Stars)
- Cards lado a lado (**P1** vs **P2**) com **Dano Causado**, **Capturas Feitas**, **Ouro Enviado** e **Combos de Dupla**, mais o selo dourado `#E8A317` de **MVP da Partida** e botão **"Jogar Novamente"** na mesma sala.

---

## 3. Arquitetura Técnica Realista para APK + Web
- **Lobby por Código de Sala (`6 dígitos`):** Criar Sala (P1 Host) e Entrar na Sala (teclado numérico amigável para Android/APK).
- **Transporte:** **Supabase Realtime** (Broadcast + Presence) ou WebSocket leve (funciona nativamente no navegador e no WebView do APK Android).
- **Simulação Determinística de Baixa Banda:** Host envia `stageId` + `matchSeed` no `MATCH_START`; os dois dispositivos simulam localmente e só trocam ações determinísticas (`PLACE_TOWER`, `UPGRADE_TOWER`, `REMOVE_TOWER`, `SEND_GOLD`, `START_WAVE_READY`, `RESOLVE_CAPTURE`, `PING_EMOTE`) com checksum leve ao fim de cada onda.
