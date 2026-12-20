import * as THREE from 'three';
import {
  createDrawnFaceRig,
  createFxRing,
  createToonPart,
  makeBlob,
  makeSculptedHead,
  makeSculptedLathe,
  toonMat,
  type CreaturePalette,
  type ModelBuildContext,
  type ModelBuildOutput,
} from '../modelUtils';

function makeMistDropTipGeo(): THREE.BufferGeometry {
  return makeSculptedLathe(
    'mist_ear_tip_v5',
    [
      [0.002, 0.0],
      [0.022, 0.04],
      [0.044, 0.095],
      [0.046, 0.135],
      [0.01, 0.155],
    ],
    (x, y, z) => [x * 0.92, y, z * 0.78],
    6,
  );
}

/** 8. Nevoar (`mist_guardian`): túnica cônica celeste, base hexagonal royal, gola de nuvens, mangas marinho e aro dorsal */
export function buildMistGuardian({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
  formLevel = 1,
}: ModelBuildContext): ModelBuildOutput {
  const isV2 = formLevel === 2;
  const isV3 = formLevel >= 3;
  const isIncapacitated = primaryColor === '#64748b';
  const pal: CreaturePalette = {
    base: isIncapacitated ? primaryColor : '#5D9CE6',
    shadow: isIncapacitated ? '#334155' : accentColor || '#1747B8',
    highlight: isIncapacitated ? '#cbd5e1' : '#DCE9F7',
    glow: isIncapacitated ? '#94a3b8' : '#7DD3FC',
    outline: '#14182B',
  };

  const skyMat = toonMat(pal.base, undefined, 0.5, true);
  const royalMat = toonMat(
    isIncapacitated ? '#475569' : '#1747B8',
    undefined,
    0.5,
    true,
  );
  const darkNavyMat = toonMat(
    isIncapacitated ? '#334155' : '#121830',
    undefined,
    0.5,
    true,
  );
  const mistWhiteMat = toonMat(pal.highlight, undefined, 0.5, true);

  // 1. Base hexagonal chanfrada em Azul Royal assentada em Y = 0
  const hexBaseGeo = makeSculptedLathe(
    'mist_hex_base_v5',
    [
      [0.01, 0.0],
      [0.295, 0.002],
      [0.292, 0.024],
      [0.235, 0.068],
      [0.01, 0.072],
    ],
    undefined,
    6,
  );
  const baseHex = createToonPart(hexBaseGeo, royalMat, {
    rotation: [0, Math.PI / 6, 0],
    outlineColor: pal.outline,
  });
  body.add(baseHex);
  legs.push(baseHex);

  // 2. Túnica / Manto cônico facetado em Azul Celeste (silhueta em sino limpa)
  const robeGeo = makeSculptedLathe(
    'mist_robe_v5',
    [
      [0.01, 0.0],
      [0.238, 0.012],
      [0.215, 0.12],
      [0.158, 0.27],
      [0.118, 0.37],
      [0.01, 0.39],
    ],
    (x, y, z) => [x * 1.02, y, z * 0.96],
    8,
  );
  body.add(
    createToonPart(robeGeo, skyMat, {
      position: [0, 0.058, 0],
      outlineColor: pal.outline,
    }),
  );

  // 3. Gola fofa contínua em Branco Névoa (8 nuvens simétricas ao redor do pescoço)
  const collarPuffGeo = makeBlob(isV2 ? 0.11 : 0.092, isV2 ? 0.088 : 0.072, isV2 ? 0.105 : 0.088, 6, 5);
  const collarGroup = new THREE.Group();
  collarGroup.name = isV2 ? 'FluffyMistCollarV2' : 'mist_collar';
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    collarGroup.add(
      createToonPart(collarPuffGeo, mistWhiteMat, {
        position: [Math.sin(ang) * 0.142, 0.435, Math.cos(ang) * 0.132],
        rotation: [0, ang, 0],
        scale: [1.04, 0.96, 1.0],
        outlineColor: pal.outline,
      }),
    );
    if (isV2 && i % 2 === 0) {
      collarGroup.add(
        createToonPart(makeBlob(0.068, 0.06, 0.068, 5, 4), mistWhiteMat, {
          position: [Math.sin(ang) * 0.18, 0.415, Math.cos(ang) * 0.17],
          outlineColor: pal.outline,
        }),
      );
    }
  }
  body.add(collarGroup);

  if (isV3) {
    // V3: Flowing cloak
    const cloakV3 = new THREE.Group();
    cloakV3.name = 'FlowingCloakV3';
    cloakV3.position.set(0, 0.28, -0.145);
    cloakV3.rotation.set(0.2, 0, 0);
    cloakV3.add(
      createToonPart(new THREE.CylinderGeometry(0.14, 0.26, 0.42, 8, 1, false, Math.PI * 0.55, Math.PI * 0.9), royalMat, {
        outlineColor: pal.outline,
      }),
      createToonPart(new THREE.BoxGeometry(0.32, 0.036, 0.025), mistWhiteMat, {
        position: [0, -0.19, -0.12],
        outlineColor: pal.outline,
      }),
    );
    body.add(cloakV3);
  }

  // 4. Cabeça em gota facetada (Azul Celeste) + pontas laterais de névoa (Branco Névoa)
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.635, 0.015);

  const headSculpt = {
    cheekFullness: 0.2,
    snoutPull: 0.04,
    jawTaper: 0.08,
    browRidge: 0.02,
    crownLift: 0.36,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('nevoar_v5', 0.184, 0.186, 0.178, headSculpt, 8, 7),
      skyMat,
      { outlineColor: pal.outline },
    ),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'mist_guardian',
    rx: 0.184,
    ry: 0.186,
    rz: 0.178,
    sculptOpts: headSculpt,
    phiSpan: 1.46,
    thetaStart: Math.PI * 0.31,
    thetaLength: Math.PI * 0.46,
    offsetY: -0.015,
    offsetZ: 0.01,
    pad: 1.06,
  });

  const earTipGeo = makeMistDropTipGeo();
  const earL = createToonPart(earTipGeo, mistWhiteMat, {
    name: 'ear_L',
    position: [0.165, -0.02, -0.008],
    rotation: [0.06, 0, -2.26],
    outlineColor: pal.outline,
  });
  const earR = createToonPart(earTipGeo, mistWhiteMat, {
    name: 'ear_R',
    position: [-0.165, -0.02, -0.008],
    rotation: [0.06, 0, 2.26],
    scale: [-1, 1, 1],
    outlineColor: pal.outline,
  });
  headGroup.add(earL, earR);
  body.add(headGroup);

  // 5. Aro circular dorsal em Marinho Escuro atrás da cabeça
  const haloGroup = new THREE.Group();
  haloGroup.name = isV3 ? 'IceMoonHaloV3' : isV2 ? 'DarkIndigoHaloRingV2' : 'CrestGroup';
  haloGroup.position.set(0, 0.645, -0.145);
  if (isV3) {
    const iceGlowMat = toonMat(
      isIncapacitated ? '#94a3b8' : '#7DD3FC',
      isIncapacitated ? undefined : '#38BDF8',
      isIncapacitated ? 0 : 0.72,
      true,
    );
    // Crescent moon halo (3/4 torus arc) + floating droplets
    haloGroup.add(
      createToonPart(new THREE.TorusGeometry(0.26, 0.028, 6, 16, Math.PI * 1.45), iceGlowMat, {
        rotation: [0, 0, Math.PI * 0.28],
        outlineColor: pal.outline,
      }),
    );
    for (const [dx, dy] of [
      [-0.24, 0.14],
      [0.24, 0.14],
      [-0.28, -0.05],
      [0.28, -0.05],
      [0, 0.28],
    ] as const) {
      haloGroup.add(
        createToonPart(new THREE.ConeGeometry(0.022, 0.055, 5), iceGlowMat, {
          position: [dx, dy, 0],
          rotation: [Math.PI, 0, 0],
          outlineColor: pal.outline,
        }),
      );
    }
  } else {
    const haloRingGeo = new THREE.TorusGeometry(isV2 ? 0.265 : 0.242, isV2 ? 0.032 : 0.022, 6, 18);
    haloGroup.add(
      createToonPart(haloRingGeo, darkNavyMat, {
        scale: [0.98, 1.04, 0.68],
        outlineColor: pal.outline,
      }),
    );
    if (isV2) {
      haloGroup.add(
        createToonPart(new THREE.TorusGeometry(0.205, 0.014, 5, 14), mistWhiteMat, {
          outlineColor: pal.outline,
        }),
      );
    }
  }
  body.add(haloGroup);

  // 6. Mangas cônicas retas abertas em Marinho Escuro + mãozinhas em Azul Celeste
  const sleeveGeo = makeSculptedLathe(
    'mist_cone_sleeve_v5',
    [
      [0.005, -0.22],
      [0.08, -0.22],
      [0.062, -0.1],
      [0.036, 0.0],
      [0.005, 0.005],
    ],
    undefined,
    7,
  );
  const handGeo = makeBlob(0.04, 0.044, 0.038, 6, 5);

  const makeMistArm = (
    x: number,
    sideName: 'arm_L' | 'arm_R',
    sign: number,
  ): THREE.Group => {
    const arm = new THREE.Group();
    arm.name = sideName;
    arm.position.set(x, 0.415, 0.005);

    arm.add(
      createToonPart(sleeveGeo, darkNavyMat, {
        rotation: [0.05, 0, sign * 0.46],
        outlineColor: pal.outline,
      }),
    );
    arm.add(
      createToonPart(handGeo, skyMat, {
        position: [sign * 0.1, -0.21, 0.015],
        outlineColor: pal.outline,
      }),
    );
    body.add(arm);
    return arm;
  };

  const armL = makeMistArm(0.148, 'arm_L', 1);
  const armR = makeMistArm(-0.148, 'arm_R', -1);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);

  spawnPoint.position.set(0, 0.48, 0.36);
  body.add(spawnPoint);

  return {
    head: headGroup,
    accessory: haloGroup,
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
  };
}
