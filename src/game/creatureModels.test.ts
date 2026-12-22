import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import {
  getBundledCreatureGlbUrl,
  hasBundledCreatureGlb,
} from '../three/creatureGlbLoader';
import { matchClipRole } from '../three/glbManager';
import { createCreatureModel } from '../three/models/creatureModels';
import { createEnemyModel } from '../three/models/enemyModels';
import { countModelTriangles } from '../three/models/modelUtils';
import { applyProceduralAnimation } from '../three/models/rigAnimations';
import {
  POTIRA_MOCAP_CLIPS,
  samplePotiraMocapMotion,
} from '../three/models/potiraMocapMotion';
import { makeTaperedTube } from '../three/models/anatomyParts';
import {
  ENEMY_ORTHO_THUMBNAIL_IDS,
  FOURTH_BATCH_CREATURE_IDS,
  MODEL_THUMBNAIL_CREATURE_IDS,
  SECOND_BATCH_CREATURE_IDS,
  SIX_BATCH_CREATURE_IDS,
  THIRD_BATCH_CREATURE_IDS,
  FIFTH_BATCH_CREATURE_IDS,
  FAMILY_BATCH_CREATURE_IDS,
  getThumbnailCacheKey,
  shouldUse3DModelThumbnail,
} from '../three/creatureThumbnailRenderer';
import { createEnemyForWave } from './rules';
import {
  buildProceduralModel,
  getProceduralTriangleCount,
} from '../three/proceduralModels';
import type { ModelArchetype, UnitAnimState } from '../types/game';

const allGuards = [
  'cipoalho',
  'lamparim',
  'conchelo',
  'zunzal',
  'bumbatu',
  'quartzico',
  'birutim',
  'nevoar',
  'lunalito',
  'dobrim',
  'pactario',
  'potira',
  'cofrelo',
  'melirio',
  'marulhinho',
  'alquimista',
  'penumbrim',
  'brotim',
  'raizena',
  'fagulha',
  'bruce',
  'kiba',
  'prismara',
];
const allEnemies = [
  'assovio',
  'tiquim',
  'lajota',
  'bordao',
  'sussurio',
  'cascalho',
  'cascalho-frag',
  'berranteiro',
  'escudeco',
  'desatador',
  'quebra_selo',
  'rastreiro',
];

const allArchetypes: ModelArchetype[] = [
  'flora_crest',
  'ember_lantern',
  'shell_chime',
  'volt_glider',
  'vine_drummer',
  'prism_sentinel',
  'gale_harpist',
  'mist_guardian',
  'lunar_golem',
  'elastic_hero',
  'pact_scribe',
  'forest_archer',
  'treasure_shell',
  'sprout_slinger',
  'root_matriarch',
  'ember_polearm',
  'frajola_shadow',
  'schnauzer_sentinel',
  'sigil_cartographer',
  'enemy_scout',
  'enemy_wisp',
  'enemy_armored',
  'enemy_boss',
  'enemy_healer',
  'enemy_splitter',
  'enemy_fragment',
  'enemy_berranteiro',
  'enemy_escudeco',
  'enemy_desatador',
  'enemy_quebra_selo',
  'enemy_rastreiro',
];

const allStates: UnitAnimState[] = [
  'Idle',
  'Walk',
  'Attack_Basic',
  'Attack_Special',
  'Evolve_Up',
  'Faint',
];

function assertAllVerticesFinite(root: THREE.Object3D, label: string): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.geometry) return;
    const pos = obj.geometry.attributes.position;
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      assert.ok(
        Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z),
        `${label} mesh "${obj.name}" has non-finite vertex at ${i}: (${x}, ${y}, ${z})`,
      );
    }
  });
}

test('creature models triangle counts, grounding, and finite vertices', () => {
  for (const id of allGuards) {
    const res = createCreatureModel(id, '#5B3A92', '#E8A317');
    const tris = countModelTriangles(res.mesh);
    assert.ok(
      tris >= 500 && tris <= 5000,
      `${id} triangle count ${tris} out of range [500, 5000]`,
    );

    assertAllVerticesFinite(res.mesh, id);

    const box = new THREE.Box3().setFromObject(res.mesh);
    assert.ok(
      box.min.y >= -0.15 && box.min.y <= 0.15,
      `${id} min.y ${box.min.y} not grounded`,
    );
  }
});

