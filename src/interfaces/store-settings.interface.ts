import type { IStyle } from "./project-style.interface";
import type { TRecipeStockStage } from "./recipe.interface";
import type { TStorePaymentChoice } from "./store-order.interface";

/**
 * Funcionalidades opcionais da loja (`skeleton` "ecommerce" ou "marketplace").
 * Cada uma tem duas camadas: `IProjectStore.features` decide se o código dela é
 * gerado, e o liga e desliga `<feature>Enabled` de `IStoreSettings` decide, com
 * a loja no ar, se ela aparece.
 */
export type TStoreFeature =
  | "whatsappButton"
  | "stockAvailability"
  | "cashDiscount"
  | "installments"
  | "favorites"
  | "blog"
  | "coupons"
  | "reviews"
  | "returns"
  | "openingHours"
  | "pickup"
  | "delivery"
  | "districtDelivery"
  | "payOnDelivery"
  | "itemNotes"
  | "productOptions"
  | "productVariants"
  | "stockReservation"
  | "attendees"
  | "tickets"
  | "productBadges"
  | "couponShowcase"
  | "collections"
  | "crossSell"
  | "loyalty"
  | "courierDelivery";

export type TStoreFeatureToggle = `${TStoreFeature}Enabled`;

/** Fontes oferecidas na configuração da loja (todas do Google Fonts). */
export type TStoreFont = "inter" | "poppins" | "nunito" | "montserrat" | "roboto" | "lato";

/** Arredondamento de cartões, botões e campos: reto, suave ou arredondado. */
export type TStoreRadius = "none" | "soft" | "rounded";

/** Dia da semana de um horário de funcionamento. */
export type TStoreWeekday = "sunday" | "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday";

/**
 * Um período aberto num dia, em "HH:MM" no fuso da loja. Fechar antes de abrir
 * (ex.: 18:00 às 02:00) é atravessar a meia-noite. Um dia pode ter vários
 * períodos (ex.: almoço e jantar).
 */
export interface IStoreOpeningHours {
  weekday: TStoreWeekday;
  opensAt: string;
  closesAt: string;
}

/**
 * Exceção ao horário de funcionamento numa data. O dia com exceção troca o
 * horário normal daquele dia da semana. Com closed true, a loja fica fechada o
 * dia todo e opensAt/closesAt não valem; com closed false (padrão), opensAt e
 * closesAt são obrigatórios. A data é AAAA-MM-DD e vale no fuso da loja
 * (timeZone). Várias linhas na mesma data são vários períodos do dia. Fechar
 * antes de abrir (ex.: 18:00 às 02:00) atravessa a meia-noite, e o período da
 * madrugada que vem do dia anterior continua valendo no dia com exceção.
 */
export interface IStoreSpecialDate {
  date: string;
  closed?: boolean;
  opensAt?: string;
  closesAt?: string;
}

/**
 * Bairro atendido pela entrega local, com taxa e prazo mostrado ao cliente.
 * @deprecated Use IStoreDeliveryArea (cidade e bairros). Continua só para ler
 * dados já salvos; o bairro antigo não tem cidade.
 */
export interface IStoreDeliveryDistrict {
  name: string;
  price: number;
  // Texto livre do prazo (ex.: "40 a 60 min").
  deliveryTime?: string;
}

/**
 * Área de entrega por cidade: uma linha por cidade atendida, com os bairros
 * dela e a taxa e o prazo que valem para todos eles. A mesma cidade pode
 * aparecer em mais de uma linha (taxas diferentes por grupo de bairros).
 */
export interface IStoreDeliveryArea {
  // Nome da cidade, como na base de cidades do backoffice.
  city: string;
  // UF da cidade (duas letras maiúsculas, ex.: "AL"): cidades de estados
  // diferentes têm o mesmo nome.
  state: string;
  // Bairros desta linha; pelo menos um. Pode ser um nome digitado quando a
  // base não traz os bairros da cidade.
  districts: string[];
  price: number;
  // Texto livre do prazo (ex.: "40 a 60 min"), para todos os bairros da linha.
  deliveryTime?: string;
}

/** Ponto da loja no mapa, marcado pela loja. É de onde parte o raio de busca de entregadores. */
export interface IStoreLocation {
  latitude: number;
  longitude: number;
}

