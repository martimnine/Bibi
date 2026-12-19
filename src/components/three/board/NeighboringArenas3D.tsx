import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { STAGE_ORDER, STAGES } from '../../../game/constants';
import type { BiomeType, StageId } from '../../../types/game';

export interface NeighboringArenas3DProps {
  stageId: StageId;
  maxUnlockedIndex: number;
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
  bridgeStart: [number, number, number];
  bridgeEnd: [number, number, number];
}

const WoodenBridge3D: React.FC<{
  start: [number, number, number];
  end: [number, number, number];
  locked: boolean;
}> = ({ start, end, locked }) => {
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
    const count = Math.max(6, Math.floor(length / 0.36));
    for (let i = 0; i < count; i++) {
      const u = count === 1 ? 0.5 : i / (count - 1);
      const t = u - 0.5;
      list.push({
        z: t * (length - 0.28),
        y: Math.sin(u * Math.PI) * 0.18,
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
            <boxGeometry args={[1.24, 0.22, 0.42]} />
            <meshStandardMaterial color={woodDark} roughness={0.88} />
          </mesh>
        ))}

        {/* Side stringer beams */}
        <mesh position={[-0.44, -0.02, 0]} raycast={NO_RAYCAST}>
          <boxGeometry args={[0.11, 0.12, length * 0.96]} />
          <meshStandardMaterial color={woodDark} roughness={0.85} />
        </mesh>
        <mesh position={[0.44, -0.02, 0]} raycast={NO_RAYCAST}>
          <boxGeometry args={[0.11, 0.12, length * 0.96]} />
          <meshStandardMaterial color={woodDark} roughness={0.85} />
        </mesh>

        {/* Arched wooden planks */}
        {plankOffsets.map((plank, idx) => (
          <mesh
            key={`plank-${idx}`}
            position={[0, plank.y + (idx % 2 === 0 ? 0.025 : 0.015), plank.z]}
            raycast={NO_RAYCAST}
          >
            <boxGeometry args={[1.08, 0.065, 0.28]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? woodMain : woodDark}
              roughness={0.82}
            />
          </mesh>
        ))}

        {/* Raised rope/wood handrails */}
        <mesh position={[-0.5, 0.42, 0]} raycast={NO_RAYCAST}>
          <boxGeometry args={[0.055, 0.055, length * 0.92]} />
          <meshStandardMaterial color={woodMain} roughness={0.8} />
        </mesh>
        <mesh position={[0.5, 0.42, 0]} raycast={NO_RAYCAST}>
          <boxGeometry args={[0.055, 0.055, length * 0.92]} />
          <meshStandardMaterial color={woodMain} roughness={0.8} />
        </mesh>
        <mesh position={[-0.5, 0.24, 0]} raycast={NO_RAYCAST}>
          <boxGeometry args={[0.035, 0.035, length * 0.9]} />
          <meshStandardMaterial color={woodDark} roughness={0.85} />
        </mesh>
        <mesh position={[0.5, 0.24, 0]} raycast={NO_RAYCAST}>
          <boxGeometry args={[0.035, 0.035, length * 0.9]} />
          <meshStandardMaterial color={woodDark} roughness={0.85} />
        </mesh>

        {/* Bridge posts with gold caps & glowing lanterns on end posts */}
        {postPositions.map((zPos, pIdx) => {
          const isEndPost = pIdx === 0 || pIdx === postPositions.length - 1;
          const u = (zPos / length) + 0.5;
          const archY = Math.sin(u * Math.PI) * 0.14;
          return (
            <React.Fragment key={`post-pair-${pIdx}`}>
              {([-0.5, 0.5] as const).map((xPos, sIdx) => (
                <group
                  key={`post-${pIdx}-${sIdx}`}
                  position={[xPos, 0.24 + archY * 0.5, zPos]}
                >
                  <mesh raycast={NO_RAYCAST}>
                    <boxGeometry args={[0.095, 0.52, 0.095]} />
                    <meshStandardMaterial color={woodDark} roughness={0.82} />
                  </mesh>
                  <mesh position={[0, 0.29, 0]} raycast={NO_RAYCAST}>
                    <boxGeometry args={[0.13, 0.075, 0.13]} />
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
      </group>
    </group>
  );
};

const NeighborIslandMesh: React.FC<{
  spec: NeighborSpec;
  isSoftwareGl: boolean;
}> = ({ spec, isSoftwareGl }) => {
  const palette = spec.locked ? LOCKED_PALETTE : BIOME_PALETTES[spec.biome];
  const floatRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (isSoftwareGl || !floatRef.current) return;
    const t = clock.getElapsedTime();
    floatRef.current.position.y =
      1.15 + Math.sin(t * 1.8 + spec.stageIndex) * 0.09;
    floatRef.current.rotation.y = t * 0.55;
  });

  const isArid = spec.biome === 'arid';
  const isGraveOrCastle =
    spec.biome === 'graveyard' || spec.biome === 'castle';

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

      {/* Top biome ground */}
      <mesh position={[0, 0.08, 0]} raycast={NO_RAYCAST}>
        <boxGeometry args={[ISLAND_W, 0.09, ISLAND_D]} />
        <meshStandardMaterial color={palette.ground} roughness={0.82} />
      </mesh>

      {/* Stylized winding path ribbon */}
      <mesh position={[-1.0, 0.135, 0.35]} raycast={NO_RAYCAST}>
        <boxGeometry args={[2.9, 0.04, 0.92]} />
        <meshStandardMaterial color={palette.path} roughness={0.85} />
      </mesh>
      <mesh position={[0.5, 0.135, -0.25]} raycast={NO_RAYCAST}>
        <boxGeometry args={[1.1, 0.04, 2.2]} />
        <meshStandardMaterial color={palette.path} roughness={0.85} />
      </mesh>
      <mesh position={[1.4, 0.135, -1.0]} raycast={NO_RAYCAST}>
        <boxGeometry args={[1.9, 0.04, 0.92]} />
        <meshStandardMaterial color={palette.path} roughness={0.85} />
      </mesh>

      {/* Stylized Biome Props (Trees / Cacti / Towers) */}
      {(
        [
          [-2.1, -1.45, 1.05],
          [-1.3, -1.65, 0.85],
          [1.95, 1.35, 1.1],
          [2.25, 0.65, 0.82],
          [-2.05, 1.5, 0.92],
        ] as const
      ).map(([tx, tz, sc], idx) => (
        <group
          key={`prop-${idx}`}
          position={[tx, 0.12, tz]}
          scale={[sc, sc, sc]}
        >
          {isArid ? (
            <mesh position={[0, 0.42, 0]} raycast={NO_RAYCAST}>
              <cylinderGeometry args={[0.14, 0.17, 0.84, 6]} />
              <meshStandardMaterial color={palette.foliageA} roughness={0.85} />
            </mesh>
          ) : isGraveOrCastle ? (
            <>
              <mesh position={[0, 0.38, 0]} raycast={NO_RAYCAST}>
                <boxGeometry args={[0.38, 0.76, 0.38]} />
                <meshStandardMaterial color={palette.rock} roughness={0.82} />
              </mesh>
              <mesh position={[0, 0.86, 0]} raycast={NO_RAYCAST}>
                <coneGeometry args={[0.34, 0.38, 4]} />
                <meshStandardMaterial
                  color={palette.foliageB}
                  roughness={0.78}
                />
              </mesh>
            </>
          ) : (
            <>
              <mesh position={[0, 0.22, 0]} raycast={NO_RAYCAST}>
                <cylinderGeometry args={[0.09, 0.12, 0.44, 6]} />
                <meshStandardMaterial color={palette.trunk} roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.64, 0]} raycast={NO_RAYCAST}>
                <coneGeometry args={[0.42, 0.78, 7]} />
                <meshStandardMaterial
                  color={idx % 2 === 0 ? palette.foliageA : palette.foliageB}
                  roughness={0.82}
                />
              </mesh>
            </>
          )}
        </group>
      ))}

      {/* Stylized Rocks */}
      {(
        [
          [0.1, 1.55, 0.34],
          [-0.45, -1.5, 0.28],
          [2.1, -1.6, 0.3],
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

      {/* Farol Pedestal & Mini Beacon / Dark Lock Silhouette */}
      <group position={[1.45, 0.16, -1.0]}>
        <mesh position={[0, 0.16, 0]} raycast={NO_RAYCAST}>
          <cylinderGeometry args={[0.34, 0.42, 0.32, 8]} />
          <meshStandardMaterial
            color={spec.locked ? '#100a24' : '#30204E'}
            roughness={0.7}
          />
        </mesh>
        <group ref={floatRef} position={[0, 1.15, 0]}>
          {spec.locked ? (
            <>
              {/* Dark silhouette lock crystal */}
              <mesh raycast={NO_RAYCAST}>
                <octahedronGeometry args={[0.34, 0]} />
                <meshStandardMaterial
                  color="#120B2E"
                  emissive="#1e1342"
                  emissiveIntensity={0.22}
                  roughness={0.6}
                />
              </mesh>
              <mesh position={[0, 0.44, 0]} raycast={NO_RAYCAST}>
                <torusGeometry args={[0.16, 0.045, 8, 16, Math.PI]} />
                <meshStandardMaterial color="#251a4a" roughness={0.7} />
              </mesh>
            </>
          ) : (
            <mesh raycast={NO_RAYCAST}>
              <octahedronGeometry args={[0.36, 0]} />
              <meshStandardMaterial
                color={palette.beacon}
                emissive={palette.beacon}
                emissiveIntensity={0.65}
                roughness={0.25}
              />
            </mesh>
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
  boardW,
  boardD,
  isSoftwareGl = false,
}) => {
  const neighbors = useMemo(() => {
    const currentIndex = STAGE_ORDER.indexOf(stageId);
    if (currentIndex < 0) return [] as NeighborSpec[];

    const hw = boardW * 0.5;
    const hd = boardD * 0.5;
    const list: NeighborSpec[] = [];

    // Previous arena to the back-left
    if (currentIndex > 0) {
      const prevIdx = currentIndex - 1;
      const prevStage = STAGES[STAGE_ORDER[prevIdx]];
      if (prevStage) {
        const pos: [number, number, number] = [-(hw + 8.4), -0.35, -(hd + 2.2)];
        list.push({
          key: `neighbor-prev-${prevStage.id}`,
          stageIndex: prevIdx,
          biome: prevStage.biome,
          position: pos,
          rotY: 0.14,
          locked: prevIdx > maxUnlockedIndex,
          bridgeStart: [-(hw + 0.22), -0.02, -hd * 0.35],
          bridgeEnd: [pos[0] + ISLAND_W * 0.48, pos[1] + 0.08, pos[2] + 0.35],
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
          bridgeStart: [nextPos[0] + 1.1, nextPos[1] + 0.08, nextPos[2] - ISLAND_D * 0.48],
          bridgeEnd: [pos2[0] - 1.2, pos2[1] + 0.08, pos2[2] + ISLAND_D * 0.48],
        });
      }
    }

    return list;
  }, [stageId, maxUnlockedIndex, boardW, boardD]);

  if (neighbors.length === 0) return null;

  return (
    <group>
      {neighbors.map((spec) => (
        <React.Fragment key={spec.key}>
          <WoodenBridge3D
            start={spec.bridgeStart}
            end={spec.bridgeEnd}
            locked={spec.locked}
          />
          <NeighborIslandMesh spec={spec} isSoftwareGl={isSoftwareGl} />
        </React.Fragment>
      ))}
    </group>
  );
};
