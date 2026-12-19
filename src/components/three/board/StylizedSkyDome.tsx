import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { BiomeType } from '../../../types/game';

interface SkyPalette {
  zenith: string;
  mid: string;
  horizon: string;
  cloud: string;
  cloudOpacity: number;
  rimColor: string;
}

const SKY_PALETTES: Record<BiomeType, SkyPalette> = {
  grassland: {
    zenith: '#2589f5',
    mid: '#60c5ff',
    horizon: '#dff4ff',
    cloud: '#F6F4EF',
    cloudOpacity: 0.88,
    rimColor: '#93c5fd',
  },
  town: {
    zenith: '#2b8ef2',
    mid: '#6acbff',
    horizon: '#fef3c7',
    cloud: '#F6F4EF',
    cloudOpacity: 0.88,
    rimColor: '#fde68a',
  },
  coast: {
    zenith: '#0284c7',
    mid: '#38bdf8',
    horizon: '#cffafe',
    cloud: '#ffffff',
    cloudOpacity: 0.85,
    rimColor: '#5eead4',
  },
  forest: {
    zenith: '#1d78b8',
    mid: '#52b8e8',
    horizon: '#d9f99d',
    cloud: '#F6F4EF',
    cloudOpacity: 0.82,
    rimColor: '#86efac',
  },
  snow: {
    zenith: '#3b82f6',
    mid: '#93c5fd',
    horizon: '#f0f9ff',
    cloud: '#ffffff',
    cloudOpacity: 0.9,
    rimColor: '#bae6fd',
  },
  arid: {
    zenith: '#2e86de',
    mid: '#74b9ff',
    horizon: '#fde68a',
    cloud: '#fffbeb',
    cloudOpacity: 0.72,
    rimColor: '#fbbf24',
  },
  graveyard: {
    zenith: '#1b1438',
    mid: '#30204E',
    horizon: '#6d4ca8',
    cloud: '#9f87cf',
    cloudOpacity: 0.45,
    rimColor: '#a78bfa',
  },
  castle: {
    zenith: '#1f2347',
    mid: '#3c3169',
    horizon: '#7e6aa8',
    cloud: '#cbd5e1',
    cloudOpacity: 0.55,
    rimColor: '#c4b5fd',
  },
};

interface CloudSpec {
  baseAngle: number;
  radius: number;
  y: number;
  scale: number;
  speed: number;
}

const CLOUD_SPECS: CloudSpec[] = [
  { baseAngle: 0.25, radius: 30, y: 12.5, scale: 1.4, speed: 0.014 },
  { baseAngle: 1.15, radius: 34, y: 15.0, scale: 1.7, speed: 0.011 },
  { baseAngle: 2.2, radius: 28, y: 11.5, scale: 1.25, speed: 0.016 },
  { baseAngle: 3.35, radius: 33, y: 14.0, scale: 1.6, speed: 0.012 },
  { baseAngle: 4.45, radius: 31, y: 13.0, scale: 1.35, speed: 0.015 },
  { baseAngle: 5.4, radius: 35, y: 15.5, scale: 1.8, speed: 0.01 },
];

export const StylizedSkyDome: React.FC<{
  biome: BiomeType;
  isSoftwareGl?: boolean;
}> = ({ biome, isSoftwareGl = false }) => {
  const palette = SKY_PALETTES[biome] ?? SKY_PALETTES.grassland;
  const cloudGroupRefs = useRef<(THREE.Group | null)[]>([]);

  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uZenith: { value: new THREE.Color(palette.zenith) },
          uMid: { value: new THREE.Color(palette.mid) },
          uHorizon: { value: new THREE.Color(palette.horizon) },
        },
        vertexShader: `
          varying vec3 vLocalPos;
          void main() {
            vLocalPos = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uZenith;
          uniform vec3 uMid;
          uniform vec3 uHorizon;
          varying vec3 vLocalPos;
          void main() {
            float h = clamp(vLocalPos.y * 1.15 + 0.1, 0.0, 1.0);
            vec3 lower = mix(uHorizon, uMid, smoothstep(0.0, 0.42, h));
            vec3 sky = mix(lower, uZenith, smoothstep(0.35, 0.92, h));
            gl_FragColor = vec4(sky, 1.0);
          }
        `,
      }),
    [],
  );

  useEffect(() => {
    skyMat.uniforms.uZenith.value.set(palette.zenith);
    skyMat.uniforms.uMid.value.set(palette.mid);
    skyMat.uniforms.uHorizon.value.set(palette.horizon);
  }, [palette, skyMat]);

  useEffect(() => {
    return () => {
      skyMat.dispose();
    };
  }, [skyMat]);

  useFrame((state) => {
    if (isSoftwareGl) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < CLOUD_SPECS.length; i++) {
      const grp = cloudGroupRefs.current[i];
      if (!grp) continue;
      const spec = CLOUD_SPECS[i];
      const angle = spec.baseAngle + t * spec.speed;
      grp.position.set(
        Math.cos(angle) * spec.radius,
        spec.y + Math.sin(t * 0.45 + i) * 0.25,
        Math.sin(angle) * spec.radius,
      );
      grp.rotation.y = -angle;
    }
  });

  return (
    <group>
      {/* Stylized 3-stop Sky Gradient Dome */}
      <mesh material={skyMat} renderOrder={-10} raycast={() => null}>
        <sphereGeometry args={[56, 28, 18]} />
      </mesh>

      {/* Subtle Stylized Rim Accent Light */}
      <directionalLight
        position={[-10, 7, -10]}
        color={palette.rimColor}
        intensity={0.28}
      />

      {/* Chunky Stylized Distant Clouds */}
      {!isSoftwareGl &&
        CLOUD_SPECS.map((spec, idx) => (
          <group
            key={idx}
            ref={(el) => {
              cloudGroupRefs.current[idx] = el;
            }}
            position={[
              Math.cos(spec.baseAngle) * spec.radius,
              spec.y,
              Math.sin(spec.baseAngle) * spec.radius,
            ]}
            scale={spec.scale}
          >
            <mesh position={[0, 0.2, 0]} raycast={() => null}>
              <icosahedronGeometry args={[1.15, 1]} />
              <meshStandardMaterial
                color={palette.cloud}
                roughness={0.92}
                transparent
                opacity={palette.cloudOpacity}
                fog={false}
              />
            </mesh>
            <mesh position={[-1.05, -0.08, 0.12]} raycast={() => null}>
              <icosahedronGeometry args={[0.82, 1]} />
              <meshStandardMaterial
                color={palette.cloud}
                roughness={0.92}
                transparent
                opacity={palette.cloudOpacity}
                fog={false}
              />
            </mesh>
            <mesh position={[1.08, -0.1, -0.08]} raycast={() => null}>
              <icosahedronGeometry args={[0.88, 1]} />
              <meshStandardMaterial
                color={palette.cloud}
                roughness={0.92}
                transparent
                opacity={palette.cloudOpacity}
                fog={false}
              />
            </mesh>
          </group>
        ))}
    </group>
  );
};
