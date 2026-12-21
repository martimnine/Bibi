import * as THREE from 'three';
import { buildCofrelo } from './builders/cofreloModel';
import { buildElasticHero } from './builders/elasticHero';
import { buildEmberLantern, buildShellChime } from './builders/emberShell';
import { buildFloraCrest } from './builders/floraCrest';
import { buildFloraCrestV3 } from './builders/floraCrestV2';
import { buildLunarGolem } from './builders/lunarGolem';
import { buildMistGuardian } from './builders/mistGuardian';
import { buildPactScribe } from './builders/pactScribe';
import { buildPotiraArcher } from './builders/potiraArcher';
import { buildPrismaraCartographer } from './builders/prismaraCartographer';
import { buildGaleHarpist, buildPrismSentinel } from './builders/prismGale';
import { buildVineDrummer, buildVoltGlider } from './builders/voltDrum';
import {
  buildBeekeeper,
  buildTideMaster,
  buildAlchemist,
  buildShadowVigilante,
} from './builders/batchFourBuilders';
import {
  buildSproutSlinger,
  buildRootMatriarch,
  buildEmberPolearm,
} from './builders/familyGuardians';
import {
  buildFrajolaShadow,
  buildSchnauzerSentinel,
} from './builders/petsModels';
import type { ModelBuildContext, ModelBuildOutput } from './modelUtils';

export function createCreatureModel(
  creatureId: string,
  primaryColor: string,
  accentColor: string,
  externalLegs?: THREE.Object3D[],
  formLevel = 1,
): ModelBuildOutput & { mesh: THREE.Group } {
  const body = new THREE.Group();
  body.name = 'BodyGroup';

  const spawnPoint = new THREE.Object3D() as THREE.Object3D & {
    set: (x: number, y: number, z: number) => void;
  };
  spawnPoint.name = 'SpawnPoint';
  spawnPoint.set = function (x: number, y: number, z: number) {
    this.position.set(x, y, z);
  };

  const legs: THREE.Object3D[] = externalLegs ?? [];
  const ctx: ModelBuildContext = {
    body,
    spawnPoint,
    legs,
    primaryColor,
    accentColor,
    formLevel,
  };

  let res: ModelBuildOutput;
  switch (creatureId) {
    case 'cipoalho':
    case 'flora_crest':
      res = formLevel >= 3 ? buildFloraCrestV3(ctx) : buildFloraCrest(ctx);
      break;
    case 'lamparim':
    case 'ember_lantern':
      res = buildEmberLantern(ctx);
      break;
    case 'conchelo':
    case 'shell_chime':
      res = buildShellChime(ctx);
      break;
    case 'zunzal':
    case 'volt_glider':
      res = buildVoltGlider(ctx);
      break;
    case 'bumbatu':
    case 'vine_drummer':
      res = buildVineDrummer(ctx);
      break;
    case 'quartzico':
    case 'prism_sentinel':
      res = buildPrismSentinel(ctx);
      break;
    case 'birutim':
    case 'gale_harpist':
      res = buildGaleHarpist(ctx);
      break;
    case 'nevoar':
    case 'mist_guardian':
      res = buildMistGuardian(ctx);
      break;
    case 'lunalito':
    case 'lunar_golem':
      res = buildLunarGolem(ctx);
      break;
    case 'dobrim':
    case 'elastic_hero':
      res = buildElasticHero(ctx);
      break;
    case 'pactario':
    case 'pact_scribe':
      res = buildPactScribe(ctx);
      break;
    case 'potira':
    case 'forest_archer':
      res = buildPotiraArcher(ctx);
      break;
    case 'cofrelo':
    case 'treasure_shell':
      res = buildCofrelo(ctx);
      break;
    case 'melirio':
    case 'beekeeper':
      res = buildBeekeeper(ctx);
      break;
    case 'marulhinho':
    case 'tide_master':
      res = buildTideMaster(ctx);
      break;
    case 'alquimista':
    case 'alchemist':
      res = buildAlchemist(ctx);
      break;
    case 'penumbrim':
    case 'shadow_vigilante':
      res = buildShadowVigilante(ctx);
      break;
    case 'brotim':
    case 'sprout_slinger':
      res = buildSproutSlinger(ctx);
      break;
    case 'raizena':
    case 'root_matriarch':
      res = buildRootMatriarch(ctx);
      break;
    case 'fagulha':
    case 'ember_polearm':
      res = buildEmberPolearm(ctx);
      break;
    case 'bruce':
    case 'frajola_shadow':
      res = buildFrajolaShadow(ctx);
      break;
    case 'kiba':
    case 'schnauzer_sentinel':
      res = buildSchnauzerSentinel(ctx);
      break;
    case 'prismara':
    case 'sigil_cartographer':
      res = buildPrismaraCartographer(ctx);
      break;
    default:
      res = buildFloraCrest(ctx);
      break;
  }

  if (!spawnPoint.parent) {
    body.add(spawnPoint);
  }

  // Stylized Brawl Stars / Fortnite heroic chibi proportions:
  // chunkier torso/stance and bigger expressive head without altering triangle counts or grounding.
  body.scale.set(1.06, 0.98, 1.06);
  if (res.head) {
    res.head.scale.multiplyScalar(1.12);
  }

  return {
    ...res,
    mesh: res.mesh || body,
    legs,
  };
}
