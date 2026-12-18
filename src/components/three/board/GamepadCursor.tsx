import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { STAGES, gridCellToWorld, worldToGridCell } from '../../../game/constants';
import { resolveBoardCellInteraction } from '../../../game/rules';
import type { GridCursorCoord } from '../../../hooks/useGamepadController';
import type { PlacedTower, StageId } from '../../../types/game';

interface GamepadCursorProps {
  stageId: StageId;
  cursorCell: GridCursorCoord | null;
  placedTowers: PlacedTower[];
  isPlacementMode: boolean;
  ignoreSlotId?: string;
}

export const GamepadCursor: React.FC<GamepadCursorProps> = ({
  stageId,
  cursorCell,
  placedTowers,
  isPlacementMode,
  ignoreSlotId,
}) => {
  const { invalidate } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const ringMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const cellInfo = useMemo(() => {
    if (!cursorCell) return null;
    const layout = STAGES[stageId].gridLayout;
    const [wx, wz] = gridCellToWorld(cursorCell.col, cursorCell.row, layout);
    const interaction = resolveBoardCellInteraction({
      x: wx,
      z: wz,
      stageId,
      placedTowers,
      isPlacementMode,
      ignoreSlotId,
    });
    if (!interaction) return null;

    const hasTower = placedTowers.some((t) => {
      const c = worldToGridCell(t.x, t.z, layout);
      return c !== null && c.col === cursorCell.col && c.row === cursorCell.row;
    });

    return {
      ...interaction,
      hasTower,
    };
  }, [cursorCell, stageId, placedTowers, isPlacementMode, ignoreSlotId]);

  const tileSize = cellInfo?.tileSize ?? 1.35;

  const geometries = useMemo(() => {
    const outerRing = new THREE.RingGeometry(tileSize * 0.34, tileSize * 0.43, 36);
    outerRing.rotateX(-Math.PI / 2);
    const innerRing = new THREE.RingGeometry(tileSize * 0.22, tileSize * 0.26, 36);
    innerRing.rotateX(-Math.PI / 2);
    return { outerRing, innerRing };
  }, [tileSize]);

  useEffect(() => {
    return () => {
      geometries.outerRing.dispose();
      geometries.innerRing.dispose();
    };
  }, [geometries]);

  useFrame((state) => {
    if (!cellInfo || !groupRef.current) return;
    const pulse = 1 + Math.sin(state.clock.elapsedTime * 5) * 0.045;
    groupRef.current.scale.set(pulse, 1, pulse);
    if (ringMatRef.current) {
      ringMatRef.current.opacity = 0.78 + Math.sin(state.clock.elapsedTime * 5) * 0.16;
    }
  });

  useEffect(() => {
    if (cellInfo) invalidate();
  }, [cellInfo, invalidate]);

  if (!cellInfo) return null;

  const ringColor = cellInfo.hasTower
    ? '#38BDF8'
    : cellInfo.valid
      ? '#FACC15'
      : '#FB7185';

  return (
    <group
      ref={groupRef}
      position={[cellInfo.cellX, cellInfo.surfaceY + 0.025, cellInfo.cellZ]}
    >
      <mesh geometry={geometries.outerRing} renderOrder={7}>
        <meshBasicMaterial
          ref={ringMatRef}
          color={ringColor}
          transparent
          opacity={0.85}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh geometry={geometries.innerRing} renderOrder={7}>
        <meshBasicMaterial
          color="#30204E"
          transparent
          opacity={0.65}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
};