test('enemy models triangle counts, grounding, and finite vertices', () => {
  for (const id of allEnemies) {
    const res = createEnemyModel(id, '#30204E', '#E8A317');
    const tris = countModelTriangles(res.mesh);
    assert.ok(
      tris >= 500 && tris <= 4500,
      `${id} triangle count ${tris} out of range [500, 4500]`,
    );

    assertAllVerticesFinite(res.mesh, id);

    const box = new THREE.Box3().setFromObject(res.mesh);
    assert.ok(
      box.min.y >= -0.15 && box.min.y <= 0.2,
      `${id} min.y ${box.min.y} not grounded`,
    );
  }
});

test('buildProceduralModel creates valid rigs and applyProceduralAnimation handles all states', () => {
  for (const archetype of allArchetypes) {
    const rig = buildProceduralModel(archetype, '#5B3A92', '#E8A317', 0.42);
    assert.ok(Array.isArray(rig.legs), `${archetype} legs must be an Array`);
    assertAllVerticesFinite(rig.root, archetype);

    for (const state of allStates) {
      applyProceduralAnimation(rig, state, 1.25, 0.5, 1.2, 3, 0.25);
    }
  }
});

test('six batch models match sheet rig structure and preserve incapacitated fallback', () => {
  const noTailBatch = ['cipoalho', 'conchelo', 'zunzal', 'birutim'];
  for (const id of noTailBatch) {
    const res = createCreatureModel(id, '#5B3A92', '#E8A317');
    assert.strictEqual(
      res.tailSegments?.length ?? 0,
      0,
      `${id} should not render an unreferenced bulky tail`,
    );
  }

  const cipoalho = createCreatureModel('cipoalho', '#22c55e', '#15803d');
  assert.ok(cipoalho.earL && cipoalho.earR && cipoalho.bulbOrBack);

  const lamparim = createCreatureModel('lamparim', '#f97316', '#c2410c');
  assert.ok(lamparim.bulbOrBack && lamparim.armL && lamparim.armR);

  const conchelo = createCreatureModel('conchelo', '#38bdf8', '#0369a1');
  assert.ok(conchelo.bulbOrBack && conchelo.earL && conchelo.earR);

  const zunzal = createCreatureModel('zunzal', '#facc15', '#ca8a04');
  assert.ok(zunzal.bulbOrBack && zunzal.earL && zunzal.earR && zunzal.armL && zunzal.armR);

  const bumbatu = createCreatureModel('bumbatu', '#4ade80', '#166534');
  assert.ok(bumbatu.bulbOrBack && bumbatu.armL && bumbatu.armR);

  const birutim = createCreatureModel('birutim', '#34d399', '#065f46');
  assert.ok(birutim.bulbOrBack && birutim.weaponArm === birutim.armL && birutim.earL && birutim.earR);

  for (const id of MODEL_THUMBNAIL_CREATURE_IDS) {
    const incap = createCreatureModel(id, '#64748b', '#334155');
    assertAllVerticesFinite(incap.mesh, `${id}-incap`);
  }

  const lunalito = createCreatureModel('lunalito', '#8D9AA6', '#8682DB');
  assert.ok(lunalito.armL && lunalito.armR && !lunalito.tailSegments?.length);

  const pactario = createCreatureModel('pactario', '#221B46', '#E8B923');
  assert.ok(
    pactario.armL &&
      pactario.armR &&
      pactario.weaponArm === pactario.armR &&
      !pactario.tailSegments?.length,
  );

  const dobrim = createCreatureModel('dobrim', '#0B7A67', '#EE7084');
  assert.ok(dobrim.armL && dobrim.armR && !dobrim.tailSegments?.length);

  const nevoar = createCreatureModel('nevoar', '#5D9CE6', '#1747B8');
  assert.ok(
    nevoar.armL &&
      nevoar.armR &&
      nevoar.earL &&
      nevoar.earR &&
      !nevoar.tailSegments?.length,
  );

  const cofrelo = createCreatureModel('cofrelo', '#7D91A3', '#E8B923');
  assert.ok(
    cofrelo.bulbOrBack &&
      cofrelo.head &&
      cofrelo.legs?.length === 4 &&
      !cofrelo.tailSegments?.length,
  );

  const potiraRig = buildProceduralModel('forest_archer', '#2F6B43', '#E8A317', 0.42);
  assert.ok(potiraRig.root.getObjectByName('PotiraBow'));
  assert.ok(potiraRig.root.getObjectByName('PotiraQuiver'));
  assert.ok(potiraRig.root.getObjectByName('PotiraPonytail'));
  const drawArrow = potiraRig.root.getObjectByName('PotiraDrawArrow');
  assert.ok(drawArrow);
  applyProceduralAnimation(potiraRig, 'Idle', 0.4, 0, 0.46, 1, 0);
  assert.strictEqual(drawArrow.visible, false);
  // progress = 0.55 => pulse = 0.45 (fase Mira / puxada)
  applyProceduralAnimation(potiraRig, 'Attack_Basic', 0.4, 0.45, 0.46, 1, 0);
  assert.strictEqual(drawArrow.visible, true);
  // progress = 0.5 => pulse = 0.5 (fase Brilho na Ponta da Flecha de Travessia)
  applyProceduralAnimation(potiraRig, 'Attack_Special', 0.4, 0.5, 0.46, 1, 0);
  assert.strictEqual(drawArrow.visible, true);
});

