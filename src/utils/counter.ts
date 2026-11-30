import type { ICounterDiscount, IStoreOrderPayment, TCounterPaymentChoice } from "../interfaces/counter.interface";

/** Formas do caixa do balcão, na ordem do mock: dinheiro, Pix (QR da chave), Pix na maquininha, crédito e débito. */
export const COUNTER_PAYMENT_CHOICES: TCounterPaymentChoice[] = ["cash", "pixDirect", "pixTerminal", "creditCard", "debitCard"];

const cents = (value: number): number => Math.round(value * 100) / 100;

/** Desconto em reais: percentual do subtotal ou valor fixo, nunca maior que o subtotal nem negativo. */
export const counterDiscountOf = (subtotal: number, discount?: ICounterDiscount): number => {
  if (!discount || !(discount.value > 0) || subtotal <= 0) return 0;
  const value = discount.kind === "percent" ? (subtotal * Math.min(discount.value, 100)) / 100 : discount.value;
  return cents(Math.min(value, subtotal));
};

export type TCounterPaymentRefusal = "noPayment" | "invalidAmount" | "overpaidWithoutCash" | "notEnough";

/**
 * Confere os pagamentos da venda do balcão contra o total: cada valor positivo; só o dinheiro pode passar do que
 * falta (troco); no fim, o pago cobre o total. Devolve o troco (sempre tirado do dinheiro).
 */
export const counterPaymentsOf = (
  total: number,
  payments: IStoreOrderPayment[],
): { ok: true; change: number } | { ok: false; reason: TCounterPaymentRefusal } => {
  if (payments.length === 0) return { ok: false, reason: "noPayment" };
  if (payments.some((payment) => !(payment.amount > 0))) return { ok: false, reason: "invalidAmount" };
  const nonCash = cents(payments.filter((payment) => payment.paymentChoice !== "cash").reduce((sum, payment) => sum + payment.amount, 0));
  if (nonCash > cents(total) + 0.001) return { ok: false, reason: "overpaidWithoutCash" };
  const paid = cents(payments.reduce((sum, payment) => sum + payment.amount, 0));
  if (paid + 0.001 < cents(total)) return { ok: false, reason: "notEnough" };
  return { ok: true, change: cents(paid - total) };
};

/** Quanto entra de fato em cada forma (o troco sai do dinheiro): é o que soma nas vendas do turno e vira conta a receber. */
export const counterNetByMethod = (payments: IStoreOrderPayment[], change: number): Partial<Record<TCounterPaymentChoice, number>> => {
  const result: Partial<Record<TCounterPaymentChoice, number>> = {};
  for (const payment of payments) result[payment.paymentChoice] = cents((result[payment.paymentChoice] ?? 0) + payment.amount);
  if (change > 0) result.cash = cents((result.cash ?? 0) - change);
  return result;
};

/**
 * Esperado em cada forma no fechamento: dinheiro = fundo + vendas em dinheiro + suprimentos − sangrias;
 * as outras formas = vendas do turno nelas. Diferença = contado − esperado.
 */
export const closingDifferencesOf = (
  expected: Partial<Record<TCounterPaymentChoice, number>>,
  counted: Partial<Record<TCounterPaymentChoice, number>>,
  methods: TCounterPaymentChoice[],
): { method: TCounterPaymentChoice; expected: number; counted: number; difference: number }[] =>
  methods.map((method) => {
    const expectedValue = cents(expected[method] ?? 0);
    const countedValue = cents(counted[method] ?? 0);
    return { method, expected: expectedValue, counted: countedValue, difference: cents(countedValue - expectedValue) };
  });
