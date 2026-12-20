import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { STAGE_ORDER, STAGES, gridCellToWorld } from '../../../game/constants';
import { getCharacterDef } from '../../../game/rules';
import { disposeObject3D } from '../../../three/disposeObject3D';
import {
  loadKenneyKitBatch,
  type KenneyKitBatch,
} from '../../../three/kenneyKitLoader';
import { applyProceduralAnimation } from '../../../three/models/rigAnimations';
import { buildProceduralModel } from '../../../three/proceduralModels';
import type { BiomeType, OwnedUnit, StageId } from '../../../types/game';

const cachedGlbPromises = new Map<string, Promise<THREE.Group | null>>();

function loadOptimizedGlbAsset(url: string): Promise<THREE.Group | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  const existing = cachedGlbPromises.get(url);
  if (existing) return existing;

  const loader = new GLTFLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('/draco/');
  loader.setDRACOLoader(dracoLoader);

  const promise = new Promise<THREE.Group | null>((resolve) => {
    loader.load(
      url,
      (gltf) => resolve(gltf.scene),
      undefined,
      () => resolve(null),
    );
  });
  cachedGlbPromises.set(url, promise);
  return promise;
}

export interface NeighboringArenas3DProps {
  stageId: StageId;
  maxUnlockedIndex: number;
  teamUnitIds?: string[];
  ownedUnits?: OwnedUnit[];
  boardW: number;
  boardD: number;
  isSoftwareGl?: boolean;
}

interface BiomeVisualPalette {
  plinth: string;
  rim: string;
  ground: string;
  path: string;
  foliageA: string;
  foliageB: string;
  trunk: string;
  rock: string;
  beacon: string;
}

const BIOME_PALETTES: Record<BiomeType, BiomeVisualPalette> = {
  grassland: {
    plinth: '#332419',
    rim: '#6b5038',
    ground: '#58b347',
    path: '#d7b47c',
    foliageA: '#2f8f3b',
    foliageB: '#49ad4f',
    trunk: '#6e4726',
    rock: '#8a8f99',
    beacon: '#38bdf8',
  },
  town: {
    plinth: '#36271d',
    rim: '#7c5d41',
    ground: '#6db84e',
    path: '#cbb799',
    foliageA: '#3d9945',
    foliageB: '#e07a5f',
    trunk: '#6d4c3d',
    rock: '#9ca3af',
    beacon: '#f59e0b',
  },
  coast: {
    plinth: '#4a3525',
    rim: '#8f6b47',
    ground: '#e6c98a',
    path: '#f3dfb2',
    foliageA: '#2e9e62',
    foliageB: '#38bdf8',
    trunk: '#855836',
    rock: '#94a3b8',
    beacon: '#2dd4bf',
  },
  forest: {
    plinth: '#2b2017',
    rim: '#5e4733',
    ground: '#3a7d44',
    path: '#9b7b56',
    foliageA: '#1f5e34',
    foliageB: '#2f7a44',
    trunk: '#52341e',
    rock: '#6b7280',
    beacon: '#4ade80',
  },
  snow: {
    plinth: '#1e293b',
    rim: '#64748b',
    ground: '#e2f1ff',
    path: '#9db7d4',
    foliageA: '#2e6f68',
    foliageB: '#dbeafe',
    trunk: '#5c4033',
    rock: '#94a3b8',
    beacon: '#38bdf8',
  },
  arid: {
    plinth: '#543822',
    rim: '#9a6b42',
    ground: '#d99b52',
    path: '#f0c784',
    foliageA: '#4d8b31',
    foliageB: '#b45309',
    trunk: '#784b2a',
    rock: '#a87148',
    beacon: '#facc15',
  },
  graveyard: {
    plinth: '#18181b',
    rim: '#4b5563',
    ground: '#4a554c',
    path: '#6b7280',
    foliageA: '#3b4252',
    foliageB: '#6d28d9',
    trunk: '#3f342d',
    rock: '#64748b',
    beacon: '#a78bfa',
  },
  castle: {
    plinth: '#1f2430',
    rim: '#52525b',
    ground: '#4e5d52',
    path: '#94a3b8',
    foliageA: '#334155',
    foliageB: '#c084fc',
    trunk: '#475569',
    rock: '#71717a',
    beacon: '#f43f5e',
  },
};

const LOCKED_PALETTE: BiomeVisualPalette = {
  plinth: '#0b0618',
  rim: '#120b2e',
  ground: '#181326',
  path: '#211936',
  foliageA: '#120b2e',
  foliageB: '#161028',
  trunk: '#0f0922',
  rock: '#140e29',
  beacon: '#1b1433',
};

const NO_RAYCAST = () => null;

const ISLAND_W = 6.2;
const ISLAND_D = 5.0;

interface NeighborSpec {
  key: string;
  stageIndex: number;
  biome: BiomeType;
  position: [number, number, number];
  rotY: number;
  locked: boolean;
  completed: boolean;
  bridgeStart: [number, number, number];
  bridgeEnd: [number, number, number];
}

function pickBridgeTravelerCharacterId(
  teamUnitIds: string[],
  ownedUnits: OwnedUnit[],
): string {
  const activeTeam =
    teamUnitIds.length > 0
      ? ownedUnits.filter((unit) => teamUnitIds.includes(unit.instanceId))
      : [];
  const pool = activeTeam.length > 0 ? activeTeam : ownedUnits;
  if (pool.length === 0) return 'cipoalho';
  const picked = pool[Math.floor(Math.random() * pool.length)];
  return picked?.characterId || 'cipoalho';
}