test('makeTaperedTube outwardNormals keeps side triangle normals pointing outward', () => {
  const tube = makeTaperedTube(
    'test_outward_tube',
    [
      [0, -0.1, 0],
      [0, 0.1, 0],
    ],
    {
      radiusStart: 0.04,
      radiusEnd: 0.04,
      tubularSegs: 4,
      radialSegs: 6,
      outwardNormals: true,
    },
  );
  const pos = tube.attributes.position;
  const idx = tube.index;
  assert.ok(idx, 'tube geometry must be indexed');
  const a = new THREE.Vector3().fromBufferAttribute(pos, idx.getX(0));
  const b = new THREE.Vector3().fromBufferAttribute(pos, idx.getX(1));
  const c = new THREE.Vector3().fromBufferAttribute(pos, idx.getX(2));
  const faceNormal = new THREE.Vector3()
    .subVectors(b, a)
    .cross(new THREE.Vector3().subVectors(c, a))
    .normalize();
  const radialOut = new THREE.Vector3(
    (a.x + b.x + c.x) / 3,
    0,
    (a.z + b.z + c.z) / 3,
  ).normalize();
  assert.ok(
    faceNormal.dot(radialOut) > 0.5,
    `Expected outward tube normal dot > 0.5, got ${faceNormal.dot(radialOut)}`,
  );
});

test('3D thumbnail routing targets the confirmed batches and custom GLB skins only', () => {
  assert.strictEqual(SIX_BATCH_CREATURE_IDS.size, 6);
  assert.strictEqual(SECOND_BATCH_CREATURE_IDS.size, 3);
  assert.strictEqual(THIRD_BATCH_CREATURE_IDS.size, 2);
  assert.strictEqual(FOURTH_BATCH_CREATURE_IDS.size, 1);
  assert.strictEqual(FIFTH_BATCH_CREATURE_IDS.size, 4);
  assert.strictEqual(FAMILY_BATCH_CREATURE_IDS.size, 3);
  assert.strictEqual(MODEL_THUMBNAIL_CREATURE_IDS.size, 22);
  for (const id of [
    'cipoalho',
    'lamparim',
    'conchelo',
    'zunzal',
    'bumbatu',
    'birutim',
    'dobrim',
    'pactario',
    'potira',
    'lunalito',
    'nevoar',
    'cofrelo',
    'melirio',
    'marulhinho',
    'alquimista',
    'penumbrim',
    'brotim',
    'raizena',
    'fagulha',
    'bruce',
    'kiba',
    'prismara',
  ]) {
    assert.strictEqual(shouldUse3DModelThumbnail(id, false), true);
  }
  assert.strictEqual(shouldUse3DModelThumbnail('quartzico', false), false);
  assert.strictEqual(shouldUse3DModelThumbnail('assovio', false), false);
  assert.strictEqual(shouldUse3DModelThumbnail('quartzico', true), true);
  assert.strictEqual(shouldUse3DModelThumbnail(undefined, false), false);
  assert.notStrictEqual(
    getThumbnailCacheKey('cipoalho'),
    getThumbnailCacheKey('cipoalho', { fileName: 'custom.glb', objectUrl: 'blob:123' }),
  );
  assert.notStrictEqual(
    getThumbnailCacheKey('lunalito'),
    getThumbnailCacheKey('lunalito', { fileName: 'custom.glb', objectUrl: 'blob:123' }),
  );
  assert.notStrictEqual(
    getThumbnailCacheKey('nevoar'),
    getThumbnailCacheKey('nevoar', { fileName: 'custom.glb', objectUrl: 'blob:123' }),
  );
  assert.notStrictEqual(
    getThumbnailCacheKey('cofrelo'),
    getThumbnailCacheKey('cofrelo', { fileName: 'custom.glb', objectUrl: 'blob:123' }),
  );
});

