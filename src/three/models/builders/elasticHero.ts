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

function makeHeroPompadourShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.145, -0.035);
  s.quadraticCurveTo(-0.165, 0.095, -0.04, 0.165);
  s.quadraticCurveTo(0.085, 0.21, 0.175, 0.09);
  s.quadraticCurveTo(0.125, 0.01, 0.015, 0.02);
  s.quadraticCurveTo(-0.075, 0.01, -0.145, -0.035);
  return s;
}

/** Dobrim (`elastic_hero`): herói esguio com topete petróleo, túnica esmeralda, detalhes coral/ouro e botas marinho */
export function buildElasticHero({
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
    base: isIncapacitated ? primaryColor : '#0B7A67',
    shadow: isIncapacitated ? '#475569' : '#0D3B3E',
    highlight: isIncapacitated ? '#cbd5e1' : '#DCE8ED',
    glow: isIncapacitated ? '#94a3b8' : accentColor || '#EE7084',
    outline: '#181426',
  };

  const emeraldMat = toonMat(pal.base, undefined, 0.5, true);
  const darkPetrolMat = toonMat(pal.shadow, undefined, 0.5, true);
  const iceSkinMat = toonMat(pal.highlight, undefined, 0.5, true);
  const coralMat = toonMat(pal.glow, undefined, 0.5, true);
  const darkNavyMat = toonMat(
    isIncapacitated ? '#334155' : '#141A33',
    undefined,
    0.5,
    true,
  );
  const goldMat = toonMat(
    isIncapacitated ? '#94a3b8' : '#EAB318',
    isIncapacitated ? '#64748b' : '#FACC15',
    0.24,
    true,
  );

  // Botas marinho firmes assentadas em Y = 0 + pernas branco gelo com joelheiras coral ajustadas
  const bootGeo = makeSculptedLathe(
    'dobrim_boot_v3',
    [
      [0.01, 0.0],
      [0.076, 0.008],
      [0.068, 0.056],
      [0.054, 0.096],
      [0.01, 0.106],
    ],
    (x, y, z) => [x * 0.88, y, z * 1.32],
    7,
  );
  const shinGeo = makeCapsule(0.043, 0.135, 3, 6);
  const kneePadGeo = makeBlob(0.052, 0.036, 0.052, 6, 5);

  for (const [idx, sx] of [-1, 1].entries()) {
    const legPivot = new THREE.Group();
    legPivot.name = `leg_${idx + 1}`;
    legPivot.position.set(sx * 0.105, 0.24, 0);

    legPivot.add(
      createToonPart(shinGeo, iceSkinMat, {
        position: [0, -0.09, 0],
        outlineColor: pal.outline,
      }),
    );
    legPivot.add(
      createToonPart(kneePadGeo, coralMat, {
        name: isV2 ? `KneePadsV2_${idx + 1}` : `knee_${idx + 1}`,
        position: [0, -0.055, 0.006],
        scale: isV2 ? [1.22, 1.28, 1.25] : [1, 1, 1],
        outlineColor: pal.outline,
      }),
    );
    if (isV2) {
      legPivot.add(
        createToonPart(new THREE.BoxGeometry(0.055, 0.028, 0.024), goldMat, {
          position: [0, -0.055, 0.054],
          outlineColor: pal.outline,
        }),
      );
    }
    legPivot.add(
      createToonPart(bootGeo, darkNavyMat, {
        position: [0, -0.24, 0.028],
        rotation: [0, sx * 0.07, 0],
        outlineColor: pal.outline,
      }),
    );
    body.add(legPivot);
    legs.push(legPivot);
  }

  // Shorts em Marinho Escuro + túnica Esmeralda
  const pelvisGeo = makeBlob(0.148, 0.082, 0.118, 7, 5);
  body.add(
    createToonPart(pelvisGeo, darkNavyMat, {
      position: [0, 0.275, 0],
      outlineColor: pal.outline,
    }),
  );

  const torsoGeo = makeSculptedLathe(
    'dobrim_torso_v3',
    [
      [0.01, 0.0],
      [0.132, 0.02],
      [0.124, 0.125],
      [0.158, 0.24],
      [0.142, 0.32],
      [0.058, 0.35],
      [0.01, 0.36],
    ],
    (x, y, z) => [x * 1.04, y, z * 0.84],
    8,
  );
  body.add(
    createToonPart(torsoGeo, emeraldMat, {
      position: [0, 0.285, 0],
      outlineColor: pal.outline,
    }),
  );

  // Emblema circular dourado na frente da cintura + duas esferas coral nos quadris (sem faixa traseira)
  const buckleGeo = makeBlob(0.042, 0.044, 0.022, 6, 5);
  body.add(
    createToonPart(buckleGeo, goldMat, {
      position: [0, 0.355, 0.122],
      outlineColor: pal.outline,
    }),
  );
  const hipOrbGeo = makeBlob(0.036, 0.036, 0.036, 6, 5);
  for (const sx of [-1, 1]) {
    body.add(
      createToonPart(hipOrbGeo, coralMat, {
        position: [sx * 0.142, 0.355, 0.015],
        outlineColor: pal.outline,
      }),
    );
  }

  if (isV2) {
    // V2: Gold belt + grappling hooks
    const beltV2 = new THREE.Group();
    beltV2.name = 'GoldBeltHooksV2';
    beltV2.add(
      createToonPart(new THREE.TorusGeometry(0.145, 0.018, 4, 8), goldMat, {
        position: [0, 0.355, 0],
        rotation: [Math.PI / 2, 0, 0],
        scale: [1.02, 0.88, 1],
        outline: false,
      }),
    );
    for (const sx of [-1, 1]) {
      beltV2.add(
        createToonPart(new THREE.ConeGeometry(0.022, 0.065, 4), goldMat, {
          position: [sx * 0.165, 0.34, 0.04],
          rotation: [0.4, 0, sx * -0.5],
          outlineColor: pal.outline,
        }),
      );
    }
    body.add(beltV2);
  }

  if (isV3) {
    // V3: Navy/coral cape
    const capeV3 = new THREE.Group();
    capeV3.name = 'NavyCoralCapeV3';
    capeV3.position.set(0, 0.38, -0.145);
    capeV3.rotation.set(0.2, 0, 0);
    capeV3.add(
      createToonPart(new THREE.BoxGeometry(0.26, 0.36, 0.022), darkNavyMat, {
        outlineColor: pal.outline,
      }),
      createToonPart(new THREE.BoxGeometry(0.275, 0.044, 0.028), coralMat, {
        position: [0, -0.168, 0],
        outlineColor: pal.outline,
      }),
    );
    body.add(capeV3);
  }

  // Gola coral fechada 360° no pescoço (sem ponta de lenço solta atrás)
  const collarGeo = makeSculptedLathe(
    'dobrim_collar_v3',
    [
      [0.078, 0.0],
      [0.145, 0.014],
      [0.148, 0.042],
      [0.088, 0.056],
      [0.075, 0.03],
    ],
    (x, y, z) => [x * 1.02, y, z * 0.88],
    8,
  );
  body.add(
    createToonPart(collarGeo, coralMat, {
      position: [0, 0.59, 0.004],
      outlineColor: pal.outline,
    }),
  );

  // Cabeça Branco Gelo + calota lisa na nuca e topete amplo em Petróleo Escuro
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.775, 0.014);

  const headSculpt = {
    cheekFullness: 0.1,
    snoutPull: 0.04,
    jawTaper: 0.22,
    browRidge: 0.08,
    crownLift: 0.08,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('dobrim_head_v3', 0.16, 0.17, 0.156, headSculpt, 8, 6),
      iceSkinMat,
      { outlineColor: pal.outline },
    ),
  );

  // Calota occipital suave cobrindo a nuca + topete projetado à frente/acima sem degrau traseiro
  const hairCapGeo = makeBlob(0.168, 0.135, 0.168, 8, 6);
  headGroup.add(
    createToonPart(hairCapGeo, darkPetrolMat, {
      position: [0, 0.072, -0.022],
      rotation: [-0.24, 0, 0],
      outlineColor: pal.outline,
    }),
  );
  const pompadourGeo = makeExtrudedShape(
    'dobrim_pompadour_v3',
    makeHeroPompadourShape(),
    0.115,
    0.022,
    2,
  );
  headGroup.add(
    createToonPart(pompadourGeo, darkPetrolMat, {
      position: [0, 0.148, 0.022],
      rotation: [0.16, Math.PI / 2, 0],
      scale: [0.95, 1.02, 1.0],
      outlineColor: pal.outline,
    }),
  );

  const earGeo = makeBlob(0.028, 0.04, 0.022, 5, 4);
  for (const sx of [-1, 1]) {
    headGroup.add(
      createToonPart(earGeo, iceSkinMat, {
        position: [sx * 0.158, -0.01, 0],
        outlineColor: pal.outline,
      }),
    );
  }

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'elastic_hero',
    rx: 0.16,
    ry: 0.17,
    rz: 0.156,
    sculptOpts: headSculpt,
    phiSpan: 1.46,
    thetaStart: Math.PI * 0.26,
    thetaLength: Math.PI * 0.48,
    offsetY: -0.012,
    offsetZ: 0.01,
    pad: 1.055,
  });

  if (isV3) {
    // V3: Gold-crested headband
    const headbandV3 = new THREE.Group();
    headbandV3.name = 'GoldCrestedHeadbandV3';
    headbandV3.add(
      createToonPart(new THREE.TorusGeometry(0.162, 0.016, 5, 14), coralMat, {
        position: [0, 0.068, 0],
        rotation: [Math.PI / 2, 0, 0],
        outlineColor: pal.outline,
      }),
      createToonPart(new THREE.OctahedronGeometry(0.034, 0), goldMat, {
        position: [0, 0.088, 0.164],
        scale: [0.85, 1.3, 0.6],
        outlineColor: pal.outline,
      }),
    );
    headGroup.add(headbandV3);
  }
  body.add(headGroup);

  // Braços em A: ombreira Esmeralda + manga Marinho Escuro + detalhes assimétricos nos pulsos
  const shoulderPadGeo = makeBlob(0.068, 0.056, 0.064, 6, 5);
  const wristCuffGeo = makeBlob(0.048, 0.032, 0.048, 6, 4);
  const mittenGeo = makeSculptedMitten('dobrim_hand_v3', 0.046, 0.09, 0.044, 1);
  const studGeo = makeBlob(0.018, 0.018, 0.018, 5, 4);

  const buildElasticArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.name = side > 0 ? 'arm_L' : 'arm_R';
    arm.position.set(side * 0.172, 0.568, 0.01);

    arm.add(
      createToonPart(shoulderPadGeo, emeraldMat, {
        position: [side * 0.015, 0.01, 0],
        outlineColor: pal.outline,
      }),
    );

    if (isV2) {
      // V2: Teal/coral pauldrons
      const pauldronV2 = new THREE.Group();
      pauldronV2.name = `TealCoralPauldronsV2_${side > 0 ? 'L' : 'R'}`;
      pauldronV2.add(
        createToonPart(makeBlob(0.086, 0.062, 0.082, 5, 4), emeraldMat, {
          position: [side * 0.025, 0.022, 0],
          rotation: [0, 0, side * -0.25],
          outlineColor: pal.outline,
        }),
        createToonPart(new THREE.BoxGeometry(0.075, 0.022, 0.085), coralMat, {
          position: [side * 0.032, -0.004, 0],
          rotation: [0, 0, side * -0.25],
          outline: false,
        }),
      );
      arm.add(pauldronV2);
    }

    if (isV3) {
      // V3: Gold gauntlets
      const gauntletV3 = new THREE.Group();
      gauntletV3.name = `GoldGauntletsV3_${side > 0 ? 'L' : 'R'}`;
      gauntletV3.add(
        createToonPart(new THREE.CylinderGeometry(0.056, 0.048, 0.11, 7), goldMat, {
          position: [side * 0.095, -0.175, 0.048],
          rotation: [0.35, 0, side * 0.25],
          outlineColor: pal.outline,
        }),
      );
      arm.add(gauntletV3);
    }

    const armTubeGeo = makeTaperedTube(
      `dobrim_arm_v3_${side > 0 ? 'L' : 'R'}`,
      [
        [0, 0, 0],
        [side * 0.075, -0.11, 0.02],
        [side * 0.105, -0.21, 0.065],
      ],
      {
        radiusStart: 0.038,
        radiusEnd: 0.044,
        midBoost: 0.006,
        tubularSegs: 6,
        radialSegs: 6,
        outwardNormals: true,
      },
    );
    arm.add(
      createToonPart(armTubeGeo, darkNavyMat, {
        outlineColor: pal.outline,
      }),
    );

    if (side < 0) {
      // Pulso direito (-X): pulseira Amarelo Ouro + tacha Coral Rosado
      arm.add(
        createToonPart(wristCuffGeo, goldMat, {
          position: [side * 0.102, -0.195, 0.058],
          scale: [1.06, 0.9, 1.06],
          outlineColor: pal.outline,
        }),
      );
      arm.add(
        createToonPart(studGeo, coralMat, {
          position: [side * 0.135, -0.195, 0.088],
          outlineColor: pal.outline,
        }),
      );
    } else {
      // Pulso esquerdo (+X): bracelete Coral Rosado + tachas Amarelo Ouro
      arm.add(
        createToonPart(wristCuffGeo, coralMat, {
          position: [side * 0.102, -0.195, 0.058],
          outlineColor: pal.outline,
        }),
      );
      arm.add(
        createToonPart(studGeo, goldMat, {
          position: [side * 0.135, -0.195, 0.082],
          outlineColor: pal.outline,
        }),
      );
    }

    arm.add(
      createToonPart(mittenGeo, iceSkinMat, {
        position: [side * 0.11, -0.242, 0.085],
        rotation: [1.08, side * 0.16, -side * 0.18],
        scale: [side, 1, 1],
        outlineColor: pal.outline,
      }),
    );

    return arm;
  };

  const armL = buildElasticArm(1);
  const armR = buildElasticArm(-1);
  body.add(armL, armR);

  const fxRing = createFxRing('#2DD4BF');
  body.add(fxRing);

  spawnPoint.position.set(-0.14, 0.42, 0.34);
  body.add(spawnPoint);

  return {
    head: headGroup,
    weaponArm: armR,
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
