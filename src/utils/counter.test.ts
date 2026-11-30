import { describe, expect, test } from "bun:test";
import { closingDifferencesOf, counterDiscountOf, counterNetByMethod, counterPaymentsOf } from "./counter";

describe("desconto do balcão", () => {
  test("percentual ou valor, sem passar do subtotal", () => {
    expect(counterDiscountOf(80, { kind: "percent", value: 10 })).toBe(8);
    expect(counterDiscountOf(80, { kind: "amount", value: 5 })).toBe(5);
    expect(counterDiscountOf(80, { kind: "amount", value: 100 })).toBe(80);
    expect(counterDiscountOf(80)).toBe(0);
  });
});

describe("cobrança dividida", () => {
  test("só o dinheiro gera troco; cartão e Pix não passam do total", () => {
    expect(counterPaymentsOf(53.4, [{ paymentChoice: "creditCard", amount: 20 }, { paymentChoice: "cash", amount: 50 }])).toEqual({ ok: true, change: 16.6 });
    expect(counterPaymentsOf(53.4, [{ paymentChoice: "pixDirect", amount: 60 }])).toEqual({ ok: false, reason: "overpaidWithoutCash" });
    expect(counterPaymentsOf(53.4, [{ paymentChoice: "debitCard", amount: 50 }])).toEqual({ ok: false, reason: "notEnough" });
    expect(counterPaymentsOf(53.4, [])).toEqual({ ok: false, reason: "noPayment" });
    expect(counterPaymentsOf(53.4, [{ paymentChoice: "cash", amount: 0 }])).toEqual({ ok: false, reason: "invalidAmount" });
  });

  test("o troco sai do dinheiro no que entra em cada forma", () => {
    expect(counterNetByMethod([{ paymentChoice: "creditCard", amount: 20 }, { paymentChoice: "cash", amount: 50 }], 16.6)).toEqual({ creditCard: 20, cash: 33.4 });
  });
});

describe("fechamento por forma", () => {
  test("diferença = contado − esperado em cada forma ligada", () => {
    expect(closingDifferencesOf({ cash: 312.5, pixDirect: 486 }, { cash: 310, pixDirect: 486 }, ["cash", "pixDirect", "creditCard"])).toEqual([
      { method: "cash", expected: 312.5, counted: 310, difference: -2.5 },
      { method: "pixDirect", expected: 486, counted: 486, difference: 0 },
      { method: "creditCard", expected: 0, counted: 0, difference: 0 },
    ]);
  });
});
