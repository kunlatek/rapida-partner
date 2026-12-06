import type { IDataStatFilter } from "./data-stat.interface";
import type { IApiRequest } from "./form-input.interface";
import type { TTranslatable } from "./translatable.interface";

/**
 * Atalho de criação: abre o formulário de cadastro de `formId` (o `id` de um
 * IForm de algum módulo, com a ação "create" no contrato). Declarado uma vez em
 * IProject.menu.quickCreate e usado pelo botão "Criar novo" do painel e pelo
 * card IDashboardQuickCreate. Só aparece para quem pode criar naquele módulo.
 *
 * `label` é declarado porque depende do gênero da palavra ("Nova conta",
 * "Novo compromisso"), o que não dá para montar a partir do título do form.
 */
export interface IQuickCreateItem {
  formId: string;
  label: TTranslatable;
  icon?: string;
}

/**
 * Card "Consumo de serviços" no painel: saldo e uso das integrações com
 * monitoramento de custo (deepseekIntegration/mongodbIntegration com
 * service "cost"). Requer ao menos uma delas no projeto. Só em IProject.dashboard.
 */
export interface IDashboardBudgetMonitor {
  componentType: "budgetMonitor";
  id: string;
}

/**
 * Card de atalhos de criação no painel, com os itens de
 * IProject.menu.quickCreate. Só em IProject.dashboard.
 */
export interface IDashboardQuickCreate {
  componentType: "quickCreate";
  id: string;
  title?: TTranslatable;
}

/**
 * Card "Estoque baixo" no painel: os insumos com estoque mínimo cadastrado
 * (campo `minimumStock` do produto) que acabaram ou estão abaixo do mínimo,
 * os que acabaram primeiro. Cada linha mostra saldo e mínimo na unidade do
 * insumo, o que ele afeta (produtos com ficha técnica e opções) e o botão
 * "Registrar entrada". Só aparece para quem vê as entradas de estoque e
 * quando há pelo menos um insumo em alerta.
 *
 * Requer os forms de produtos (/products, com o campo `minimumStock`),
 * entradas (/stock-ins) e saídas (/stock-outs). Só em IProject.dashboard, no
 * máximo um.
 */
export interface IDashboardStockAlert {
  componentType: "stockAlert";
  id: string;
  title?: TTranslatable;
  // Quantos insumos aparecem antes do "Ver todos" (padrão 5).
  limit?: number;
}

/**
 * Link de ação de um card do painel (ex.: "Abrir quadro", "Resolver agora").
 * `route` é uma rota interna, como em `action.link.route` de IDataCard.
 */
export interface IDashboardLinkAction {
  label: TTranslatable;
  route: string;
}

/**
 * Estado vazio de um card do painel (IDataChart/IDataStat sem dados): ícone,
 * título, explicação e ações para o usuário sair dele (ex.: "Configurar perfil
 * fiscal"). A primeira ação "primary" vira o botão principal. Sem emptyState,
 * o card mostra a mensagem padrão.
 */
export interface IDashboardEmptyState {
  icon?: string;
  title?: TTranslatable;
  description?: TTranslatable;
  actions?: (IDashboardLinkAction & { variant?: "primary" | "secondary" })[];
}

/**
 * Quando um passo do onboarding conta como concluído. É conferido sempre que o
 * painel abre; se a consulta falhar, o passo continua pendente.
 *
 * - "records": existem ao menos `minimum` registros (padrão 1) no endpoint, com
 *   os `filters`.
 * - "filledFields": no primeiro registro do endpoint (ex.: um form de registro
 *   único, como a configuração da loja), algum dos `fields` está preenchido.
 * - "visited": o usuário já abriu a rota (ou uma rota abaixo dela). Sem
 *   `route`, vale a do próprio passo, sem a query. Fica guardado no navegador,
 *   por workspace e usuário.
 */
export type TOnboardingDoneRule =
  | { type: "records"; dataSource: IApiRequest; filters?: IDataStatFilter[]; minimum?: number }
  | { type: "filledFields"; dataSource: IApiRequest; fields: string[] }
  | { type: "visited"; route?: string };

export interface IOnboardingStep {
  id: string;
  title: TTranslatable;
  description: TTranslatable;
  // Texto do botão quando este é o próximo passo (ex.: "Configurar").
  ctaLabel: TTranslatable;
  // Rota interna aberta pelo passo; aceita query (ex.: "/store-settings?tab=payments",
  // que abre a aba de id "payments"). Quem não tem acesso à rota não vê o passo.
  route: string;
  // id de outro passo que precisa estar concluído antes.
  requires?: string;
  done: TOnboardingDoneRule;
}

export interface IOnboardingPhase {
  id: string;
  title: TTranslatable;
  steps: IOnboardingStep[];
}

/**
 * Cartão "Primeiros passos" no topo do painel: progresso, próximo passo, lista
 * por fase e "Esconder por agora" (guardado no navegador, por workspace e
 * usuário). Só em IProject.dashboard, no máximo um.
 */
export interface IDashboardOnboarding {
  componentType: "onboarding";
  id: string;
  phases: IOnboardingPhase[];
  // Mostrado quando todos os passos estão concluídos. Abrir a ação encerra o
  // onboarding naquele navegador.
  completed: {
    title: TTranslatable;
    description: TTranslatable;
    action: IDashboardLinkAction;
  };
  // Linha opcional abaixo da lista (ex.: "Opcional: nome e visual do site.").
  footer?: {
    text: TTranslatable;
    action: IDashboardLinkAction;
  };
}