/**
 * Busca de entregador pela loja (funcionalidade "courierDelivery"). O pedido de entrega é despachado, quando a loja
 * inicia o preparo, aos entregadores convidados por ela cuja posição atual está dentro do raio.
 */
export interface IStoreCourierSearch {
  // Raio, em quilômetros, das coordenadas da loja até a posição atual do entregador.
  radiusKm: number;
  // Minutos sem aceite até a loja ser avisada (padrão 10). A loja decide então ampliar o raio ou fazer a entrega própria.
  acceptTimeoutMinutes?: number;
}

/** Catálogo em grade de cartões ou em lista (foto pequena ao lado do nome). */
export type TStoreCatalogLayout = "grid" | "list";

/**
 * Proporção da foto no cartão do produto: "auto" mostra a foto inteira numa
 * área fixa (o padrão de sempre); as outras recortam a foto na proporção.
 */
export type TStoreImageAspect = "auto" | "square" | "landscape" | "portrait";

/**
 * Configuração da loja: identidade, visual, contato, dados legais, redes,
 * comercial e liga e desliga. É o registro único editado no Backoffice do
 * vendedor pelo módulo de rapida-projects `getStoreSettingsModule` (os nomes dos campos do
 * form são estas mesmas chaves) e também o formato dos valores iniciais em
 * `IProjectStore.defaults`.
 *
 * Logo e favicon não entram aqui: no Backoffice são uploads (`logo` e
 * `favicon` no form) e os valores iniciais continuam vindo de
 * `IFrontend.logoPath`/`IFrontend.faviconPath`.
 *
 * Cores sempre em hexadecimal de 6 dígitos ("#RRGGBB"); o gerador deriva as
 * tonalidades e as cores de contraste a partir delas.
 */
export interface IStoreSettings extends Partial<Record<Exclude<TStoreFeatureToggle, "districtDeliveryEnabled">, boolean>> {
  /**
   * @deprecated A entrega por bairro não tem mais liga e desliga: vale a
   * funcionalidade "districtDelivery" em IProjectStore.features e a lista
   * deliveryAreas. Continua aceito só para ler dados já salvos.
   */
  districtDeliveryEnabled?: boolean;
  name?: string;
  tagline?: string;

  primaryColor?: string;
  secondaryColor?: string;
  // Cor escura de cabeçalho, rodapé e botões principais.
  inkColor?: string;
  font?: TStoreFont;
  radius?: TStoreRadius;
  pageSize?: number;
  catalogLayout?: TStoreCatalogLayout;
  // Colunas da grade no computador; só vale com catalogLayout "grid".
  catalogColumns?: 2 | 3 | 4;
  productImageAspect?: TStoreImageAspect;

  // Somente dígitos, com DDI (ex.: "5582999999999").
  whatsappNumber?: string;
  phone?: string;
  email?: string;
  weekdayHours?: string;
  saturdayHours?: string;

  companyName?: string;
  cnpj?: string;
  address?: string;

  instagramUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
  youtubeUrl?: string;

  // Só têm efeito com as funcionalidades "cashDiscount" e "installments".
  cashDiscountPercent?: number;
  maxInstallments?: number;

  // Frete grátis a partir de um valor (subtotal dos itens), para a entrega por
  // bairro (deliveryAreas).
  freeShippingAbove?: number;

  // Só tem efeito com a funcionalidade "returns": dias, a partir da entrega,
  // em que o cliente pode pedir devolução ou troca (o CDC exige ao menos 7
  // para compra fora da loja física).
  returnWindowDays?: number;
  // events e services (Fase 5.6): o cliente pede o cancelamento até estas horas
  // antes da sessão (padrão STORE_CANCELLATION_DEADLINE_HOURS, 48).
  cancellationDeadlineHours?: number;

