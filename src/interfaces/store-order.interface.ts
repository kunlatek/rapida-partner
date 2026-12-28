import type { IServiceSpot } from "./service-tab.interface";
import type { IStoreOrderPayment, TStoreSalesChannel } from "./counter.interface";
import type { TStoreOptionGroupKind } from "./store-option.interface";

/**
 * Andamento da entrega de um pedido no vendedor. O pagamento continua sendo da
 * loja; separação, envio e rastreio são do vendedor (módulo de rapida-projects
 * getStoreOrdersModule).
 */
export type TStoreOrderFulfillmentStatus = "received" | "preparing" | "shipped" | "delivered" | "cancelled";

/** Quem leva o pedido de app de entrega: o entregador do app ("platform") ou o da loja ("store"). */
export type TStoreOrderCourier = "platform" | "store";

/**
 * Andamento da entrega por entregador da loja (funcionalidade "courierDelivery"), à parte do andamento do pedido
 * (TStoreOrderFulfillmentStatus), que não muda. "searching": despachado e esperando aceite; "unassigned": ninguém
 * aceitou no prazo e a loja foi avisada; "accepted", "pickedUp" e "delivered": os passos do entregador.
 */
export type TStoreOrderCourierStatus = "searching" | "unassigned" | "accepted" | "pickedUp" | "delivered";

/** Pedido do cliente feito no app de entrega, esperando a loja aprovar ou recusar. */
export interface IStoreOrderExternalRequest {
  kind: "cancel" | "refund";
  // Id do pedido no app (texto, 64 bits).
  applyId: string;
  reason?: string;
  // Motivos que o app aceita na recusa.
  refuseReasons?: { id: string; text: string }[];
  requestedAt: string;
}

/** Aviso ao app de entrega que falhou: qual (ex.: "ready", "cancel") e a mensagem do app. */
export interface IStoreOrderExternalSyncError {
  action: string;
  message: string;
  at: string;
}

/**
 * Negociação aberta pelo cliente no iFood (HANDSHAKE_DISPUTE): a loja aceita, recusa ou faz uma contraproposta
 * até expiresAt; sem resposta, vale timeoutAction. result chega quando o app encerra a negociação.
 */
export interface IStoreOrderExternalDispute {
  disputeId: string;
  // Ex.: "CANCELLATION", "PARTIAL_CANCELLATION", "PROPOSED_AMOUNT_REFUND", "PROPOSED_ADDITIONAL_TIME".
  action: string;
  message?: string;
  expiresAt: string;
  timeoutAction?: string;
  // Fotos enviadas pelo cliente (endereços no app, que exigem autenticação).
  evidences?: string[];
  alternatives?: IStoreOrderDisputeAlternative[];
  // Motivos que o app aceita para a loja concordar com o cancelamento (cancelamento por atraso).
  acceptReasons?: string[];
  // Preenchidos quando a loja responde e quando o app encerra.
  answeredAt?: string;
  result?: string;
}

/** Contraproposta que o app oferece: reembolso de um valor ou mais prazo. */
export interface IStoreOrderDisputeAlternative {
  id: string;
  type: string;
  amount?: number;
  // Prazos a mais que a loja pode oferecer, em minutos.
  minutes?: number[];
  reasons?: string[];
}

/** Cupom do app de entrega: o valor e quem paga o desconto. */
export interface IStoreOrderExternalBenefit {
  value: number;
  sponsor: "platform" | "store";
}

/** Janela de entrega do pedido agendado no app. */
export interface IStoreOrderScheduledWindow {
  start: string;
  end: string;
}

/** Como o cliente recebe o pedido: entrega no endereço ou retirada na loja. */
export type TStoreDeliveryMethod = "delivery" | "pickup";

/** Como o cliente paga: online (Mercado Pago) ou na entrega/retirada. */
export type TStorePaymentMethod = "online" | "onDelivery";