test('ortho enemy updates (Tiquim, Lajota, Assovio) match rig anatomy, 3D portraits, and keep stats unchanged', () => {
  const tiquimRig = buildProceduralModel('enemy_scout', '#a855f7', '#581c87', 0.42);
  assert.strictEqual(tiquimRig.bulbOrBack, undefined, 'Tiquim não deve ter espinhos dorsais');
  assert.strictEqual(tiquimRig.legs.length, 4);
  assert.strictEqual(tiquimRig.tailSegments?.length, 1);

  const assovioRig = buildProceduralModel('enemy_wisp', '#6366f1', '#312e81', 0.42);
  assert.strictEqual(assovioRig.bulbOrBack, undefined, 'Assovio não deve girar a faixa em bulbOrBack');
  assert.strictEqual(assovioRig.tailSegments?.length, 1);
  assert.ok(assovioRig.armL && assovioRig.armR);

  const lajotaRig = buildProceduralModel('enemy_armored', '#94a3b8', '#475569', 0.42);
  assert.strictEqual(lajotaRig.legs.length, 2);
  assert.ok(lajotaRig.bulbOrBack && lajotaRig.armL && lajotaRig.armR);

  assert.strictEqual(ENEMY_ORTHO_THUMBNAIL_IDS.size, 3);
  for (const id of ['tiquim-cap', 'assovio-cap', 'lajota-cap']) {
    assert.strictEqual(shouldUse3DModelThumbnail(id, false), true);
  }

  const tiquimWave1 = createEnemyForWave('scout', 1, 'w1-tiquim');
  assert.strictEqual(tiquimWave1.maxHp, 72);
  assert.strictEqual(tiquimWave1.speed, 0.088);
  assert.strictEqual(tiquimWave1.armor, 0.04);
  assert.strictEqual(tiquimWave1.rewardGold, 7);
  assert.strictEqual(tiquimWave1.rewardXp, 24);

  const assovioWave1 = createEnemyForWave('wisp', 1, 'w1-assovio');
  assert.strictEqual(assovioWave1.maxHp, 92);
  assert.strictEqual(assovioWave1.speed, 0.074);
  assert.strictEqual(assovioWave1.armor, 0.1);
  assert.strictEqual(assovioWave1.rewardGold, 9);
  assert.strictEqual(assovioWave1.rewardXp, 30);

  const lajotaWave1 = createEnemyForWave('armored', 1, 'w1-lajota');
  assert.strictEqual(lajotaWave1.maxHp, 175);
  assert.strictEqual(lajotaWave1.speed, 0.048);
  assert.strictEqual(lajotaWave1.armor, 0.36);
  assert.strictEqual(lajotaWave1.rewardGold, 12);
  assert.strictEqual(lajotaWave1.rewardXp, 42);
});

