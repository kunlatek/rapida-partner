import { describe, expect, test } from "bun:test";
import { mergeServiceLabels, serviceLabelsOfRange, serviceTabBillOf, serviceTabPaymentOf, serviceTabTotalOf } from "./service-tab";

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
    expect(serviceTabBillOf({ total: 133, paid: 0, serviceFeePercent: 10, people: 2 })).toEqual({ subtotal: 133, serviceFee: 13.3, total: 146.3, rest: 146.3, perPerson: 73.15 });
    expect(serviceTabBillOf({ total: 133, paid: 50, serviceFeePercent: 10, serviceFeeWaived: true })).toEqual({ subtotal: 133, serviceFee: 0, total: 133, rest: 83, perPerson: null });
  });

  test("sem taxa configurada e uma pessoa só: nada de taxa nem valor por pessoa", () => {
    expect(serviceTabBillOf({ total: 59.9, paid: 0, people: 1 })).toEqual({ subtotal: 59.9, serviceFee: 0, total: 59.9, rest: 59.9, perPerson: null });
  });
});
