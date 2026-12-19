import React from 'react';
import {
  Badge,
  BarFill,
  GameButton,
  Panel,
  ResourcePill,
  StrokeText,
} from './kit';
import {
  FieldCoinIcon,
  FieldHeartIcon,
  FieldPlayCrestIcon,
  FieldStarIcon,
} from './icons/FieldNotebookIcons';

export const KitShowcasePage: React.FC = () => (
  <div
    className="min-h-screen w-full p-5 sm:p-8 font-kit-body text-[var(--text)]"
    style={{
      background:
        'radial-gradient(circle at 50% 0%, var(--bg-mid) 0%, var(--bg-deep) 75%)',
    }}
  >
    <div className="max-w-5xl mx-auto space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge tone="secondary">FASE 1 · UI KIT SHOWCASE</Badge>
          <StrokeText as="h1" className="text-4xl sm:text-5xl mt-2 block" strokeWidth={3}>
            Bibitopia TD
          </StrokeText>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Tipografia Lilita One + Atkinson Hyperlegible, tokens sólidos e 2 variações de botão.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <ResourcePill
            icon={<FieldHeartIcon className="w-4 h-4 text-[var(--ink)]" />}
            value={20}
            label="Vidas"
            accentColor="var(--danger)"
          />
          <ResourcePill
            icon={<FieldCoinIcon className="w-5 h-5" />}
            value={175}
            label="Ouro"
            accentColor="var(--primary)"
          />
          <ResourcePill
            icon={<FieldStarIcon className="w-4 h-4 text-[var(--ink)]" />}
            value="1/4"
            label="Onda"
            accentColor="var(--secondary)"
          />
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Panel title="Variação A — Raio Maior + Brilho Forte" headerColor="var(--bg-mid)">
          <p className="text-sm text-[var(--text-muted)] mb-4">
            Cantos de 18px e brilho superior marcado (pegada mais arcade/Brawl Stars).
          </p>
          <div className="flex flex-wrap gap-3">
            <GameButton
              variant="primary"
              size="xl"
              styleVariant="chunky"
              icon={<FieldPlayCrestIcon className="w-6 h-6" />}
            >
              JOGAR
            </GameButton>
            <GameButton variant="secondary" size="lg" styleVariant="chunky">
              ELENCO
            </GameButton>
            <GameButton variant="success" size="md" styleVariant="chunky">
              CONFIRMAR
            </GameButton>
            <GameButton variant="danger" size="md" styleVariant="chunky">
              CANCELAR
            </GameButton>
          </div>
        </Panel>

        <Panel title="Variação B — Raio Compacto + Brilho Suave" headerColor="var(--panel-dark)">
          <p className="text-sm text-[var(--text-muted)] mb-4">
            Cantos de 12px e brilho sutil (pegada mais tática/Bloons TD 6).
          </p>
          <div className="flex flex-wrap gap-3">
            <GameButton
              variant="primary"
              size="xl"
              styleVariant="sleek"
              icon={<FieldPlayCrestIcon className="w-6 h-6" />}
            >
              JOGAR
            </GameButton>
            <GameButton variant="secondary" size="lg" styleVariant="sleek">
              ELENCO
            </GameButton>
            <GameButton variant="success" size="md" styleVariant="sleek">
              CONFIRMAR
            </GameButton>
            <GameButton variant="danger" size="md" styleVariant="sleek">
              CANCELAR
            </GameButton>
          </div>
        </Panel>
      </div>

      <Panel title="Barras de Vida, Progresso e Selos">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge tone="primary">3★ ÁPICE</Badge>
            <Badge tone="secondary">ALIADO</Badge>
            <Badge tone="success">NOVO</Badge>
            <Badge tone="danger">CHEFE</Badge>
            <Badge tone="dark">FASE 01</Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <BarFill value={169} max={169} tone="ally" label="Cipoalho · 169 / 169" />
            <BarFill value={420} max={700} tone="enemy" label="Bordão · 420 / 700" />
          </div>
        </div>
      </Panel>
    </div>
  </div>
);
