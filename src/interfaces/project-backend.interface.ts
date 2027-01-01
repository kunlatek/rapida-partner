import type { IFormAutocomplete } from "./form-autocomplete.interface";
import type { IList } from "./list.interface";
import type { ITrustedCaller } from "./trusted-caller.interface";
import type { ICourierApp } from "./courier-app.interface";
import type { IReferralSourceIntegration } from "./referral-source.interface";
import type { IScheduledJob } from "./scheduled-job.interface";
import type { IFood99Credentials, IIfoodCredentials } from "./sales-channel.interface";
import type { IAsaasCredentials } from "./workspace-signup.interface";
import type { TTranslatable } from "./translatable.interface";

interface IDatabase {
  provider: "mongodb";
  connectionString: string;
  credentials: {
    username: string;
    password: string;
    host: string;
    databaseName: string;
    port?: number;
  };
}

interface IStorage {
  provider: "gcs" | "s3";
  publicBucketName: string;
  privateBucketName: string;
  credentials: {
    projectId: string;
    privateKey: string;
    clientEmail: string;
  };
}

interface ILogging {
  discordWebhookUrl?: string;
}

interface IWhatsapp {
  whatsappToken: string;
  whatsappPhoneNumberId: string;
  whatsappVerifyToken: string;
  whatsappBusinessAccountId: string;
  whatsappAppSecret?: string;
}

interface ITelegram {
  // Token do bot criado no BotFather. Importe de constants/secrets.
  telegramBotToken: string;
}

interface IEmail {
  smtpUser?: string;
  smtpPass?: string;
  smtpFrom?: string;
}

export interface IStoreDirectory {
  // Título e texto de apresentação da página principal (padrão: o título do projeto, sem descrição).
  title?: TTranslatable;
  description?: TTranslatable;
  // Mostra a busca por categoria de produto (padrão true).
  categorySearch?: boolean;
}

