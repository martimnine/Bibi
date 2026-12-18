import * as THREE from 'three';
import { makeSculptedLeaf, makeTaperedTube } from '../anatomyParts';
import {
  createDrawnFaceRig,
  createFxRing,
  createToonPart,
  getCachedGeometry,
  makeBlob,
  makeExtrudedShape,
  makeSculptedHead,
  makeSculptedLathe,
  toonMat,
  type CreaturePalette,
  type ModelBuildContext,
  type ModelBuildOutput,
} from '../modelUtils';

function buildPalette(
  primary: string,
  accent: string,
  highlight: string,
  glow: string,
): CreaturePalette {
  return {
    base: primary,
    shadow: accent,
    highlight,
    glow,
    outline: '#181426',
  };
}

function createNagimakiBladeGeo(cacheKey: string): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.012, 0.0);
  shape.lineTo(0.014, 0.0);
  shape.quadraticCurveTo(0.036, 0.14, 0.044, 0.27);
  shape.quadraticCurveTo(0.02, 0.32, -0.012, 0.34);
  shape.quadraticCurveTo(-0.004, 0.18, -0.012, 0.0);
  shape.closePath();
  return makeExtrudedShape(cacheKey, shape, 0.01, 0.002, 1);
}

function createVestPanelGeo(cacheKey: string, side: 1 | -1): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(side * 0.018, -0.11);
  shape.lineTo(side * 0.088, -0.11);
  shape.lineTo(side * 0.096, 0.02);
  shape.lineTo(side * 0.072, 0.105);
  shape.lineTo(side * 0.022, 0.085);
  shape.closePath();
  return makeExtrudedShape(cacheKey, shape, 0.024, 0.004, 1);
}

/**
 * 1. Brotim (`sprout_slinger`): filho broto travesso de Cipoalho.
 * Silhueta compacta e esguia com colete de explorador, chapéu de folha com dois brotos
 * saltitantes, estilingue de galho vivo em Y (`makeTaperedTube`) e botinhas no chão (Y=0).
 */
