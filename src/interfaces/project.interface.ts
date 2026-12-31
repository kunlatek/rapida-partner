import type { TMonetization } from "./monetization.interface";
import type { ISaasAdministration } from "./saas-administration.interface";
import type { ISaasPortfolio } from "./saas-portfolio.interface";
import type { IStoreReceivables } from "./card-terminal.interface";
import type { IAiAgentConfig } from "./ai-agent.interface";
import type { IWorkspaceSignup } from "./workspace-signup.interface";
import type { IDataCard } from "./data-card.interface";
import type { IDataChart } from "./data-chart.interface";
import type { IDataDetail } from "./data-detail.interface";
import type { IDataStat } from "./data-stat.interface";
import type {
  IDashboardBudgetMonitor,
  IDashboardOnboarding,
  IDashboardQuickCreate,
  IDashboardStockAlert,
  IQuickCreateItem,
} from "./dashboard-widget.interface";
import type { IDataGrid } from "./data-grid.interface";
import type { IDataTable } from "./data-table.interface";
import type { IE2e } from "./e2e.interface";
import type { IFlowChart } from "./form-flowchart.interface";
import type { IForm } from "./form.interface";
import type { IKanban } from "./kanban.interface";
import type { TLanguage } from "./language.interface";
import type { IPanel } from "./layout-panel.interface";
import type { IList } from "./list.interface";
import type { INotification } from "./notification.interface";
import type { IBackend } from "./project-backend.interface";
import type { IProjectRepositories } from "./project-repositories.interface";
import type { TProfileType } from "./profile-type.interface";
import type { IStyle } from "./project-style.interface";
import type { TTranslatable } from "./translatable.interface";
import type { IProjectStore, TStoreSegment } from "./store-settings.interface";
import type { IReferralCuration } from "./referral-curation.interface";
import type { IProjectCourier } from "./project-courier.interface";
import type { ISalesChannels } from "./sales-channel.interface";
import type { ISelfCheckout } from "./self-checkout.interface";
import type { IRecordScope } from "./record-scope.interface";
import type { IModulePermission, IProjectRole } from "./project-role.interface";