/**
 * Forma de pagamento detalhada escolhida no pedido (balcão, mesa ou checkout).
 * Só aparecem as formas que o cliente ligou em IStoreSettings.paymentChoices.
 * - "debitCard" e "creditCard": na maquininha.
 * - "pixTerminal": Pix na maquininha (com taxa e prazo D+0).
 * - "pixDirect": Pix direto para a chave da loja (IStoreSettings.pixKey), sem taxa.
 * - "cash": dinheiro, com troco em changeFor.
 */
export type TStorePaymentChoice = "debitCard" | "creditCard" | "pixTerminal" | "pixDirect" | "cash";

/**
 * Destino do pedido na mesa: comer no local ou levar para casa. Obrigatório
 * no checkout da mesa; sem ele o pedido não é confirmado.
 */
export type TStoreConsumptionMode = "dineIn" | "takeaway";

/**
 * Meio do pagamento online, informado pelo Mercado Pago (Fase 8.1), para o
 * vendedor ver "Pago no Pix" ou "Pago no cartão". Veja storeOnlinePaymentTypeOf.
 */
export type TStoreOnlinePaymentType = "pix" | "creditCard" | "debitCard" | "boleto" | "accountMoney" | "other";

/**
 * Escolha do cliente numa linha do pedido (ex.: grupo "Ponto da carne", opção
 * "Mal passado"). Com a funcionalidade "productOptions", vem de IStoreOption.
 */
export interface IStoreOrderItemSelection {
  group: string;
  option: string;
  // Quanto esta escolha muda o preço unitário, em reais, por unidade escolhida:
  // positivo é acréscimo, negativo é desconto (ex.: meia-entrada); 0 ou vazio quando não muda.
  priceDelta?: number;
  // Id da opção (IStoreOption) e quantas vezes foi escolhida (padrão 1).
  optionId?: string;
  quantity?: number;
  // Tipo do grupo (IStoreOptionGroup.kind); o quadro do vendedor pinta a etiqueta por ele.
  kind?: TStoreOptionGroupKind;
}

/**
 * Escolha de uma linha do pedido como o vendedor recebe (Fase 8.1). Os forms
 * do vendedor não guardam lista dentro de lista, então as escolhas de todas as
 * linhas vêm numa lista só do pedido, com itemIndex (posição em items, a partir de 0).
 */
export interface IStoreOrderSelectionLine {
  itemIndex: number;
  group: string;
  option: string;
  kind?: TStoreOptionGroupKind;
  quantity?: number;
  // Insumo da opção e quanto sai por unidade escolhida, como estavam na venda (IProductOptionLink.supplyQuantity).
  // O backend do vendedor baixa supplyQuantity × quantity × quantidade da linha na etapa da ficha técnica.
  supplyProductId?: string;
  supplyQuantity?: number;
}

/** Titular de um ingresso (events) ou participante de um passeio (services), Fase 5.3. */
export interface IStoreOrderAttendee {
  name: string;
  // CPF, só dígitos: obrigatório em events e, em services, na meia-entrada.
  document?: string;
}

/**
 * Ingresso ou voucher (Fase 5.4): um por titular (ou por unidade, sem
 * titulares), emitido quando o pagamento é aprovado. code é assinado pela loja
 * (não é o id do pedido) e vai no QR; usedAt marca a entrada (Fase 5.5).
 */
export interface IStoreTicket {
  code: string;
  productId: string;
  name: string;
  attendeeName?: string;
  halfPrice?: boolean;
  usedAt?: string;
  // Quem conferiu a entrada.
  usedBy?: string;
}

export interface IStoreOrderItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  // Escolhas e observação do cliente nesta linha. Duas linhas do mesmo produto
  // com escolhas ou observação diferentes são linhas separadas.
  selections?: IStoreOrderItemSelection[];
  // Observação do cliente (funcionalidade "itemNotes"), até STORE_ITEM_NOTE_MAX_LENGTH caracteres.
  note?: string;
  // Escolhas em texto para o vendedor (ex.: "Adicionais: Bacon ×2, Queijo").
  selectionsSummary?: string;
  // Titulares ou participantes em texto para o vendedor (ex.: "Ana Souza (CPF 123.456.789-09); Bruno Lima").
  attendeesSummary?: string;
}

