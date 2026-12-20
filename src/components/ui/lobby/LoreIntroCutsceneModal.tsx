import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight, Sparkles, X } from 'lucide-react';
import { CHARACTER_ROSTER } from '../../../game/constants';
import { CreatureImage } from '../../../game/creatureArt';
import { Badge, GameButton, Panel, StrokeText } from '../kit';

export const LORE_INTRO_SEEN_KEY = 'bibitopia_lore_intro_seen_v1';

interface CutsceneSceneDef {
  id: string;
  badge: string;
  badgeTone: 'primary' | 'secondary' | 'success' | 'danger' | 'dark';
  title: string;
  subtitle: string;
  description: string;
}

const CUTSCENE_SCENES: CutsceneSceneDef[] = [
  {
    id: 'farol',
    badge: 'ATO I · O FAROL',
    badgeTone: 'primary',
    title: 'O Farol de Altaluz',
    subtitle: 'A chama que une as ilhas celestes',
    description:
      'Acima das nuvens de Bibitopia, o Farol de Altaluz mantém os vales em harmonia. Enquanto sua luz dourada brilha, todas as criaturas vivem em paz.',
  },
  {
    id: 'emboscada',
    badge: 'ATO II · A AMEAÇA',
    badgeTone: 'danger',
    title: 'A Emboscada dos Lajotas',
    subtitle: 'Marcha sombria pelas pontes antigas',
    description:
      'Das fronteiras do crepúsculo, Lajotas blindados e o colosso Bordão avançam em formação cerrada para apagar a chama do Farol.',
  },
  {
    id: 'chamado',
    badge: 'ATO III · OS GUARDIÕES',
    badgeTone: 'secondary',
    title: 'O Chamado dos Guardiões',
    subtitle: 'Raiz, Brasa e Maré respondem juntos',
    description:
      'Cipoalho, Lamparim e Marulhinho atendem ao juramento ancestral, unindo forças e sinergias para proteger cada curva da trilha.',
  },
  {
    id: 'defenda',
    badge: 'ATO IV · JURAMENTO',
    badgeTone: 'success',
    title: 'Defenda Altaluz!',
    subtitle: 'Posicione sua equipe e proteja o Farol',
    description:
      'Recrute aliados, desperte evoluções com Centelhas e conduza os Guardiões à vitória em Bibitopia!',
  },
];

const SCENE_AUTO_ADVANCE_MS = 3500;

export interface LoreIntroCutsceneModalProps {
  open: boolean;
  onComplete: () => void;
  initialScene?: number;
}

