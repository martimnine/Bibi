import * as THREE from 'three';
import type { UnitAnimState } from '../../types/game';
import type { ProceduralRigParts } from './modelUtils';
import { CREATURE_MOTION_PROFILES, type CreatureMotionProfile } from './rigProfiles';
import {
  applyBatchFourBasicAttack,
  applyBatchFourSpecialAttack,
} from './batchFourRigMotions';
import {
  POTIRA_MOCAP_CLIPS,
  samplePotiraMocapMotion,
  type PotiraMocapRole,
} from './potiraMocapMotion';

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutBack(x: number): number {
  const t = clamp01(x);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeInOutCubic(x: number): number {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuad(x: number): number {
  const t = clamp01(x);
  return 1 - (1 - t) * (1 - t);
}

function dampedOsc(t: number, freq: number, decay: number): number {
  return Math.sin(t * freq) * Math.exp(-decay * t);
}

/**
 * Converte onda senoidal em curva suavizada (nunca senoide pura seca).
 */
function smoothWave(phase: number): number {
  const s = Math.sin(phase);
  const u = (s + 1) * 0.5;
  return easeInOutCubic(u) * 2 - 1;
}

function setSquashVolume(target: THREE.Object3D, sy: number): void {
  const clampedY = Math.max(0.35, sy);
  const sxz = 1 / Math.sqrt(clampedY);
  const base = target.userData?.restScale as THREE.Vector3 | undefined;
  if (base) {
    target.scale.set(base.x * sxz, base.y * clampedY, base.z * sxz);
  } else {
    target.scale.set(sxz, clampedY, sxz);
  }
}

function restorePart(obj: THREE.Object3D | undefined): void {
  if (!obj) return;
  const rp = obj.userData?.restPos as THREE.Vector3 | undefined;
  const rr = obj.userData?.restRot as THREE.Euler | undefined;
  const rs = obj.userData?.restScale as THREE.Vector3 | undefined;
  if (rp) obj.position.copy(rp);
  if (rr) obj.rotation.copy(rr);
  if (rs) obj.scale.copy(rs);
}

function restoreRigRestPose(rig: ProceduralRigParts): void {
  restorePart(rig.body);
  restorePart(rig.head);
  restorePart(rig.bulbOrBack);
  restorePart(rig.weaponArm);
  restorePart(rig.armL);
  restorePart(rig.armR);
  restorePart(rig.earL);
  restorePart(rig.earR);
  restorePart(rig.eyeL);
  restorePart(rig.eyeR);
  restorePart(rig.mouth);
  restorePart(rig.accessory);
  for (const leg of rig.legs) restorePart(leg);
  for (const seg of rig.tailSegments) restorePart(seg);

  if (rig.archetype === 'forest_archer' && rig.accessory) {
    rig.accessory.visible = false;
  }
  if (rig.eyeL) rig.eyeL.visible = true;
  if (rig.eyeR) rig.eyeR.visible = true;
  for (const xMark of rig.faintMarks) {
    xMark.visible = false;
  }
  if (rig.fxRing) {
    rig.fxRing.visible = false;
    rig.fxRing.position.set(0, 0.06, 0);
    rig.fxRing.scale.set(1, 1, 1);
  }
}

function setDrawnFaceExpression(
  rig: ProceduralRigParts,
  expr: 'normal' | 'neutral' | 'blink' | 'attack' | 'pain' | 'victory' | 'faint',
): void {
  if (!rig.faceMesh || !rig.faceMaterials) return;
  const resolved = expr === 'neutral' ? 'normal' : expr;
  const mat = rig.faceMaterials[resolved] ?? rig.faceMaterials.normal;
  rig.faceMesh.userData.baseMaterial = mat;
  if (rig.faceMesh.material !== mat) {
    rig.faceMesh.material = mat;
  }
}

function applyEyeBlinkAndExpression(
  rig: ProceduralRigParts,
  profile: CreatureMotionProfile,
  state: UnitAnimState,
  localTime: number,
  progress: number,
  hitRecoil = 0,
): void {
  if (state === 'Faint') {
    if (rig.eyeL) rig.eyeL.visible = false;
    if (rig.eyeR) rig.eyeR.visible = false;
    for (const m of rig.faintMarks) {
      m.visible = true;
    }
    setDrawnFaceExpression(rig, 'faint');
    return;
  }

  let blinkScaleY = 1;
  let expr: 'normal' | 'blink' | 'attack' | 'pain' | 'victory' | 'faint' = 'normal';

  if (hitRecoil > 0.12) {
    blinkScaleY = 0.42;
    expr = 'pain';
  } else if (state === 'Evolve_Up') {
    const pop = 1 + Math.sin(progress * Math.PI) * 0.24;
    if (rig.eyeL) rig.eyeL.scale.multiplyScalar(pop);
    if (rig.eyeR) rig.eyeR.scale.multiplyScalar(pop);
    if (rig.mouth) {
      rig.mouth.scale.y *= 1 + Math.sin(progress * Math.PI) * 1.1;
    }
    setDrawnFaceExpression(rig, progress > 0.2 ? 'victory' : 'attack');
    return;
  } else if (state === 'Idle' || state === 'Walk') {
    const cycle = (localTime % profile.blinkInterval) / profile.blinkInterval;
    if (cycle > 0.92) {
      const blinkP = (cycle - 0.92) / 0.08;
      blinkScaleY = 1 - Math.sin(blinkP * Math.PI) * 0.9;
      expr = 'blink';
    }
  } else if (state === 'Attack_Basic') {
    const strikeWin = Math.sin(progress * Math.PI);
    blinkScaleY = 1 - strikeWin * 0.28;
    expr = 'attack';
  } else if (state === 'Attack_Special') {
    const pop = 1 + Math.sin(progress * Math.PI) * 0.24;
    if (rig.eyeL) rig.eyeL.scale.multiplyScalar(pop);
    if (rig.eyeR) rig.eyeR.scale.multiplyScalar(pop);
    if (rig.mouth) {
      rig.mouth.scale.y *= 1 + Math.sin(progress * Math.PI) * 1.1;
    }
    setDrawnFaceExpression(rig, 'attack');
    return;
  }

  if (rig.eyeL) rig.eyeL.scale.y *= blinkScaleY;
  if (rig.eyeR) rig.eyeR.scale.y *= blinkScaleY;
  setDrawnFaceExpression(rig, expr);
}

function applyOverlapFollow(
  rig: ProceduralRigParts,
  localTime: number,
  freq: number,
  amp: number,
): void {
  if (rig.earL) {
    rig.earL.rotation.z += smoothWave(localTime * freq - 0.45) * amp;
    rig.earL.rotation.x += smoothWave(localTime * freq * 0.7 - 0.3) * amp * 0.25;
  }
  if (rig.earR) {
    rig.earR.rotation.z -= smoothWave(localTime * freq - 0.72) * amp * 0.94;
    rig.earR.rotation.x += smoothWave(localTime * freq * 0.7 - 0.65) * amp * 0.25;
  }
  rig.tailSegments.forEach((seg: THREE.Object3D, idx: number) => {
    const lag = (idx + 1) * 0.55;
    seg.rotation.y += smoothWave(localTime * freq - lag) * amp * (1.2 + idx * 0.25);
    seg.rotation.x += smoothWave(localTime * freq * 0.8 - lag) * amp * 0.35;
  });
}

function applyIdleMotion(
  rig: ProceduralRigParts,
  profile: CreatureMotionProfile,
  localTime: number,
): void {
  const breath = smoothWave(localTime * profile.idleBreathSpeed);
  const weightShift = smoothWave(localTime * profile.idleBreathSpeed * 0.52);
  const sy = 1 + breath * profile.idleSquash;
  setSquashVolume(rig.body, sy);
  rig.body.position.y += Math.max(0, breath) * 0.015;
  rig.body.rotation.z += weightShift * 0.026;

  if (rig.head) {
    // Olhada periódica para os lados em curva suave com leve inclinação curiosa
    const glance = smoothWave(localTime * 0.85) * smoothWave(localTime * 0.42);
    rig.head.rotation.y += glance * profile.headGlanceAmp;
    rig.head.rotation.z += glance * 0.045;
    rig.head.rotation.x += breath * 0.045;
  }
  if (rig.archetype === 'flora_crest') {
    // Cipoalho: gingado botânico alegre com quique rítmico, respiração de gola e orelhas-folha vivas
    const hopPulse = Math.abs(Math.sin(localTime * profile.idleBreathSpeed * 1.15));
    const sway = smoothWave(localTime * profile.idleBreathSpeed * 0.85);
    rig.body.position.y += hopPulse * 0.024;
    rig.body.rotation.y += sway * 0.07;
    rig.body.rotation.z += sway * 0.045;
    setSquashVolume(rig.body, sy + (hopPulse - 0.5) * 0.055);
    if (rig.head) {
      rig.head.rotation.z -= sway * 0.05;
      rig.head.rotation.x += (hopPulse - 0.5) * 0.07;
    }
    if (rig.earL) {
      rig.earL.rotation.z += smoothWave(localTime * 3.1 - 0.35) * 0.14;
      rig.earL.rotation.x += smoothWave(localTime * 2.2) * 0.08;
    }
    if (rig.earR) {
      rig.earR.rotation.z -= smoothWave(localTime * 3.1 - 0.75) * 0.14;
      rig.earR.rotation.x += smoothWave(localTime * 2.2 - 0.4) * 0.08;
    }
  } else if (rig.archetype === 'ember_lantern') {
    // Lamparim: respiração mística com balanço suave de lanterna e leve flutuação de túnica
    const pulse = Math.abs(Math.sin(localTime * profile.idleBreathSpeed * 0.95));
    const sway = smoothWave(localTime * profile.idleBreathSpeed * 0.72);
    const isV2 = (rig.formLevel ?? 1) >= 2;
    rig.body.position.y += pulse * 0.018;
    rig.body.rotation.y += sway * 0.055;
    setSquashVolume(rig.body, sy + (pulse - 0.5) * 0.042);
    if (rig.head) {
      rig.head.rotation.z -= sway * 0.045;
      rig.head.rotation.x += (pulse - 0.5) * 0.055;
    }
    if (rig.bulbOrBack) {
      const glowPulse = 1 + smoothWave(localTime * 3.4) * 0.085;
      rig.bulbOrBack.scale.setScalar(glowPulse);
      rig.bulbOrBack.rotation.z += sway * (isV2 ? 0.12 : 0.09);
      rig.bulbOrBack.rotation.x += (pulse - 0.5) * 0.07;
    }
    if (rig.armL) {
      rig.armL.rotation.z -= sway * 0.07;
    }
    if (rig.armR) {
      rig.armR.rotation.x -= (pulse - 0.5) * (isV2 ? 0.11 : 0.06);
      rig.armR.rotation.z += sway * 0.06;
    }
  } else if (rig.archetype === 'shell_chime') {
    // Conchelo: balanço aquático com nadadeiras laterais vivas e concha ressonante
    const bob = smoothWave(localTime * profile.idleBreathSpeed);
    const sway = smoothWave(localTime * profile.idleBreathSpeed * 0.65);
    rig.body.position.y += Math.max(0, bob) * 0.016;
    rig.body.rotation.z += sway * 0.045;
    rig.body.rotation.y += sway * 0.05;
    setSquashVolume(rig.body, sy + bob * 0.03);
    if (rig.head) {
      rig.head.rotation.z -= sway * 0.055;
      rig.head.rotation.x += bob * 0.05;
    }
    if (rig.earL) {
      rig.earL.rotation.z += smoothWave(localTime * 2.9) * 0.16;
      rig.earL.rotation.y += smoothWave(localTime * 2.1) * 0.09;
    }
    if (rig.earR) {
      rig.earR.rotation.z -= smoothWave(localTime * 2.9 - 0.45) * 0.16;
      rig.earR.rotation.y -= smoothWave(localTime * 2.1 - 0.45) * 0.09;
    }
    if (rig.bulbOrBack) {
      rig.bulbOrBack.scale.setScalar(1 + bob * 0.035);
    }
  } else if (rig.archetype === 'volt_glider') {
    // Zunzal: alerta elétrico com batidinhas rápidas de asa e antenas atentas
    const flutter = smoothWave(localTime * 4.4);
    const hover = smoothWave(localTime * profile.idleBreathSpeed);
    rig.body.position.y += 0.02 + Math.max(0, hover) * 0.022;
    rig.body.rotation.y += smoothWave(localTime * 1.4) * 0.065;
    setSquashVolume(rig.body, sy + (hover - 0.3) * 0.035);
    if (rig.armL) {
      rig.armL.rotation.z -= 0.06 + flutter * 0.15;
      rig.armL.rotation.y += flutter * 0.08;
    }
    if (rig.armR) {
      rig.armR.rotation.z += 0.06 + flutter * 0.15;
      rig.armR.rotation.y -= flutter * 0.08;
    }
    if (rig.earL) rig.earL.rotation.x += smoothWave(localTime * 5.2) * 0.12;
    if (rig.earR) rig.earR.rotation.x += smoothWave(localTime * 5.2 - 0.5) * 0.12;
    if (rig.bulbOrBack) rig.bulbOrBack.rotation.x += hover * 0.08;
  } else if (rig.archetype === 'vine_drummer') {
    // Bumbatu: gingado rítmico marcando batida no tambor com cabeça e baquetas
    const beat = Math.sin(localTime * profile.idleBreathSpeed * 2.0);
    const groove = smoothWave(localTime * profile.idleBreathSpeed);
    const tap = Math.abs(beat);
    rig.body.position.y += tap * 0.022;
    rig.body.rotation.z += groove * 0.048;
    setSquashVolume(rig.body, sy - tap * 0.045);
    if (rig.head) {
      rig.head.rotation.x += tap * 0.095;
      rig.head.rotation.z -= groove * 0.04;
    }
    if (rig.armL) {
      rig.armL.rotation.x -= Math.max(0, beat) * 0.24;
    }
    if (rig.armR) {
      rig.armR.rotation.x -= Math.max(0, -beat) * 0.24;
    }
    if (rig.bulbOrBack) {
      const thump = 1 + (1 - tap) * 0.045;
      rig.bulbOrBack.scale.set(thump, 1, thump);
    }
  } else if (rig.archetype === 'gale_harpist') {
    // Birutim: balanço musical leve na brisa, dedilhando suavemente a harpa
    const breeze = smoothWave(localTime * profile.idleBreathSpeed * 0.9);
    const pluck = smoothWave(localTime * 3.8);
    rig.body.position.y += Math.max(0, breeze) * 0.02;
    rig.body.rotation.z += breeze * 0.05;
    rig.body.rotation.y += breeze * 0.045;
    setSquashVolume(rig.body, sy + breeze * 0.03);
    if (rig.armL) {
      rig.armL.rotation.z -= breeze * 0.06;
    }
    if (rig.armR) {
      rig.armR.rotation.x -= 0.08 + pluck * 0.12;
      rig.armR.rotation.y -= pluck * 0.09;
    }
    if (rig.earL) rig.earL.rotation.z += smoothWave(localTime * 2.7) * 0.14;
    if (rig.earR) rig.earR.rotation.z -= smoothWave(localTime * 2.7 - 0.5) * 0.14;
    if (rig.bulbOrBack) {
      rig.bulbOrBack.rotation.z += breeze * 0.14;
      rig.bulbOrBack.rotation.x += pluck * 0.06;
    }
  } else if (rig.archetype === 'elastic_hero') {
    // Dobrim: base elástica saltitante pronta para ação com mola no braço
    const spring = Math.abs(Math.sin(localTime * profile.idleBreathSpeed * 1.25));
    const sway = smoothWave(localTime * profile.idleBreathSpeed * 0.8);
    rig.body.position.y += spring * 0.026;
    rig.body.rotation.y += sway * 0.06;
    setSquashVolume(rig.body, sy + (spring - 0.5) * 0.06);
    if (rig.head) {
      rig.head.rotation.x += (spring - 0.5) * 0.065;
      rig.head.rotation.z -= sway * 0.04;
    }
    if (rig.armR) {
      rig.armR.rotation.x -= spring * 0.14;
      rig.armR.scale.set(1, 1 + spring * 0.06, 1 + spring * 0.06);
    }
    if (rig.armL) {
      rig.armL.rotation.z += sway * 0.08;
    }
  }

  if (rig.bulbOrBack) {
    if (rig.archetype === 'prism_sentinel') {
      rig.bulbOrBack.rotation.y += localTime * 1.1;
      rig.bulbOrBack.position.y += breath * 0.03;
    } else if (rig.archetype === 'lunar_golem') {
      rig.bulbOrBack.rotation.y += localTime * 0.72;
      rig.bulbOrBack.position.y += breath * 0.018;
    } else if (rig.archetype === 'enemy_quebra_selo') {
      rig.bulbOrBack.position.y += Math.sin(localTime * 2.8) * 0.025;
      rig.bulbOrBack.rotation.y += Math.sin(localTime * 1.4) * 0.08;
    } else if (rig.archetype === 'enemy_berranteiro') {
      rig.bulbOrBack.scale.setScalar(1 + Math.max(0, breath) * 0.035);
    } else if (rig.archetype === 'flora_crest') {
      rig.bulbOrBack.rotation.x += breath * 0.07;
      rig.bulbOrBack.scale.set(1 + breath * 0.055, 1 + breath * 0.02, 1 + breath * 0.055);
    } else {
      rig.bulbOrBack.rotation.x += breath * 0.035;
    }
  }
  if (rig.armL) {
    rig.armL.rotation.x += breath * (rig.archetype === 'flora_crest' ? 0.14 : 0.095);
    rig.armL.rotation.z -= breath * (rig.archetype === 'flora_crest' ? 0.08 : 0.04);
  }
  if (rig.armR) {
    rig.armR.rotation.x -= breath * (rig.archetype === 'flora_crest' ? 0.13 : 0.085);
    rig.armR.rotation.z += breath * (rig.archetype === 'flora_crest' ? 0.08 : 0.04);
  }
  if (
    rig.accessory &&
    rig.archetype !== 'enemy_escudeco' &&
    rig.archetype !== 'enemy_quebra_selo' &&
    rig.archetype !== 'enemy_rastreiro' &&
    rig.archetype !== 'forest_archer'
  ) {
    rig.accessory.rotation.z += smoothWave(localTime * 2.2) * 0.14;
  }

  if (rig.archetype === 'frajola_shadow') {
    // Bruce: respiração felina ágil, leve tremor de orelha e balanço sinuoso da cauda
    const earTwitch = Math.pow(Math.max(0, Math.sin(localTime * 2.1)), 12);
    if (rig.earL) rig.earL.rotation.z += earTwitch * 0.22;
    if (rig.earR) rig.earR.rotation.z -= smoothWave(localTime * 1.4) * 0.05;
    if (rig.head) {
      rig.head.rotation.z += smoothWave(localTime * 1.1) * 0.05;
    }
    rig.tailSegments.forEach((seg, idx) => {
      const lag = idx * 0.65;
      seg.rotation.z += smoothWave(localTime * 2.8 - lag) * (0.14 + idx * 0.08);
      seg.rotation.x += smoothWave(localTime * 1.9 - lag) * 0.07;
    });
  } else if (rig.archetype === 'schnauzer_sentinel') {
    // Kiba: sentinela leal ofegante com língua ativa, orelhas atentas e abano alegre de cauda
    const pant = Math.abs(Math.sin(localTime * 7.5));
    if (rig.mouth) {
      rig.mouth.position.y -= pant * 0.012;
      rig.mouth.rotation.x += pant * 0.22;
    }
    if (rig.earL) rig.earL.rotation.z += smoothWave(localTime * 3.2) * 0.08;
    if (rig.earR) rig.earR.rotation.z -= smoothWave(localTime * 3.2) * 0.08;
    rig.tailSegments.forEach((seg) => {
      seg.rotation.z += smoothWave(localTime * 9.5) * 0.34;
      seg.rotation.x += Math.sin(localTime * 9.5) * 0.08;
    });
  }

  applyOverlapFollow(rig, localTime, profile.idleBreathSpeed * 1.15, profile.idleSwayAmp);
}

function applyWalkMotion(
  rig: ProceduralRigParts,
  profile: CreatureMotionProfile,
  localTime: number,
  speedScale: number,
): void {
  const f = profile.walkFreq * Math.max(0.75, speedScale);
  const phase = localTime * f;
  const stride = smoothWave(phase);
  const stepLift = Math.pow(Math.abs(Math.sin(phase)), 0.75);

  if (profile.walkGait === 'wisp') {
    // Flutuação ondulada em figura-8 com balanço suave e cauda em cadeia
    rig.body.position.y += 0.05 + smoothWave(phase * 0.8) * profile.walkBounce;
    rig.body.position.x += smoothWave(phase * 0.4) * 0.045;
    rig.body.rotation.x += profile.walkLean * (0.7 + stride * 0.3);
    rig.body.rotation.z += smoothWave(phase * 0.4) * 0.12;
    if (rig.bulbOrBack) rig.bulbOrBack.rotation.y += localTime * 2.4;
    if (rig.accessory) rig.accessory.rotation.z += stride * 0.25;
  } else if (profile.walkGait === 'scout') {
    // Corrida rápida e nervosa de passos curtos e inclinação agressiva
    rig.body.position.y += stepLift * profile.walkBounce;
    rig.body.rotation.x += profile.walkLean;
    rig.body.rotation.z += stride * 0.08;
    setSquashVolume(rig.body, 1 + (stepLift - 0.5) * 0.14);
    if (rig.head) {
      rig.head.rotation.x -= profile.walkLean * 0.55;
      rig.head.rotation.y += smoothWave(phase * 1.5) * 0.12;
    }
  } else if (profile.walkGait === 'armored') {
    // Passos pesados com micro-tremor no próprio modelo a cada pisada
    const impact = Math.max(0, -Math.cos(phase * 2));
    const microThud = impact > 0.85 ? dampedOsc((impact - 0.85) * 3, 28, 3) * 0.02 : 0;
    rig.body.position.y += stepLift * profile.walkBounce + microThud;
    rig.body.rotation.z += stride * 0.09;
    rig.body.rotation.x += profile.walkLean;
    setSquashVolume(rig.body, 1 - impact * 0.08);
  } else if (profile.walkGait === 'boss') {
    // Passos lentos e largos com torção de tronco e pose imponente
    const impact = Math.max(0, -Math.cos(phase * 2));
    rig.body.position.y += stepLift * profile.walkBounce;
    rig.body.rotation.y += stride * 0.14;
    rig.body.rotation.z += stride * 0.06;
    rig.body.rotation.x += profile.walkLean;
    setSquashVolume(rig.body, 1 - impact * 0.06);
    if (rig.armL) rig.armL.rotation.x -= stride * 0.48;
    if (rig.armR) rig.armR.rotation.x += stride * 0.48;
  } else if (rig.archetype === 'flora_crest') {
    // Cipoalho: passo saltitante elástico com quique de orelhas e braços enérgicos
    const hop = Math.pow(Math.abs(Math.sin(phase)), 0.65);
    rig.body.position.y += hop * (profile.walkBounce * 1.65);
    rig.body.rotation.y += stride * 0.14;
    rig.body.rotation.z += stride * 0.1;
    rig.body.rotation.x += profile.walkLean * 1.25 + (hop - 0.5) * 0.06;
    setSquashVolume(rig.body, 1 + (hop - 0.45) * 0.16);
    if (rig.head) {
      rig.head.rotation.x -= (hop - 0.5) * 0.1;
      rig.head.rotation.y -= stride * 0.08;
    }
    if (rig.bulbOrBack) {
      rig.bulbOrBack.scale.set(1 + hop * 0.06, 1, 1 + hop * 0.06);
    }
    if (rig.armL) {
      rig.armL.rotation.x -= stride * 0.55;
      rig.armL.rotation.z += hop * 0.16;
    }
    if (rig.armR) {
      rig.armR.rotation.x += stride * 0.55;
      rig.armR.rotation.z -= hop * 0.16;
    }
    if (rig.earL) {
      rig.earL.rotation.z += Math.sin(phase * 2 - 0.5) * 0.18;
      rig.earL.rotation.x -= (hop - 0.5) * 0.18;
    }
    if (rig.earR) {
      rig.earR.rotation.z -= Math.sin(phase * 2 - 0.5) * 0.18;
      rig.earR.rotation.x -= (hop - 0.5) * 0.18;
    }
  } else if (rig.archetype === 'ember_lantern') {
    // Lamparim: passinho ágil de mago com quique elástico e lanterna balançando
    const hop = Math.pow(Math.abs(Math.sin(phase)), 0.7);
    const isV2 = (rig.formLevel ?? 1) >= 2;
    rig.body.position.y += hop * (profile.walkBounce * 1.4);
    rig.body.rotation.y += stride * 0.11;
    rig.body.rotation.z += stride * 0.085;
    rig.body.rotation.x += profile.walkLean * 1.15;
    setSquashVolume(rig.body, 1 + (hop - 0.45) * 0.14);
    if (rig.head) {
      rig.head.rotation.x -= (hop - 0.5) * 0.09;
      rig.head.rotation.y -= stride * 0.07;
    }
    if (rig.bulbOrBack) {
      rig.bulbOrBack.rotation.z += stride * 0.18;
      rig.bulbOrBack.rotation.x += (hop - 0.5) * 0.14;
    }
    if (rig.armL) rig.armL.rotation.x -= stride * 0.52;
    if (rig.armR) {
      rig.armR.rotation.x += stride * (isV2 ? 0.28 : 0.52);
    }
  } else if (rig.archetype === 'shell_chime') {
    // Conchelo: gingado alegre de concha com nadadeiras acompanhando o passo
    const hop = Math.pow(Math.abs(Math.sin(phase)), 0.72);
    rig.body.position.y += hop * (profile.walkBounce * 1.45);
    rig.body.rotation.z += stride * 0.11;
    rig.body.rotation.y += stride * 0.12;
    rig.body.rotation.x += profile.walkLean * 1.1;
    setSquashVolume(rig.body, 1 + (hop - 0.45) * 0.13);
    if (rig.earL) rig.earL.rotation.z += Math.sin(phase * 2) * 0.18;
    if (rig.earR) rig.earR.rotation.z -= Math.sin(phase * 2) * 0.18;
    if (rig.armL) rig.armL.rotation.x -= stride * 0.48;
    if (rig.armR) rig.armR.rotation.x += stride * 0.48;
  } else if (rig.archetype === 'volt_glider') {
    // Zunzal: planar rápido com batidas de asa e inclinação aerodinâmica
    const flap = smoothWave(phase * 1.25);
    rig.body.position.y += 0.045 + smoothWave(phase * 0.9) * (profile.walkBounce * 1.25);
    rig.body.position.x += smoothWave(phase * 0.45) * 0.04;
    rig.body.rotation.x += profile.walkLean * (0.9 + stride * 0.22);
    rig.body.rotation.z += smoothWave(phase * 0.45) * 0.14;
    setSquashVolume(rig.body, 1 + flap * 0.07);
    if (rig.head) rig.head.rotation.x -= profile.walkLean * 0.5;
    if (rig.armL) {
      rig.armL.rotation.z -= 0.12 + flap * 0.36;
      rig.armL.rotation.y += flap * 0.12;
    }
    if (rig.armR) {
      rig.armR.rotation.z += 0.12 + flap * 0.36;
      rig.armR.rotation.y -= flap * 0.12;
    }
    if (rig.earL) rig.earL.rotation.x -= 0.12 + flap * 0.1;
    if (rig.earR) rig.earR.rotation.x -= 0.12 + flap * 0.1;
  } else if (rig.archetype === 'vine_drummer') {
    // Bumbatu: marcha pesada ritmada com impacto no solo e baquetas balançando
    const impact = Math.max(0, -Math.cos(phase * 2));
    const microThud = impact > 0.85 ? dampedOsc((impact - 0.85) * 3, 28, 3) * 0.022 : 0;
    rig.body.position.y += stepLift * (profile.walkBounce * 1.25) + microThud;
    rig.body.rotation.z += stride * 0.1;
    rig.body.rotation.y += stride * 0.08;
    rig.body.rotation.x += profile.walkLean;
    setSquashVolume(rig.body, 1 - impact * 0.12 + (stepLift - 0.5) * 0.08);
    if (rig.armL) rig.armL.rotation.x -= stride * 0.52;
    if (rig.armR) rig.armR.rotation.x += stride * 0.52;
    if (rig.bulbOrBack) rig.bulbOrBack.position.y += microThud * 0.8;
    if (rig.head) rig.head.rotation.x += impact * 0.06;
  } else if (rig.archetype === 'gale_harpist') {
    // Birutim: salto leve musical com harpa firme e broto acompanhando o ritmo
    const hop = Math.pow(Math.abs(Math.sin(phase)), 0.68);
    rig.body.position.y += hop * (profile.walkBounce * 1.45);
    rig.body.rotation.z += stride * 0.09;
    rig.body.rotation.y += stride * 0.09;
    rig.body.rotation.x += profile.walkLean;
    setSquashVolume(rig.body, 1 + (hop - 0.45) * 0.12);
    if (rig.armL) rig.armL.rotation.z -= hop * 0.08;
    if (rig.armR) rig.armR.rotation.x += stride * 0.5;
    if (rig.earL) rig.earL.rotation.z += Math.sin(phase * 2 - 0.4) * 0.16;
    if (rig.earR) rig.earR.rotation.z -= Math.sin(phase * 2 - 0.4) * 0.16;
    if (rig.bulbOrBack) rig.bulbOrBack.rotation.x -= (hop - 0.5) * 0.16;
  } else if (rig.archetype === 'elastic_hero') {
    // Dobrim: corrida elástica atlética com braços bombeando e quique firme
    const hop = Math.pow(Math.abs(Math.sin(phase)), 0.65);
    rig.body.position.y += hop * (profile.walkBounce * 1.5);
    rig.body.rotation.y += stride * 0.13;
    rig.body.rotation.z += stride * 0.08;
    rig.body.rotation.x += profile.walkLean * 1.2;
    setSquashVolume(rig.body, 1 + (hop - 0.45) * 0.15);
    if (rig.head) {
      rig.head.rotation.y -= stride * 0.08;
      rig.head.rotation.x -= (hop - 0.5) * 0.08;
    }
    if (rig.armL) rig.armL.rotation.x -= stride * 0.65;
    if (rig.armR) rig.armR.rotation.x += stride * 0.65;
  } else if (rig.archetype === 'frajola_shadow') {
    // Bruce: trote felino ágil e furtivo (pounce-trot)
    const hop = Math.pow(Math.abs(Math.sin(phase)), 0.7);
    rig.body.position.y += hop * (profile.walkBounce * 1.25);
    rig.body.rotation.x += profile.walkLean * 1.15 + (hop - 0.5) * 0.08;
    rig.body.rotation.z += stride * 0.06;
    setSquashVolume(rig.body, 1 + (hop - 0.5) * 0.14);
    if (rig.head) {
      rig.head.rotation.x -= profile.walkLean * 0.75;
      rig.head.rotation.y += smoothWave(phase * 0.5) * 0.06;
    }
    rig.tailSegments.forEach((seg, idx) => {
      seg.rotation.z += smoothWave(phase * 0.8 - idx * 0.5) * 0.16;
      seg.rotation.x -= 0.12;
    });
  } else if (rig.archetype === 'schnauzer_sentinel') {
    // Kiba: trote saltitante leal com orelhas e cauda abanando
    const hop = Math.pow(Math.abs(Math.sin(phase)), 0.65);
    rig.body.position.y += hop * (profile.walkBounce * 1.35);
    rig.body.rotation.x += profile.walkLean;
    rig.body.rotation.z += stride * 0.09;
    setSquashVolume(rig.body, 1 + (hop - 0.45) * 0.14);
    if (rig.head) {
      rig.head.rotation.x -= (hop - 0.5) * 0.12;
    }
    if (rig.earL) rig.earL.rotation.z += (hop - 0.5) * 0.22;
    if (rig.earR) rig.earR.rotation.z -= (hop - 0.5) * 0.22;
    rig.tailSegments.forEach((seg) => {
      seg.rotation.z += smoothWave(phase * 1.4) * 0.36;
    });
  } else {
    rig.body.position.y += stepLift * profile.walkBounce;
    rig.body.rotation.z += stride * 0.07;
    rig.body.rotation.x += profile.walkLean;
    setSquashVolume(rig.body, 1 + (stepLift - 0.5) * 0.08);
  }

  if (rig.legs.length === 4) {
    rig.legs[0].rotation.x += stride * 0.55;
    rig.legs[1].rotation.x -= stride * 0.55;
    rig.legs[2].rotation.x -= stride * 0.55;
    rig.legs[3].rotation.x += stride * 0.55;
  } else {
    rig.legs.forEach((leg: THREE.Object3D, i: number) => {
      const sign = i % 2 === 0 ? 1 : -1;
      leg.rotation.x += stride * 0.5 * sign;
    });
  }

  if (rig.archetype === 'enemy_quebra_selo' && rig.bulbOrBack) {
    rig.bulbOrBack.position.y += Math.sin(localTime * 3.4) * 0.03;
  }

  applyOverlapFollow(rig, localTime, f * 0.9, 0.22);
}

function applyBasicAttack(
  rig: ProceduralRigParts,
  profile: CreatureMotionProfile,
  progress: number,
): void {
  if (applyBatchFourBasicAttack(rig, profile.basicAttack, progress, setSquashVolume)) {
    return;
  }

  // Fases: 0..0.28 antecipação (recuo) | 0.28..0.58 golpe (SpawnPoint) | 0.58..1 recuperação
  const ant = progress < 0.28 ? easeInOutCubic(progress / 0.28) : 0;
  const strike =
    progress >= 0.28 && progress < 0.62
      ? easeOutBack((progress - 0.28) / 0.34)
      : progress >= 0.62
        ? 1 - easeOutQuad((progress - 0.62) / 0.38)
        : 0;

  if (profile.basicAttack === 'aoe_arc') {
    if (rig.archetype === 'flora_crest') {
      // Cipoalho: recuo ágil comprimido -> estocada frontal com chicote de cipó amplo -> chicotada de orelhas
      const spin = -ant * 0.62 + strike * 0.95;
      rig.body.rotation.y += spin;
      rig.body.rotation.x += -ant * 0.18 + strike * 0.26;
      rig.body.position.y += strike * 0.11 - ant * 0.065;
      rig.body.position.z += strike * 0.14 - ant * 0.05;
      setSquashVolume(rig.body, 1 - ant * 0.22 + strike * 0.22);
      if (rig.head) {
        rig.head.rotation.y -= spin * 0.45;
        rig.head.rotation.x += ant * 0.12 - strike * 0.15;
      }
      if (rig.bulbOrBack) {
        rig.bulbOrBack.scale.set(1 + strike * 0.16, 1, 1 + strike * 0.16);
        rig.bulbOrBack.rotation.x -= strike * 0.18;
      }
      if (rig.armL) {
        rig.armL.rotation.x -= -ant * 0.95 + strike * 1.45;
        rig.armL.rotation.z += strike * 0.36;
      }
      if (rig.armR) {
        rig.armR.rotation.x -= -ant * 0.88 + strike * 1.35;
        rig.armR.rotation.z -= strike * 0.36;
      }
      if (rig.earL) {
        rig.earL.rotation.z += ant * 0.24 - strike * 0.34;
        rig.earL.rotation.x += ant * 0.18 - strike * 0.28;
      }
      if (rig.earR) {
        rig.earR.rotation.z -= ant * 0.24 - strike * 0.34;
        rig.earR.rotation.x += ant * 0.18 - strike * 0.28;
      }
      return;
    }
    if (rig.archetype === 'ember_lantern' && (rig.formLevel ?? 1) >= 2) {
      // Lamparim V2: recuo concentrando chama no cajado -> varredura ampla à frente -> rebote suave
      const rebound = progress >= 0.62 ? dampedOsc((progress - 0.62) / 0.38, 16, 4.5) * 0.08 : 0;
      const spin = -ant * 0.42 + strike * 0.68;
      rig.body.rotation.y += spin;
      rig.body.rotation.x += -ant * 0.12 + strike * 0.16;
      rig.body.position.y += strike * 0.09 - ant * 0.045;
      rig.body.position.z += strike * 0.08 - ant * 0.04;
      setSquashVolume(rig.body, 1 - ant * 0.16 + strike * 0.18 + rebound);
      if (rig.head) rig.head.rotation.y -= spin * 0.4;
      if (rig.armL) {
        rig.armL.rotation.x -= -ant * 0.55 + strike * 1.15;
        rig.armL.rotation.z += strike * 0.25;
      }
      if (rig.armR) {
        rig.armR.rotation.x -= -ant * 0.45 + strike * 0.72;
        rig.armR.rotation.z -= strike * 0.24;
      }
      if (rig.bulbOrBack) {
        rig.bulbOrBack.scale.setScalar(1 + ant * 0.15 + strike * 0.28);
        rig.bulbOrBack.rotation.z += strike * 0.22;
      }
      return;
    }
    if (rig.archetype === 'ember_lantern') {
      // Lamparim V1: comprime segurando a lanterna -> projeta clarão de brasa à frente
      const rebound = progress >= 0.62 ? dampedOsc((progress - 0.62) / 0.38, 16, 4.5) * 0.08 : 0;
      const spin = -ant * 0.44 + strike * 0.75;
      rig.body.rotation.y += spin;
      rig.body.rotation.x += -ant * 0.14 + strike * 0.18;
      rig.body.position.y += strike * 0.1 - ant * 0.05;
      rig.body.position.z += strike * 0.1 - ant * 0.04;
      setSquashVolume(rig.body, 1 - ant * 0.18 + strike * 0.19 + rebound);
      if (rig.head) rig.head.rotation.y -= spin * 0.42;
      if (rig.armL) {
        rig.armL.rotation.x -= -ant * 0.8 + strike * 1.3;
        rig.armL.rotation.z += strike * 0.28;
      }
      if (rig.armR) {
        rig.armR.rotation.x -= -ant * 0.8 + strike * 1.3;
        rig.armR.rotation.z -= strike * 0.28;
      }
      if (rig.bulbOrBack) {
        rig.bulbOrBack.scale.setScalar(1 + strike * 0.32);
        rig.bulbOrBack.rotation.x -= strike * 0.18;
      }
      return;
    }
    const spin = -ant * 0.35 + strike * 0.65;
    rig.body.rotation.y += spin;
    rig.body.position.y += strike * 0.08 - ant * 0.04;
    setSquashVolume(rig.body, 1 - ant * 0.14 + strike * 0.16);
    if (rig.armL) rig.armL.rotation.x -= -ant * 0.7 + strike * 1.1;
    if (rig.armR) rig.armR.rotation.x -= -ant * 0.7 + strike * 1.1;
  } else if (profile.basicAttack === 'sniper_recoil') {
    if (rig.archetype === 'shell_chime') {
      // Conchelo: inspira recolhendo -> dispara jato com recuo elástico e vibração de concha
      const rebound = progress >= 0.62 ? dampedOsc((progress - 0.62) / 0.38, 18, 5) * 0.07 : 0;
      const recoil = -ant * 0.06 + strike * 0.18;
      rig.body.position.z -= recoil;
      rig.body.position.y += strike * 0.06 - ant * 0.04;
      rig.body.rotation.x -= strike * 0.22 - ant * 0.12;
      setSquashVolume(rig.body, 1 - ant * 0.16 + strike * 0.18 + rebound);
      if (rig.head) rig.head.rotation.x += ant * 0.14 - strike * 0.22;
      if (rig.armL) {
        rig.armL.rotation.x -= -ant * 0.35 + strike * 0.85;
        rig.armL.rotation.z += strike * 0.25;
      }
      if (rig.armR) {
        rig.armR.rotation.x -= -ant * 0.35 + strike * 0.85;
        rig.armR.rotation.z -= strike * 0.25;
      }
      if (rig.earL) rig.earL.rotation.z += ant * 0.2 - strike * 0.32;
      if (rig.earR) rig.earR.rotation.z -= ant * 0.2 - strike * 0.32;
      if (rig.bulbOrBack) rig.bulbOrBack.scale.setScalar(1 + strike * 0.14);
      return;
    }
    if (rig.archetype === 'volt_glider') {
      // Zunzal: recolhe asas -> estalo elétrico veloz com asas abertas e recuo aéreo
      const rebound = progress >= 0.62 ? dampedOsc((progress - 0.62) / 0.38, 22, 5.5) * 0.06 : 0;
      rig.body.position.z -= -ant * 0.07 + strike * 0.17;
      rig.body.position.y += strike * 0.08 - ant * 0.03;
      rig.body.rotation.x -= strike * 0.2 - ant * 0.1;
      setSquashVolume(rig.body, 1 - ant * 0.14 + strike * 0.18 + rebound);
      if (rig.head) rig.head.rotation.x += ant * 0.1 - strike * 0.18;
      if (rig.armL) {
        rig.armL.rotation.z -= ant * 0.28 - strike * 0.45;
        rig.armL.rotation.y += strike * 0.35;
      }
      if (rig.armR) {
        rig.armR.rotation.z += ant * 0.28 - strike * 0.45;
        rig.armR.rotation.y -= strike * 0.35;
      }
      if (rig.earL) rig.earL.rotation.x += ant * 0.18 - strike * 0.26;
      if (rig.earR) rig.earR.rotation.x += ant * 0.18 - strike * 0.26;
      if (rig.bulbOrBack) rig.bulbOrBack.rotation.x -= strike * 0.22;
      return;
    }
    const recoil = -ant * 0.08 + strike * 0.16;
    rig.body.position.z -= recoil;
    rig.body.rotation.x -= strike * 0.16 - ant * 0.08;
    setSquashVolume(rig.body, 1 - ant * 0.08 + strike * 0.12);
    if (rig.head) rig.head.rotation.x += ant * 0.12 - strike * 0.18;
    if (rig.weaponArm) rig.weaponArm.rotation.x -= strike * 0.65;
  } else if (profile.basicAttack === 'heavy_charge') {
    if (rig.archetype === 'vine_drummer') {
      // Bumbatu: ergue as duas baquetas alto -> golpe duplo esmagador no tambor com rebote
      const rebound = progress >= 0.62 ? dampedOsc((progress - 0.62) / 0.38, 18, 4.5) * 0.1 : 0;
      rig.body.position.z += -ant * 0.1 + strike * 0.2;
      rig.body.position.y += ant * 0.06 - strike * 0.05;
      rig.body.rotation.x += -ant * 0.2 + strike * 0.34;
      setSquashVolume(rig.body, 1 + ant * 0.14 - strike * 0.22 + rebound);
      if (rig.head) rig.head.rotation.x += -ant * 0.14 + strike * 0.2;
      if (rig.armL) rig.armL.rotation.x -= ant * 1.1 - strike * 1.45;
      if (rig.armR) rig.armR.rotation.x -= ant * 1.1 - strike * 1.45;
      if (rig.bulbOrBack) {
        const drumPulse = 1 + strike * 0.2 + Math.abs(rebound) * 0.8;
        rig.bulbOrBack.scale.set(drumPulse, 1, drumPulse);
      }
      return;
    }
    const lunge = -ant * 0.12 + strike * 0.24;
    rig.body.position.z += lunge;
    rig.body.rotation.x += -ant * 0.18 + strike * 0.34;
    setSquashVolume(rig.body, 1 - ant * 0.16 + strike * 0.14);
    if (rig.armL) rig.armL.rotation.x += ant * 0.85 - strike * 1.25;
    if (rig.armR) rig.armR.rotation.x += ant * 0.85 - strike * 1.25;
  } else if (profile.basicAttack === 'elastic_whip') {
    // Dobrim: torce o tronco preparando o chicote -> estica braço elástico com mola -> rebote
    const rebound = progress >= 0.62 ? dampedOsc((progress - 0.62) / 0.38, 22, 4.8) * 0.12 : 0;
    const twist = -ant * 0.52 + strike * 0.68;
    rig.body.rotation.y += twist;
    rig.body.position.z += strike * 0.12 - ant * 0.05;
    rig.body.position.y += strike * 0.06 - ant * 0.04;
    setSquashVolume(rig.body, 1 - ant * 0.16 + strike * 0.18 + rebound);
    if (rig.head) rig.head.rotation.y -= twist * 0.45;
    if (rig.weaponArm) {
      rig.weaponArm.rotation.x -= -ant * 0.55 + strike * 1.25;
      const stretch = Math.max(0.65, 1 - ant * 0.12 + strike * 0.92 + rebound * 1.4);
      rig.weaponArm.scale.set(1, 1 + strike * 0.32, stretch);
    }
    if (rig.armL) {
      rig.armL.rotation.x += -ant * 0.35 + strike * 0.62;
      rig.armL.rotation.z += strike * 0.25;
    }
  } else if (profile.basicAttack === 'bow_shot') {
    // 6 estágios da folha oficial: Espera -> Alcance -> Encaixe -> Mira -> Disparo -> Recuperação
    let aimBlend = 0;
    let drawPull = 0;
    let reachBlend = 0;
    let releaseRecoil = 0;
    let showNockedArrow = false;

    if (progress < 0.18) {
      reachBlend = easeInOutCubic(progress / 0.18);
      aimBlend = reachBlend * 0.35;
    } else if (progress < 0.38) {
      const k = easeInOutCubic((progress - 0.18) / 0.2);
      reachBlend = 1 - k;
      aimBlend = 0.35 + k * 0.65;
      drawPull = k * 0.22;
      showNockedArrow = k > 0.25;
    } else if (progress < 0.66) {
      const k = easeOutQuad((progress - 0.38) / 0.28);
      aimBlend = 1;
      drawPull = 0.22 + k * 0.78;
      showNockedArrow = true;
    } else if (progress < 0.8) {
      const k = easeOutQuad((progress - 0.66) / 0.14);
      aimBlend = 1 - k * 0.18;
      drawPull = (1 - k) * 0.15;
      releaseRecoil = Math.sin(k * Math.PI);
      showNockedArrow = false;
    } else {
      const k = easeInOutCubic((progress - 0.8) / 0.2);
      aimBlend = 0.82 * (1 - k);
      releaseRecoil = (1 - k) * 0.12;
      showNockedArrow = false;
    }

    rig.body.rotation.y -= aimBlend * 0.48 - reachBlend * 0.14;
    rig.body.position.z -= releaseRecoil * 0.04;
    setSquashVolume(rig.body, 1 - drawPull * 0.06 + releaseRecoil * 0.08);
    if (rig.head) {
      rig.head.rotation.y += aimBlend * 0.44;
      rig.head.rotation.x += drawPull * 0.06 - releaseRecoil * 0.08;
    }
    if (rig.armL) {
      rig.armL.rotation.x -= aimBlend * 1.24 + releaseRecoil * 0.12;
      rig.armL.rotation.y += aimBlend * 0.18;
      rig.armL.rotation.z -= aimBlend * 0.12;
    }
    if (rig.bulbOrBack) {
      rig.bulbOrBack.rotation.x += aimBlend * 0.92;
      rig.bulbOrBack.rotation.y += aimBlend * 0.32;
      rig.bulbOrBack.rotation.z -= aimBlend * 0.24;
    }
    if (rig.armR) {
      rig.armR.rotation.x -= reachBlend * 2.25 + aimBlend * (1.18 + drawPull * 0.24);
      rig.armR.rotation.z += reachBlend * 0.22 + aimBlend * (0.42 - drawPull * 0.52);
      rig.armR.position.z -= drawPull * 0.035 + releaseRecoil * 0.05;
    }
    if (rig.accessory) {
      rig.accessory.visible = showNockedArrow;
      if (showNockedArrow) {
        rig.accessory.position.z = 0.04 - drawPull * 0.11;
      }
    }
  } else if (rig.archetype === 'gale_harpist') {
    // Birutim: prepara o dedilhado -> varre as cordas da harpa lançando nota cortante com salto leve
    const rebound = progress >= 0.62 ? dampedOsc((progress - 0.62) / 0.38, 16, 4.8) * 0.06 : 0;
    rig.body.rotation.y += -ant * 0.3 + strike * 0.48;
    rig.body.position.y += strike * 0.08 - ant * 0.03;
    setSquashVolume(rig.body, 1 - ant * 0.12 + strike * 0.16 + rebound);
    if (rig.head) {
      rig.head.rotation.x += ant * 0.08 - strike * 0.16;
      rig.head.rotation.z -= strike * 0.1;
    }
    if (rig.armL) {
      rig.armL.rotation.z -= strike * 0.24;
      rig.armL.rotation.x -= strike * 0.2;
    }
    if (rig.armR) {
      rig.armR.rotation.x -= -ant * 0.4 + strike * 0.95;
      rig.armR.rotation.y -= strike * 0.55;
    }
    if (rig.earL) rig.earL.rotation.z += ant * 0.15 - strike * 0.28;
    if (rig.earR) rig.earR.rotation.z -= ant * 0.15 - strike * 0.28;
    if (rig.bulbOrBack) rig.bulbOrBack.rotation.x -= strike * 0.22;
  } else if (profile.basicAttack === 'feline_swipe') {
    // Bruce: agachamento rápido -> patada felina dupla com giro ágil
    rig.body.position.y += strike * 0.08 - ant * 0.055;
    rig.body.position.z += strike * 0.14 - ant * 0.05;
    rig.body.rotation.y += -ant * 0.22 + strike * 0.42;
    rig.body.rotation.x += -ant * 0.14 + strike * 0.18;
    setSquashVolume(rig.body, 1 - ant * 0.18 + strike * 0.16);
    if (rig.legs.length >= 2) {
      rig.legs[1].rotation.x -= -ant * 0.45 + strike * 1.35;
      rig.legs[1].rotation.z -= strike * 0.35;
      rig.legs[0].rotation.x -= strike * 0.55;
    }
    if (rig.head) {
      rig.head.rotation.y -= strike * 0.22;
      rig.head.rotation.x += ant * 0.1 - strike * 0.12;
    }
    if (rig.earL) rig.earL.rotation.x -= strike * 0.25;
    if (rig.earR) rig.earR.rotation.x -= strike * 0.25;
  } else if (profile.basicAttack === 'hound_bite') {
    // Kiba: firma as patas -> bote frontal rápido com cabeça e mandíbula
    rig.body.position.y += strike * 0.045 - ant * 0.035;
    rig.body.position.z += strike * 0.15 - ant * 0.04;
    rig.body.rotation.x += -ant * 0.1 + strike * 0.2;
    setSquashVolume(rig.body, 1 - ant * 0.12 + strike * 0.14);
    if (rig.head) {
      rig.head.position.z += strike * 0.09 - ant * 0.03;
      rig.head.rotation.x += -ant * 0.18 + strike * 0.32;
    }
    if (rig.mouth) {
      rig.mouth.rotation.x += strike * 0.45;
      rig.mouth.scale.y *= 1 + strike * 0.4;
    }
    if (rig.legs.length >= 2) {
      rig.legs[0].rotation.x += strike * 0.28;
      rig.legs[1].rotation.x += strike * 0.28;
    }
  } else if (profile.basicAttack === 'sigil_dart') {
    // Prismara: recua o pulso esquerdo -> estala o braço do bracelete à frente disparando Dardo de Sigilo
    const rebound = progress >= 0.62 ? dampedOsc((progress - 0.62) / 0.38, 18, 5) * 0.06 : 0;
    rig.body.rotation.y += ant * 0.34 - strike * 0.52;
    rig.body.position.z += strike * 0.08 - ant * 0.04;
    setSquashVolume(rig.body, 1 - ant * 0.1 + strike * 0.12 + rebound);
    if (rig.head) {
      rig.head.rotation.y -= ant * 0.24 - strike * 0.36;
      rig.head.rotation.x += ant * 0.08 - strike * 0.12;
    }
    if (rig.armL) {
      rig.armL.rotation.x -= -ant * 0.55 + strike * 1.38;
      rig.armL.rotation.y += strike * 0.28;
      rig.armL.rotation.z += ant * 0.18 - strike * 0.22;
    }
    if (rig.armR) {
      rig.armR.rotation.x += strike * 0.38;
      rig.armR.rotation.z += strike * 0.24;
    }
    if (rig.accessory) {
      rig.accessory.rotation.z += strike * 1.8;
      rig.accessory.scale.setScalar(1 + strike * 0.28);
    }
  } else {
    // support_embrace: abraço/sopro suave sem recuar
    const swell = Math.sin(progress * Math.PI);
    setSquashVolume(rig.body, 1 + swell * 0.12);
    rig.body.position.y += swell * 0.05;
    if (rig.armL) rig.armL.rotation.y += swell * 0.55;
    if (rig.armR) rig.armR.rotation.y -= swell * 0.55;
    if (rig.head) rig.head.rotation.x -= swell * 0.12;
  }
}

function applySpecialAttack(
  rig: ProceduralRigParts,
  profile: CreatureMotionProfile,
  progress: number,
): void {
  const wave = Math.sin(progress * Math.PI);
  const pop = easeOutBack(Math.min(1, progress * 1.4));

  if (rig.fxRing) {
    rig.fxRing.visible = true;
    const ringScale = 0.6 + easeOutQuad(progress) * 1.55;
    rig.fxRing.scale.set(ringScale, 1, ringScale);
  }

  if (applyBatchFourSpecialAttack(rig, profile.specialAttack, progress, setSquashVolume)) {
    return;
  }

  switch (profile.specialAttack) {
    case 'rede_viva': {
      if (rig.archetype === 'flora_crest' && (rig.formLevel ?? 1) >= 2) {
        // Cipoalho V2 (Cipó-Elo / Casulo de Raízes):
        // 1. Concentra luz nas mãos -> 2. Lança o cipó / anel à frente -> 3. Recupera
        const gather =
          progress < 0.34
            ? easeInOutCubic(progress / 0.34)
            : progress < 0.5
              ? 1 - (progress - 0.34) / 0.16
              : 0;
        const cast =
          progress >= 0.3 && progress < 0.72
            ? easeOutBack((progress - 0.3) / 0.42)
            : progress >= 0.72
              ? 1 - easeOutQuad((progress - 0.72) / 0.28)
              : 0;
        rig.body.position.y += gather * 0.03 + cast * 0.04;
        rig.body.position.z += cast * 0.08 - gather * 0.04;
        rig.body.rotation.x += cast * 0.14 - gather * 0.08;
        setSquashVolume(rig.body, 1 - gather * 0.12 + cast * 0.1);
        if (rig.head) {
          rig.head.rotation.x += gather * 0.1 - cast * 0.08;
        }
        if (rig.armL) {
          rig.armL.rotation.x -= gather * 0.85 - cast * 0.32;
          rig.armL.rotation.y += gather * 0.46;
        }
        if (rig.armR) {
          rig.armR.rotation.x -= gather * 0.85 + cast * 1.15;
          rig.armR.rotation.y -= gather * 0.46;
          rig.armR.rotation.z -= cast * 0.22;
        }
        if (rig.fxRing) {
          rig.fxRing.position.y = 0.22 + gather * 0.24;
          const rScale = 0.45 + gather * 0.4 + cast * 0.85;
          rig.fxRing.scale.set(rScale, 1, rScale);
        }
        break;
      }
      if (rig.archetype === 'flora_crest') {
        // Cipoalho V1 (Rede Viva): agacha comprimindo -> salto alto com tuck aéreo -> impacto esmagador + onda de raízes
        const crouch =
          progress < 0.24
            ? easeInOutCubic(progress / 0.24)
            : progress < 0.34
              ? 1 - (progress - 0.24) / 0.1
              : 0;
        const airT = progress >= 0.24 && progress < 0.56 ? (progress - 0.24) / 0.32 : 0;
        const hop = airT > 0 ? Math.sin(airT * Math.PI) * 0.28 : 0;
        const tuck = airT > 0 ? Math.sin(airT * Math.PI) : 0;
        const slamT = progress >= 0.56 ? (progress - 0.56) / 0.44 : 0;
        const slamImpact =
          slamT > 0
            ? (slamT < 0.22 ? easeOutQuad(slamT / 0.22) : 1 - easeOutQuad((slamT - 0.22) / 0.78))
            : 0;
        const rebound = slamT > 0 ? dampedOsc(slamT, 18, 5.5) * 0.1 : 0;

        rig.body.position.y += hop - crouch * 0.055 - slamImpact * 0.05;
        rig.body.rotation.x += -crouch * 0.18 + tuck * 0.32 + slamImpact * 0.24;
        setSquashVolume(
          rig.body,
          1 - crouch * 0.24 + tuck * 0.2 - slamImpact * 0.3 + rebound,
        );
        if (rig.head) {
          rig.head.rotation.x += crouch * 0.16 + tuck * 0.26 - slamImpact * 0.2;
        }
        if (rig.bulbOrBack) {
          const flare = 1 + slamImpact * 0.24 + tuck * 0.08;
          rig.bulbOrBack.scale.set(flare, 1, flare);
        }
        if (rig.armL) {
          rig.armL.rotation.x -= crouch * 0.65 + tuck * 1.55 - slamImpact * 1.45;
          rig.armL.rotation.z += crouch * 0.22 + slamImpact * 0.42;
        }
        if (rig.armR) {
          rig.armR.rotation.x -= crouch * 0.65 + tuck * 1.55 - slamImpact * 1.45;
          rig.armR.rotation.z -= crouch * 0.22 + slamImpact * 0.42;
        }
        rig.legs.forEach((leg: THREE.Object3D) => {
          leg.rotation.x -= tuck * 0.72 - slamImpact * 0.22;
        });
        if (rig.earL) {
          rig.earL.rotation.z += crouch * 0.25 - tuck * 0.18 - slamImpact * 0.36;
          rig.earL.rotation.x -= tuck * 0.32 - slamImpact * 0.22;
        }
        if (rig.earR) {
          rig.earR.rotation.z -= crouch * 0.25 - tuck * 0.18 - slamImpact * 0.36;
          rig.earR.rotation.x -= tuck * 0.32 - slamImpact * 0.22;
        }
        if (rig.fxRing) {
          rig.fxRing.position.y = 0.05 + crouch * 0.08;
          const rScale =
            progress < 0.56
              ? 0.35 + crouch * 0.25
              : 0.55 + easeOutQuad(Math.min(1, slamT * 1.35)) * 1.8;
          rig.fxRing.scale.set(rScale, 1, rScale);
        }
        break;
      }
      // Bate patas/mãos no chão; zona aparece em onda
      const slam = progress < 0.35 ? easeOutQuad(progress / 0.35) : 1 - progress;
      rig.body.position.y += progress < 0.3 ? Math.sin((progress / 0.3) * Math.PI) * 0.16 : -0.04 * slam;
      setSquashVolume(rig.body, progress > 0.3 ? 1 - slam * 0.28 : 1.15);
      if (rig.armL) rig.armL.rotation.x -= wave * 0.9;
      if (rig.armR) rig.armR.rotation.x -= wave * 0.9;
      break;
    }
    case 'po_vagaluz': {
      if (rig.archetype === 'ember_lantern' && (rig.formLevel ?? 1) >= 2) {
        // Lamparim V2: concentra chama no cajado -> ergue em arco luminoso -> solta pó de vaga-luz com rebote
        const gather =
          progress < 0.3
            ? easeInOutCubic(progress / 0.3)
            : progress < 0.45
              ? 1 - (progress - 0.3) / 0.15
              : 0;
        const swing =
          progress >= 0.24 && progress < 0.72
            ? easeOutBack(Math.min(1, ((progress - 0.24) / 0.48) * 1.35)) *
              Math.sin(((progress - 0.24) / 0.48) * Math.PI)
            : 0;
        const rebound = progress >= 0.72 ? dampedOsc((progress - 0.72) / 0.28, 16, 4.5) * 0.07 : 0;
        rig.body.position.y += -gather * 0.04 + swing * 0.13;
        rig.body.rotation.y += gather * 0.22 - swing * 0.52;
        rig.body.rotation.x += swing * 0.16 - gather * 0.09;
        setSquashVolume(rig.body, 1 - gather * 0.16 + swing * 0.18 + rebound);
        if (rig.head) {
          rig.head.rotation.x += gather * 0.14 - swing * 0.16;
        }
        if (rig.armR) {
          rig.armR.rotation.x -= gather * 0.42 + swing * 0.95;
          rig.armR.rotation.z -= gather * 0.2 - swing * 0.38;
        }
        if (rig.armL) {
          rig.armL.rotation.x -= gather * 0.85 + swing * 1.02;
          rig.armL.rotation.y += gather * 0.38;
        }
        if (rig.bulbOrBack) {
          const glowBoost = 1 + gather * 0.48 + swing * 0.34;
          rig.bulbOrBack.scale.setScalar(glowBoost);
          rig.bulbOrBack.rotation.z += swing * 0.32;
        }
        if (rig.fxRing) {
          rig.fxRing.position.y = 0.14 + progress * 0.45;
        }
        break;
      }
      // Lamparim V1: agacha acumulando faíscas -> salto místico abrindo os braços e explodindo luz da lanterna -> pouso macio
      const gather = progress < 0.28 ? easeInOutCubic(progress / 0.28) : progress < 0.4 ? 1 - (progress - 0.28) / 0.12 : 0;
      const cast = progress >= 0.28 && progress < 0.72 ? Math.sin(((progress - 0.28) / 0.44) * Math.PI) : 0;
      const rebound = progress >= 0.72 ? dampedOsc((progress - 0.72) / 0.28, 16, 4.5) * 0.08 : 0;
      rig.body.position.y += -gather * 0.045 + cast * 0.18;
      rig.body.rotation.x += gather * 0.12 - cast * 0.22;
      setSquashVolume(rig.body, 1 - gather * 0.18 + cast * 0.2 + rebound);
      if (rig.head) rig.head.rotation.x += gather * 0.12 - cast * 0.18;
      if (rig.armL) {
        rig.armL.rotation.x -= gather * 0.35 + cast * 1.15;
        rig.armL.rotation.z += cast * 0.38;
      }
      if (rig.armR) {
        rig.armR.rotation.x -= gather * 0.35 + cast * 1.15;
        rig.armR.rotation.z -= cast * 0.38;
      }
      if (rig.fxRing) rig.fxRing.position.y = 0.12 + progress * 0.52;
      if (rig.bulbOrBack) rig.bulbOrBack.scale.setScalar(1 + gather * 0.22 + cast * 0.55);
      break;
    }
    case 'knockback': {
      // Conchelo (Badalada): encolhe profundo -> explosão sonora com salto, nadadeiras abertas e concha ressoando
      const inhale = progress < 0.34 ? easeInOutCubic(progress / 0.34) : progress < 0.44 ? 1 - (progress - 0.34) / 0.1 : 0;
      const blast = progress >= 0.34 && progress < 0.74 ? easeOutBack(Math.min(1, ((progress - 0.34) / 0.4) * 1.25)) * Math.sin(((progress - 0.34) / 0.4) * Math.PI) : 0;
      const ring = progress >= 0.4 ? dampedOsc((progress - 0.4) / 0.6, 20, 4.5) * 0.1 : 0;
      rig.body.position.y += -inhale * 0.055 + blast * 0.16;
      rig.body.rotation.x += inhale * 0.18 - blast * 0.24;
      setSquashVolume(rig.body, 1 - inhale * 0.24 + blast * 0.24 + ring);
      if (rig.head) rig.head.rotation.x += inhale * 0.16 - blast * 0.2;
      if (rig.armL) {
        rig.armL.rotation.x -= -inhale * 0.4 + blast * 1.25;
        rig.armL.rotation.z += blast * 0.42;
      }
      if (rig.armR) {
        rig.armR.rotation.x -= -inhale * 0.4 + blast * 1.25;
        rig.armR.rotation.z -= blast * 0.42;
      }
      if (rig.earL) rig.earL.rotation.z += inhale * 0.22 - blast * 0.44;
      if (rig.earR) rig.earR.rotation.z -= inhale * 0.22 - blast * 0.44;
      if (rig.bulbOrBack) rig.bulbOrBack.scale.setScalar(1 - inhale * 0.08 + blast * 0.28 + Math.abs(ring) * 0.6);
      break;
    }
    case 'rasante': {
      // Zunzal (Rasante): encolhe carregando estática -> mergulho veloz com asas abertas -> freada aérea
      const charge = progress < 0.25 ? easeInOutCubic(progress / 0.25) : 0;
      const dash =
        progress >= 0.25 && progress < 0.66
          ? Math.sin(((progress - 0.25) / 0.41) * Math.PI)
          : 0;
      const brake = progress >= 0.66 ? dampedOsc((progress - 0.66) / 0.34, 18, 5) * 0.08 : 0;
      rig.body.position.z += dash * 0.46 - charge * 0.1;
      rig.body.position.y += charge * 0.1 + dash * 0.22;
      rig.body.rotation.x += dash * 0.38 - charge * 0.16;
      setSquashVolume(rig.body, 1 - charge * 0.16 + dash * 0.16 + brake);
      if (rig.head) rig.head.rotation.x -= dash * 0.22 - charge * 0.12;
      if (rig.armL) {
        rig.armL.rotation.y += dash * 0.92;
        rig.armL.rotation.z -= charge * 0.42 - dash * 0.38;
      }
      if (rig.armR) {
        rig.armR.rotation.y -= dash * 0.92;
        rig.armR.rotation.z += charge * 0.42 - dash * 0.38;
      }
      if (rig.earL) rig.earL.rotation.x -= dash * 0.35;
      if (rig.earR) rig.earR.rotation.x -= dash * 0.35;
      if (rig.legs.length >= 2) {
        rig.legs[0].rotation.x += dash * 0.48;
        rig.legs[1].rotation.x += dash * 0.48;
      }
      break;
    }
    case 'armor_strip': {
      // Bumbatu (Rufar): 4 batidas rápidas com gingado -> salto e golpe final esmagador no tambor
      if (progress < 0.72) {
        const beat = Math.sin(progress * Math.PI * 8);
        const bounce = Math.abs(beat);
        if (rig.armL) rig.armL.rotation.x -= Math.max(0, beat) * 1.05;
        if (rig.armR) rig.armR.rotation.x -= Math.max(0, -beat) * 1.05;
        rig.body.rotation.z += beat * 0.11;
        rig.body.position.y += bounce * 0.045;
        setSquashVolume(rig.body, 1 - bounce * 0.1);
        if (rig.head) rig.head.rotation.x += bounce * 0.12;
        if (rig.bulbOrBack) rig.bulbOrBack.scale.set(1 + bounce * 0.1, 1, 1 + bounce * 0.1);
      } else {
        const finT = (progress - 0.72) / 0.28;
        const fin = Math.sin(finT * Math.PI);
        const rebound = finT > 0.5 ? dampedOsc(finT - 0.5, 20, 5) * 0.1 : 0;
        rig.body.position.y += finT < 0.45 ? Math.sin((finT / 0.45) * Math.PI) * 0.14 : -0.04 * fin;
        if (rig.armL) rig.armL.rotation.x -= fin * 1.45;
        if (rig.armR) rig.armR.rotation.x -= fin * 1.45;
        setSquashVolume(rig.body, 1 - fin * 0.26 + rebound);
        if (rig.bulbOrBack) {
          const flare = 1 + fin * 0.26;
          rig.bulbOrBack.scale.set(flare, 1, flare);
        }
      }
      break;
    }
    case 'focus_cleave': {
      // Concentra escudos orbitais, brilha crescendo e libera feixe
      if (rig.bulbOrBack) {
        rig.bulbOrBack.rotation.y += progress * Math.PI * 5;
        const tighten = progress < 0.6 ? 1 - progress * 0.35 : 1.25;
        rig.bulbOrBack.scale.setScalar(tighten);
      }
      rig.body.position.y += wave * 0.14;
      setSquashVolume(rig.body, 1 + (progress > 0.6 ? 0.2 : -0.1 * progress));
      break;
    }
    case 'vento_favor': {
      // Pirueta soltando brisa por cima do time
      const spin = easeInOutCubic(progress) * Math.PI * 2;
      rig.body.rotation.y += spin;
      rig.body.position.y += wave * 0.16;
      if (rig.archetype === 'gale_harpist') {
        const landSquash = progress > 0.78 ? dampedOsc((progress - 0.78) / 0.22, 16, 4.5) * 0.08 : 0;
        setSquashVolume(rig.body, 1 + wave * 0.14 + landSquash);
        if (rig.armL) rig.armL.rotation.z -= wave * 0.48;
        if (rig.armR) {
          rig.armR.rotation.x -= wave * 0.85;
          rig.armR.rotation.y -= Math.sin(progress * Math.PI * 4) * 0.28;
        }
        if (rig.earL) rig.earL.rotation.z -= wave * 0.35;
        if (rig.earR) rig.earR.rotation.z += wave * 0.35;
        if (rig.bulbOrBack) rig.bulbOrBack.rotation.x -= wave * 0.3;
      } else {
        if (rig.armL) rig.armL.rotation.z -= wave * 0.45;
      }
      if (rig.fxRing) rig.fxRing.position.y = 0.25 + wave * 0.3;
      break;
    }
    case 'veu': {
      // Ergue os braços e a névoa se espalha em disco
      rig.body.position.y += wave * 0.12;
      if (rig.armL) rig.armL.rotation.z += wave * 0.9;
      if (rig.armR) rig.armR.rotation.z -= wave * 0.9;
      if (rig.bulbOrBack) rig.bulbOrBack.rotation.y += progress * Math.PI * 2;
      break;
    }
    case 'gravity_call': {
      // Finque defensivo e pulso gravitacional com fragmentos orbitando rápido
      const brace = progress < 0.35 ? easeOutQuad(progress / 0.35) : 1 - (progress - 0.35) / 0.65;
      setSquashVolume(rig.body, 1 - brace * 0.16);
      rig.body.position.y += wave * 0.06;
      if (rig.armL) {
        rig.armL.rotation.x -= brace * 0.65;
        rig.armL.rotation.z += brace * 0.32;
      }
      if (rig.armR) {
        rig.armR.rotation.x -= brace * 0.65;
        rig.armR.rotation.z -= brace * 0.32;
      }
      if (rig.bulbOrBack) {
        rig.bulbOrBack.rotation.y += progress * Math.PI * 3.2;
        rig.bulbOrBack.scale.setScalar(1 + wave * 0.25);
      }
      break;
    }
    case 'rescue_lasso': {
      // Dobrim: prepara giro -> arremessa laço elástico -> puxa para trás com mola e rebote
      const windup = progress < 0.26 ? easeInOutCubic(progress / 0.26) : progress < 0.34 ? 1 - (progress - 0.26) / 0.08 : 0;
      const cast = progress >= 0.26 && progress < 0.62 ? easeOutBack(Math.min(1, ((progress - 0.26) / 0.36) * 1.25)) : 0;
      const yank = progress >= 0.62 ? Math.sin(((progress - 0.62) / 0.38) * Math.PI) : 0;
      const rebound = progress >= 0.7 ? dampedOsc((progress - 0.7) / 0.3, 20, 4.8) * 0.1 : 0;
      rig.body.rotation.x += windup * 0.12 - cast * 0.22 - yank * 0.24;
      rig.body.rotation.y += -windup * 0.42 + cast * 0.52 - yank * 0.28;
      rig.body.position.z += cast * 0.12 - yank * 0.12;
      rig.body.position.y += cast * 0.08 - windup * 0.04;
      setSquashVolume(rig.body, 1 - windup * 0.14 + cast * 0.18 - yank * 0.12 + rebound);
      if (rig.head) rig.head.rotation.y += windup * 0.28 - cast * 0.25;
      if (rig.weaponArm) {
        rig.weaponArm.rotation.x -= -windup * 0.4 + cast * 1.18 + yank * 0.35;
        const stretch = Math.max(0.65, 1 - windup * 0.1 + cast * 1.22 + yank * 0.25 + rebound * 1.2);
        rig.weaponArm.scale.set(1, 1 + cast * 0.35, stretch);
      }
      if (rig.armL) {
        rig.armL.rotation.z += windup * 0.2 + cast * 0.62;
        rig.armL.rotation.x += yank * 0.55;
      }
      break;
    }
    case 'flecha_travessia': {
      // 5 estágios da folha especial: Carga -> Brilho na Ponta -> Disparo Reto -> Travessia -> Fim
      let stance = 0;
      let chargeCurl = 0;
      let drawPull = 0;
      let releaseSnap = 0;
      let showNockedArrow = false;

      if (progress < 0.26) {
        const k = easeInOutCubic(progress / 0.26);
        stance = k * 0.65;
        chargeCurl = Math.sin(k * Math.PI * 0.85);
        showNockedArrow = false;
      } else if (progress < 0.62) {
        const k = easeOutQuad((progress - 0.26) / 0.36);
        stance = 0.65 + k * 0.35;
        drawPull = 0.35 + k * 0.65;
        showNockedArrow = true;
      } else if (progress < 0.82) {
        const k = easeOutQuad((progress - 0.62) / 0.2);
        stance = 1 - k * 0.2;
        drawPull = (1 - k) * 0.12;
        releaseSnap = Math.sin(k * Math.PI);
        showNockedArrow = false;
      } else {
        const k = easeInOutCubic((progress - 0.82) / 0.18);
        stance = 0.8 * (1 - k);
        showNockedArrow = false;
      }

      rig.body.rotation.y -= stance * 0.56 - chargeCurl * 0.16;
      rig.body.position.y -= stance * 0.035;
      rig.body.position.z -= releaseSnap * 0.08;
      setSquashVolume(rig.body, 1 - chargeCurl * 0.1 - drawPull * 0.06 + releaseSnap * 0.14);
      if (rig.head) {
        rig.head.rotation.y += stance * 0.5;
        rig.head.rotation.x += chargeCurl * 0.1 - releaseSnap * 0.12;
      }
      if (rig.legs.length >= 2) {
        rig.legs[0].rotation.z -= stance * 0.16;
        rig.legs[1].rotation.z += stance * 0.16;
      }
      if (rig.armL) {
        rig.armL.rotation.x -= stance * 1.28 + releaseSnap * 0.16;
        rig.armL.rotation.y += stance * 0.22;
        rig.armL.rotation.z -= stance * 0.12;
      }
      if (rig.bulbOrBack) {
        rig.bulbOrBack.rotation.x += stance * 0.94;
        rig.bulbOrBack.rotation.y += stance * 0.38;
        rig.bulbOrBack.rotation.z -= stance * 0.24;
      }
      if (rig.armR) {
        rig.armR.rotation.x -= chargeCurl * 1.2 + stance * (1.2 + drawPull * 0.28);
        rig.armR.rotation.z += chargeCurl * 0.55 + stance * (0.38 - drawPull * 0.56);
        rig.armR.position.z -= drawPull * 0.045 + releaseSnap * 0.08;
      }
      if (rig.accessory) {
        rig.accessory.visible = showNockedArrow;
        if (showNockedArrow) {
          rig.accessory.position.z = 0.04 - drawPull * 0.12;
          const tipGleam = 1 + Math.sin(progress * Math.PI) * 0.18;
          rig.accessory.scale.set(tipGleam, tipGleam, 1.08);
        }
      }
      if (rig.fxRing) {
        const chargeTight =
          progress < 0.26
            ? 1.15 - easeOutQuad(progress / 0.26) * 0.45
            : progress < 0.62
              ? 0.72 + Math.sin(((progress - 0.26) / 0.36) * Math.PI) * 0.28
              : 0.95 + easeOutQuad((progress - 0.62) / 0.38) * 1.35;
        rig.fxRing.scale.set(chargeTight, 1, chargeTight);
        rig.fxRing.position.y = 0.14 + Math.sin(progress * Math.PI) * 0.28;
      }
      break;
    }
    case 'execution': {
      // Agacha e dá bote veloz à frente
      const crouch = progress < 0.35 ? easeOutQuad(progress / 0.35) : 0;
      const lunge = progress >= 0.35 ? Math.sin(((progress - 0.35) / 0.65) * Math.PI) : 0;
      setSquashVolume(rig.body, 1 - crouch * 0.25 + lunge * 0.2);
      rig.body.position.z += lunge * 0.28 - crouch * 0.08;
      break;
    }
    case 'telekinetic_stasis': {
      rig.body.position.y += wave * 0.24;
      if (rig.head) rig.head.rotation.x -= wave * 0.3;
      if (rig.bulbOrBack) rig.bulbOrBack.rotation.y += progress * Math.PI * 4;
      break;
    }
    case 'stun': {
      const smash = progress < 0.4 ? easeOutQuad(progress / 0.4) : 1 - (progress - 0.4) / 0.6;
      rig.body.position.y += progress < 0.45 ? smash * 0.24 : 0;
      setSquashVolume(rig.body, progress >= 0.45 ? 1 - smash * 0.26 : 1.12);
      break;
    }
    case 'boss_slam': {
      // Rugido imponente seguido de pancada dupla no chão
      const roar = progress < 0.45 ? easeOutQuad(progress / 0.45) : 0;
      const slam = progress >= 0.45 ? Math.sin(((progress - 0.45) / 0.55) * Math.PI) : 0;
      if (rig.head) rig.head.rotation.x -= roar * 0.45 - slam * 0.35;
      if (rig.armL) rig.armL.rotation.x += roar * 0.9 - slam * 1.4;
      if (rig.armR) rig.armR.rotation.x += roar * 0.9 - slam * 1.4;
      setSquashVolume(rig.body, 1 + pop * 0.08 - slam * 0.24);
      break;
    }
    case 'salto_furtivo': {
      // Bruce (*Salto Furtivo*): agacha -> salto acrobático alto -> bote de impacto com anel de sombra
      const crouch = progress < 0.24 ? easeInOutCubic(progress / 0.24) : 0;
      const leap =
        progress >= 0.24 && progress < 0.66
          ? Math.sin(((progress - 0.24) / 0.42) * Math.PI)
          : 0;
      const impact =
        progress >= 0.62 && progress < 0.85
          ? Math.sin(((progress - 0.62) / 0.23) * Math.PI)
          : 0;

      rig.body.position.y += -crouch * 0.09 + leap * 0.48 - impact * 0.06;
      rig.body.position.z += leap * 0.22 + impact * 0.08 - crouch * 0.06;
      rig.body.rotation.x += crouch * 0.2 - leap * 0.32 + impact * 0.26;
      rig.body.rotation.y += leap * 0.35;
      setSquashVolume(rig.body, 1 - crouch * 0.22 + leap * 0.22 - impact * 0.24);

      if (rig.legs.length === 4) {
        rig.legs[0].rotation.x -= leap * 0.85 + impact * 0.35;
        rig.legs[1].rotation.x -= leap * 0.85 + impact * 0.35;
        rig.legs[2].rotation.x += leap * 0.75;
        rig.legs[3].rotation.x += leap * 0.75;
      }
      if (rig.head) {
        rig.head.rotation.x += crouch * 0.14 - leap * 0.15;
      }
      if (rig.fxRing) {
        rig.fxRing.visible = progress >= 0.58;
        const rScale = 0.55 + easeOutQuad(Math.max(0, (progress - 0.58) / 0.42)) * 1.9;
        rig.fxRing.scale.set(rScale, 1, rScale);
      }
      break;
    }
    case 'latido_sismico': {
      // Kiba (*Latido Sísmico*): inspira fundo -> investida de latido sísmico + onda de choque no chão
      const inhale = progress < 0.26 ? easeInOutCubic(progress / 0.26) : 0;
      const bark =
        progress >= 0.26 && progress < 0.68
          ? easeOutBack(Math.min(1, (progress - 0.26) / 0.22)) *
            (1 - Math.max(0, (progress - 0.48) / 0.2))
          : 0;
      const tremor =
        progress >= 0.35 ? dampedOsc((progress - 0.35) * 4.5, 22, 2.2) * 0.04 : 0;

      rig.body.position.y += inhale * 0.04 + bark * 0.08 + tremor;
      rig.body.position.z += bark * 0.16 - inhale * 0.05;
      rig.body.rotation.x += -inhale * 0.2 + bark * 0.24;
      setSquashVolume(rig.body, 1 + inhale * 0.14 - bark * 0.16);

      if (rig.head) {
        rig.head.rotation.x += -inhale * 0.22 - bark * 0.26;
        rig.head.position.z += bark * 0.08;
      }
      if (rig.mouth) {
        rig.mouth.rotation.x += bark * 0.65;
        rig.mouth.scale.y *= 1 + bark * 0.7;
      }
      if (rig.legs.length >= 2) {
        rig.legs[0].rotation.x += bark * 0.38;
        rig.legs[1].rotation.x += bark * 0.38;
      }
      if (rig.fxRing) {
        rig.fxRing.visible = progress >= 0.28;
        const rScale = 0.5 + easeOutQuad(Math.max(0, (progress - 0.28) / 0.72)) * 2.2;
        rig.fxRing.scale.set(rScale, 1, rScale);
      }
      break;
    }
    case 'selo_refracao': {
      // Prismara (*Selo de Refração*): ergue o braço do bracelete -> traça sigilo no ar -> projeta selo à frente
      const raise =
        progress < 0.25
          ? easeInOutCubic(progress / 0.25)
          : progress < 0.65
            ? 1
            : 1 - easeOutQuad((progress - 0.65) / 0.35);
      const trace =
        progress >= 0.22 && progress < 0.64
          ? (progress - 0.22) / 0.42
          : 0;
      const project =
        progress >= 0.6 && progress < 0.85
          ? easeOutBack((progress - 0.6) / 0.25)
          : progress >= 0.85
            ? 1 - easeOutQuad((progress - 0.85) / 0.15)
            : 0;

      rig.body.position.y += raise * 0.05 + project * 0.04;
      rig.body.position.z += project * 0.12 - raise * 0.03;
      rig.body.rotation.y += Math.sin(trace * Math.PI * 2) * 0.22 - project * 0.35;
      rig.body.rotation.x += project * 0.16 - raise * 0.08;
      setSquashVolume(rig.body, 1 + raise * 0.08 - project * 0.06);

      if (rig.head) {
        rig.head.rotation.x -= raise * 0.14 - project * 0.1;
        rig.head.rotation.y += project * 0.22;
      }
      if (rig.armL) {
        // Ergue o braço do bracelete, traça círculo de sigilo e projeta para frente
        rig.armL.rotation.x -= raise * 1.45 + project * 0.35;
        rig.armL.rotation.y += Math.sin(trace * Math.PI * 2) * 0.48 + project * 0.25;
        rig.armL.rotation.z -= raise * 0.2 + Math.cos(trace * Math.PI * 2) * 0.28;
      }
      if (rig.armR) {
        rig.armR.rotation.x += raise * 0.25 + project * 0.35;
        rig.armR.rotation.z += raise * 0.22;
      }
      if (rig.accessory) {
        rig.accessory.rotation.z += progress * Math.PI * 4;
        rig.accessory.scale.setScalar(1 + raise * 0.35 + project * 0.45);
      }
      if (rig.fxRing) {
        rig.fxRing.visible = true;
        rig.fxRing.position.y = 0.2 + raise * 0.15;
        const rScale = 0.5 + raise * 0.45 + project * 1.45;
        rig.fxRing.scale.set(rScale, 1, rScale);
      }
      break;
    }
  }
}

function applyEvolveMotion(rig: ProceduralRigParts, progress: number): void {
  const lift = Math.sin(progress * Math.PI);
  rig.body.position.y += lift * 0.38;
  rig.body.rotation.y += easeInOutCubic(progress) * Math.PI * 2;
  const popScale = 1 + easeOutBack(lift) * 0.26;
  rig.body.scale.multiplyScalar(popScale);

  if (rig.fxRing) {
    rig.fxRing.visible = true;
    const s = 0.7 + easeOutQuad(progress) * 1.8;
    rig.fxRing.scale.set(s, 1, s);
    rig.fxRing.position.y = 0.1 + progress * 0.55;
  }
}

function applyHitRecoil(rig: ProceduralRigParts, hitRecoil: number): void {
  const r = clamp01(hitRecoil);
  if (r <= 0.001) return;
  const flinch = Math.sin(r * Math.PI) * 0.72 + r * 0.28;
  const spring = Math.sin(r * Math.PI * 2.5) * r * 0.08;
  const side = Math.sin(rig.unitSeed * 7.3) >= 0 ? 1 : -1;

  // Snappy squash-and-stretch impact + knockback tilt
  const baseScale = rig.body.userData?.restScale as THREE.Vector3 | undefined;
  const sy = Math.max(0.74, 1 - flinch * 0.2 + spring);
  const sxz = 1 / Math.sqrt(sy);
  if (baseScale) {
    rig.body.scale.set(baseScale.x * sxz, baseScale.y * sy, baseScale.z * sxz);
  } else {
    rig.body.scale.set(sxz, sy, sxz);
  }

  rig.body.rotation.x -= flinch * 0.26;
  rig.body.rotation.z += side * flinch * 0.12;
  rig.body.position.z -= flinch * 0.07;

  if (rig.head) {
    rig.head.rotation.x -= flinch * 0.24;
    rig.head.rotation.z -= side * flinch * 0.1;
  }
  if (rig.armL) rig.armL.rotation.z -= flinch * 0.32;
  if (rig.armR) rig.armR.rotation.z += flinch * 0.32;
  if (rig.earL) rig.earL.rotation.z -= flinch * 0.28;
  if (rig.earR) rig.earR.rotation.z += flinch * 0.28;
}

function applyFaintMotion(rig: ProceduralRigParts, progress: number): void {
  // Achata e tomba tonto de lado/para trás mantendo pés/corpo acima do piso (sem enterrar)
  const fall = clamp01(progress);
  const bend = easeOutQuad(fall);
  rig.body.rotation.x -= bend * 0.24;
  rig.body.rotation.z += Math.sin(fall * Math.PI * 0.85) * 0.32;
  rig.body.rotation.y += fall * 0.42;
  rig.body.position.y += 0.03 + bend * 0.015;
  rig.body.scale.set(
    1 + bend * 0.2,
    Math.max(0.46, 1 - bend * 0.45),
    1 + bend * 0.2,
  );
  if (rig.armL) rig.armL.rotation.z -= bend * 0.55;
  if (rig.armR) rig.armR.rotation.z += bend * 0.55;
  if (rig.fxRing) {
    rig.fxRing.visible = false;
  }
}

function applyPotiraMocapMotion(
  rig: ProceduralRigParts,
  state: UnitAnimState,
  localTime: number,
  progress: number,
  attackSpeed: number,
): void {
  const role: PotiraMocapRole =
    state === 'Idle' ||
    state === 'Walk' ||
    state === 'Attack_Basic' ||
    state === 'Attack_Special' ||
    state === 'Evolve_Up' ||
    state === 'Faint'
      ? state
      : 'Idle';
  const duration = Math.max(0.4, POTIRA_MOCAP_CLIPS[role].durationSec);
  const u =
    role === 'Idle' || role === 'Walk'
      ? (((localTime * (role === 'Walk' ? Math.max(0.85, attackSpeed) : 1)) / duration) % 1 + 1) % 1
      : clamp01(progress);

  const pose = samplePotiraMocapMotion(role, u);
  const blend = role === 'Idle' ? 0.72 : role === 'Walk' ? 0.55 : 0.42;

  const clampAngle = (v: number, limit: number) =>
    Math.max(-limit, Math.min(limit, v));

  if (rig.root) {
    rig.root.position.y = 0;
    rig.root.rotation.y = 0;
  }
  if (rig.body) {
    rig.body.position.y += Math.max(0, Math.min(0.06, pose.hipY * 0.35));
    rig.body.rotation.x += clampAngle(pose.chest[0] * blend * 0.65, 0.38);
    rig.body.rotation.y += clampAngle(
      (pose.hips[1] * 0.45 + pose.chest[1] * 0.7) * blend,
      0.42,
    );
    rig.body.rotation.z += clampAngle(pose.chest[2] * blend * 0.65, 0.3);
  }
  if (rig.head) {
    rig.head.rotation.x += clampAngle(pose.head[0] * blend * 0.65, 0.35);
    rig.head.rotation.y += clampAngle(pose.head[1] * blend * 0.7, 0.42);
    rig.head.rotation.z += clampAngle(pose.head[2] * blend * 0.55, 0.3);
  }
  if (rig.armL) {
    rig.armL.rotation.x += clampAngle(pose.armL[0] * blend * 0.5, 0.55);
    rig.armL.rotation.z += clampAngle(pose.armL[2] * blend * 0.45, 0.45);
  }
  if (rig.armR) {
    rig.armR.rotation.x += clampAngle(pose.armR[0] * blend * 0.5, 0.55);
    rig.armR.rotation.z += clampAngle(pose.armR[2] * blend * 0.45, 0.45);
  }
  if (role === 'Walk' || role === 'Faint') {
    const legL = rig.legs?.[0];
    const legR = rig.legs?.[1];
    if (legL) {
      legL.rotation.x += clampAngle(pose.legL[0] * blend * 0.45, 0.45);
    }
    if (legR) {
      legR.rotation.x += clampAngle(pose.legR[0] * blend * 0.45, 0.45);
    }
  }
}

export function applyProceduralAnimation(
  rig: ProceduralRigParts,
  state: UnitAnimState,
  time: number,
  pulse: number,
  attackSpeed = 1,
  starLevel: 1 | 2 | 3 = 1,
  hitRecoil = 0,
): void {
  const profile = CREATURE_MOTION_PROFILES[rig.archetype];
  const localTime = time + rig.unitSeed;
  const progress = clamp01(1 - pulse);

  restoreRigRestPose(rig);

  if (rig.starCrown) {
    rig.starCrown.visible = starLevel >= 2;
    if (starLevel >= 2) {
      const crownScale = starLevel === 3 ? 1.15 : 0.85;
      rig.starCrown.scale.setScalar(crownScale);
      rig.starCrown.rotation.y = localTime * (starLevel === 3 ? 1.8 : 0.9);
      rig.starCrown.position.y = 0.94 + Math.sin(localTime * 2.5) * 0.025;
    }
  }

  if (state === 'Idle') {
    applyIdleMotion(rig, profile, localTime);
  } else if (state === 'Walk') {
    applyWalkMotion(rig, profile, localTime, attackSpeed);
  } else if (state === 'Attack_Basic') {
    applyBasicAttack(rig, profile, progress);
  } else if (state === 'Attack_Special') {
    applySpecialAttack(rig, profile, progress);
  } else if (state === 'Evolve_Up') {
    applyEvolveMotion(rig, progress);
  } else if (state === 'Faint') {
    applyFaintMotion(rig, progress);
  }

  if (rig.archetype === 'forest_archer') {
    applyPotiraMocapMotion(rig, state, localTime, progress, attackSpeed);
  }

  if (state !== 'Faint' && hitRecoil > 0) {
    applyHitRecoil(rig, hitRecoil);
  }

  applyEyeBlinkAndExpression(rig, profile, state, localTime, progress, hitRecoil);
}