  // Só têm efeito com a funcionalidade "openingHours": fora dos períodos, ou
  // com ordersPaused, a loja não aceita pedidos (a API recusa e a vitrine
  // avisa). Sem períodos, a loja fica sempre aberta. timeZone é um fuso IANA
  // (padrão "America/Sao_Paulo"). weekdayHours e saturdayHours continuam como
  // texto de contato.
  openingHours?: IStoreOpeningHours[];
  // Só tem efeito com a funcionalidade "openingHours": datas de exceção e
  // horários especiais (feriado, evento, folga). A data com exceção troca o
  // horário normal daquele dia (ver IStoreSpecialDate).
  specialDates?: IStoreSpecialDate[];
  // Só tem efeito com a funcionalidade "pickup": endereço de retirada mostrado
  // ao cliente; vazio usa address.
  pickupAddress?: string;
  // Só tem efeito com a funcionalidade "courierDelivery": o ponto da loja no mapa e a busca de entregador.
  // No form de configuração da loja, o ponto é marcado por um elemento `mapPoint` com `name: "location"`.
  location?: IStoreLocation;
  courierSearch?: IStoreCourierSearch;
  // Só tem efeito com a funcionalidade "districtDelivery": cidades atendidas,
  // com os bairros, a taxa e o prazo de cada linha. A entrega é conferida por
  // cidade e bairro (a cidade vem do CEP do endereço); fora da lista não é
  // atendido. Com ela, o frete por faixa de CEP não é usado.
  deliveryAreas?: IStoreDeliveryArea[];
  // @deprecated Bairros sem cidade. Use deliveryAreas; continua só para ler
  // dados já salvos (a loja com dados antigos continua entregando).
  deliveryDistricts?: IStoreDeliveryDistrict[];
  // Valor mínimo dos itens (subtotal) para fechar o pedido; 0 ou vazio não
  // exige mínimo. Vale para toda loja com venda própria.
  minimumOrderValue?: number;
  // Somente pagamento na entrega ou na retirada, na maquininha ou em dinheiro (padrão false):
  // a loja deixa de oferecer o pagamento online. Só vale com payOnDeliveryEnabled ligado,
  // para a loja nunca ficar sem forma de pagamento.
  payOnDeliveryOnly?: boolean;
  // Formas de pagamento detalhadas que o cliente liga para o balcão, a mesa e o checkout
  // (Pagamentos por pedido, fase 1). Sem a lista, nenhuma forma detalhada aparece.
  paymentChoices?: TStorePaymentChoice[];
  // Formas da entrega que a loja liga (maquininha e dinheiro). Obrigatória quando o pagamento na entrega está ligado.
  deliveryPaymentChoices?: TStorePaymentChoice[];
  // Chave Pix da loja, usada pela forma "pixDirect" (sem taxa, com confirmação manual pelo vendedor).
  pixKey?: string;
  // Cidade de quem recebe no QR do Pix do balcão (Fase 6 do PDV); vazia usa "BRASIL".
  pixCity?: string;
  // Conta bancária da chave Pix (Fase 3 do PDV): a conta a receber do Pix direto nasce liquidada nela.
  pixBankAccountId?: string;
  // Conta do dinheiro (tipo "cash", Fase 3 do PDV): o pedido entregue pago em dinheiro entra como recebido nela.
  cashBankAccountId?: string;
  // Maquininha que sai com o entregador (acerto do entregador): o pedido pago no cartão na entrega usa esta,
  // sem perguntar a quem está no quadro; o caixa corrige no acerto, se o entregador usou outra.
  deliveryCardTerminalId?: string;
  // Etapa em que a ficha técnica baixa os insumos (Fase 5.2 do PDV). Padrão "preparing".
  recipeStockStage?: TRecipeStockStage;
  // Funcionalidade "stockReservation": por quantos minutos o pedido aguardando
  // pagamento segura o estoque (de 5 a 60). Vencido o prazo, o pedido é
  // cancelado, o link de pagamento expira e a quantidade volta. Sem o campo,
  // vale o padrão do segmento (STORE_SEGMENT_RESERVATION_MINUTES).
  reservationMinutes?: number;
  // Fuso horário da loja, em formato IANA, de uma lista dos fusos do Brasil
  // (America/Sao_Paulo, America/Manaus, America/Fortaleza, America/Recife,
  // America/Bahia, America/Belem, America/Cuiaba, America/Campo_Grande,
  // America/Rio_Branco, America/Noronha ...). Vazio usa "America/Sao_Paulo".
  // Vale para openingHours e specialDates.
  timeZone?: string;
  ordersPaused?: boolean;

