import React from 'react';

export interface FieldIconProps {
  className?: string;
}

const STROKE_PROPS = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

/** Selo de Vida / Farol (HUD) */
export const FieldHeartIcon: React.FC<FieldIconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 20.2C12 20.2 4.2 15.1 4.2 9.4C4.2 6.8 6.2 4.8 8.7 4.8C10.2 4.8 11.4 5.6 12 6.8C12.6 5.6 13.8 4.8 15.3 4.8C17.8 4.8 19.8 6.8 19.8 9.4C19.8 15.1 12 20.2 12 20.2Z"
      fill="currentColor"
      fillOpacity={0.22}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M12 8.8V14.4M9.4 11.4H14.6" {...STROKE_PROPS} />
  </svg>
);

/** Moeda de Ouro cunhada — ficha octogonal de latão (HUD, Contratos) */
export const FieldCoinIcon: React.FC<FieldIconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <polygon
      points="8,2 16,2 22,8 22,16 16,22 8,22 2,16 2,8"
      fill="#E8A317"
      stroke="#30204E"
      strokeWidth={2}
      strokeLinejoin="round"
    />
    <polygon points="9,5 15,5 19,9 15,11 9,11 5,9" fill="#F3E9D2" />
    <polygon points="12,8 16,12 12,16 8,12" fill="#30204E" />
  </svg>
);

/** Selo de Captura / Laço de Campo (HUD, Botão Capturar, Inimigo Capturável) */
export const FieldCaptureSealIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="7.5" {...STROKE_PROPS} />
    <circle cx="12" cy="12" r="2.2" fill="currentColor" />
    <path d="M12 2.5V6.5M12 17.5V21.5M2.5 12H6.5M17.5 12H21.5" {...STROKE_PROPS} />
  </svg>
);

/** Pergaminho de Contrato (Pactário / HUD) */
export const FieldContractIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M6.5 4.5H16.5C17.9 4.5 19 5.6 19 7V17.5C19 18.9 17.9 20 16.5 20H7.5C6.1 20 5 18.9 5 17.5V6C5 5.2 5.7 4.5 6.5 4.5Z"
      fill="currentColor"
      fillOpacity={0.14}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M8.5 9H15.5M8.5 12.5H13.5" {...STROKE_PROPS} />
    <circle cx="15" cy="16" r="1.6" fill="currentColor" />
  </svg>
);

/** Emblema de Sinergia de Facção (HUD) */
export const FieldSynergyIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="9.2" cy="12" r="4.8" {...STROKE_PROPS} />
    <circle cx="14.8" cy="12" r="4.8" {...STROKE_PROPS} />
    <circle cx="12" cy="12" r="1.4" fill="currentColor" />
  </svg>
);

/** Alerta de Campo / Telegrafia (HUD e Chefe) */
export const FieldAlertIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 4L20.5 19H3.5L12 4Z"
      fill="currentColor"
      fillOpacity={0.18}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
    />
    <path d="M12 9.5V13.8" {...STROKE_PROPS} />
    <circle cx="12" cy="16.6" r="1" fill="currentColor" />
  </svg>
);

