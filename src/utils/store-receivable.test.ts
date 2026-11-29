import { describe, expect, test } from "bun:test";
import type { ICardTerminal } from "../interfaces/card-terminal.interface";
import { cardTerminalRateOf, needsCardTerminal, storeReceivablePlanOf } from "./store-receivable";

const stone: ICardTerminal = {
  name: "Stone balcão",
  bankAccountId: "bank-1",
  debitFeePercent: 1.5,
  debitSettlementDays: 1,
  creditFeePercent: 3.2,
  creditSettlementDays: 30,
};
const deliveredAt = new Date("2026-11-28T20:00:00.000Z");

describe("maquininha", () => {
  test("só débito, crédito e Pix na maquininha pedem maquininha", () => {
    expect(needsCardTerminal("debitCard")).toBe(true);
    expect(needsCardTerminal("creditCard")).toBe(true);
    expect(needsCardTerminal("pixTerminal")).toBe(true);
    expect(needsCardTerminal("pixDirect")).toBe(false);
    expect(needsCardTerminal("cash")).toBe(false);
    expect(needsCardTerminal(undefined)).toBe(false);
  });

  test("taxa e prazo por modalidade; sem valor vale 0 e D+0", () => {
    expect(cardTerminalRateOf(stone, "creditCard")).toEqual({ feePercent: 3.2, settlementDays: 30 });
    expect(cardTerminalRateOf(stone, "pixTerminal")).toEqual({ feePercent: 0, settlementDays: 0 });
    expect(cardTerminalRateOf({ ...stone, debitFeePercent: -2, debitSettlementDays: 1.7 }, "debitCard")).toEqual({ feePercent: 0, settlementDays: 1 });
  });
});

describe("pedido entregue vira conta a receber", () => {
  test("crédito: em aberto em D+30, com taxa e líquido", () => {
    expect(storeReceivablePlanOf({ total: 100, paymentChoice: "creditCard", deliveredAt, terminal: stone })).toEqual({
      paymentChoice: "creditCard",
      grossAmount: 100,
      feePercent: 3.2,
      feeAmount: 3.2,
      netAmount: 96.8,
      dueDate: "2026-12-28T20:00:00.000Z",
      settled: false,
      goesToCashShift: false,
    });
  });

  test("taxa arredonda em centavos", () => {
    const plan = storeReceivablePlanOf({ total: 33.33, paymentChoice: "debitCard", deliveredAt, terminal: stone });
    expect(plan).toMatchObject({ feeAmount: 0.5, netAmount: 32.83, dueDate: "2026-11-29T20:00:00.000Z" });
  });

  test("maquininha sem maquininha escolhida é recusada", () => {
    expect(storeReceivablePlanOf({ total: 50, paymentChoice: "debitCard", deliveredAt })).toBe("CARD_TERMINAL_REQUIRED");
  });

  test("Pix direto: liquidada na hora, sem taxa e fora do caixa", () => {
    expect(storeReceivablePlanOf({ total: 40, paymentChoice: "pixDirect", deliveredAt })).toMatchObject({
      feeAmount: 0,
      netAmount: 40,
      settled: true,
      goesToCashShift: false,
      dueDate: deliveredAt.toISOString(),
    });
  });

  test("dinheiro: liquidada na hora e soma no turno aberto", () => {
    expect(storeReceivablePlanOf({ total: 25, paymentChoice: "cash", deliveredAt, terminal: stone })).toMatchObject({
      feeAmount: 0,
      settled: true,
      goesToCashShift: true,
    });
  });

  test("pedido sem valor não gera conta", () => {
    expect(storeReceivablePlanOf({ total: 0, paymentChoice: "cash", deliveredAt })).toBe("INVALID_AMOUNT");
  });
});
