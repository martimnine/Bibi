import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { disposeObject3D } from '../../../three/disposeObject3D';
import {
  computeVisibleCrowdAssignments,
  getCharacterDef,
  type CrowdSeatAssignment,
} from '../../../game/rules';
import type { OwnedUnit, StageId } from '../../../types/game';

let cachedSeatingPromise: Promise<THREE.Group | null> | null = null;
function loadSeatingGlb(): Promise<THREE.Group | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (cachedSeatingPromise) return cachedSeatingPromise;
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath('/draco/');
  loader.setDRACOLoader(draco);
  cachedSeatingPromise = new Promise((resolve) => {
    loader.load(
      '/assets/models/arena_seating.glb',
      (gltf) => resolve(gltf.scene),
      undefined,
      () => resolve(null),
    );
  });
  return cachedSeatingPromise;
}

export interface ArenaCrowds3DProps {
  stageId: StageId;
  maxUnlockedIndex?: number;
  alliedCrowdCount?: number;
  enemyCrowdCount?: number;
  teamUnitIds?: string[];
  ownedUnits?: OwnedUnit[];
  boardW: number;
  boardD: number;
  isSoftwareGl?: boolean;
}

const SEATS_PER_ROW = 12;
const SEATS_PER_SIDE = SEATS_PER_ROW * 2;
const NO_RAYCAST = () => null;

// Shared lightweight geometries (allocated once)
const GEO = {
  bodySphere: new THREE.SphereGeometry(0.11, 8, 7),
  bodyCyl: new THREE.CylinderGeometry(0.08, 0.1, 0.18, 7),
  headSphere: new THREE.SphereGeometry(0.085, 8, 7),
  limbCyl: new THREE.CylinderGeometry(0.024, 0.02, 0.1, 5),
  capCone: new THREE.ConeGeometry(0.145, 0.105, 8),
  capPointed: new THREE.ConeGeometry(0.115, 0.16, 7),
  flatDisc: new THREE.CylinderGeometry(0.115, 0.115, 0.03, 8),
  smallBox: new THREE.BoxGeometry(0.07, 0.07, 0.07),
  eyeDot: new THREE.SphereGeometry(0.018, 5, 5),
  eyeWhite: new THREE.SphereGeometry(0.026, 6, 5),
  wingTri: new THREE.BoxGeometry(0.11, 0.095, 0.02),
  flagPole: new THREE.CylinderGeometry(0.008, 0.008, 0.24, 5),
  flagCloth: new THREE.BoxGeometry(0.11, 0.075, 0.012),
  scarfTorus: new THREE.TorusGeometry(0.075, 0.022, 5, 10),
  glassesRing: new THREE.TorusGeometry(0.026, 0.006, 4, 8),
  shellSpiral: new THREE.CylinderGeometry(0.105, 0.105, 0.075, 9),
  hornCone: new THREE.ConeGeometry(0.022, 0.075, 5),
  capeBox: new THREE.BoxGeometry(0.16, 0.14, 0.03),
};

const MAT_CACHE = new Map<string, THREE.MeshToonMaterial>();
function toon(hex: string, emissive?: string): THREE.MeshToonMaterial {
  const key = `${hex}:${emissive ?? ''}`;
  const existing = MAT_CACHE.get(key);
  if (existing) return existing;
  const mat = new THREE.MeshToonMaterial({
    color: hex,
    ...(emissive ? { emissive, emissiveIntensity: 0.55 } : {}),
  });
  MAT_CACHE.set(key, mat);
  return mat;
}

