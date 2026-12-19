import type { PowerEvolutionConfig } from '../../types/game';
import {
  CIPOALHO_CHARACTER_ID,
  CIPOALHO_V2_EVOLUTION,
  CIPOALHO_V2_EVOLUTION_ID,
} from './cipoalhoV2Config';
import {
  LAMPARIM_CHARACTER_ID,
  LAMPARIM_V2_EVOLUTION,
  LAMPARIM_V2_EVOLUTION_ID,
  LAMPARIM_V2_UNLOCK_COST,
} from './lamparimV2Config';

export type CampFormLevel = 1 | 2 | 3;

export const CAMP_V2_UNLOCK_COST = LAMPARIM_V2_UNLOCK_COST; // 400 Centelhas
export const CAMP_V3_UNLOCK_COST = 1200;

export interface CampFormTierConfig {
  formLevel: CampFormLevel;
  formTitle: string;
  unlockCostCentelhas: number;
  powerName: string;
  powerId?: string;
  description: string;
  evolution?: PowerEvolutionConfig;
}

export interface CampCharacterFormsConfig {
  characterId: string;
  name: string;
  subtitle: string;
  accentTone?: 'primary' | 'secondary';
  tiers: Record<CampFormLevel, CampFormTierConfig>;
}

function makeCampTierEvolution(
  id: string,
  name: string,
  replacesPowerName: string,
  description: string,
): PowerEvolutionConfig {
  return {
    id,
    name,
    replacesPowerName,
    description,
    specialAttackName: name,
    specialDescription: description,
  };
}

