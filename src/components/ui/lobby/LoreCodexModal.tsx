import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  CHAPTER_META,
  CHARACTER_ROSTER,
  FACTION_META,
} from '../../../game/constants';
import { CreatureImage } from '../../../game/creatureArt';
import { getUnitCategory } from '../../../game/rules';
import type { CharacterDef, EnemyKind, FactionGroup } from '../../../types/game';
import {
  FieldBeaconOathIcon,
  FieldCaptureSealIcon,
  FieldCentelhaIcon,
  FieldCodexTomeIcon,
  FieldCompassCrestIcon,
  FieldFactionSwordsIcon,
  FieldHeartIcon,
  FieldShieldIcon,
  FieldStarIcon,
} from '../icons/FieldNotebookIcons';

type CodexTab = 'cronica' | 'guardioes' | 'pets' | 'biomas';

const GUARDIAN_LORE: Record<string, string> = {
  cipoalho:
    'Nascido das raízes antigas do Vale Clássico, Cipoalho entrelaça cipós vivos sob a trilha para deter invasores antes que alcancem o Farol.',
  lamparim:
    'Guardião da chama serena que guia viajantes perdidos. Quando a trilha escurece, seu clarão de brasa incendeia grupos inteiros.',
  conchelo:
    'Forjado na confluência dos rios de Altaluz, carrega o peso das marés em sua concha blindada e esmaga carapaças pesadas.',
  zunzal:
    'Eco vivo dos tambores de vento. Seu pulso elétrico atravessa formações inteiras e acelera o ritmo de toda a linha de defesa.',
  bumbatu:
    'Vigia paciente das clareiras altas. Cada disparo preciso de sua flauta de seiva marca o ponto fraco das criaturas sombrias.',
  birutim:
    'Espírito brincalhão das brisas de Altaluz. Canaliza correntes prismáticas que fortalecem o alcance e a cadência dos aliados próximos.',
  brotim:
    'Broto jovem da linhagem de Cipoalho; aprende rápido na linha de frente e transforma sementes em barreiras de espinhos.',
  fagulha:
    'Centelha inquieta nascida das brasas de Lamparim. Dispara rajadas rápidas que mantêm a pressão constante na rota.',
  raizena:
    'Anciã das matas profundas que ancora os guardiões com seiva revitalizante e raízes de longo alcance.',
  lunalito:
    'Elemental ancestral da lua de Altaluz. Sua gravidade cósmica atrai e comprime enxames inteiros em um único ponto.',
  dobrim:
    'Herói errante do Laço Dourado. Resgata aliados em perigo da beira do colapso e os reposiciona com agilidade lendária.',
  pactario:
    'Escriba dos antigos pactos do Farol. Propõe contratos táticos em plena batalha, transformando risco calculado em ouro.',
  cofrelo:
    'Guardião mercante dos cofres selados de Altaluz. Converte disciplina defensiva em dividendos constantes para a expedição.',
  potira:
    'Arqueira das copas altas cuja flecha solar atravessa múltiplos biomas, punindo alvos prioritários a longa distância.',
  melirio:
    'Apicultor místico dos campos dourados. Suas colmeias tecem escudos de cera e néctar que sustentam a equipe.',
  marulhinho:
    'Mestre das marés baixas que encharca os invasores, preparando o terreno para combinações elementais devastadoras.',
  alquimista:
    'Estudioso das essências de Altaluz. Mistura frascos reativos que alternam entre corrosão, gelo e controle de área.',
  penumbrim:
    'Vigilante silencioso das bordas do crepúsculo. Marca alvos prioritários nas sombras para golpes críticos letais.',
  bruce:
    'Gato sombra ágil que escolheu acompanhar os guardiões. Seu Olhar Noturno detecta brechas na armadura inimiga a cada terceiro golpe.',
  kiba:
    'Cão sentinela leal de Altaluz. Seu Faro de Guarda inspira os aliados próximos, aumentando dano e cadência com latidos sísmicos.',
};

const BIOME_CHRONICLES: Record<
  number,
  { climate: string; lore: string }