export interface IProject {
  id: string;
  title: string;
  // Resumo da aplicação (página de login). String simples vale como texto em
  // defaultLanguage; o mapa por idioma permite traduzi-lo. title segue string (marca).
  description: TTranslatable;
  // O N2 acessa a monetização sem habilitar cadastro ou alterar convites.
  monetization?: TMonetization & { administration: { callerId: string } };
  saasAdministration?: ISaasAdministration;
  saasPortfolio?: ISaasPortfolio;
  businessPlan?: IBusinessPLan;
  businessRules?: IBusinessRule[];
  // "ecommerce": loja de um único vendedor (o dono dos dados da instância).
  // "marketplace": vários vendedores; enquanto a camada multivendedor não existe,
  // o rapida-code-generator gera para os dois o mesmo núcleo de loja.
  // "referralCommerce": vitrine sem venda própria; cada produto leva por link de
  // afiliado para o anúncio na fonte de origem (IBackend.referralSources), com
  // a curadoria de IProject.referralCuration. Requer suporte no gerador.
  // "courier": app do entregador (PWA) de um marketplace de entrega. Entra por convite da
  // loja, recebe alerta de pedido por Web Push, aceita, retira e entrega com o código do
  // pedido. Exige IProject.courier e não usa IProject.store.
  // "aiAgent": sinônimo de "backoffice" (mesmo painel). O agente de IA não
  // depende do skeleton: é gerado sempre que aiAgentConfig existe.
  skeleton:
    | "backoffice"
    | "ecommerce"
    | "marketplace"
    | "referralCommerce"
    | "landingPage"
    | "service"
    | "aiAgent"
    | "courier";
  // Idiomas em que os textos TTranslatable (label, placeholder, tooltip, title, description)
  // são declarados. Sem languages, o projeto é monolíngue em defaultLanguage.
  languages?: TLanguage[];
  defaultLanguage?: TLanguage;
  flows?: {
    authentication?: boolean;
    registrationMethod?: 'link' | 'code';
    resetPasswordMethod?: 'link' | 'code';
    permission?: boolean;
    // Isolamento obrigatório entre workspaces (exige authentication): token sem workspace é
    // recusado, os serviços das entidades dão erro em vez de consultar sem filtro, e os
    // contratos "anonymous" passam a exigir usuário ou chamador confiável. Na loja, ligue
    // junto com a do backoffice para ela enviar o token em todas as leituras.
    strictWorkspaceIsolation?: boolean;
    invitation?: {
      mainUserEmail: string; // First user email to own the system and be the first invited
    };
    registration?: boolean;
    // Cadastro público de empresas com teste, assinatura e ativação da loja. Requer
    // authentication, permission e registration, e o perfil de dono companyProfile.
    workspaceSignup?: IWorkspaceSignup;
    profiles?: {
      personProfile?: IForm;
      companyProfile?: IForm;
      // Opt-in: fixa o tipo de perfil pela origem do usuário. ownerProfile vale
      // para quem é dono de um workspace (mainUserEmail ou cadastro aberto);
      // invitedProfile, para quem entrou por convite para o time de outro
      // workspace. Ausentes, o usuário escolhe entre os perfis declarados. Cada
      // valor precisa apontar para um perfil declarado aqui.
      ownerProfile?: TProfileType;
      invitedProfile?: TProfileType;
    };
  };
  frontend?: IFrontend[];
  backend?: IBackend[];
  deepseekIntegration?: {
    apiKey: string;
    service: "chat" | "cost";
  }[];
  // Chave do Gemini (Google AI). Hoje só o agente de IA usa, quando
  // aiAgentConfig.infrastructure.aiProvider é "gemini" (GEMINI_API_KEY do
  // .env gerado).
  geminiIntegration?: {
    apiKey: string;
    service: "chat";
  }[];
  openaiIntegration?: {
    apiKey: string;
    // "transcription": speech-to-text (Whisper) used by aiAgent projects to
    // transcribe incoming audio messages.
    service: "chat" | "transcription";
  }[];
  mongodbIntegration?: {
    accountPublicKey?: string;
    accountPrivateKey?: string;
    organizationId?: string;
    groupId?: string;
    processId?: string;
    service: "cost";
  }[];
  e2e?: IE2e;
  modules?: IModule[];
  // Grupos do menu lateral para as telas que não vêm de módulos. Use o mesmo
  // texto de um IModule.menuGroup para juntá-las a esse grupo.
  menu?: {
    homeGroup?: TTranslatable; // grupo do Painel (/); sem ele, fica solto no topo
    flowsGroup?: TTranslatable; // membros, papéis, convites e notificações, como links soltos no grupo
    // Atalhos de criação: botão "Criar novo" no painel e card IDashboardQuickCreate.
    quickCreate?: IQuickCreateItem[];
  };
  styles?: IStyle[];
  flowChart?: IFlowChart;
  dashboard?: TDashboardItem[];
  // Agente de IA (Kunlatalk) do projeto. Com ele, o gerador cria o agente em
  // qualquer skeleton (ex.: um backoffice ou uma loja com atendente), além do
  // frontend e do backend.
  aiAgentConfig?: IAiAgentConfig;
  notifications?: INotification[];
  // Papéis do projeto. Exige flows.permission, com "owner" e "user" declarados. O IProject manda: na
  // subida, os papéis declarados sobrescrevem os de mesmo nome em todos os workspaces, inclusive nos já
  // existentes; papéis criados na tela e não declarados continuam, e as atribuições aos usuários não
  // mudam. Sem roles, o backend cria os papéis padrão (DEFAULT_PROJECT_ROLES).
  roles?: IProjectRole[];
  repositories?: IProjectRepositories;
  // Só para skeleton "ecommerce"/"marketplace": funcionalidades opcionais
  // geradas e valores iniciais da configuração da loja.
  store?: IProjectStore;
  // Só para skeleton "referralCommerce": filtros e desempate dos produtos exibidos.
  referralCuration?: IReferralCuration;
  // Só para skeleton "courier": a que backoffice de lojas o app se liga e o Web Push.
  courier?: IProjectCourier;
}

export interface IFrontend {
  environment: string;
  baseUrl: string;
  apiBaseUrl: string;
  isActiveEnvironment: boolean;
  framework: "angular" | "reactnative";
  uiKit: "flowbite";
  logoPath?: string;
  faviconPath?: string;
  isSsr?: boolean;
}

interface IBusinessPLan {
  businessValue: string;
  targetMarket: string;
  benchmarkings: string;
  legalIssues: string;
  ethicalIssues: string;
  afterSales: string;
  monetization?: string;
}

