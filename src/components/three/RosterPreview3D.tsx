import React, { useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  GlbCustomAsset,
  ModelArchetype,
  UnitAnimState,
} from '../../types/game';
import { UnitModel3D } from './UnitModel3D';

export interface RosterPreview3DProps {
  archetype: ModelArchetype;
  primaryColor: string;
  accentColor: string;
  starLevel?: 1 | 2 | 3;
  formLevel?: number;
  customGlb?: GlbCustomAsset;
  isSoftwareGl?: boolean;
  fallback?: React.ReactNode;
}

const StageEnvironment: React.FC = () => {
  const { gl, scene } = useThree();

  useEffect(() => {
    gl.setClearColor(0x000000, 0);
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.08;

    const pmrem = new THREE.PMREMGenerator(gl);
    const env = new RoomEnvironment();
    const rt = pmrem.fromScene(env, 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.55;
    env.dispose();
    pmrem.dispose();

    return () => {
      rt.dispose();
      scene.environment = null;
    };
  }, [gl, scene]);

  return (
    <>
      <ambientLight intensity={0.45} color="#EDE9FE" />
      <directionalLight position={[2.8, 4.2, 3.2]} intensity={1.4} color="#FFF7E6" />
      <directionalLight position={[-2.6, 2.2, -2.0]} intensity={0.75} color="#B9A5E8" />
    </>
  );
};

export const RosterPreview3D: React.FC<RosterPreview3DProps> = ({
  archetype,
  primaryColor,
  accentColor,
  starLevel = 1,
  formLevel = 1,
  customGlb,
  isSoftwareGl = false,
  fallback,
}) => {
  const [animState, setAnimState] = useState<UnitAnimState>('Idle');
  const [animNonce, setAnimNonce] = useState(0);

  useEffect(() => {
    setAnimState('Idle');
  }, [archetype, formLevel]);

  useEffect(() => {
    if (animState === 'Idle') return;
    const timer = window.setTimeout(() => setAnimState('Idle'), 900);
    return () => window.clearTimeout(timer);
  }, [animState, animNonce]);

  const handlePoseTap = () => {
    setAnimState((prev) => (prev === 'Attack_Basic' ? 'Evolve_Up' : 'Attack_Basic'));
    setAnimNonce((n) => n + 1);
  };

  if (isSoftwareGl && fallback) {
    return <>{fallback}</>;
  }

  return (
    <div
      onClick={handlePoseTap}
      title="Toque para animar · Arraste para girar"
      className="relative w-full h-full cursor-pointer select-none"
    >
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 1.05, 2.65], fov: 35 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      >
        <StageEnvironment />
        <group position={[0, -0.45, 0]}>
          {/* Brawl-style dark purple & gold pedestal */}
          <mesh position={[0, -0.08, 0]} receiveShadow>
            <cylinderGeometry args={[0.72, 0.84, 0.16, 28]} />
            <meshStandardMaterial color="#30204E" roughness={0.65} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.64, 0.74, 32]} />
            <meshBasicMaterial color="#E8A317" transparent opacity={0.85} />
          </mesh>
          <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.64, 32]} />
            <meshBasicMaterial color="#5B3A92" transparent opacity={0.6} />
          </mesh>

          <UnitModel3D
            archetype={archetype}
            primaryColor={primaryColor}
            accentColor={accentColor}
            animState={animState}
            animNonce={animNonce}
            starLevel={starLevel}
            formLevel={formLevel}
            customGlb={customGlb}
            scale={1.08}
            showOutlines
          />
        </group>
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          target={[0, 0.08, 0]}
          minPolarAngle={Math.PI / 3.4}
          maxPolarAngle={Math.PI / 2.15}
          autoRotate
          autoRotateSpeed={1.1}
        />
      </Canvas>
    </div>
  );
};
