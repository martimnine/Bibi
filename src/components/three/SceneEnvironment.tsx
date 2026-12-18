import React, { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import type { BiomeType } from '../../types/game';

interface SceneEnvironmentProps {
  isSoftwareGl: boolean;
  isAnimating?: boolean;
  isLowPerfShadow?: boolean;
  variant?: 'meadow' | 'studio';
  biome?: BiomeType;
}

interface BiomeLightingProfile {
  bg: string;
  fog: string;
  fogNear: number;
  fogFar: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  sunPos: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  rimPos: [number, number, number];
  rimColor: string;
  rimIntensity: number;
  envIntensity: number;
  exposure: number;
}

const BIOME_LIGHTING: Record<BiomeType, BiomeLightingProfile> = {
  grassland: {
    bg: '#48b0f7',
    fog: '#86d2fc',
    fogNear: 22,
    fogFar: 58,
    hemiSky: '#d8f3ff',
    hemiGround: '#1b6e38',
    hemiIntensity: 0.56,
    sunPos: [9, 15, 7],
    sunColor: '#fff5d1',
    sunIntensity: 2.15,
    rimPos: [-8, 6, -7],
    rimColor: '#93c5fd',
    rimIntensity: 0.55,
    envIntensity: 0.42,
    exposure: 1.08,
  },
  snow: {
    bg: '#6eb2e8',
    fog: '#cfe8fa',
    fogNear: 20,
    fogFar: 52,
    hemiSky: '#f0f9ff',
    hemiGround: '#475569',
    hemiIntensity: 0.62,
    sunPos: [7, 16, 8],
    sunColor: '#fffbeb',
    sunIntensity: 2.05,
    rimPos: [-9, 7, -6],
    rimColor: '#7dd3fc',
    rimIntensity: 0.6,
    envIntensity: 0.45,
    exposure: 1.05,
  },
  forest: {
    bg: '#3b94cc',
    fog: '#6dbce3',
    fogNear: 19,
    fogFar: 50,
    hemiSky: '#bae6fd',
    hemiGround: '#134e2a',
    hemiIntensity: 0.5,
    sunPos: [10, 14, 6],
    sunColor: '#fef0c7',
    sunIntensity: 2.25,
    rimPos: [-8, 5, -7],
    rimColor: '#67e8f9',
    rimIntensity: 0.52,
    envIntensity: 0.38,
    exposure: 1.08,
  },
  arid: {
    bg: '#64a6d4',
    fog: '#e7cfa9',
    fogNear: 22,
    fogFar: 56,
    hemiSky: '#fef3c7',
    hemiGround: '#7c4d2b',
    hemiIntensity: 0.52,
    sunPos: [11, 12, 6],
    sunColor: '#ffe4a3',
    sunIntensity: 2.35,
    rimPos: [-8, 6, -7],
    rimColor: '#7dd3fc',
    rimIntensity: 0.48,
    envIntensity: 0.4,
    exposure: 1.1,
  },
  graveyard: {
    bg: '#232e42',
    fog: '#384861',
    fogNear: 16,
    fogFar: 44,
    hemiSky: '#94a3b8',
    hemiGround: '#171d29',
    hemiIntensity: 0.48,
    sunPos: [8, 13, 8],
    sunColor: '#dbeafe',
    sunIntensity: 1.95,
    rimPos: [-8, 6, -6],
    rimColor: '#a78bfa',
    rimIntensity: 0.68,
    envIntensity: 0.34,
    exposure: 1.08,
  },
  coast: {
    bg: '#2cb5f5',
    fog: '#8ee0fc',
    fogNear: 22,
    fogFar: 58,
    hemiSky: '#e0f7ff',
    hemiGround: '#0c5c8a',
    hemiIntensity: 0.58,
    sunPos: [10, 14, 8],
    sunColor: '#fff6d6',
    sunIntensity: 2.2,
    rimPos: [-8, 6, -6],
    rimColor: '#5eead4',
    rimIntensity: 0.58,
    envIntensity: 0.44,
    exposure: 1.1,
  },
  town: {
    bg: '#4db3f5',
    fog: '#92d4fa',
    fogNear: 22,
    fogFar: 58,
    hemiSky: '#e0f2fe',
    hemiGround: '#1e6b3a',
    hemiIntensity: 0.56,
    sunPos: [8, 15, 7],
    sunColor: '#fff3cc',
    sunIntensity: 2.15,
    rimPos: [-8, 6, -7],
    rimColor: '#93c5fd',
    rimIntensity: 0.55,
    envIntensity: 0.42,
    exposure: 1.08,
  },
  castle: {
    bg: '#344154',
    fog: '#516178',
    fogNear: 18,
    fogFar: 48,
    hemiSky: '#cbd5e1',
    hemiGround: '#272f3d',
    hemiIntensity: 0.48,
    sunPos: [9, 14, 7],
    sunColor: '#fde6bd',
    sunIntensity: 2.1,
    rimPos: [-8, 6, -6],
    rimColor: '#93c5fd',
    rimIntensity: 0.62,
    envIntensity: 0.36,
    exposure: 1.08,
  },
};

export const SceneEnvironment: React.FC<SceneEnvironmentProps> = ({
  isSoftwareGl,
  isAnimating = true,
  isLowPerfShadow = false,
  variant = 'studio',
  biome = 'grassland',
}) => {
  const { gl, scene, invalidate } = useThree();
  const shadowSize = isLowPerfShadow ? 512 : 1024;

  const profile = BIOME_LIGHTING[biome] ?? BIOME_LIGHTING.grassland;

  // Studio RoomEnvironment PMREM + ACESFilmic tone mapping
  useEffect(() => {
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.ACESFilmicToneMapping;

    const pmrem = new THREE.PMREMGenerator(gl);
    const env = new RoomEnvironment();
    const rt = pmrem.fromScene(env, 0.04);
    scene.environment = rt.texture;
    env.dispose();
    pmrem.dispose();

    return () => {
      rt.dispose();
      scene.environment = null;
    };
  }, [gl, scene]);

  // Apply per-biome / variant exposure and environmentIntensity for rich shadow depth
  useEffect(() => {
    gl.toneMappingExposure = variant === 'meadow' ? profile.exposure : 1.06;
    scene.environmentIntensity = variant === 'meadow' ? profile.envIntensity : 0.48;
    invalidate();
  }, [gl, scene, invalidate, variant, profile.exposure, profile.envIntensity]);

  // Software-WebGL paced loop using WebGL2 fenceSync (afterDraw pattern)
  useEffect(() => {
    if (!isSoftwareGl || !isAnimating) return;

    let cancelled = false;
    let timerId = 0;

    const scheduleNext = () => {
      if (cancelled) return;
      const ctx = gl.getContext() as WebGL2RenderingContext;
      const sync =
        typeof ctx.fenceSync === 'function'
          ? ctx.fenceSync(ctx.SYNC_GPU_COMMANDS_COMPLETE, 0)
          : null;
      ctx.flush();

      const poll = () => {
        if (cancelled) {
          if (sync) ctx.deleteSync(sync);
          return;
        }
        if (sync) {
          const status = ctx.getSyncParameter(sync, ctx.SYNC_STATUS);
          if (status === ctx.UNSIGNALED) {
            timerId = window.setTimeout(poll, 8);
            return;
          }
          ctx.deleteSync(sync);
        }
        timerId = window.setTimeout(() => {
          if (!cancelled) {
            invalidate();
            scheduleNext();
          }
        }, 90);
      };

      timerId = window.setTimeout(poll, 10);
    };

    invalidate();
    scheduleNext();

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [gl, invalidate, isSoftwareGl, isAnimating]);

  if (variant === 'meadow') {
    return (
      <>
        <color attach="background" args={[profile.bg]} />
        <fog attach="fog" args={[profile.fog, profile.fogNear, profile.fogFar]} />

        <hemisphereLight
          args={[profile.hemiSky, profile.hemiGround, profile.hemiIntensity]}
        />
        <directionalLight
          position={profile.sunPos}
          intensity={profile.sunIntensity}
          color={profile.sunColor}
          castShadow={!isSoftwareGl}
          shadow-mapSize-width={shadowSize}
          shadow-mapSize-height={shadowSize}
          shadow-camera-near={1}
          shadow-camera-far={34}
          shadow-camera-left={-9.5}
          shadow-camera-right={9.5}
          shadow-camera-top={9.5}
          shadow-camera-bottom={-9.5}
          shadow-bias={-0.0005}
        />
        <directionalLight
          position={profile.rimPos}
          intensity={profile.rimIntensity}
          color={profile.rimColor}
        />
      </>
    );
  }

  return (
    <>
      <color attach="background" args={['#201336']} />
      <fog attach="fog" args={['#201336', 15, 34]} />

      <hemisphereLight args={['#B9A5E8', '#30204E', 0.85]} />
      <directionalLight
        position={[7, 12, 6]}
        intensity={2.1}
        color="#fff4e0"
        castShadow={!isSoftwareGl}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-bias={-0.0005}
      />
      <directionalLight
        position={[-7, 6, -6]}
        intensity={0.75}
        color="#B9A5E8"
      />
    </>
  );
};