const BridgeGuardianTraveler: React.FC<{
  characterId: string;
  bridgeLength: number;
  celebrationNonce: number;
  isSoftwareGl: boolean;
}> = ({ characterId, bridgeLength, celebrationNonce, isSoftwareGl }) => {
  const walkerRef = useRef<THREE.Group>(null);
  const cycleTimeRef = useRef(0);
  const elapsedRef = useRef(0);

  const rig = useMemo(() => {
    const def = getCharacterDef(characterId);
    const built = buildProceduralModel(
      def.archetype,
      def.primaryColor,
      def.accentColor,
      0.37,
      1,
    );
    built.root.traverse((obj) => {
      obj.raycast = NO_RAYCAST;
    });
    return built;
  }, [characterId]);

  useEffect(() => {
    applyProceduralAnimation(rig, 'Walk', 0.35, 0, 1.1, 1, 0);
    return () => {
      disposeObject3D(rig.root, {
        disposeTextures: false,
        disposeGeometries: true,
      });
    };
  }, [rig]);

  useEffect(() => {
    if (celebrationNonce > 0) {
      cycleTimeRef.current = 0;
      if (walkerRef.current) {
        walkerRef.current.visible = true;
      }
    }
  }, [celebrationNonce]);

  useFrame((_, delta) => {
    if (isSoftwareGl || !walkerRef.current) return;
    if (celebrationNonce <= 0) {
      walkerRef.current.visible = false;
      return;
    }

    const dt = Math.min(0.05, delta);
    elapsedRef.current += dt;
    cycleTimeRef.current += dt;

    const walkDuration = 4.2;
    const holdDuration = 0.65;
    if (cycleTimeRef.current > walkDuration + holdDuration) {
      walkerRef.current.visible = false;
      return;
    }

    walkerRef.current.visible = true;
    const isWalking = cycleTimeRef.current < walkDuration;
    const t = Math.min(1, cycleTimeRef.current / walkDuration);
    const u = 0.04 + t * 0.92;

    const span = Math.max(0.8, bridgeLength - 0.48);
    const zPos = (u - 0.5) * span;
    const archY = Math.sin(u * Math.PI) * 0.18 + 0.055;

    walkerRef.current.position.set(0, archY, zPos);
    walkerRef.current.rotation.y = 0;

    applyProceduralAnimation(
      rig,
      isWalking ? 'Walk' : 'Idle',
      elapsedRef.current,
      0,
      1.15,
      1,
      0,
    );
  });

  return (
    <group
      ref={walkerRef}
      position={[0, 0.235, 0]}
      scale={0.66}
      raycast={NO_RAYCAST}
    >
      <primitive object={rig.root} />
    </group>
  );
};

const WoodenBridge3D: React.FC<{
  start: [number, number, number];
  end: [number, number, number];
  locked: boolean;
  travelerCharacterId?: string | null;
  celebrationNonce?: number;
  isSoftwareGl?: boolean;
}> = ({
  start,
  end,
  locked,
  travelerCharacterId = null,
  celebrationNonce = 0,
  isSoftwareGl = false,
}) => {
  const { mid, length, yaw, pitch } = useMemo(() => {
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    const dz = end[2] - start[2];
    const horiz = Math.hypot(dx, dz);
    const total = Math.hypot(dx, dy, dz);
    return {
      mid: [
        (start[0] + end[0]) * 0.5,
        (start[1] + end[1]) * 0.5,
        (start[2] + end[2]) * 0.5,
      ] as [number, number, number],
      length: total,
      yaw: Math.atan2(dx, dz),
      pitch: -Math.atan2(dy, Math.max(0.001, horiz)),
    };
  }, [start, end]);

  const woodMain = locked ? '#150f29' : '#8B5A2B';
  const woodDark = locked ? '#0e091e' : '#5C3A1B';

  const capColor = locked ? '#1e1638' : '#E8A317';

  const plankOffsets = useMemo(() => {
    const list: { z: number; y: number }[] = [];
    const count = Math.max(8, Math.floor(length / 0.32));
    for (let i = 0; i < count; i++) {
      const u = count === 1 ? 0.5 : i / (count - 1);
      const t = u - 0.5;
      list.push({
        z: t * (length - 0.24),
        y: Math.sin(u * Math.PI) * 0.16,
      });
    }
    return list;
  }, [length]);

  const postPositions = useMemo(
    () => [-length * 0.45, -length * 0.15, length * 0.15, length * 0.45],
    [length],
  );

  const lanternColor = locked ? '#3b2d66' : '#fde047';

  return (
    <group position={mid} rotation={[0, yaw, 0]}>
      <group rotation={[pitch, 0, 0]}>
        {/* Timber dock abutments at both ends */}
        {([-length * 0.47, length * 0.47] as const).map((zEnd, endIdx) => (
          <mesh
            key={`dock-${endIdx}`}
            position={[0, -0.06, zEnd]}
            raycast={NO_RAYCAST}
          >
            <boxGeometry args={[1.28, 0.22, 0.46]} />
            <meshStandardMaterial color={woodDark} roughness={0.88} />
          </mesh>
        ))}

        {/* Side stringer beams */}
        <mesh position={[-0.46, -0.02, 0]} raycast={NO_RAYCAST}>
          <boxGeometry args={[0.12, 0.14, length * 0.98]} />
          <meshStandardMaterial color={woodDark} roughness={0.85} />
        </mesh>
        <mesh position={[0.46, -0.02, 0]} raycast={NO_RAYCAST}>
          <boxGeometry args={[0.12, 0.14, length * 0.98]} />
          <meshStandardMaterial color={woodDark} roughness={0.85} />
        </mesh>

        {/* Continuous arched wooden planks */}
        {plankOffsets.map((plank, idx) => (
          <mesh
            key={`plank-${idx}`}
            position={[0, plank.y + (idx % 2 === 0 ? 0.025 : 0.015), plank.z]}
            raycast={NO_RAYCAST}
          >
            <boxGeometry args={[1.14, 0.075, 0.3]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? woodMain : woodDark}
              roughness={0.82}
            />
          </mesh>
        ))}

        {/* Raised handrails */}
        <mesh position={[-0.52, 0.42, 0]} raycast={NO_RAYCAST}>
          <boxGeometry args={[0.06, 0.06, length * 0.94]} />
          <meshStandardMaterial color={woodMain} roughness={0.8} />
        </mesh>
        <mesh position={[0.52, 0.42, 0]} raycast={NO_RAYCAST}>
          <boxGeometry args={[0.06, 0.06, length * 0.94]} />
          <meshStandardMaterial color={woodMain} roughness={0.8} />
        </mesh>
        <mesh position={[-0.52, 0.24, 0]} raycast={NO_RAYCAST}>
          <boxGeometry args={[0.04, 0.04, length * 0.92]} />
          <meshStandardMaterial color={woodDark} roughness={0.85} />
        </mesh>
        <mesh position={[0.52, 0.24, 0]} raycast={NO_RAYCAST}>
          <boxGeometry args={[0.04, 0.04, length * 0.92]} />
          <meshStandardMaterial color={woodDark} roughness={0.85} />
        </mesh>

        {/* Bridge posts with gold caps & glowing lanterns on end posts */}
        {postPositions.map((zPos, pIdx) => {
          const isEndPost = pIdx === 0 || pIdx === postPositions.length - 1;
          const u = zPos / length + 0.5;
          const archY = Math.sin(u * Math.PI) * 0.14;
          return (
            <React.Fragment key={`post-pair-${pIdx}`}>
              {([-0.52, 0.52] as const).map((xPos, sIdx) => (
                <group
                  key={`post-${pIdx}-${sIdx}`}
                  position={[xPos, 0.24 + archY * 0.5, zPos]}
                >
                  <mesh raycast={NO_RAYCAST}>
                    <boxGeometry args={[0.1, 0.52, 0.1]} />
                    <meshStandardMaterial color={woodDark} roughness={0.82} />
                  </mesh>
                  <mesh position={[0, 0.29, 0]} raycast={NO_RAYCAST}>
                    <boxGeometry args={[0.14, 0.08, 0.14]} />
                    <meshStandardMaterial
                      color={capColor}
                      roughness={locked ? 0.85 : 0.38}
                      metalness={locked ? 0.05 : 0.25}
                    />
                  </mesh>
                  {isEndPost && (
                    <mesh position={[0, 0.39, 0]} raycast={NO_RAYCAST}>
                      <octahedronGeometry args={[0.08, 0]} />
                      <meshStandardMaterial
                        color={lanternColor}
                        emissive={lanternColor}
                        emissiveIntensity={locked ? 0.12 : 0.85}
                        roughness={0.3}
                      />
                    </mesh>
                  )}
                </group>
              ))}
            </React.Fragment>
          );
        })}

        {!locked && travelerCharacterId && (
          <BridgeGuardianTraveler
            characterId={travelerCharacterId}
            bridgeLength={length}
            celebrationNonce={celebrationNonce}
            isSoftwareGl={isSoftwareGl}
          />
        )}
      </group>
    </group>
  );
};