/**
 * Pedido aprovado que a loja envia ao vendedor por IMarketplace.storeOrdersEndpoint.
 * Os campos são os nomes do form do módulo de rapida-projects.
 */
export interface IStoreOrder {
  // Id do pedido na loja; um pedido por storeOrderId.
  storeOrderId: string;
  storeName?: string;
  customerName?: string;
  customerEmail?: string;
  // Telefone do cliente, só dígitos com DDD (Fase 8.1), para o WhatsApp do pedido.
  customerPhone?: string;
  items: IStoreOrderItem[];
  // Fidelidade (funcionalidade "loyalty", Fase 7.3): nível do cliente no
  // fechamento e o desconto que ele deu (já somado em discount).
  loyaltyTierName?: string;
  loyaltyDiscount?: number;
  // Endereço de entrega, em campos próprios (os forms não aninham objetos).
  addressZipCode?: string;
  addressStreet?: string;
  addressNumber?: string;
  addressComplement?: string;
  addressDistrict?: string;
  addressCity?: string;
  addressState?: string;
  addressCountry?: string;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  currency: string;
  status: TStoreOrderFulfillmentStatus;
  // Padrão "delivery". Na retirada não há endereço, e "shipped" quer dizer
  // pronto para retirar.
  deliveryMethod?: TStoreDeliveryMethod;
  // Bairro escolhido na entrega por bairro (funcionalidade "districtDelivery").
  deliveryDistrict?: string;
  // Padrão "online". Com "onDelivery", o pedido chega confirmado e sem
  // pagamento: changeFor é o valor para o troco, e o vendedor marca
  // paymentReceived quando receber.
  paymentMethod?: TStorePaymentMethod;
  // Forma detalhada escolhida (Pagamentos por pedido, fase 1); vazio em pedidos anteriores.
  paymentChoice?: TStorePaymentChoice;
  // Destino na mesa (fase 1): vazio fora da mesa.
  consumptionMode?: TStoreConsumptionMode;
  // Maquininha em que o pagamento passou, escolhida ao confirmar a entrega (Fase 3 do PDV), e o NSU do comprovante.
  cardTerminalId?: string;
  nsu?: string;
  // Conta a receber gerada quando o pedido foi entregue (Fase 3 do PDV); voltar da entrega ou cancelar a estorna.
  receivableAccountId?: string;
  // Acerto do entregador no caixa: quando o caixa conferiu a forma e a maquininha e recebeu o dinheiro, em qual
  // turno e por quem. Vazio enquanto o pedido pago na entrega ou na retirada não foi acertado.
  deliverySettledAt?: string;
  deliverySettledShiftId?: string;
  deliverySettledBy?: string;
  // Saídas de estoque dos insumos da ficha técnica (Fase 5.2 do PDV); cancelar ou voltar antes da etapa estorna.
  recipeStockOutIds?: string[];
  // Venda do balcão (Fase 6): entra no quadro em "Recebido" e segue o mesmo fluxo, mas já paga. payments lista
  // as formas (venda dividida), changeGiven o troco, discount o desconto aplicado, cashShiftId o turno do caixa
  // e receivableAccountIds as contas a receber (uma por pagamento); cancelar estorna.
  salesChannel?: TStoreSalesChannel;
  // Pedido de app de entrega (salesChannel "food99" ou "ifood"): o id do pedido no app (texto: a 99 usa 64 bits),
  // o número do dia no app, o código que o entregador do app informa na retirada e quem entrega.
  externalOrderId?: string;
  externalOrderIndex?: number;
  pickupCode?: string;
  courier?: TStoreOrderCourier;
  // Entrega por entregador da loja (funcionalidade "courierDelivery"). courierId é o entregador que aceitou;
  // deliveryCode é o código de 4 dígitos que só o cliente vê e o entregador digita ao entregar. Sem o código, a
  // loja confirma a entrega e deliveryReleasedBy guarda quem liberou.
  courierStatus?: TStoreOrderCourierStatus;
  courierId?: string;
  courierName?: string;
  courierDispatchedAt?: string;
  courierAcceptedAt?: string;
  courierPickedUpAt?: string;
  deliveryCode?: string;
  deliveryConfirmedAt?: string;
  deliveryReleasedBy?: string;
  // Quando o pedido foi aceito no app (sozinho ou pelo atendente); vazio = esperando aceite.
  externalAcceptedAt?: string;
  // Pedido do cliente no app ainda sem resposta da loja (cancelamento ou reembolso).
  externalRequest?: IStoreOrderExternalRequest;
  // Último aviso ao app que falhou (ex.: "pronto" recusado), para o quadro mostrar "Tentar de novo".
  externalSyncError?: IStoreOrderExternalSyncError;
  // Número do pedido mostrado no app (o iFood usa texto), negociação em aberto, cupons com quem paga,
  // quando a loja pediu o cancelamento (vale só quando o app confirma) e se é um pedido de teste do app.
  externalDisplayId?: string;
  externalDispute?: IStoreOrderExternalDispute;
  externalBenefits?: IStoreOrderExternalBenefit[];
  externalCancelRequestedAt?: string;
  // Prazo do app para confirmar o pedido (o iFood dá 8 minutos).
  externalConfirmBy?: string;
  externalTest?: boolean;
  // CPF ou CNPJ informado no app para a nota, bandeira do cartão e janela do pedido agendado.
  customerDocument?: string;
  cardBrand?: string;
  scheduledWindow?: IStoreOrderScheduledWindow;
  // Dinheiro em espécie que o entregador do app adiantou à loja (pedido em dinheiro com entregador do app) e quando
  // a loja confirmou o recebimento (entra no turno aberto do caixa).
  cashAdvance?: number;
  cashAdvanceConfirmedAt?: string;
  payments?: IStoreOrderPayment[];
  changeGiven?: number;
  cashShiftId?: string;
  receivableAccountIds?: string[];
  // Pedido do atendente (Fase 7): a mesa ou comanda e a conta aberta que junta os pedidos até o pagamento.
  serviceSpot?: IServiceSpot;
  serviceTabId?: string;
  // Foto do custo na entrega (Fase 5.3 do PDV): custo unitário de cada produto (ficha técnica ou custo médio de
  // compra) na hora da entrega, usado pelo relatório de CMV. null quando o custo não era conhecido.
  itemCosts?: { productId: string; unitCost: number | null }[];
  costSnapshotAt?: string;
  changeFor?: number;
  paymentReceived?: boolean;
  // Meio do pagamento online (Fase 8.1); vazio no pagamento na entrega.
  onlinePaymentType?: TStoreOnlinePaymentType;
  // Reserva de estoque (Fase 4.3): pago depois da reserva vencer, ou acima do
  // estoque. O vendedor decide: manter, trocar (ex.: de sessão) ou estornar no
  // painel do Mercado Pago; o estorno cancela o pedido na loja.
  overCapacity?: boolean;
  trackingCode?: string;
  trackingUrl?: string;
  notes?: string;
  // Quando o vendedor abriu ou mexeu no pedido pela primeira vez (Fase 8.1); sem ele, o quadro mostra "NOVO".
  seenAt?: string;
  // Escolhas de cada linha, para as etiquetas do quadro (Fase 8.1); selectionsSummary continua em cada item.
  itemSelections?: IStoreOrderSelectionLine[];
  // Ingressos do pedido (Fase 5.4), enviados pela loja; a conferência na entrada (5.5) marca usedAt.
  tickets?: IStoreTicket[];
}
