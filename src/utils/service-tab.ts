import type { IStoreOrderPayment } from "../interfaces/counter.interface";

const cents = (value: number): number => Math.round(value * 100) / 100;

/** Numeração por faixa ("1" a "20"), sem repetir e no máximo 300 lugares. */
export const serviceLabelsOfRange = (from: number, to: number): string[] => {
  const start = Math.max(1, Math.trunc(Math.min(from, to)));
  const end = Math.min(Math.trunc(Math.max(from, to)), start + 299);
  return Array.from({ length: end - start + 1 }, (_, index) => String(start + index));
};

/** Junta a numeração nova à atual, sem repetir e sem nomes vazios, na ordem em que foi cadastrada. */
export const mergeServiceLabels = (current: string[], added: string[]): string[] =>
  [...new Set([...current, ...added].map((label) => label.trim()).filter(Boolean))];

/** Total da conta: soma dos pedidos não cancelados da mesa ou comanda. */
export const serviceTabTotalOf = (orders: { status: string; total: number }[]): number =>
  cents(orders.filter((order) => order.status !== "cancelled").reduce((sum, order) => sum + (Number(order.total) || 0), 0));

export type TServiceTabPaymentRefusal = "noPayment" | "invalidAmount" | "overpaidWithoutCash" | "alreadyPaid";

/**
 * Um pagamento da conta (a conta pode ser dividida entre pessoas): cada valor positivo; só o dinheiro passa do que
 * falta (troco). Devolve quanto abate da conta, o troco e se a conta fecha.
 */
export const serviceTabPaymentOf = (
  rest: number,
  payments: IStoreOrderPayment[],
): { ok: true; applied: number; change: number; closes: boolean } | { ok: false; reason: TServiceTabPaymentRefusal } => {
  if (rest <= 0) return { ok: false, reason: "alreadyPaid" };
  if (payments.length === 0) return { ok: false, reason: "noPayment" };
  if (payments.some((payment) => !(payment.amount > 0))) return { ok: false, reason: "invalidAmount" };
  const nonCash = cents(payments.filter((payment) => payment.paymentChoice !== "cash").reduce((sum, payment) => sum + payment.amount, 0));
  if (nonCash > cents(rest) + 0.001) return { ok: false, reason: "overpaidWithoutCash" };
  const paid = cents(payments.reduce((sum, payment) => sum + payment.amount, 0));
  const applied = cents(Math.min(paid, rest));
  return { ok: true, applied, change: cents(paid - applied), closes: applied + 0.001 >= cents(rest) };
};

/**
 * Valores da conta da mesa ou comanda com a taxa de serviço (opcional para o cliente) e a divisão por pessoa.
 * A taxa é sobre os itens, em %, e some quando o cliente recusa. O que falta pagar já conta a taxa.
 */
export const serviceTabBillOf = (input: {
  total: number;
  paid: number;
  serviceFeePercent?: number;
  serviceFeeWaived?: boolean;
  people?: number;
}): { subtotal: number; serviceFee: number; total: number; rest: number; perPerson: number | null } => {
  const subtotal = cents(input.total);
  const percent = input.serviceFeeWaived ? 0 : Math.max(0, Number(input.serviceFeePercent) || 0);
  const serviceFee = cents((subtotal * percent) / 100);
  const total = cents(subtotal + serviceFee);
  const people = Math.trunc(Number(input.people) || 0);
  return { subtotal, serviceFee, total, rest: cents(total - input.paid), perPerson: people > 1 ? cents(total / people) : null };
};