export function buildSproutSlinger(ctx: ModelBuildContext): ModelBuildOutput {
  const { body, spawnPoint, legs, primaryColor, accentColor } = ctx;
  const isIncap = primaryColor.toLowerCase() === '#64748b';
  const pal = buildPalette(
    isIncap ? primaryColor : '#4ADE80',
    isIncap ? accentColor : '#166534',
    isIncap ? '#cbd5e1' : '#86EFAC',
    isIncap ? '#94a3b8' : '#FEF08A',
  );

  const bodyMat = toonMat(pal.base, undefined, 0, true);
  const darkMat = toonMat(pal.shadow, undefined, 0, true);
  const leafMat = toonMat(pal.highlight, undefined, 0, true);
  const vestMat = toonMat(isIncap ? '#475569' : '#85582F', undefined, 0, true);
  const vestTrimMat = toonMat(isIncap ? '#64748b' : '#D4A359', undefined, 0, true);
  const woodMat = toonMat(isIncap ? '#475569' : '#7C4A24', undefined, 0, true);
  const seedMat = toonMat(pal.glow, isIncap ? undefined : '#FDE047', isIncap ? 0 : 0.45, true);

  // Pernas esguias + botinhas de raiz em Y = 0
  const legStemGeo = makeTaperedTube(
    'brotim_leg_stem_v2',
    [
      [0, 0, 0],
      [0, -0.095, 0],
    ],
    { radiusStart: 0.032, radiusEnd: 0.025, tubularSegs: 4, radialSegs: 7, outwardNormals: true },
  );
  const bootGeo = makeSculptedLathe(
    'brotim_foot_v2',
    [
      [0.008, 0.0],
      [0.044, 0.006],
      [0.042, 0.038],
      [0.032, 0.062],
      [0.008, 0.068],
    ],
    (x, y, z) => [x * 0.9, y, z * 1.25 + 0.012],
    8,
  );

  for (const [idx, sx] of [1, -1].entries()) {
    const legPivot = new THREE.Group();
    legPivot.name = `leg_${idx + 1}`;
    legPivot.position.set(sx * 0.065, 0.145, 0.008);
    legPivot.add(
      createToonPart(legStemGeo, darkMat, { outlineColor: pal.outline }),
      createToonPart(bootGeo, woodMat, {
        position: [0, -0.145, 0.008],
        rotation: [0, sx * 0.14, 0],
        outlineColor: pal.outline,
      }),
    );
    body.add(legPivot);
    legs.push(legPivot);
  }

  // Corpo compacto e esguio (sem aparência inchada)
  const torsoGeo = makeSculptedLathe(
    'brotim_torso_v2',
    [
      [0.008, 0.0],
      [0.098, 0.02],
      [0.106, 0.09],
      [0.092, 0.19],
      [0.098, 0.25],
      [0.068, 0.285],
      [0.008, 0.295],
    ],
    (x, y, z) => [x * 0.98, y, z * 0.84],
    10,
  );
  body.add(
    createToonPart(torsoGeo, bodyMat, {
      position: [0, 0.125, 0],
      outlineColor: pal.outline,
    }),
  );

  // Colete de Explorador (painéis frontais + costas + cinto com fivela)
  const vestBackGeo = makeSculptedLathe(
    'brotim_vest_back_v2',
    [
      [0.096, 0.0],
      [0.108, 0.09],
      [0.1, 0.18],
      [0.072, 0.22],
    ],
    (x, y, z) => [x * 1.03, y, z < 0.02 ? z * 0.92 : z * 0.4],
    10,
  );
  body.add(
    createToonPart(vestBackGeo, vestMat, {
      position: [0, 0.165, -0.014],
      outlineColor: pal.outline,
      name: 'ExplorerVestBack',
    }),
  );
  body.add(
    createToonPart(createVestPanelGeo('brotim_vest_L_v2', 1), vestMat, {
      position: [0, 0.275, 0.066],
      rotation: [0.06, -0.18, 0],
      outlineColor: pal.outline,
    }),
    createToonPart(createVestPanelGeo('brotim_vest_R_v2', -1), vestMat, {
      position: [0, 0.275, 0.066],
      rotation: [0.06, 0.18, 0],
      outlineColor: pal.outline,
    }),
  );

  // Cinto de explorador
  const beltGeo = makeSculptedLathe(
    'brotim_belt_v2',
    [
      [0.098, -0.016],
      [0.108, -0.01],
      [0.108, 0.014],
      [0.098, 0.02],
    ],
    (x, y, z) => [x * 1.02, y, z * 0.88],
    10,
  );
  body.add(
    createToonPart(beltGeo, darkMat, {
      position: [0, 0.19, 0],
      outlineColor: pal.outline,
    }),
    createToonPart(makeBlob(0.022, 0.02, 0.012, 5, 4), vestTrimMat, {
      position: [0, 0.19, 0.096],
      outlineColor: pal.outline,
    }),
  );

  // Lenço de folha leve no pescoço
  const collarGeo = makeSculptedLathe(
    'brotim_collar_v2',
    [
      [0.072, -0.012],
      [0.108, 0.0],
      [0.102, 0.02],
      [0.068, 0.026],
    ],
    (x, y, z) => [x * 1.0, y, z * 0.86],
    10,
  );
  body.add(
    createToonPart(collarGeo, darkMat, {
      position: [0, 0.395, 0.004],
      outlineColor: pal.outline,
    }),
  );

  // Cabeça proporcional com capuz-folha e dois brotos saltitantes
  const head = new THREE.Group();
  head.name = 'HeadGroup';
  head.position.set(0, 0.515, 0.008);
  const headSculpt = {
    cheekFullness: 0.08,
    jawTaper: 0.12,
    crownLift: 0.04,
  };
  const headGeo = makeSculptedHead(
    'brotim_head_v2',
    0.142,
    0.136,
    0.138,
    headSculpt,
    10,
    8,
  );
  head.add(createToonPart(headGeo, bodyMat, { outlineColor: pal.outline }));

  // Capuz-folha ajustado no topo da cabeça
  const leafCapGeo = makeSculptedLathe(
    'brotim_leafcap_v2',
    [
      [0.148, 0.01],
      [0.152, 0.05],
      [0.135, 0.105],
      [0.082, 0.14],
      [0.008, 0.15],
    ],
    (x, y, z) => [x * 1.02, y, z * 1.02],
    10,
  );
  head.add(
    createToonPart(leafCapGeo, darkMat, {
      position: [0, 0.015, -0.008],
      rotation: [-0.08, 0, 0],
      outlineColor: pal.outline,
      name: 'LeafCap',
    }),
  );

  const face = createDrawnFaceRig(head, {
    archetype: 'sprout_slinger',
    rx: 0.142,
    ry: 0.136,
    rz: 0.138,
    sculptOpts: headSculpt,
  });

  // Dois brotos brincalhões no topo (earL, earR) + broto central (bulbOrBack)
  const sproutStemGeo = makeTaperedTube(
    'brotim_sprout_stem_v2',
    [
      [0, 0, 0],
      [0.025, 0.07, 0.005],
      [0.055, 0.125, 0.015],
    ],
    { radiusStart: 0.014, radiusEnd: 0.009, tubularSegs: 5, radialSegs: 5, outwardNormals: true },
  );
  const sproutLeafGeo = makeSculptedLeaf('brotim_leaf_v2', {
    length: 0.125,
    width: 0.058,
    thickness: 0.016,
    arch: 0.018,
    widthSegs: 6,
    lengthSegs: 4,
  });

  const earL = new THREE.Group();
  earL.position.set(0.032, 0.145, -0.005);
  earL.add(
    createToonPart(sproutStemGeo, darkMat, { outlineColor: pal.outline }),
    createToonPart(sproutLeafGeo, leafMat, {
      position: [0.055, 0.125, 0.015],
      rotation: [0.15, 0.25, -0.95],
      outlineColor: pal.outline,
    }),
  );

  const earR = new THREE.Group();
  earR.position.set(-0.032, 0.145, -0.005);
  earR.add(
    createToonPart(sproutStemGeo, darkMat, {
      scale: [-1, 1, 1],
      outlineColor: pal.outline,
    }),
    createToonPart(sproutLeafGeo, leafMat, {
      position: [-0.055, 0.125, 0.015],
      rotation: [0.15, -0.25, 0.95],
      outlineColor: pal.outline,
    }),
  );

  const bulbOrBack = createToonPart(
    makeTaperedTube(
      'brotim_center_bud_v2',
      [
        [0, 0, 0],
        [0, 0.065, -0.01],
      ],
      { radiusStart: 0.022, radiusEnd: 0.008, midBoost: 0.008, tubularSegs: 4, radialSegs: 6, outwardNormals: true },
    ),
    leafMat,
    {
      position: [0, 0.145, -0.01],
      outlineColor: pal.outline,
    },
  );
  head.add(earL, earR, bulbOrBack);
  body.add(head);

  // Braços esguios + Estilingue de Galho Vivo em Y (`makeTaperedTube`)
  const armGeo = makeTaperedTube(
    'brotim_arm_v2',
    [
      [0, 0, 0],
      [0, -0.11, 0.02],
    ],
    { radiusStart: 0.028, radiusEnd: 0.022, tubularSegs: 4, radialSegs: 6, outwardNormals: true },
  );
  const armR = new THREE.Group();
  armR.position.set(-0.128, 0.36, 0.01);
  armR.add(
    createToonPart(armGeo, bodyMat, {
      rotation: [0.25, 0, -0.32],
      outlineColor: pal.outline,
    }),
  );

  const armL = new THREE.Group();
  armL.position.set(0.128, 0.36, 0.02);
  armL.add(
    createToonPart(armGeo, bodyMat, {
      rotation: [0.75, 0, 0.18],
      outlineColor: pal.outline,
    }),
  );

  const slingGroup = new THREE.Group();
  slingGroup.position.set(0.02, -0.065, 0.115);
  const handleGeo = makeTaperedTube(
    'brotim_sling_handle_v2',
    [
      [0, -0.075, 0],
      [0, 0.035, 0.008],
    ],
    { radiusStart: 0.017, radiusEnd: 0.015, tubularSegs: 5, radialSegs: 6, outwardNormals: true },
  );
  const forkLGeo = makeTaperedTube(
    'brotim_sling_forkL_v2',
    [
      [0, 0.03, 0.008],
      [0.038, 0.085, 0.022],
      [0.06, 0.135, 0.028],
    ],
    { radiusStart: 0.014, radiusEnd: 0.01, tubularSegs: 5, radialSegs: 6, outwardNormals: true },
  );
  const forkRGeo = makeTaperedTube(
    'brotim_sling_forkR_v2',
    [
      [0, 0.03, 0.008],
      [-0.038, 0.085, 0.022],
      [-0.06, 0.135, 0.028],
    ],
    { radiusStart: 0.014, radiusEnd: 0.01, tubularSegs: 5, radialSegs: 6, outwardNormals: true },
  );
  const twigLeafGeo = makeSculptedLeaf('brotim_sling_leaf_v2', {
    length: 0.055,
    width: 0.028,
    thickness: 0.008,
    widthSegs: 4,
    lengthSegs: 3,
  });
  slingGroup.add(
    createToonPart(handleGeo, woodMat, { outlineColor: pal.outline }),
    createToonPart(forkLGeo, woodMat, { outlineColor: pal.outline }),
    createToonPart(forkRGeo, woodMat, { outlineColor: pal.outline }),
    createToonPart(twigLeafGeo, leafMat, {
      position: [0.052, 0.1, 0.022],
      rotation: [0.2, 0.3, -0.7],
      outlineColor: pal.outline,
    }),
    createToonPart(makeBlob(0.032, 0.032, 0.032, 6, 5), seedMat, {
      position: [0, 0.11, 0.035],
      outlineColor: pal.outline,
    }),
  );
  armL.add(slingGroup);
  body.add(armL, armR);

  spawnPoint.set(0.18, 0.38, 0.22);
  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);

  return {
    mesh: body,
    head,
    bulbOrBack,
    weaponArm: armL,
    armL,
    armR,
    earL,
    earR,
    eyeL: face.eyeL,
    eyeR: face.eyeR,
    faintMarks: face.faintMarks,
    faceMesh: face.faceMesh,
    faceMaterials: face.faceMaterials,
    fxRing,
    legs,
  };
}

