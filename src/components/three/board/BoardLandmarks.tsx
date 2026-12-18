import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { gridCellToWorld } from '../../../game/constants';
import type { BiomeType, KenneyMapLayout } from '../../../types/game';

const _waterDummy = new THREE.Object3D();

function createCornerFlowGeometry(tileSize: number, segments = 14): THREE.BufferGeometry {
  const halfTile = tileSize * 0.5;
  const halfWidth = tileSize * 0.22;
  const innerR = halfTile - halfWidth;
  const outerR = halfTile + halfWidth;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const theta = Math.PI + t * (Math.PI * 0.5);
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);

    // Inner vertex (u = 0) and outer vertex (u = 1) in XZ plane around pivot (+halfTile, +halfTile)
    positions.push(
      halfTile + innerR * cos,
      0,
      halfTile + innerR * sin,
      halfTile + outerR * cos,
      0,
      halfTile + outerR * sin,
    );
    uvs.push(0, t, 1, t);

    if (i < segments) {
      const base = i * 2;
      indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function resolveCornerYaw(
  col: number,
  row: number,
  waterCoordSet: Set<string>,
  fallbackRotYDeg: number,
): number {
  const dirs: Array<[number, number]> = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  const connected = dirs.filter(([dc, dr]) => waterCoordSet.has(`${col + dc},${row + dr}`));

  if (connected.length >= 2) {
    for (let i = 0; i < connected.length; i++) {
      for (let j = i + 1; j < connected.length; j++) {
        const dx = connected[i][0] + connected[j][0];
        const dz = connected[i][1] + connected[j][1];
        if (dx !== 0 && dz !== 0) {
          if (dx > 0 && dz > 0) return 0;
          if (dx > 0 && dz < 0) return Math.PI / 2;
          if (dx < 0 && dz < 0) return Math.PI;
          return -Math.PI / 2;
        }
      }
    }
  }

  return THREE.MathUtils.degToRad(fallbackRotYDeg);
}

export const WaterFlowOverlay: React.FC<{
  layout: KenneyMapLayout;
}> = ({ layout }) => {
  const straightMeshRef = useRef<THREE.InstancedMesh>(null);
  const cornerMeshRef = useRef<THREE.InstancedMesh>(null);

  const { straightItems, cornerItems } = useMemo(() => {
    const straight: Array<{ x: number; z: number; rotY: number }> = [];
    const corner: Array<{ x: number; z: number; rotY: number }> = [];
    const waterCoordSet = new Set<string>();

    for (const cell of layout.cells) {
      if (
        cell.kind === 'water' ||
        cell.model.includes('river') ||
        cell.model.includes('bridge')
      ) {
        waterCoordSet.add(`${cell.col},${cell.row}`);
      }
    }

    for (const cell of layout.cells) {
      if (cell.kind !== 'water') continue;
      const [wx, wz] = gridCellToWorld(cell.col, cell.row, layout);
      if (cell.model.includes('corner')) {
        corner.push({
          x: wx,
          z: wz,
          rotY: resolveCornerYaw(cell.col, cell.row, waterCoordSet, cell.rotYDeg),
        });
      } else {
        straight.push({
          x: wx,
          z: wz,
          rotY: THREE.MathUtils.degToRad(cell.rotYDeg),
        });
      }
    }
    return { straightItems: straight, cornerItems: corner };
  }, [layout]);

  const planeGeo = useMemo(
    () => new THREE.PlaneGeometry(layout.tileSize * 0.44, layout.tileSize * 0.94),
    [layout.tileSize],
  );

  const cornerGeo = useMemo(
    () => createCornerFlowGeometry(layout.tileSize),
    [layout.tileSize],
  );

  const flowMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uBaseColor: { value: new THREE.Color('#06b6d4') },
          uFoamColor: { value: new THREE.Color('#ecfeff') },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec4 worldPos = vec4(position, 1.0);
            #ifdef USE_INSTANCING
              worldPos = instanceMatrix * worldPos;
            #endif
            gl_Position = projectionMatrix * modelViewMatrix * worldPos;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uBaseColor;
          uniform vec3 uFoamColor;
          varying vec2 vUv;
          void main() {
            float edgeFade = smoothstep(0.0, 0.24, vUv.x) * (1.0 - smoothstep(0.76, 1.0, vUv.x));
            float streamA = smoothstep(0.52, 0.94, sin((vUv.y - uTime * 0.6) * 12.566 + vUv.x * 3.14));
            float streamB = smoothstep(0.62, 0.97, sin((vUv.y - uTime * 0.42 + 0.35) * 18.849 - vUv.x * 4.2));
            float foam = clamp(streamA * 0.65 + streamB * 0.55, 0.0, 1.0);
            vec3 color = mix(uBaseColor, uFoamColor, foam);
            float alpha = (0.14 + foam * 0.36) * edgeFade;
            gl_FragColor = vec4(color, alpha);
          }
        `,
      }),
    [],
  );

  useLayoutEffect(() => {
    const y = layout.pathFloorY + 0.008;

    const straightMesh = straightMeshRef.current;
    if (straightMesh && straightItems.length > 0) {
      straightMesh.count = straightItems.length;
      for (let i = 0; i < straightItems.length; i++) {
        const item = straightItems[i];
        _waterDummy.position.set(item.x, y, item.z);
        _waterDummy.rotation.set(-Math.PI / 2, item.rotY, 0, 'YXZ');
        _waterDummy.scale.set(1, 1, 1);
        _waterDummy.updateMatrix();
        straightMesh.setMatrixAt(i, _waterDummy.matrix);
      }
      straightMesh.instanceMatrix.needsUpdate = true;
      straightMesh.computeBoundingSphere();
    }

    const cornerMesh = cornerMeshRef.current;
    if (cornerMesh && cornerItems.length > 0) {
      cornerMesh.count = cornerItems.length;
      for (let i = 0; i < cornerItems.length; i++) {
        const item = cornerItems[i];
        _waterDummy.position.set(item.x, y, item.z);
        _waterDummy.rotation.set(0, item.rotY, 0);
        _waterDummy.scale.set(1, 1, 1);
        _waterDummy.updateMatrix();
        cornerMesh.setMatrixAt(i, _waterDummy.matrix);
      }
      cornerMesh.instanceMatrix.needsUpdate = true;
      cornerMesh.computeBoundingSphere();
    }
  }, [straightItems, cornerItems, layout.pathFloorY]);

  useEffect(() => {
    return () => {
      planeGeo.dispose();
      cornerGeo.dispose();
      flowMaterial.dispose();
    };
  }, [planeGeo, cornerGeo, flowMaterial]);

  useFrame((state) => {
    flowMaterial.uniforms.uTime.value = state.clock.elapsedTime;
  });

  if (straightItems.length === 0 && cornerItems.length === 0) return null;

  return (
    <group>
      {straightItems.length > 0 && (
        <instancedMesh
          ref={straightMeshRef}
          args={[planeGeo, flowMaterial, straightItems.length]}
          renderOrder={2}
          raycast={() => null}
          dispose={null}
        />
      )}
      {cornerItems.length > 0 && (
        <instancedMesh
          ref={cornerMeshRef}
          args={[cornerGeo, flowMaterial, cornerItems.length]}
          renderOrder={2}
          raycast={() => null}
          dispose={null}
        />
      )}
    </group>
  );
};

export const EntranceTunnelPortal: React.FC<{
  position: [number, number, number];
  yaw: number;
  biome: BiomeType;
}> = ({ position, yaw, biome }) => {
  const pillarColor =
    biome === 'snow'
      ? '#64748b'
      : biome === 'castle' || biome === 'graveyard'
        ? '#3f3f46'
        : biome === 'coast' || biome === 'arid'
          ? '#785a3c'
          : '#57534e';
  const capColor = biome === 'snow' ? '#e2e8f0' : '#E8A317';

  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {/* Recessed dark portal threshold */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, -0.04]} renderOrder={2} raycast={() => null}>
        <circleGeometry args={[0.31, 24]} />
        <meshBasicMaterial color="#201336" transparent opacity={0.82} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={3} raycast={() => null}>
        <ringGeometry args={[0.3, 0.45, 28]} />
        <meshBasicMaterial color="#B9A5E8" transparent opacity={0.88} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {/* Rear flanking pillars (positioned behind startWp so path ahead stays unobstructed) */}
      {([-0.42, 0.42] as const).map((px, idx) => (
        <group key={idx} position={[px, 0, -0.18]}>
          <mesh position={[0, 0.19, 0]} raycast={() => null}>
            <boxGeometry args={[0.13, 0.38, 0.15]} />
            <meshStandardMaterial color={pillarColor} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.41, 0]} raycast={() => null}>
            <boxGeometry args={[0.16, 0.06, 0.18]} />
            <meshStandardMaterial color={capColor} roughness={0.55} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.04, -0.18]} renderOrder={3} raycast={() => null}>
        <torusGeometry args={[0.42, 0.05, 10, 24, Math.PI]} />
        <meshStandardMaterial
          color="#B9A5E8"
          emissive="#5B3A92"
          emissiveIntensity={1.0}
          roughness={0.3}
        />
      </mesh>
    </group>
  );
};