/** Estado de Combate: Atordoado / Paralisado */
export const FieldStunIcon: React.FC<FieldIconProps> = ({
  className = 'w-3.5 h-3.5',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M13.5 3.5L6.5 13H12L10.5 20.5L17.5 11H12L13.5 3.5Z"
      fill="currentColor"
      fillOpacity={0.28}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
    />
  </svg>
);

/** Estado de Combate: Canalização de Cura (Sussúrio) */
export const FieldHealCrossIcon: React.FC<FieldIconProps> = ({
  className = 'w-3.5 h-3.5',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect
      x="4"
      y="4"
      width="16"
      height="16"
      rx="4"
      fill="currentColor"
      fillOpacity={0.2}
      stroke="currentColor"
      strokeWidth={2}
    />
    <path d="M12 8V16M8 12H16" {...STROKE_PROPS} />
  </svg>
);

/** Estado de Combate: Armadura Rompida */
export const FieldArmorBreakIcon: React.FC<FieldIconProps> = ({
  className = 'w-3.5 h-3.5',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 3.8L18.5 6.5V11.8C18.5 16 15.7 19.2 12 20.5C8.3 19.2 5.5 16 5.5 11.8V6.5L12 3.8Z"
      fill="currentColor"
      fillOpacity={0.18}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
    />
    <path d="M12 7.5L10.2 12H13.6L11.8 16.5" {...STROKE_PROPS} />
  </svg>
);

/** Estado de Combate: Provocado / Atraído (Lunálito) */
export const FieldTauntEyeIcon: React.FC<FieldIconProps> = ({
  className = 'w-3.5 h-3.5',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M3.5 12C5.7 8 8.6 6.2 12 6.2C15.4 6.2 18.3 8 20.5 12C18.3 16 15.4 17.8 12 17.8C8.6 17.8 5.7 16 3.5 12Z"
      fill="currentColor"
      fillOpacity={0.16}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
    />
    <circle cx="12" cy="12" r="2.4" fill="currentColor" />
  </svg>
);

/** Estado de Combate: Foco Prisma (Quartzico) */
export const FieldFocusLensIcon: React.FC<FieldIconProps> = ({
  className = 'w-3.5 h-3.5',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 3.5L19.5 12L12 20.5L4.5 12L12 3.5Z"
      fill="currentColor"
      fillOpacity={0.2}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
    />
    <circle cx="12" cy="12" r="2.2" fill="currentColor" />
  </svg>
);

/** Escudo Lunar / Defesa de Guardião (Inspetor) */
export const FieldShieldIcon: React.FC<FieldIconProps> = ({
  className = 'w-3.5 h-3.5',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 3.8L18.5 6.5V11.8C18.5 16 15.7 19.2 12 20.5C8.3 19.2 5.5 16 5.5 11.8V6.5L12 3.8Z"
      fill="currentColor"
      fillOpacity={0.22}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
    />
  </svg>
);

/** Poder Ativo: Chamado da Gravidade (Lunálito) */
export const FieldGravityPulseIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="8" {...STROKE_PROPS} strokeDasharray="3 3" />
    <circle cx="12" cy="12" r="4.2" {...STROKE_PROPS} />
    <circle cx="12" cy="12" r="1.6" fill="currentColor" />
  </svg>
);

/** Poder Ativo: Laço de Resgate (Dobrim) */
export const FieldRescueLassoIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <ellipse cx="12" cy="9" rx="6.5" ry="4" {...STROKE_PROPS} />
    <path d="M12 13V20.5M9.5 18L12 20.5L14.5 18" {...STROKE_PROPS} />
  </svg>
);

/** Divisa de Promoção de Estrela (Inspetor e Elenco) */
export const FieldPromoteIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle
      cx="12"
      cy="12"
      r="8.5"
      fill="currentColor"
      fillOpacity={0.14}
      stroke="currentColor"
      strokeWidth={2}
    />
    <path d="M8.5 13.5L12 9.5L15.5 13.5M12 10V16.5" {...STROKE_PROPS} />
  </svg>
);

/** Recolher unidade do tabuleiro de volta para o time (Inspetor) */
export const FieldRecallIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M9 7L4.5 11.5L9 16" {...STROKE_PROPS} />
    <path d="M5 11.5H15C17.5 11.5 19.5 13.5 19.5 16V18" {...STROKE_PROPS} />
  </svg>
);

/** Selo de Estrela de Nível (Tabuleiro, Dock, Elenco, Inspetor) */
export const FieldStarIcon: React.FC<FieldIconProps> = ({
  className = 'w-3 h-3',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 3.5L14.6 8.9L20.5 9.7L16.2 13.8L17.3 19.7L12 16.8L6.7 19.7L7.8 13.8L3.5 9.7L9.4 8.9L12 3.5Z"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
  </svg>
);

/** Anotação de Campo / Dica do Mentor (MentorOverlay) */
export const FieldNoteQuillIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M19.5 4.5C14.5 4.5 9.5 8 7.2 13.8L6 18L10.2 16.8C16 14.5 19.5 9.5 19.5 4.5Z"
      fill="currentColor"
      fillOpacity={0.2}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
    />
    <path d="M4.5 19.5L11.5 12.5" {...STROKE_PROPS} />
  </svg>
);

/** Marcador de Próxima Fase no Caderno de Rotas (StageSelectorModal) */
export const FieldStageBookmarkIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M7 4.5H17V19.5L12 16L7 19.5V4.5Z"
      fill="currentColor"
      fillOpacity={0.24}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
    />
  </svg>
);

/** Selo de Vitória / Farol Protegido (GameModals) */
export const FieldVictorySealIcon: React.FC<FieldIconProps> = ({
  className = 'w-5 h-5',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M12 4.5L15 19.5H9L12 4.5Z" fill="currentColor" fillOpacity={0.22} stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
    <circle cx="12" cy="6.5" r="2.2" fill="currentColor" />
    <path d="M7.5 19.5H16.5M5 7L7.5 8M19 7L16.5 8" {...STROKE_PROPS} />
  </svg>
);

/** Selo de Defesa Rompida (GameModals) */
export const FieldDefeatSealIcon: React.FC<FieldIconProps> = ({
  className = 'w-5 h-5',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 3.8L18.5 6.5V11.8C18.5 16 15.7 19.2 12 20.5C8.3 19.2 5.5 16 5.5 11.8V6.5L12 3.8Z"
      fill="currentColor"
      fillOpacity={0.18}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
    />
    <path d="M9.5 9.5L14.5 14.5M14.5 9.5L9.5 14.5" {...STROKE_PROPS} />
  </svg>
);

/** Cubo / Modelo 3D limpo (Estúdio .GLB, Card de Elenco) */
export const FieldStudioModelIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 3.8L19 7.8V16.2L12 20.2L5 16.2V7.8L12 3.8Z"
      fill="currentColor"
      fillOpacity={0.14}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
    />
    <path d="M5 7.8L12 11.8L19 7.8M12 11.8V20.2" {...STROKE_PROPS} />
  </svg>
);

/** Ícone de Centelhas Permanentes (Cristal facetado do Acampamento) */
export const FieldCentelhaIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 2.5L18.5 9.2L15.8 20.5H8.2L5.5 9.2L12 2.5Z"
      fill="#E8A317"
      stroke="#30204E"
      strokeWidth={2.2}
      strokeLinejoin="round"
    />
    <path
      d="M12 2.5L15.2 9.4L12 18.2L8.8 9.4L12 2.5Z"
      fill="#F3E9D2"
      fillOpacity={0.65}
    />
    <path d="M5.8 9.4H18.2" stroke="#30204E" strokeWidth={1.6} />
  </svg>
);

/** Brasão do Juramento do Farol (torre + chama dourada com contorno de tinta) */
export const FieldBeaconOathIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 2.2L15.2 6.8L13.5 9.5H10.5L8.8 6.8L12 2.2Z"
      fill="#E8A317"
      stroke="#30204E"
      strokeWidth={2.1}
      strokeLinejoin="round"
    />
    <path
      d="M8.5 9.5H15.5L17 21H7L8.5 9.5Z"
      fill="#5B3A92"
      stroke="#30204E"
      strokeWidth={2.1}
      strokeLinejoin="round"
    />
    <path d="M10.4 13.2H13.6L14.2 20.5H9.8L10.4 13.2Z" fill="#F3E9D2" fillOpacity={0.85} />
    <circle cx="12" cy="6.2" r="1.3" fill="#F3E9D2" />
  </svg>
);