> = {
  1: {
    climate: 'Brisa Serena · Sol & Chuva Leve',
    lore: 'O berço do Farol de Altaluz. Suas pontes de madeira e pedra ligam as primeiras vilas ao coração do vale, onde jovens guardiões fazem seu juramento.',
  },
  2: {
    climate: 'Geada Alpina · Neve Constante',
    lore: 'Desfiladeiros gelados que protegem as nascentes cristalinas. A neve reduz o avanço de chamas descuidadas, exigindo posicionamento frio e preciso.',
  },
  3: {
    climate: 'Dossel Úmido · Névoa & Chuva',
    lore: 'Florestas que respiram magia antiga. Sob a névoa espessa, raízes e espíritos elementais amplificam ecos místicos ao longo das clareiras.',
  },
  4: {
    climate: 'Cânion Árido · Tempestade de Areia',
    lore: 'Ruínas de pedra esculpidas por ventos dourados. Aqui surgem as formações blindadas mais resistentes, testando cada sinergia da equipe.',
  },
  5: {
    climate: 'Crepúsculo Lendário · Clima Extremo',
    lore: 'Da necrópole antiga à cidadela final: a fronteira onde a Sombra tenta apagar o último Farol. Apenas equipes em plena sintonia prevalecem.',
  },
};

const ENEMY_CODEX: Array<{
  kind: EnemyKind;
  characterId: string;
  name: string;
  color: string;
  role: string;
  lore: string;
}> = [
  {
    kind: 'scout',
    characterId: 'tiquim-cap',
    name: 'Tiquim',
    color: '#a855f7',
    role: 'Batedor Veloz',
    lore: 'Pequeno e agitado, corre em bandos para testar brechas nas defesas.',
  },
  {
    kind: 'wisp',
    characterId: 'assovio-cap',
    name: 'Assovio',
    color: '#6366f1',
    role: 'Atirador Etéreo',
    lore: 'Dispara ecos sombrios à distância contra guardiões expostos.',
  },
  {
    kind: 'armored',
    characterId: 'lajota-cap',
    name: 'Lajota',
    color: '#94a3b8',
    role: 'Blindado Pesado',
    lore: 'Carapaça de rocha compacta; exige Caçadores de Pesados ou controle.',
  },
  {
    kind: 'healer',
    characterId: 'sussurio',
    name: 'Sussúrio',
    color: '#10b981',
    role: 'Restaurador',
    lore: 'Emite pulsos regenerativos que curam aliados próximos na trilha.',
  },
  {
    kind: 'splitter',
    characterId: 'cascalho',
    name: 'Cascalho',
    color: '#b45309',
    role: 'Fragmentador',
    lore: 'Ao ruir, divide-se em Estilhaços velozes que pressionam a retaguarda.',
  },
  {
    kind: 'boss',
    characterId: 'bordao',
    name: 'Bordão',
    color: '#16a34a',
    role: 'Chefe de Rota',
    lore: 'Colosso ancestral capaz de abalar o terreno inteiro e drenar 4 vidas do Farol.',
  },
];

const FACTION_LORE: Record<FactionGroup, string> = {
  Combate: 'Especialistas em impacto direto, pressão ofensiva e quebra de linha.',
  Místico: 'Canalizadores de energia especial, recarga acelerada e magia de área.',
  Fera: 'Criaturas ágeis dos vales e florestas que ampliam cadência e alcance.',
  Aço: 'Defensores estruturados de precisão cirúrgica e longo alcance.',
};

function getGuardianLoreText(def: CharacterDef): string {
  return (
    GUARDIAN_LORE[def.id] ??
    `${def.name}, ${def.subtitle}. Atua como ${def.unitClass.toLowerCase()} da facção ${def.faction}, protegendo as rotas de Altaluz com ${def.specialAttackName}.`
  );
}

interface LoreCodexContentProps {
  compactHeader?: boolean;
}

