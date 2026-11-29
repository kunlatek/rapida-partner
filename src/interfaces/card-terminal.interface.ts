import type { TStorePaymentChoice } from "./store-order.interface";

/** Formas que passam na maquininha e geram conta a receber com taxa e prazo (Fase 3 do PDV). */
export type TCardTerminalModality = Extract<TStorePaymentChoice, "debitCard" | "creditCard" | "pixTerminal">;

/**
 * Maquininha da loja (Fase 3 do PDV). Uma loja pode ter várias (ex.: Stone no balcão, Cielo na entrega).
 * Cada modalidade tem a taxa em % e o prazo de recebimento em dias corridos (D+N). Sem taxa, vale 0;
 * sem prazo, vale D+0. bankAccountId é a conta onde a adquirente deposita.
 * Crédito é só à vista nesta fase: parcelado fica para depois, sem quebrar este formato.
 */
export interface ICardTerminal {
  name: string;
  acquirer?: string;
  bankAccountId: string;
  isActive?: boolean;
  debitFeePercent?: number;
  debitSettlementDays?: number;
  creditFeePercent?: number;
  creditSettlementDays?: number;
  pixFeePercent?: number;
  pixSettlementDays?: number;
}

/** Taxa e prazo de uma modalidade da maquininha. */
export interface ICardTerminalRate {
  feePercent: number;
  settlementDays: number;
}

/** De onde veio a conta a receber: lançada à mão ou gerada pelo pedido entregue (PDV). */
export type TReceivableOrigin = "manual" | "storeOrder";

/**
 * Campos novos e opcionais da conta a receber (payableReceivableAccount), preenchidos só pelo sistema
 * quando a conta nasce de um pedido entregue. Conta com origin "storeOrder" não é editável à mão:
 * o acerto é pelo pedido (cancelar estorna).
 * - grossAmount: valor do pedido; feeAmount: taxa da maquininha; netAmount: o que cai na conta.
 * - A taxa entra como desconto na baixa: a baixa quita grossAmount com financeAmount = netAmount.
 */
export interface IStoreOrderReceivableFields {
  origin?: TReceivableOrigin;
  storeOrderId?: string;
  paymentChoice?: TStorePaymentChoice;
  cardTerminalId?: string;
  grossAmount?: number;
  feeAmount?: number;
  netAmount?: number;
  nsu?: string;
}

/**
 * Lançamento automático na conta a receber (Fase 3 do PDV), declarado no módulo das maquininhas
 * (IModule.storeReceivables). Exige o quadro de pedidos (storeOrdersBoard), o módulo financeiro e
 * flows.authentication + flows.permission. revenueCategoryName: categoria financeira das contas geradas
 * (criada se não existir; padrão "Vendas da loja").
 */
export interface IStoreReceivables {
  revenueCategoryName?: string;
}
