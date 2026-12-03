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

/** Reais para centavos inteiros (corrige o erro binário, ex.: 10.05 * 100 = 1004.9999…). */
const toCents = (value: number): number => Math.round((Number(value) || 0) * 100);

/**
 * Taxa em centavos, só com inteiros: o percentual vai a milésimos (ex.: 12,5% = 12500) e o meio centavo arredonda
 * para cima. R$ 10,05 a 10% = R$ 1,005, que vira R$ 1,01.
 */
const serviceFeeCentsOf = (subtotalCents: number, percent: number): number => {
  const percentMilli = Math.round(percent * 1000);
  return Math.floor((subtotalCents * percentMilli + 50_000) / 100_000);
};

/**
 * Parcelas da divisão por pessoa, em reais, somando exatamente o total: todos pagam a parte inteira em centavos e os
 * centavos que sobram vão um para cada uma das primeiras pessoas. R$ 100,00 entre 3 = [33,34, 33,33, 33,33];
 * R$ 10,00 entre 6 = [1,67, 1,67, 1,67, 1,67, 1,66, 1,66].
 */
export const serviceTabSharesOf = (total: number, people: number): number[] => {
  const count = Math.max(1, Math.trunc(Number(people) || 0));
  const totalCents = toCents(total);
  const base = Math.floor(totalCents / count);
  const remainder = totalCents - base * count;
  return Array.from({ length: count }, (_, index) => (base + (index < remainder ? 1 : 0)) / 100);
};

/**
 * Valores da conta da mesa ou comanda com a taxa de serviço (opcional para o cliente) e a divisão por pessoa.
 * A taxa é sobre os itens, em %, e some quando o cliente recusa. O que falta pagar já conta a taxa.
 * `shares` traz o valor de cada pessoa (ver `serviceTabSharesOf`): a soma fecha o total, sem sobrar nem faltar centavo.
 */
export const serviceTabBillOf = (input: {
  total: number;
  paid: number;
  serviceFeePercent?: number;
  serviceFeeWaived?: boolean;
  people?: number;
}): { subtotal: number; serviceFee: number; total: number; rest: number; shares: number[] | null } => {
  const subtotalCents = toCents(input.total);
  const percent = input.serviceFeeWaived ? 0 : Math.max(0, Number(input.serviceFeePercent) || 0);
  const feeCents = serviceFeeCentsOf(subtotalCents, percent);
  const totalCents = subtotalCents + feeCents;
  const people = Math.trunc(Number(input.people) || 0);
  return {
    subtotal: subtotalCents / 100,
    serviceFee: feeCents / 100,
    total: totalCents / 100,
    rest: (totalCents - toCents(input.paid)) / 100,
    shares: people > 1 ? serviceTabSharesOf(totalCents / 100, people) : null,
  };
};
