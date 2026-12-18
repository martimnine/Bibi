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

/**
 * Generates an outward-wound double-walled botanical hood geometry with smooth
 * forehead peak and arched face opening so front-facing normals light properly
 * under MeshToonMaterial.
 */
function makeBotanicalHoodGeoV2(
  cacheKey: string,
  rx: number,
  ry: number,
  rz: number,
  peakLift = 0.036,
): THREE.BufferGeometry {
  const key = `hood_v2:${cacheKey}:${rx.toFixed(3)}:${ry.toFixed(3)}:${rz.toFixed(3)}:${peakLift.toFixed(3)}`;
  return getCachedGeometry(key, () => {
    const segU = 10;
    const segV = 6;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const addShell = (radScale: number, outward: boolean) => {
      const baseIdx = positions.length / 3;
      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV; // 0 = crown, 1 = lower neck rim
        const theta = 0.03 + v * (Math.PI * 0.77);
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);

        // Forehead V-arch opening: closed above peak, widening smoothly across cheeks
        const openHalf =
          v < 0.16
            ? 0.015
            : Math.min(Math.PI * 0.43, ((v - 0.16) / 0.84) * Math.PI * 0.47);
        const phiStart = openHalf;
        const phiEnd = Math.PI * 2 - openHalf;

        for (let iu = 0; iu <= segU; iu++) {
          const u = iu / segU;
          const phi = phiStart + u * (phiEnd - phiStart);
          // Pointed leaf-hood crown lift near top front/center
          const archBoost =
            v < 0.45 ? (1 - v / 0.45) * peakLift * (0.45 + 0.55 * Math.cos(phi)) : 0;
          const x = sinT * Math.sin(phi) * rx * radScale;
          const y = cosT * ry * radScale + archBoost;
          const z = sinT * Math.cos(phi) * rz * radScale - 0.014;
          positions.push(x, y, z);
          uvs.push(u, v);
        }
      }

      const stride = segU + 1;
      for (let iv = 0; iv < segV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
          const a = baseIdx + iv * stride + iu;
          const b = a + 1;
          const c = baseIdx + (iv + 1) * stride + iu;
          const d = c + 1;
          // Outward normal: (c - a) x (b - a) points +radial when phi runs 0..2PI & theta 0..PI
          if (outward) {
            indices.push(a, c, b, b, c, d);
          } else {
            indices.push(a, b, c, b, d, c);
          }
        }
      }
    };

    const outerBase = 0;
    addShell(1.08, true);
    const innerBase = positions.length / 3;
    addShell(0.985, false);

    // Stitch left, right, and lower rim seams with outward normals
    const stride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      const oA = outerBase + iv * stride;
      const oC = outerBase + (iv + 1) * stride;
      const iA = innerBase + iv * stride;
      const iC = innerBase + (iv + 1) * stride;
      indices.push(oA, iA, oC, iA, iC, oC);

      const oB = outerBase + iv * stride + segU;
      const oD = outerBase + (iv + 1) * stride + segU;
      const iB = innerBase + iv * stride + segU;
      const iD = innerBase + (iv + 1) * stride + segU;
      indices.push(oB, oD, iB, iB, oD, iD);
    }
    for (let iu = 0; iu < segU; iu++) {
      const oA = outerBase + segV * stride + iu;
      const oB = oA + 1;
      const iA = innerBase + segV * stride + iu;
      const iB = iA + 1;
      indices.push(oA, oB, iA, oB, iB, iA);
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    return geom;
  });
}

function makeOuterDoubleHoodGeoV2(): THREE.BufferGeometry {
  return getCachedGeometry('flora_outer_double_hood_v2_r2', () => {
    const segU = 8;
    const segV = 5;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const rx = 0.228;
    const ry = 0.208;
    const rz = 0.226;

    const addLayer = (scale: number, outward: boolean) => {
      const baseIdx = positions.length / 3;
      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV;
        const theta = 0.14 + v * (Math.PI * 0.68);
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);
        // Smooth scalloped back cowl wrapping sides & nape
        const phiStart = Math.PI * 0.42;
        const phiEnd = Math.PI * 1.58;

        for (let iu = 0; iu <= segU; iu++) {
          const u = iu / segU;
          const phi = phiStart + u * (phiEnd - phiStart);
          const backSweep = -Math.cos(phi) * (0.025 + (1 - v) * 0.032);
          const hemPoint = v > 0.7 ? (1 - Math.abs(Math.sin(phi))) * (v - 0.7) * 0.045 : 0;
          const x = sinT * Math.sin(phi) * rx * scale;
          const y = cosT * ry * scale - hemPoint + 0.008;
          const z = sinT * Math.cos(phi) * rz * scale - 0.022 - backSweep;
          positions.push(x, y, z);
          uvs.push(u, v);
        }
      }

      const stride = segU + 1;
      for (let iv = 0; iv < segV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
          const a = baseIdx + iv * stride + iu;
          const b = a + 1;
          const c = baseIdx + (iv + 1) * stride + iu;
          const d = c + 1;
          if (outward) {
            indices.push(a, c, b, b, c, d);
          } else {
            indices.push(a, b, c, b, d, c);
          }
        }
      }
    };

    const outerBase = 0;
    addLayer(1.04, true);
    const innerBase = positions.length / 3;
    addLayer(0.96, false);

    const stride = segU + 1;
    for (let iv = 0; iv < segV; iv++) {
      const oA = outerBase + iv * stride;
      const oC = outerBase + (iv + 1) * stride;
      const iA = innerBase + iv * stride;
      const iC = innerBase + (iv + 1) * stride;
      indices.push(oA, iA, oC, iA, iC, oC);

      const oB = outerBase + iv * stride + segU;
      const oD = outerBase + (iv + 1) * stride + segU;
      const iB = innerBase + iv * stride + segU;
      const iD = innerBase + (iv + 1) * stride + segU;
      indices.push(oB, oD, iB, iB, oD, iD);
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    return geom;
  });
}

