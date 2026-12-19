# Bibitopia TD — Roblox Port Plan

> **Scope:** Adapt **Bibitopia TD** (`D:\Bibitopia\Game V1\45-main`, TypeScript + Three.js/React web TD) to **Roblox (Luau + Rojo)** while preserving the original balance, creature roster, and tactical rules.

---

## 1. What Maps 1:1 (Direct Data & Rules Port)

The web codebase cleanly separates pure data (`src/game/data/`) and deterministic rules (`src/game/rules/`) from rendering. These map almost 1:1 to Luau `ModuleScript`s in `ReplicatedStorage.Shared`:

| Web Source | Roblox Target (`ReplicatedStorage.Shared`) | Notes |
| --- | --- | --- |
| `src/game/data/characters.ts` (`CHARACTER_ROSTER`, `cofreloConfig.ts`, `heroConfig.ts`, `elementalConfig.ts`, etc.) | `GuardianData.lua` | Exact stats (`cost`, `baseDamage`, `attackSpeed`, `range`, `rangePerStar`, `maxEnergy`, `specialPower`, `faction`, `unitClass`, `elementLabel`, colors). |
| `src/game/data/enemyCombatConfig.ts` & `src/game/rules/combatRules.ts` (`createEnemyForWave`) | `EnemyData.lua` | Exact base HP, `speed`, `armor`, `rewardGold`, `rewardXp`, `scale`, wave/stage scaling (`ENEMY_HP_WAVE_STEP = 0.42`, `ENEMY_HP_STAGE_STEP = 0.04`), and `ENEMY_ATTACK_PROFILES`. |
| `src/game/data/waves.ts`, `wavesCap1.ts` | `WaveData.lua` | Wave group definitions (`kind`, `count`, `interval`, `isBossWave`, `threatNote`). |
| `src/game/data/stages.ts`, `stagesPart1.ts`, `stagesCap1..5.ts`, `kenneyMap.ts` | `StageData.lua` | Grid bounds, `KENNEY_TILE_SIZE`, waypoints, obstacles, and chapter progression. |
| `src/game/data/gameConfig.ts` | `GameConfig.lua` | `INITIAL_GOLD = 175`, `INITIAL_LIVES = 20`, `MAX_TEAM_SLOTS = 6`, `CAPTURE_HP_THRESHOLD = 0.25`, `PROMOTE_TIER2_COST = 75`, `PROMOTE_TIER3_COST = 140`, `FACTION_META`, `CLASS_META`. |
| `src/game/rules/combatRules.ts`, `placementRules.ts`, `weatherRules.ts` | `CombatRules.lua`, `PlacementRules.lua` | Damage mitigation, armor shred, focus stacks, Rasante distance bonus, Véu amp, 2D segment distance, and placement clearance (`TOWER_MIN_SPACING = 0.98`). |

*Coordinate note:* Web world units (`MAP_HALF_EXTENT = 5.65`, `range = 2.5`) can be scaled by a constant `STUDS_PER_UNIT` (e.g., `4` or `6` studs per web unit) in `GameConfig.lua` so all ranges, speeds, and spacings remain proportionally identical.

---

## 2. What Must Be Rebuilt for Roblox

| Web System | Roblox Replacement |
| --- | --- |
| **Procedural 3D Creatures & Map** (`src/game/creatureArt.tsx`, Three.js meshes, Kenney GLTFs) | **Roblox Studio `Model`s / imported `.fbx`/`.obj` `MeshPart`s** stored in `ReplicatedStorage.Assets.Models`, animated via `Animator` + `AnimationController` (or procedural `CFrame` tweens for MVP). |
| **React DOM UI & Modals** (`src/components/`, HUD, Tower Inspector, Lobby) | **`ScreenGui` in `StarterGui`** (HUD, Guardian hotbar, Wave banner, Upgrade/Targeting inspector) + **`BillboardGui`** for enemy HP/shield bars and status icons. |
| **Three.js Particles & Web Audio** (`particles.ts`, `powerVfx.ts`) | **`ParticleEmitter`, `Beam`, `Trail`, `TweenService`, and `SoundService`**. |
| **Pointer / Gamepad Input & Camera** (`useGameController.ts`, `gamepadController.test.ts`) | **`UserInputService` + `Workspace.CurrentCamera`** (`CameraType.Scriptable` isometric/top-down rig with PC, mobile touch, and console/gamepad support). |
| **Browser `localStorage`** (`src/game/persistence.ts`) | **`DataStoreService`** (server-side profile persistence). |

---

