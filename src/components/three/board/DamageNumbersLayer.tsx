import React, { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  DAMAGE_NUMBER_CRIT_COLOR,
  DAMAGE_NUMBER_MS,
  DAMAGE_NUMBER_NORMAL_COLOR,
  DAMAGE_NUMBER_POOL_SIZE,
  DAMAGE_NUMBER_RISE_PX,
  type FeelRuntimeState,
} from '../../../game/feel';

const _projVec = new THREE.Vector3();

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = t - 1;
  return 1 + c3 * x * x * x + c1 * x * x;
}

export const DamageNumbersOverlay: React.FC<{
  slotRefs: React.MutableRefObject<Array<HTMLDivElement | null>>;
}> = React.memo(({ slotRefs }) => {
  const indices = useMemo(
    () => Array.from({ length: DAMAGE_NUMBER_POOL_SIZE }, (_, i) => i),
    [],
  );

  return (
    <div
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden select-none"
      aria-hidden="true"
    >
      {indices.map((idx) => (
        <div
          key={idx}
          ref={(el) => {
            slotRefs.current[idx] = el;
          }}
          className="font-kit-display absolute left-0 top-0 font-bold leading-none whitespace-nowrap will-change-transform"
          style={{
            opacity: 0,
            fontSize: '18px',
            color: DAMAGE_NUMBER_NORMAL_COLOR,
            WebkitTextStroke: '2.5px var(--ink)',
            paintOrder: 'stroke fill',
            textShadow: '0 2px 0 var(--ink)',
          }}
        />
      ))}
    </div>
  );
});

DamageNumbersOverlay.displayName = 'DamageNumbersOverlay';

export const DamageNumbersProjector: React.FC<{
  feelRef?: React.MutableRefObject<FeelRuntimeState>;
  slotRefs: React.MutableRefObject<Array<HTMLDivElement | null>>;
}> = ({ feelRef, slotRefs }) => {
  useFrame(({ camera, size }) => {
    const feel = feelRef?.current;
    if (!feel) return;

    const now = performance.now();
    const pool = feel.damagePool;
    const els = slotRefs.current;

    for (let i = 0; i < pool.length; i += 1) {
      const slot = pool[i];
      const el = els[i];
      if (!el) continue;

      if (!slot.active) {
        if (el.style.opacity !== '0') {
          el.style.opacity = '0';
        }
        continue;
      }

      const elapsed = now - slot.startTime;
      const t = elapsed / DAMAGE_NUMBER_MS;
      if (t >= 1 || t < 0) {
        slot.active = false;
        el.style.opacity = '0';
        continue;
      }

      _projVec.set(slot.worldX, slot.worldY, slot.worldZ).project(camera);
      if (_projVec.z > 1) {
        el.style.opacity = '0';
        continue;
      }

      const sx = (_projVec.x * 0.5 + 0.5) * size.width;
      const sy =
        (-_projVec.y * 0.5 + 0.5) * size.height - t * DAMAGE_NUMBER_RISE_PX;

      const popT = Math.min(1, t / 0.28);
      const pop = easeOutBack(popT);
      const baseScale = slot.isCrit ? 1.32 : 0.95;
      const scale = baseScale * (0.4 + 0.6 * pop);
      const alpha = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;

      const label = slot.isCrit ? `${slot.amount}!` : `${slot.amount}`;
      if (el.textContent !== label) {
        el.textContent = label;
      }
      const color = slot.isCrit
        ? DAMAGE_NUMBER_CRIT_COLOR
        : DAMAGE_NUMBER_NORMAL_COLOR;
      if (el.style.color !== color) {
        el.style.color = color;
      }

      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      el.style.opacity = alpha.toFixed(2);
    }
  });

  return null;
};