function makeDiamondShapeV2(w: number, h: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, h);
  s.lineTo(w, 0);
  s.lineTo(0, -h);
  s.lineTo(-w, 0);
  s.closePath();
  return s;
}

function makeBraidedBeltStrandGeo(
  cacheKey: string,
  phaseOffset: number,
  radiusX: number,
  radiusZ: number,
): THREE.BufferGeometry {
  const pts: [number, number, number][] = [];
  const segs = 12;
  for (let i = 0; i <= segs; i++) {
    const t = (i / segs) * Math.PI * 2;
    const braidR = 1 + 0.042 * Math.sin(t * 5 + phaseOffset);
    const braidY = 0.015 * Math.cos(t * 5 + phaseOffset);
    pts.push([
      Math.sin(t) * radiusX * braidR,
      braidY,
      Math.cos(t) * radiusZ * braidR,
    ]);
  }
  return makeTaperedTube(cacheKey, pts, {
    radiusStart: 0.018,
    radiusEnd: 0.018,
    tubularSegs: 12,
    radialSegs: 4,
    outwardNormals: true,
  });
}

/**
 * Cipoalho Skin V2 — strictly matched to the 4-view reference sheet:
 * - Smooth mint-cream face with double dark-green botanical hood, flush forehead golden gem,
 *   central crest + outer double-hood back folds + large V leaf ears
 * - Overlapping 2-tier scalloped leaf mantle (front & extended back cape)
 * - Braided double-strand vine belt + twin hip seed pouches with bright seeds
 * - Charcoal short sleeves, coiled vine wrist bracelets, spherical leaf-green hands, dark-brown boots
 */
