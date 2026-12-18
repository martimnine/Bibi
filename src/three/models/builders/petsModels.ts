import * as THREE from 'three';
import { makeTaperedTube } from '../anatomyParts';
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

function createEarTriangleGeo(
  cacheKey: string,
  width: number,
  height: number,
  depth: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.5, 0);
  shape.lineTo(-width * 0.26, height * 0.56);
  shape.lineTo(0, height);
  shape.lineTo(width * 0.26, height * 0.56);
  shape.lineTo(width * 0.5, 0);
  shape.closePath();
  return makeExtrudedShape(cacheKey, shape, depth, 0.003, 1);
}

function createBoxSnoutGeo(
  cacheKey: string,
  width: number,
  height: number,
  depth: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const hw = width * 0.5;
  const hh = height * 0.5;
  const c = Math.min(hw, hh) * 0.28;
  shape.moveTo(-hw + c, -hh);
  shape.lineTo(hw - c, -hh);
  shape.lineTo(hw, -hh + c);
  shape.lineTo(hw, hh - c);
  shape.lineTo(hw - c, hh);
  shape.lineTo(-hw + c, hh);
  shape.lineTo(-hw, hh - c);
  shape.lineTo(-hw, -hh + c);
  shape.closePath();
  return makeExtrudedShape(cacheKey, shape, depth, 0.004, 1);
}

function createBeardWedgeGeo(cacheKey: string): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.068, 0.03);
  shape.lineTo(0.068, 0.03);
  shape.lineTo(0.056, -0.042);
  shape.lineTo(0.022, -0.072);
  shape.lineTo(0, -0.082);
  shape.lineTo(-0.022, -0.072);
  shape.lineTo(-0.056, -0.042);
  shape.closePath();
  return makeExtrudedShape(cacheKey, shape, 0.068, 0.004, 1);
}

function createBrowWedgeGeo(cacheKey: string): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.034, -0.008);
  shape.lineTo(0.03, -0.012);
  shape.lineTo(0.038, 0.014);
  shape.lineTo(-0.024, 0.016);
  shape.closePath();
  return makeExtrudedShape(cacheKey, shape, 0.024, 0.003, 1);
}

function createDiamondTagGeo(): THREE.BufferGeometry {
  return getCachedGeometry('kiba_diamond_tag_v2', () => {
    const g = new THREE.OctahedronGeometry(0.032, 0);
    g.scale(0.85, 1.22, 0.42);
    return g;
  });
}

/**
 * 1. Bruce (`frajola_shadow`) — Gato Frajola (Sombra Ágil).
 * Silhueta felina esguia e atlética com pelagem preta carvão (#23202A),
 * focinho esculpido, babador e quatro patas brancas (#F7F5F0), orelhas pontudas
 * com planos cinza-ardósia (#4B5563) e interior rosa suave (#F4A6B8),
 * olhos âmbar dourado (#D99B16) e cauda curva em S erguida.
 */