/**
 * Para `codeStartLocationReference` em qualquer `backendComplementaryCode`/`frontendComplementaryCode`
 * (rule ou subrule): "before"/"after" inserem `code` como linha(s) inteira(s) imediatamente antes/depois
 * da PRIMEIRA LINHA onde `codeStartLocation` foi encontrado — não depois da última linha do match, mesmo
 * quando `codeStartLocation` tem várias linhas. Um `codeStartLocation` multi-linha serve só para garantir
 * que o trecho seja único na árvore gerada; ele não pula o conteúdo casado até o fim antes de inserir.
 * Para ancorar a inserção num ponto específico, a primeira linha de `codeStartLocation` precisa já ser
 * essa linha (estendendo o texto para frente, se necessário, só para ganhar unicidade).
 * "replace" substitui exatamente o trecho casado (substring, não a linha inteira) pelo `code`.
 *
 * `dependencies`/`devDependencies`: pacotes npm que o `code` usa, nome -> versão exata (ex.:
 * `{ exceljs: "4.4.0" }`). O gerador soma ao package.json do lado correspondente quando o `framework`
 * bate com o ativo na geração; se o pacote já existir no template com outra versão, mantém a do
 * template e avisa.
 *
 * `files`: arquivos novos que o código complementar cria no projeto gerado (ex.: testes unitários,
 * fixtures), quando o `framework` bate com o ativo. `path` é relativo à raiz do projeto gerado, sem
 * `..` e sem caminho absoluto; a geração falha se o arquivo já existir (gerado pelo template ou por
 * outra regra), para nunca sobrescrever código gerado em silêncio.
 *
 * `translations` (só `frontendComplementaryCode`): textos que o código complementar usa, por idioma
 * (pt-BR, en-US, es-ES). Cada chave é um caminho com pontos (ex.: `"billing.emit.sending"`) e o gerador a
 * mescla em `assets/i18n/<idioma>.json` do frontend gerado, criando os objetos intermediários. Idioma
 * omitido não recebe a chave. A mesma chave declarada em duas regras só é aceita com o mesmo valor; com valor
 * diferente (ou diferente de uma chave que o template já gera) a geração falha, para nunca sobrescrever
 * texto em silêncio. Só vale quando o `framework` bate com o ativo na geração.
 */
export interface IComplementaryFile {
  path: string;
  content: string;
}

export type IComplementaryTranslations = Partial<
  Record<TLanguage, Record<string, string>>
>;

export interface IBusinessRule {
  rule: {
    /**
     * Uma frase em linguagem de negócio, que um não técnico (PO, cliente) entende e aprova. Não leva nome de
     * campo técnico, endpoint, fórmula com identificadores nem tag de XML: esse detalhe vai em
     * `implementation.details`. O documento funcional (comando `doc` do gerador) mostra este texto.
     */
    description: string;
    subrules?: {
      /** Mesma convenção de `rule.description`: uma frase de negócio; o detalhe técnico vai em `implementation.details`. */
      description: string;
      implementation?: {
        type: "frontend" | "backend" | "both";
        details: string;
      };
      backendComplementaryCode?: {
        framework: "nest";
        code: {
          codeStartLocationReference: "before" | "after" | "replace";
          codeStartLocation: string;
          code: string;
        }[];
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
        files?: IComplementaryFile[];
      };
      frontendComplementaryCode?: {
        framework: "angular" | "reactnative";
        code: {
          codeStartLocationReference: "before" | "after" | "replace";
          codeStartLocation: string;
          code: string;
        }[];
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
        files?: IComplementaryFile[];
        translations?: IComplementaryTranslations;
      };
    }[];
    implementation?: {
      type: "frontend" | "backend" | "both";
      details: string;
    };
    backendComplementaryCode?: {
      framework: "nest";
      code: {
        codeStartLocationReference: "before" | "after" | "replace";
        codeStartLocation: string;
        code: string;
      }[];
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
      files?: IComplementaryFile[];
    };
    frontendComplementaryCode?: {
      framework: "angular" | "reactnative";
      code: {
        codeStartLocationReference: "before" | "after" | "replace";
        codeStartLocation: string;
        code: string;
      }[];
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
      files?: IComplementaryFile[];
      translations?: IComplementaryTranslations;
    };
  };
}

