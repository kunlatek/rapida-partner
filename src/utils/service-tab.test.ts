import { describe, expect, test } from "bun:test";
import type { IStoreOrderPayment } from "../interfaces/counter.interface";
import { mergeServiceLabels, serviceLabelsOfRange, serviceTabBillOf, serviceTabPaymentOf, serviceTabSharesOf, serviceTabTotalOf } from "./service-tab";

describe("numeração das mesas e comandas", () => {
  test("faixa e nomes avulsos, sem repetir", () => {
    expect(serviceLabelsOfRange(1, 4)).toEqual(["1", "2", "3", "4"]);
    expect(serviceLabelsOfRange(5, 3)).toEqual(["3", "4", "5"]);
    expect(serviceLabelsOfRange(1, 1000)).toHaveLength(300);
    expect(mergeServiceLabels(["1", "2"], ["2", " Varanda 1 ", ""])).toEqual(["1", "2", "Varanda 1"]);
  });
});

describe("conta da mesa", () => {
  test("total sem os pedidos cancelados", () => {
    expect(serviceTabTotalOf([{ status: "delivered", total: 40 }, { status: "cancelled", total: 15 }, { status: "preparing", total: 22.5 }])).toBe(62.5);
  });

  test("dividir entre pessoas: pagamento parcial abate, o último fecha e só o dinheiro dá troco", () => {
    expect(serviceTabPaymentOf(62.5, [{ paymentChoice: "debitCard", amount: 30 }])).toEqual({ ok: true, applied: 30, change: 0, closes: false });
    expect(serviceTabPaymentOf(32.5, [{ paymentChoice: "cash", amount: 50 }])).toEqual({ ok: true, applied: 32.5, change: 17.5, closes: true });
    expect(serviceTabPaymentOf(32.5, [{ paymentChoice: "pixDirect", amount: 40 }])).toEqual({ ok: false, reason: "overpaidWithoutCash" });
    expect(serviceTabPaymentOf(0, [{ paymentChoice: "cash", amount: 5 }])).toEqual({ ok: false, reason: "alreadyPaid" });
  });
});

describe("taxa de serviço e divisão por pessoa", () => {
  test("a taxa entra no total e no que falta; recusada, some", () => {
    expect(serviceTabBillOf({ total: 133, paid: 0, serviceFeePercent: 10, people: 2 })).toEqual({ subtotal: 133, serviceFee: 13.3, total: 146.3, rest: 146.3, shares: [73.15, 73.15] });
    expect(serviceTabBillOf({ total: 133, paid: 50, serviceFeePercent: 10, serviceFeeWaived: true })).toEqual({ subtotal: 133, serviceFee: 0, total: 133, rest: 83, shares: null });
  });

  test("sem taxa configurada e uma pessoa só: nada de taxa nem valor por pessoa", () => {
    expect(serviceTabBillOf({ total: 59.9, paid: 0, people: 1 })).toEqual({ subtotal: 59.9, serviceFee: 0, total: 59.9, rest: 59.9, shares: null });
  });

  test("meio centavo da taxa arredonda para cima, sem erro binário", () => {
    expect(serviceTabBillOf({ total: 10.05, paid: 0, serviceFeePercent: 10 })).toEqual({ subtotal: 10.05, serviceFee: 1.01, total: 11.06, rest: 11.06, shares: null });
    expect(serviceTabBillOf({ total: 80, paid: 0, serviceFeePercent: 12.5 }).serviceFee).toBe(10);
  });

  test("o percentual entra com todas as casas e só o valor final arredonda", () => {
    expect(serviceTabBillOf({ total: 125, paid: 0, serviceFeePercent: 10.1239 })).toEqual({ subtotal: 125, serviceFee: 12.65, total: 137.65, rest: 137.65, shares: null });
    expect(serviceTabBillOf({ total: 100, paid: 0, serviceFeePercent: 0.0049 }).serviceFee).toBe(0);
    expect(serviceTabBillOf({ total: 100, paid: 0, serviceFeePercent: 0.005 }).serviceFee).toBe(0.01);
    expect(serviceTabBillOf({ total: 1_000_000, paid: 0, serviceFeePercent: 1e-7 }).serviceFee).toBe(0);
  });

  test("os centavos que sobram da divisão vão para as primeiras pessoas e a soma fecha o total", () => {
    expect(serviceTabSharesOf(100, 3)).toEqual([33.34, 33.33, 33.33]);
    expect(serviceTabSharesOf(10, 6)).toEqual([1.67, 1.67, 1.67, 1.67, 1.66, 1.66]);
    expect(serviceTabBillOf({ total: 100, paid: 0, people: 3 }).shares).toEqual([33.34, 33.33, 33.33]);
  });

  test("pagando cada parcela, em qualquer forma, a conta fecha sem sobrar nem passar", () => {
    const settle = (total: number, people: number, paymentChoice: IStoreOrderPayment["paymentChoice"]) => {
      let rest = serviceTabBillOf({ total, paid: 0, people }).rest;
      const results = serviceTabBillOf({ total, paid: 0, people }).shares!.map((amount) => {
        const result = serviceTabPaymentOf(rest, [{ paymentChoice, amount }]);
        if (result.ok) rest = Math.round((rest - result.applied) * 100) / 100;
        return result;
      });
      return { rest, results };
    };
    for (const [total, people] of [[100, 3], [10, 6], [146.3, 4], [0.05, 3]] as const) {
      const { rest, results } = settle(total, people, "pixDirect");
      expect(results.every((result) => result.ok)).toBe(true);
      expect(results.map((result) => result.ok && result.closes)).toEqual(results.map((_, index) => index === people - 1));
      expect(rest).toBe(0);
    }
  });
});