export function buildFrajolaShadow(ctx: ModelBuildContext): ModelBuildOutput {
  const { body, spawnPoint, legs, primaryColor, accentColor } = ctx;
  const isIncap = primaryColor.toLowerCase() === '#64748b';

  const pal = buildPalette(
    isIncap ? primaryColor : '#23202A',
    isIncap ? accentColor : '#4B5563',
    isIncap ? '#e2e8f0' : '#F7F5F0',
    isIncap ? '#94a3b8' : '#D99B16',
  );

  const coatMat = toonMat(pal.base, undefined, 0, true);
  const slateMat = toonMat(pal.shadow, undefined, 0, true);
  const whiteMat = toonMat(pal.highlight, undefined, 0, true);
  const pinkMat = toonMat(isIncap ? '#94a3b8' : '#F4A6B8', undefined, 0, true);
  const amberMat = toonMat(
    pal.glow,
    isIncap ? undefined : '#D99B16',
    isIncap ? 0 : 0.35,
    true,
  );

  // Torso felino esguio e contornado (peito atlético, cintura fina, quadril ágil)
  const torsoGeo = makeSculptedLathe(
    'bruce_torso_v2',
    [
      [0.008, 0.0],
      [0.068, 0.03],
      [0.088, 0.11],
      [0.072, 0.23],
      [0.095, 0.35],
      [0.082, 0.43],
      [0.048, 0.47],
      [0.008, 0.48],
    ],
    (x, y, z) => [x * 0.8, y, z * 1.06],
    10,
  );
  const torso = createToonPart(torsoGeo, coatMat, {
    position: [0, 0.29, -0.22],
    rotation: [Math.PI * 0.47, 0, 0],
    outlineColor: pal.outline,
    name: 'Torso',
  });
  body.add(torso);

  // Pescoço elegante conectando torso à cabeça
  const neckGeo = makeTaperedTube(
    'bruce_neck_v2',
    [
      [0, 0, 0],
      [0, 0.09, 0.03],
    ],
    { radiusStart: 0.062, radiusEnd: 0.052, tubularSegs: 4, radialSegs: 7, outwardNormals: true },
  );
  body.add(
    createToonPart(neckGeo, coatMat, {
      position: [0, 0.32, 0.16],
      outlineColor: pal.outline,
    }),
  );

  // Babador branco esculpido e ajustado ao peito (#F7F5F0)
  const bibGeo = makeSculptedLathe(
    'bruce_bib_v2',
    [
      [0.006, 0.0],
      [0.055, 0.02],
      [0.076, 0.08],
      [0.064, 0.14],
      [0.038, 0.17],
      [0.006, 0.18],
    ],
    (x, y, z) => [x * 0.88, y, z * 0.45],
    8,
  );
  const bib = createToonPart(bibGeo, whiteMat, {
    position: [0, 0.21, 0.205],
    rotation: [0.34, 0, 0],
    outlineColor: pal.outline,
    name: 'ChestBib',
  });
  body.add(bib);

  // Faixa dorsal cinza-ardósia sutil acompanhando a coluna
  const backStripeGeo = makeTaperedTube(
    'bruce_back_stripe_v2',
    [
      [0, 0.345, -0.15],
      [0, 0.352, 0.0],
      [0, 0.36, 0.13],
    ],
    { radiusStart: 0.034, radiusEnd: 0.044, midBoost: 0.006, tubularSegs: 5, radialSegs: 6, outwardNormals: true },
  );
  body.add(
    createToonPart(backStripeGeo, slateMat, {
      scale: [1.3, 0.4, 1.0],
      position: [0, 0.21, 0],
      outline: false,
    }),
  );

  // 4 patas esguias com meias brancas apoiadas em Y = 0 (ordem: FL, FR, BL, BR)
  const foreLegGeo = makeTaperedTube(
    'bruce_foreleg_v2',
    [
      [0, 0, 0],
      [0, -0.12, 0.005],
      [0, -0.23, 0.01],
    ],
    { radiusStart: 0.032, radiusEnd: 0.022, tubularSegs: 4, radialSegs: 6, outwardNormals: true },
  );
  const hindLegGeo = makeTaperedTube(
    'bruce_hindleg_v2',
    [
      [0, 0, 0],
      [0, -0.11, -0.025],
      [0, -0.23, 0.008],
    ],
    { radiusStart: 0.038, radiusEnd: 0.022, midBoost: 0.004, tubularSegs: 4, radialSegs: 6, outwardNormals: true },
  );
  const pawGeo = makeSculptedLathe(
    'bruce_paw_v2',
    [
      [0.006, 0.0],
      [0.028, 0.004],
      [0.026, 0.026],
      [0.021, 0.046],
      [0.006, 0.05],
    ],
    (x, y, z) => [x * 0.9, y, z * 1.25 + 0.006],
    6,
  );

  const legSpecs: { name: string; pos: [number, number, number]; hind: boolean }[] = [
    { name: 'leg_FL', pos: [0.064, 0.255, 0.145], hind: false },
    { name: 'leg_FR', pos: [-0.064, 0.255, 0.145], hind: false },
    { name: 'leg_BL', pos: [0.068, 0.255, -0.145], hind: true },
    { name: 'leg_BR', pos: [-0.068, 0.255, -0.145], hind: true },
  ];

  for (const spec of legSpecs) {
    const legPivot = new THREE.Group();
    legPivot.name = spec.name;
    legPivot.position.set(...spec.pos);

    const upper = createToonPart(spec.hind ? hindLegGeo : foreLegGeo, coatMat, {
      outlineColor: pal.outline,
    });
    const paw = createToonPart(pawGeo, whiteMat, {
      position: [0, -0.255, 0.014],
      outlineColor: pal.outline,
    });
    legPivot.add(upper, paw);
    body.add(legPivot);
    legs.push(legPivot);
  }

  // Cauda esguia curva em S erguida em 3 segmentos articulados
  const tailSegments: THREE.Object3D[] = [];
  const tailBase = new THREE.Group();
  tailBase.name = 'tail_0';
  tailBase.position.set(0, 0.305, -0.215);
  tailBase.add(
    createToonPart(
      makeTaperedTube(
        'bruce_tail_seg0_v2',
        [
          [0, 0, 0],
          [0, 0.055, -0.075],
          [0, 0.15, -0.1],
        ],
        { radiusStart: 0.024, radiusEnd: 0.02, tubularSegs: 6, radialSegs: 6, outwardNormals: true },
      ),
      coatMat,
      { outlineColor: pal.outline },
    ),
  );
  body.add(tailBase);
  tailSegments.push(tailBase);

  const tailMid = new THREE.Group();
  tailMid.name = 'tail_1';
  tailMid.position.set(0, 0.15, -0.1);
  tailMid.add(
    createToonPart(
      makeTaperedTube(
        'bruce_tail_seg1_v2',
        [
          [0, 0, 0],
          [0, 0.11, -0.01],
          [0, 0.21, 0.04],
        ],
        { radiusStart: 0.02, radiusEnd: 0.016, tubularSegs: 6, radialSegs: 6, outwardNormals: true },
      ),
      coatMat,
      { outlineColor: pal.outline },
    ),
  );
  tailBase.add(tailMid);
  tailSegments.push(tailMid);

  const tailTip = new THREE.Group();
  tailTip.name = 'tail_2';
  tailTip.position.set(0, 0.21, 0.04);
  tailTip.add(
    createToonPart(
      makeTaperedTube(
        'bruce_tail_seg2_v2',
        [
          [0, 0, 0],
          [0, 0.05, 0.055],
          [0, 0.025, 0.105],
        ],
        { radiusStart: 0.016, radiusEnd: 0.011, tubularSegs: 5, radialSegs: 6, outwardNormals: true },
      ),
      whiteMat,
      { outlineColor: pal.outline },
    ),
  );
  tailMid.add(tailTip);
  tailSegments.push(tailTip);

  // Cabeça felina esculpida e proporcional
  const head = new THREE.Group();
  head.name = 'Head';
  head.position.set(0, 0.455, 0.21);
  body.add(head);

  const headSculptOpts = {
    cheekFullness: 0.12,
    snoutPull: 0.18,
    jawTaper: 0.28,
    crownLift: 0.06,
  };
  const headGeo = makeSculptedHead('bruce_head_v2', 0.125, 0.112, 0.122, headSculptOpts, 10, 8);
  head.add(
    createToonPart(headGeo, coatMat, {
      outlineColor: pal.outline,
    }),
  );

  // Focinho frajola esculpido e refinado (#F7F5F0)
  const muzzleGeo = createBoxSnoutGeo('bruce_muzzle_v2', 0.095, 0.046, 0.052);
  head.add(
    createToonPart(muzzleGeo, whiteMat, {
      position: [0, -0.044, 0.088],
      outlineColor: pal.outline,
    }),
  );
  const noseBridgeGeo = makeTaperedTube(
    'bruce_nose_bridge_v2',
    [
      [0, -0.024, 0.125],
      [0, 0.024, 0.118],
    ],
    { radiusStart: 0.022, radiusEnd: 0.008, tubularSegs: 4, radialSegs: 6, outwardNormals: true },
  );
  head.add(
    createToonPart(noseBridgeGeo, whiteMat, {
      scale: [1.1, 1.0, 0.55],
      outline: false,
    }),
  );
  const noseGeo = makeBlob(0.015, 0.011, 0.012, 6, 5);
  head.add(
    createToonPart(noseGeo, pinkMat, {
      position: [0, -0.016, 0.14],
      outline: false,
    }),
  );

  // Orelhas triangulares pontudas com plano cinza-ardósia e interior rosa suave
  const earOuterGeo = createEarTriangleGeo('bruce_ear_outer_v2', 0.082, 0.125, 0.024);
  const earInnerGeo = createEarTriangleGeo('bruce_ear_inner_v2', 0.048, 0.084, 0.01);
  const earPlaneGeo = createEarTriangleGeo('bruce_ear_plane_v2', 0.036, 0.096, 0.012);

  const earL = new THREE.Group();
  earL.name = 'ear_L';
  earL.position.set(0.068, 0.086, -0.008);
  earL.rotation.set(0.08, 0.16, -0.26);
  earL.add(
    createToonPart(earOuterGeo, coatMat, {
      position: [0, 0, -0.012],
      outlineColor: pal.outline,
    }),
    createToonPart(earInnerGeo, pinkMat, {
      position: [0, 0.014, 0.009],
      outline: false,
    }),
    createToonPart(earPlaneGeo, slateMat, {
      position: [0.014, 0.01, -0.018],
      outline: false,
    }),
  );

  const earR = new THREE.Group();
  earR.name = 'ear_R';
  earR.position.set(-0.068, 0.086, -0.008);
  earR.rotation.set(0.08, -0.16, 0.26);
  earR.add(
    createToonPart(earOuterGeo, coatMat, {
      position: [0, 0, -0.012],
      outlineColor: pal.outline,
    }),
    createToonPart(earInnerGeo, pinkMat, {
      position: [0, 0.014, 0.009],
      outline: false,
    }),
    createToonPart(earPlaneGeo, slateMat, {
      position: [-0.014, 0.01, -0.018],
      outline: false,
    }),
  );
  head.add(earL, earR);

  // Rosto desenhado com olhos âmbar dourado (#D99B16)
  const faceRig = createDrawnFaceRig(head, {
    archetype: 'frajola_shadow' as never,
    rx: 0.125,
    ry: 0.112,
    rz: 0.122,
    sculptOpts: headSculptOpts,
    offsetY: 0.014,
    offsetZ: 0.01,
    pad: 1.04,
  });

  const irisGemGeo = makeBlob(0.015, 0.015, 0.01, 6, 5);
  const eyeGemL = createToonPart(irisGemGeo, amberMat, {
    position: [0, 0, 0],
    outline: false,
  });
  eyeGemL.visible = false;
  faceRig.eyeL.add(eyeGemL);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);

  spawnPoint.set(0, 0.34, 0.4);

  return {
    mesh: body,
    head,
    earL,
    earR,
    weaponArm: legs[1],
    legs,
    tailSegments,
    eyeL: faceRig.eyeL,
    eyeR: faceRig.eyeR,
    faintMarks: faceRig.faintMarks,
    faceMesh: faceRig.faceMesh,
    faceMaterials: faceRig.faceMaterials,
    fxRing,
  };
}

