import type { TStorePaymentChoice } from "../interfaces/store-order.interface";

const cents = (value: number): number => Math.round(value * 100) / 100;

const TERMINAL_CHOICES: TStorePaymentChoice[] = ["debitCard", "creditCard", "pixTerminal"];

/** Pedido pago na entrega ou na retirada, como o caixa vê no acerto do entregador. */
export interface IDeliverySettlementLine {
  total: number;
  paymentChoice: TStorePaymentChoice;
  cardTerminalId?: string | null;
}

/** O que o acerto faz com o pedido: nada (já lançado certo), lançar (ainda sem conta) ou estornar e lançar de novo. */
export type TDeliverySettlementAction = "keep" | "post" | "repost";

/**
 * Maquininha do pagamento na entrega: a informada (no acerto) ou a padrão da entrega da loja. Dinheiro e Pix direto
 * não usam maquininha.
 */
export const deliveryTerminalOf = (
  choice: TStorePaymentChoice | undefined,
  informed: string | null | undefined,
  deliveryDefault: string | null | undefined,
): string | null => {
  if (!choice || !TERMINAL_CHOICES.includes(choice)) return null;
  return informed || deliveryDefault || null;
};

/** Compara o lançado na entrega com o conferido pelo caixa no acerto. */
export const deliverySettlementActionOf = (
  posted: { hasReceivable: boolean; paymentChoice?: TStorePaymentChoice; cardTerminalId?: string | null },
  checked: { paymentChoice: TStorePaymentChoice; cardTerminalId?: string | null },
): TDeliverySettlementAction => {
  if (!posted.hasReceivable) return "post";
  const terminal = (choice: TStorePaymentChoice, id: string | null | undefined): string => (TERMINAL_CHOICES.includes(choice) ? id || "" : "");
  const same = posted.paymentChoice === checked.paymentChoice && terminal(checked.paymentChoice, posted.cardTerminalId) === terminal(checked.paymentChoice, checked.cardTerminalId);
  return same ? "keep" : "repost";
};

/** Resumo do acerto: o dinheiro que o entregador entrega na gaveta e o que passou na maquininha ou no Pix. */
export const deliverySettlementSummaryOf = (lines: IDeliverySettlementLine[]): { cash: number; terminal: number; pixDirect: number; missingTerminal: number } => {
  const sum = (filter: (line: IDeliverySettlementLine) => boolean): number => cents(lines.filter(filter).reduce((total, line) => total + (Number(line.total) || 0), 0));
  return {
    cash: sum((line) => line.paymentChoice === "cash"),
    terminal: sum((line) => TERMINAL_CHOICES.includes(line.paymentChoice)),
    pixDirect: sum((line) => line.paymentChoice === "pixDirect"),
    missingTerminal: lines.filter((line) => TERMINAL_CHOICES.includes(line.paymentChoice) && !line.cardTerminalId).length,
  };
};