/** Tomo / Crônicas de Altaluz */
export const FieldCodexTomeIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M5 4.5C5 3.4 5.9 2.5 7 2.5H19V19.5H7C5.9 19.5 5 20.4 5 21.5V4.5Z"
      fill="#5B3A92"
      stroke="#30204E"
      strokeWidth={2.1}
      strokeLinejoin="round"
    />
    <path
      d="M5 18.2C5 17.1 5.9 16.2 7 16.2H19V21.5H7C5.9 21.5 5 20.6 5 19.5V18.2Z"
      fill="#F3E9D2"
      stroke="#30204E"
      strokeWidth={2}
      strokeLinejoin="round"
    />
    <path d="M12 6L13.4 9.2L16.8 9.6L14.2 11.8L15 15L12 13.2L9 15L9.8 11.8L7.2 9.6L10.6 9.2L12 6Z" fill="#E8A317" stroke="#30204E" strokeWidth={1.3} strokeLinejoin="round" />
  </svg>
);

/** Pergaminho / Mapa de Fases */
export const FieldMapScrollIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M4 6.5L9.5 4L14.5 6.5L20 4V17.5L14.5 20L9.5 17.5L4 20V6.5Z"
      fill="#F3E9D2"
      stroke="#30204E"
      strokeWidth={2.1}
      strokeLinejoin="round"
    />
    <path d="M9.5 4V17.5M14.5 6.5V20" stroke="#5B3A92" strokeWidth={1.7} />
    <circle cx="12" cy="11.5" r="2.1" fill="#E8A317" stroke="#30204E" strokeWidth={1.5} />
  </svg>
);