test('five new non-capturable enemies match reference sheet parts and animations', () => {
  const berranteiro = createEnemyModel('berranteiro', '#4a3272', '#6b4428');
  assert.ok(berranteiro.mesh.getObjectByName('ChestHorn'));
  assert.ok(berranteiro.mesh.getObjectByName('WoodCollar'));
  assert.ok(berranteiro.mesh.getObjectByName('BackSpine'));

  const escudeco = createEnemyModel('escudeco', '#7a8694', '#55606e');
  assert.ok(escudeco.mesh.getObjectByName('FrontalShield'));
  assert.ok(escudeco.mesh.getObjectByName('ShieldCrack'));
  assert.ok(escudeco.mesh.getObjectByName('BackShell'));
  assert.ok(escudeco.mesh.getObjectByName('StoneHelmet'));

  const desatador = createEnemyModel('desatador', '#6b7d72', '#9f95c4');
  assert.ok(desatador.mesh.getObjectByName('RopeTailCluster'));
  assert.ok(desatador.mesh.getObjectByName('ChestArmor'));
  assert.ok(desatador.tailSegments && desatador.tailSegments.length === 3);

  const quebraSelo = createEnemyModel('quebra_selo', '#5e498a', '#362859');
  assert.ok(quebraSelo.mesh.getObjectByName('CoreSeal'));
  assert.ok(quebraSelo.mesh.getObjectByName('FloatingCrystals'));
  assert.ok(quebraSelo.mesh.getObjectByName('StoneHood'));

  const rastreiro = createEnemyModel('rastreiro', '#3c2c66', '#467354');
  assert.ok(rastreiro.mesh.getObjectByName('ScopeLauncher'));
  assert.ok(rastreiro.mesh.getObjectByName('ScopeLens'));
});

test('Cipoalho V1 and V2 forms build distinct 3D models, stay grounded, and animate cleanly', () => {
  const v1 = createCreatureModel('cipoalho', '#23A447', '#1B7E3E', [], 1);
  const v2 = createCreatureModel('cipoalho', '#23A447', '#1B7E3E', [], 2);

  assert.ok(v1.mesh.getObjectByName('ForeheadGem'));
  assert.strictEqual(v1.mesh.getObjectByName('GoldenGem2Star'), undefined);
  assert.strictEqual(v1.mesh.getObjectByName('VineBelt_V2'), undefined);
  assert.strictEqual(v1.mesh.getObjectByName('SeedQuiver_L'), undefined);
  assert.strictEqual(v1.mesh.getObjectByName('Mantle_Front_Center'), undefined);
  assert.strictEqual(v1.mesh.getObjectByName('Cape_Back_Center'), undefined);
  assert.strictEqual(v1.mesh.getObjectByName('VineBracelet_arm_L'), undefined);
  assert.strictEqual(v1.mesh.getObjectByName('DoubleHood_L'), undefined);

  assert.ok(v2.mesh.getObjectByName('GoldenGem2Star'));
  assert.ok(v2.mesh.getObjectByName('VineBelt_V2'));
  assert.ok(v2.mesh.getObjectByName('SeedQuiver_L'));
  assert.ok(v2.mesh.getObjectByName('SeedQuiver_R'));
  assert.ok(v2.mesh.getObjectByName('Mantle_Front_Center'));
  assert.ok(v2.mesh.getObjectByName('Cape_Back_Center'));
  assert.ok(v2.mesh.getObjectByName('VineBracelet_arm_L'));
  assert.ok(v2.mesh.getObjectByName('VineBracelet_arm_R'));
  assert.ok(v2.mesh.getObjectByName('DoubleHood_L'));
  assert.ok(v2.mesh.getObjectByName('DoubleHood_R'));

  const trisV1 = getProceduralTriangleCount('flora_crest', '#23A447', '#1B7E3E', 1);
  const trisV2 = getProceduralTriangleCount('flora_crest', '#23A447', '#1B7E3E', 2);
  assert.ok(
    trisV2 > trisV1,
    `Expected Cipoalho V2 triangles (${trisV2}) > V1 triangles (${trisV1})`,
  );
  assert.ok(trisV2 <= 5000, `Cipoalho V2 triangle count ${trisV2} exceeds budget`);

  assertAllVerticesFinite(v2.mesh, 'cipoalho-v2');
  const boxV2 = new THREE.Box3().setFromObject(v2.mesh);
  assert.ok(
    boxV2.min.y >= -0.15 && boxV2.min.y <= 0.15,
    `cipoalho-v2 min.y ${boxV2.min.y} not grounded`,
  );

  const rigV2 = buildProceduralModel('flora_crest', '#23A447', '#1B7E3E', 0.5, 2);
  assert.strictEqual(rigV2.formLevel, 2);
  assert.ok(rigV2.root.getObjectByName('GoldenGem2Star'));
  for (const state of allStates) {
    applyProceduralAnimation(rigV2, state, 1.1, 0.5, 1.0, 2, 0.1);
  }

  assert.notStrictEqual(
    getThumbnailCacheKey('cipoalho', undefined, 1),
    getThumbnailCacheKey('cipoalho', undefined, 2),
  );
});