/**
 * 2. Kiba (`schnauzer_sentinel`) — Schnauzer Standard (Sentinela Leal).
 * Silhueta atlética e quadrada de Schnauzer com pelagem sal-e-pimenta (#8B929A),
 * orelhas dobradas e manto dorsal em grafite escuro (#373B42),
 * focinho retangular, barba esculpida e peito em creme (#E8DEC8), sobrancelhas e
 * patas inferiores em caramelo (#C48F56), coleira verde-folha (#2E7D32) com
 * pingente losango amarelo (#FACC15) e língua rosa (#F4A6B8).
 */
export function buildSchnauzerSentinel(ctx: ModelBuildContext): ModelBuildOutput {
  const { body, spawnPoint, legs, primaryColor, accentColor } = ctx;
  const isIncap = primaryColor.toLowerCase() === '#64748b';

  const pal = buildPalette(
    isIncap ? primaryColor : '#8B929A',
    isIncap ? accentColor : '#373B42',
    isIncap ? '#cbd5e1' : '#E8DEC8',
    isIncap ? '#94a3b8' : '#FACC15',
  );

  const coatMat = toonMat(pal.base, undefined, 0, true);
  const graphiteMat = toonMat(pal.shadow, undefined, 0, true);
  const creamMat = toonMat(pal.highlight, undefined, 0, true);
  const caramelMat = toonMat(isIncap ? '#94a3b8' : '#C48F56', undefined, 0, true);
  const collarMat = toonMat(isIncap ? '#475569' : '#2E7D32', undefined, 0, true);
  const gemMat = toonMat(
    pal.glow,
    isIncap ? undefined : '#FACC15',
    isIncap ? 0 : 0.42,
    true,
  );
  const pinkMat = toonMat(isIncap ? '#94a3b8' : '#F4A6B8', undefined, 0, true);

  // Torso atlético de Schnauzer (peito firme, flancos enxutos)
  const torsoGeo = makeSculptedLathe(
    'kiba_torso_v2',
    [
      [0.01, 0.0],
      [0.095, 0.03],
      [0.118, 0.12],
      [0.106, 0.25],
      [0.126, 0.37],
      [0.096, 0.44],
      [0.01, 0.46],
    ],
    (x, y, z) => [x * 0.86, y, z * 1.04],
    10,
  );
  const torso = createToonPart(torsoGeo, coatMat, {
    position: [0, 0.295, -0.21],
    rotation: [Math.PI * 0.48, 0, 0],
    outlineColor: pal.outline,
    name: 'Torso',
  });
  body.add(torso);

  // Manto dorsal grafite escuro ajustado ao dorso (#373B42)
  const saddleGeo = makeSculptedLathe(
    'kiba_saddle_v2',
    [
      [0.008, 0.0],
      [0.088, 0.03],
      [0.102, 0.14],
      [0.09, 0.25],
      [0.008, 0.28],
    ],
    (x, y, z) => [x * 0.92, y, z * 0.55],
    8,
  );
  body.add(
    createToonPart(saddleGeo, graphiteMat, {
      position: [0, 0.37, -0.14],
      rotation: [Math.PI * 0.48, 0, 0],
      outlineColor: pal.outline,
      name: 'BackSaddle',
    }),
  );

  // Peitoral creme esculpido (#E8DEC8)
  const chestGeo = makeSculptedLathe(
    'kiba_chest_v2',
    [
      [0.008, 0.0],
      [0.068, 0.03],
      [0.084, 0.09],
      [0.062, 0.15],
      [0.008, 0.17],
    ],
    (x, y, z) => [x * 0.88, y, z * 0.48],
    8,
  );
  body.add(
    createToonPart(chestGeo, creamMat, {
      position: [0, 0.23, 0.2],
      rotation: [0.24, 0, 0],
      outlineColor: pal.outline,
      name: 'ChestRuff',
    }),
  );

  // Coleira verde-folha (#2E7D32) + pingente losango amarelo (#FACC15)
  const collarGroup = new THREE.Group();
  collarGroup.name = 'CollarAccessory';
  collarGroup.position.set(0, 0.37, 0.18);
  collarGroup.rotation.set(0.45, 0, 0);

  const collarRingGeo = getCachedGeometry('kiba_collar_ring_v2', () => {
    return new THREE.TorusGeometry(0.096, 0.018, 6, 12);
  });
  const collarRing = createToonPart(collarRingGeo, collarMat, {
    rotation: [Math.PI * 0.5, 0, 0],
    outlineColor: pal.outline,
  });
  const tagGeo = createDiamondTagGeo();
  const tagMesh = createToonPart(tagGeo, gemMat, {
    position: [0, -0.038, 0.106],
    rotation: [-0.25, 0, 0],
    outlineColor: pal.outline,
    name: 'CollarGemTag',
  });
  collarGroup.add(collarRing, tagMesh);
  body.add(collarGroup);

  // 4 patas limpas e firmes com extremidades caramelo (#C48F56) apoiadas em Y = 0
  const upperLegGeo = makeTaperedTube(
    'kiba_upper_leg_v2',
    [
      [0, 0, 0],
      [0, -0.14, 0],
    ],
    { radiusStart: 0.036, radiusEnd: 0.03, tubularSegs: 4, radialSegs: 7, outwardNormals: true },
  );
  const lowerPawGeo = makeSculptedLathe(
    'kiba_paw_v2',
    [
      [0.008, 0.0],
      [0.035, 0.006],
      [0.034, 0.042],
      [0.031, 0.085],
      [0.008, 0.09],
    ],
    (x, y, z) => [x * 0.94, y, z * 1.15 + 0.006],
    7,
  );

  const legSpecs: { name: string; pos: [number, number, number] }[] = [
    { name: 'leg_FL', pos: [0.078, 0.235, 0.145] },
    { name: 'leg_FR', pos: [-0.078, 0.235, 0.145] },
    { name: 'leg_BL', pos: [0.078, 0.235, -0.145] },
    { name: 'leg_BR', pos: [-0.078, 0.235, -0.145] },
  ];

  for (const spec of legSpecs) {
    const legPivot = new THREE.Group();
    legPivot.name = spec.name;
    legPivot.position.set(...spec.pos);

    const upper = createToonPart(upperLegGeo, coatMat, {
      outlineColor: pal.outline,
    });
    const paw = createToonPart(lowerPawGeo, caramelMat, {
      position: [0, -0.235, 0.006],
      outlineColor: pal.outline,
    });
    legPivot.add(upper, paw);
    body.add(legPivot);
    legs.push(legPivot);
  }

  // Cauda curta e alerta erguida
  const tailSegments: THREE.Object3D[] = [];
  const tailSeg = new THREE.Group();
  tailSeg.name = 'tail_0';
  tailSeg.position.set(0, 0.34, -0.2);
  tailSeg.add(
    createToonPart(
      makeTaperedTube(
        'kiba_tail_v2',
        [
          [0, 0, 0],
          [0, 0.068, -0.032],
          [0, 0.125, -0.02],
        ],
        { radiusStart: 0.028, radiusEnd: 0.017, tubularSegs: 5, radialSegs: 6, outwardNormals: true },
      ),
      graphiteMat,
      { outlineColor: pal.outline },
    ),
  );
  body.add(tailSeg);
  tailSegments.push(tailSeg);

  // Cabeça terrier de Schnauzer com focinho retangular, barba creme e sobrancelhas caramelo
  const head = new THREE.Group();
  head.name = 'Head';
  head.position.set(0, 0.485, 0.205);
  body.add(head);

  const headSculptOpts = {
    cheekFullness: 0.05,
    snoutPull: 0.32,
    jawTaper: 0.04,
    browRidge: 0.18,
    crownLift: 0.05,
  };
  const headGeo = makeSculptedHead('kiba_head_v2', 0.122, 0.12, 0.138, headSculptOpts, 10, 8);
  head.add(
    createToonPart(headGeo, coatMat, {
      outlineColor: pal.outline,
    }),
  );

  // Focinho retangular de terrier
  const snoutGeo = createBoxSnoutGeo('kiba_snout_box_v2', 0.102, 0.072, 0.105);
  head.add(
    createToonPart(snoutGeo, coatMat, {
      position: [0, -0.028, 0.092],
      outlineColor: pal.outline,
    }),
  );

  // Barba espessa esculpida em creme (#E8DEC8)
  const beardGeo = createBeardWedgeGeo('kiba_beard_wedge_v2');
  head.add(
    createToonPart(beardGeo, creamMat, {
      position: [0, -0.068, 0.126],
      rotation: [0.1, 0, 0],
      outlineColor: pal.outline,
      name: 'BeardMuzzle',
    }),
  );

  // Nariz grafite escuro na ponta do focinho retangular
  head.add(
    createToonPart(makeBlob(0.025, 0.018, 0.02, 6, 5), graphiteMat, {
      position: [0, -0.008, 0.202],
      outline: false,
    }),
  );

  // Língua rosa (#F4A6B8) animável como `mouth`
  const mouth = new THREE.Group();
  mouth.name = 'Mouth';
  mouth.position.set(0, -0.068, 0.175);
  mouth.add(
    createToonPart(makeBlob(0.022, 0.012, 0.028, 6, 5), pinkMat, {
      position: [0, -0.01, 0.018],
      rotation: [0.38, 0, 0],
      outline: false,
    }),
  );
  head.add(mouth);

  // Sobrancelhas caramelo marcantes e anguladas (#C48F56)
  const browGeo = createBrowWedgeGeo('kiba_brow_wedge_v2');
  head.add(
    createToonPart(browGeo, caramelMat, {
      position: [0.056, 0.058, 0.125],
      rotation: [0.16, 0.24, -0.14],
      outlineColor: pal.outline,
    }),
    createToonPart(browGeo, caramelMat, {
      position: [-0.056, 0.058, 0.125],
      rotation: [0.16, -0.24, Math.PI + 0.14],
      outlineColor: pal.outline,
    }),
  );

  // Orelhas dobradas em V em grafite escuro (#373B42)
  const earFlapGeo = createEarTriangleGeo('kiba_ear_flap_v2', 0.074, 0.105, 0.02);
  const earL = new THREE.Group();
  earL.name = 'ear_L';
  earL.position.set(0.095, 0.095, 0.005);
  earL.rotation.set(0.45, 0.28, -2.5);
  earL.add(
    createToonPart(earFlapGeo, graphiteMat, {
      position: [0, 0, -0.01],
      outlineColor: pal.outline,
    }),
  );

  const earR = new THREE.Group();
  earR.name = 'ear_R';
  earR.position.set(-0.095, 0.095, 0.005);
  earR.rotation.set(0.45, -0.28, 2.5);
  earR.add(
    createToonPart(earFlapGeo, graphiteMat, {
      position: [0, 0, -0.01],
      outlineColor: pal.outline,
    }),
  );
  head.add(earL, earR);

  // Rosto desenhado
  const faceRig = createDrawnFaceRig(head, {
    archetype: 'schnauzer_sentinel' as never,
    rx: 0.122,
    ry: 0.12,
    rz: 0.138,
    sculptOpts: headSculptOpts,
    offsetY: 0.018,
    offsetZ: 0.012,
    pad: 1.045,
  });

  const fxRing = createFxRing(isIncap ? '#94a3b8' : '#2E7D32');
  body.add(fxRing);

  spawnPoint.set(0, 0.35, 0.42);

  return {
    mesh: body,
    head,
    earL,
    earR,
    mouth,
    accessory: collarGroup,
    weaponArm: legs[1],
    legs,
    tailSegments,
    eyeL: faceRig.eyeL,
    eyeR: faceRig.eyeR,
    faintMarks: faceRig.faintMarks,
    faceMesh: faceRig.faceMesh,
    faceMaterials: faceRig.faceMaterials,
    fxRing,
  };
}