/** Brasão de Elenco / Guardiões */
export const FieldRosterCrestIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 2.5L20 5.5V12C20 16.8 16.6 20.1 12 21.8C7.4 20.1 4 16.8 4 12V5.5L12 2.5Z"
      fill="#5B3A92"
      stroke="#30204E"
      strokeWidth={2.1}
      strokeLinejoin="round"
    />
    <circle cx="12" cy="9.2" r="2.6" fill="#F3E9D2" stroke="#30204E" strokeWidth={1.6} />
    <path
      d="M7.8 16.6C8.4 14.3 10 13.1 12 13.1C14 13.1 15.6 14.3 16.2 16.6"
      fill="#E8A317"
      stroke="#30204E"
      strokeWidth={1.6}
      strokeLinecap="round"
    />
  </svg>
);

/** Bússola de Campo */
export const FieldCompassCrestIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9" fill="#F3E9D2" stroke="#30204E" strokeWidth={2.2} />
    <path d="M15.8 8.2L13.6 13.6L8.2 15.8L10.4 10.4L15.8 8.2Z" fill="#E8A317" stroke="#30204E" strokeWidth={1.7} strokeLinejoin="round" />
    <circle cx="12" cy="12" r="1.3" fill="#30204E" />
  </svg>
);

/** Espadas Cruzadas das Facções */
export const FieldFactionSwordsIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M4.5 19.5L9.2 14.8M7 13L11 17" stroke="#30204E" strokeWidth={2.2} strokeLinecap="round" />
    <path d="M19.5 19.5L14.8 14.8M17 13L13 17" stroke="#30204E" strokeWidth={2.2} strokeLinecap="round" />
    <path d="M8.5 15.5L18.5 3.5L20.5 5.5L10.5 17.5Z" fill="#F3E9D2" stroke="#30204E" strokeWidth={1.9} strokeLinejoin="round" />
    <path d="M15.5 15.5L5.5 3.5L3.5 5.5L13.5 17.5Z" fill="#E8A317" stroke="#30204E" strokeWidth={1.9} strokeLinejoin="round" />
  </svg>
);

/** Engrenagem de Latão (Configurações) */
export const FieldSettingsGearIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M10.3 2.5H13.7L14.4 5.1C15.1 5.3 15.7 5.7 16.3 6.1L18.8 5.2L20.5 8.1L18.5 9.9C18.6 10.6 18.6 11.4 18.5 12.1L20.5 13.9L18.8 16.8L16.3 15.9C15.7 16.3 15.1 16.7 14.4 16.9L13.7 19.5H10.3L9.6 16.9C8.9 16.7 8.3 16.3 7.7 15.9L5.2 16.8L3.5 13.9L5.5 12.1C5.4 11.4 5.4 10.6 5.5 9.9L3.5 8.1L5.2 5.2L7.7 6.1C8.3 5.7 8.9 5.3 9.6 5.1L10.3 2.5Z"
      fill="#E8A317"
      stroke="#30204E"
      strokeWidth={2}
      strokeLinejoin="round"
    />
    <circle cx="12" cy="11" r="3.2" fill="#F3E9D2" stroke="#30204E" strokeWidth={1.9} />
  </svg>
);

/** Seta / Crista de Jogar */
export const FieldPlayCrestIcon: React.FC<FieldIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M6.5 4.2L19.5 12L6.5 19.8V4.2Z"
      fill="#FFFFFF"
      stroke="#120B2E"
      strokeWidth={2.2}
      strokeLinejoin="round"
    />
  </svg>
);


