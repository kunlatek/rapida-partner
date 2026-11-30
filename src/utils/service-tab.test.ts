import { describe, expect, test } from "bun:test";
import { mergeServiceLabels, serviceLabelsOfRange, serviceTabPaymentOf, serviceTabTotalOf } from "./service-tab";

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
