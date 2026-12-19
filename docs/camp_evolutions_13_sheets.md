# Acampamento V2 & V3 Evolutions — 13 New Guardian Sheets Spec

This specification catalogs the **13 new V2 (2★) and V3 (3★) Acampamento evolution sheets** and documents how they map onto the existing Acampamento architecture in `src/game/data/`, `src/game/rules/`, `src/game/persistence.ts`, and `src/components/ui/lobby/CampModal.tsx`.

---

## 1. Current Acampamento Architecture (Reference: `cipoalho` & `lamparim`)

Currently, only `cipoalho` and `lamparim` have Acampamento V2/V3 form progression wired end-to-end:

| Layer | File(s) | Current Behavior |
|---|---|---|
| **V2 Data Config** | `src/game/data/cipoalhoV2Config.ts`, `src/game/data/lamparimV2Config.ts` | Defines `*_CHARACTER_ID`, `*_V2_MIN_FORM_LEVEL = 2`, `*_V2_EVOLUTION_ID`, `*_V2_BASE_POWER`, `*_V2_*_CONFIG`, and `*_V2_EVOLUTION: PowerEvolutionConfig`. Note: there is no centralized `campFormsConfig.ts` yet. |
| **V1 Power Evolutions** | `src/game/data/powerEvolutionsConfig.ts`, `cofreloConfig.ts`, `potiraConfig.ts`, `batchFourConfig.ts` | Defines V1 `PowerEvolutionConfig` (`powerEvolution` on `CharacterDef` in `characters.ts`) for 14 roster units (all 13 new sheets already have a V1 `PowerEvolutionConfig`). |
| **Form & Power Resolution** | `src/game/rules/cipoalhoV2Rules.ts`, `src/game/rules/lamparimV2Rules.ts`, `src/game/rules/evolvedPowerRules.ts` | `isCipoalhoV2Active(activeForms)` / `isLamparimV2Active(activeForms)` check `(activeForms?.[id] ?? 1) >= 2`. `getEffectivePowerEvolution(def, activeForms)` overrides `def.powerEvolution` when V2 is active. |
| **Persistence** | `src/game/persistence.ts` | `SaveProgressV5` already stores `unlockedForms: Record<string, number[]>` and `activeForms: Record<string, number>` accepting `1 \| 2 \| 3` for **any** string `characterId` key (`sanitizeUnlockedForms`, `sanitizeActiveForms`). Defaults currently seed `{ cipoalho: [1], lamparim: [1] }` and `{ cipoalho: 1, lamparim: 1 }`. `sanitizeSavedUnitCollection` whitelists valid `evolvedPowerId`s. |
| **3D / Thumbnails** | `src/three/proceduralModels.ts`, `src/three/models/creatureModels.ts`, `src/three/creatureThumbnailRenderer.ts` | Already accepts `formLevel = 1 \| 2 \| 3` across `UnitModel3D`, `RosterPreview3D`, and `useCreatureFormPreview(characterId, formLevel)`. |
| **Acampamento UI** | `src/components/ui/lobby/CampModal.tsx` | Hardcodes the 2-card selector (`cipoalho`, `lamparim`) and 1★/2★/3★ form cards (2★ = **400 Centelhas**, 3★ = **1.200 Centelhas**). |

---

## 2. Hosting All 13 Sheets in `src/game/data/`

To host all 13 new V2/V3 sheets cleanly without duplicating per-character boilerplate:

1. **Create a centralized `src/game/data/campFormsConfig.ts` registry** (keyed by `characterId`):
   - Define a `CampFormTierConfig` / `CampCharacterFormsConfig` interface holding per-tier metadata for `1★` (V1), `2★` (V2), and `3★` (V3):
     - `formLevel: 1 | 2 | 3`
     - `formTitle` (e.g., *Tecelão de Névoa*, *Espírito da Garoa*)
     - `unlockCostCentelhas` (`0` for V1, `400` for V2, `1200` for V3)
     - `basePowerName` / `basePowerSummary` (or `SpecialPowerConfig` override when V2/V3 replaces the base power)
     - `evolution?: PowerEvolutionConfig` (V2/V3 `PowerEvolutionConfig` override, consumed by `getEffectivePowerEvolution(def, activeForms)`)
     - `sheetMechanicsSummary` (combat/support rules hook for V2 & V3)
   - Migrate `cipoalhoV2Config.ts` and `lamparimV2Config.ts` into (or re-export them through) this registry so all 15 Acampamento-enabled guardians share one source of truth.
