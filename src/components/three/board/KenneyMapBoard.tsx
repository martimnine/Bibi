import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { STAGES, gridCellToWorld } from '../../../game/constants';
import { getBridgeCurrentZoneForStage, samplePathPosition } from '../../../game/rules';
import {
  loadKenneyKitBatch,
  type KenneyKitBatch,
} from '../../../three/kenneyKitLoader';
import type { KenneyGridCell, OwnedUnit, StageId } from '../../../types/game';
import {
  AnimatedPathChevrons,
  BridgeCurrentZone3D,
  DefenseShield3D,
} from './BoardEffects';
import {
  AmbientBiomeCritters,
  EdgeWaterfallOverlay,
  EntranceTunnelPortal,
  GrassShimmerOverlay,
  UndergroundTunnelArch,
  WaterFlowOverlay,
} from './BoardLandmarks';
import { StylizedSkyDome } from './StylizedSkyDome';
import { NeighboringArenas3D } from './NeighboringArenas3D';
import { ArenaCrowds3D } from './ArenaCrowds3D';

interface KenneyMapBoardProps {
  stageId: StageId;
  maxUnlockedIndex?: number;
  teamUnitIds?: string[];
  ownedUnits?: OwnedUnit[];
  alliedCrowdCount?: number;
  enemyCrowdCount?: number;
  isSoftwareGl: boolean;
  livesRatio: number;
  onGroundPointerMove: (e: ThreeEvent<PointerEvent>) => void;
  onGroundPointerLeave: () => void;
  onGroundClick: (e: ThreeEvent<MouseEvent>) => void;
}

interface PlacementItem {
  x: number;
  y: number;
  z: number;
  rotYRad: number;
  scale: number;
  tint?: [number, number, number];
}

interface GroupedModelInstances {
  model: string;
  items: PlacementItem[];
}

const _dummy = new THREE.Object3D();
const _tintColor = new THREE.Color();

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function nextUnit(state: { value: number }): number {
  let t = (state.value += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const ORGANIC_PROP_RE =
  /tree|pine|palm|oak|birch|bush|shrub|rock|stone|boulder|pebble|cactus|flower|plant|grass|mushroom|stump|log|fern|reed|bamboo|coral|snow-detail|crystal|foliage|hedge/i;
const STRUCTURED_PROP_RE =
  /fence|wall|tower|house|gate|bridge|sign|bench|lamp|windmill|statue|pillar|arch|tent|crate|barrel|well|cart/i;

function isOrganicNatureProp(model: string): boolean {
  return ORGANIC_PROP_RE.test(model) && !STRUCTURED_PROP_RE.test(model);
}

const InstancedModelGroup: React.FC<{
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  items: PlacementItem[];
  castShadow: boolean;
  receiveShadow: boolean;
}> = ({ geometry, material, items, castShadow, receiveShadow }) => {
  const { invalidate } = useThree();
  const meshRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const hasTints = items.some((item) => item.tint !== undefined);
    mesh.count = items.length;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      _dummy.position.set(item.x, item.y, item.z);
      _dummy.rotation.set(0, item.rotYRad, 0);
      _dummy.scale.set(item.scale, item.scale, item.scale);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);

      if (hasTints) {
        if (item.tint) {
          _tintColor.setRGB(item.tint[0], item.tint[1], item.tint[2]);
        } else {
          _tintColor.setRGB(1, 1, 1);
        }
        mesh.setColorAt(i, _tintColor);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (hasTints && mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
    mesh.computeBoundingSphere();
    invalidate();
  }, [geometry, material, items, invalidate]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, items.length]}
      dispose={null}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      raycast={() => null}
    />
  );
};

