# Handoff Manus → Antigravity — 19/12/2026

## Trabalho concluído: evolvedPowerId temporário por run

Alterações feitas pelo Manus:
- `src/game/actions/matchLifecycle.ts`: adicionada `clearRunPowerEvolutions`, que cria cópias das unidades sem `evolvedPowerId`, preservando o restante dos dados.
- `src/game/useGameController.ts`: limpeza aplicada no Game Over, ao reiniciar a partida e ao selecionar outra fase.
- `src/game/matchLifecycle.test.ts`: novos testes unitários para remoção do campo, preservação de dados permanentes, não mutação da entrada e coleção vazia.

## Trabalho concluído: polimento visual inicial dos círculos do mapa

- `src/components/three/board/BoardEffects.tsx`: suavizada a prévia de alcance `GradientRangeCircle` (preenchimento interno `0.025 → 0.018`, gradiente externo `0.22 → 0.13`, borda `0.85 → 0.42`). Raio, geometria, cor e condição de exibição foram mantidos.
- `src/components/three/board/BuildableSpotsOverlay.tsx`: anéis de construção mais finos (`RingGeometry 0.38–0.46 → 0.39–0.45`) e menos opacos (`0.32 → 0.24`). Células elegíveis, posições, raycast e lógica de construção não foram alterados.

## Correção de validação do checkout

- `tsconfig.json`: incluído `Bibi/public` em `exclude`, pois essa pasta contém snapshots TSX arquivados, fora do código ativo, e a exclusão anterior de `public` cobria apenas a raiz.

## Validação

- `npm.cmd run lint`: passou (TypeScript `--noEmit`) depois da correção em `tsconfig.json`.
- `npm.cmd test`: 185 testes passaram, 0 falharam após a regressão do Casulo V2.
- `npm.cmd run build`: passou após a correção de gameplay; Vite 8.4.2 transformou 2.803 módulos e concluiu em 14,62 s.
- Validação visual em runtime não executada. A identificação/remoção de detalhes circulares embutidos em modelos Kenney (“bolas”/marcas de grama) permanece pendente; esta entrega só suaviza os dois overlays mencionados acima.
- A persistência já omite `evolvedPowerId`; ela não foi alterada.

## Auditoria read-only: duas unidades Cipoalho

- Duas cópias custam 190 de ouro e não podem ser compradas imediatamente com os 175 iniciais; não foi demonstrado pelo código como obter a segunda no fluxo normal. As regras permitem até duas cópias, mas isso não prova dominância.
- A auditoria inicial identificou que faltava teste integrado 1-vs-2. A seção abaixo documenta o teste e a correção feita depois.
- O limite de duas cópias está configurado, mas a auditoria não demonstrou que o fluxo normal disponibiliza uma segunda cópia de Cipoalho; não se conclui que a estratégia completa esteja balanceada só pela correção de root.

## Coordenação

Antes de editar `useGameController.ts`, `actions/matchLifecycle.ts` ou `matchLifecycle.test.ts`, confira o estado atual deles para preservar a implementação do Manus. O checkout não tem `.git` disponível neste ambiente, então não foi possível produzir um diff/commit confiável.

Próxima etapa: ampliar, se necessário, a comparação de uma vs. duas unidades a uma onda completa para medir vazamentos/vidas; a correção abaixo resolve apenas o bypass de imunidade demonstrado. Para os detalhes circulares embutidos em tiles/props, ainda é necessária uma captura que identifique o objeto antes de alterar materiais ou assets.


## Integração determinística: dois Cipoalhos V2 Casulo

- `src/game/cipoalhoV2.test.ts`: adicionado teste pela simulação real (`stepTowersAndProjectiles`, `stepEnemiesAndParticles` e `tickGuardianTimers`) com duas torres V2 evoluídas e um scout comum. Cooldown da segunda torre escalonado deterministicamente em 0,5 s; nenhum RNG usado.
- Evidência observada: após o primeiro Casulo, `stunTimer/rootImmunityTimer = 2/2`; 0,75 s depois, antes da segunda ativação, `1,25/1,25`; a segunda ativação real os renova para `2/2`, embora a imunidade ainda estivesse ativa. A regra canônica `tryApplyRootToEnemy` rejeita root quando a imunidade é positiva. Assim, o comportamento atual do caminho V2 Casulo contorna a regra canônica e estende o root; o comportamento esperado pelo design da imunidade geral é rejeitar nova aplicação nesse intervalo. Nenhum número desejado foi inferido nem produção alterada.
- Validação inicial do teste: `npx.cmd tsx --test src/game/cipoalhoV2.test.ts` passou (6/6); `npm.cmd test` passou (185/185); `npm.cmd run lint` passou (`tsc --noEmit`).

## Correção: imunidade de root no Casulo V2

- `src/game/rules/cipoalhoV2Rules.ts`: substituída a atribuição direta de `stunTimer/rootImmunityTimer` por `tryApplyRootToEnemy`, mantendo a ativação do Casulo e seus demais efeitos. Assim o root não é reaplicado durante imunidade e respeita a resistência do Desatador já centralizada na regra comum; dano, duração do Casulo, alcance e recarga não mudaram.
- `src/game/cipoalhoV2.test.ts`: integração atualizada para provar que, com 1,25 s restantes de root/imunidade antes da segunda ativação, os timers não são renovados.
- Validação final após a correção: focused 6/6, `npm.cmd test` 185/185, `npm.cmd run lint` passou e `npm.cmd run build` passou. Playtest em dispositivo ainda pendente.
- Próximo passo: teste comparativo de onda completa 1-vs-2 Cipoalhos para medir impacto em vazamentos/vidas antes de considerar outros ajustes de balanceamento.
