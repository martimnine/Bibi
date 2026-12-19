import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { BiomeType } from '../../../types/game';

export interface WeatherEffects3DProps {
  biome: BiomeType;
  isSoftwareGl?: boolean;
}

type WeatherKind = 'rain' | 'snow' | 'sand' | 'mist' | 'pollen';

interface WeatherConfig {
  color: string;
  size: number;
  opacity: number;
  blending: THREE.Blending;
  vx: number;
  vy: number;
  vz: number;
  swayAmp: number;
  swayFreq: number;
  streak: boolean;
}

const PARTICLE_COUNT = 180;
const BOUNDS_X = 11;
const BOUNDS_Z = 9;
const MIN_Y = 0.15;
const MAX_Y = 9.5;

const WEATHER_CONFIGS: Record<WeatherKind, WeatherConfig> = {
  rain: {
    color: '#7dd3fc',
    size: 0.42,
    opacity: 0.55,
    blending: THREE.NormalBlending,
    vx: -2.4,
    vy: -13.5,
    vz: 1.1,
    swayAmp: 0,
    swayFreq: 0,
    streak: true,
  },
  snow: {
    color: '#e0f2fe',
    size: 0.22,
    opacity: 0.82,
    blending: THREE.NormalBlending,
    vx: 0.25,
    vy: -2.0,
    vz: 0.15,
    swayAmp: 0.65,
    swayFreq: 1.4,
    streak: false,
  },
  sand: {
    color: '#fbbf24',
    size: 0.18,
    opacity: 0.52,
    blending: THREE.NormalBlending,
    vx: 4.4,
    vy: -0.75,
    vz: 1.5,
    swayAmp: 0.45,
    swayFreq: 2.1,
    streak: false,
  },
  mist: {
    color: '#c4b5fd',
    size: 0.34,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    vx: 0.42,
    vy: 0.38,
    vz: -0.25,
    swayAmp: 0.5,
    swayFreq: 0.85,
    streak: false,
  },
  pollen: {
    color: '#fef08a',
    size: 0.24,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    vx: 0.36,
    vy: 0.28,
    vz: 0.18,
    swayAmp: 0.55,
    swayFreq: 1.05,
    streak: false,
  },
};

function resolveWeatherKind(biome: BiomeType): WeatherKind | null {
  switch (biome) {
    case 'coast':
    case 'forest':
      return 'rain';
    case 'snow':
      return 'snow';
    case 'arid':
      return 'sand';
    case 'graveyard':
    case 'castle':
      return 'mist';
    case 'grassland':
    case 'town':
    default:
      return 'pollen';
  }
}

function createWeatherSpriteTexture(streak: boolean): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 32, 32);

  if (streak) {
    // Angled translucent rain streak
    ctx.save();
    ctx.translate(16, 16);
    ctx.rotate(0.18);
    const grad = ctx.createLinearGradient(0, -14, 0, 14);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.85)');
    grad.addColorStop(0.75, 'rgba(255,255,255,0.95)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(-1.5, -14, 3, 28);
    ctx.restore();
  } else {
    // Soft radial flake / mote
    const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 14);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.65)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(16, 16, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function wrapCoord(value: number, limit: number): number {
  if (value > limit) return -limit + ((value - limit) % (limit * 2));
  if (value < -limit) return limit - ((-limit - value) % (limit * 2));
  return value;
}

export const WeatherEffects3D: React.FC<WeatherEffects3DProps> = ({
  biome,
  isSoftwareGl = false,
}) => {
  const weatherKind = resolveWeatherKind(biome);
  const pointsRef = useRef<THREE.Points>(null);
  const elapsedRef = useRef(0);

  const { geometry, material, texture, phases, speedScales } = useMemo(() => {
    const kind: WeatherKind = weatherKind ?? 'snow';
    const cfg = WEATHER_CONFIGS[kind];

    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const phaseArr = new Float32Array(PARTICLE_COUNT);
    const speedArr = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const idx = i * 3;
      positions[idx] = (Math.random() * 2 - 1) * BOUNDS_X;
      positions[idx + 1] = MIN_Y + Math.random() * (MAX_Y - MIN_Y);
      positions[idx + 2] = (Math.random() * 2 - 1) * BOUNDS_Z;
      phaseArr[i] = Math.random() * Math.PI * 2;
      speedArr[i] = 0.78 + Math.random() * 0.44;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const tex = createWeatherSpriteTexture(cfg.streak);
    const mat = new THREE.PointsMaterial({
      color: cfg.color,
      size: cfg.size,
      transparent: true,
      opacity: cfg.opacity,
      depthWrite: false,
      sizeAttenuation: true,
      blending: cfg.blending,
      map: tex ?? undefined,
    });

    return {
      geometry: geo,
      material: mat,
      texture: tex,
      phases: phaseArr,
      speedScales: speedArr,
    };
  }, [weatherKind]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
      texture?.dispose();
    };
  }, [geometry, material, texture]);

  useFrame((_, delta) => {
    if (isSoftwareGl || !weatherKind || !pointsRef.current) return;
    const dt = Math.min(delta, 0.05);
    if (dt <= 0) return;

    elapsedRef.current += dt;
    const t = elapsedRef.current;
    const cfg = WEATHER_CONFIGS[weatherKind];
    const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const ySpan = MAX_Y - MIN_Y;

    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const idx = i * 3;
      const scale = speedScales[i];
      const phase = phases[i];

      let x = arr[idx] + cfg.vx * scale * dt;
      let y = arr[idx + 1] + cfg.vy * scale * dt;
      let z = arr[idx + 2] + cfg.vz * scale * dt;

      if (cfg.swayAmp > 0) {
        const sway = Math.sin(t * cfg.swayFreq + phase) * cfg.swayAmp * dt;
        x += sway;
        z += Math.cos(t * cfg.swayFreq * 0.8 + phase) * cfg.swayAmp * 0.65 * dt;
      }

      if (y < MIN_Y) {
        y = MAX_Y - ((MIN_Y - y) % ySpan);
      } else if (y > MAX_Y) {
        y = MIN_Y + ((y - MAX_Y) % ySpan);
      }

      arr[idx] = wrapCoord(x, BOUNDS_X);
      arr[idx + 1] = y;
      arr[idx + 2] = wrapCoord(z, BOUNDS_Z);
    }

    posAttr.needsUpdate = true;
  });

  if (isSoftwareGl || !weatherKind) {
    return null;
  }

  return (
    <points
      ref={pointsRef}
      geometry={geometry}
      material={material}
      frustumCulled={false}
    />
  );
};

export default WeatherEffects3D;