const SpectatorFigure: React.FC<{
  assignment: CrowdSeatAssignment;
  x: number;
  y: number;
  z: number;
  rotY: number;
  animate: boolean;
  agitation: number;
  registerRef: (idx: number, el: THREE.Group | null) => void;
  globalIdx: number;
}> = React.memo(
  ({ assignment, x, y, z, rotY, animate, agitation, registerRef, globalIdx }) => {
    const v = assignment.accessoryVariant;
    const poseOffset =
      assignment.poseVariant === 1 ? 0.08 : assignment.poseVariant === 2 ? -0.08 : 0;

    const renderLimbs = (colorHex: string, armUpRight = false, armUpBoth = false) => (
      <group>
        <mesh geometry={GEO.limbCyl} material={toon(colorHex)} position={[-0.045, 0.03, 0.02]} raycast={NO_RAYCAST} />
        <mesh geometry={GEO.limbCyl} material={toon(colorHex)} position={[0.045, 0.03, 0.02]} raycast={NO_RAYCAST} />
        <mesh
          geometry={GEO.limbCyl}
          material={toon(colorHex)}
          position={[-0.1, armUpBoth ? 0.19 : 0.12, 0.01]}
          rotation={[0, 0, armUpBoth ? 2.5 : 0.5]}
          raycast={NO_RAYCAST}
        />
        <mesh
          geometry={GEO.limbCyl}
          material={toon(colorHex)}
          position={[0.1, armUpRight || armUpBoth ? 0.19 : 0.12, 0.01]}
          rotation={[0, 0, armUpRight || armUpBoth ? -2.5 : -0.5]}
          raycast={NO_RAYCAST}
        />
      </group>
    );

    const armUpRight = assignment.poseVariant === 1;
    const armUpBoth = assignment.poseVariant === 2;

    const renderSpecies = () => {
      switch (assignment.speciesId) {
        // 1. Torcida do Farol — Pingo-de-Cera
        case 'pingo_cera':
          return (
            <group>
              {renderLimbs('#F5B041', armUpRight, armUpBoth)}
              <mesh geometry={GEO.bodySphere} material={toon('#F5B041')} position={[0, 0.11, 0]} scale={[1.02, 1.12, 0.95]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.headSphere} material={toon('#F5B041')} position={[0, 0.22, 0]} scale={[0.92, 1.08, 0.92]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.glassesRing} material={toon('#D4AC0D')} position={[-0.032, 0.23, 0.075]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.glassesRing} material={toon('#D4AC0D')} position={[0.032, 0.23, 0.075]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#1e1b2e')} position={[-0.032, 0.23, 0.072]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#1e1b2e')} position={[0.032, 0.23, 0.072]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.hornCone} material={toon('#FEF9E7', '#f97316')} position={[0, 0.34, 0]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.smallBox} material={toon(v === 0 ? '#16a34a' : '#dc2626')} position={[0, 0.295, 0.03]} scale={[1.15, 0.45, 0.45]} raycast={NO_RAYCAST} />
            </group>
          );

        // 2. Torcida do Farol — Caramujo-Caderno
        case 'caramujo_caderno':
          return (
            <group>
              {renderLimbs('#C99345', armUpRight, armUpBoth)}
              <mesh geometry={GEO.bodyCyl} material={toon('#C99345')} position={[0, 0.1, 0]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.headSphere} material={toon('#C99345')} position={[0, 0.21, 0.02]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.shellSpiral} material={toon(v === 0 ? '#E6D8B8' : '#C99345')} position={[0, 0.15, -0.08]} rotation={[0, 0, Math.PI / 2]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.scarfTorus} material={toon(v === 0 ? '#3b82f6' : '#fb7185')} position={[0, 0.16, 0.01]} rotation={[Math.PI / 2, 0, 0]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.hornCone} material={toon('#C99345')} position={[-0.04, 0.3, 0.04]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.hornCone} material={toon('#C99345')} position={[0.04, 0.3, 0.04]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeWhite} material={toon('#F9F4E3')} position={[-0.04, 0.33, 0.05]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeWhite} material={toon('#F9F4E3')} position={[0.04, 0.33, 0.05]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#1e1b2e')} position={[-0.04, 0.33, 0.072]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#1e1b2e')} position={[0.04, 0.33, 0.072]} raycast={NO_RAYCAST} />
            </group>
          );

        // 3. Torcida do Farol — Broto-Sino
        case 'broto_sino':
          return (
            <group>
              {renderLimbs('#7c9a45', armUpRight, armUpBoth)}
              <mesh geometry={GEO.bodySphere} material={toon('#7c9a45')} position={[0, 0.12, 0]} scale={[0.98, 1.18, 0.96]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.capCone} material={toon('#3f6212')} position={[0, 0.25, 0]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.hornCone} material={toon('#4d7c0f')} position={[v === 1 ? -0.025 : 0, 0.32, 0]} rotation={[0, 0, v === 1 ? 0.3 : 0]} raycast={NO_RAYCAST} />
              {v === 1 && (
                <mesh geometry={GEO.hornCone} material={toon('#4d7c0f')} position={[0.025, 0.32, 0]} rotation={[0, 0, -0.35]} raycast={NO_RAYCAST} />
              )}
              <mesh geometry={GEO.scarfTorus} material={toon(v === 0 ? '#fef3c7' : '#60a5fa')} position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#1e1b2e')} position={[-0.035, 0.2, 0.095]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#1e1b2e')} position={[0.035, 0.2, 0.095]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#f472b6')} position={[-0.055, 0.18, 0.088]} scale={[0.9, 0.7, 0.7]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#f472b6')} position={[0.055, 0.18, 0.088]} scale={[0.9, 0.7, 0.7]} raycast={NO_RAYCAST} />
              <group position={[0.11, 0.19, 0.03]}>
                <mesh geometry={GEO.flagPole} material={toon('#78350f')} raycast={NO_RAYCAST} />
                <mesh geometry={GEO.flagCloth} material={toon('#E8A317')} position={[0.05, 0.08, 0]} raycast={NO_RAYCAST} />
              </group>
            </group>
          );

        // 4. Torcida do Farol — Seixo-Lanterna
        case 'seixo_lanterna':
          return (
            <group>
              {renderLimbs('#C4B8A8', armUpRight, armUpBoth)}
              <mesh geometry={GEO.bodySphere} material={toon('#C4B8A8')} position={[0, 0.13, 0]} scale={[1.08, 1.25, 0.96]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.smallBox} material={toon(v === 0 ? '#65a30d' : '#166534')} position={[-0.085, 0.21, 0]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.smallBox} material={toon(v === 0 ? '#65a30d' : '#166534')} position={[0.085, 0.21, 0]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeWhite} material={toon('#F9F4E3')} position={[-0.035, 0.22, 0.082]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeWhite} material={toon('#F9F4E3')} position={[0.035, 0.22, 0.082]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#1e1b2e')} position={[-0.035, 0.22, 0.102]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#1e1b2e')} position={[0.035, 0.22, 0.102]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.flagPole} material={toon('#78350f')} position={[0.11, 0.16, 0.04]} rotation={[0.4, 0, -0.4]} scale={[1, 0.65, 1]} raycast={NO_RAYCAST} />
              <mesh geometry={v === 0 ? GEO.bodySphere : GEO.smallBox} material={toon('#f59e0b', '#fbbf24')} position={[0.14, 0.13, 0.07]} scale={v === 0 ? [0.42, 0.5, 0.42] : [0.75, 1.05, 0.75]} raycast={NO_RAYCAST} />
            </group>
          );

        // 5. Torcida do Farol — Corujinha-Lente
        case 'corujinha_lente':
          return (
            <group>
              {renderLimbs('#d97706', armUpRight, armUpBoth)}
              <mesh geometry={GEO.bodySphere} material={toon('#4E6073')} position={[0, 0.13, 0]} scale={[0.98, 1.28, 0.92]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.bodySphere} material={toon('#F9F4E3')} position={[0, 0.12, 0.042]} scale={[0.68, 0.88, 0.6]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.wingTri} material={toon('#4E6073')} position={[-0.11, 0.14, 0]} rotation={[0, 0, armUpBoth ? 0.9 : 0.2]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.wingTri} material={toon('#4E6073')} position={[0.11, 0.14, 0]} rotation={[0, 0, armUpRight || armUpBoth ? -0.9 : -0.2]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.flatDisc} material={toon(v === 0 ? '#3E6847' : '#d97706')} position={[0, 0.265, -0.01]} rotation={[-0.2, 0, 0]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeWhite} material={toon('#F9F4E3')} position={[-0.036, 0.21, 0.075]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeWhite} material={toon('#F9F4E3')} position={[0.036, 0.21, 0.075]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#1e1b2e')} position={[-0.036, 0.21, 0.095]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#1e1b2e')} position={[0.036, 0.21, 0.095]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.hornCone} material={toon('#f59e0b')} position={[0, 0.185, 0.105]} rotation={[Math.PI / 2, 0, 0]} scale={[0.7, 0.55, 0.7]} raycast={NO_RAYCAST} />
              {v === 1 && (
                <mesh geometry={GEO.smallBox} material={toon('#88C5E3')} position={[0, 0.135, 0.098]} scale={[1.15, 0.55, 0.5]} raycast={NO_RAYCAST} />
              )}
            </group>
          );

        // 6. Torcida dos Invasores — Cogumelo-Trombeta
        case 'cogumelo_trombeta':
          return (
            <group>
              {renderLimbs('#DED5C5', armUpRight, armUpBoth)}
              <mesh geometry={GEO.bodyCyl} material={toon('#DED5C5')} position={[0, 0.12, 0]} scale={[0.75, 1.2, 0.75]} raycast={NO_RAYCAST} />
              <mesh geometry={v === 0 ? GEO.capCone : GEO.capPointed} material={toon('#3A2E4C')} position={[0, 0.265, 0]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon(v === 0 ? '#82D83C' : '#9F224E')} position={[0.06, 0.255, 0.05]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon(v === 0 ? '#82D83C' : '#9F224E')} position={[-0.06, 0.255, -0.04]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.scarfTorus} material={toon('#3A2E4C')} position={[0, 0.165, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#111827')} position={[-0.025, 0.215, 0.065]} scale={[0.8, 0.8, 0.8]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#111827')} position={[0.025, 0.215, 0.065]} scale={[0.8, 0.8, 0.8]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.glassesRing} material={toon('#DED5C5')} position={[0, 0.188, 0.08]} raycast={NO_RAYCAST} />
            </group>
          );

        // 7. Torcida dos Invasores — Sapo-Berrante
        case 'sapo_berrante':
          return (
            <group>
              {renderLimbs('#4d5e36', armUpRight, armUpBoth)}
              <mesh geometry={GEO.bodySphere} material={toon('#4d5e36')} position={[0, 0.11, 0]} scale={[1.18, 0.92, 1.02]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.bodySphere} material={toon('#ea580c', '#f97316')} position={[0, 0.11, 0.08]} scale={v === 1 ? [0.92, 0.8, 0.72] : [0.68, 0.58, 0.52]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.flatDisc} material={toon(v === 0 ? '#dc2626' : '#7e22ce')} position={[0, 0.195, 0]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeWhite} material={toon('#fef08a')} position={[-0.052, 0.215, 0.065]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeWhite} material={toon('#fef08a')} position={[0.052, 0.215, 0.065]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#1e1b2e')} position={[-0.052, 0.215, 0.086]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#1e1b2e')} position={[0.052, 0.215, 0.086]} raycast={NO_RAYCAST} />
            </group>
          );

        // 8. Torcida dos Invasores — Fagulha-Roxa
        case 'fagulha_roxa':
          return (
            <group>
              {renderLimbs('#4B1E5A', armUpRight, armUpBoth)}
              <mesh geometry={GEO.bodySphere} material={toon('#4B1E5A')} position={[0, 0.12, 0]} scale={[1.02, 1.18, 0.95]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.hornCone} material={toon('#2C2C2C')} position={[-0.052, 0.255, 0.01]} rotation={[0, 0, v === 1 ? 0.45 : 0.2]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.hornCone} material={toon('#2C2C2C')} position={[0.052, 0.255, 0.01]} rotation={[0, 0, v === 1 ? -0.45 : -0.2]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.scarfTorus} material={toon(v === 0 ? '#b91c1c' : '#f97316')} position={[0, 0.115, 0.01]} rotation={[Math.PI / 2, 0, 0]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeWhite} material={toon('#fde047')} position={[-0.036, 0.17, 0.088]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeWhite} material={toon('#fde047')} position={[0.036, 0.17, 0.088]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#1e1b2e')} position={[-0.036, 0.17, 0.108]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#1e1b2e')} position={[0.036, 0.17, 0.108]} raycast={NO_RAYCAST} />
            </group>
          );

        // 9. Torcida dos Invasores — Besouro-Tambor
        case 'besouro_tambor':
          return (
            <group>
              {renderLimbs('#334155', armUpRight, armUpBoth)}
              <mesh geometry={GEO.limbCyl} material={toon('#334155')} position={[-0.095, 0.085, 0.035]} rotation={[0, 0, 0.7]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.limbCyl} material={toon('#334155')} position={[0.095, 0.085, 0.035]} rotation={[0, 0, -0.7]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.bodySphere} material={toon('#334155')} position={[0, 0.13, 0]} scale={[0.98, 1.24, 0.92]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.smallBox} material={toon(v === 0 ? '#facc15' : '#f97316')} position={[0, 0.11, 0.078]} scale={[1.25, 1.15, 0.5]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.bodySphere} material={toon('#7f1d1d')} position={[0, 0.13, -0.055]} scale={[0.92, 1.12, 0.62]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.hornCone} material={toon('#1e293b')} position={[-0.04, 0.275, 0.02]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.hornCone} material={toon('#1e293b')} position={[0.04, 0.275, 0.02]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeWhite} material={toon('#fef3c7')} position={[-0.035, 0.21, 0.08]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeWhite} material={toon('#fef3c7')} position={[0.035, 0.21, 0.08]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#1e1b2e')} position={[-0.035, 0.21, 0.1]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#1e1b2e')} position={[0.035, 0.21, 0.1]} raycast={NO_RAYCAST} />
            </group>
          );

        // 10. Torcida dos Invasores — Morceguinho-Capa
        case 'morceguinho_capa':
        default:
          return (
            <group>
              {renderLimbs('#475569', armUpRight, armUpBoth)}
              <mesh geometry={GEO.bodySphere} material={toon('#475569')} position={[0, 0.12, 0]} scale={[0.95, 1.2, 0.88]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.hornCone} material={toon('#475569')} position={[-0.055, 0.255, 0]} rotation={[0, 0, v === 1 ? 0.5 : 0.1]} scale={[1.3, 1.45, 0.85]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.hornCone} material={toon('#475569')} position={[0.055, 0.255, 0]} rotation={[0, 0, v === 1 ? -0.5 : -0.1]} scale={[1.3, 1.45, 0.85]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.capeBox} material={toon(v === 0 ? '#7c3aed' : '#be123c')} position={[0, 0.11, -0.06]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.scarfTorus} material={toon(v === 0 ? '#7c3aed' : '#be123c')} position={[0, 0.145, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.wingTri} material={toon('#334155')} position={[-0.13, 0.14, -0.02]} rotation={[0, 0.3, 0.45]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.wingTri} material={toon('#334155')} position={[0.13, 0.14, -0.02]} rotation={[0, -0.3, -0.45]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeWhite} material={toon('#FFCF00', '#facc15')} position={[-0.034, 0.19, 0.075]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeWhite} material={toon('#FFCF00', '#facc15')} position={[0.034, 0.19, 0.075]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#111827')} position={[-0.034, 0.19, 0.095]} raycast={NO_RAYCAST} />
              <mesh geometry={GEO.eyeDot} material={toon('#111827')} position={[0.034, 0.19, 0.095]} raycast={NO_RAYCAST} />
            </group>
          );
      }
    };

    return (
      <group
        ref={(el) => registerRef(globalIdx, el)}
        position={[x, y, z]}
        rotation={[0, rotY + poseOffset, 0]}
        scale={1.45}
        userData={{ baseY: y, phase: assignment.phase, animate, agitation }}
      >
        {renderSpecies()}
      </group>
    );
  },
);

export const ArenaCrowds3D: React.FC<ArenaCrowds3DProps> = ({
  alliedCrowdCount = 0,
  enemyCrowdCount = 0,
  teamUnitIds = [],
  ownedUnits = [],
  boardW,
  boardD,
  isSoftwareGl = false,
}) => {
  const standWidth = Math.max(2.4, boardW - 0.9);
  const hd = boardD * 0.5;
  const alliedRow1Z = hd + 0.56;
  const alliedRow2Z = hd + 0.92;
  const enemyRow1Z = -(hd + 0.56);
  const enemyRow2Z = -(hd + 0.92);

  const alliedPlan = useMemo(
    () => computeVisibleCrowdAssignments('allied', alliedCrowdCount, SEATS_PER_SIDE),
    [alliedCrowdCount],
  );
  const enemyPlan = useMemo(
    () => computeVisibleCrowdAssignments('enemy', enemyCrowdCount, SEATS_PER_SIDE),
    [enemyCrowdCount],
  );

  const CENTER_COL_ORDER = useMemo(
    () => [5, 6, 4, 7, 3, 8, 2, 9, 1, 10, 0, 11],
    [],
  );

  const getSeatCoords = (side: 'allied' | 'enemy', seatIndex: number) => {
    const row = Math.floor(seatIndex / SEATS_PER_ROW);
    const colSlot = seatIndex % SEATS_PER_ROW;
    const col = CENTER_COL_ORDER[colSlot] ?? colSlot;
    const t = SEATS_PER_ROW > 1 ? col / (SEATS_PER_ROW - 1) - 0.5 : 0;
    const x = t * (standWidth - 0.7);
    const y = row === 0 ? 0.11 : 0.28;
    const z =
      side === 'allied'
        ? row === 0
          ? alliedRow1Z
          : alliedRow2Z
        : row === 0
          ? enemyRow1Z
          : enemyRow2Z;
    return { x, y, z, rotY: side === 'allied' ? Math.PI : 0, isFrontRow: row === 0 };
  };

  const fanRefs = useRef<(THREE.Group | null)[]>([]);
  const registerRef = (idx: number, el: THREE.Group | null) => {
    fanRefs.current[idx] = el;
  };

  useFrame(({ clock }) => {
    if (isSoftwareGl) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < fanRefs.current.length; i++) {
      const grp = fanRefs.current[i];
      if (!grp) continue;
      const { baseY, phase, animate, agitation } = grp.userData as {
        baseY: number;
        phase: number;
        animate: boolean;
        agitation: number;
      };
      if (!animate) continue;
      const speed = 4.2 + agitation * 1.4;
      const hop = Math.max(0, Math.sin(t * speed + phase)) * (0.045 + agitation * 0.025);
      grp.position.y = baseY + hop;
    }
  });

  const ALLIED_CHEERS = useMemo(() => {
    const names = teamUnitIds
      .map((id) => ownedUnits.find((u) => u.instanceId === id))
      .filter((u): u is OwnedUnit => Boolean(u))
      .map((u) => getCharacterDef(u.characterId).name.toUpperCase());
    const uniqueNames = Array.from(new Set(names)).slice(0, 4);
    const dynamicCheers = uniqueNames.map((n) => `VAI ${n}!`);
    return [
      ...dynamicCheers,
      'TENTA PASSAR AÍ!',
      'PASSA NADA!',
      'AQUI É ALTALUZ!',
      'VOLTA PRO BURACO!',
      'SEGURA O FAROL!',
    ];
  }, [teamUnitIds, ownedUnits]);
  const ENEMY_CHEERS = useMemo(
    () => [
      'ELE VAI PASSAR!',
      'TÁ PASSANDO!',
      'ABRE CAMINHO!',
      'CORRE LAJOTA!',
      'ESSE FAROL JÁ ERA!',
    ],
    [],
  );
  const [cheerTick, setCheerTick] = useState(0);

  useEffect(() => {
    if (isSoftwareGl) return;
    const timer = window.setInterval(() => {
      setCheerTick((t) => t + 1);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [isSoftwareGl]);

  const alliedAgitation = Math.min(1, alliedPlan.overflowCount / 12);
  const enemyAgitation = Math.min(1, enemyPlan.overflowCount / 12);
  const alliedMsg =
    alliedPlan.overflowCount > 0
      ? `${ALLIED_CHEERS[cheerTick % ALLIED_CHEERS.length]} +${alliedPlan.overflowCount}`
      : ALLIED_CHEERS[cheerTick % ALLIED_CHEERS.length];
  const enemyMsg =
    enemyPlan.overflowCount > 0
      ? `${ENEMY_CHEERS[(cheerTick + 2) % ENEMY_CHEERS.length]} +${enemyPlan.overflowCount}`
      : ENEMY_CHEERS[(cheerTick + 2) % ENEMY_CHEERS.length];

  const [seatingTemplate, setSeatingTemplate] = useState<THREE.Group | null>(null);
  useEffect(() => {
    let cancelled = false;
    void loadSeatingGlb().then((scene) => {
      if (!cancelled && scene) setSeatingTemplate(scene);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const BleacherGlbMesh: React.FC<{ side: 'allied' | 'enemy'; zCenter: number }> = ({
    side,
    zCenter,
  }) => {
    const obj = useMemo(() => {
      if (!seatingTemplate) return null;
      const clone = seatingTemplate.clone(true);
      clone.traverse((n) => {
        const m = n as THREE.Mesh;
        if (!m.isMesh) return;
        m.raycast = NO_RAYCAST;
        m.castShadow = false;
        m.receiveShadow = !isSoftwareGl;
      });
      const rawBox = new THREE.Box3().setFromObject(clone);
      const rawSize = new THREE.Vector3();
      const rawCenter = new THREE.Vector3();
      rawBox.getSize(rawSize);
      rawBox.getCenter(rawCenter);

      const inner = new THREE.Group();
      clone.position.set(-rawCenter.x, -rawBox.min.y, -rawCenter.z);
      inner.add(clone);
      if (rawSize.z > rawSize.x) {
        inner.rotation.y = Math.PI * 0.5;
      }
      if (side === 'allied') {
        inner.rotation.y += Math.PI;
      }
      inner.updateMatrixWorld(true);
      const aligned = new THREE.Box3().setFromObject(inner);
      const aSize = new THREE.Vector3();
      aligned.getSize(aSize);

      const scaleX = standWidth / Math.max(0.01, aSize.x);
      const scaleZ = 0.92 / Math.max(0.01, aSize.z);
      const scaleY = 0.55 / Math.max(0.01, aSize.y);

      const holder = new THREE.Group();
      inner.scale.set(scaleX, scaleY, scaleZ);
      inner.position.set(0, -0.02, zCenter);
      holder.add(inner);
      return holder;
    }, [side, zCenter]);

    useEffect(() => {
      return () => {
        if (obj) disposeObject3D(obj);
      };
    }, [obj]);

    if (!obj) return null;
    return <primitive object={obj} />;
  };

  const renderBleacherStand = (
    side: 'allied' | 'enemy',
    row1Z: number,
    row2Z: number,
  ) => {
    const isAllied = side === 'allied';
    const baseColor = isAllied ? '#30204E' : '#18122B';
    const trimColor = isAllied ? '#E8A317' : '#7f1d1d';
    const seatColor = isAllied ? '#5B3A92' : '#4c1d95';
    const railColor = isAllied ? '#B9A5E8' : '#a855f7';
    const backWallZ = isAllied ? row2Z + 0.2 : row2Z - 0.2;
    const frontRailZ = isAllied ? row1Z - 0.19 : row1Z + 0.19;
    const seatPositions = [
      -standWidth * 0.36,
      -standWidth * 0.18,
      0,
      standWidth * 0.18,
      standWidth * 0.36,
    ];

    if (seatingTemplate) {
      return (
        <group key={`bleacher-${side}`}>
          <BleacherGlbMesh side={side} zCenter={(row1Z + row2Z) * 0.5} />
        </group>
      );
    }

    return (
      <group key={`bleacher-${side}`}>
        <mesh position={[0, 0.02, row1Z]} receiveShadow={!isSoftwareGl} raycast={NO_RAYCAST}>
          <boxGeometry args={[standWidth, 0.12, 0.36]} />
          <meshStandardMaterial color={baseColor} roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.09, row1Z]} raycast={NO_RAYCAST}>
          <boxGeometry args={[standWidth + 0.05, 0.028, 0.38]} />
          <meshStandardMaterial color={isAllied ? '#8f6b47' : '#7f1d1d'} roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.11, row2Z]} receiveShadow={!isSoftwareGl} raycast={NO_RAYCAST}>
          <boxGeometry args={[standWidth, 0.28, 0.36]} />
          <meshStandardMaterial color={baseColor} roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.26, row2Z]} raycast={NO_RAYCAST}>
          <boxGeometry args={[standWidth + 0.05, 0.028, 0.38]} />
          <meshStandardMaterial color={trimColor} roughness={0.45} metalness={0.18} />
        </mesh>
        <mesh position={[0, 0.22, backWallZ]} raycast={NO_RAYCAST}>
          <boxGeometry args={[standWidth + 0.08, 0.44, 0.06]} />
          <meshStandardMaterial color={baseColor} roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.45, backWallZ]} raycast={NO_RAYCAST}>
          <boxGeometry args={[standWidth + 0.12, 0.045, 0.09]} />
          <meshStandardMaterial color={trimColor} roughness={0.4} metalness={0.22} />
        </mesh>
        <mesh position={[0, 0.15, frontRailZ]} raycast={NO_RAYCAST}>
          <boxGeometry args={[standWidth, 0.025, 0.025]} />
          <meshStandardMaterial color={railColor} roughness={0.5} />
        </mesh>
        {([-standWidth * 0.5, standWidth * 0.5] as const).map((px, pIdx) => (
          <mesh
            key={`pillar-${side}-${pIdx}`}
            position={[px, 0.24, (row1Z + row2Z) * 0.5]}
            raycast={NO_RAYCAST}
          >
            <boxGeometry args={[0.1, 0.48, 0.78]} />
            <meshStandardMaterial color={baseColor} roughness={0.75} />
          </mesh>
        ))}
        {seatPositions.map((sx, sIdx) => (
          <React.Fragment key={`seat-cap-${side}-${sIdx}`}>
            <mesh position={[sx, 0.14, isAllied ? row1Z + 0.11 : row1Z - 0.11]} raycast={NO_RAYCAST}>
              <boxGeometry args={[0.24, 0.08, 0.04]} />
              <meshStandardMaterial color={seatColor} roughness={0.65} />
            </mesh>
            <mesh position={[sx, 0.31, isAllied ? row2Z + 0.11 : row2Z - 0.11]} raycast={NO_RAYCAST}>
              <boxGeometry args={[0.24, 0.08, 0.04]} />
              <meshStandardMaterial color={seatColor} roughness={0.65} />
            </mesh>
          </React.Fragment>
        ))}
      </group>
    );
  };

  const alliedBubbleSeat =
    alliedPlan.assignments.length > 0
      ? getSeatCoords(
          'allied',
          alliedPlan.assignments[cheerTick % alliedPlan.assignments.length].seatIndex,
        )
      : null;
  const enemyBubbleSeat =
    enemyPlan.assignments.length > 0
      ? getSeatCoords(
          'enemy',
          enemyPlan.assignments[(cheerTick + 1) % enemyPlan.assignments.length].seatIndex,
        )
      : null;

  return (
    <group name="arena-crowds-3d">
      {renderBleacherStand('allied', alliedRow1Z, alliedRow2Z)}
      {renderBleacherStand('enemy', enemyRow1Z, enemyRow2Z)}

      {alliedPlan.assignments.map((assignment, idx) => {
        const coords = getSeatCoords('allied', assignment.seatIndex);
        return (
          <SpectatorFigure
            key={`allied-fan-${assignment.seatIndex}`}
            assignment={assignment}
            x={coords.x}
            y={coords.y}
            z={coords.z}
            rotY={coords.rotY}
            animate={coords.isFrontRow || idx % 2 === 0}
            agitation={alliedAgitation}
            registerRef={registerRef}
            globalIdx={idx}
          />
        );
      })}

      {enemyPlan.assignments.map((assignment, idx) => {
        const coords = getSeatCoords('enemy', assignment.seatIndex);
        return (
          <SpectatorFigure
            key={`enemy-fan-${assignment.seatIndex}`}
            assignment={assignment}
            x={coords.x}
            y={coords.y}
            z={coords.z}
            rotY={coords.rotY}
            animate={coords.isFrontRow || idx % 2 === 0}
            agitation={enemyAgitation}
            registerRef={registerRef}
            globalIdx={SEATS_PER_SIDE + idx}
          />
        );
      })}

      {!isSoftwareGl && alliedBubbleSeat && (
        <Html
          position={[alliedBubbleSeat.x, alliedBubbleSeat.y + 0.78, alliedBubbleSeat.z]}
          center
          zIndexRange={[1, 6]}
          style={{ pointerEvents: 'none' }}
        >
          <div
            key={`allied-bubble-${cheerTick}`}
            className="btd-crowd-bubble relative px-2.5 py-1 rounded-full bg-[#F6F4EF] text-[#201336] border-2 border-[#30204E] font-kit-display text-[11px] font-bold whitespace-nowrap shadow-[0_3px_0_#30204E]"
          >
            {alliedMsg}
          </div>
        </Html>
      )}

      {!isSoftwareGl && enemyBubbleSeat && (
        <Html
          position={[enemyBubbleSeat.x, enemyBubbleSeat.y + 0.78, enemyBubbleSeat.z]}
          center
          zIndexRange={[1, 6]}
          style={{ pointerEvents: 'none' }}
        >
          <div
            key={`enemy-bubble-${cheerTick}`}
            className="btd-crowd-bubble relative px-2.5 py-1 rounded-full bg-[#30204E] text-[#fde047] border-2 border-[#ef4444] font-kit-display text-[11px] font-bold whitespace-nowrap shadow-[0_3px_0_#18122B]"
          >
            {enemyMsg}
          </div>
        </Html>
      )}
    </group>
  );
};
