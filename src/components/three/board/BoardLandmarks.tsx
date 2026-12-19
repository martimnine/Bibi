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