/**
 * 2. Raizena (`root_matriarch`): mãe matriarca botânica de Cipoalho.
 * Silhueta alta, esguia e régia com vestido esculpido de casca e folhas (`makeSculptedLathe`),
 * rosto sereno, coroa floral dourada em flor e cajado de raiz retorcida.
 */
export function buildRootMatriarch(ctx: ModelBuildContext): ModelBuildOutput {
  const { body, spawnPoint, legs, primaryColor, accentColor } = ctx;
  const isIncap = primaryColor.toLowerCase() === '#64748b';
  const pal = buildPalette(
    isIncap ? primaryColor : '#15803D',
    isIncap ? accentColor : '#064E3B',
    isIncap ? '#cbd5e1' : '#4ADE80',
    isIncap ? '#94a3b8' : '#FACC15',
  );

  const barkMat = toonMat(pal.base, undefined, 0, true);
  const deepMat = toonMat(pal.shadow, undefined, 0, true);
  const leafMat = toonMat(pal.highlight, undefined, 0, true);
  const woodMat = toonMat(isIncap ? '#475569' : '#5C3A21', undefined, 0, true);
  const goldMat = toonMat(pal.glow, isIncap ? undefined : '#F59E0B', isIncap ? 0 : 0.32, true);
  const gemMat = toonMat(
    isIncap ? '#94a3b8' : '#A7F3D0',
    isIncap ? undefined : '#34D399',
    isIncap ? 0 : 0.42,
    true,
  );

  // Raízes-pés delicadas e aterradas em Y = 0
  const rootFootGeo = makeSculptedLathe(
    'raizena_foot_v2',
    [
      [0.008, 0.0],
      [0.056, 0.008],
      [0.048, 0.04],
      [0.036, 0.075],
      [0.008, 0.082],
    ],
    (x, y, z) => [x * 0.92, y, z * 1.28 + 0.015],
    8,
  );
  const footL = createToonPart(rootFootGeo, woodMat, {
    position: [0.085, 0, 0.018],
    rotation: [0, 0.14, 0],
    outlineColor: pal.outline,
  });
  const footR = createToonPart(rootFootGeo, woodMat, {
    position: [-0.085, 0, 0.018],
    rotation: [0, -0.14, 0],
    outlineColor: pal.outline,
  });
  body.add(footL, footR);
  legs.push(footL, footR);

  // Vestido alto e esguio de casca e folhas (silhueta ampulheta botânica)
  const dressGeo = makeSculptedLathe(
    'raizena_dress_v2',
    [
      [0.01, 0.0],
      [0.195, 0.015],
      [0.155, 0.14],
      [0.118, 0.28],
      [0.092, 0.41],
      [0.118, 0.53],
      [0.096, 0.61],
      [0.056, 0.65],
      [0.01, 0.66],
    ],
    (x, y, z) => {
      const angle = Math.atan2(z, x);
      const flute = 1 + 0.045 * Math.cos(angle * 6) * Math.max(0, 1 - y / 0.45);
      return [x * 0.98 * flute, y, z * 0.86 * flute];
    },
    14,
  );
  body.add(
    createToonPart(dressGeo, barkMat, {
      position: [0, 0.03, 0],
      outlineColor: pal.outline,
      name: 'BarkDress',
    }),
  );

  // Faixa de cintura e sobressaia de pétalas folhosas
  const sashGeo = makeSculptedLathe(
    'raizena_sash_v2',
    [
      [0.088, -0.02],
      [0.104, 0.0],
      [0.102, 0.032],
      [0.088, 0.045],
    ],
    (x, y, z) => [x * 1.0, y, z * 0.88],
    10,
  );
  body.add(
    createToonPart(sashGeo, deepMat, {
      position: [0, 0.44, 0],
      outlineColor: pal.outline,
    }),
  );

  const skirtPetalGeo = makeSculptedLeaf('raizena_skirt_petal_v2', {
    length: 0.24,
    width: 0.095,
    thickness: 0.016,
    arch: 0.035,
    cup: 0.012,
    widthSegs: 6,
    lengthSegs: 5,
  });
  const bulbOrBack = new THREE.Group();
  bulbOrBack.name = 'LeafOverskirt';
  const petalAngles = [0.55, 1.45, 2.35, 3.14, -2.35, -1.45, -0.55];
  for (const ang of petalAngles) {
    const petalPivot = new THREE.Group();
    petalPivot.position.set(0, 0.45, 0);
    petalPivot.rotation.set(0, ang, 0);
    petalPivot.add(
      createToonPart(skirtPetalGeo, leafMat, {
        position: [0, -0.02, 0.09],
        rotation: [1.32, 0, 0],
        outlineColor: pal.outline,
      }),
    );
    bulbOrBack.add(petalPivot);
  }
  body.add(bulbOrBack);

  // Gola de pétalas nos ombros
  const collarPetalGeo = makeSculptedLeaf('raizena_collar_petal_v2', {
    length: 0.13,
    width: 0.068,
    thickness: 0.014,
    arch: 0.02,
    widthSegs: 5,
    lengthSegs: 4,
  });
  for (const ang of [0.85, 2.1, -2.1, -0.85]) {
    const colPivot = new THREE.Group();
    colPivot.position.set(0, 0.635, 0);
    colPivot.rotation.set(0, ang, 0);
    colPivot.add(
      createToonPart(collarPetalGeo, leafMat, {
        position: [0, 0, 0.065],
        rotation: [1.15, 0, 0],
        outlineColor: pal.outline,
      }),
    );
    body.add(colPivot);
  }

  // Cabeça serena com cabelo botânico e coroa floral dourada
  const head = new THREE.Group();
  head.name = 'HeadGroup';
  head.position.set(0, 0.775, 0.008);
  const headSculpt = {
    cheekFullness: 0.04,
    jawTaper: 0.18,
    browRidge: 0.04,
    crownLift: 0.06,
  };
  const headGeo = makeSculptedHead(
    'raizena_head_v2',
    0.138,
    0.148,
    0.135,
    headSculpt,
    10,
    8,
  );
  head.add(createToonPart(headGeo, deepMat, { outlineColor: pal.outline }));

  // Cabelo/manto folhoso emoldurando o rosto
  const hairMantleGeo = makeSculptedLathe(
    'raizena_hair_v2',
    [
      [0.01, -0.02],
      [0.146, 0.02],
      [0.15, 0.09],
      [0.115, 0.15],
      [0.01, 0.165],
    ],
    (x, y, z) => [x * 1.02, y, z < 0 ? z * 1.12 : z * 0.85],
    10,
  );
  head.add(
    createToonPart(hairMantleGeo, barkMat, {
      position: [0, 0.005, -0.018],
      outlineColor: pal.outline,
    }),
  );

  const face = createDrawnFaceRig(head, {
    archetype: 'root_matriarch',
    rx: 0.138,
    ry: 0.148,
    rz: 0.135,
    sculptOpts: headSculpt,
  });

  // Galhos-coroa curvos (earL, earR) + Flor Dourada em desabrochar no topo
  const hornGeo = makeTaperedTube(
    'raizena_branch_horn_v2',
    [
      [0, 0, 0],
      [0.045, 0.09, -0.015],
      [0.09, 0.175, 0.01],
    ],
    { radiusStart: 0.024, radiusEnd: 0.008, midBoost: 0.004, tubularSegs: 6, radialSegs: 5, outwardNormals: true },
  );
  const earL = createToonPart(hornGeo, woodMat, {
    position: [0.075, 0.11, -0.005],
    rotation: [0, 0, -0.18],
    outlineColor: pal.outline,
  });
  const earR = createToonPart(hornGeo, woodMat, {
    position: [-0.075, 0.11, -0.005],
    rotation: [0, Math.PI, -0.18],
    outlineColor: pal.outline,
  });

  // Coroa Floral Dourada no centro da fronte
  const crownFlower = new THREE.Group();
  crownFlower.name = 'FloralCrown';
  crownFlower.position.set(0, 0.16, 0.055);
  crownFlower.rotation.set(-0.22, 0, 0);
  const crownPetalGeo = makeSculptedLeaf('raizena_crown_petal_v2', {
    length: 0.075,
    width: 0.036,
    thickness: 0.01,
    arch: 0.015,
    widthSegs: 4,
    lengthSegs: 3,
  });
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Group();
    p.rotation.set(0, 0, (i / 5) * Math.PI * 2);
    p.add(
      createToonPart(crownPetalGeo, goldMat, {
        position: [0, 0.012, 0],
        rotation: [0.32, 0, 0],
        outlineColor: pal.outline,
      }),
    );
    crownFlower.add(p);
  }
  crownFlower.add(
    createToonPart(makeBlob(0.024, 0.024, 0.02, 6, 5), gemMat, {
      position: [0, 0, 0.012],
      outlineColor: pal.outline,
    }),
  );

  head.add(earL, earR, crownFlower);
  body.add(head);

  // Braços graciosos + Cajado de Raiz Retorcida (weaponArm = armR)
  const armGeo = makeTaperedTube(
    'raizena_arm_v2',
    [
      [0, 0, 0],
      [0, -0.13, 0.025],
      [0, -0.24, 0.05],
    ],
    { radiusStart: 0.034, radiusEnd: 0.024, tubularSegs: 5, radialSegs: 6, outwardNormals: true },
  );
  const armL = new THREE.Group();
  armL.position.set(0.142, 0.6, 0.01);
  armL.add(
    createToonPart(armGeo, barkMat, {
      rotation: [0.22, 0, 0.24],
      outlineColor: pal.outline,
    }),
  );

  const armR = new THREE.Group();
  armR.position.set(-0.142, 0.6, 0.015);
  armR.add(
    createToonPart(armGeo, barkMat, {
      rotation: [0.65, 0, -0.2],
      outlineColor: pal.outline,
    }),
  );

  // Cajado de Raiz Retorcida com topo floral luminoso
  const staffGroup = new THREE.Group();
  staffGroup.name = 'RootStaff';
  staffGroup.position.set(-0.045, -0.21, 0.1);
  staffGroup.rotation.set(0.45, 0, -0.12);
  const staffShaftGeo = makeTaperedTube(
    'raizena_staff_shaft_v2',
    [
      [0, -0.36, 0],
      [0.016, -0.14, 0.014],
      [-0.018, 0.08, -0.014],
      [0.016, 0.28, 0.012],
      [0, 0.44, 0.02],
    ],
    { radiusStart: 0.016, radiusEnd: 0.024, tubularSegs: 10, radialSegs: 6, outwardNormals: true },
  );
  const staffCurlGeo = makeTaperedTube(
    'raizena_staff_curl_v2',
    [
      [0, 0.42, 0.02],
      [0.04, 0.49, 0.035],
      [0.01, 0.56, 0.025],
      [-0.028, 0.52, 0.02],
    ],
    { radiusStart: 0.02, radiusEnd: 0.008, tubularSegs: 7, radialSegs: 5, outwardNormals: true },
  );
  staffGroup.add(
    createToonPart(staffShaftGeo, woodMat, { outlineColor: pal.outline }),
    createToonPart(staffCurlGeo, woodMat, { outlineColor: pal.outline }),
    createToonPart(makeBlob(0.036, 0.046, 0.036, 6, 5), gemMat, {
      position: [0, 0.51, 0.025],
      outlineColor: pal.outline,
    }),
    createToonPart(
      makeSculptedLeaf('raizena_staff_leaf_v2', {
        length: 0.085,
        width: 0.038,
        thickness: 0.01,
        widthSegs: 4,
        lengthSegs: 3,
      }),
      goldMat,
      {
        position: [0.02, 0.45, 0.025],
        rotation: [0.2, 0.4, -0.6],
        outlineColor: pal.outline,
      },
    ),
  );
  armR.add(staffGroup);
  body.add(armL, armR);

  spawnPoint.set(-0.22, 0.55, 0.3);
  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);

  return {
    mesh: body,
    head,
    bulbOrBack,
    weaponArm: armR,
    armL,
    armR,
    earL,
    earR,
    eyeL: face.eyeL,
    eyeR: face.eyeR,
    faintMarks: face.faintMarks,
    faceMesh: face.faceMesh,
    faceMaterials: face.faceMaterials,
    fxRing,
    legs,
  };
}