const MiniEntrancePortal: React.FC<{
  position: [number, number, number];
  rotY: number;
  biome: BiomeType;
  locked: boolean;
}> = ({ position, rotY, biome, locked }) => {
  const pillarColor = locked
    ? '#120b2e'
    : biome === 'snow'
      ? '#64748b'
      : biome === 'castle' || biome === 'graveyard'
        ? '#30204E'
        : biome === 'coast' || biome === 'arid'
          ? '#855836'
          : '#57534e';
  const trimPurple = locked ? '#1a1238' : '#5B3A92';
  const capGold = locked ? '#251a4a' : biome === 'snow' ? '#e2e8f0' : '#E8A317';
  const ringColor = locked ? '#251a4a' : '#B9A5E8';
  const vortexColor = locked ? '#17102e' : '#F6F4EF';

  return (
    <group position={position} rotation={[0, rotY, 0]} scale={[0.72, 0.72, 0.72]}>
      {/* Recessed portal threshold disc + ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0.04]} raycast={NO_RAYCAST}>
        <circleGeometry args={[0.34, 16]} />
        <meshBasicMaterial
          color={locked ? '#0b071a' : '#30204E'}
          transparent
          opacity={0.9}
          depthWrite={false}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0.04]} raycast={NO_RAYCAST}>
        <ringGeometry args={[0.3, 0.46, 18]} />
        <meshBasicMaterial
          color={ringColor}
          transparent
          opacity={locked ? 0.4 : 0.88}
          depthWrite={false}
        />
      </mesh>

      {/* Flanking stepped pillars */}
      {([-0.42, 0.42] as const).map((px, idx) => (
        <group key={`portal-pillar-${idx}`} position={[px, 0, -0.06]}>
          <mesh position={[0, 0.06, 0]} raycast={NO_RAYCAST}>
            <boxGeometry args={[0.2, 0.12, 0.22]} />
            <meshStandardMaterial color={locked ? '#0d081f' : '#30204E'} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.26, 0]} raycast={NO_RAYCAST}>
            <boxGeometry args={[0.15, 0.34, 0.17]} />
            <meshStandardMaterial color={pillarColor} roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.38, 0]} raycast={NO_RAYCAST}>
            <boxGeometry args={[0.17, 0.05, 0.19]} />
            <meshStandardMaterial color={trimPurple} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.46, 0]} raycast={NO_RAYCAST}>
            <boxGeometry args={[0.2, 0.07, 0.21]} />
            <meshStandardMaterial
              color={capGold}
              roughness={locked ? 0.8 : 0.35}
              metalness={locked ? 0.05 : 0.25}
            />
          </mesh>
        </group>
      ))}

      {/* Archway & keystone crest */}
      <mesh position={[0, 0.1, -0.06]} raycast={NO_RAYCAST}>
        <torusGeometry args={[0.42, 0.065, 8, 16, Math.PI]} />
        <meshStandardMaterial
          color={trimPurple}
          emissive={trimPurple}
          emissiveIntensity={locked ? 0.08 : 0.45}
          roughness={0.4}
        />
      </mesh>
      <mesh position={[0, 0.54, -0.06]} raycast={NO_RAYCAST}>
        <boxGeometry args={[0.18, 0.12, 0.16]} />
        <meshStandardMaterial
          color={capGold}
          roughness={locked ? 0.8 : 0.32}
          metalness={locked ? 0.05 : 0.25}
        />
      </mesh>

      {/* Portal vortex core */}
      <mesh position={[0, 0.27, -0.08]} raycast={NO_RAYCAST}>
        <ringGeometry args={[0.08, 0.27, 6]} />
        <meshBasicMaterial
          color={vortexColor}
          transparent
          opacity={locked ? 0.25 : 0.72}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
};