interface IMarketplace {
  paymentGateways: IPaymentGateway[];
  productsAutocomplete: IFormAutocomplete;
  stockInEndpoint: string;
  stockOutEndpoint: string;
  productBaseUrl: string;
  // Endpoint, na mesma base de productBaseUrl, das configurações de venda dos
  // produtos (productId, price, isActive). Quando presente, o preço de venda
  // vem daqui e o backend calcula o valor do pedido; sem ele, usa product.price.
  productSellingSettingsEndpoint?: string;
  // Endpoint, na mesma base de productBaseUrl, da configuração da loja
  // (IStoreSettings) salva no Backoffice do vendedor pelo módulo de rapida-projects
  // getStoreSettingsModule. Sem ele, a loja usa só IProject.store.defaults.
  storeSettingsEndpoint?: string;
  // Workspace do vendedor (dono dos dados). A loja só lê produtos, preços e
  // estoque desse workspace e grava nele as movimentações de estoque.
  sellerWorkspaceId?: string;
  // Uma loja só atende várias empresas: a empresa de cada requisição vem do nome da loja
  // (cabeçalho x-store-slug), resolvido no backoffice do cadastro de empresas, e não de
  // sellerWorkspaceId, que não precisa ser declarado. Exige strictWorkspaceIsolation.
  multiStore?: boolean;
  // Pedido na mesa pelo QR code: a loja ganha a tela /mesa/<código>, que repassa o pedido ao vendedor
  // (que declara cashShift.tableOrdering). Exige sellerServiceAuth e sellerWorkspaceId ou multiStore.
  tableOrdering?: boolean;
  // Cardápio em inglês e espanhol: a loja lê nameEnUs, nameEsEs, descriptionEnUs e descriptionEsEs dos produtos,
  // categorias e adicionais do vendedor e mostra no idioma do cliente. Sem a tradução, mostra o original.
  menuTranslations?: boolean;
  // A loja que já existia antes das várias lojas: quem entra por um endereço antigo
  // (sem /loja/nome) é levado para ela.
  defaultStoreSlug?: string;
  // Página principal da plataforma, na raiz do site da loja: lista as lojas e permite buscar por categoria
  // de produto antes de entrar numa. Só vale com multiStore e sem defaultStoreSlug; sem ela, a raiz mostra
  // "Loja não encontrada". As categorias vêm de flows.workspaceSignup.publicDirectory (IPublicStoreDirectory).
  directory?: IStoreDirectory;
  // Pagamento antecipado com divisão por loja. Exige multiStore, IBackend.asaas (a cobrança é criada na conta da
  // plataforma) e paymentGateways com "asaas", sem "mercadoPago", que usa um único token e não divide. A subconta de
  // cada loja é criada no cadastro de empresas, que fica no projeto do backoffice (flows.workspaceSignup.storePaymentAccount).
  // Sem este campo, o pagamento segue como hoje.
  paymentSplit?: IMarketplacePaymentSplit;
  // Identidade da loja como chamador confiável do vendedor (RFC 7523). O
  // vendedor declara a mesma loja em IBackend.trustedCallers.
  sellerServiceAuth?: ISellerServiceAuth;
  // App do entregador (skeleton "courier") que a loja avisa ao despachar um pedido e cujo JWT ela aceita nas rotas
  // do entregador. Só tem efeito com a funcionalidade "courierDelivery". Sem ele, a loja não muda.
  courierApp?: ICourierApp;
  // Campos fixos da saída de estoque gravada no vendedor a cada venda aprovada
  // (ex.: stockOutType, hasSerialNumber, responsibleId da pessoa padrão).
  stockOutDefaults?: Record<string, string | number | boolean>;
  // Saldo já somado no vendedor: agregações (IPublicContract.aggregations) das
  // entradas e das saídas de estoque agrupadas por productId, somando
  // inputQuantity e outputQuantity. Com os dois, a loja deixa de ler todas as
  // movimentações (ex.: "/stock-ins/aggregations/balance").
  stockInAggregateEndpoint?: string;
  stockOutAggregateEndpoint?: string;
  // Pedidos enviados ao vendedor (módulo de rapida-projects getStoreOrdersModule, contrato
  // público com access "trustedCallers"). A loja cria o pedido aprovado e lê
  // dali o andamento da entrega (em separação, enviado, entregue, rastreio).
  storeOrdersEndpoint?: string;
  // Categorias e marcas do vendedor, para menu, filtros e navegação da vitrine.
  categoriesEndpoint?: string;
  brandsEndpoint?: string;
  // Em que campo do produto do vendedor está cada informação usada pela
  // vitrine. O gerador tem um padrão para cada campo omitido.
  productFieldMap?: IMarketplaceProductFieldMap;
  // Cupons do vendedor (módulo de rapida-projects getStoreCouponsModule, funcionalidade
  // "coupons"). A loja valida o código e desconta no servidor.
  couponsEndpoint?: string;
  // Avaliações (módulo de rapida-projects getStoreReviewsModule, funcionalidade
  // "reviews"). A loja cria a avaliação de quem recebeu o pedido e lê as
  // aprovadas; a nota média vem da agregação "<endpoint>/aggregations/rating".
  reviewsEndpoint?: string;
  // Pedidos de devolução e troca (módulo de rapida-projects getStoreReturnsModule,
  // funcionalidade "returns").
  returnsEndpoint?: string;
  // Artigos do blog (módulo de rapida-projects getStoreBlogModule, funcionalidade "blog").
  blogPostsEndpoint?: string;
  // Grupos de opções e opções dos produtos (módulo de rapida-projects
  // getStoreOptionsModule, funcionalidade "productOptions"). Cada produto lista
  // as opções que oferece em productOptions da configuração de venda.
  optionGroupsEndpoint?: string;
  optionsEndpoint?: string;
  // Selos dos produtos (módulo de rapida-projects getStoreBadgesModule,
  // funcionalidade "productBadges"): o cadastro IStoreBadge. Cada produto aponta
  // os selos em badgeIds da configuração de venda, por isso exige também
  // productSellingSettingsEndpoint.
  badgesEndpoint?: string;
  // Coleções da home (módulo de rapida-projects getStoreCollectionsModule,
  // funcionalidade "collections"): o cadastro IStoreCollection.
  collectionsEndpoint?: string;
  // Fidelidade (módulo de rapida-projects getStoreLoyaltyModule, funcionalidade
  // "loyalty"): níveis (IStoreLoyaltyTier) e vantagens (IStoreLoyaltyBenefit).
  loyaltyTiersEndpoint?: string;
  loyaltyBenefitsEndpoint?: string;
}

export interface IMarketplaceProductFieldMap {
  // Referência à categoria (padrão "categoryId").
  category?: string;
  // Referência à marca (padrão "brandId").
  brand?: string;
  // Lista de tags (padrão "productsTags").
  tags?: string;
  // Modelo (padrão "productModel").
  model?: string;
  // Peso e medidas, usados por cotação de frete por transportadora.
  weight?: string;
  height?: string;
  width?: string;
  length?: string;
  // Lista de propriedades da ficha técnica (padrão "othersProperties").
  properties?: string;
  // Variação como produto filho (funcionalidade "productVariants"): referência
  // ao pai (padrão "parentProductId"), atributos do filho (padrão
  // "variantAttributes") e se a combinação está ativa (padrão "isVariantActive").
  parent?: string;
  variantAttributes?: string;
  variantActive?: string;
}