test('Cipoalho V3 (3★ Ápice) builds distinct 3D model, stays grounded <= 5000 tris, and animates cleanly', () => {
  const v3 = createCreatureModel('cipoalho', '#23A447', '#1B7E3E', [], 3);

  assert.ok(v3.mesh.getObjectByName('CrownLeaf_Tall'));
  assert.ok(v3.mesh.getObjectByName('CrownRingLeaf_0'));
  assert.ok(v3.mesh.getObjectByName('CrownSpore_0'));
  assert.ok(v3.mesh.getObjectByName('VineHeadband'));
  assert.ok(v3.mesh.getObjectByName('BraidedVinePlait'));
  assert.ok(v3.mesh.getObjectByName('GoldenGem3Star'));
  assert.ok(v3.mesh.getObjectByName('BeltGreenGem'));
  assert.ok(v3.mesh.getObjectByName('LeafSkirt_V3'));
  assert.ok(v3.mesh.getObjectByName('TrailingMantle_Center'));
  assert.ok(v3.mesh.getObjectByName('RootBoot_L'));
  assert.ok(v3.mesh.getObjectByName('GraphiteGlove_arm_L'));
  assert.ok(v3.mesh.getObjectByName('SpawnPoint'));
  assert.strictEqual(v3.mesh.getObjectByName('GoldenGem2Star'), undefined);
  assert.strictEqual(v3.tailSegments?.length ?? 0, 0);

  const trisV3 = getProceduralTriangleCount('flora_crest', '#23A447', '#1B7E3E', 3);
  assert.ok(trisV3 >= 500 && trisV3 <= 5000, `Cipoalho V3 triangle count ${trisV3} out of range [500, 5000]`);

  assertAllVerticesFinite(v3.mesh, 'cipoalho-v3');
  const boxV3 = new THREE.Box3().setFromObject(v3.mesh);
  assert.ok(
    boxV3.min.y >= -0.05 && boxV3.min.y <= 0.05,
    `cipoalho-v3 min.y ${boxV3.min.y} not grounded near Y=0`,
  );

  const rigV3 = buildProceduralModel('flora_crest', '#23A447', '#1B7E3E', 0.5, 3);
  assert.strictEqual(rigV3.formLevel, 3);
  assert.ok(rigV3.root.getObjectByName('CrownLeaf_Tall'));
  for (const state of allStates) {
    applyProceduralAnimation(rigV3, state, 1.1, 0.5, 1.0, 3, 0.1);
  }

  assert.notStrictEqual(
    getThumbnailCacheKey('cipoalho', undefined, 2),
    getThumbnailCacheKey('cipoalho', undefined, 3),
  );
});

test('lamparim, marulhinho, and melirio use bundled animated 3D GLB models by default', () => {
  assert.strictEqual(hasBundledCreatureGlb('lamparim'), true);
  assert.strictEqual(hasBundledCreatureGlb('marulhinho'), true);
  assert.strictEqual(hasBundledCreatureGlb('melirio'), true);
});

