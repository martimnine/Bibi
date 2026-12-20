import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Crown, Lock } from 'lucide-react';
import { STAGE_ORDER } from '../../../game/constants';
import { CreatureImage } from '../../../game/creatureArt';
import { getCharacterDef } from '../../../game/rules';
import type { BiomeType, OwnedUnit, StageDef, StageId } from '../../../types/game';
import { FieldStageBookmarkIcon } from '../icons/FieldNotebookIcons';
import { Badge } from '../kit';

interface FloatingIslandsMapProps {
  chapterStages: StageDef[];
  selectedStageId: StageId;
  maxUnlockedIndex: number;
  teamUnitIds?: string[];
  ownedUnits?: OwnedUnit[];
  onSelectStage: (stageId: StageId) => void;
  onConfirmStage: (stageId: StageId) => void;
}

interface IslandPoint {
  x: number;
  y: number;
}

const ISLAND_COORDS: readonly IslandPoint[] = [
  { x: 11, y: 26 },
  { x: 30.5, y: 19 },
  { x: 50, y: 27 },
  { x: 69.5, y: 19 },
  { x: 89, y: 26 },
  { x: 89, y: 73 },
  { x: 69.5, y: 80 },
  { x: 50, y: 72 },
  { x: 30.5, y: 80 },
  { x: 11, y: 72 },
];

const SVG_W = 1000;
const SVG_H = 440;

const BIOME_ISLAND_THEME: Record<
  BiomeType,
  { turf: string; turfRim: string; rock: string; rockDark: string }
> = {
  grassland: {
    turf: '#62B857',
    turfRim: '#3D873A',
    rock: '#7B5B43',
    rockDark: '#4D3627',
  },
  snow: {
    turf: '#E6F2FF',
    turfRim: '#9CC0E3',
    rock: '#64748B',
    rockDark: '#334155',
  },
  forest: {
    turf: '#4B9654',
    turfRim: '#2B6235',
    rock: '#6E4F3A',
    rockDark: '#432D20',
  },
  arid: {
    turf: '#D9A760',
    turfRim: '#A87435',
    rock: '#8D5836',
    rockDark: '#59331C',
  },
  graveyard: {
    turf: '#69788C',
    turfRim: '#414D5E',
    rock: '#475569',
    rockDark: '#1E293B',
  },
  coast: {
    turf: '#E3C27A',
    turfRim: '#B48F46',
    rock: '#7A6A58',
    rockDark: '#4B3E31',
  },
  town: {
    turf: '#77B668',
    turfRim: '#4A8241',
    rock: '#7E6551',
    rockDark: '#4C3B2E',
  },
  castle: {
    turf: '#7C8BA1',
    turfRim: '#4E5C70',
    rock: '#4B5563',
    rockDark: '#1F2937',
  },
};

const CLOUD_LAYERS = [
  { left: '4%', top: '8%', width: 118, opacity: 0.22, delay: '0s', duration: '15s' },
  { left: '37%', top: '4%', width: 140, opacity: 0.18, delay: '-4s', duration: '18s' },
  { left: '72%', top: '9%', width: 124, opacity: 0.2, delay: '-8s', duration: '16s' },
  { left: '16%', top: '46%', width: 152, opacity: 0.26, delay: '-2s', duration: '14s' },
  { left: '54%', top: '48%', width: 164, opacity: 0.22, delay: '-6s', duration: '19s' },
  { left: '80%', top: '85%', width: 132, opacity: 0.24, delay: '-9s', duration: '15s' },
  { left: '6%', top: '84%', width: 136, opacity: 0.2, delay: '-11s', duration: '17s' },
];

function getBridgeControlPoint(idx: number): IslandPoint {
  const a = ISLAND_COORDS[idx] ?? ISLAND_COORDS[0];
  const b = ISLAND_COORDS[idx + 1] ?? a;
  if (idx === 4) {
    return { x: 96.5, y: (a.y + b.y) / 2 };
  }
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 6.5 };
}