export interface IModule {
  id: string;
  title: TTranslatable;
  icon: string;
  // Grupo do menu lateral: módulos com o mesmo menuGroup aparecem juntos sob
  // esse cabeçalho, na posição do primeiro deles. Sem menuGroup, o módulo fica
  // fora de grupo, como sempre foi (link solto com 1 tela, seção com várias).
  menuGroup?: TTranslatable;
  // "section" (padrão): com várias telas, o módulo vira um item recolhível.
  // "flat": cada tela do módulo vira um link solto no menu (ou no menuGroup).
  menuDisplay?: "section" | "flat";
  // Quem enxerga os registros das entidades do módulo dentro do workspace. Sem
  // ele, todo membro com permissão vê todos ("workspace"). Com type "creator",
  // cada membro só vê o que criou; 'owner' e bypassRoles veem tudo. Exige
  // flows.authentication e flows.permission.
  recordScope?: IRecordScope;
  // Ajusta o acesso dos papéis declarados em IProject.roles às entidades deste módulo, com exceção opcional
  // por entidade. Exige IProject.roles.
  permissions?: IModulePermission[];
  // Quadro de pedidos do vendedor (Fase 8): no módulo de pedidos da loja
  // (getStoreOrdersModule), o gerador cria as rotas e a tela do quadro.
  storeOrdersBoard?: IStoreOrdersBoard;
  // Caixa e turno do balcão (Fase 2 do PDV): o gerador cria as rotas (abrir caixa, venda, suprimento e sangria,
  // fechamento) no backend do vendedor. Exige flows.authentication e flows.permission. approvalLimit: acima deste
  // valor, suprimento e sangria pedem login e senha de quem tem papel 'owner' ou 'manager' (sem valor, sempre pedem).
  // nfce: a venda do balcão emite a NFC-e (campo de CPF e cupom na tela); as rotas de emissão vêm do código
  // complementar do projeto (módulo Faturamento).
  // tableOrdering: o cliente pede pelo celular, lendo o QR code da mesa. storeUrl é o endereço da loja que vai no QR
  // code; com várias lojas, use {slug} (ex.: "https://pedidos.com/loja/{slug}"). Exige a comanda (quadro de pedidos,
  // produtos e estoque), backend.trustedCallers e, na loja, marketplace.tableOrdering.
  cashShift?: { approvalLimit?: number; nfce?: boolean; tableOrdering?: { storeUrl: string } };
  // Maquininhas e lançamento automático na conta a receber (Fase 3 do PDV), declarado no módulo das maquininhas:
  // pedido entregue vira conta a receber (maquininha em D+N com taxa; Pix direto e dinheiro liquidados).
  storeReceivables?: IStoreReceivables;
  // Canais de venda externos (apps de entrega): o módulo ganha o item "Canais de venda" no menu, e os pedidos do
  // canal entram no quadro de pedidos da loja. Exige flows.authentication, flows.permission e as credenciais do
  // canal no backend (ex.: backend.food99).
  salesChannels?: ISalesChannels;
  // Totem de autoatendimento: grupo de menu, pontos, totens e rotas do aparelho.
  selfCheckout?: ISelfCheckout;
  components: IComponent[];
  businessRules?: IBusinessRule[];
  todo?: ITodo[];
}

/**
 * Quadro de pedidos do vendedor (Fase 8). retail e food ganham o Quadro
 * (etapas e histórico); services e events, a Agenda (sessões e check-in).
 */
export interface IStoreOrdersBoard {
  segment: TStoreSegment;
  // Configuração da loja no backoffice, para o selo "Recebendo pedidos" seguir o horário. Padrão "/store-settings".
  settingsEndpoint?: string;
}

export interface ITodo {
  title: string;
  description: string;
}

export type IComponent =
  | IForm
  | IList
  | IKanban
  | IDataTable
  | IDataCard
  | IDataGrid
  | IDataDetail
  | IDataChart
  | IDataStat
  | IPanel;

/**
 * Item de IProject.dashboard: qualquer IComponent ou um widget que só existe
 * no painel (budgetMonitor, onboarding, quickCreate, stockAlert).
 */
export type TDashboardItem =
  | IComponent
  | IDashboardBudgetMonitor
  | IDashboardOnboarding
  | IDashboardQuickCreate
  | IDashboardStockAlert;