const BiomeLandmarkProp: React.FC<{
  biome: BiomeType;
  palette: BiomeVisualPalette;
  locked: boolean;
  index: number;
}> = ({ biome, palette, locked, index }) => {
  if (biome === 'snow') {
    const snowCap = locked ? '#1a1430' : '#f1f5f9';
    return (
      <group>
        <mesh position={[0, 0.18, 0]} raycast={NO_RAYCAST}>
          <cylinderGeometry args={[0.07, 0.1, 0.36, 6]} />
          <meshStandardMaterial color={palette.trunk} roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.46, 0]} raycast={NO_RAYCAST}>
          <coneGeometry args={[0.4, 0.44, 7]} />
          <meshStandardMaterial color={palette.foliageA} roughness={0.84} />
        </mesh>
        <mesh position={[0, 0.74, 0]} raycast={NO_RAYCAST}>
          <coneGeometry args={[0.31, 0.38, 7]} />
          <meshStandardMaterial color={palette.foliageA} roughness={0.84} />
        </mesh>
        <mesh position={[0, 0.94, 0]} raycast={NO_RAYCAST}>
          <coneGeometry args={[0.2, 0.24, 7]} />
          <meshStandardMaterial color={snowCap} roughness={0.65} />
        </mesh>
      </group>
    );
  }

  if (biome === 'arid') {
    if (index % 2 === 1) {
      // Layered mesa rock
      return (
        <group>
          <mesh position={[0, 0.14, 0]} raycast={NO_RAYCAST}>
            <cylinderGeometry args={[0.34, 0.42, 0.28, 6]} />
            <meshStandardMaterial color={palette.rock} roughness={0.9} />
          </mesh>
          <mesh position={[0.04, 0.36, -0.02]} raycast={NO_RAYCAST}>
            <cylinderGeometry args={[0.24, 0.31, 0.2, 6]} />
            <meshStandardMaterial color={palette.foliageB} roughness={0.88} />
          </mesh>
          <mesh position={[0.02, 0.52, 0]} raycast={NO_RAYCAST}>
            <cylinderGeometry args={[0.15, 0.21, 0.14, 6]} />
            <meshStandardMaterial color={palette.rock} roughness={0.9} />
          </mesh>
        </group>
      );
    }
    // Multi-arm cactus
    return (
      <group>
        <mesh position={[0, 0.42, 0]} raycast={NO_RAYCAST}>
          <cylinderGeometry args={[0.11, 0.14, 0.84, 6]} />
          <meshStandardMaterial color={palette.foliageA} roughness={0.85} />
        </mesh>
        {/* Left arm */}
        <mesh position={[-0.18, 0.44, 0]} rotation={[0, 0, Math.PI / 2]} raycast={NO_RAYCAST}>
          <cylinderGeometry args={[0.065, 0.065, 0.22, 6]} />
          <meshStandardMaterial color={palette.foliageA} roughness={0.85} />
        </mesh>
        <mesh position={[-0.27, 0.58, 0]} raycast={NO_RAYCAST}>
          <cylinderGeometry args={[0.065, 0.065, 0.3, 6]} />
          <meshStandardMaterial color={palette.foliageA} roughness={0.85} />
        </mesh>
        {/* Right arm */}
        <mesh position={[0.17, 0.34, 0]} rotation={[0, 0, Math.PI / 2]} raycast={NO_RAYCAST}>
          <cylinderGeometry args={[0.06, 0.06, 0.2, 6]} />
          <meshStandardMaterial color={palette.foliageA} roughness={0.85} />
        </mesh>
        <mesh position={[0.25, 0.48, 0]} raycast={NO_RAYCAST}>
          <cylinderGeometry args={[0.06, 0.06, 0.28, 6]} />
          <meshStandardMaterial color={palette.foliageA} roughness={0.85} />
        </mesh>
      </group>
    );
  }

  if (biome === 'town') {
    if (index % 2 === 0) {
      // Cozy cottage with pitched roof
      const wallColor = locked ? '#17112b' : '#f3ead8';
      const roofColor = locked ? '#1f163b' : '#c94a38';
      const windowGlow = locked ? '#1e1538' : '#fde047';
      return (
        <group rotation={[0, index * 0.6, 0]}>
          <mesh position={[0, 0.22, 0]} raycast={NO_RAYCAST}>
            <boxGeometry args={[0.52, 0.44, 0.46]} />
            <meshStandardMaterial color={wallColor} roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.58, 0]} rotation={[0, Math.PI / 4, 0]} raycast={NO_RAYCAST}>
            <coneGeometry args={[0.42, 0.34, 4]} />
            <meshStandardMaterial color={roofColor} roughness={0.75} />
          </mesh>
          <mesh position={[0.14, 0.64, 0.1]} raycast={NO_RAYCAST}>
            <boxGeometry args={[0.09, 0.2, 0.09]} />
            <meshStandardMaterial color={palette.rock} roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.24, 0.235]} raycast={NO_RAYCAST}>
            <boxGeometry args={[0.14, 0.14, 0.02]} />
            <meshStandardMaterial
              color={windowGlow}
              emissive={windowGlow}
              emissiveIntensity={locked ? 0.1 : 0.7}
              roughness={0.4}
            />
          </mesh>
        </group>
      );
    }
    // Town tree
    return (
      <group>
        <mesh position={[0, 0.2, 0]} raycast={NO_RAYCAST}>
          <cylinderGeometry args={[0.08, 0.11, 0.4, 6]} />
          <meshStandardMaterial color={palette.trunk} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.52, 0]} raycast={NO_RAYCAST}>
          <dodecahedronGeometry args={[0.32, 0]} />
          <meshStandardMaterial color={palette.foliageA} roughness={0.82} />
        </mesh>
      </group>
    );
  }

  if (biome === 'graveyard') {
    if (index % 2 === 0) {
      // Spooky tombstone + glowing wisp
      const wispColor = locked ? '#251a4a' : '#c084fc';
      return (
        <group rotation={[0, (index - 1) * 0.35, 0]}>
          <mesh position={[0, 0.05, 0]} raycast={NO_RAYCAST}>
            <boxGeometry args={[0.38, 0.1, 0.24]} />
            <meshStandardMaterial color={palette.plinth} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.3, 0]} raycast={NO_RAYCAST}>
            <boxGeometry args={[0.28, 0.44, 0.12]} />
            <meshStandardMaterial color={palette.rock} roughness={0.86} />
          </mesh>
          <mesh position={[0, 0.54, 0]} raycast={NO_RAYCAST}>
            <cylinderGeometry args={[0.14, 0.14, 0.12, 8]} />
            <meshStandardMaterial color={palette.rock} roughness={0.86} />
          </mesh>
          {/* Glowing wisp */}
          <mesh position={[0.22, 0.58, 0.14]} raycast={NO_RAYCAST}>
            <octahedronGeometry args={[0.09, 0]} />
            <meshStandardMaterial
              color={wispColor}
              emissive={wispColor}
              emissiveIntensity={locked ? 0.18 : 1.05}
              roughness={0.25}
            />
          </mesh>
        </group>
      );
    }
    // Gnarled dark spire / dead tree
    return (
      <group>
        <mesh position={[0, 0.32, 0]} raycast={NO_RAYCAST}>
          <cylinderGeometry args={[0.06, 0.12, 0.64, 6]} />
          <meshStandardMaterial color={palette.trunk} roughness={0.9} />
        </mesh>
        <mesh position={[-0.14, 0.46, 0]} rotation={[0, 0, 0.65]} raycast={NO_RAYCAST}>
          <cylinderGeometry args={[0.03, 0.05, 0.28, 5]} />
          <meshStandardMaterial color={palette.trunk} roughness={0.9} />
        </mesh>
        <mesh position={[0.12, 0.52, 0.05]} rotation={[0, 0, -0.55]} raycast={NO_RAYCAST}>
          <cylinderGeometry args={[0.03, 0.05, 0.24, 5]} />
          <meshStandardMaterial color={palette.trunk} roughness={0.9} />
        </mesh>
      </group>
    );
  }

  if (biome === 'castle') {
    // Castle tower with battlements + optional side wall
    return (
      <group>
        <mesh position={[0, 0.4, 0]} raycast={NO_RAYCAST}>
          <boxGeometry args={[0.42, 0.8, 0.42]} />
          <meshStandardMaterial color={palette.rock} roughness={0.82} />
        </mesh>
        {/* Battlement rim & merlons */}
        <mesh position={[0, 0.84, 0]} raycast={NO_RAYCAST}>
          <boxGeometry args={[0.48, 0.08, 0.48]} />
          <meshStandardMaterial color={palette.rim} roughness={0.78} />
        </mesh>
        {(
          [
            [-0.18, -0.18],
            [0.18, -0.18],
            [-0.18, 0.18],
            [0.18, 0.18],
          ] as const
        ).map(([mx, mz], mIdx) => (
          <mesh key={`merlon-${mIdx}`} position={[mx, 0.93, mz]} raycast={NO_RAYCAST}>
            <boxGeometry args={[0.1, 0.1, 0.1]} />
            <meshStandardMaterial color={palette.rock} roughness={0.8} />
          </mesh>
        ))}
        {index % 2 === 0 && (
          <mesh position={[0, 1.04, 0]} raycast={NO_RAYCAST}>
            <coneGeometry args={[0.26, 0.36, 4]} />
            <meshStandardMaterial color={palette.foliageB} roughness={0.72} />
          </mesh>
        )}
      </group>
    );
  }

  // forest, grassland, coast: lush trees + mossy bushes
  if (biome === 'forest' && index % 2 === 1) {
    // Mossy stone & bush cluster
    return (
      <group>
        <mesh position={[-0.1, 0.16, 0]} raycast={NO_RAYCAST}>
          <dodecahedronGeometry args={[0.22, 0]} />
          <meshStandardMaterial color={palette.rock} roughness={0.88} />
        </mesh>
        <mesh position={[0.14, 0.18, 0.06]} raycast={NO_RAYCAST}>
          <dodecahedronGeometry args={[0.2, 0]} />
          <meshStandardMaterial color={palette.foliageB} roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.24, -0.08]} raycast={NO_RAYCAST}>
          <dodecahedronGeometry args={[0.18, 0]} />
          <meshStandardMaterial color={palette.foliageA} roughness={0.82} />
        </mesh>
      </group>
    );
  }

  return (
    <group>
      <mesh position={[0, 0.2, 0]} raycast={NO_RAYCAST}>
        <cylinderGeometry args={[0.08, 0.11, 0.4, 6]} />
        <meshStandardMaterial color={palette.trunk} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.56, 0]} raycast={NO_RAYCAST}>
        <coneGeometry args={[0.38, 0.62, 7]} />
        <meshStandardMaterial
          color={index % 2 === 0 ? palette.foliageA : palette.foliageB}
          roughness={0.82}
        />
      </mesh>
      {biome === 'forest' && (
        <mesh position={[0, 0.84, 0]} raycast={NO_RAYCAST}>
          <coneGeometry args={[0.26, 0.42, 7]} />
          <meshStandardMaterial color={palette.foliageB} roughness={0.82} />
        </mesh>
      )}
    </group>
  );
};