function evalQuadBezier(
  p0: IslandPoint,
  c: IslandPoint,
  p1: IslandPoint,
  t: number,
): IslandPoint {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * c.x + t * t * p1.x,
    y: u * u * p0.y + 2 * u * t * c.y + t * t * p1.y,
  };
}

export const FloatingIslandsMap: React.FC<FloatingIslandsMapProps> = ({
  chapterStages,
  selectedStageId,
  maxUnlockedIndex,
  teamUnitIds = [],
  ownedUnits = [],
  onSelectStage,
  onConfirmStage,
}) => {
  const selectedLocalIdx = useMemo(() => {
    const idx = chapterStages.findIndex((s) => s.id === selectedStageId);
    return idx >= 0 ? idx : 0;
  }, [chapterStages, selectedStageId]);

  const activeGuardian = useMemo(() => {
    const defs = teamUnitIds
      .map((id) => ownedUnits.find((u) => u.instanceId === id))
      .filter((u): u is OwnedUnit => Boolean(u))
      .map((u) => getCharacterDef(u.characterId))
      .filter((def) => Boolean(def));

    if (defs.length === 0) {
      return {
        id: 'cipoalho',
        name: 'Cipoalho',
        primaryColor: '#72A24A',
      };
    }

    const chosen = defs[Math.floor(Math.random() * defs.length)];
    return {
      id: chosen.id,
      name: chosen.name,
      primaryColor: chosen.primaryColor,
    };
  }, [teamUnitIds, ownedUnits]);

  const isSelectedNewlyUnlocked =
    selectedLocalIdx > 0 && STAGE_ORDER.indexOf(selectedStageId) === maxUnlockedIndex;
  const initialStartIdx = isSelectedNewlyUnlocked ? selectedLocalIdx - 1 : selectedLocalIdx;

  const chapterKey = chapterStages[0]?.actNumber ?? 1;
  const prevChapterRef = useRef<number>(chapterKey);
  const prevMaxUnlockedRef = useRef<number>(maxUnlockedIndex);
  const currentLocalIdxRef = useRef<number>(initialStartIdx);
  const lastPosRef = useRef<IslandPoint>(ISLAND_COORDS[initialStartIdx] ?? ISLAND_COORDS[0]);
  const islandRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [walkTargetIdx, setWalkTargetIdx] = useState<number>(selectedLocalIdx);
  const [guardianPos, setGuardianPos] = useState<IslandPoint>(
    () => ISLAND_COORDS[initialStartIdx] ?? ISLAND_COORDS[0],
  );
  const [isWalking, setIsWalking] = useState(false);
  const [facingLeft, setFacingLeft] = useState(initialStartIdx >= 5);

  useEffect(() => {
    setWalkTargetIdx(selectedLocalIdx);
  }, [selectedLocalIdx]);

  useEffect(() => {
    if (maxUnlockedIndex > prevMaxUnlockedRef.current) {
      const newlyUnlockedId = STAGE_ORDER[maxUnlockedIndex];
      const unlockedLocalIdx = chapterStages.findIndex((s) => s.id === newlyUnlockedId);
      if (unlockedLocalIdx >= 0) {
        if (currentLocalIdxRef.current === unlockedLocalIdx && unlockedLocalIdx > 0) {
          currentLocalIdxRef.current = unlockedLocalIdx - 1;
        }
        setWalkTargetIdx(unlockedLocalIdx);
      }
    }
    prevMaxUnlockedRef.current = maxUnlockedIndex;
  }, [chapterStages, maxUnlockedIndex]);

  useEffect(() => {
    if (prevChapterRef.current !== chapterKey) {
      prevChapterRef.current = chapterKey;
      currentLocalIdxRef.current = walkTargetIdx;
      const snapPt = ISLAND_COORDS[walkTargetIdx] ?? ISLAND_COORDS[0];
      lastPosRef.current = snapPt;
      setGuardianPos(snapPt);
      setIsWalking(false);
      setFacingLeft(walkTargetIdx >= 5);
      return;
    }

    const fromIdx = currentLocalIdxRef.current;
    const toIdx = walkTargetIdx;

    if (fromIdx === toIdx) {
      const snapPt = ISLAND_COORDS[toIdx] ?? ISLAND_COORDS[0];
      lastPosRef.current = snapPt;
      setGuardianPos(snapPt);
      setIsWalking(false);
      return;
    }

    const stepDir = toIdx > fromIdx ? 1 : -1;
    const segments: Array<{ bridgeIdx: number; reverse: boolean }> = [];
    for (let i = fromIdx; i !== toIdx; i += stepDir) {
      if (stepDir > 0) {
        segments.push({ bridgeIdx: i, reverse: false });
      } else {
        segments.push({ bridgeIdx: i - 1, reverse: true });
      }
    }

    if (segments.length === 0) return;

    const totalDurationMs = Math.min(1150, Math.max(420, segments.length * 420));
    const startTime = performance.now();
    let rafId = 0;

    setIsWalking(true);

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const overallT = Math.min(1, elapsed / totalDurationMs);
      const scaled = overallT * segments.length;
      const segPos = Math.min(segments.length - 1, Math.floor(scaled));
      const localT = overallT >= 1 ? 1 : scaled - segPos;
      const seg = segments[segPos];

      const p0 = ISLAND_COORDS[seg.bridgeIdx] ?? ISLAND_COORDS[0];
      const p1 = ISLAND_COORDS[seg.bridgeIdx + 1] ?? p0;
      const ctrl = getBridgeControlPoint(seg.bridgeIdx);
      const curveT = seg.reverse ? 1 - localT : localT;
      const nextPt = evalQuadBezier(p0, ctrl, p1, curveT);

      const dx = nextPt.x - lastPosRef.current.x;
      if (Math.abs(dx) > 0.04) {
        setFacingLeft(dx < 0);
      }
      lastPosRef.current = nextPt;
      setGuardianPos(nextPt);

      if (overallT < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentLocalIdxRef.current = toIdx;
        const endPt = ISLAND_COORDS[toIdx] ?? ISLAND_COORDS[0];
        lastPosRef.current = endPt;
        setGuardianPos(endPt);
        setIsWalking(false);
        setFacingLeft(toIdx >= 5 && toIdx < 9);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [chapterKey, walkTargetIdx]);

  useEffect(() => {
    const el = islandRefs.current[selectedLocalIdx];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [chapterKey, selectedLocalIdx]);

  return (
    <div
      className="relative flex-1 min-h-[340px] sm:min-h-[410px] rounded-[18px] border-[3px] border-[var(--ink)] overflow-x-auto overflow-y-hidden overscroll-contain custom-scroll"
      style={{
        background:
          'linear-gradient(180deg, #1E2C66 0%, #2C3D82 38%, #3B438A 70%, #231954 100%)',
        boxShadow: 'inset 0 4px 20px rgba(18, 11, 46, 0.55)',
      }}
      aria-label="Mapa de Ilhas Flutuantes"
    >
      <div className="relative min-w-[820px] md:min-w-0 w-full h-full min-h-[340px] sm:min-h-[410px]">
        {/* Drifting Sky Clouds */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {CLOUD_LAYERS.map((cloud, idx) => (
            <div
              key={idx}
              className="btd-cloud-drift absolute"
              style={{
                left: cloud.left,
                top: cloud.top,
                width: cloud.width,
                opacity: cloud.opacity,
                animationDelay: cloud.delay,
                animationDuration: cloud.duration,
              }}
            >
              <svg viewBox="0 0 120 44" className="w-full h-auto fill-[#EDE9FE]">
                <path d="M22 36h76a14 14 0 0 0 2-27.8A20 20 0 0 0 62 6a22 22 0 0 0-40 9.4A12 12 0 0 0 22 36Z" />
              </svg>
            </div>
          ))}
        </div>

        {/* Sequential Wooden Bridges / Stairs */}
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          {chapterStages.slice(0, -1).map((stage, idx) => {
            const p0 = ISLAND_COORDS[idx];
            const p1 = ISLAND_COORDS[idx + 1];
            const ctrl = getBridgeControlPoint(idx);
            const nextStage = chapterStages[idx + 1];
            const nextOrderIdx = nextStage ? STAGE_ORDER.indexOf(nextStage.id) : 999;
            const bridgeUnlocked = nextOrderIdx <= maxUnlockedIndex;
            const isActiveLink =
              idx === selectedLocalIdx || idx + 1 === selectedLocalIdx;

            const d = `M ${p0.x * 10} ${p0.y * 4.4} Q ${ctrl.x * 10} ${ctrl.y * 4.4} ${p1.x * 10} ${p1.y * 4.4}`;

            return (
              <g
                key={`${stage.id}-bridge`}
                opacity={bridgeUnlocked ? 1 : 0.4}
              >
                {/* Ink outline */}
                <path
                  d={d}
                  fill="none"
                  stroke="#120B2E"
                  strokeWidth={17}
                  strokeLinecap="round"
                />
                {/* Wooden bridge base */}
                <path
                  d={d}
                  fill="none"
                  stroke="#8B5A2B"
                  strokeWidth={11}
                  strokeLinecap="round"
                />
                {/* Wooden plank steps */}
                <path
                  d={d}
                  fill="none"
                  stroke="#5C3A1B"
                  strokeWidth={9}
                  strokeDasharray="4 8"
                />
                {/* Bibitopia gold trim */}
                <path
                  d={d}
                  fill="none"
                  stroke={isActiveLink && bridgeUnlocked ? '#FFC93C' : '#E8A317'}
                  strokeWidth={2.5}
                  strokeDasharray="10 4"
                  strokeLinecap="round"
                />
              </g>
            );
          })}
        </svg>

        {/* Floating Stylized Islands */}
        {chapterStages.map((stage, idx) => {
          const coord = ISLAND_COORDS[idx] ?? ISLAND_COORDS[0];
          const orderIdx = STAGE_ORDER.indexOf(stage.id);
          const isLocked = orderIdx > maxUnlockedIndex;
          const isSelected = !isLocked && stage.id === selectedStageId;
          const isCleared = orderIdx >= 0 && orderIdx < maxUnlockedIndex;
          const isNext = orderIdx === maxUnlockedIndex;
          const isBoss = stage.mapIndex % 10 === 0;
          const stageNumFormatted = String(stage.mapIndex).padStart(2, '0');
          const theme = BIOME_ISLAND_THEME[stage.biome] ?? BIOME_ISLAND_THEME.grassland;

          return (
            <button
              key={stage.id}
              ref={(el) => {
                islandRefs.current[idx] = el;
              }}
              type="button"
              disabled={isLocked}
              aria-disabled={isLocked}
              onClick={() => {
                if (!isLocked) onSelectStage(stage.id);
              }}
              onDoubleClick={() => {
                if (!isLocked) onConfirmStage(stage.id);
              }}
              className={`btd-island-float absolute w-[142px] sm:w-[156px] flex flex-col items-center text-center group focus:outline-none ${
                isLocked ? 'cursor-not-allowed opacity-65' : 'cursor-pointer'
              } ${isSelected ? 'z-20' : 'z-10'}`}
              style={{
                left: `${coord.x}%`,
                top: `${coord.y}%`,
                animationDelay: `${(idx % 5) * -0.55}s`,
              }}
            >
              {/* Island Platform */}
              <div
                className={`relative w-full rounded-[16px] border-[3px] transition-transform duration-150 ${
                  isLocked
                    ? 'border-[var(--ink)] bg-[#282246] grayscale'
                    : isSelected
                      ? 'border-[#FFC93C] bg-[#36287C] scale-[1.05]'
                      : 'border-[var(--ink)] bg-[#2D2168] group-hover:scale-[1.03]'
                }`}
                style={{
                  boxShadow: isLocked
                    ? '0 5px 0 #120B2E'
                    : isSelected
                      ? '0 0 18px rgba(255, 201, 60, 0.72), 0 0 32px rgba(139, 92, 246, 0.55), 0 6px 0 #120B2E'
                      : '0 0 14px rgba(167, 139, 250, 0.35), 0 6px 0 #120B2E',
                }}
              >
                {/* Biome Turf Cap + Tapered Rocky Base */}
                <div
                  className="h-3.5 w-full rounded-t-[13px] border-b-[2px] border-[var(--ink)]"
                  style={{
                    backgroundColor: isLocked ? '#4B5563' : theme.turf,
                    boxShadow: isLocked
                      ? undefined
                      : `inset 0 -3px 0 ${theme.turfRim}`,
                  }}
                />

                <div className="px-2 py-1.5 flex flex-col items-center gap-0.5">
                  <div className="w-full flex items-center justify-between gap-1">
                    <span className="font-kit-display text-[11px] uppercase tracking-wide text-[var(--secondary)] tabular-nums">
                      Fase {stageNumFormatted}
                    </span>

                    {isLocked ? (
                      <span
                        className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-[var(--panel)] text-[var(--text-muted)] border border-[var(--ink)] shrink-0"
                        title="Fase bloqueada"
                      >
                        <Lock className="w-3 h-3" />
                      </span>
                    ) : isCleared ? (
                      <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0" />
                    ) : isNext ? (
                      <FieldStageBookmarkIcon className="w-4 h-4 text-[var(--primary)] shrink-0" />
                    ) : isBoss ? (
                      <Crown className="w-4 h-4 text-[var(--primary)] shrink-0" />
                    ) : null}
                  </div>

                  <h2
                    className="font-kit-display text-[11px] sm:text-xs text-[var(--text)] leading-tight line-clamp-2"
                    style={{ textShadow: '0 1.5px 0 var(--ink)' }}
                  >
                    {stage.name}
                  </h2>

                  <div className="mt-0.5 flex items-center gap-1">
                    <span className="text-[10px] font-bold text-[var(--text-muted)] tabular-nums">
                      {stage.waves.length} ondas
                    </span>
                    {isSelected && !isLocked && (
                      <Badge tone="primary" className="!text-[9px] !px-1.5 !py-0">
                        ATIVA
                      </Badge>
                    )}
                    {isLocked && (
                      <Badge tone="dark" className="!text-[9px] !px-1.5 !py-0">
                        BLOQ.
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Stylized Island Underside */}
                <div
                  className="mx-auto w-[72%] h-2.5 rounded-b-[10px] border-x-[2px] border-b-[2px] border-[var(--ink)] -mb-[10px]"
                  style={{
                    backgroundColor: isLocked ? '#1F2937' : theme.rock,
                    boxShadow: `inset 0 -3px 0 ${isLocked ? '#111827' : theme.rockDark}`,
                  }}
                />
              </div>
            </button>
          );
        })}

        {/* Animated Mini-Guardian from Active Team Walking Across Bridges */}
        <div
          className="pointer-events-none absolute z-30 flex flex-col items-center"
          style={{
            left: `${guardianPos.x}%`,
            top: `${guardianPos.y}%`,
            transform: 'translate(-50%, -125%)',
          }}
          aria-hidden="true"
        >
          <div
            style={{
              transform: facingLeft ? 'scaleX(-1)' : undefined,
            }}
          >
            <div className={isWalking ? 'btd-guardian-walk' : 'btd-sprite-bob'}>
              <div
                className="rounded-full p-0.5 border-2 border-[var(--ink)] bg-[var(--panel)]/90"
                style={{
                  boxShadow:
                    '0 0 12px rgba(255, 201, 60, 0.75), 0 3px 0 var(--ink)',
                }}
              >
                <CreatureImage
                  characterId={activeGuardian.id}
                  name={activeGuardian.name}
                  tipo="icone"
                  size={34}
                  fallbackColor={activeGuardian.primaryColor}
                  className="rounded-full"
                />
              </div>
            </div>
          </div>
          <div className="w-6 h-1.5 rounded-full bg-[#120B2E]/65 blur-[1px] -mt-0.5" />
        </div>
      </div>
    </div>
  );
};
