import type { ICardTerminal, ICardTerminalRate, TCardTerminalModality } from "../interfaces/card-terminal.interface";
import type { TStorePaymentChoice } from "../interfaces/store-order.interface";

/** Categoria das contas a receber geradas pelos pedidos, quando o módulo não informa outra. */
export const STORE_RECEIVABLE_DEFAULT_CATEGORY = "Vendas da loja";

const DAY_MS = 24 * 60 * 60 * 1000;
const cents = (value: number): number => Math.round(value * 100) / 100;

/** Forma que passa na maquininha: precisa escolher qual maquininha ao confirmar a entrega. */
export const needsCardTerminal = (choice: TStorePaymentChoice | undefined): choice is TCardTerminalModality =>
  choice === "debitCard" || choice === "creditCard" || choice === "pixTerminal";

/** Taxa e prazo da modalidade na maquininha. Sem valor, taxa 0 e D+0; valores negativos viram 0. */
export const cardTerminalRateOf = (terminal: ICardTerminal, modality: TCardTerminalModality): ICardTerminalRate => {
  const pick = (fee: number | undefined, days: number | undefined): ICardTerminalRate => ({
    feePercent: Math.max(Number(fee) || 0, 0),
    settlementDays: Math.max(Math.trunc(Number(days) || 0), 0),
  });
  if (modality === "debitCard") return pick(terminal.debitFeePercent, terminal.debitSettlementDays);
  if (modality === "creditCard") return pick(terminal.creditFeePercent, terminal.creditSettlementDays);
  return pick(terminal.pixFeePercent, terminal.pixSettlementDays);
};

/**
 * Como o pedido entregue vira conta a receber:
 * - maquininha (débito, crédito, Pix na maquininha): em aberto, vence em D+N, com taxa e líquido;
 * - Pix direto: liquidada na hora, sem taxa;
 * - dinheiro: liquidada na hora, sem taxa, e soma nas vendas em dinheiro do turno aberto (goesToCashShift).
 */
export interface IStoreReceivablePlan {
  paymentChoice: TStorePaymentChoice;
  grossAmount: number;
  feePercent: number;
  feeAmount: number;
  netAmount: number;
  dueDate: string;
  settled: boolean;
  goesToCashShift: boolean;
}

export type TStoreReceivablePlanError = "CARD_TERMINAL_REQUIRED" | "INVALID_AMOUNT";

export const storeReceivablePlanOf = (input: {
  total: number;
  paymentChoice: TStorePaymentChoice;
  deliveredAt: Date;
  terminal?: ICardTerminal;
}): IStoreReceivablePlan | TStoreReceivablePlanError => {
  const grossAmount = cents(Number(input.total) || 0);
  if (grossAmount <= 0) return "INVALID_AMOUNT";
  const base = { paymentChoice: input.paymentChoice, grossAmount };
  if (!needsCardTerminal(input.paymentChoice)) {
    return {
      ...base,
      feePercent: 0,
      feeAmount: 0,
      netAmount: grossAmount,
      dueDate: input.deliveredAt.toISOString(),
      settled: true,
      goesToCashShift: input.paymentChoice === "cash",
    };
  }
  if (!input.terminal) return "CARD_TERMINAL_REQUIRED";
  const rate = cardTerminalRateOf(input.terminal, input.paymentChoice);
  const feeAmount = cents((grossAmount * rate.feePercent) / 100);
  return {
    ...base,
    feePercent: rate.feePercent,
    feeAmount,
    netAmount: cents(grossAmount - feeAmount),
    dueDate: new Date(input.deliveredAt.getTime() + rate.settlementDays * DAY_MS).toISOString(),
    settled: false,
    goesToCashShift: false,
  };
};