test('all 13 camp-form guardians build cleanly at formLevel 1, 2, and 3 with distinct V2/V3 meshes', () => {
  const formGuardians: Array<{
    id: string;
    archetype: ModelArchetype;
    primary: string;
    accent: string;
    v2Names: string[];
    v3Names: string[];
  }> = [
    {
      id: 'melirio',
      archetype: 'beekeeper',
      primary: '#FAF3DE',
      accent: '#F5D033',
      v2Names: ['MelirioHatV2', 'MelirioVeilV2', 'HiveBackpackV2', 'HoneyDipperV2'],
      v3Names: ['HoneycombCrownV3', 'CreamGoldCapeV3', 'GlowingHoneyScepterV3'],
    },
    {
      id: 'alquimista',
      archetype: 'alchemist',
      primary: '#434C63',
      accent: '#22C55E',
      v2Names: ['AlchemistCapGogglesV2', 'ParchmentApronV2', 'FlaskBeltRackV2'],
      v3Names: ['PointedHoodV3', 'BrassMaskGogglesV3', 'TurquoiseTubesBackpackV3'],
    },
    {
      id: 'marulhinho',
      archetype: 'tide_master',
      primary: '#1B4A6B',
      accent: '#2ABDB4',
      v2Names: ['AquaTrimmedCapeV2', 'ShellClaspV2', 'CrystalStaffWaterRingV2'],
      v3Names: ['AquaCrystalCrownV3', 'GoldShellClaspV3', 'TridentCrystalStaffV3'],
    },
    {
      id: 'penumbrim',
      archetype: 'shadow_vigilante',
      primary: '#27233D',
      accent: '#C7E8FA',
      v2Names: ['IndigoHoodScarfV2', 'LeatherVestV2', 'DualDaggersV2_R', 'DualDaggersV2_L'],
      v3Names: [
        'CyanCrystalHoodCrestV3',
        'SpikedBronzePauldronsV3_R',
        'SpikedBronzePauldronsV3_L',
        'JaggedCapeV3',
        'GlowingCyanBladesV3_R',
        'GlowingCyanBladesV3_L',
      ],
    },
    {
      id: 'nevoar',
      archetype: 'mist_guardian',
      primary: '#5D9CE6',
      accent: '#1747B8',
      v2Names: ['FluffyMistCollarV2', 'DarkIndigoHaloRingV2'],
      v3Names: ['IceMoonHaloV3', 'FlowingCloakV3'],
    },
    {
      id: 'pactario',
      archetype: 'pact_scribe',
      primary: '#221B46',
      accent: '#E8B923',
      v2Names: ['PurpleHatWaxSealV2', 'GoldenQuillV2', 'LedgerV2'],
      v3Names: ['ChancellorHatFarolV3', 'GlowingTomeV3', 'ScrollsBackV3'],
    },
    {
      id: 'dobrim',
      archetype: 'elastic_hero',
      primary: '#0B7A67',
      accent: '#EE7084',
      v2Names: ['TealCoralPauldronsV2_L', 'TealCoralPauldronsV2_R', 'GoldBeltHooksV2', 'KneePadsV2_1'],
      v3Names: ['GoldCrestedHeadbandV3', 'NavyCoralCapeV3', 'GoldGauntletsV3_L', 'GoldGauntletsV3_R'],
    },
    {
      id: 'conchelo',
      archetype: 'shell_chime',
      primary: '#23CBE8',
      accent: '#1A264D',
      v2Names: ['TallDorsalFinV2', 'DarkSpiralShellV2'],
      v3Names: ['TripleCrystalCrownV3', 'GoldNautilusShellV3', 'ConcheloCapeV3'],
    },
    {
      id: 'bumbatu',
      archetype: 'vine_drummer',
      primary: '#0E6833',
      accent: '#18223D',
      v2Names: ['WoodenPauldronsV2_L', 'WoodenPauldronsV2_R', 'WaistDrumSticksV2'],
      v3Names: ['GoldHeadbandLeafCrestV3', 'DualRuneDrumsV3'],
    },
    {
      id: 'birutim',
      archetype: 'gale_harpist',
      primary: '#23B56C',
      accent: '#19243E',
      v2Names: ['TealScarfV2', 'GoldenHarpV2'],
      v3Names: ['ThreeLeafCrownV3', 'SkyBlueCapeRibbonsV3', 'TwinWingedHarpsV3_L', 'TwinWingedHarpsV3_R'],
    },
    {
      id: 'cofrelo',
      archetype: 'treasure_shell',
      primary: '#7D91A3',
      accent: '#E8B923',
      v2Names: ['VaultShellPadlockV2', 'VaultHornsV2_L', 'VaultHornsV2_R'],
      v3Names: ['GoldRibbedVaultV3', 'GoldenCrownCrestV3'],
    },
    {
      id: 'lunalito',
      archetype: 'lunar_golem',
      primary: '#8D9AA6',
      accent: '#1A2236',
      v2Names: ['PurpleCrystalClustersV2', 'CyanRuneCoreV2'],
      v3Names: ['FloatingCrystalHaloV3', 'BrightHexCoreV3'],
    },
    {
      id: 'potira',
      archetype: 'forest_archer',
      primary: '#2F6B43',
      accent: '#5B3A92',
      v2Names: ['LavenderHeadbandV2', 'QuiverV2', 'PurpleGoldBowV2'],
      v3Names: ['PurpleHoodedCapeV3', 'GoldTrimmedQuiverV3', 'GlowingVioletBowV3'],
    },
  ];

  for (const g of formGuardians) {
    const m1 = createCreatureModel(g.id, g.primary, g.accent, [], 1);
    const m2 = createCreatureModel(g.id, g.primary, g.accent, [], 2);
    const m3 = createCreatureModel(g.id, g.primary, g.accent, [], 3);

    for (const name of g.v2Names) {
      assert.strictEqual(m1.mesh.getObjectByName(name), undefined, `${g.id} V1 should not have ${name}`);
      assert.ok(m2.mesh.getObjectByName(name), `${g.id} V2 should have ${name}`);
      assert.strictEqual(m3.mesh.getObjectByName(name), undefined, `${g.id} V3 should not have V2-only ${name}`);
    }
    for (const name of g.v3Names) {
      assert.strictEqual(m1.mesh.getObjectByName(name), undefined, `${g.id} V1 should not have ${name}`);
      assert.strictEqual(m2.mesh.getObjectByName(name), undefined, `${g.id} V2 should not have ${name}`);
      assert.ok(m3.mesh.getObjectByName(name), `${g.id} V3 should have ${name}`);
    }

    for (const [lvl, mdl] of [
      [1, m1],
      [2, m2],
      [3, m3],
    ] as const) {
      assertAllVerticesFinite(mdl.mesh, `${g.id}-v${lvl}`);
      const tris = countModelTriangles(mdl.mesh);
      assert.ok(tris > 0 && tris <= 5000, `${g.id} V${lvl} tris=${tris} out of range`);
      const box = new THREE.Box3().setFromObject(mdl.mesh);
      assert.ok(
        box.min.y >= -0.15 && box.min.y <= 0.15,
        `${g.id} V${lvl} min.y=${box.min.y} not grounded`,
      );
      const rig = buildProceduralModel(g.archetype, g.primary, g.accent, 0.25, lvl);
      assert.strictEqual(rig.formLevel, lvl);
      for (const state of allStates) {
        applyProceduralAnimation(rig, state, 1.0, 0.5, 1.0, lvl, 0.1);
      }
    }
  }
});