const _miniDummy = new THREE.Object3D();
const LOCKED_SILHOUETTE_MAT = new THREE.MeshStandardMaterial({
  color: '#181326',
  roughness: 0.9,
  metalness: 0.05,
});

const MiniKenneyInstancedGroup: React.FC<{
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  items: { x: number; y: number; z: number; rotY: number; scale: number }[];
}> = ({ geometry, material, items }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      _miniDummy.position.set(it.x, it.y, it.z);
      _miniDummy.rotation.set(0, it.rotY, 0);
      _miniDummy.scale.setScalar(it.scale);
      _miniDummy.updateMatrix();
      mesh.setMatrixAt(i, _miniDummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [items]);

  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, items.length]}
      dispose={null}
      raycast={NO_RAYCAST}
    />
  );
};

const MiniKenneyStageLayer: React.FC<{
  stageIndex: number;
  locked: boolean;
}> = ({ stageIndex, locked }) => {
  const stageId = STAGE_ORDER[stageIndex];
  const stage = stageId ? STAGES[stageId] : undefined;
  const [batch, setBatch] = useState<KenneyKitBatch | null>(null);

  const { groups, uniqueModels, miniScale } = useMemo(() => {
    if (!stage) {
      return {
        groups: [] as { model: string; items: { x: number; y: number; z: number; rotY: number; scale: number }[] }[],
        uniqueModels: [] as string[],
        miniScale: 0.45,
      };
    }
    const layout = stage.gridLayout;
    const map = new Map<string, { x: number; y: number; z: number; rotY: number; scale: number }[]>();
    const push = (model: string, item: { x: number; y: number; z: number; rotY: number; scale: number }) => {
      const arr = map.get(model);
      if (arr) arr.push(item);
      else map.set(model, [item]);
    };

    for (const cell of layout.cells) {
      const [wx, wz] = gridCellToWorld(cell.col, cell.row, layout);
      const rotY = THREE.MathUtils.degToRad(cell.rotYDeg);
      push(cell.model, { x: wx, y: 0, z: wz, rotY, scale: layout.tileSize });
      if (cell.propModel) {
        const isPath = cell.kind === 'start' || cell.kind === 'path' || cell.kind === 'end';
        push(cell.propModel, {
          x: wx,
          y: isPath ? layout.pathFloorY : layout.grassTopY,
          z: wz,
          rotY,
          scale: layout.tileSize,
        });
      }
    }

    const fullW = layout.cols * layout.tileSize;
    const fullD = layout.rows * layout.tileSize;
    const scale = Math.min(ISLAND_W / Math.max(1, fullW), ISLAND_D / Math.max(1, fullD));

    return {
      groups: Array.from(map.entries()).map(([model, items]) => ({ model, items })),
      uniqueModels: Array.from(map.keys()),
      miniScale: scale,
    };
  }, [stage]);

  useEffect(() => {
    if (uniqueModels.length === 0) return;
    let cancelled = false;
    let loaded: KenneyKitBatch | null = null;
    loadKenneyKitBatch(uniqueModels).then((res) => {
      if (cancelled) {
        res.dispose();
        return;
      }
      loaded = res;
      setBatch(res);
    });
    return () => {
      cancelled = true;
      loaded?.dispose();
    };
  }, [uniqueModels]);

  if (!batch) return null;

  return (
    <group position={[0, 0.05, 0]} scale={[miniScale, miniScale, miniScale]}>
      {groups.map(({ model, items }) => {
        const entry = batch.entries[model];
        if (!entry) return null;
        return (
          <MiniKenneyInstancedGroup
            key={`${stageIndex}-${model}`}
            geometry={entry.geometry}
            material={locked ? LOCKED_SILHOUETTE_MAT : entry.material}
            items={items}
          />
        );
      })}
    </group>
  );
};