export function buildFloraCrestV2({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const isIncap = primaryColor.toLowerCase() === '#64748b';
  const pal: CreaturePalette = {
    base: isIncap ? primaryColor : '#23A447',
    shadow: isIncap ? accentColor : '#1B7E3E',
    highlight: isIncap ? '#cbd5e1' : '#D8F1DF',
    glow: isIncap ? '#94a3b8' : '#F7D23E',
    outline: '#181426',
  };

  const tunicMat = toonMat(pal.base, undefined, 0, true);
  const hoodMat = toonMat(pal.shadow, undefined, 0, true);
  const faceMat = toonMat(pal.highlight, undefined, 0, false);
  const gemMat = toonMat(
    pal.glow,
    isIncap ? undefined : '#E8A317',
    isIncap ? 0 : 0.42,
    true,
  );
  const sleeveMat = toonMat(isIncap ? '#334155' : '#1C2233', undefined, 0, true);
  const vineMat = toonMat(isIncap ? '#475569' : '#6C472B', undefined, 0, true);
  const pouchRimMat = toonMat(isIncap ? '#334155' : '#4A2B1D', undefined, 0, true);
  const seedMat = toonMat(
    isIncap ? '#94a3b8' : '#B7EB3B',
    isIncap ? undefined : '#FACC15',
    isIncap ? 0 : 0.45,
    true,
  );
  const bootMat = toonMat(isIncap ? '#475569' : '#4A2B1D', undefined, 0, true);

  // 1. Chunky grounded dark-brown boots resting flat on Y = 0
  const bootGeo = makeSculptedLathe(
    'flora_boot_v2',
    [
      [0.01, 0.0],
      [0.072, 0.006],
      [0.068, 0.045],
      [0.056, 0.11],
      [0.01, 0.122],
    ],
    (x, y, z) => {
      const toe = y < 0.058 && z > 0 ? z * 1.48 + 0.024 : z * 1.04;
      return [x * 0.92, y, toe];
    },
    8,
  );
  const footL = createToonPart(bootGeo, bootMat, {
    position: [0.09, 0, 0.015],
    rotation: [0, 0.08, 0],
    outlineColor: pal.outline,
  });
  const footR = createToonPart(bootGeo, bootMat, {
    position: [-0.09, 0, 0.015],
    rotation: [0, -0.08, 0],
    outlineColor: pal.outline,
  });
  body.add(footL, footR);
  legs.push(footL, footR);

  // 2. Clean A-line flared tunic in Leaf Green (#23A447)
  const tunicGeo = makeSculptedLathe(
    'flora_tunic_v2',
    [
      [0.012, 0.0],
      [0.246, 0.014],
      [0.204, 0.118],
      [0.144, 0.218],
      [0.148, 0.335],
      [0.108, 0.388],
      [0.012, 0.394],
    ],
    (x, y, z) => [x * 1.03, y, z * 0.92],
    10,
  );
  body.add(
    createToonPart(tunicGeo, tunicMat, {
      name: 'Torso',
      position: [0, 0.088, 0],
      outlineColor: pal.outline,
    }),
  );

  // 3. Double-strand braided vine belt at waist
  const beltGroup = new THREE.Group();
  beltGroup.name = 'VineBelt_V2';
  beltGroup.position.set(0, 0.312, 0);
  beltGroup.add(
    createToonPart(
      makeBraidedBeltStrandGeo('flora_braid_a_v2', 0, 0.156, 0.142),
      vineMat,
      { position: [0, 0.008, 0], outlineColor: pal.outline },
    ),
    createToonPart(
      makeBraidedBeltStrandGeo('flora_braid_b_v2', Math.PI, 0.156, 0.142),
      vineMat,
      { position: [0, -0.008, 0], outlineColor: pal.outline },
    ),
  );
  body.add(beltGroup);

  // 4. Twin rounded open seed pouches tucked at front-hips with glowing seeds
  const pouchGeo = makeBlob(0.042, 0.052, 0.038, 5, 4);
  const pouchCuffGeo = getCachedGeometry('flora_pouch_cuff_v2', () => {
    const tor = new THREE.TorusGeometry(0.036, 0.012, 4, 8);
    tor.rotateX(Math.PI / 2);
    return tor;
  });
  const seedGeo = makeBlob(0.014, 0.02, 0.014, 4, 4);

  for (const sx of [-1, 1]) {
    const pouchGroup = new THREE.Group();
    pouchGroup.name = `SeedQuiver_${sx > 0 ? 'L' : 'R'}`;
    pouchGroup.position.set(sx * 0.148, 0.252, 0.068);
    pouchGroup.rotation.set(0.16, sx * 0.36, -sx * 0.14);

    pouchGroup.add(
      createToonPart(pouchGeo, vineMat, { outlineColor: pal.outline }),
      createToonPart(pouchCuffGeo, pouchRimMat, {
        position: [0, 0.036, 0],
        outlineColor: pal.outline,
      }),
      createToonPart(seedGeo, seedMat, {
        position: [0, 0.05, 0.006],
        rotation: [0.22, 0.15 * sx, 0],
        outline: false,
      }),
      createToonPart(seedGeo, seedMat, {
        position: [-sx * 0.015, 0.046, -0.006],
        rotation: [-0.15, -0.25 * sx, 0.18 * sx],
        scale: [0.9, 0.9, 0.9],
        outline: false,
      }),
      createToonPart(seedGeo, seedMat, {
        position: [sx * 0.014, 0.046, -0.004],
        rotation: [-0.1, 0.22 * sx, -0.2 * sx],
        scale: [0.88, 0.88, 0.88],
        outline: false,
      }),
    );
    body.add(pouchGroup);
  }

  // 5. Overlapping 2-tier scalloped leaf mantle (Manto sobreposto + Manto traseiro)
  const shoulderGroup = new THREE.Group();
  shoulderGroup.name = 'CrestGroup';
  shoulderGroup.position.set(0, 0.456, 0);

  const upperPetalGeo = makeSculptedLeaf('flora_mantle_upper_v2', {
    length: 0.21,
    width: 0.108,
    thickness: 0.022,
    arch: 0.03,
    cup: 0.014,
    widthSegs: 2,
    lengthSegs: 3,
  });
  const lowerPetalGeo = makeSculptedLeaf('flora_mantle_lower_v2', {
    length: 0.245,
    width: 0.118,
    thickness: 0.022,
    arch: 0.026,
    cup: 0.014,
    widthSegs: 2,
    lengthSegs: 3,
  });

  // Front overlapping collar leaves (draping neatly down chest and outward-down over shoulders)
  shoulderGroup.add(
    createToonPart(upperPetalGeo, tunicMat, {
      name: 'Mantle_Front_Center',
      position: [0, 0.006, 0.086],
      rotation: [2.46, 0, 0],
      scale: [0.96, 0.72, 1],
      outlineColor: pal.outline,
    }),
    createToonPart(lowerPetalGeo, hoodMat, {
      name: 'Mantle_Front_L',
      position: [0.068, 0.002, 0.07],
      rotation: [2.24, 0.22, -0.48],
      scale: [0.88, 0.76, 1],
      outlineColor: pal.outline,
    }),
    createToonPart(lowerPetalGeo, hoodMat, {
      name: 'Mantle_Front_R',
      position: [-0.068, 0.002, 0.07],
      rotation: [2.24, -0.22, 0.48],
      scale: [0.88, 0.76, 1],
      outlineColor: pal.outline,
    }),
  );

  for (const sx of [-1, 1]) {
    // Upper leaf-green shoulder petal sloping outward-downward like reference sheet
    shoulderGroup.add(
      createToonPart(upperPetalGeo, tunicMat, {
        name: `Mantle_Upper_${sx > 0 ? 'L' : 'R'}`,
        position: [sx * 0.076, 0.008, 0.018],
        rotation: [0.08, -sx * 0.16, -sx * 1.92],
        scale: [0.96, 0.94, 1],
        outlineColor: pal.outline,
      }),
      // Dark-green wider under-tier shoulder leaf peeking below
      createToonPart(lowerPetalGeo, hoodMat, {
        name: `Mantle_Lower_${sx > 0 ? 'L' : 'R'}`,
        position: [sx * 0.084, -0.008, -0.02],
        rotation: [-0.14, -sx * 0.12, -sx * 2.06],
        scale: [1.0, 1.0, 1],
        outlineColor: pal.outline,
      }),
    );
  }

  // Rear overlapping mantle (Manto traseiro: dark green outer cape + bright green upper petals)
  shoulderGroup.add(
    createToonPart(lowerPetalGeo, hoodMat, {
      name: 'Cape_Back_Center',
      position: [0, 0.004, -0.092],
      rotation: [-2.18, 0, 0],
      scale: [1.14, 1.04, 1],
      outlineColor: pal.outline,
    }),
    createToonPart(upperPetalGeo, tunicMat, {
      name: 'Cape_Top_Center',
      position: [0, 0.018, -0.088],
      rotation: [-2.26, 0, 0],
      scale: [0.96, 0.8, 1],
      outlineColor: pal.outline,
    }),
    createToonPart(lowerPetalGeo, hoodMat, {
      name: 'Cape_Back_L',
      position: [0.072, -0.002, -0.074],
      rotation: [-2.08, 0.34, -0.36],
      scale: [1.02, 0.98, 1],
      outlineColor: pal.outline,
    }),
    createToonPart(lowerPetalGeo, hoodMat, {
      name: 'Cape_Back_R',
      position: [-0.072, -0.002, -0.074],
      rotation: [-2.08, -0.34, 0.36],
      scale: [1.02, 0.98, 1],
      outlineColor: pal.outline,
    }),
    createToonPart(upperPetalGeo, tunicMat, {
      name: 'Cape_Top_L',
      position: [0.068, 0.014, -0.066],
      rotation: [-2.18, 0.4, -0.4],
      scale: [0.88, 0.8, 1],
      outlineColor: pal.outline,
    }),
    createToonPart(upperPetalGeo, tunicMat, {
      name: 'Cape_Top_R',
      position: [-0.068, 0.014, -0.066],
      rotation: [-2.18, -0.4, 0.4],
      scale: [0.88, 0.8, 1],
      outlineColor: pal.outline,
    }),
  );
  body.add(shoulderGroup);

  // 6. Relaxed A-pose arms tucked seamlessly into shoulder mantle with snug coiled vine bracelets
  const braceletCoilGeo = getCachedGeometry('flora_vine_bracelet_snug_v2', () => {
    const tor = new THREE.TorusGeometry(0.036, 0.009, 4, 8);
    tor.rotateX(Math.PI / 2);
    return tor;
  });

  const makeArm = (x: number, sideName: 'arm_L' | 'arm_R', sign: number) => {
    const arm = new THREE.Group();
    arm.name = sideName;
    arm.position.set(x, 0.432, 0.006);

    const sleeveGeo = makeTaperedTube(
      `flora_sleeve_v2_r2_${sign > 0 ? 'L' : 'R'}`,
      [
        [0, 0, 0],
        [sign * 0.074, -0.056, 0.006],
        [sign * 0.136, -0.104, 0.012],
      ],
      {
        radiusStart: 0.044,
        radiusEnd: 0.036,
        tubularSegs: 5,
        radialSegs: 6,
        outwardNormals: true,
      },
    );
    arm.add(createToonPart(sleeveGeo, sleeveMat, { outlineColor: pal.outline }));

    // Coiled double-wrap vine wrist bracelets snug around forearm
    arm.add(
      createToonPart(braceletCoilGeo, vineMat, {
        name: `VineBracelet_${sideName}`,
        position: [sign * 0.118, -0.09, 0.01],
        rotation: [0.1, 0, sign * 0.88],
        outlineColor: pal.outline,
      }),
    );

    // Spherical leaf-green hand seamlessly joined to cuff
    arm.add(
      createToonPart(makeBlob(0.048, 0.048, 0.048, 6, 5), tunicMat, {
        position: [sign * 0.15, -0.116, 0.013],
        outlineColor: pal.outline,
      }),
    );
    body.add(arm);
    return arm;
  };
  const armL = makeArm(0.118, 'arm_L', 1);
  const armR = makeArm(-0.118, 'arm_R', -1);

  // 7. Stylized large chibi head + double botanical hood + flush golden gem + V leaf ears
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.648, 0.01);

  const headSculpt = {
    cheekFullness: 0.12,
    snoutPull: 0.028,
    jawTaper: 0.12,
    browRidge: 0.02,
    crownLift: 0.03,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('flora_v2_smooth', 0.194, 0.184, 0.184, headSculpt, 10, 8),
      faceMat,
      { outlineColor: pal.outline },
    ),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'flora_crest',
    rx: 0.194,
    ry: 0.184,
    rz: 0.184,
    sculptOpts: headSculpt,
    offsetY: -0.018,
    offsetZ: 0.002,
    pad: 1.012,
  });

  // Inner dark-green hood cowl slightly wider so zero white face edge pokes through
  headGroup.add(
    createToonPart(
      makeBotanicalHoodGeoV2('inner_cowl_r2', 0.212, 0.2, 0.204, 0.04),
      hoodMat,
      { outlineColor: pal.outline },
    ),
  );

  // Outer overlapping hood layer (Touca dupla) wrapping sides & rear crown
  headGroup.add(
    createToonPart(makeOuterDoubleHoodGeoV2(), hoodMat, {
      name: 'OuterDoubleHood',
      outlineColor: pal.outline,
    }),
  );

  // Golden Diamond Gem embedded cleanly flush in forehead V-arch
  const gemGeo = makeExtrudedShape(
    'flora_gem_gold_v2_flush',
    makeDiamondShapeV2(0.036, 0.058),
    0.018,
    0.004,
    1,
  );
  headGroup.add(
    createToonPart(gemGeo, gemMat, {
      name: 'GoldenGem2Star',
      position: [0, 0.118, 0.168],
      rotation: [-0.34, 0, 0],
      outlineColor: pal.outline,
    }),
  );

  // Large wide-angled V leaf ears (#23A447) + central hood top spire (#1B7E3E)
  const earLeafGeo = makeSculptedLeaf('flora_ear_v2', {
    length: 0.305,
    width: 0.125,
    thickness: 0.024,
    arch: 0.018,
    cup: 0.012,
    widthSegs: 2,
    lengthSegs: 3,
  });
  const earL = createToonPart(earLeafGeo, tunicMat, {
    name: 'ear_L',
    position: [0.125, 0.145, -0.01],
    rotation: [-0.08, 0.14, -0.86],
    outlineColor: pal.outline,
  });
  const earR = createToonPart(earLeafGeo, tunicMat, {
    name: 'ear_R',
    position: [-0.125, 0.145, -0.01],
    rotation: [-0.08, -0.14, 0.86],
    scale: [-1, 1, 1],
    outlineColor: pal.outline,
  });

  // Single central dark-green crown peak (matches 1-point center silhouette in Front & Back)
  const spireLeafGeo = makeSculptedLeaf('flora_spire_v2', {
    length: 0.165,
    width: 0.095,
    thickness: 0.022,
    arch: 0.024,
    cup: 0.012,
    widthSegs: 2,
    lengthSegs: 3,
  });
  headGroup.add(
    createToonPart(spireLeafGeo, hoodMat, {
      name: 'HoodTopSpire',
      position: [0, 0.188, -0.028],
      rotation: [-0.28, 0, 0],
      outlineColor: pal.outline,
    }),
  );

  // Touca dupla swept-down rear overlapping cowl folds tucked along mid-back of hood (no extra crown horns)
  const backFoldGeo = makeSculptedLeaf('flora_double_hood_fold_v2', {
    length: 0.21,
    width: 0.135,
    thickness: 0.028,
    arch: 0.045,
    cup: 0.02,
    widthSegs: 2,
    lengthSegs: 3,
  });
  headGroup.add(
    createToonPart(backFoldGeo, hoodMat, {
      name: 'DoubleHood_L',
      position: [0.068, 0.076, -0.152],
      rotation: [-2.08, 0.28, -0.26],
      scale: [1.05, 0.88, 1],
      outlineColor: pal.outline,
    }),
    createToonPart(backFoldGeo, hoodMat, {
      name: 'DoubleHood_R',
      position: [-0.068, 0.076, -0.152],
      rotation: [-2.08, -0.28, 0.26],
      scale: [1.05, 0.88, 1],
      outlineColor: pal.outline,
    }),
  );

  headGroup.add(earL, earR);
  body.add(headGroup);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.set(0, 0.44, 0.34);

  return {
    head: headGroup,
    bulbOrBack: shoulderGroup,
    weaponArm: armL,
    armL,
    armR,
    earL,
    earR,
    tailSegments: [],
    eyeL: face.eyeL,
    eyeR: face.eyeR,
    faintMarks: face.faintMarks,
    faceMesh: face.faceMesh,
    faceMaterials: face.faceMaterials,
    fxRing,
  };
}