/**
 * 3. Fagulha (`ember_polearm`): irmã marcial ágil de Lamparim.
 * Heroína marcial esguia e atlética com túnica afunilada, rabo-de-cavalo alto castanho-escuro,
 * visor de campo roxo e dourado, e alabarda/nagimaki flamejante.
 */
export function buildEmberPolearm(ctx: ModelBuildContext): ModelBuildOutput {
  const { body, spawnPoint, legs, primaryColor, accentColor } = ctx;
  const isIncap = primaryColor.toLowerCase() === '#64748b';
  const pal = buildPalette(
    isIncap ? primaryColor : '#FB7185',
    isIncap ? accentColor : '#9F1239',
    isIncap ? '#cbd5e1' : '#FFE4E6',
    isIncap ? '#94a3b8' : '#FDE047',
  );

  const tunicMat = toonMat(pal.base, undefined, 0, true);
  const crimsonMat = toonMat(pal.shadow, undefined, 0, true);
  const skinMat = toonMat(isIncap ? '#cbd5e1' : '#F5D0B5', undefined, 0, true);
  const hairMat = toonMat(isIncap ? '#334155' : '#3E2723', undefined, 0, true);
  const visorFrameMat = toonMat(isIncap ? '#475569' : '#6D28D9', undefined, 0, true);
  const goldMat = toonMat(pal.glow, isIncap ? undefined : '#E8A317', isIncap ? 0 : 0.3, true);
  const bladeMat = toonMat(pal.glow, isIncap ? undefined : '#FB923C', isIncap ? 0 : 0.45, true);
  const bootMat = toonMat(isIncap ? '#334155' : '#3B1928', undefined, 0, true);

  // Pernas atléticas com botas altas em Y = 0
  const thighGeo = makeTaperedTube(
    'fagulha_thigh_v2',
    [
      [0, 0, 0],
      [0, -0.14, 0],
    ],
    { radiusStart: 0.036, radiusEnd: 0.03, tubularSegs: 4, radialSegs: 7, outwardNormals: true },
  );
  const bootGeo = makeSculptedLathe(
    'fagulha_boot_v2',
    [
      [0.008, 0.0],
      [0.044, 0.006],
      [0.04, 0.048],
      [0.032, 0.14],
      [0.036, 0.165],
      [0.008, 0.17],
    ],
    (x, y, z) => [x * 0.88, y, z * 1.2 + 0.014],
    8,
  );

  for (const [idx, sx] of [1, -1].entries()) {
    const legPivot = new THREE.Group();
    legPivot.name = `leg_${idx + 1}`;
    legPivot.position.set(sx * 0.068, 0.27, 0.006);
    legPivot.add(
      createToonPart(thighGeo, bootMat, { outlineColor: pal.outline }),
      createToonPart(bootGeo, bootMat, {
        position: [0, -0.27, 0.008],
        rotation: [0, sx * 0.1, 0],
        outlineColor: pal.outline,
      }),
    );
    body.add(legPivot);
    legs.push(legPivot);
  }

  // Túnica marcial esguia e afunilada na cintura
  const tunicGeo = makeSculptedLathe(
    'fagulha_tunic_v2',
    [
      [0.008, 0.0],
      [0.142, 0.012],
      [0.112, 0.09],
      [0.084, 0.17],
      [0.098, 0.28],
      [0.106, 0.34],
      [0.062, 0.37],
      [0.008, 0.375],
    ],
    (x, y, z) => [x * 0.96, y, z * 0.78],
    10,
  );
  body.add(
    createToonPart(tunicGeo, tunicMat, {
      position: [0, 0.19, 0],
      outlineColor: pal.outline,
    }),
  );

  // Faixa marcial carmesim na cintura + fivela dourada
  const sashGeo = makeSculptedLathe(
    'fagulha_sash_v2',
    [
      [0.082, -0.02],
      [0.098, -0.01],
      [0.098, 0.018],
      [0.082, 0.026],
    ],
    (x, y, z) => [x * 0.98, y, z * 0.8],
    10,
  );
  body.add(
    createToonPart(sashGeo, crimsonMat, {
      position: [0, 0.365, 0],
      outlineColor: pal.outline,
    }),
    createToonPart(makeBlob(0.02, 0.02, 0.012, 5, 4), goldMat, {
      position: [0, 0.365, 0.08],
      outlineColor: pal.outline,
    }),
  );

  // Cabeça atlética + rabo-de-cavalo alto castanho-escuro + visor roxo e dourado
  const head = new THREE.Group();
  head.name = 'HeadGroup';
  head.position.set(0, 0.65, 0.008);
  const headSculpt = {
    cheekFullness: 0.04,
    jawTaper: 0.16,
    crownLift: 0.04,
  };
  const headGeo = makeSculptedHead(
    'fagulha_head_v2',
    0.132,
    0.138,
    0.132,
    headSculpt,
    10,
    8,
  );
  head.add(createToonPart(headGeo, skinMat, { outlineColor: pal.outline }));

  // Cabelo castanho-escuro (#3E2723) ajustado ao crânio
  const hairCapGeo = makeSculptedLathe(
    'fagulha_haircap_v2',
    [
      [0.008, 0.01],
      [0.14, 0.035],
      [0.144, 0.095],
      [0.105, 0.142],
      [0.008, 0.155],
    ],
    (x, y, z) => [x * 1.01, y, z < 0 ? z * 1.06 : z * 0.92],
    10,
  );
  head.add(
    createToonPart(hairCapGeo, hairMat, {
      position: [0, 0.008, -0.012],
      outlineColor: pal.outline,
    }),
  );

  const face = createDrawnFaceRig(head, {
    archetype: 'ember_polearm',
    rx: 0.132,
    ry: 0.138,
    rz: 0.132,
    sculptOpts: headSculpt,
  });

  // Visor de campo roxo e dourado (na testa/sobre os olhos sem tampar o olhar)
  const visorGroup = new THREE.Group();
  visorGroup.name = 'FieldVisor';
  visorGroup.position.set(0, 0.052, 0.01);
  const visorFrameGeo = getCachedGeometry('fagulha_visor_frame_v2', () => {
    return new THREE.CylinderGeometry(0.14, 0.142, 0.036, 12, 1, true, -Math.PI * 0.38, Math.PI * 0.76);
  });
  const visorTrimGeo = getCachedGeometry('fagulha_visor_trim_v2', () => {
    return new THREE.CylinderGeometry(0.143, 0.143, 0.01, 12, 1, true, -Math.PI * 0.34, Math.PI * 0.68);
  });
  visorGroup.add(
    createToonPart(visorFrameGeo, visorFrameMat, {
      rotation: [0.12, 0, 0],
      outlineColor: pal.outline,
    }),
    createToonPart(visorTrimGeo, goldMat, {
      position: [0, -0.012, 0.003],
      rotation: [0.12, 0, 0],
      outline: false,
    }),
  );
  head.add(visorGroup);

  // Rabo-de-cavalo alto castanho-escuro e dinâmico (`bulbOrBack` + `accessory`)
  const ponytailGeo = makeTaperedTube(
    'fagulha_ponytail_v2',
    [
      [0, 0.125, -0.105],
      [0, 0.195, -0.185],
      [0, 0.05, -0.265],
      [0, -0.13, -0.23],
    ],
    { radiusStart: 0.032, radiusEnd: 0.012, midBoost: 0.014, tubularSegs: 8, radialSegs: 6, outwardNormals: true },
  );
  const bulbOrBack = createToonPart(ponytailGeo, hairMat, {
    outlineColor: pal.outline,
  });
  const tieBand = createToonPart(
    makeBlob(0.036, 0.036, 0.036, 6, 5),
    crimsonMat,
    { position: [0, 0.13, -0.115], outlineColor: pal.outline },
  );
  head.add(bulbOrBack, tieBand);
  body.add(head);

  // Braços esguios + Alabarda Nagimaki Flamejante (`weaponArm = armR`)
  const armGeo = makeTaperedTube(
    'fagulha_arm_v2',
    [
      [0, 0, 0],
      [0, -0.12, 0.02],
      [0, -0.22, 0.04],
    ],
    { radiusStart: 0.028, radiusEnd: 0.021, tubularSegs: 4, radialSegs: 6, outwardNormals: true },
  );
  const armL = new THREE.Group();
  armL.position.set(0.126, 0.505, 0.01);
  armL.add(
    createToonPart(armGeo, tunicMat, {
      rotation: [0.35, 0, 0.2],
      outlineColor: pal.outline,
    }),
  );

  const armR = new THREE.Group();
  armR.position.set(-0.126, 0.505, 0.02);
  armR.add(
    createToonPart(armGeo, tunicMat, {
      rotation: [0.68, 0, -0.18],
      outlineColor: pal.outline,
    }),
  );

  // Nagimaki / Alabarda Flamejante esguia
  const polearmGroup = new THREE.Group();
  polearmGroup.name = 'EmberPolearm';
  polearmGroup.position.set(-0.025, -0.19, 0.1);
  polearmGroup.rotation.set(0.55, 0, -0.14);
  const shaftGeo = makeTaperedTube(
    'fagulha_polearm_shaft_v2',
    [
      [0, -0.32, 0],
      [0, 0.42, 0],
    ],
    { radiusStart: 0.014, radiusEnd: 0.015, tubularSegs: 6, radialSegs: 6, outwardNormals: true },
  );
  const guardRingGeo = getCachedGeometry('fagulha_polearm_guard_v2', () => {
    return new THREE.CylinderGeometry(0.028, 0.024, 0.018, 8);
  });
  const bladeGeo = createNagimakiBladeGeo('fagulha_nagimaki_blade_v2');
  polearmGroup.add(
    createToonPart(shaftGeo, crimsonMat, { outlineColor: pal.outline }),
    createToonPart(guardRingGeo, goldMat, {
      position: [0, 0.415, 0],
      outlineColor: pal.outline,
    }),
    createToonPart(bladeGeo, bladeMat, {
      position: [0, 0.42, -0.005],
      rotation: [0, Math.PI / 2, 0],
      outlineColor: pal.outline,
    }),
  );
  armR.add(polearmGroup);
  body.add(armL, armR);

  spawnPoint.set(-0.18, 0.48, 0.28);
  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);

  return {
    mesh: body,
    head,
    bulbOrBack,
    weaponArm: armR,
    armL,
    armR,
    eyeL: face.eyeL,
    eyeR: face.eyeR,
    faintMarks: face.faintMarks,
    accessory: tieBand,
    faceMesh: face.faceMesh,
    faceMaterials: face.faceMaterials,
    fxRing,
    legs,
  };
}