export const CAMP_FORMS_CONFIG: Record<string, CampCharacterFormsConfig> = {
  [CIPOALHO_CHARACTER_ID]: {
    characterId: CIPOALHO_CHARACTER_ID,
    name: 'Cipoalho',
    subtitle: 'Rede Viva / Cipó-Elo & Casulo de Raízes',
    accentTone: 'secondary',
    tiers: {
      1: {
        formLevel: 1,
        formTitle: 'Cipoalho · Rede Viva',
        unlockCostCentelhas: 0,
        powerName: 'Rede Viva',
        description:
          'Cria uma zona viva na trilha que retarda e enraíza inimigos que passam pela primeira vez.',
      },
      2: {
        formLevel: 2,
        formTitle: 'Cipoalho V2 · Cipó-Elo & Casulo de Raízes',
        unlockCostCentelhas: CAMP_V2_UNLOCK_COST,
        powerName: CIPOALHO_V2_EVOLUTION.name,
        powerId: CIPOALHO_V2_EVOLUTION_ID,
        description:
          'Base: Cipó-Elo (amarra 2 alvos por 4s, repassa 25% do dano). Evolução: Casulo de Raízes (prende 2s + estouro 30%).',
        evolution: CIPOALHO_V2_EVOLUTION,
      },
      3: {
        formLevel: 3,
        formTitle: 'Cipoalho · Ápice Ancestral',
        unlockCostCentelhas: CAMP_V3_UNLOCK_COST,
        powerName: 'Ápice Ancestral',
        description:
          'Pulso de raízes ancestrais que desarma armaduras em área e invoca vinhas de contenção.',
      },
    },
  },
  [LAMPARIM_CHARACTER_ID]: {
    characterId: LAMPARIM_CHARACTER_ID,
    name: 'Lamparim',
    subtitle: 'Pó de Vaga-luz / Rastro de Brasa & Lanterna Guardiã',
    accentTone: 'primary',
    tiers: {
      1: {
        formLevel: 1,
        formTitle: 'Lamparim · Pó de Vaga-luz',
        unlockCostCentelhas: 0,
        powerName: 'Pó de Vaga-luz',
        description:
          'Lança feixes de pó de vaga-luz guiado com alta cadência e dano equilibrado.',
      },
      2: {
        formLevel: 2,
        formTitle: 'Lamparim V2 · Rastro de Brasa & Lanterna Guardiã',
        unlockCostCentelhas: CAMP_V2_UNLOCK_COST,
        powerName: LAMPARIM_V2_EVOLUTION.name,
        powerId: LAMPARIM_V2_EVOLUTION_ID,
        description:
          'Base: Rastro de Brasa (30% ATK/s na trilha por 3s). Evolução: Lanterna Guardiã (faíscas 1x/s por 5s).',
        evolution: LAMPARIM_V2_EVOLUTION,
      },
      3: {
        formLevel: 3,
        formTitle: 'Lamparim · Fogo Fátuo Ancestral',
        unlockCostCentelhas: CAMP_V3_UNLOCK_COST,
        powerName: 'Fogo Fátuo Ancestral',
        description:
          'Chamas ancestrais que iluminam a escuridão e incineram hordas em facho contínuo.',
      },
    },
  },
  nevoar: {
    characterId: 'nevoar',
    name: 'Nevoar',
    subtitle: 'Véu / Véu de Orvalho & Chuva Serena',
    accentTone: 'secondary',
    tiers: {
      1: {
        formLevel: 1,
        formTitle: 'Nevoar · Véu',
        unlockCostCentelhas: 0,
        powerName: 'Véu',
        description:
          'Cria uma zona onde inimigos sofrem +28% de dano de todas as fontes (não acumulável).',
      },
      2: {
        formLevel: 2,
        formTitle: 'Tecelão de Névoa',
        unlockCostCentelhas: CAMP_V2_UNLOCK_COST,
        powerName: 'Véu de Orvalho',
        powerId: 'veu_de_orvalho',
        description:
          'Tecelão de Névoa: substitui o poder por Véu de Orvalho, ampliando a vulnerabilidade dos inimigos na névoa e umedecendo alvos no alcance.',
        evolution: makeCampTierEvolution(
          'veu_de_orvalho',
          'Véu de Orvalho',
          'Véu',
          'Amplia a névoa com orvalho denso que aumenta a vulnerabilidade dos inimigos no alcance.',
        ),
      },
      3: {
        formLevel: 3,
        formTitle: 'Espírito da Garoa',
        unlockCostCentelhas: CAMP_V3_UNLOCK_COST,
        powerName: 'Chuva Serena',
        powerId: 'chuva_serena',
        description:
          'Espírito da Garoa: libera Chuva Serena, mantendo névoa persistente que reduz velocidade e potencializa golpes aliados.',
        evolution: makeCampTierEvolution(
          'chuva_serena',
          'Chuva Serena',
          'Véu',
          'Chuva serena persistente que reduz a velocidade dos inimigos e potencializa golpes aliados.',
        ),
      },
    },
  },
  pactario: {
    characterId: 'pactario',
    name: 'Pactário',
    subtitle: 'Contrato do Farol / Cláusula de Lucro & Selo de Garantia',
    accentTone: 'primary',
    tiers: {
      1: {
        formLevel: 1,
        formTitle: 'Pactário · Contrato do Farol',
        unlockCostCentelhas: 0,
        powerName: 'Contrato do Farol',
        description:
          'Oferece contratos de aposta opcionais antes de cada onda quando escalado em um espaço especial do time.',
      },
      2: {
        formLevel: 2,
        formTitle: 'Escrivão do Selo',
        unlockCostCentelhas: CAMP_V2_UNLOCK_COST,
        powerName: 'Cláusula de Lucro',
        powerId: 'clausula_de_lucro',
        description:
          'Escrivão do Selo: ativa Cláusula de Lucro para elevar os dividendos dos contratos cumpridos em campo.',
        evolution: makeCampTierEvolution(
          'clausula_de_lucro',
          'Cláusula de Lucro',
          'Contrato do Farol',
          'Eleva os dividendos dos contratos cumpridos em campo e aprimora o retorno tático.',
        ),
      },
      3: {
        formLevel: 3,
        formTitle: 'Chanceler do Farol',
        unlockCostCentelhas: CAMP_V3_UNLOCK_COST,
        powerName: 'Selo de Garantia',
        powerId: 'selo_de_garantia',
        description:
          'Chanceler do Farol: impõe Selo de Garantia, protegendo parte do investimento mesmo sob pressão extrema.',
        evolution: makeCampTierEvolution(
          'selo_de_garantia',
          'Selo de Garantia',
          'Contrato do Farol',
          'Selo de garantia que protege o contrato e reforça a defesa do farol nas ondas decisivas.',
        ),
      },
    },
  },
  potira: {
    characterId: 'potira',
    name: 'Potira',
    subtitle: 'Flecha de Travessia / Disparo Duplo & Flecha Sinalizadora',
    accentTone: 'secondary',
    tiers: {
      1: {
        formLevel: 1,
        formTitle: 'Potira · Flecha de Travessia',
        unlockCostCentelhas: 0,
        powerName: 'Flecha de Travessia',
        description:
          'Dispara uma flecha luminosa em linha reta que atravessa todos os inimigos alinhados além do alvo.',
      },
      2: {
        formLevel: 2,
        formTitle: 'Patrulheira da Mata',
        unlockCostCentelhas: CAMP_V2_UNLOCK_COST,
        powerName: 'Disparo Duplo',
        powerId: 'disparo_duplo',
        description:
          'Patrulheira da Mata: dispara duas flechas em sequência rápida com Disparo Duplo, punindo filas densas.',
        evolution: makeCampTierEvolution(
          'disparo_duplo',
          'Disparo Duplo',
          'Flecha de Travessia',
          'Dispara duas flechas em sequência rápida para punir formações alinhadas.',
        ),
      },
      3: {
        formLevel: 3,
        formTitle: 'Arqueira do Crepúsculo',
        unlockCostCentelhas: CAMP_V3_UNLOCK_COST,
        powerName: 'Flecha Sinalizadora',
        powerId: 'flecha_sinalizadora_v3',
        description:
          'Arqueira do Crepúsculo: dispara Flecha Sinalizadora de longo alcance que marca alvos prioritários e revela fraquezas.',
        evolution: makeCampTierEvolution(
          'flecha_sinalizadora_v3',
          'Flecha Sinalizadora',
          'Flecha de Travessia',
          'Flecha sinalizadora do crepúsculo que ilumina e marca alvos prioritários à longa distância.',
        ),
      },
    },
  },
  lunalito: {
    characterId: 'lunalito',
    name: 'Lunálito',
    subtitle: 'Chamado da Gravidade / Âncora Gravitacional & Pulso de Órbita',
    accentTone: 'primary',
    tiers: {
      1: {
        formLevel: 1,
        formTitle: 'Lunálito · Chamado da Gravidade',
        unlockCostCentelhas: 0,
        powerName: 'Chamado da Gravidade',
        description:
          'Habilidade ativável: emite pulso lunar que atrai inimigos próximos por 4,5s (recarga 10s).',
      },
      2: {
        formLevel: 2,
        formTitle: 'Monólito Lunar',
        unlockCostCentelhas: CAMP_V2_UNLOCK_COST,
        powerName: 'Âncora Gravitacional',
        powerId: 'ancora_gravitacional',
        description:
          'Monólito Lunar: implanta Âncora Gravitacional que retém inimigos pesados e amplifica o controle de trilha.',
        evolution: makeCampTierEvolution(
          'ancora_gravitacional',
          'Âncora Gravitacional',
          'Chamado da Gravidade',
          'Implanta âncora gravitacional que retém inimigos pesados e estabiliza o ponto de impacto.',
        ),
      },
      3: {
        formLevel: 3,
        formTitle: 'Colosso Astral',
        unlockCostCentelhas: CAMP_V3_UNLOCK_COST,
        powerName: 'Pulso de Órbita',
        powerId: 'pulso_de_orbita',
        description:
          'Colosso Astral: desencadeia Pulso de Órbita, comprimindo ondas inteiras em torno do monólito.',
        evolution: makeCampTierEvolution(
          'pulso_de_orbita',
          'Pulso de Órbita',
          'Chamado da Gravidade',
          'Pulso de órbita astral que comprime inimigos em área e esmaga alvos blindados.',
        ),
      },
    },
  },
  dobrim: {
    characterId: 'dobrim',
    name: 'Dobrim',
    subtitle: 'Laço de Resgate / Cabo de Impulso & Salto de Cobertura',
    accentTone: 'secondary',
    tiers: {
      1: {
        formLevel: 1,
        formTitle: 'Dobrim · Laço de Resgate',
        unlockCostCentelhas: 0,
        powerName: 'Laço de Resgate',
        description:
          'Habilidade ativável: estende um laço elástico até um aliado próximo e o reposiciona para outro ponto livre (recarga 11s).',
      },
      2: {
        formLevel: 2,
        formTitle: 'Sentinela Ágil',
        unlockCostCentelhas: CAMP_V2_UNLOCK_COST,
        powerName: 'Cabo de Impulso',
        powerId: 'cabo_de_impulso',
        description:
          'Sentinela Ágil: usa Cabo de Impulso para reposicionar aliados com ganho imediato de cadência.',
        evolution: makeCampTierEvolution(
          'cabo_de_impulso',
          'Cabo de Impulso',
          'Laço de Resgate',
          'Cabo de impulso elástico que reposiciona aliados e acelera seus ataques ao aterrissar.',
        ),
      },
      3: {
        formLevel: 3,
        formTitle: 'Capitão da Vanguarda',
        unlockCostCentelhas: CAMP_V3_UNLOCK_COST,
        powerName: 'Salto de Cobertura',
        powerId: 'salto_de_cobertura',
        description:
          'Capitão da Vanguarda: executa Salto de Cobertura, protegendo o aliado reposicionado e absorvendo pressão inicial.',
        evolution: makeCampTierEvolution(
          'salto_de_cobertura',
          'Salto de Cobertura',
          'Laço de Resgate',
          'Salto de cobertura tático que protege o aliado reposicionado contra investidas.',
        ),
      },
    },
  },
  conchelo: {
    characterId: 'conchelo',
    name: 'Conchelo',
    subtitle: 'Badalada / Eco da Concha & Redemoinho de Maré',
    accentTone: 'primary',
    tiers: {
      1: {
        formLevel: 1,
        formTitle: 'Conchelo · Badalada',
        unlockCostCentelhas: 0,
        powerName: 'Badalada',
        description:
          'Impacto ressonante que empurra o alvo e inimigos próximos para trás na trilha.',
      },
      2: {
        formLevel: 2,
        formTitle: 'Arauto da Maré',
        unlockCostCentelhas: CAMP_V2_UNLOCK_COST,
        powerName: 'Eco da Concha',
        powerId: 'eco_da_concha',
        description:
          'Arauto da Maré: projeta Eco da Concha com ondas secundárias de empurrão ao longo do caminho.',
        evolution: makeCampTierEvolution(
          'eco_da_concha',
          'Eco da Concha',
          'Badalada',
          'Projeta eco sonoro da concha com ondas secundárias de empurrão.',
        ),
      },
      3: {
        formLevel: 3,
        formTitle: 'Guardião Abissal',
        unlockCostCentelhas: CAMP_V3_UNLOCK_COST,
        powerName: 'Redemoinho de Maré',
        powerId: 'redemoinho_de_mare',
        description:
          'Guardião Abissal: evoca Redemoinho de Maré para puxar e atrasar grupos inteiros sob pressão acústica.',
        evolution: makeCampTierEvolution(
          'redemoinho_de_mare',
          'Redemoinho de Maré',
          'Badalada',
          'Redemoinho de maré abissal que retém e desorganiza grupos inteiros na trilha.',
        ),
      },
    },
  },
  bumbatu: {
    characterId: 'bumbatu',
    name: 'Bumbatu',
    subtitle: 'Rufar / Compasso Firme & Ressonância Sísmica',
    accentTone: 'secondary',
    tiers: {
      1: {
        formLevel: 1,
        formTitle: 'Bumbatu · Rufar',
        unlockCostCentelhas: 0,
        powerName: 'Rufar',
        description:
          'Rufada contundente que rompe completamente a armadura do alvo por 4s.',
      },
      2: {
        formLevel: 2,
        formTitle: 'Tamborileiro de Campo',
        unlockCostCentelhas: CAMP_V2_UNLOCK_COST,
        powerName: 'Compasso Firme',
        powerId: 'compasso_firme',
        description:
          'Tamborileiro de Campo: mantém Compasso Firme que estende a quebra de armadura e cadencia os golpes pesados.',
        evolution: makeCampTierEvolution(
          'compasso_firme',
          'Compasso Firme',
          'Rufar',
          'Compasso firme que estende a quebra de armadura e sustenta pressão contra blindados.',
        ),
      },
      3: {
        formLevel: 3,
        formTitle: 'Mestre da Percussão',
        unlockCostCentelhas: CAMP_V3_UNLOCK_COST,
        powerName: 'Ressonância Sísmica',
        powerId: 'ressonancia_sismica',
        description:
          'Mestre da Percussão: libera Ressonância Sísmica, estilhaçando armaduras em área com ondas de choque.',
        evolution: makeCampTierEvolution(
          'ressonancia_sismica',
          'Ressonância Sísmica',
          'Rufar',
          'Ressonância sísmica em área que estilhaça armaduras e abala inimigos pesados.',
        ),
      },
    },
  },
  birutim: {
    characterId: 'birutim',
    name: 'Birutim',
    subtitle: 'Vento a Favor / Acorde de Brisa & Redemoinho Protetor',
    accentTone: 'primary',
    tiers: {
      1: {
        formLevel: 1,
        formTitle: 'Birutim · Vento a Favor',
        unlockCostCentelhas: 0,
        powerName: 'Vento a Favor',
        description:
          'Concede bônus temporário de cadência aos aliados no alcance (não acumulável).',
      },
      2: {
        formLevel: 2,
        formTitle: 'Menestrel da Brisa',
        unlockCostCentelhas: CAMP_V2_UNLOCK_COST,
        powerName: 'Acorde de Brisa',
        powerId: 'acorde_de_brisa',
        description:
          'Menestrel da Brisa: toca Acorde de Brisa, acelerando aliados próximos e desviando projéteis leves.',
        evolution: makeCampTierEvolution(
          'acorde_de_brisa',
          'Acorde de Brisa',
          'Vento a Favor',
          'Acorde de brisa que acelera aliados próximos e suaviza a pressão inimiga.',
        ),
      },
      3: {
        formLevel: 3,
        formTitle: 'Regente dos Alísios',
        unlockCostCentelhas: CAMP_V3_UNLOCK_COST,
        powerName: 'Redemoinho Protetor',
        powerId: 'redemoinho_protetor',
        description:
          'Regente dos Alísios: invoca Redemoinho Protetor, ampliando a aura de cadência e criando barreira eólica.',
        evolution: makeCampTierEvolution(
          'redemoinho_protetor',
          'Redemoinho Protetor',
          'Vento a Favor',
          'Redemoinho protetor que amplia a aura de cadência e protege a linha de frente.',
        ),
      },
    },
  },
  cofrelo: {
    characterId: 'cofrelo',
    name: 'Cofrelo',
    subtitle: 'Giro do Mealheiro / Selo de Reserva & Cofre-Escudo',
    accentTone: 'secondary',
    tiers: {
      1: {
        formLevel: 1,
        formTitle: 'Cofrelo · Giro do Mealheiro',
        unlockCostCentelhas: 0,
        powerName: 'Giro do Mealheiro',
        description:
          'Libera um repique ressonante que atordoa o alvo por 1s e causa dano leve aos inimigos adjacentes.',
      },
      2: {
        formLevel: 2,
        formTitle: 'Cofre Reforçado',
        unlockCostCentelhas: CAMP_V2_UNLOCK_COST,
        powerName: 'Selo de Reserva',
        powerId: 'selo_de_reserva',
        description:
          'Cofre Reforçado: aplica Selo de Reserva, convertendo excedente defensivo em economia extra de ouro.',
        evolution: makeCampTierEvolution(
          'selo_de_reserva',
          'Selo de Reserva',
          'Giro do Mealheiro',
          'Selo de reserva blindado que protege o cofre e gera rendimento tático adicional.',
        ),
      },
      3: {
        formLevel: 3,
        formTitle: 'Bastião Áureo',
        unlockCostCentelhas: CAMP_V3_UNLOCK_COST,
        powerName: 'Cofre-Escudo',
        powerId: 'cofre_escudo',
        description:
          'Bastião Áureo: ergue Cofre-Escudo que atordoa avanços e resguarda aliados próximos com blindagem áurea.',
        evolution: makeCampTierEvolution(
          'cofre_escudo',
          'Cofre-Escudo',
          'Giro do Mealheiro',
          'Cofre-escudo áureo que atordoa avanços e reforça a defesa dos guardiões próximos.',
        ),
      },
    },
  },
  penumbrim: {
    characterId: 'penumbrim',
    name: 'Penumbrim',
    subtitle: 'Marcação & Crítico / Rede de Estrepes & Troca de Vulto',
    accentTone: 'primary',
    tiers: {
      1: {
        formLevel: 1,
        formTitle: 'Penumbrim · Marcação, Camuflagem & Crítico',
        unlockCostCentelhas: 0,
        powerName: 'Marcação, Camuflagem & Crítico',
        description:
          'Marca o alvo (+dano), lança fumaça de camuflagem e desfere golpe crítico perfurante.',
      },
      2: {
        formLevel: 2,
        formTitle: 'Batedor Noturno',
        unlockCostCentelhas: CAMP_V2_UNLOCK_COST,
        powerName: 'Rede de Estrepes',
        powerId: 'rede_de_estrepes',
        description:
          'Batedor Noturno: espalha Rede de Estrepes na trilha para desacelerar e perfurar alvos marcados.',
        evolution: makeCampTierEvolution(
          'rede_de_estrepes',
          'Rede de Estrepes',
          'Marcação, Camuflagem & Crítico',
          'Espalha estrepes ocultos na trilha que desaceleram e punem alvos marcados.',
        ),
      },
      3: {
        formLevel: 3,
        formTitle: 'Sombra do Vigia',
        unlockCostCentelhas: CAMP_V3_UNLOCK_COST,
        powerName: 'Troca de Vulto',
        powerId: 'troca_de_vulto',
        description:
          'Sombra do Vigia: domina Troca de Vulto, executando críticos sombrios e mantendo camuflagem tática prolongada.',
        evolution: makeCampTierEvolution(
          'troca_de_vulto',
          'Troca de Vulto',
          'Marcação, Camuflagem & Crítico',
          'Troca de vulto sombria com críticos perfurantes e camuflagem tática prolongada.',
        ),
      },
    },
  },
  melirio: {
    characterId: 'melirio',
    name: 'Melírio',
    subtitle: 'Sinergia Floral / Cera Pegajosa & Chamado da Rainha',
    accentTone: 'secondary',
    tiers: {
      1: {
        formLevel: 1,
        formTitle: 'Melírio · Sinergia Floral & Néctar',
        unlockCostCentelhas: 0,
        powerName: 'Sinergia Floral & Néctar',
        description:
          'Invoca canteiro floral que enraíza inimigos na área e coleta néctar para gerar bônus de ouro.',
      },
      2: {
        formLevel: 2,
        formTitle: 'Guardião do Apiário',
        unlockCostCentelhas: CAMP_V2_UNLOCK_COST,
        powerName: 'Cera Pegajosa',
        powerId: 'cera_pegajosa',
        description:
          'Guardião do Apiário: aplica Cera Pegajosa no solo para reter hordas e acelerar a coleta de néctar.',
        evolution: makeCampTierEvolution(
          'cera_pegajosa',
          'Cera Pegajosa',
          'Sinergia Floral & Néctar',
          'Cera pegajosa que retém inimigos no canteiro floral e amplia a coleta de néctar.',
        ),
      },
      3: {
        formLevel: 3,
        formTitle: 'Patriarca da Colmeia',
        unlockCostCentelhas: CAMP_V3_UNLOCK_COST,
        powerName: 'Chamado da Rainha',
        powerId: 'chamado_da_rainha',
        description:
          'Patriarca da Colmeia: entoa Chamado da Rainha, mobilizando enxames protetores e maximizando a sinergia floral.',
        evolution: makeCampTierEvolution(
          'chamado_da_rainha',
          'Chamado da Rainha',
          'Sinergia Floral & Néctar',
          'Chamado da rainha que mobiliza enxames protetores e potencializa aliados florais.',
        ),
      },
    },
  },
  alquimista: {
    characterId: 'alquimista',
    name: 'Alquimista',
    subtitle: '6 Misturas / Frasco Catalisador & Névoa Neutralizante',
    accentTone: 'primary',
    tiers: {
      1: {
        formLevel: 1,
        formTitle: 'Alquimista · 6 Misturas Alquímicas',
        unlockCostCentelhas: 0,
        powerName: '6 Misturas Alquímicas',
        description:
          'Alterna entre 6 misturas: Veneno, Fogo, Ácido, Fumaça, Lentidão e Benefício para Aliados.',
      },
      2: {
        formLevel: 2,
        formTitle: 'Boticário de Campo',
        unlockCostCentelhas: CAMP_V2_UNLOCK_COST,
        powerName: 'Frasco Catalisador',
        powerId: 'frasco_catalisador',
        description:
          'Boticário de Campo: arremessa Frasco Catalisador para intensificar reações químicas entre misturas ativas.',
        evolution: makeCampTierEvolution(
          'frasco_catalisador',
          'Frasco Catalisador',
          '6 Misturas Alquímicas',
          'Frasco catalisador que intensifica reações químicas e amplia o raio das misturas.',
        ),
      },
      3: {
        formLevel: 3,
        formTitle: 'Mestre Destilador',
        unlockCostCentelhas: CAMP_V3_UNLOCK_COST,
        powerName: 'Névoa Neutralizante',
        powerId: 'nevoa_neutralizante',
        description:
          'Mestre Destilador: libera Névoa Neutralizante que suprime ameaças em área e purifica efeitos adversos.',
        evolution: makeCampTierEvolution(
          'nevoa_neutralizante',
          'Névoa Neutralizante',
          '6 Misturas Alquímicas',
          'Névoa neutralizante de alta pureza que suprime hordas e estabiliza a linha aliada.',
        ),
      },
    },
  },
  marulhinho: {
    characterId: 'marulhinho',
    name: 'Marulhinho',
    subtitle: 'Onda de Maré / Bolha Contensora & Chuva de Ressaca',
    accentTone: 'secondary',
    tiers: {
      1: {
        formLevel: 1,
        formTitle: 'Marulhinho · Onda de Maré',
        unlockCostCentelhas: 0,
        powerName: 'Onda de Maré',
        description:
          'Dispara onda de maré que empurra para trás, desacelera e aplica Estado Molhado (reativo a Elétrico e Gelo).',
      },
      2: {
        formLevel: 2,
        formTitle: 'Navegador das Águas',
        unlockCostCentelhas: CAMP_V2_UNLOCK_COST,
        powerName: 'Bolha Contensora',
        powerId: 'bolha_contensora',
        description:
          'Navegador das Águas: aprisiona alvos em Bolha Contensora, mantendo Estado Molhado por mais tempo.',
        evolution: makeCampTierEvolution(
          'bolha_contensora',
          'Bolha Contensora',
          'Onda de Maré',
          'Bolha contensora que suspende inimigos na maré e prolonga o Estado Molhado.',
        ),
      },
      3: {
        formLevel: 3,
        formTitle: 'Soberano da Correnteza',
        unlockCostCentelhas: CAMP_V3_UNLOCK_COST,
        powerName: 'Chuva de Ressaca',
        powerId: 'chuva_de_ressaca',
        description:
          'Soberano da Correnteza: invoca Chuva de Ressaca, encharcando ondas inteiras e empurrando inimigos em massa.',
        evolution: makeCampTierEvolution(
          'chuva_de_ressaca',
          'Chuva de Ressaca',
          'Onda de Maré',
          'Chuva de ressaca em área que encharca ondas inteiras e empurra inimigos para trás.',
        ),
      },
    },
  },
};

export const CAMP_GUARDIAN_IDS = Object.keys(CAMP_FORMS_CONFIG);
export const CAMP_GUARDIANS_LIST: CampCharacterFormsConfig[] = Object.values(
  CAMP_FORMS_CONFIG,
);

export function getCampCharacterFormsConfig(
  characterId: string,
): CampCharacterFormsConfig | undefined {
  return CAMP_FORMS_CONFIG[characterId];
}

export function isRegisteredCampEvolutionId(
  characterId: string,
  evolutionId: string,
): boolean {
  const config = CAMP_FORMS_CONFIG[characterId];
  if (!config) return false;
  return (
    config.tiers[2].powerId === evolutionId ||
    config.tiers[2].evolution?.id === evolutionId ||
    config.tiers[3].powerId === evolutionId ||
    config.tiers[3].evolution?.id === evolutionId
  );
}