  // Páginas institucionais e legais, em HTML (editor de texto rico). Cada
  // página só é publicada, com link no rodapé, quando tem texto. O contato usa
  // os campos de contato acima.
  aboutText?: string;
  privacyPolicyText?: string;
  termsText?: string;
  returnsPolicyText?: string;
  // Texto do aviso de cookies; sem ele, o aviso não aparece.
  cookieNoticeText?: string;

  // Home: banners do carrossel (na ordem), benefícios e produtos em destaque
  // (ids dos produtos do vendedor). Sem banners nem benefícios, a vitrine usa
  // os textos padrão.
  banners?: IStoreBanner[];
  benefits?: IStoreBenefit[];
  featuredProductIds?: string[];
}

/** Banner do carrossel da home. */
export interface IStoreBanner {
  // URL da imagem (upload no Backoffice).
  image?: string;
  title: string;
  subtitle?: string;
  // Destino do botão: caminho da loja (ex.: "/busca?categoria=blu-ray") ou URL.
  linkUrl?: string;
  linkLabel?: string;
}

/** Benefício mostrado na home (ex.: "Frete grátis acima de R$ 300"). */
export interface IStoreBenefit {
  // Nome de um ícone Lucide (ex.: "truck", "shield-check").
  icon?: string;
  title: string;
  text?: string;
}

/**
 * Segmento da loja. Escolhe os padrões do segmento: textos, funcionalidades
 * ligadas, rótulos do andamento do pedido e etapas do checkout. Cada
 * funcionalidade continua podendo ser ligada ou desligada em `features`.
 * - "retail": produtos com envio (o comportamento de sempre).
 * - "food": cardápio, com entrega local ou retirada.
 * - "services": serviços e passeios com data.
 * - "events": shows e teatro, com sessões e ingressos.
 */
export type TStoreSegment = "retail" | "food" | "services" | "events";

/**
 * Configuração da loja no projeto da própria loja (`IProject.store`).
 *
 * A loja lê a configuração salva no Backoffice do vendedor em
 * `IMarketplace.storeSettingsEndpoint`; `defaults` vale até a primeira
 * gravação e como reserva se a leitura falhar.
 */
export interface IProjectStore {
  // Um segmento por loja; só vale para skeleton "ecommerce"/"marketplace".
  // Sem ele, a loja se comporta como "retail".
  segment?: TStoreSegment;
  // Funcionalidades opcionais geradas. Sem a lista, vale o padrão do segmento
  // (STORE_SEGMENT_DEFAULT_FEATURES); sem segmento, nenhuma é gerada. Passe a
  // mesma lista (storeFeaturesOf) para getStoreSettingsModule no Backoffice do
  // vendedor, para o form só mostrar o liga e desliga do que a loja tem.
  features?: TStoreFeature[];
  defaults?: IStoreSettings;
  // Desliga o pagamento online: a loja só recebe na entrega ou na retirada, seja qual for a
  // configuração salva, e o servidor recusa o pedido online. Exige a funcionalidade "payOnDelivery".
  // Passe o mesmo valor para getStoreSettingsModule, que trava os interruptores no Backoffice.
  payOnDeliveryOnlyLocked?: boolean;
}

/**
 * Prévia da loja dentro de uma aba do form de configuração (IFormTab.tabs[].storefrontPreview).
 * Descreve a loja que lê aquela configuração, para a prévia partir dos mesmos
 * valores iniciais, cores, textos e funcionalidades que a loja real.
 */
export interface IStorefrontPreview {
  // Título do projeto da loja: nome mostrado enquanto "name" não é preenchido.
  title: string;
  skeleton?: "ecommerce" | "marketplace";
  // O mesmo IProject.store e IProject.styles do projeto da loja.
  store?: IProjectStore;
  styles?: IStyle[];
  // Arquivo da logo da loja (o mesmo de IFrontend.logoPath dela), usado sem logo enviada.
  logoPath?: string;
  // A loja tem login: mostra "Minha conta" e "Meus pedidos". Padrão true.
  hasAccount?: boolean;
  // APIs do backoffice do vendedor de onde a prévia lê os produtos cadastrados.
  // Padrões: "/products" e "/product-selling-settings".
  productsEndpoint?: string;
  sellingSettingsEndpoint?: string;
  // Sem ele, o menu da prévia não mostra categorias.
  categoriesEndpoint?: string;
}