export const KenneyMapBoard: React.FC<KenneyMapBoardProps> = ({
  stageId,
  maxUnlockedIndex = 0,
  teamUnitIds = [],
  ownedUnits = [],
  alliedCrowdCount = 0,
  enemyCrowdCount = 0,
  isSoftwareGl,
  livesRatio,
  onGroundPointerMove,
  onGroundPointerLeave,
  onGroundClick,
}) => {
  const { invalidate } = useThree();
  const stage = STAGES[stageId];
  const layout = stage.gridLayout;
  const bridgeCurrentZone = getBridgeCurrentZoneForStage(stageId);
  const [loadedBatchState, setLoadedBatchState] = useState<{
    stageId: StageId;
    batch: KenneyKitBatch;
  } | null>(null);
  const kitBatch =
    loadedBatchState && loadedBatchState.stageId === stageId
      ? loadedBatchState.batch
      : null;

  const isDebugMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('debug') === '1';
  }, []);

  const { modelGroups, uniqueModels } = useMemo(() => {
    const map = new Map<string, PlacementItem[]>();
    const pushItem = (model: string, item: PlacementItem) => {
      const list = map.get(model);
      if (list) {
        list.push(item);
      } else {
        map.set(model, [item]);
      }
    };

    for (const cell of layout.cells) {
      const [wx, wz] = gridCellToWorld(cell.col, cell.row, layout);
      const rotYRad = THREE.MathUtils.degToRad(cell.rotYDeg);
      pushItem(cell.model, {
        x: wx,
        y: 0,
        z: wz,
        rotYRad,
        scale: layout.tileSize,
      });

      if (cell.propModel) {
        const isPathLevel =
          cell.kind === 'start' || cell.kind === 'path' || cell.kind === 'end';
        const prng = {
          value: hashSeed(`${stageId}:${cell.col},${cell.row}:${cell.propModel}`),
        };
        const scaleJitter = 0.9 + nextUnit(prng) * 0.2;
        const organic = isOrganicNatureProp(cell.propModel);
        const propRotY = organic
          ? rotYRad + (nextUnit(prng) - 0.5) * Math.PI * 2
          : rotYRad;
        const brightness = organic
          ? 0.96 + nextUnit(prng) * 0.16
          : 0.96 + nextUnit(prng) * 0.1;
        const warmth = organic ? (nextUnit(prng) - 0.45) * 0.1 : 0;
        const tint: [number, number, number] = [
          THREE.MathUtils.clamp(brightness + warmth, 0.88, 1.16),
          THREE.MathUtils.clamp(brightness + warmth * 0.4, 0.88, 1.16),
          THREE.MathUtils.clamp(brightness - warmth, 0.86, 1.14),
        ];

        pushItem(cell.propModel, {
          x: wx,
          y: isPathLevel ? layout.pathFloorY : layout.grassTopY,
          z: wz,
          rotYRad: propRotY,
          scale: layout.tileSize * scaleJitter,
          tint,
        });
      }
    }

    const groups: GroupedModelInstances[] = Array.from(map.entries()).map(
      ([model, items]) => ({ model, items }),
    );
    return {
      modelGroups: groups,
      uniqueModels: groups.map((g) => g.model),
    };
  }, [layout, stageId]);

  useEffect(() => {
    let active = true;
    let loadedBatch: KenneyKitBatch | null = null;
    setLoadedBatchState(null);

    loadKenneyKitBatch(uniqueModels)
      .then((batch) => {
        if (!active) {
          batch.dispose();
          return;
        }
        loadedBatch = batch;
        setLoadedBatchState({ stageId, batch });
        invalidate();
      })
      .catch(() => {});

    return () => {
      active = false;
      if (loadedBatch) {
        loadedBatch.dispose();
        loadedBatch = null;
      }
    };
  }, [stageId, uniqueModels, invalidate]);

  const boardW = layout.cols * layout.tileSize;
  const boardD = layout.rows * layout.tileSize;
  const waypoints = stage.waypoints;
  const startWp = waypoints[0];
  const secondWp = waypoints[1] ?? waypoints[0];
  const endWp = waypoints[waypoints.length - 1];
  const startYaw = Math.atan2(
    secondWp[0] - startWp[0],
    secondWp[2] - startWp[2],
  );
  const beaconColor =
    livesRatio > 0.5 ? '#38bdf8' : livesRatio > 0.25 ? '#facc15' : '#ef4444';

  const tunnelPortals = useMemo(() => {
    const spans = stage.undergroundSpans;
    if (!spans || spans.length === 0) return [];
    return spans.flatMap((span, idx) => {
      const entry = samplePathPosition(span.startRatio, stageId);
      const exit = samplePathPosition(span.endRatio, stageId);
      return [
        {
          key: `tunnel-${idx}-in`,
          kind: 'entrance' as const,
          position: [entry.x, layout.pathFloorY + 0.01, entry.z] as [number, number, number],
          yaw: entry.yaw,
        },
        {
          key: `tunnel-${idx}-out`,
          kind: 'exit' as const,
          position: [exit.x, layout.pathFloorY + 0.01, exit.z] as [number, number, number],
          yaw: exit.yaw,
        },
      ];
    });
  }, [stage.undergroundSpans, stageId, layout.pathFloorY]);

  const plinthColors = useMemo(() => {
    switch (stage.biome) {
      case 'snow':
        return { base: '#1e293b', rim: '#64748b' };
      case 'graveyard':
        return { base: '#18181b', rim: '#4b5563' };
      case 'castle':
        return { base: '#1f2430', rim: '#52525b' };
      case 'coast':
        return { base: '#4a3525', rim: '#8f6b47' };
      case 'arid':
        return { base: '#543822', rim: '#9a6b42' };
      case 'forest':
        return { base: '#2b2017', rim: '#5e4733' };
      default:
        return { base: '#332419', rim: '#6b5038' };
    }
  }, [stage.biome]);

  const debugCells = useMemo(() => {
    if (!isDebugMode) return [] as { cell: KenneyGridCell; x: number; z: number }[];
    return layout.cells.map((cell) => {
      const [x, z] = gridCellToWorld(cell.col, cell.row, layout);
      return { cell, x, z };
    });
  }, [isDebugMode, layout]);

  return (
    <group>
      {/* Stylized 3-Stop Sky Gradient, Drifting Clouds & Rim Accent */}
      <StylizedSkyDome biome={stage.biome} isSoftwareGl={isSoftwareGl} />

      {/* Neighboring World Arenas & Wooden Bridges (unlocked vs dark silhouette) */}
      <NeighboringArenas3D
        stageId={stageId}
        maxUnlockedIndex={maxUnlockedIndex}
        teamUnitIds={teamUnitIds}
        ownedUnits={ownedUnits}
        boardW={boardW}
        boardD={boardD}
        isSoftwareGl={isSoftwareGl}
      />

      {/* Two-Sided Cheering Crowds (Torcida Aliada & Torcida Inimiga) */}
      <ArenaCrowds3D
        stageId={stageId}
        maxUnlockedIndex={maxUnlockedIndex}
        alliedCrowdCount={alliedCrowdCount}
        enemyCrowdCount={enemyCrowdCount}
        teamUnitIds={teamUnitIds}
        ownedUnits={ownedUnits}
        boardW={boardW}
        boardD={boardD}
        isSoftwareGl={isSoftwareGl}
      />

      {/* Tabletop Diorama Earth Base Plinth with Chunky Bibitopia Trim */}
      <mesh position={[0, -0.34, 0]} receiveShadow={!isSoftwareGl}>
        <boxGeometry args={[boardW + 0.56, 0.58, boardD + 0.56]} />
        <meshStandardMaterial color="#30204E" roughness={0.78} />
      </mesh>
      <mesh position={[0, -0.14, 0]} receiveShadow={!isSoftwareGl}>
        <boxGeometry args={[boardW + 0.42, 0.24, boardD + 0.42]} />
        <meshStandardMaterial color={plinthColors.base} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.006, 0]} receiveShadow={!isSoftwareGl}>
        <boxGeometry args={[boardW + 0.24, 0.055, boardD + 0.24]} />
        <meshStandardMaterial color={plinthColors.rim} roughness={0.62} />
      </mesh>
      {/* Subtle Gold Accent Bevel Rim */}
      <mesh position={[0, -0.025, 0]} raycast={() => null}>
        <boxGeometry args={[boardW + 0.28, 0.022, boardD + 0.28]} />
        <meshStandardMaterial color="#E8A317" roughness={0.38} metalness={0.2} />
      </mesh>

      {/* Chunky Bibitopia Corner Bollards framing the Diorama */}
      {(
        [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ] as const
      ).map(([sx, sz], idx) => (
        <group
          key={`corner-bollard-${idx}`}
          position={[sx * (boardW * 0.5 + 0.16), 0.02, sz * (boardD * 0.5 + 0.16)]}
        >
          <mesh position={[0, 0.06, 0]} castShadow={!isSoftwareGl} receiveShadow={!isSoftwareGl} raycast={() => null}>
            <boxGeometry args={[0.24, 0.12, 0.24]} />
            <meshStandardMaterial color="#30204E" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.16, 0]} castShadow={!isSoftwareGl} raycast={() => null}>
            <boxGeometry args={[0.18, 0.1, 0.18]} />
            <meshStandardMaterial color="#5B3A92" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.23, 0]} castShadow={!isSoftwareGl} raycast={() => null}>
            <boxGeometry args={[0.21, 0.05, 0.21]} />
            <meshStandardMaterial color="#E8A317" roughness={0.35} metalness={0.22} />
          </mesh>
        </group>
      ))}

      {/* Raycast Floor Plane aligned to top of grass tiles */}
      <mesh
        position={[0, layout.grassTopY, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onPointerMove={onGroundPointerMove}
        onPointerLeave={onGroundPointerLeave}
        onClick={onGroundClick}
      >
        <planeGeometry args={[boardW, boardD]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Instanced Modular Tiles & Props */}
      {kitBatch &&
        modelGroups.map(({ model, items }) => {
          const entry = kitBatch.entries[model];
          if (!entry) return null;
          return (
            <InstancedModelGroup
              key={`${stageId}-${model}`}
              geometry={entry.geometry}
              material={entry.material}
              items={items}
              castShadow={!isSoftwareGl}
              receiveShadow={!isSoftwareGl}
            />
          );
        })}

      {/* Wind-Swept Grass & Biome Ground Shimmer */}
      <GrassShimmerOverlay layout={layout} biome={stage.biome} />

      {/* Subtle Animated Water Flow along straight river segments */}
      <WaterFlowOverlay layout={layout} />

      {/* Cascading Waterfalls where rivers touch the outer board edge */}
      <EdgeWaterfallOverlay layout={layout} />

      {/* Ambient Living Biome Critters (grazing cows, fireflies, etc.) */}
      <AmbientBiomeCritters layout={layout} biome={stage.biome} />

      {/* Animated Flowing Path Direction Chevrons */}
      <AnimatedPathChevrons
        waypoints={waypoints}
        y={layout.pathFloorY + 0.048}
        color="#fde047"
        spacing={0.92}
        size={0.9}
      />

      {/* Discrete Bridge Current Visual Zone (Stage 44 only) */}
      {bridgeCurrentZone && (
        <BridgeCurrentZone3D
          key={`bridge-current-${stageId}`}
          x={bridgeCurrentZone.x}
          y={layout.pathFloorY + 0.056}
          z={bridgeCurrentZone.z}
          radius={bridgeCurrentZone.radius}
        />
      )}

      {/* Entrance Spawn Portal & Rear Framing Pillars oriented by startYaw */}
      <EntranceTunnelPortal
        position={[startWp[0], layout.grassTopY + 0.012, startWp[2]]}
        yaw={startYaw}
        biome={stage.biome}
      />

      {/* Underground Tunnel Entrance & Exit Arches */}
      {tunnelPortals.map((portal) => (
        <UndergroundTunnelArch
          key={portal.key}
          position={portal.position}
          yaw={portal.yaw}
          kind={portal.kind}
          biome={stage.biome}
        />
      ))}

      {/* Goal Defense Beacon & 3D Shield */}
      <group position={[endWp[0], layout.pathFloorY + 0.02, endWp[2]]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={3} raycast={() => null}>
          <ringGeometry args={[0.3, 0.46, 28]} />
          <meshBasicMaterial
            color={beaconColor}
            transparent
            opacity={0.88}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        <DefenseShield3D
          position={[0, 0.68, 0]}
          color={beaconColor}
          scale={0.98}
        />
      </group>

      {/* Optional Grid Debug Wireframe (?debug=1) */}
      {isDebugMode &&
        debugCells.map(({ cell, x, z }) => {
          const color =
            cell.kind === 'build'
              ? '#4ade80'
              : cell.kind === 'path' || cell.kind === 'start' || cell.kind === 'end'
                ? '#facc15'
                : '#ef4444';
          return (
            <mesh
              key={`dbg-${cell.col}-${cell.row}`}
              position={[x, layout.grassTopY + 0.025, z]}
              rotation={[-Math.PI / 2, 0, 0]}
              raycast={() => null}
            >
              <ringGeometry args={[0.46, 0.52, 4]} />
              <meshBasicMaterial color={color} side={THREE.DoubleSide} />
            </mesh>
          );
        })}
    </group>
  );
};