export interface ISellerServiceAuth {
  // Valor da claim "iss"; deve bater com ITrustedCaller.issuer no vendedor.
  issuer: string;
  // Valor da claim "aud"; deve bater com ITrustedCaller.audience no vendedor.
  audience: string;
  // Chave privada RSA (PEM) com que a loja assina o token de serviço.
  privateKey: string;
  // "kid" publicado no JWKS da loja; padrão "store-key".
  keyId?: string;
}

interface IService {
  paymentGateways: IPaymentGateway[];
  appointmentList: IList;
  availabilityScheduleList: IList;
  appointmentByAiList?: IList;
}

export interface IPaymentGateway {
  provider: "mercadoPago" | "asaas";
}

/**
 * Pagamento antecipado com divisão entre as lojas de um marketplace (várias lojas). Cada loja recebe a sua parte
 * na subconta criada no cadastro da empresa (IWorkspaceSignup.storePaymentAccount, no projeto do backoffice). A plataforma não cobra
 * comissão por pedido: ela vive da assinatura.
 */
export interface IMarketplacePaymentSplit {
  // Gateway que divide o pagamento. Hoje só "asaas"; as credenciais vão em IBackend.asaas.
  provider: "asaas";
  // Quem paga a taxa do gateway (Pix e cartão). Hoje só "store": a taxa sai da parte da loja.
  feePayer: "store";
  // Estorno de pedido já pago: a loja decide e só pode estornar até o início do preparo (antes de "preparing").
  refund: { decidedBy: "store"; until: "preparing" };
}

export interface IBackend {
  environment: string;
  baseUrl: string;
  isActiveEnvironment: boolean;
  framework: "nest";
  database: IDatabase;
  jwtSecret: string;
  trustedCallers?: ITrustedCaller[];
  storage?: IStorage;
  logging?: ILogging;
  // Liga os fluxos de WhatsApp do backend Nest (webhooks, envio, grupos,
  // permissão whatsapp-flows) e o monitoramento de custo. Não use para o
  // agente de IA: as credenciais dele vão em aiAgentWhatsapp.
  whatsapp?: IWhatsapp;
  // Credenciais do WhatsApp que o agente de IA usa (aiAgentConfig com o
  // mensageiro "whatsapp"). Não geram os fluxos de WhatsApp do backend, só o
  // monitoramento de custo. Sem este campo, o agente ainda lê backend.whatsapp
  // (com aviso), o que também liga os fluxos do backend.
  aiAgentWhatsapp?: IWhatsapp;
  // Só para o agente de IA com o mensageiro "telegram"
  // (aiAgentConfig.infrastructure.messengers). Vai para TELEGRAM_BOT_TOKEN do
  // .env do agente; o backend Nest não usa.
  telegram?: ITelegram;
  email?: IEmail;
  // Credenciais do integrador na 99Food (salesChannels.food99 num módulo). Vão para FOOD99_APP_ID,
  // FOOD99_APP_SECRET e FOOD99_BASE_URL do .env do backend. Importe de constants/secrets.
  food99?: IFood99Credentials;
  // Credenciais do integrador no iFood (salesChannels.ifood num módulo). Vão para IFOOD_CLIENT_ID,
  // IFOOD_CLIENT_SECRET, IFOOD_APP_TYPE e IFOOD_BASE_URL do .env do backend. Importe de constants/secrets.
  ifood?: IIfoodCredentials;
  // Credenciais do Asaas para a assinatura de flows.workspaceSignup. Vão para ASAAS_API_KEY,
  // ASAAS_WEBHOOK_TOKEN e ASAAS_BASE_URL do .env do backend. Importe de constants/secrets.
  asaas?: IAsaasCredentials;
  marketplace?: IMarketplace;
  /**
   * @experimental o gerador trata o skeleton "service" como backoffice e não lê IBackend.service
   * (ver `src/utils/support-matrix.ts`); a montagem avisa e segue.
   */
  service?: IService;
  // Só para skeleton "referralCommerce": uma entrada por fonte de afiliado.
  referralSources?: IReferralSourceIntegration[];
  // Frequência dos jobs agendados que o skeleton/funcionalidade gera.
  scheduledJobs?: IScheduledJob[];
  mercadoPagoIntegration?: {
    publicKey?: string;
    accessToken?: string;
    appId?: string;
    userId?: string;
    testUserId?: string;
    password?: string;
    verificationCode?: string;
    testSellerSettings?: {
      userId: string;
      user: string;
      password: string;
      verificationCode: string;
    };
    testBuyerSettings?: {
      userId: string;
      user: string;
      password: string;
      verificationCode: string;
    };
  };
}
