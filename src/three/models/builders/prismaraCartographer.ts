import * as THREE from 'three';
import { makeSculptedMitten, makeTaperedTube } from '../anatomyParts';
import {
  createDrawnFaceRig,
  createFxRing,
  createToonPart,
  makeBlob,
  makeCapsule,
  makeExtrudedShape,
  makeSculptedHead,
  makeSculptedLathe,
  toonMat,
  type CreaturePalette,
  type ModelBuildContext,
  type ModelBuildOutput,
} from '../modelUtils';

function makeAsymmetricHemShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.15, 0.11);
  s.lineTo(0.16, 0.11);
  s.lineTo(0.19, -0.09);
  s.lineTo(0.04, -0.05);
  s.lineTo(-0.14, 0.01);
  s.closePath();
  return s;
}

function makeHairClipShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.028, 0.0);
  s.lineTo(0.0, 0.014);
  s.lineTo(0.032, 0.0);
  s.lineTo(0.0, -0.014);
  s.closePath();
  return s;
}

/**
 * Prismara (Nexora) — Cartógrafa de Sigilos (`sigil_cartographer`):
 * - Túnica assimétrica Azul-Petróleo (#125E68)
 * - Monóculo visor brilhante no olho direito + bracelete esquerdo com gema e 3 fragmentos em Turquesa Luminosa (#2DD4BF)
 * - Cabelo bob assimétrico e leggings em Violeta Profundo (#4C2B7A)
 * - Presilha de cabelo, aro do monóculo, fivela do cinto e aro do bracelete em Dourado Fosco (#C99C42)
 * - Pele Tan (#C48B5C)
 * - Cinto, estojo de pergaminho enrolado na cintura, bolsa e botas altas em Couro (#6B3E26)
 */
