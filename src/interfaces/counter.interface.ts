import type { TServiceMode } from "./service-tab.interface";
import type { TStorePaymentChoice } from "./store-order.interface";

/** Canal da venda: loja online (padrão), balcão (PDV, Fase 6) ou atendente na mesa ou comanda (Fase 7). */
export type TStoreSalesChannel = "online" | "counter" | "service";

/** Formas aceitas no caixa do balcão: dinheiro, Pix pela chave da loja (QR), Pix na maquininha, crédito e débito. */
export type TCounterPaymentChoice = Extract<TStorePaymentChoice, "cash" | "pixDirect" | "pixTerminal" | "creditCard" | "debitCard">;

/**
 * Um pagamento da venda do balcão. A venda pode ser dividida em várias formas; só o dinheiro gera troco.
 * cardTerminalId é a maquininha (crédito, débito e Pix na maquininha).
 */
export interface IStoreOrderPayment {
  paymentChoice: TCounterPaymentChoice;
  amount: number;
  cardTerminalId?: string;
}

/** Desconto da venda do balcão: em percentual do subtotal ou em reais. */
export interface ICounterDiscount {
  kind: "percent" | "amount";
  value: number;
}

/**
 * Configuração do caixa do balcão (Fase 6), por cliente (workspace). approvalLimit já existia (Fase 2).
 * - alertLimit: com mais dinheiro que isso na gaveta, o topo do caixa pede sangria;
 * - blindClose: conferência cega (o operador conta antes de ver o esperado);
 * - paymentChoices: formas aceitas no caixa;
 * - registers: nomes dos caixas (ex.: "Caixa 1", "Balcão delivery").
 */
export interface ICashSettings {
  approvalLimit?: number;
  alertLimit?: number;
  blindClose?: boolean;
  paymentChoices?: TCounterPaymentChoice[];
  registers?: string[];
  // Mesas e comandas (Fase 7): o modo da loja e a numeração de cada uma.
  serviceMode?: TServiceMode;
  tables?: string[];
  tabs?: string[];
  /**
   * Taxa de serviço das mesas e comandas, em % sobre os itens (ex.: 10). Sem valor ou 0: a loja não cobra.
   * É opcional para o cliente: o caixa pode tirar a taxa da conta antes de cobrar.
   */
  serviceFeePercent?: number;
}
