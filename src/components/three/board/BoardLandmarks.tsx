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
          uBaseColor: { value: new THREE.Color('#0ea5e9') },
          uMidColor: { value: new THREE.Color('#67e8f9') },
          uFoamColor: { value: new THREE.Color('#f0fdff') },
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
          uniform vec3 uMidColor;
          uniform vec3 uFoamColor;
          varying vec2 vUv;
          void main() {
            float edgeFade = smoothstep(0.0, 0.22, vUv.x) * (1.0 - smoothstep(0.78, 1.0, vUv.x));
            float streamA = smoothstep(0.48, 0.9, sin((vUv.y - uTime * 0.68) * 12.566 + vUv.x * 3.4));
            float streamB = smoothstep(0.58, 0.95, sin((vUv.y - uTime * 0.46 + 0.35) * 18.849 - vUv.x * 4.2));
            float foam = clamp(streamA * 0.65 + streamB * 0.55, 0.0, 1.0);

            // Stylized sun-glint shimmer speckles
            float glintWave = sin(vUv.x * 26.0 + uTime * 2.2) * sin((vUv.y - uTime * 0.55) * 30.0);
            float glint = smoothstep(0.86, 0.98, glintWave) * 0.85;

            vec3 color = mix(uBaseColor, uMidColor, streamA * 0.7);
            color = mix(color, uFoamColor, clamp(foam * 0.85 + glint, 0.0, 1.0));
            float alpha = (0.22 + foam * 0.42 + glint * 0.35) * edgeFade;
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

function getGrassShimmerColors(biome: BiomeType): { primary: string; glint: string; opacity: number } {
  switch (biome) {
    case 'snow':
      return { primary: '#e0f2fe', glint: '#ffffff', opacity: 0.24 };
    case 'arid':
      return { primary: '#fde68a', glint: '#fef3c7', opacity: 0.2 };
    case 'graveyard':
    case 'castle':
      return { primary: '#c4b5fd', glint: '#E8A317', opacity: 0.16 };
    case 'coast':
      return { primary: '#6ee7b7', glint: '#a5f3fc', opacity: 0.2 };
    case 'forest':
      return { primary: '#86efac', glint: '#fef08a', opacity: 0.2 };
    case 'grassland':
    case 'town':
    default:
      return { primary: '#bef264', glint: '#fef08a', opacity: 0.22 };
  }
}

export const GrassShimmerOverlay: React.FC<{
  layout: KenneyMapLayout;
  biome: BiomeType;
}> = ({ layout, biome }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const grassCells = useMemo(() => {
    const items: Array<{ x: number; z: number }> = [];
    for (const cell of layout.cells) {
      if (cell.kind !== 'build' && cell.kind !== 'blocked') continue;
      if (cell.model.includes('river') || cell.model.includes('water') || cell.model.includes('bridge')) {
        continue;
      }
      const [wx, wz] = gridCellToWorld(cell.col, cell.row, layout);
      items.push({ x: wx, z: wz });
    }
    return items;
  }, [layout]);

  const planeGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(layout.tileSize * 0.92, layout.tileSize * 0.92);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, [layout.tileSize]);

  const colors = useMemo(() => getGrassShimmerColors(biome), [biome]);

  const shimmerMat = useMemo(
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
          uPrimaryColor: { value: new THREE.Color(colors.primary) },
          uGlintColor: { value: new THREE.Color(colors.glint) },
          uOpacity: { value: colors.opacity },
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            vUv = uv;
            vec4 worldPos = vec4(position, 1.0);
            #ifdef USE_INSTANCING
              worldPos = instanceMatrix * worldPos;
            #endif
            vWorldPos = worldPos.xyz;
            gl_Position = projectionMatrix * modelViewMatrix * worldPos;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uPrimaryColor;
          uniform vec3 uGlintColor;
          uniform float uOpacity;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            // Soft edge vignette per tile so shimmer blends smoothly
            float edge = smoothstep(0.0, 0.25, vUv.x) * (1.0 - smoothstep(0.75, 1.0, vUv.x))
                       * smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.75, 1.0, vUv.y));
            // Diagonal rolling wind wave across world coordinates
            float windWave = sin(vWorldPos.x * 0.85 + vWorldPos.z * 0.65 - uTime * 1.85);
            float waveBand = smoothstep(0.2, 0.95, windWave);
            // Tiny sun-sparkle glints riding the wind wave
            float sparkleNoise = sin(vWorldPos.x * 9.5 + uTime * 1.4) * sin(vWorldPos.z * 9.5 - uTime * 1.1);
            float sparkle = smoothstep(0.84, 0.98, sparkleNoise) * waveBand;

            vec3 col = mix(uPrimaryColor, uGlintColor, sparkle);
            float alpha = (waveBand * uOpacity + sparkle * 0.32) * edge;
            gl_FragColor = vec4(col, alpha);
          }
        `,
      }),
    [colors],
  );

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || grassCells.length === 0) return;
    const y = layout.grassTopY + 0.008;
    mesh.count = grassCells.length;
    for (let i = 0; i < grassCells.length; i++) {
      _waterDummy.position.set(grassCells[i].x, y, grassCells[i].z);
      _waterDummy.rotation.set(0, 0, 0);
      _waterDummy.scale.set(1, 1, 1);
      _waterDummy.updateMatrix();
      mesh.setMatrixAt(i, _waterDummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [grassCells, layout.grassTopY]);

  useEffect(() => {
    return () => {
      planeGeo.dispose();
      shimmerMat.dispose();
    };
  }, [planeGeo, shimmerMat]);

  useFrame((state) => {
    shimmerMat.uniforms.uTime.value = state.clock.elapsedTime;
  });

  if (grassCells.length === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[planeGeo, shimmerMat, grassCells.length]}
      renderOrder={1}
      raycast={() => null}
      dispose={null}
    />
  );
};

export const EntranceTunnelPortal: React.FC<{
  position: [number, number, number];
  yaw: number;
  biome: BiomeType;
}> = ({ position, yaw, biome }) => {
  const vortexRef = useRef<THREE.Mesh>(null);
  const pillarColor =
    biome === 'snow'
      ? '#64748b'
      : biome === 'castle' || biome === 'graveyard'
        ? '#30204E'
        : biome === 'coast' || biome === 'arid'
          ? '#855836'
          : '#57534e';
  const capColor = biome === 'snow' ? '#e2e8f0' : '#E8A317';

  useFrame((state) => {
    if (!vortexRef.current) return;
    const t = state.clock.elapsedTime;
    vortexRef.current.rotation.z = t * 1.4;
    const pulse = 1 + Math.sin(t * 3.0) * 0.06;
    vortexRef.current.scale.set(pulse, pulse, 1);
  });

  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {/* Recessed dark Bibitopia portal threshold */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, -0.04]} renderOrder={2} raycast={() => null}>
        <circleGeometry args={[0.34, 24]} />
        <meshBasicMaterial color="#30204E" transparent opacity={0.88} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={3} raycast={() => null}>
        <ringGeometry args={[0.31, 0.48, 28]} />
        <meshBasicMaterial color="#B9A5E8" transparent opacity={0.92} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Chunky Rear Flanking Pillars with Bibitopia Purple & Gold Trim */}
      {([-0.44, 0.44] as const).map((px, idx) => (
        <group key={idx} position={[px, 0, -0.18]}>
          {/* Stepped base */}
          <mesh position={[0, 0.05, 0]} castShadow receiveShadow raycast={() => null}>
            <boxGeometry args={[0.2, 0.1, 0.22]} />
            <meshStandardMaterial color="#30204E" roughness={0.65} />
          </mesh>
          {/* Chunky shaft */}
          <mesh position={[0, 0.24, 0]} castShadow receiveShadow raycast={() => null}>
            <boxGeometry args={[0.15, 0.34, 0.17]} />
            <meshStandardMaterial color={pillarColor} roughness={0.7} />
          </mesh>
          {/* Purple accent band */}
          <mesh position={[0, 0.36, 0]} castShadow raycast={() => null}>
            <boxGeometry args={[0.17, 0.05, 0.19]} />
            <meshStandardMaterial color="#5B3A92" roughness={0.45} />
          </mesh>
          {/* Gold cap */}
          <mesh position={[0, 0.44, 0]} castShadow raycast={() => null}>
            <boxGeometry args={[0.2, 0.07, 0.21]} />
            <meshStandardMaterial color={capColor} roughness={0.35} metalness={0.2} />
          </mesh>
        </group>
      ))}

      {/* Chunky Archway & Keystone Crest */}
      <mesh position={[0, 0.08, -0.18]} castShadow renderOrder={3} raycast={() => null}>
        <torusGeometry args={[0.44, 0.068, 12, 24, Math.PI]} />
        <meshStandardMaterial
          color="#5B3A92"
          emissive="#5B3A92"
          emissiveIntensity={0.45}
          roughness={0.35}
        />
      </mesh>
      <mesh position={[0, 0.52, -0.18]} castShadow renderOrder={3} raycast={() => null}>
        <boxGeometry args={[0.18, 0.12, 0.16]} />
        <meshStandardMaterial color="#E8A317" roughness={0.32} metalness={0.25} />
      </mesh>

      {/* Swirling Portal Vortex Core */}
      <mesh ref={vortexRef} position={[0, 0.24, -0.2]} renderOrder={3} raycast={() => null}>
        <ringGeometry args={[0.08, 0.29, 6]} />
        <meshBasicMaterial
          color="#F6F4EF"
          transparent
          opacity={0.72}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
};

export const UndergroundTunnelArch: React.FC<{
  position: [number, number, number];
  yaw: number;
  kind: 'entrance' | 'exit';
  biome: BiomeType;
}> = ({ position, yaw, kind, biome }) => {
  const stoneColor =
    biome === 'snow'
      ? '#64748b'
      : biome === 'arid'
        ? '#9a6b42'
        : biome === 'castle' || biome === 'graveyard'
          ? '#3f3f46'
          : '#57534e';
  const timberColor =
    biome === 'snow'
      ? '#475569'
      : biome === 'coast' || biome === 'arid'
        ? '#78350f'
        : '#6b4423';
  const lanternColor = kind === 'entrance' ? '#f59e0b' : '#38bdf8';

  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {/* Dark recessed tunnel floor & mouth */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.006, 0]}
        renderOrder={2}
        raycast={() => null}
      >
        <circleGeometry args={[0.31, 20]} />
        <meshBasicMaterial
          color="#09090b"
          transparent
          opacity={0.92}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Stone side piers */}
      {([-0.34, 0.34] as const).map((px, idx) => (
        <group key={idx} position={[px, 0, 0]}>
          <mesh position={[0, 0.05, 0]} castShadow receiveShadow raycast={() => null}>
            <boxGeometry args={[0.16, 0.1, 0.24]} />
            <meshStandardMaterial color={stoneColor} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow raycast={() => null}>
            <boxGeometry args={[0.13, 0.26, 0.2]} />
            <meshStandardMaterial color={stoneColor} roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.37, 0]} castShadow raycast={() => null}>
            <boxGeometry args={[0.15, 0.05, 0.22]} />
            <meshStandardMaterial color={timberColor} roughness={0.72} />
          </mesh>
        </group>
      ))}

      {/* Stone arch & timber lintel beam */}
      <mesh position={[0, 0.12, 0]} castShadow raycast={() => null}>
        <torusGeometry args={[0.34, 0.065, 10, 20, Math.PI]} />
        <meshStandardMaterial color={stoneColor} roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.44, 0]} castShadow raycast={() => null}>
        <boxGeometry args={[0.84, 0.08, 0.2]} />
        <meshStandardMaterial color={timberColor} roughness={0.75} />
      </mesh>

      {/* Keystone & subtle directional lantern */}
      <mesh position={[0, 0.49, 0.08]} castShadow raycast={() => null}>
        <boxGeometry args={[0.12, 0.1, 0.08]} />
        <meshStandardMaterial
          color={lanternColor}
          emissive={lanternColor}
          emissiveIntensity={0.65}
          roughness={0.35}
        />
      </mesh>
    </group>
  );
};

/**
 * Animated cascading waterfalls wherever a river/water tile touches the outer edge of the board.
 */
export const EdgeWaterfallOverlay: React.FC<{
  layout: KenneyMapLayout;
}> = ({ layout }) => {
  const falls = useMemo(() => {
    const list: Array<{ x: number; z: number; rotY: number }> = [];
    const halfTile = layout.tileSize * 0.5;
    for (const cell of layout.cells) {
      if (cell.kind !== 'water') continue;
      const [wx, wz] = gridCellToWorld(cell.col, cell.row, layout);
      if (cell.row === 0) {
        list.push({ x: wx, z: wz - halfTile - 0.02, rotY: Math.PI });
      }
      if (cell.row === layout.rows - 1) {
        list.push({ x: wx, z: wz + halfTile + 0.02, rotY: 0 });
      }
      if (cell.col === 0) {
        list.push({ x: wx - halfTile - 0.02, z: wz, rotY: -Math.PI / 2 });
      }
      if (cell.col === layout.cols - 1) {
        list.push({ x: wx + halfTile + 0.02, z: wz, rotY: Math.PI / 2 });
      }
    }
    return list;
  }, [layout]);

  const fallMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uTopColor: { value: new THREE.Color('#38bdf8') },
          uFoamColor: { value: new THREE.Color('#f0fdff') },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uTopColor;
          uniform vec3 uFoamColor;
          varying vec2 vUv;
          void main() {
            float edge = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
            float bottomFade = smoothstep(0.0, 0.28, vUv.y);
            float streakA = smoothstep(0.42, 0.9, sin((vUv.y + uTime * 1.45) * 18.0 + vUv.x * 6.0));
            float streakB = smoothstep(0.55, 0.95, sin((vUv.y + uTime * 2.05) * 26.0 - vUv.x * 8.0));
            float lipFoam = smoothstep(0.84, 0.98, vUv.y) * 0.85;
            float foam = clamp(streakA * 0.55 + streakB * 0.55 + lipFoam, 0.0, 1.0);
            vec3 col = mix(uTopColor, uFoamColor, foam);
            float alpha = edge * bottomFade * (0.62 + foam * 0.3);
            gl_FragColor = vec4(col, alpha);
          }
        `,
      }),
    [],
  );

  useEffect(() => () => fallMaterial.dispose(), [fallMaterial]);

  useFrame((_, delta) => {
    fallMaterial.uniforms.uTime.value += Math.min(delta, 0.05);
  });

  if (falls.length === 0) return null;

  const fallHeight = 1.55;
  const fallWidth = layout.tileSize * 0.46;
  const topY = layout.grassTopY - 0.04;

  return (
    <group>
      {falls.map((f, idx) => (
        <group
          key={`waterfall-${idx}`}
          position={[f.x, topY - fallHeight * 0.5, f.z]}
          rotation={[0, f.rotY, 0]}
        >
          <mesh material={fallMaterial} renderOrder={4} raycast={() => null}>
            <planeGeometry args={[fallWidth, fallHeight]} />
          </mesh>
          <mesh
            position={[0, fallHeight * 0.5 - 0.03, 0.04]}
            renderOrder={4}
            raycast={() => null}
          >
            <boxGeometry args={[fallWidth * 0.95, 0.08, 0.1]} />
            <meshBasicMaterial color="#e0f2fe" transparent opacity={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

interface CritterSpot {
  x: number;
  y: number;
  z: number;
  rotY: number;
  phase: number;
}

const GrazingCowMesh: React.FC<{ spot: CritterSpot }> = ({ spot }) => {
  const headRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() + spot.phase;
    if (headRef.current) {
      headRef.current.rotation.x = 0.25 + Math.sin(t * 1.9) * 0.28;
    }
    if (bodyRef.current) {
      bodyRef.current.position.y = Math.abs(Math.sin(t * 0.8)) * 0.015;
    }
  });

  return (
    <group
      ref={bodyRef}
      position={[spot.x, spot.y, spot.z]}
      rotation={[0, spot.rotY, 0]}
    >
      {/* Body */}
      <mesh position={[0, 0.15, 0]} castShadow raycast={() => null}>
        <boxGeometry args={[0.2, 0.15, 0.3]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.75} />
      </mesh>
      {/* Dark cow spots */}
      <mesh position={[0.06, 0.18, -0.04]} raycast={() => null}>
        <boxGeometry args={[0.1, 0.1, 0.11]} />
        <meshStandardMaterial color="#1e1b2e" roughness={0.8} />
      </mesh>
      <mesh position={[-0.06, 0.16, 0.06]} raycast={() => null}>
        <boxGeometry args={[0.1, 0.09, 0.09]} />
        <meshStandardMaterial color="#1e1b2e" roughness={0.8} />
      </mesh>
      {/* Legs */}
      {(
        [
          [-0.065, 0.04, 0.1],
          [0.065, 0.04, 0.1],
          [-0.065, 0.04, -0.1],
          [0.065, 0.04, -0.1],
        ] as const
      ).map(([lx, ly, lz], i) => (
        <mesh key={i} position={[lx, ly, lz]} raycast={() => null}>
          <boxGeometry args={[0.045, 0.09, 0.045]} />
          <meshStandardMaterial color="#334155" roughness={0.85} />
        </mesh>
      ))}
      {/* Grazing Head */}
      <group ref={headRef} position={[0, 0.19, 0.17]}>
        <mesh raycast={() => null}>
          <boxGeometry args={[0.13, 0.12, 0.12]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.025, 0.065]} raycast={() => null}>
          <boxGeometry args={[0.1, 0.065, 0.035]} />
          <meshStandardMaterial color="#fda4af" roughness={0.7} />
        </mesh>
        <mesh position={[-0.055, 0.075, -0.01]} raycast={() => null}>
          <boxGeometry args={[0.028, 0.05, 0.028]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.6} />
        </mesh>
        <mesh position={[0.055, 0.075, -0.01]} raycast={() => null}>
          <boxGeometry args={[0.028, 0.05, 0.028]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
};

const FlutteringCritterMesh: React.FC<{
  spot: CritterSpot;
  color: string;
}> = ({ spot, color }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime() + spot.phase;
    ref.current.position.set(
      spot.x + Math.sin(t * 1.4) * 0.24,
      spot.y + 0.32 + Math.sin(t * 3.1) * 0.09,
      spot.z + Math.cos(t * 1.1) * 0.22,
    );
    ref.current.rotation.y = t * 1.4;
  });

  return (
    <group ref={ref}>
      <mesh raycast={() => null}>
        <octahedronGeometry args={[0.055, 0]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.6}
          roughness={0.35}
        />
      </mesh>
    </group>
  );
};

/**
 * Ambient living biome critters (grazing cows, snow bunnies, butterflies) on outer decorative grass tiles.
 */
export const AmbientBiomeCritters: React.FC<{
  layout: KenneyMapLayout;
  biome: BiomeType;
}> = ({ layout, biome }) => {
  const spots = useMemo(() => {
    const candidates: CritterSpot[] = [];
    for (const cell of layout.cells) {
      if (cell.kind !== 'blocked' || cell.propModel) continue;
      const isOuter =
        cell.col <= 1 ||
        cell.col >= layout.cols - 2 ||
        cell.row <= 1 ||
        cell.row >= layout.rows - 2;
      if (!isOuter) continue;
      const [wx, wz] = gridCellToWorld(cell.col, cell.row, layout);
      candidates.push({
        x: wx,
        y: layout.grassTopY,
        z: wz,
        rotY: ((cell.col * 37 + cell.row * 19) % 628) / 100,
        phase: (cell.col + cell.row) * 1.37,
      });
    }
    if (candidates.length === 0) {
      for (const cell of layout.cells) {
        if (cell.kind !== 'build' || cell.propModel) continue;
        const isEdge =
          cell.col === 0 ||
          cell.col === layout.cols - 1 ||
          cell.row === 0 ||
          cell.row === layout.rows - 1;
        if (!isEdge) continue;
        const [wx, wz] = gridCellToWorld(cell.col, cell.row, layout);
        const offsetX = cell.col === 0 ? -0.26 : cell.col === layout.cols - 1 ? 0.26 : 0;
        const offsetZ = cell.row === 0 ? -0.26 : cell.row === layout.rows - 1 ? 0.26 : 0;
        candidates.push({
          x: wx + offsetX,
          y: layout.grassTopY,
          z: wz + offsetZ,
          rotY: ((cell.col * 37 + cell.row * 19) % 628) / 100,
          phase: (cell.col + cell.row) * 1.37,
        });
      }
    }
    if (candidates.length <= 2) return candidates;
    return [candidates[0], candidates[Math.floor(candidates.length / 2)]];
  }, [layout]);

  if (spots.length === 0) return null;

  const isCowBiome = biome === 'grassland' || biome === 'town';
  const critterColor =
    biome === 'snow'
      ? '#bae6fd'
      : biome === 'arid'
        ? '#facc15'
        : biome === 'coast'
          ? '#fb7185'
          : biome === 'graveyard' || biome === 'castle'
            ? '#c084fc'
            : '#fde047';

  return (
    <group>
      {spots.map((spot, idx) =>
        isCowBiome ? (
          <GrazingCowMesh key={`cow-${idx}`} spot={spot} />
        ) : (
          <FlutteringCritterMesh
            key={`critter-${idx}`}
            spot={spot}
            color={critterColor}
          />
        ),
      )}
    </group>
  );
};