export function buildPrismaraCartographer({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const isIncapacitated = primaryColor === '#64748b';
  const pal: CreaturePalette = {
    base: isIncapacitated ? primaryColor : '#125E68',
    shadow: isIncapacitated ? '#475569' : '#4C2B7A',
    highlight: isIncapacitated ? '#cbd5e1' : '#C48B5C',
    glow: isIncapacitated ? '#94a3b8' : accentColor || '#2DD4BF',
    outline: '#181426',
  };

  const tunicMat = toonMat(pal.base, undefined, 0.5, true);
  const violetMat = toonMat(pal.shadow, undefined, 0.5, true);
  const skinMat = toonMat(pal.highlight, undefined, 0.5, true);
  const goldMat = toonMat(
    isIncapacitated ? '#94a3b8' : '#C99C42',
    isIncapacitated ? undefined : '#C99C42',
    isIncapacitated ? 0.1 : 0.2,
    true,
  );
  const leatherMat = toonMat(
    isIncapacitated ? '#475569' : '#6B3E26',
    undefined,
    0.5,
    true,
  );
  const parchmentMat = toonMat(
    isIncapacitated ? '#cbd5e1' : '#F3E9D2',
    undefined,
    0.45,
    true,
  );
  const turquoiseGlowMat = toonMat(
    pal.glow,
    isIncapacitated ? '#64748b' : '#2DD4BF',
    isIncapacitated ? 0.1 : 0.85,
    true,
  );

  // Botas altas em Couro (#6B3E26) assentadas em Y = 0 e leggings Violeta Profundo (#4C2B7A)
  const bootGeo = makeSculptedLathe(
    'prismara_boot_v1',
    [
      [0.01, 0.0],
      [0.07, 0.008],
      [0.062, 0.055],
      [0.054, 0.145],
      [0.062, 0.16],
      [0.06, 0.178],
      [0.01, 0.182],
    ],
    (x, y, z) => [x * 0.88, y, z * 1.22],
    7,
  );
  const legGeo = makeCapsule(0.036, 0.13, 2, 5);

  for (const [idx, sx] of [-1, 1].entries()) {
    const legPivot = new THREE.Group();
    legPivot.name = `leg_${idx + 1}`;
    legPivot.position.set(sx * 0.09, 0.25, 0);

    legPivot.add(
      createToonPart(legGeo, violetMat, {
        position: [0, -0.068, 0],
        outlineColor: pal.outline,
      }),
    );
    legPivot.add(
      createToonPart(bootGeo, leatherMat, {
        position: [0, -0.25, 0.018],
        rotation: [0, sx * 0.06, 0],
        outlineColor: pal.outline,
      }),
    );
    body.add(legPivot);
    legs.push(legPivot);
  }

  // Túnica assimétrica Azul-Petróleo (#125E68)
  const tunicGeo = makeSculptedLathe(
    'prismara_tunic_v1',
    [
      [0.01, 0.0],
      [0.165, 0.012],
      [0.145, 0.12],
      [0.126, 0.22],
      [0.144, 0.32],
      [0.118, 0.38],
      [0.01, 0.39],
    ],
    (x, y, z) => [x * 1.02, y, z * 0.88],
    8,
  );
  body.add(
    createToonPart(tunicGeo, tunicMat, {
      position: [0, 0.21, 0],
      outlineColor: pal.outline,
    }),
  );

  // Aba assimétrica frontal/lateral da túnica
  const asymHemGeo = makeExtrudedShape(
    'prismara_asym_hem_v1',
    makeAsymmetricHemShape(),
    0.022,
    0.005,
    1,
  );
  body.add(
    createToonPart(asymHemGeo, tunicMat, {
      position: [0.01, 0.22, 0.115],
      rotation: [-0.14, 0.08, -0.08],
      outlineColor: pal.outline,
    }),
  );

  // Gola alta assimétrica e detalhe Dourado Fosco
  const collarGeo = makeSculptedLathe(
    'prismara_collar_v1',
    [
      [0.116, 0.0],
      [0.128, 0.025],
      [0.12, 0.048],
      [0.104, 0.052],
    ],
    (x, y, z) => [x * 1.0, y, z * 0.9],
    8,
  );
  body.add(
    createToonPart(collarGeo, violetMat, {
      position: [0, 0.565, 0],
      outlineColor: pal.outline,
    }),
  );

  // Cinto de Couro (#6B3E26) com fivela Dourado Fosco (#C99C42)
  const beltGeo = makeSculptedLathe(
    'prismara_belt_v1',
    [
      [0.132, 0.0],
      [0.142, 0.012],
      [0.142, 0.042],
      [0.132, 0.05],
    ],
    (x, y, z) => [x * 1.02, y, z * 0.9],
    8,
  );
  body.add(
    createToonPart(beltGeo, leatherMat, {
      position: [0, 0.305, 0],
      outlineColor: pal.outline,
    }),
  );
  body.add(
    createToonPart(new THREE.BoxGeometry(0.052, 0.048, 0.022), goldMat, {
      position: [0, 0.33, 0.132],
      outlineColor: pal.outline,
    }),
  );

  // Estojo de pergaminho enrolado na cintura (lado direito -X)
  const scrollCaseGroup = new THREE.Group();
  scrollCaseGroup.name = 'ScrollCaseWaist';
  scrollCaseGroup.position.set(-0.145, 0.315, -0.02);
  scrollCaseGroup.rotation.set(0.32, 0.15, 0.45);
  scrollCaseGroup.add(
    createToonPart(new THREE.CylinderGeometry(0.032, 0.032, 0.17, 7), leatherMat, {
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 7), goldMat, {
      position: [0, 0.072, 0],
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 7), goldMat, {
      position: [0, -0.072, 0],
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.CylinderGeometry(0.024, 0.024, 0.03, 6), parchmentMat, {
      position: [0, 0.09, 0],
      outlineColor: pal.outline,
    }),
  );
  body.add(scrollCaseGroup);

  // Bolsa de couro na cintura (lado esquerdo +X)
  body.add(
    createToonPart(makeBlob(0.042, 0.048, 0.032, 5, 4), leatherMat, {
      position: [0.145, 0.295, 0.02],
      rotation: [0, 0, -0.18],
      outlineColor: pal.outline,
    }),
  );

  // Cabeça Pele Tan (#C48B5C) + cabelo bob assimétrico Violeta Profundo (#4C2B7A)
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.725, 0.01);

  const headSculpt = {
    cheekFullness: 0.07,
    snoutPull: 0.03,
    jawTaper: 0.18,
    browRidge: 0.07,
    crownLift: 0.06,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('prismara_head_v1', 0.15, 0.156, 0.146, headSculpt, 7, 5),
      skinMat,
      { outlineColor: pal.outline },
    ),
  );

  const earGeo = makeBlob(0.022, 0.032, 0.016, 5, 3);
  for (const sx of [-1, 1]) {
    headGroup.add(
      createToonPart(earGeo, skinMat, {
        position: [sx * 0.146, -0.01, 0],
        outlineColor: pal.outline,
      }),
    );
  }

  // Cabelo bob assimétrico Violeta Profundo (#4C2B7A)
  const hairCapGeo = makeSculptedLathe(
    'prismara_hair_cap_v1',
    [
      [0.15, -0.015],
      [0.16, 0.035],
      [0.15, 0.095],
      [0.106, 0.14],
      [0.01, 0.15],
    ],
    (x, y, z) => [x * 1.02, y, z * 1.03],
    8,
  );
  headGroup.add(
    createToonPart(hairCapGeo, violetMat, {
      position: [0, 0.032, -0.008],
      rotation: [-0.08, 0, 0],
      outlineColor: pal.outline,
    }),
  );

  // Nuca do bob
  headGroup.add(
    createToonPart(makeBlob(0.148, 0.105, 0.098, 6, 4), violetMat, {
      position: [0, -0.02, -0.068],
      outlineColor: pal.outline,
    }),
  );

  // Mecha longa assimétrica do bob no lado esquerdo (+X) + franja lateral
  headGroup.add(
    createToonPart(makeBlob(0.056, 0.132, 0.082, 5, 4), violetMat, {
      position: [0.138, -0.038, 0.02],
      rotation: [0.06, 0.14, -0.16],
      outlineColor: pal.outline,
    }),
  );
  headGroup.add(
    createToonPart(makeBlob(0.085, 0.044, 0.055, 5, 4), violetMat, {
      position: [0.072, 0.095, 0.108],
      rotation: [0.18, -0.22, -0.26],
      outlineColor: pal.outline,
    }),
  );
  // Lado direito (-X) mais curto e preso atrás da orelha para destacar o monóculo
  headGroup.add(
    createToonPart(makeBlob(0.044, 0.086, 0.072, 5, 4), violetMat, {
      position: [-0.136, 0.005, -0.015],
      rotation: [0, -0.12, 0.14],
      outlineColor: pal.outline,
    }),
  );

  // Presilha Dourado Fosco (#C99C42) no cabelo
  const hairClipGeo = makeExtrudedShape(
    'prismara_hair_clip_v1',
    makeHairClipShape(),
    0.014,
    0.003,
    1,
  );
  headGroup.add(
    createToonPart(hairClipGeo, goldMat, {
      position: [0.115, 0.082, 0.106],
      rotation: [0.12, 0.55, -0.22],
      outlineColor: pal.outline,
    }),
  );

  // Monóculo visor brilhante no olho direito (-X): aro Dourado Fosco + lente Turquesa Luminosa
  const monocleGroup = new THREE.Group();
  monocleGroup.name = 'RightEyeMonocleVisor';
  monocleGroup.position.set(-0.058, 0.004, 0.148);
  monocleGroup.rotation.set(0.04, -0.24, 0);
  monocleGroup.add(
    createToonPart(new THREE.TorusGeometry(0.036, 0.007, 6, 12), goldMat, {
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.CylinderGeometry(0.032, 0.032, 0.008, 12), turquoiseGlowMat, {
      rotation: [Math.PI / 2, 0, 0],
      outline: false,
    }),
  );
  headGroup.add(monocleGroup);

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'sigil_cartographer',
    rx: 0.15,
    ry: 0.156,
    rz: 0.146,
    sculptOpts: headSculpt,
    phiSpan: 1.44,
    thetaStart: Math.PI * 0.27,
    thetaLength: Math.PI * 0.48,
    offsetY: -0.014,
    offsetZ: 0.01,
    pad: 1.055,
  });
  body.add(headGroup);

  // Braços: braço esquerdo (+X) com bracelete Dourado Fosco + gema Turquesa + 3 fragmentos flutuantes
  const mittenGeo = makeSculptedMitten('prismara_hand_v1', 0.038, 0.074, 0.036, 1);

  const armL = new THREE.Group();
  armL.name = 'arm_L';
  armL.position.set(0.15, 0.525, 0.01);
  armL.add(
    createToonPart(
      makeTaperedTube(
        'prismara_arm_v1_L',
        [
          [0, 0, 0],
          [0.058, -0.092, 0.03],
          [0.082, -0.175, 0.078],
        ],
        {
          radiusStart: 0.032,
          radiusEnd: 0.036,
          tubularSegs: 5,
          radialSegs: 6,
          outwardNormals: true,
        },
      ),
      tunicMat,
      { outlineColor: pal.outline },
    ),
  );
  armL.add(
    createToonPart(mittenGeo, skinMat, {
      position: [0.086, -0.205, 0.095],
      rotation: [1.05, 0.18, -0.22],
      outlineColor: pal.outline,
    }),
  );

  // Bracelete prismático no pulso esquerdo (aro Dourado Fosco + gema Turquesa Luminosa)
  armL.add(
    createToonPart(new THREE.TorusGeometry(0.036, 0.008, 6, 10), goldMat, {
      position: [0.078, -0.158, 0.068],
      rotation: [1.15, 0.2, -0.3],
      outlineColor: pal.outline,
    }),
    createToonPart(new THREE.OctahedronGeometry(0.02, 0), turquoiseGlowMat, {
      position: [0.106, -0.155, 0.082],
      outlineColor: pal.outline,
    }),
  );

  // 3 fragmentos flutuantes Turquesa Luminosa orbitando o pulso esquerdo
  const shardsGroup = new THREE.Group();
  shardsGroup.name = 'PrismaticShards';
  shardsGroup.position.set(0.115, -0.175, 0.115);
  const shardOffsets: [number, number, number, number][] = [
    [0.042, 0.035, 0.025, 0.3],
    [-0.022, 0.055, 0.048, -0.4],
    [0.025, -0.025, 0.058, 0.55],
  ];
  for (const [sx, sy, sz, rotZ] of shardOffsets) {
    shardsGroup.add(
      createToonPart(new THREE.OctahedronGeometry(0.018, 0), turquoiseGlowMat, {
        position: [sx, sy, sz],
        rotation: [0.4, 0.2, rotZ],
        scale: [0.7, 1.35, 0.7],
        outlineColor: pal.outline,
      }),
    );
  }
  armL.add(shardsGroup);

  const armR = new THREE.Group();
  armR.name = 'arm_R';
  armR.position.set(-0.15, 0.525, 0.01);
  armR.add(
    createToonPart(
      makeTaperedTube(
        'prismara_arm_v1_R',
        [
          [0, 0, 0],
          [-0.058, -0.092, 0.03],
          [-0.082, -0.175, 0.072],
        ],
        {
          radiusStart: 0.032,
          radiusEnd: 0.036,
          tubularSegs: 5,
          radialSegs: 6,
          outwardNormals: true,
        },
      ),
      tunicMat,
      { outlineColor: pal.outline },
    ),
  );
  armR.add(
    createToonPart(mittenGeo, skinMat, {
      position: [-0.086, -0.205, 0.09],
      rotation: [1.05, -0.18, 0.22],
      scale: [-1, 1, 1],
      outlineColor: pal.outline,
    }),
  );

  body.add(armL, armR);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);

  // SpawnPoint próximo à mão/bracelete esquerdo (armL) para lançar Dardo de Sigilo
  spawnPoint.position.set(0.24, 0.36, 0.24);
  body.add(spawnPoint);

  return {
    head: headGroup,
    accessory: shardsGroup,
    weaponArm: armL,
    armL,
    armR,
    eyeL: face.eyeL,
    eyeR: face.eyeR,
    faintMarks: face.faintMarks,
    faceMesh: face.faceMesh,
    faceMaterials: face.faceMaterials,
    fxRing,
  };
}