function makeVineBandV3(
  cacheKey: string,
  phaseOffset: number,
  radiusX: number,
  radiusZ: number,
): THREE.BufferGeometry {
  const pts: [number, number, number][] = [];
  const segs = 10;
  for (let i = 0; i <= segs; i++) {
    const t = (i / segs) * Math.PI * 2;
    const braidR = 1 + 0.045 * Math.sin(t * 5 + phaseOffset);
    const braidY = 0.015 * Math.cos(t * 5 + phaseOffset);
    pts.push([
      Math.sin(t) * radiusX * braidR,
      braidY,
      Math.cos(t) * radiusZ * braidR,
    ]);
  }
  return makeTaperedTube(cacheKey, pts, {
    radiusStart: 0.018,
    radiusEnd: 0.018,
    tubularSegs: 10,
    radialSegs: 3,
    outwardNormals: true,
  });
}

function makeVinePlaitLinkGeo(cacheKey: string): THREE.BufferGeometry {
  return getCachedGeometry(cacheKey, () => {
    const geom = new THREE.SphereGeometry(0.024, 4, 3);
    geom.scale(0.85, 1.35, 0.72);
    return geom;
  });
}

/**
 * Cipoalho 3★ — Forma de Ápice (`formLevel >= 3`):
 * - Tall dark-green crown leaf + ring of smaller crown leaves + golden spores/buds (#E8A317 / #FACC15)
 * - Vine headband & long braided vine plait hanging down the back
 * - Mint-cream face (#DCFCE7) with golden diamond forehead gem
 * - Layered leaf shoulder pauldrons with golden spore drops
 * - Braided vine waist belt with green gem, dark graphite gloves
 * - Layered leaf skirt + trailing leaf mantle down the back
 * - Dark brown root boots (#5C3A21) grounded at Y = 0
 */