export const LoreCodexContent: React.FC<LoreCodexContentProps> = ({
  compactHeader = false,
}) => {
  const [activeTab, setActiveTab] = useState<CodexTab>('cronica');

  const guardians = useMemo(
    () =>
      CHARACTER_ROSTER.filter((def) => {
        const cat = getUnitCategory(def);
        return cat !== 'Pets' && !def.id.endsWith('-cap');
      }),
    [],
  );

  const pets = useMemo(
    () => CHARACTER_ROSTER.filter((def) => getUnitCategory(def) === 'Pets'),
    [],
  );

  const tabs: Array<{ id: CodexTab; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'cronica', label: 'A Crônica', Icon: FieldCodexTomeIcon },
    { id: 'guardioes', label: 'Guardiões', Icon: FieldShieldIcon },
    { id: 'pets', label: 'Pets', Icon: FieldHeartIcon },
    { id: 'biomas', label: 'Biomas & Inimigos', Icon: FieldCompassCrestIcon },
  ];

  return (
    <div className="flex flex-col gap-4">
      {!compactHeader && (
        <div className="rounded-2xl bg-[#30204E] text-[#F6F4EF] border-2 border-[#30204E] shadow-[0_4px_0_#201336] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="font-mono text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#E8A317]">
              ARQUIVOS DO FAROL · BIBITOPIA TD
            </span>
            <h3 className="btd-title-stroke-sm font-display text-xl sm:text-2xl text-[#F6F4EF]">
              Crônicas de Altaluz
            </h3>
            <p className="text-xs sm:text-sm text-[#D8CEF0] max-w-2xl">
              Registros de campo sobre o Farol, os Guardiões, os Pets companheiros e os cinco biomas que cercam Bibitopia.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
            <span className="px-3 py-1.5 rounded-xl bg-[#5B3A92] border border-[#B9A5E8]/45 font-mono text-xs font-bold text-[#F6F4EF]">
              {guardians.length} Guardiões · {pets.length} Pets · 5 Biomas
            </span>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <nav
        aria-label="Seções das Crônicas de Altaluz"
        className="flex flex-wrap gap-2"
        role="tablist"
      >
        {tabs.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(id)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl font-display font-bold text-xs sm:text-sm flex items-center gap-2 cursor-pointer ${
                isActive ? 'btd-btn-purple' : 'btd-btn-cream'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#E8A317]' : 'text-[#5B3A92]'}`} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Tab 1: A Crônica */}
      {activeTab === 'cronica' && (
        <div className="space-y-4">
          <article className="rounded-2xl bg-[#FFFFFF] border-2 border-[#30204E] shadow-[0_4px_0_#30204E] p-4 sm:p-6 space-y-3">
            <div className="flex items-center gap-2 text-[#5B3A92] font-mono text-xs font-bold uppercase tracking-wider">
              <FieldBeaconOathIcon className="w-5 h-5 shrink-0" />
              <span>O Juramento do Farol</span>
            </div>
            <h4 className="font-display text-lg sm:text-xl font-extrabold text-[#30204E]">
              A Luz que Mantém os Vales Unidos
            </h4>
            <p className="text-sm leading-relaxed text-[#3D3154]">
              Em <strong>Altaluz</strong>, cada vale, bosque e cume nevado é conectado por rotas antigas iluminadas pelo <strong>Farol de Bibitopia</strong>. Enquanto sua chama dourada brilha, as criaturas da terra vivem em equilíbrio e as estações seguem seu curso natural.
            </p>
            <p className="text-sm leading-relaxed text-[#3D3154]">
              Quando ondas de invasores sombrios emergem das fronteiras — lideradas por colossos como <strong>Bordão</strong> — os <strong>Guardiões de Altaluz</strong> respondem ao chamado. Com <strong>Centelhas</strong> despertam formas evoluídas, com <strong>Selos de Captura</strong> convertem adversários enfraquecidos em aliados e, ao lado de seus <strong>Pets</strong> fiéis, defendem cada curva da trilha.
            </p>
          </article>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl bg-[#F3E9D2] border-2 border-[#30204E] shadow-[0_3px_0_#30204E] p-4 space-y-1.5">
              <div className="flex items-center gap-2 font-display font-bold text-sm text-[#30204E]">
                <FieldCentelhaIcon className="w-4 h-4 text-[#E8A317]" />
                <span>Centelhas Eternas</span>
              </div>
              <p className="text-xs leading-relaxed text-[#4E4266]">
                Fragmentos de luz obtidos ao vencer fases pela primeira vez. No Acampamento, desbloqueiam formas alternativas e poderes ancestrais.
              </p>
            </div>

            <div className="rounded-2xl bg-[#F3E9D2] border-2 border-[#30204E] shadow-[0_3px_0_#30204E] p-4 space-y-1.5">
              <div className="flex items-center gap-2 font-display font-bold text-sm text-[#30204E]">
                <FieldCaptureSealIcon className="w-4 h-4 text-[#5B3A92]" />
                <span>Selos de Recrutamento</span>
              </div>
              <p className="text-xs leading-relaxed text-[#4E4266]">
                Quando um inimigo comum cai abaixo de 25% de vida, um Selo de Captura pode purificá-lo e trazê-lo para o seu elenco ou fortalecer cópias.
              </p>
            </div>

            <div className="rounded-2xl bg-[#F3E9D2] border-2 border-[#30204E] shadow-[0_3px_0_#30204E] p-4 space-y-1.5">
              <div className="flex items-center gap-2 font-display font-bold text-sm text-[#30204E]">
                <FieldStarIcon className="w-4 h-4 text-[#E8A317]" />
                <span>Ascensão 3★</span>
              </div>
              <p className="text-xs leading-relaxed text-[#4E4266]">
                Experiência em combate e ouro tático elevam guardiões até 3 estrelas, ampliando alcance, dano e desbloqueando evoluções de poder na partida.
              </p>
            </div>
          </div>

          {/* 4 Facções */}
          <div className="rounded-2xl bg-[#FFFFFF] border-2 border-[#30204E] shadow-[0_4px_0_#30204E] p-4 sm:p-5 space-y-3">
            <h4 className="font-display font-extrabold text-base text-[#30204E] flex items-center gap-2">
              <FieldFactionSwordsIcon className="w-5 h-5 shrink-0" />
              <span>As Quatro Facções de Altaluz</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(Object.keys(FACTION_META) as FactionGroup[]).map((faction) => {
                const meta = FACTION_META[faction];
                return (
                  <div
                    key={faction}
                    className="rounded-xl bg-[#F6F4EF] border border-[#30204E]/25 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-extrabold text-sm text-[#30204E] flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-[#30204E]"
                          style={{ backgroundColor: meta.color }}
                        />
                        {faction}
                      </span>
                      <span className="font-mono text-[10px] font-bold text-[#5B3A92]">
                        {meta.tier2Desc} · {meta.tier3Desc}
                      </span>
                    </div>
                    <p className="text-xs text-[#4E4266]">
                      {FACTION_LORE[faction]}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Guardiões */}
      {activeTab === 'guardioes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {guardians.map((def) => {
            const cat = getUnitCategory(def);
            return (
              <div
                key={def.id}
                className="rounded-2xl bg-[#FFFFFF] border-2 border-[#30204E] shadow-[0_4px_0_#30204E] p-3.5 sm:p-4 flex gap-3 items-start"
              >
                <div className="w-14 h-14 rounded-xl bg-[#F3E9D2] border-2 border-[#30204E] flex items-center justify-center shrink-0 overflow-hidden">
                  <CreatureImage
                    characterId={def.id}
                    name={def.name}
                    tipo="icone"
                    size={48}
                    fallbackColor={def.primaryColor}
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <h4 className="font-display font-extrabold text-base text-[#30204E] leading-tight">
                        {def.name}
                      </h4>
                      <span className="text-[11px] font-semibold text-[#5E5370]">
                        {def.subtitle}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#30204E] text-[#F6F4EF]">
                        {cat}
                      </span>
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F3E9D2] text-[#30204E] border border-[#30204E]/30">
                        {def.elementLabel} · {def.faction}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-[#3D3154]">
                    {getGuardianLoreText(def)}
                  </p>
                  <div className="pt-1 border-t border-[#30204E]/10 text-[11px] text-[#5B3A92] font-semibold">
                    Especial: <span className="text-[#30204E]">{def.specialAttackName}</span> — {def.specialDescription}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 3: Pets */}
      {activeTab === 'pets' && (
        <div className="space-y-3">
          <div className="rounded-2xl bg-[#30204E] text-[#F6F4EF] border-2 border-[#30204E] p-4 flex items-start gap-3">
            <FieldHeartIcon className="w-5 h-5 text-[#E8A317] shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-[#D8CEF0] leading-relaxed">
              <strong className="text-[#F6F4EF]">Companheiros Exclusivos:</strong> Cada expedição permite equipar <strong className="text-[#E8A317]">1 Pet</strong> em seu espaço próprio, separado do time normal e dos especiais. Eles acompanham os guardiões com traços passivos únicos.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pets.map((pet) => (
              <div
                key={pet.id}
                className="rounded-2xl bg-[#FFFFFF] border-2 border-[#30204E] shadow-[0_4px_0_#30204E] p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-2xl bg-[#F3E9D2] border-2 border-[#30204E] flex items-center justify-center shrink-0 overflow-hidden">
                    <CreatureImage
                      characterId={pet.id}
                      name={pet.name}
                      tipo="icone"
                      size={54}
                      fallbackColor={pet.primaryColor}
                    />
                  </div>
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#E8A317] text-[#30204E] border border-[#30204E]">
                      PET COMPANHEIRO
                    </span>
                    <h4 className="font-display font-extrabold text-xl text-[#30204E] mt-1">
                      {pet.name}
                    </h4>
                    <div className="text-xs font-semibold text-[#5E5370]">
                      {pet.subtitle} · {pet.unitClass} · {pet.elementLabel}
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm leading-relaxed text-[#3D3154]">
                  {getGuardianLoreText(pet)}
                </p>

                {pet.passiveTrait && (
                  <div className="rounded-xl bg-[#F3E9D2] border border-[#30204E]/25 p-3 space-y-1">
                    <div className="font-display font-bold text-xs text-[#5B3A92]">
                      Traço Passivo: {pet.passiveTrait.name}
                    </div>
                    <p className="text-xs text-[#30204E]">
                      {pet.passiveTrait.description}
                    </p>
                  </div>
                )}

                <div className="rounded-xl bg-[#F6F4EF] border border-[#30204E]/20 p-3 space-y-1">
                  <div className="font-display font-bold text-xs text-[#30204E]">
                    Especial: {pet.specialAttackName}
                  </div>
                  <p className="text-xs text-[#4E4266]">
                    {pet.specialDescription}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Biomas & Inimigos */}
      {activeTab === 'biomas' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {CHAPTER_META.map((chap) => {
              const info = BIOME_CHRONICLES[chap.actNumber];
              return (
                <div
                  key={chap.actNumber}
                  className="rounded-2xl bg-[#FFFFFF] border-2 border-[#30204E] shadow-[0_4px_0_#30204E] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#5B3A92] text-[#F6F4EF]">
                      CAPÍTULO 0{chap.actNumber}
                    </span>
                    <span className="font-mono text-[10px] font-bold text-[#5E5370]">
                      10 FASES
                    </span>
                  </div>
                  <h4 className="font-display font-extrabold text-base text-[#30204E]">
                    {chap.title.replace(/^Cap\.\s*\d+\s*·\s*/i, '')}
                  </h4>
                  <div className="font-mono text-[11px] font-semibold text-[#E8A317] bg-[#30204E] px-2.5 py-1 rounded-lg inline-block">
                    {info?.climate ?? chap.subtitle}
                  </div>
                  <p className="text-xs leading-relaxed text-[#3D3154]">
                    {info?.lore ?? chap.subtitle}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl bg-[#FFFFFF] border-2 border-[#30204E] shadow-[0_4px_0_#30204E] p-4 sm:p-5 space-y-3">
            <h4 className="font-display font-extrabold text-base text-[#30204E]">
              Bestiário da Trilha
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {ENEMY_CODEX.map((enemy) => (
                <div
                  key={enemy.kind}
                  className="rounded-xl bg-[#F6F4EF] border border-[#30204E]/25 p-3 flex items-start gap-2.5"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#30204E] flex items-center justify-center shrink-0">
                    <CreatureImage
                      characterId={enemy.characterId}
                      name={enemy.name}
                      tipo="icone"
                      size={32}
                      fallbackColor={enemy.color}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-display font-bold text-sm text-[#30204E]">
                        {enemy.name}
                      </span>
                      <span className="font-mono text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-[#30204E]/10 text-[#5B3A92]">
                        {enemy.role}
                      </span>
                    </div>
                    <p className="text-[11px] leading-snug text-[#4E4266] mt-0.5">
                      {enemy.lore}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface LoreCodexModalProps {
  open: boolean;
  onClose: () => void;
}

export const LoreCodexModal: React.FC<LoreCodexModalProps> = ({
  open,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="btd-backdrop-fade fixed inset-0 z-50 flex items-center justify-center btd-safe-modal bg-[#1A1830]/85 overflow-y-auto overscroll-contain custom-scroll select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Crônicas de Altaluz"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="btd-modal-bounce w-full max-w-4xl max-h-[92dvh] flex flex-col rounded-2xl sm:rounded-3xl border-[2.5px] border-[#30204E] shadow-[6px_10px_0_#201336] bg-[#F6F4EF] text-[#30204E] overflow-hidden">
        <header className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 bg-[#30204E] text-[#F6F4EF] border-b-2 border-[#30204E] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#5B3A92] border-2 border-[#E8A317] shadow-[0_3px_0_#201336] shrink-0">
              <FieldCodexTomeIcon className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <span className="font-mono text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#E8A317] block truncate">
                CÓDICE DE BIBITOPIA
              </span>
              <h2 className="btd-title-stroke-sm font-display text-lg sm:text-2xl text-[#F6F4EF] leading-tight truncate">
                Crônicas de Altaluz
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Crônicas de Altaluz"
            className="btd-btn-cream min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto overscroll-contain custom-scroll p-4 sm:p-6">
          <LoreCodexContent compactHeader />
        </div>
      </div>
    </div>
  );
};
