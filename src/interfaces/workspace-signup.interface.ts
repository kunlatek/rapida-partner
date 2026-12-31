/**
 * Cadastro público de empresas (pessoa jurídica), com teste, assinatura e ativação da loja.
 * Declarado em IProject.flows.workspaceSignup. Exige flows.authentication, flows.permission e
 * flows.registration. Sem a declaração, o código gerado não muda.
 */

export type TBillingCycle = "monthly" | "yearly";

/** Valores em reais por mês, por ciclo. */
export interface IPlanPrice {
  monthly: number;
  yearly: number;
}

/** Adicional da assinatura, contratado por quantidade e somado ao plano (ex.: totem de autoatendimento). */
export interface IPlanAddOn {
  // Identifica o adicional na assinatura, único no plano (ex.: "totem"). Não troque depois de vendido.
  key: string;
  // Nomes mostrados ao cliente (ex.: "Totem" e "Totens").
  name: string;
  pluralName: string;
  // Valor de cada unidade.
  price: IPlanPrice;
  // Unidades liberadas sem cobrança durante o teste (padrão 0).
  trialQuantity?: number;
}

/** Plano único: a base inclui 1 empresa e `includedUsers` usuários; filiais, usuários extras e adicionais somam. */
export interface IWorkspacePlan {
  base: IPlanPrice;
  branch: IPlanPrice;
  extraUser: IPlanPrice;
  // Usuários inclusos na base, somando a matriz e todas as filiais (padrão 5).
  includedUsers?: number;
  // Sem adicionais, a assinatura e o código gerado não mudam.
  addOns?: IPlanAddOn[];
}

export type TBillingProvider = "asaas";

export interface IWorkspaceBilling {
  provider: TBillingProvider;
  // Formas de pagamento oferecidas (padrão ["pix", "creditCard"]). Boleto não é oferecido.
  methods?: ("pix" | "creditCard")[];
  // Parcelas máximas do anual no cartão (padrão 1: à vista).
  maxYearlyInstallments?: number;
}

export interface IWorkspaceReminders {
  // Dias antes do fim do teste em que o dono é avisado (padrão [3, 1]).
  daysBeforeTrialEnd?: number[];
  // Dias antes de cada vencimento em que o dono é avisado (padrão [3]).
  daysBeforeDue?: number[];
}

export interface IWorkspaceRetention {
  // Dias que os dados de um workspace bloqueado são guardados antes de qualquer exclusão (padrão indefinido: sem a chave, nada é apagado).
  blockedWorkspaceDays?: number;
  // Dias que os documentos de um pedido de loja reprovado são guardados (padrão 30).
  rejectedDocumentsDays?: number;
}

export interface IStoreActivation {
  // Domínio das lojas, ex.: "gustumo.app" gera https://gustumo.app/loja/nome.
  baseDomain: string;
  // Nomes que ninguém pode usar como endereço, somados à lista padrão (www, app, api, admin, suporte...).
  reservedSubdomains?: string[];
  // Tamanho do endereço (padrão 3 a 40).
  minLength?: number;
  maxLength?: number;
  // Alvará de funcionamento exigido para pedir a aprovação (padrão false).
  requireOperatingLicense?: boolean;
}

export type TCompanyRegistryProvider = "brasilapi";

/** Endereços que a tela pública de cadastro (/company-signup) mostra. Sem o endereço, o link não aparece. */
export interface IWorkspaceSignupPage {
  // Site do produto: link de volta e "Alterar plano" (<siteUrl>#preco).
  siteUrl?: string;
  // Termos de uso e política de privacidade, abertos a partir do aceite.
  termsUrl?: string;
  privacyUrl?: string;
}

export interface IWorkspaceCancellation {
  // Quando o cancelamento vale (padrão "periodEnd": usa até o fim do período pago, mensal ou anual).
  // "immediate" corta na hora. Nenhum dos dois reembolsa o que já foi pago.
  at?: "periodEnd" | "immediate";
  // Pesquisa de motivo ao cancelar, que o cliente pode deixar sem responder (padrão true).
  survey?: boolean;
}

/** "Minha assinatura": o dono do workspace vê a assinatura no backoffice e age sobre ela sozinho. */
export interface IWorkspaceSelfService {
  cancellation?: IWorkspaceCancellation;
  // O dono muda filiais, usuários e ciclo (padrão true). Aumento vale na hora, com cobrança
  // proporcional; redução e troca de ciclo (mensal ↔ anual) valem no fim do período pago.
  planChanges?: boolean;
  // Recusa usuários acima de plan.users (matriz e filiais somadas) e filiais acima de plan.branches,
  // cada filial sendo um workspace próprio na assinatura da matriz (padrão false).
  enforceLimits?: boolean;
}

/**
 * Categorias de produto pesquisáveis na lista pública de lojas. Os endereços são entidades (formulários) do
 * próprio projeto, a mesma em que cada loja cadastra seu cardápio.
 */
export interface IPublicStoreDirectory {
  // Endereço das categorias de produto (ex.: "product-categories").
  categoriesEndpoint: string;
  // Endereço dos produtos (ex.: "products") e o campo do produto que guarda a categoria (ex.: "categoryId").
  productsEndpoint: string;
  productCategoryField: string;
  // Endereço das configurações de venda (ex.: "product-selling-settings"). Com ele, só conta o produto à venda,
  // e categorias só de insumos não aparecem na busca.
  sellingSettingsEndpoint?: string;
}

/**
 * Conta de pagamento de cada loja, criada no cadastro da empresa pela plataforma, pela API do gateway (subconta).
 * É onde cai a parte da loja no pagamento antecipado com divisão (IMarketplace.paymentSplit).
 */
export interface IStorePaymentAccount {
  provider: TBillingProvider;
}

export interface IWorkspaceSignup {
  // Dias de teste, contados do cadastro (padrão 7).
  trialDays?: number;
  // Dias de atraso antes do bloqueio por inadimplência (padrão 5).
  graceDays?: number;
  // Identifica o administrador da plataforma em trustedCallers do backend ativo.
  administration?: { callerId: string };
  plan: IWorkspacePlan;
  billing: IWorkspaceBilling;
  reminders?: IWorkspaceReminders;
  retention?: IWorkspaceRetention;
  storeActivation: IStoreActivation;
  // Consulta do CNPJ e do quadro societário (padrão "brasilapi").
  companyRegistry?: TCompanyRegistryProvider;
  page?: IWorkspaceSignupPage;
  // Publica, sem login, a lista das lojas aprovadas (nome, logo, cor e endereço) para o site do produto (padrão false).
  // true mantém só a lista; o objeto (IPublicStoreDirectory) acrescenta a busca por categoria de produto.
  publicDirectory?: boolean | IPublicStoreDirectory;
  // Gera a tela "Minha assinatura" (padrão indefinido: sem a chave, o código gerado não muda).
  selfService?: IWorkspaceSelfService;
  // Cria a subconta de pagamento da empresa no cadastro (padrão indefinido: sem a chave, nada é criado).
  storePaymentAccount?: IStorePaymentAccount;
}

/**
 * Credenciais da empresa que cobra no Asaas. Vão para o .env do backend (ASAAS_API_KEY,
 * ASAAS_WEBHOOK_TOKEN, ASAAS_BASE_URL). Importe de constants/secrets.
 */
export interface IAsaasCredentials {
  apiKey: string;
  // Token que o Asaas envia nos webhooks, conferido em cada chamada.
  webhookToken: string;
  // Padrão https://api.asaas.com/v3 (sandbox: https://api-sandbox.asaas.com/v3).
  baseUrl?: string;
}