export function buildFloraCrestV3({
  body,
  spawnPoint,
  legs,
  primaryColor,
  accentColor,
}: ModelBuildContext): ModelBuildOutput {
  const isIncap = primaryColor.toLowerCase() === '#64748b';
  const pal: CreaturePalette = {
    base: isIncap ? primaryColor : '#23A447',
    shadow: isIncap ? accentColor : '#1B7E3E',
    highlight: isIncap ? '#cbd5e1' : '#DCFCE7',
    glow: isIncap ? '#94a3b8' : '#FACC15',
    outline: '#181426',
  };

  const tunicMat = toonMat(pal.base, undefined, 0, true);
  const hoodMat = toonMat(pal.shadow, undefined, 0, true);
  const faceMat = toonMat(pal.highlight, undefined, 0, false);
  const gemMat = toonMat(
    pal.glow,
    isIncap ? undefined : '#E8A317',
    isIncap ? 0 : 0.45,
    true,
  );
  const sporeBudMat = toonMat(
    isIncap ? '#94a3b8' : '#E8A317',
    isIncap ? undefined : '#FACC15',
    isIncap ? 0 : 0.36,
    true,
  );
  const beltGemMat = toonMat(
    isIncap ? '#94a3b8' : '#4ADE80',
    isIncap ? undefined : '#22C55E',
    isIncap ? 0 : 0.45,
    true,
  );
  const gloveMat = toonMat(isIncap ? '#334155' : '#1F2937', undefined, 0, true);
  const vineMat = toonMat(isIncap ? '#475569' : '#6C472B', undefined, 0, true);
  const bootMat = toonMat(isIncap ? '#475569' : '#5C3A21', undefined, 0, true);

  // 1. Dark brown root boots (#5C3A21) grounded at Y = 0
  const bootGeo = makeSculptedLathe(
    'flora_root_boot_v3',
    [
      [0.01, 0.0],
      [0.076, 0.006],
      [0.07, 0.046],
      [0.058, 0.114],
      [0.01, 0.126],
    ],
    (x, y, z) => {
      const toe = y < 0.058 && z > 0 ? z * 1.52 + 0.024 : z * 1.04;
      const rootFlare = y < 0.02 ? 1.06 : 1.0;
      return [x * 0.94 * rootFlare, y, toe];
    },
    8,
  );
  const rootRidgeGeo = makeBlob(0.016, 0.022, 0.032, 3, 2);
  const makeRootBoot = (x: number, rotY: number, side: 'L' | 'R') => {
    const boot = createToonPart(bootGeo, bootMat, {
      name: `RootBoot_${side}`,
      position: [x, 0, 0.015],
      rotation: [0, rotY, 0],
      outlineColor: pal.outline,
    });
    const sign = side === 'L' ? 1 : -1;
    boot.add(
      createToonPart(rootRidgeGeo, bootMat, {
        position: [sign * 0.038, 0.022, 0.055],
        rotation: [0.15, sign * 0.35, 0],
        outline: false,
      }),
      createToonPart(rootRidgeGeo, bootMat, {
        position: [-sign * 0.028, 0.022, 0.058],
        rotation: [0.15, -sign * 0.25, 0],
        outline: false,
      }),
    );
    return boot;
  };
  const footL = makeRootBoot(0.092, 0.08, 'L');
  const footR = makeRootBoot(-0.092, -0.08, 'R');
  body.add(footL, footR);
  legs.push(footL, footR);

  // 2. Core A-line tunic + layered leaf skirt
  const tunicGeo = makeSculptedLathe(
    'flora_tunic_v3',
    [
      [0.012, 0.0],
      [0.242, 0.014],
      [0.2, 0.118],
      [0.144, 0.218],
      [0.148, 0.335],
      [0.108, 0.388],
      [0.012, 0.394],
    ],
    (x, y, z) => [x * 1.02, y, z * 0.92],
    8,
  );
  body.add(
    createToonPart(tunicGeo, tunicMat, {
      name: 'Torso',
      position: [0, 0.088, 0],
      outlineColor: pal.outline,
    }),
  );

  // Layered leaf skirt around hips/waist
  const skirtLeafGeo = makeSculptedLeaf('flora_skirt_leaf_v3', {
    length: 0.22,
    width: 0.122,
    thickness: 0.022,
    arch: 0.028,
    cup: 0.014,
    widthSegs: 1,
    lengthSegs: 2,
  });
  const skirtGroup = new THREE.Group();
  skirtGroup.name = 'LeafSkirt_V3';
  skirtGroup.position.set(0, 0.305, 0);
  const skirtCount = 5;
  for (let i = 0; i < skirtCount; i++) {
    const angle = (i / skirtCount) * Math.PI * 2;
    const isFrontOrBack = Math.abs(Math.cos(angle)) > 0.7;
    const pivot = new THREE.Group();
    pivot.rotation.y = angle;
    pivot.add(
      createToonPart(skirtLeafGeo, i % 2 === 0 ? hoodMat : tunicMat, {
        name: `SkirtLeaf_Lower_${i}`,
        position: [0, -0.015, 0.142],
        rotation: [2.56, 0, 0],
        scale: [isFrontOrBack ? 1.12 : 1.02, 1.0, 1],
        outlineColor: pal.outline,
      }),
    );
    skirtGroup.add(pivot);
  }
  // Upper overlapping skirt petals at front & sides
  for (const [idx, ang] of [0, 1.15, -1.15].entries()) {
    const pivot = new THREE.Group();
    pivot.rotation.y = ang;
    pivot.add(
      createToonPart(skirtLeafGeo, tunicMat, {
        name: `SkirtLeaf_Upper_${idx}`,
        position: [0, 0.005, 0.15],
        rotation: [2.42, 0, 0],
        scale: [0.88, 0.74, 1],
        outlineColor: pal.outline,
      }),
    );
    skirtGroup.add(pivot);
  }
  body.add(skirtGroup);

  // 3. Braided vine waist belt with green gem
  const beltGroup = new THREE.Group();
  beltGroup.name = 'VineBelt_V3';
  beltGroup.position.set(0, 0.314, 0);
  beltGroup.add(
    createToonPart(
      makeVineBandV3('flora_braid_a_v3', 0, 0.158, 0.144),
      vineMat,
      { position: [0, 0.008, 0], outlineColor: pal.outline },
    ),
    createToonPart(
      makeVineBandV3('flora_braid_b_v3', Math.PI, 0.158, 0.144),
      vineMat,
      { position: [0, -0.008, 0], outlineColor: pal.outline },
    ),
  );
  const beltGemGeo = makeExtrudedShape(
    'flora_belt_green_gem_v3',
    makeDiamondShapeV2(0.028, 0.036),
    0.016,
    0.003,
    1,
  );
  beltGroup.add(
    createToonPart(beltGemGeo, beltGemMat, {
      name: 'BeltGreenGem',
      position: [0, 0.0, 0.152],
      outlineColor: pal.outline,
    }),
  );
  body.add(beltGroup);

  // 4. Layered leaf shoulder pauldrons with golden spore drops + trailing leaf mantle down the back
  const shoulderGroup = new THREE.Group();
  shoulderGroup.name = 'CrestGroup';
  shoulderGroup.position.set(0, 0.456, 0);

  const upperPetalGeo = makeSculptedLeaf('flora_mantle_upper_v3', {
    length: 0.22,
    width: 0.114,
    thickness: 0.022,
    arch: 0.03,
    cup: 0.014,
    widthSegs: 1,
    lengthSegs: 2,
  });
  const lowerPetalGeo = makeSculptedLeaf('flora_mantle_lower_v3', {
    length: 0.26,
    width: 0.124,
    thickness: 0.022,
    arch: 0.026,
    cup: 0.014,
    widthSegs: 1,
    lengthSegs: 2,
  });
  const trailingCapeGeo = makeSculptedLeaf('flora_trailing_mantle_v3', {
    length: 0.39,
    width: 0.148,
    thickness: 0.024,
    arch: 0.032,
    cup: 0.018,
    widthSegs: 1,
    lengthSegs: 3,
  });
  const sporeDropGeo = makeBlob(0.017, 0.024, 0.017, 3, 3);

  // Front overlapping collar leaves
  shoulderGroup.add(
    createToonPart(upperPetalGeo, tunicMat, {
      name: 'Mantle_Front_Center',
      position: [0, 0.008, 0.088],
      rotation: [2.44, 0, 0],
      scale: [0.98, 0.74, 1],
      outlineColor: pal.outline,
    }),
    createToonPart(lowerPetalGeo, hoodMat, {
      name: 'Mantle_Front_L',
      position: [0.072, 0.002, 0.072],
      rotation: [2.22, 0.22, -0.5],
      scale: [0.9, 0.78, 1],
      outlineColor: pal.outline,
    }),
    createToonPart(lowerPetalGeo, hoodMat, {
      name: 'Mantle_Front_R',
      position: [-0.072, 0.002, 0.072],
      rotation: [2.22, -0.22, 0.5],
      scale: [0.9, 0.78, 1],
      outlineColor: pal.outline,
    }),
  );

  // Layered leaf shoulder pauldrons + golden spore drops
  for (const sx of [-1, 1]) {
    const side = sx > 0 ? 'L' : 'R';
    shoulderGroup.add(
      createToonPart(upperPetalGeo, tunicMat, {
        name: `Pauldron_Upper_${side}`,
        position: [sx * 0.082, 0.018, 0.018],
        rotation: [0.08, -sx * 0.16, -sx * 1.82],
        scale: [1.02, 0.98, 1],
        outlineColor: pal.outline,
      }),
      createToonPart(lowerPetalGeo, hoodMat, {
        name: `Pauldron_Lower_${side}`,
        position: [sx * 0.092, -0.006, -0.016],
        rotation: [-0.12, -sx * 0.12, -sx * 2.02],
        scale: [1.06, 1.02, 1],
        outlineColor: pal.outline,
      }),
      // Golden spore drops hanging under/near pauldron tips
      createToonPart(sporeDropGeo, gemMat, {
        name: `ShoulderSpore_Outer_${side}`,
        position: [sx * 0.255, -0.088, 0.016],
        outline: false,
      }),
      createToonPart(sporeDropGeo, sporeBudMat, {
        name: `ShoulderSpore_Inner_${side}`,
        position: [sx * 0.205, -0.056, 0.048],
        scale: [0.85, 0.85, 0.85],
        outline: false,
      }),
    );
  }

  // Trailing leaf mantle down the back
  shoulderGroup.add(
    createToonPart(trailingCapeGeo, hoodMat, {
      name: 'TrailingMantle_Center',
      position: [0, 0.012, -0.1],
      rotation: [-2.78, 0, 0],
      scale: [1.18, 1.08, 1],
      outlineColor: pal.outline,
    }),
    createToonPart(trailingCapeGeo, hoodMat, {
      name: 'TrailingMantle_L',
      position: [0.082, 0.004, -0.084],
      rotation: [-2.72, 0.28, -0.26],
      scale: [0.96, 0.98, 1],
      outlineColor: pal.outline,
    }),
    createToonPart(trailingCapeGeo, hoodMat, {
      name: 'TrailingMantle_R',
      position: [-0.082, 0.004, -0.084],
      rotation: [-2.72, -0.28, 0.26],
      scale: [0.96, 0.98, 1],
      outlineColor: pal.outline,
    }),
    createToonPart(upperPetalGeo, tunicMat, {
      name: 'Cape_Top_Center',
      position: [0, 0.022, -0.092],
      rotation: [-2.28, 0, 0],
      scale: [1.0, 0.85, 1],
      outlineColor: pal.outline,
    }),
    createToonPart(upperPetalGeo, tunicMat, {
      name: 'Cape_Top_L',
      position: [0.072, 0.016, -0.07],
      rotation: [-2.2, 0.36, -0.38],
      scale: [0.92, 0.82, 1],
      outlineColor: pal.outline,
    }),
    createToonPart(upperPetalGeo, tunicMat, {
      name: 'Cape_Top_R',
      position: [-0.072, 0.016, -0.07],
      rotation: [-2.2, -0.36, 0.38],
      scale: [0.92, 0.82, 1],
      outlineColor: pal.outline,
    }),
  );
  body.add(shoulderGroup);

  // 5. Arms with dark graphite gloves & coiled vine wrist bracelets
  const braceletCoilGeo = getCachedGeometry('flora_vine_bracelet_snug_v3', () => {
    const tor = new THREE.TorusGeometry(0.036, 0.009, 4, 8);
    tor.rotateX(Math.PI / 2);
    return tor;
  });

  const makeArmV3 = (x: number, sideName: 'arm_L' | 'arm_R', sign: number) => {
    const arm = new THREE.Group();
    arm.name = sideName;
    arm.position.set(x, 0.432, 0.006);

    const sleeveGeo = makeTaperedTube(
      `flora_sleeve_v3_${sign > 0 ? 'L' : 'R'}`,
      [
        [0, 0, 0],
        [sign * 0.074, -0.056, 0.006],
        [sign * 0.136, -0.104, 0.012],
      ],
      {
        radiusStart: 0.044,
        radiusEnd: 0.036,
        tubularSegs: 5,
        radialSegs: 6,
        outwardNormals: true,
      },
    );
    arm.add(createToonPart(sleeveGeo, gloveMat, { outlineColor: pal.outline }));

    arm.add(
      createToonPart(braceletCoilGeo, vineMat, {
        name: `VineBracelet_${sideName}`,
        position: [sign * 0.118, -0.09, 0.01],
        rotation: [0.1, 0, sign * 0.88],
        outlineColor: pal.outline,
      }),
    );

    // Dark graphite gloves (#1F2937)
    arm.add(
      createToonPart(makeBlob(0.048, 0.048, 0.048, 6, 5), gloveMat, {
        name: `GraphiteGlove_${sideName}`,
        position: [sign * 0.15, -0.116, 0.013],
        outlineColor: pal.outline,
      }),
    );
    body.add(arm);
    return arm;
  };
  const armL = makeArmV3(0.118, 'arm_L', 1);
  const armR = makeArmV3(-0.118, 'arm_R', -1);

  // 6. Head: Mint-cream face (#DCFCE7), botanical hood, golden diamond forehead gem,
  //    vine headband, long braided vine plait, tall crown leaf + ring of smaller crown leaves + golden spores
  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';
  headGroup.position.set(0, 0.648, 0.01);

  const headSculpt = {
    cheekFullness: 0.12,
    snoutPull: 0.028,
    jawTaper: 0.12,
    browRidge: 0.02,
    crownLift: 0.03,
  };
  headGroup.add(
    createToonPart(
      makeSculptedHead('flora_v3_smooth', 0.194, 0.184, 0.184, headSculpt, 8, 6),
      faceMat,
      { outlineColor: pal.outline },
    ),
  );

  const face = createDrawnFaceRig(headGroup, {
    archetype: 'flora_crest',
    rx: 0.194,
    ry: 0.184,
    rz: 0.184,
    sculptOpts: headSculpt,
    offsetY: -0.018,
    offsetZ: 0.002,
    pad: 1.012,
  });

  headGroup.add(
    createToonPart(
      makeBotanicalHoodGeoV2('inner_cowl_v3', 0.212, 0.2, 0.204, 0.042),
      hoodMat,
      { outlineColor: pal.outline },
    ),
  );
  headGroup.add(
    createToonPart(makeOuterDoubleHoodGeoV2(), hoodMat, {
      name: 'OuterDoubleHood',
      outlineColor: pal.outline,
    }),
  );

  // Golden diamond forehead gem
  const gemGeo = makeExtrudedShape(
    'flora_gem_gold_v3_flush',
    makeDiamondShapeV2(0.038, 0.062),
    0.018,
    0.004,
    1,
  );
  headGroup.add(
    createToonPart(gemGeo, gemMat, {
      name: 'GoldenGem3Star',
      position: [0, 0.118, 0.17],
      rotation: [-0.34, 0, 0],
      outlineColor: pal.outline,
    }),
  );

  // Vine headband wrapping around upper brow/hood
  const headbandGroup = new THREE.Group();
  headbandGroup.name = 'VineHeadband';
  headbandGroup.position.set(0, 0.135, -0.012);
  headbandGroup.rotation.set(0.24, 0, 0);
  headbandGroup.add(
    createToonPart(
      makeVineBandV3('flora_headband_a_v3', 0, 0.205, 0.202),
      vineMat,
      { position: [0, 0.004, 0], outlineColor: pal.outline },
    ),
  );
  headGroup.add(headbandGroup);

  // Long braided vine plait hanging down the back
  const plaitGroup = new THREE.Group();
  plaitGroup.name = 'BraidedVinePlait';
  const plaitLinkGeo = makeVinePlaitLinkGeo('flora_vine_plait_link_v3');
  const plaitSteps = 7;
  for (let i = 0; i < plaitSteps; i++) {
    const t = i / (plaitSteps - 1);
    const y = 0.04 - t * 0.46;
    const z = -0.205 - Math.sin(t * Math.PI * 0.85) * 0.042;
    const xOff = (i % 2 === 0 ? 1 : -1) * 0.013 * (1 - t * 0.35);
    const scale = 1.0 - t * 0.32;
    plaitGroup.add(
      createToonPart(plaitLinkGeo, vineMat, {
        name: `VinePlaitLink_${i}`,
        position: [xOff, y, z],
        rotation: [0.18, 0, (i % 2 === 0 ? 1 : -1) * 0.28],
        scale: [scale, scale, scale],
        outlineColor: pal.outline,
      }),
    );
  }
  // Golden spore bud tip at end of braided vine plait
  plaitGroup.add(
    createToonPart(sporeDropGeo, gemMat, {
      name: 'VinePlaitTipSpore',
      position: [0, -0.445, -0.215],
      scale: [0.85, 0.9, 0.85],
      outline: false,
    }),
  );
  headGroup.add(plaitGroup);

  // Tall dark-green crown leaf (#1B7E3E)
  const tallCrownLeafGeo = makeSculptedLeaf('flora_tall_crown_v3', {
    length: 0.285,
    width: 0.112,
    thickness: 0.024,
    arch: 0.026,
    cup: 0.014,
    widthSegs: 1,
    lengthSegs: 3,
  });
  headGroup.add(
    createToonPart(tallCrownLeafGeo, hoodMat, {
      name: 'CrownLeaf_Tall',
      position: [0, 0.205, -0.025],
      rotation: [-0.18, 0, 0],
      outlineColor: pal.outline,
    }),
  );

  // Ring of smaller crown leaves + golden spores/buds around the crown
  const smallCrownLeafGeo = makeSculptedLeaf('flora_small_crown_v3', {
    length: 0.145,
    width: 0.068,
    thickness: 0.018,
    arch: 0.022,
    cup: 0.01,
    widthSegs: 1,
    lengthSegs: 2,
  });
  const crownSporeGeo = makeBlob(0.017, 0.022, 0.017, 3, 3);
  const crownRingCount = 6;
  for (let i = 0; i < crownRingCount; i++) {
    const angle = (i / crownRingCount) * Math.PI * 2 + Math.PI / 6;
    const pivot = new THREE.Group();
    pivot.rotation.y = angle;
    pivot.add(
      createToonPart(smallCrownLeafGeo, i % 2 === 0 ? hoodMat : tunicMat, {
        name: `CrownRingLeaf_${i}`,
        position: [0, 0.192, 0.064],
        rotation: [0.58, 0, 0],
        outlineColor: pal.outline,
      }),
      createToonPart(crownSporeGeo, i % 2 === 0 ? gemMat : sporeBudMat, {
        name: `CrownSpore_${i}`,
        position: [0, 0.268, 0.105],
        outline: false,
      }),
    );
    headGroup.add(pivot);
  }

  // Large V leaf ears (#23A447)
  const earLeafGeo = makeSculptedLeaf('flora_ear_v3', {
    length: 0.315,
    width: 0.128,
    thickness: 0.024,
    arch: 0.018,
    cup: 0.012,
    widthSegs: 1,
    lengthSegs: 2,
  });
  const earL = createToonPart(earLeafGeo, tunicMat, {
    name: 'ear_L',
    position: [0.128, 0.145, -0.01],
    rotation: [-0.08, 0.14, -0.88],
    outlineColor: pal.outline,
  });
  const earR = createToonPart(earLeafGeo, tunicMat, {
    name: 'ear_R',
    position: [-0.128, 0.145, -0.01],
    rotation: [-0.08, -0.14, 0.88],
    scale: [-1, 1, 1],
    outlineColor: pal.outline,
  });

  headGroup.add(earL, earR);
  body.add(headGroup);

  const fxRing = createFxRing(pal.glow);
  body.add(fxRing);
  spawnPoint.set(0, 0.44, 0.34);

  return {
    head: headGroup,
    bulbOrBack: shoulderGroup,
    weaponArm: armL,
    armL,
    armR,
    earL,
    earR,
    tailSegments: [],
    eyeL: face.eyeL,
    eyeR: face.eyeR,
    faintMarks: face.faintMarks,
    faceMesh: face.faceMesh,
    faceMaterials: face.faceMaterials,
    fxRing,
  };
}