## 3. Recommended Roblox Architecture

Use **Rojo** so all Luau scripts live in version control (`roblox/`) and sync into Roblox Studio:

1. **Server-Authoritative Simulation (`ServerScriptService/Server`):**
   - `WaveService.server.lua`: Owns wave state, enemy spawning, path progress (`0..1` along stage waypoints), and lives/gold updates.
   - `PlacementService.server.lua`: Validates placement requests (gold, team slots, grid/path/obstacle/spacing rules), creates authoritative tower records, handles 2★/3★ promotions and selling.
   - `CombatService.server.lua` *(next step)*: Runs `RunService.Heartbeat` targeting (`first`, `strong`, `last`, `close`), projectile/hit resolution, special energy (`maxEnergy`), and enemy counter-attacks.
   - **Replication:** Keep simulation state on the server. Replicate lightweight visual proxies (e.g., `Folder`s with `Attribute`s or `CFrame` updates / batched `RemoteEvent` snapshots) so clients interpolate smoothly without trusting client math.
2. **Shared Data & Rules (`ReplicatedStorage/Shared`):**
   - Pure `ModuleScript`s (`GuardianData`, `EnemyData`, `GameConfig`, `WaveData`, `StageData`). Both client (UI previews, range rings) and server (validation, combat) read the exact same numbers.
3. **Client Controllers (`StarterPlayerScripts/Client`):**
   - `PlacementController.client.lua`: Raycasts mouse/touch onto the board, renders a local range/validity ghost, and fires `ReplicatedStorage.Remotes.PlaceGuardian`.
   - `HudController.client.lua` *(next step)*: Binds `ScreenGui` buttons (Start Wave, Upgrade, Targeting, Capture) to `RemoteEvent`s.
4. **Persistence (`DataStoreService`):**
   - Store player progression (unlocked guardians, star/XP levels, cleared stages, currency) in a server-side `ProfileService` / `DataStoreService` wrapper with session locking and `game:BindToClose()` flush.
5. **Co-op Multiplayer (1–4 Players):**
   - **Lobby Place -> Match Place** via `TeleportService:ReserveServer()` for 1–4 player parties.
   - **Economy:** Each player starts with scaled `INITIAL_GOLD` (e.g., `175` solo, `130` each in 2P) and shares a team `Lives` pool (`20`), with per-player `MAX_TEAM_SLOTS` (or shared `6–8` slot cap) to preserve tactical pacing.

---

## 4. Monetization Notes (Roblox Best Practices)

- **GamePasses (One-time purchases):**
  - *Extra Team Slot (+1)* or *VIP* (+15% Match XP / cosmetic aura / chat tag).
  - *3x Fast-Forward / Auto-Skip Wave* (keep 1x and 2x free for player retention).
  - *Starter Guardian Bundle* (early unlock of a fan-favorite like `Lamparim` or `Zunzal`).
- **Developer Products (Repeatable):**
  - *Essence / Crystal Packs* (used for unlocking/upgrading guardians in the lobby).
  - *Match Revive / +5 Beacon Lives* (1 per match limit to avoid infinite pay-to-win).
  - *Cosmetic Skins & Trail VFX* (seasonal or elemental guardian skins).
- **Compliance:** Use `PolicyService:GetPolicyInfoForPlayerAsync()` before showing any paid random-item (gacha/summon) UI, and clearly display drop rates.

---

## 5. Phased Roadmap

| Phase | Goal | Key Deliverables |
| --- | --- | --- |
| **Phase 0: Skeleton & Data** *(Current)* | Rojo project + core data tables | `default.project.json`, `GuardianData.lua`, `EnemyData.lua`, server/client placement & wave stubs. |
| **Phase 1: Playable Vertical Slice** | 1 stage, 3 guardians, 3 enemies | `CombatService`, waypoint interpolation, basic `BillboardGui` HP bars, 1-click placement & wave start. |
| **Phase 2: Full Core Loop** | Parity with Chapter 1 | All 9+ core guardians, special powers (`Rede Viva`, `Pó de Vaga-luz`, `Badalada`, etc.), 2★/3★ promotions, targeting modes, capture mechanic. |
| **Phase 3: Meta & Co-op** | Lobby, persistence, multiplayer | `DataStoreService` save/load, `TeleportService` 1–4P lobbies, stage select (`StageData`), faction/class synergy UI. |
| **Phase 4: Polish & Launch** | Production quality | Custom 3D creature rigs/animations, VFX/SFX, mobile & gamepad controls, GamePasses/DevProducts, load testing. |