test('potira uses original procedural skin with extracted video-mocap animations and Portuguese clip mapping', () => {
  assert.strictEqual(hasBundledCreatureGlb('potira'), false);
  assert.strictEqual(matchClipRole('Idle'), 'Idle');
  assert.strictEqual(matchClipRole('Walk'), 'Walk');
  assert.strictEqual(matchClipRole('Ataque_Basico'), 'Attack_Basic');
  assert.strictEqual(matchClipRole('Morte'), 'Faint');
  assert.strictEqual(matchClipRole('AtaqueEspecial'), 'Attack_Special');
  assert.strictEqual(matchClipRole('EvolveUP'), 'Evolve_Up');

  const roles = [
    'Idle',
    'Walk',
    'Attack_Basic',
    'Attack_Special',
    'Evolve_Up',
    'Faint',
  ] as const;
  for (const r of roles) {
    assert.ok(POTIRA_MOCAP_CLIPS[r].durationSec > 0.5);
    const pose = samplePotiraMocapMotion(r, 0.5);
    assert.ok(Number.isFinite(pose.hipY));
    assert.ok(pose.chest.every(Number.isFinite));
  }

  // Regression: multi-frame animation never sinks rig.root underground
  const potiraRig = buildProceduralModel('forest_archer', '#2F6B43', '#E8A317', 0.25, 1);
  const restBodyY = potiraRig.body.position.y;
  for (let frame = 0; frame < 120; frame++) {
    applyProceduralAnimation(potiraRig, 'Idle', frame * 0.05, 1, 1, 3, 0);
    assert.strictEqual(potiraRig.root.position.y, 0);
    assert.ok(potiraRig.body.position.y >= restBodyY - 0.02);
  }
});
