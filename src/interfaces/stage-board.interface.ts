import type { ISelectOption } from "./form-select.interface";
import type { TTranslatable } from "./translatable.interface";

/**
 * Quadro de etapas genérico, no modelo do quadro de pedidos da loja: colunas por etapa (uma por vez no
 * celular), desfechos fechados recolhidos no fim, gaveta com as ações e botão "Avançar para…". Exige
 * flows.authentication e flows.permission (as rotas filtram pelo workspace do usuário).
 */
export interface IStageBoard {
  componentType: "stageBoard";
  id: string;
  title: TTranslatable;
  icon?: string;
  // Form da entidade do quadro: o contrato dele dá a entidade e o endpoint (rotas em "<endpoint>/board").
  relatedFormId: string;
  stage: IStageBoardStage;
  // Desfecho em outro campo (ex.: status ganha/perdida). Sem ele, todo registro fica nas colunas de etapa.
  outcome?: IStageBoardOutcome;
  // Responsável do registro, para o botão "Somente as minhas".
  owner?: IStageBoardOwner;
  card: IStageBoardCard;
  // Dias na mesma etapa a partir dos quais o cartão fica destacado como parado.
  staleAfterDays?: number;
}

export interface IStageBoardStage {
  // Campo da entidade que guarda a etapa (ex.: "opportunityStageId").
  property: string;
  // Etapas fixas, na ordem das colunas…
  options?: ISelectOption[];
  // …ou um cadastro de etapas, ordenado por orderField (crescente).
  optionsApi?: IStageBoardStagesApi;
}

export interface IStageBoardStagesApi {
  endpoint: string;
  labelField: string;
  // Padrão "_id".
  valueField?: string;
  orderField?: string;
  // Criadas no workspace quando o cadastro está vazio (uma vez só).
  defaults?: IStageBoardDefaultStage[];
}

export interface IStageBoardDefaultStage {
  label: string;
  order: number;
}

export interface IStageBoardOutcome {
  // Campo da entidade com o desfecho (ex.: "status").
  property: string;
  // Valores que contam como em aberto (ficam nas colunas de etapa).
  openValues: string[];
  // Valor gravado ao reabrir um registro fechado.
  reopenValue: string;
  // Desfechos fechados: cada um vira uma coluna recolhida no fim do quadro.
  closed: IStageBoardClosedOutcome[];
  // Fechados dos últimos N dias aparecem no quadro (padrão 7); os anteriores, só no histórico.
  recentDays?: number;
}

export type TStageBoardTone = "success" | "danger" | "neutral";

export interface IStageBoardClosedOutcome {
  value: string;
  label: TTranslatable;
  tone: TStageBoardTone;
}

export interface IStageBoardOwner {
  property: string;
  // "profile": o campo aponta para o perfil do usuário (/profiles); "user": para o próprio usuário.
  source: "profile" | "user";
}

// Caminhos dos campos do cartão; aceitam ponto para relação (ex.: "companyId.name").
export interface IStageBoardCard {
  title: string;
  // O primeiro caminho preenchido vira o subtítulo (ex.: ["personId.name", "companyId.name"]).
  subtitle?: string[];
  // Valor em moeda; somado no histórico.
  amount?: string;
  owner?: string;
  date?: string;
}