export const LoreIntroCutsceneModal: React.FC<LoreIntroCutsceneModalProps> = ({
  open,
  onComplete,
  initialScene = 0,
}) => {
  const clampedInitial = Math.max(
    0,
    Math.min(initialScene, CUTSCENE_SCENES.length - 1),
  );
  const [sceneIndex, setSceneIndex] = useState<number>(clampedInitial);

  const rosterById = useMemo(
    () => new Map(CHARACTER_ROSTER.map((def) => [def.id, def])),
    [],
  );

  const handleComplete = useCallback(() => {
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    if (!open) {
      setSceneIndex(clampedInitial);
    }
  }, [open, clampedInitial]);

  useEffect(() => {
    if (!open) return;
    if (sceneIndex >= CUTSCENE_SCENES.length - 1) return;

    const timer = setTimeout(() => {
      setSceneIndex((prev) => Math.min(prev + 1, CUTSCENE_SCENES.length - 1));
    }, SCENE_AUTO_ADVANCE_MS);

    return () => clearTimeout(timer);
  }, [open, sceneIndex]);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleComplete();
      } else if (e.key === 'ArrowRight') {
        setSceneIndex((prev) => Math.min(prev + 1, CUTSCENE_SCENES.length - 1));
      } else if (e.key === 'ArrowLeft') {
        setSceneIndex((prev) => Math.max(prev - 1, 0));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, handleComplete]);

  if (!open) return null;

  const scene = CUTSCENE_SCENES[sceneIndex] ?? CUTSCENE_SCENES[0];
  const isLastScene = sceneIndex === CUTSCENE_SCENES.length - 1;

  const cipoalho = rosterById.get('cipoalho');
  const lamparim = rosterById.get('lamparim');
  const marulhinho = rosterById.get('marulhinho');
  const lajota = rosterById.get('lajota-cap');

  return (
    <div
      className="btd-backdrop-fade fixed inset-0 z-[60] flex items-center justify-center btd-safe-modal bg-[var(--bg-deep)]/92 p-3 sm:p-6 overflow-y-auto overscroll-contain select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Introdução de Altaluz"
      data-testid="lore-intro-cutscene-modal"
    >
      <div className="w-full max-w-2xl">
        <Panel
          className="w-full"
          title={
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="w-5 h-5 text-[var(--primary)] shrink-0" />
                <StrokeText as="span" strokeWidth={1.5} className="text-base sm:text-xl truncate">
                  Prólogo de Bibitopia
                </StrokeText>
              </div>
              <GameButton
                variant="danger"
                size="md"
                styleVariant="sleek"
                onClick={handleComplete}
                data-testid="lore-intro-skip-btn"
                aria-label="Pular introdução"
                className="!min-h-[40px] !px-3 !text-xs sm:!text-sm shrink-0"
                icon={<X className="w-4 h-4" />}
              >
                Pular
              </GameButton>
            </div>
          }
        >
          <div className="flex flex-col gap-5">
            {/* Animated Stage Viewport */}
            <div
              className="relative min-h-[240px] sm:min-h-[270px] rounded-[16px] border-[3px] border-[var(--ink)] bg-[var(--bg-deep)] overflow-hidden flex flex-col items-center justify-center p-5 text-center"
              style={{ boxShadow: 'inset 0 4px 18px rgba(0,0,0,0.45)' }}
            >
              <AnimatePresence mode="wait">
                {sceneIndex === 0 && (
                  <motion.div
                    key="scene-farol"
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.04 }}
                    transition={{ duration: 0.45 }}
                    className="flex flex-col items-center justify-center gap-4"
                  >
                    <div className="relative flex items-center justify-center">
                      <motion.div
                        animate={{
                          scale: [1, 1.18, 1],
                          opacity: [0.45, 0.85, 0.45],
                        }}
                        transition={{
                          duration: 2.4,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        className="absolute w-36 h-36 rounded-full bg-[var(--primary)]/35 blur-xl pointer-events-none"
                      />
                      <motion.div
                        animate={{ y: [0, -6, 0] }}
                        transition={{
                          duration: 2.8,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        className="relative z-10 flex flex-col items-center"
                      >
                        {/* Beacon Tower Emblem */}
                        <div
                          className="w-20 h-20 rounded-full border-[3px] border-[var(--ink)] bg-gradient-to-b from-[#fde047] via-[#f59e0b] to-[#d97706] flex items-center justify-center"
                          style={{ boxShadow: '0 0 24px rgba(250, 204, 21, 0.65)' }}
                        >
                          <Sparkles className="w-10 h-10 text-[#18181b]" />
                        </div>
                        {/* Floating Sky Island Base */}
                        <div className="mt-2 w-32 h-5 rounded-full border-[3px] border-[var(--ink)] bg-[var(--success)]" />
                        <div className="w-20 h-3 -mt-1 rounded-b-full border-x-[3px] border-b-[3px] border-[var(--ink)] bg-[#92400e]" />
                      </motion.div>
                    </div>
                  </motion.div>
                )}

                {sceneIndex === 1 && (
                  <motion.div
                    key="scene-emboscada"
                    initial={{ opacity: 0, x: 40 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -40 }}
                    transition={{ duration: 0.4 }}
                    className="flex items-center justify-center gap-5 sm:gap-8"
                  >
                    <motion.div
                      initial={{ x: -35, opacity: 0 }}
                      animate={{ x: [0, 6, 0], opacity: 1 }}
                      transition={{
                        x: { duration: 1.4, repeat: Infinity, ease: 'easeInOut' },
                        opacity: { duration: 0.35 },
                      }}
                      className="flex flex-col items-center gap-1.5"
                    >
                      <div className="rounded-2xl border-[3px] border-[var(--ink)] bg-[var(--panel-dark)] p-2 shadow-[0_4px_0_var(--ink)]">
                        <CreatureImage
                          characterId="lajota-cap"
                          name={lajota?.name ?? 'Lajota'}
                          tipo="arte"
                          size={88}
                          fallbackColor="#94a3b8"
                        />
                      </div>
                      <Badge tone="dark">{lajota?.name ?? 'Lajota'}</Badge>
                    </motion.div>

                    <motion.div
                      initial={{ x: 35, opacity: 0 }}
                      animate={{ x: [0, -6, 0], opacity: 1 }}
                      transition={{
                        x: { duration: 1.6, repeat: Infinity, ease: 'easeInOut' },
                        opacity: { duration: 0.45 },
                      }}
                      className="flex flex-col items-center gap-1.5"
                    >
                      <div className="rounded-2xl border-[3px] border-[var(--ink)] bg-[var(--panel-dark)] p-2 shadow-[0_4px_0_var(--ink)]">
                        <CreatureImage
                          characterId="bordao"
                          name="Bordão"
                          tipo="arte"
                          size={104}
                          fallbackColor="#16a34a"
                        />
                      </div>
                      <Badge tone="danger">Bordão · Chefe</Badge>
                    </motion.div>
                  </motion.div>
                )}

                {sceneIndex === 2 && (
                  <motion.div
                    key="scene-chamado"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.4 }}
                    className="flex items-end justify-center gap-3 sm:gap-6"
                  >
                    {[
                      {
                        id: 'cipoalho',
                        name: cipoalho?.name ?? 'Cipoalho',
                        color: '#22c55e',
                        delay: 0,
                        tone: 'success' as const,
                      },
                      {
                        id: 'lamparim',
                        name: lamparim?.name ?? 'Lamparim',
                        color: '#f97316',
                        delay: 0.14,
                        tone: 'primary' as const,
                      },
                      {
                        id: 'marulhinho',
                        name: marulhinho?.name ?? 'Marulhinho',
                        color: '#38bdf8',
                        delay: 0.28,
                        tone: 'secondary' as const,
                      },
                    ].map((guardian) => (
                      <motion.div
                        key={guardian.id}
                        initial={{ y: 28, opacity: 0, scale: 0.88 }}
                        animate={{ y: [0, -8, 0], opacity: 1, scale: 1 }}
                        transition={{
                          y: {
                            duration: 1.8,
                            repeat: Infinity,
                            ease: 'easeInOut',
                            delay: guardian.delay,
                          },
                          opacity: { duration: 0.35, delay: guardian.delay },
                          scale: { duration: 0.35, delay: guardian.delay },
                        }}
                        className="flex flex-col items-center gap-1.5"
                      >
                        <div
                          className="rounded-2xl border-[3px] border-[var(--ink)] bg-[var(--panel-dark)] p-2"
                          style={{
                            boxShadow: `0 0 18px ${guardian.color}55, 0 4px 0 var(--ink)`,
                          }}
                        >
                          <CreatureImage
                            characterId={guardian.id}
                            name={guardian.name}
                            tipo="arte"
                            size={82}
                            fallbackColor={guardian.color}
                          />
                        </div>
                        <Badge tone={guardian.tone}>{guardian.name}</Badge>
                      </motion.div>
                    ))}
                  </motion.div>
                )}

                {sceneIndex === 3 && (
                  <motion.div
                    key="scene-defenda"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4 }}
                    className="flex flex-col items-center gap-4"
                  >
                    <div className="flex items-center justify-center gap-3">
                      <motion.div
                        animate={{ y: [0, -5, 0] }}
                        transition={{ duration: 1.6, repeat: Infinity }}
                      >
                        <CreatureImage
                          characterId="cipoalho"
                          name={cipoalho?.name ?? 'Cipoalho'}
                          tipo="arte"
                          size={72}
                        />
                      </motion.div>
                      <motion.div
                        animate={{ y: [0, -7, 0] }}
                        transition={{ duration: 1.6, repeat: Infinity, delay: 0.2 }}
                      >
                        <CreatureImage
                          characterId="lamparim"
                          name={lamparim?.name ?? 'Lamparim'}
                          tipo="arte"
                          size={84}
                        />
                      </motion.div>
                      <motion.div
                        animate={{ y: [0, -5, 0] }}
                        transition={{ duration: 1.6, repeat: Infinity, delay: 0.4 }}
                      >
                        <CreatureImage
                          characterId="marulhinho"
                          name={marulhinho?.name ?? 'Marulhinho'}
                          tipo="arte"
                          size={72}
                        />
                      </motion.div>
                    </div>
                    <Badge tone="primary">Altaluz conta com você</Badge>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Scene Narrative Text */}
            <div className="space-y-2 text-center px-1">
              <div className="flex items-center justify-center">
                <Badge tone={scene.badgeTone}>{scene.badge}</Badge>
              </div>
              <StrokeText as="h2" className="text-2xl sm:text-3xl">
                {scene.title}
              </StrokeText>
              <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--primary)]">
                {scene.subtitle}
              </p>
              <p className="text-sm sm:text-base text-[var(--text-muted)] max-w-xl mx-auto leading-relaxed">
                {scene.description}
              </p>
            </div>

            {/* Progress Dots & Navigation Controls */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t-2 border-[var(--ink)]/40">
              <div
                className="flex items-center gap-2"
                role="tablist"
                aria-label="Cenas da introdução"
              >
                {CUTSCENE_SCENES.map((item, idx) => {
                  const active = idx === sceneIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Cena ${idx + 1}: ${item.title}`}
                      onClick={() => setSceneIndex(idx)}
                      className={`h-3 rounded-full border-2 border-[var(--ink)] transition-all cursor-pointer ${
                        active
                          ? 'w-8 bg-[var(--primary)]'
                          : 'w-3 bg-[var(--panel-dark)] hover:bg-[var(--bg-mid)]'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                {!isLastScene ? (
                  <GameButton
                    variant="primary"
                    size="md"
                    styleVariant="chunky"
                    onClick={() =>
                      setSceneIndex((prev) =>
                        Math.min(prev + 1, CUTSCENE_SCENES.length - 1),
                      )
                    }
                    data-testid="lore-intro-next-btn"
                    className="w-full sm:w-auto"
                    icon={<ChevronRight className="w-5 h-5" />}
                  >
                    Próximo
                  </GameButton>
                ) : (
                  <GameButton
                    variant="success"
                    size="lg"
                    styleVariant="chunky"
                    onClick={handleComplete}
                    data-testid="lore-intro-start-btn"
                    className="w-full sm:w-auto"
                    icon={<Sparkles className="w-5 h-5" />}
                  >
                    Começar Jornada
                  </GameButton>
                )}
              </div>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
};