const NeighborIslandMesh: React.FC<{
  spec: NeighborSpec;
  isSoftwareGl: boolean;
}> = ({ spec, isSoftwareGl }) => {
  const showKenneyMini = !isSoftwareGl && !spec.key.startsWith('neighbor-next2-');
  const palette = spec.locked ? LOCKED_PALETTE : BIOME_PALETTES[spec.biome];
  const floatRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (isSoftwareGl || !floatRef.current) return;
    const t = clock.getElapsedTime();
    floatRef.current.position.y =
      1.05 + Math.sin(t * 1.8 + spec.stageIndex) * 0.08;
    floatRef.current.rotation.y = t * 0.55;
  });

  const hasWaterLandmark = spec.biome === 'grassland' || spec.biome === 'coast';
  const waterColor = spec.locked ? '#15102c' : '#38bdf8';
  const foamColor = spec.locked ? '#241b45' : '#e0f2fe';
  const farolColor = spec.completed ? '#facc15' : palette.beacon;

  return (
    <group position={spec.position} rotation={[0, spec.rotY, 0]}>
      {/* Chunky diorama plinth + tapered sky-island rock underside */}
      <mesh position={[0, -1.05, 0]} rotation={[0, Math.PI / 4, 0]} raycast={NO_RAYCAST}>
        <coneGeometry args={[3.15, 1.35, 4]} />
        <meshStandardMaterial
          color={spec.locked ? '#070410' : '#24183b'}
          roughness={0.92}
        />
      </mesh>
      <mesh position={[0, -0.34, 0]} raycast={NO_RAYCAST}>
        <boxGeometry args={[ISLAND_W + 0.42, 0.52, ISLAND_D + 0.42]} />
        <meshStandardMaterial
          color={spec.locked ? '#090514' : '#30204E'}
          roughness={0.85}
        />
      </mesh>
      <mesh position={[0, -0.14, 0]} raycast={NO_RAYCAST}>
        <boxGeometry args={[ISLAND_W + 0.28, 0.24, ISLAND_D + 0.28]} />
        <meshStandardMaterial color={palette.plinth} roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.01, 0]} raycast={NO_RAYCAST}>
        <boxGeometry args={[ISLAND_W + 0.14, 0.08, ISLAND_D + 0.14]} />
        <meshStandardMaterial color={palette.rim} roughness={0.7} />
      </mesh>

      {/* Top biome ground (instant base while Kenney miniature loads) */}
      <mesh position={[0, 0.06, 0]} raycast={NO_RAYCAST}>
        <boxGeometry args={[ISLAND_W, 0.05, ISLAND_D]} />
        <meshStandardMaterial color={palette.ground} roughness={0.82} />
      </mesh>

      {/* Real Kenney 3D Kit miniature of the nearest neighboring stages */}
      {showKenneyMini && (
        <MiniKenneyStageLayer stageIndex={spec.stageIndex} locked={spec.locked} />
      )}

      {/* Miniature Entrance Portal at start of winding path */}
      <MiniEntrancePortal
        position={[-2.2, 0.155, 0.35]}
        rotY={Math.PI / 2}
        biome={spec.biome}
        locked={spec.locked}
      />

      {/* River strip + miniature waterfall for grassland / coast */}
      {hasWaterLandmark && (
        <group position={[-0.35, 0.138, 1.82]}>
          <mesh raycast={NO_RAYCAST}>
            <boxGeometry args={[0.78, 0.036, 1.48]} />
            <meshStandardMaterial
              color={waterColor}
              roughness={0.22}
              metalness={0.1}
            />
          </mesh>
          {/* Waterfall lip foam */}
          <mesh position={[0, 0.01, 0.72]} raycast={NO_RAYCAST}>
            <boxGeometry args={[0.72, 0.06, 0.09]} />
            <meshBasicMaterial color={foamColor} transparent opacity={spec.locked ? 0.35 : 0.85} />
          </mesh>
          {/* Cascading waterfall sheet down front plinth */}
          <mesh position={[0, -0.44, 0.76]} raycast={NO_RAYCAST}>
            <boxGeometry args={[0.68, 0.86, 0.05]} />
            <meshStandardMaterial
              color={waterColor}
              emissive={waterColor}
              emissiveIntensity={spec.locked ? 0.05 : 0.28}
              transparent
              opacity={spec.locked ? 0.45 : 0.82}
              roughness={0.2}
            />
          </mesh>
        </group>
      )}

      {/* Biome-specific 3D Landmarks */}
      {(
        [
          [-2.1, -1.45, 1.05],
          [-1.2, -1.65, 0.88],
          [1.9, 1.35, 1.08],
          [2.2, 0.55, 0.85],
          [-2.0, 1.55, 0.94],
        ] as const
      ).map(([tx, tz, sc], idx) => (
        <group
          key={`prop-${idx}`}
          position={[tx, 0.12, tz]}
          scale={[sc, sc, sc]}
        >
          <BiomeLandmarkProp
            biome={spec.biome}
            palette={palette}
            locked={spec.locked}
            index={idx}
          />
        </group>
      ))}

      {/* Stylized Rocks */}
      {(
        [
          [0.45, 1.55, 0.3],
          [-0.35, -1.5, 0.28],
          [2.25, -1.8, 0.3],
        ] as const
      ).map(([rx, rz, rs], idx) => (
        <mesh
          key={`rock-${idx}`}
          position={[rx, 0.22, rz]}
          rotation={[0.3 * idx, 0.8 * idx, 0]}
          raycast={NO_RAYCAST}
        >
          <dodecahedronGeometry args={[rs, 0]} />
          <meshStandardMaterial color={palette.rock} roughness={0.88} />
        </mesh>
      ))}

      {/* Farol (Defense Beacon) / Golden Victory Crest / Dark Lock Silhouette */}
      <group position={[1.95, 0.155, -1.0]}>
        {/* Ground halo ring */}
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={NO_RAYCAST}>
          <ringGeometry args={[0.34, 0.48, 20]} />
          <meshBasicMaterial
            color={spec.locked ? '#1e1342' : farolColor}
            transparent
            opacity={spec.locked ? 0.35 : 0.78}
            depthWrite={false}
          />
        </mesh>
        {/* Stepped pedestal */}
        <mesh position={[0, 0.12, 0]} raycast={NO_RAYCAST}>
          <cylinderGeometry args={[0.32, 0.4, 0.24, 8]} />
          <meshStandardMaterial
            color={spec.locked ? '#100a24' : '#30204E'}
            roughness={0.7}
          />
        </mesh>
        <mesh position={[0, 0.27, 0]} raycast={NO_RAYCAST}>
          <cylinderGeometry args={[0.24, 0.28, 0.07, 8]} />
          <meshStandardMaterial
            color={spec.locked ? '#1b1433' : '#E8A317'}
            roughness={spec.locked ? 0.8 : 0.35}
            metalness={spec.locked ? 0.05 : 0.25}
          />
        </mesh>

        {/* Victory banner mast on completed stages */}
        {spec.completed && !spec.locked && (
          <group position={[-0.36, 0.08, -0.24]}>
            <mesh position={[0, 0.42, 0]} raycast={NO_RAYCAST}>
              <cylinderGeometry args={[0.028, 0.032, 0.84, 6]} />
              <meshStandardMaterial color="#E8A317" roughness={0.35} metalness={0.3} />
            </mesh>
            <mesh position={[0.16, 0.7, 0]} raycast={NO_RAYCAST}>
              <boxGeometry args={[0.3, 0.18, 0.03]} />
              <meshStandardMaterial
                color="#facc15"
                emissive="#f59e0b"
                emissiveIntensity={0.45}
                roughness={0.4}
              />
            </mesh>
          </group>
        )}

        <group ref={floatRef} position={[0, 1.05, 0]}>
          {spec.locked ? (
            <>
              {/* Dark silhouette lock crystal */}
              <mesh raycast={NO_RAYCAST}>
                <octahedronGeometry args={[0.32, 0]} />
                <meshStandardMaterial
                  color="#120B2E"
                  emissive="#1e1342"
                  emissiveIntensity={0.22}
                  roughness={0.6}
                />
              </mesh>
              <mesh position={[0, 0.42, 0]} raycast={NO_RAYCAST}>
                <torusGeometry args={[0.15, 0.042, 8, 16, Math.PI]} />
                <meshStandardMaterial color="#251a4a" roughness={0.7} />
              </mesh>
            </>
          ) : spec.completed ? (
            <>
              {/* Golden Victory Crest */}
              <mesh raycast={NO_RAYCAST}>
                <octahedronGeometry args={[0.36, 0]} />
                <meshStandardMaterial
                  color="#facc15"
                  emissive="#f59e0b"
                  emissiveIntensity={0.75}
                  roughness={0.22}
                  metalness={0.35}
                />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]} raycast={NO_RAYCAST}>
                <torusGeometry args={[0.48, 0.04, 6, 18]} />
                <meshStandardMaterial
                  color="#E8A317"
                  emissive="#fbbf24"
                  emissiveIntensity={0.45}
                  roughness={0.3}
                  metalness={0.35}
                />
              </mesh>
            </>
          ) : (
            <>
              {/* Active Farol Crystal */}
              <mesh raycast={NO_RAYCAST}>
                <octahedronGeometry args={[0.34, 0]} />
                <meshStandardMaterial
                  color={palette.beacon}
                  emissive={palette.beacon}
                  emissiveIntensity={0.65}
                  roughness={0.25}
                />
              </mesh>
              <mesh rotation={[Math.PI / 3, 0, 0]} raycast={NO_RAYCAST}>
                <torusGeometry args={[0.45, 0.032, 6, 16]} />
                <meshStandardMaterial
                  color={palette.beacon}
                  emissive={palette.beacon}
                  emissiveIntensity={0.4}
                  roughness={0.35}
                />
              </mesh>
            </>
          )}
        </group>
      </group>

      {/* Subtle dark mist ring on locked islands */}
      {spec.locked && (
        <mesh
          position={[0, 0.24, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={NO_RAYCAST}
        >
          <ringGeometry args={[2.1, 3.05, 24]} />
          <meshBasicMaterial
            color="#0b071a"
            transparent
            opacity={0.42}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
};

export const NeighboringArenas3D: React.FC<NeighboringArenas3DProps> = ({
  stageId,
  maxUnlockedIndex,
  teamUnitIds = [],
  ownedUnits = [],
  boardW,
  boardD,
  isSoftwareGl = false,
}) => {
  const prevMaxUnlockedRef = useRef(maxUnlockedIndex);
  const [celebrationNonce, setCelebrationNonce] = useState(0);
  const [travelerCharacterId, setTravelerCharacterId] = useState(() =>
    pickBridgeTravelerCharacterId(teamUnitIds, ownedUnits),
  );

  useEffect(() => {
    if (maxUnlockedIndex > prevMaxUnlockedRef.current) {
      setCelebrationNonce((n) => n + 1);
      setTravelerCharacterId(
        pickBridgeTravelerCharacterId(teamUnitIds, ownedUnits),
      );
    }
    prevMaxUnlockedRef.current = maxUnlockedIndex;
  }, [maxUnlockedIndex, teamUnitIds, ownedUnits]);

  const neighbors = useMemo(() => {
    const currentIndex = STAGE_ORDER.indexOf(stageId);
    if (currentIndex < 0) return [] as NeighborSpec[];

    const hw = boardW * 0.5;
    const hd = boardD * 0.5;
    const list: NeighborSpec[] = [];

    // Previous arena to the left (aligned symmetrically with the current board)
    if (currentIndex > 0) {
      const prevIdx = currentIndex - 1;
      const prevStage = STAGES[STAGE_ORDER[prevIdx]];
      if (prevStage) {
        const pos: [number, number, number] = [-(hw + 8.6), -0.15, -0.4];
        list.push({
          key: `neighbor-prev-${prevStage.id}`,
          stageIndex: prevIdx,
          biome: prevStage.biome,
          position: pos,
          rotY: 0.08,
          locked: prevIdx > maxUnlockedIndex,
          completed: prevIdx < currentIndex,
          bridgeStart: [-(hw + 0.22), -0.02, -0.2],
          bridgeEnd: [pos[0] + ISLAND_W * 0.48, pos[1] + 0.08, pos[2] + 0.1],
        });
      }
    }

    // Next arena to the right / front-right
    const nextPos: [number, number, number] = [hw + 8.6, -0.15, 1.1];
    if (currentIndex + 1 < STAGE_ORDER.length) {
      const nextIdx = currentIndex + 1;
      const nextStage = STAGES[STAGE_ORDER[nextIdx]];
      if (nextStage) {
        list.push({
          key: `neighbor-next1-${nextStage.id}`,
          stageIndex: nextIdx,
          biome: nextStage.biome,
          position: nextPos,
          rotY: -0.12,
          locked: nextIdx > maxUnlockedIndex,
          completed: nextIdx < currentIndex,
          bridgeStart: [hw + 0.22, -0.02, 0.75],
          bridgeEnd: [nextPos[0] - ISLAND_W * 0.48, nextPos[1] + 0.08, nextPos[2] - 0.15],
        });
      }
    }

    // Second upcoming arena further ahead (back-right, connected from next1)
    if (currentIndex + 2 < STAGE_ORDER.length) {
      const next2Idx = currentIndex + 2;
      const next2Stage = STAGES[STAGE_ORDER[next2Idx]];
      if (next2Stage) {
        const pos2: [number, number, number] = [hw + 13.4, 0.15, -(hd + 5.2)];
        list.push({
          key: `neighbor-next2-${next2Stage.id}`,
          stageIndex: next2Idx,
          biome: next2Stage.biome,
          position: pos2,
          rotY: 0.18,
          locked: next2Idx > maxUnlockedIndex,
          completed: next2Idx < currentIndex,
          bridgeStart: [nextPos[0] + 1.1, nextPos[1] + 0.08, nextPos[2] - ISLAND_D * 0.48],
          bridgeEnd: [pos2[0] - 1.2, pos2[1] + 0.08, pos2[2] + ISLAND_D * 0.48],
        });
      }
    }

    return list;
  }, [stageId, maxUnlockedIndex, boardW, boardD]);

  if (neighbors.length === 0) return null;

  const unlockedNext = neighbors.find(
    (spec) => !spec.locked && spec.key.startsWith('neighbor-next1-'),
  );
  const travelerBridgeKey = celebrationNonce > 0 ? (unlockedNext?.key ?? null) : null;

  return (
    <group>
      {neighbors.map((spec) => (
        <React.Fragment key={spec.key}>
          <WoodenBridge3D
            start={spec.bridgeStart}
            end={spec.bridgeEnd}
            locked={spec.locked}
            travelerCharacterId={
              spec.key === travelerBridgeKey ? travelerCharacterId : null
            }
            celebrationNonce={celebrationNonce}
            isSoftwareGl={isSoftwareGl}
          />
          <NeighborIslandMesh spec={spec} isSoftwareGl={isSoftwareGl} />
        </React.Fragment>
      ))}
    </group>
  );
};