2. **Generalize `getEffectivePowerEvolution` & `persistence.ts`**:
   - Replace `if (def.id === CIPOALHO_CHARACTER_ID ...)` checks with a lookup into `CAMP_FORMS_CONFIG[def.id]?.[activeFormLevel]?.evolution ?? def.powerEvolution`.
   - In `persistence.ts`, allow any `characterId` in `CHARACTER_ROSTER` to default to `[1]` / `1` and validate any `evolvedPowerId` registered in `CAMP_FORMS_CONFIG`.
3. **Data-drive `CampModal.tsx`**:
   - Render the guardian selector grid and 1★/2★/3★ cards dynamically from `Object.values(CAMP_FORMS_CONFIG)` instead of hardcoded `cipoalho` / `lamparim` branches.
4. **3D Form Variants (`formLevel = 2 | 3`)**:
   - Wire each `archetype` in `src/three/models/creatureModels.ts` and its builder to react to `formLevel >= 2` and `formLevel >= 3` (falling back gracefully to V1 geometry until each builder's V2/V3 accessories are authored).

---

## 3. Catalog of the 13 New V2 / V3 Evolution Sheets

All 13 guardians already exist in `CHARACTER_ROSTER` (`src/game/data/characters.ts` and module configs) with V1 base powers and V1 `PowerEvolutionConfig` entries.

| # | Guardian (`id`) | Archetype / Class / Faction | V1 Base & V1 Evolution (Existing) | V2 Sheet (2★ · 400 Centelhas) | V3 Sheet (3★ · 1.200 Centelhas) |
|---|---|---|---|---|---|
| 1 | **Nevoar** (`nevoar`) | `mist_guardian` · Suporte de Campo · Místico (Água) | Base: *Véu*<br>Evo: *Nuvem de Orvalho* (`nuvem_de_orvalho`) | **Tecelão de Névoa** / *Véu de Orvalho* (`veu_de_orvalho`) | **Espírito da Garoa** / *Chuva Serena* (`chuva_serena`) |
| 2 | **Pactário** (`pactario`) | `pact_scribe` · Atirador · Místico (Tinta & Selos) | Base: *Contrato do Farol*<br>Evo: *Selo de Anulação* (`selo_de_anulacao`) | **Escrivão do Selo** / *Cláusula de Lucro* (`clausula_de_lucro`) | **Chanceler do Farol** / *Selo de Garantia* (`selo_de_garantia`) |
| 3 | **Potira** (`potira`) | `forest_archer` · Atirador · Fera (Flecha) | Base: *Flecha de Travessia*<br>Evo: *Flecha Sinalizadora* (`flecha_sinalizadora`) | **Patrulheira da Mata** / *Disparo Duplo* (`disparo_duplo`) | **Arqueira do Crepúsculo** / *Flecha Sinalizadora* (`flecha_sinalizadora_v3`) |
| 4 | **Lunálito** (`lunalito`) | `lunar_golem` · Caçador de Pesados · Aço (Lunar) | Base: *Chamado da Gravidade*<br>Evo: *Âncora Lunar* (`ancora_lunar`) | **Monólito Lunar** / *Âncora Gravitacional* (`ancora_gravitacional`) | **Colosso Astral** / *Pulso de Órbita* (`pulso_de_orbita`) |
| 5 | **Dobrim** (`dobrim`) | `elastic_hero` · Suporte de Campo · Combate (Elástico) | Base: *Laço de Resgate*<br>Evo: *Fita de Impulso* (`fita_de_impulso`) | **Sentinela Ágil** / *Cabo de Impulso* (`cabo_de_impulso`) | **Capitão da Vanguarda** / *Salto de Cobertura* (`salto_de_cobertura`) |
| 6 | **Conchelo** (`conchelo`) | `shell_chime` · Atirador · Aço (Água) | Base: *Badalada*<br>Evo: *Casco Ressonante* (`casco_ressonante`) | **Arauto da Maré** / *Eco da Concha* (`eco_da_concha`) | **Guardião Abissal** / *Redemoinho de Maré* (`redemoinho_de_mare`) |
| 7 | **Bumbatu** (`bumbatu`) | `vine_drummer` · Caçador de Pesados · Combate (Planta) | Base: *Rufar*<br>Evo: *Baqueta Sísmica* (`baqueta_sismica`) | **Tamborileiro de Campo** / *Compasso Firme* (`compasso_firme`) | **Mestre da Percussão** / *Ressonância Sísmica* (`ressonancia_sismica`) |
| 8 | **Birutim** (`birutim`) | `gale_harpist` · Suporte de Campo · Combate (Voador) | Base: *Vento a Favor*<br>Evo: *Brisa de Desvio* (`brisa_de_desvio`) | **Menestrel da Brisa** / *Acorde de Brisa* (`acorde_de_brisa`) | **Regente dos Alísios** / *Redemoinho Protetor* (`redemoinho_protetor`) |
| 9 | **Cofrelo** (`cofrelo`) | `treasure_shell` · Suporte de Campo · Aço (Aço) | Base: *Giro do Mealheiro*<br>Evo: *Escotilha Blindada* (`escotilha_blindada`) | **Cofre Reforçado** / *Selo de Reserva* (`selo_de_reserva`) | **Bastião Áureo** / *Cofre-Escudo* (`cofre_escudo`) |
| 10 | **Penumbrim** (`penumbrim`) | `shadow_vigilante` · Caçador de Pesados · Combate (Aço) | Base: *Marcação, Camuflagem & Crítico*<br>Evo: *Fio de Prisma* (`fio_de_prisma`) | **Batedor Noturno** / *Rede de Estrepes* (`rede_de_estrepes`) | **Sombra do Vigia** / *Troca de Vulto* (`troca_de_vulto`) |
| 11 | **Melírio** (`melirio`) | `beekeeper` · Suporte de Campo · Fera (Planta) | Base: *Sinergia Floral & Néctar*<br>Evo: *Escudo de Cera Protetora* (`escudo_cera_protetora`) | **Guardião do Apiário** / *Cera Pegajosa* (`cera_pegajosa`) | **Patriarca da Colmeia** / *Chamado da Rainha* (`chamado_da_rainha`) |
| 12 | **Alquimista** (`alquimista`) | `alchemist` · Ataque em Área · Místico (Místico) | Base: *6 Misturas Alquímicas*<br>Evo: *Catalisador de Bancada* (`catalisador_bancada`) | **Boticário de Campo** / *Frasco Catalisador* (`frasco_catalisador`) | **Mestre Destilador** / *Névoa Neutralizante* (`nevoa_neutralizante`) |
| 13 | **Marulhinho** (`marulhinho`) | `tide_master` · Ataque em Área · Místico (Água) | Base: *Onda de Maré*<br>Evo: *Redemoinho de Baixamar* (`redemoinho_baixamar`) | **Navegador das Águas** / *Bolha Contensora* (`bolha_contensora`) | **Soberano da Correnteza** / *Chuva de Ressaca* (`chuva_de_ressaca`) |

---

## 4. Per-Unit Implementation Checklist

When implementing each sheet from the uploaded design docs into `campFormsConfig.ts` and `src/game/rules/`:

1. **Nevoar (`nevoar`)**:
   - V2: *Tecelão de Névoa* — *Véu de Orvalho* (`veu_de_orvalho`)
   - V3: *Espírito da Garoa* — *Chuva Serena* (`chuva_serena`)
2. **Pactário (`pactario`)**:
   - V2: *Escrivão do Selo* — *Cláusula de Lucro* (`clausula_de_lucro`) — check interaction with `isPactarioContractEnabled` & `CONTRACT_ECONOMY` in `pactarioConfig.ts`.
   - V3: *Chanceler do Farol* — *Selo de Garantia* (`selo_de_garantia`)
3. **Potira (`potira`)**:
   - V2: *Patrulheira da Mata* — *Disparo Duplo* (`disparo_duplo`)
   - V3: *Arqueira do Crepúsculo* — *Flecha Sinalizadora* (`flecha_sinalizadora_v3` — disambiguate ID from V1 `flecha_sinalizadora` in `EVOLVED_POWER_IDS.POTIRA`).
4. **Lunálito (`lunalito`)**:
   - V2: *Monólito Lunar* — *Âncora Gravitacional* (`ancora_gravitacional`) — check `getEffectiveActivatableKind` in `evolvedPowerRules.ts`.
   - V3: *Colosso Astral* — *Pulso de Órbita* (`pulso_de_orbita`)
5. **Dobrim (`dobrim`)**:
   - V2: *Sentinela Ágil* — *Cabo de Impulso* (`cabo_de_impulso`) — check `getEffectiveActivatableKind` in `evolvedPowerRules.ts`.
   - V3: *Capitão da Vanguarda* — *Salto de Cobertura* (`salto_de_cobertura`)
6. **Conchelo (`conchelo`)**:
   - V2: *Arauto da Maré* — *Eco da Concha* (`eco_da_concha`)
   - V3: *Guardião Abissal* — *Redemoinho de Maré* (`redemoinho_de_mare`)
7. **Bumbatu (`bumbatu`)**:
   - V2: *Tamborileiro de Campo* — *Compasso Firme* (`compasso_firme`)
   - V3: *Mestre da Percussão* — *Ressonância Sísmica* (`ressonancia_sismica`)
8. **Birutim (`birutim`)**:
   - V2: *Menestrel da Brisa* — *Acorde de Brisa* (`acorde_de_brisa`)
   - V3: *Regente dos Alísios* — *Redemoinho Protetor* (`redemoinho_protetor`)
9. **Cofrelo (`cofrelo`)**:
   - V2: *Cofre Reforçado* — *Selo de Reserva* (`selo_de_reserva`) — check interaction with `COFRELO_ECONOMY_CONFIG` in `cofreloConfig.ts`.
   - V3: *Bastião Áureo* — *Cofre-Escudo* (`cofre_escudo`)
10. **Penumbrim (`penumbrim`)**:
    - V2: *Batedor Noturno* — *Rede de Estrepes* (`rede_de_estrepes`) — check `batchFourPowerRules.ts` / `batchFourSpecialShadow.ts`.
    - V3: *Sombra do Vigia* — *Troca de Vulto* (`troca_de_vulto`)
11. **Melírio (`melirio`)**:
    - V2: *Guardião do Apiário* — *Cera Pegajosa* (`cera_pegajosa`) — check `batchFourPowerRules.ts` / `batchFourSpecialNaturals.ts`.
    - V3: *Patriarca da Colmeia* — *Chamado da Rainha* (`chamado_da_rainha`)
12. **Alquimista (`alquimista`)**:
    - V2: *Boticário de Campo* — *Frasco Catalisador* (`frasco_catalisador`) — check `batchFourPowerRules.ts` / `batchFourSpecialAlchemy.ts`.
    - V3: *Mestre Destilador* — *Névoa Neutralizante* (`nevoa_neutralizante`)
13. **Marulhinho (`marulhinho`)**:
    - V2: *Navegador das Águas* — *Bolha Contensora* (`bolha_contensora`) — check `batchFourPowerRules.ts` / `batchFourSpecialNaturals.ts`.
    - V3: *Soberano da Correnteza* — *Chuva de Ressaca* (`chuva_de_ressaca`)
