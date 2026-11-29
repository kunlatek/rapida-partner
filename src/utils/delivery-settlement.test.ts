import { describe, expect, test } from "bun:test";
import { deliverySettlementActionOf, deliverySettlementSummaryOf, deliveryTerminalOf } from "./delivery-settlement";

describe("maquininha do pagamento na entrega", () => {
  test("cartão usa a informada ou a padrão da entrega; dinheiro e Pix direto não usam", () => {
    expect(deliveryTerminalOf("creditCard", null, "t-moto")).toBe("t-moto");
    expect(deliveryTerminalOf("debitCard", "t-balcao", "t-moto")).toBe("t-balcao");
    expect(deliveryTerminalOf("pixTerminal", undefined, undefined)).toBeNull();
    expect(deliveryTerminalOf("cash", "t-balcao", "t-moto")).toBeNull();
    expect(deliveryTerminalOf("pixDirect", null, "t-moto")).toBeNull();
  });
});

describe("acerto do entregador", () => {
  test("sem conta lança; igual mantém; forma ou maquininha diferente estorna e lança de novo", () => {
    expect(deliverySettlementActionOf({ hasReceivable: false }, { paymentChoice: "creditCard", cardTerminalId: "t1" })).toBe("post");
    expect(deliverySettlementActionOf({ hasReceivable: true, paymentChoice: "cash" }, { paymentChoice: "cash", cardTerminalId: "t1" })).toBe("keep");
    expect(deliverySettlementActionOf({ hasReceivable: true, paymentChoice: "creditCard", cardTerminalId: "t1" }, { paymentChoice: "creditCard", cardTerminalId: "t1" })).toBe("keep");
    expect(deliverySettlementActionOf({ hasReceivable: true, paymentChoice: "creditCard", cardTerminalId: "t1" }, { paymentChoice: "creditCard", cardTerminalId: "t2" })).toBe("repost");
    expect(deliverySettlementActionOf({ hasReceivable: true, paymentChoice: "pixDirect" }, { paymentChoice: "cash" })).toBe("repost");
  });

  test("resumo: dinheiro para a gaveta, maquininha, Pix direto e cartões sem maquininha", () => {
    expect(
      deliverySettlementSummaryOf([
        { total: 42.5, paymentChoice: "cash" },
        { total: 30, paymentChoice: "creditCard", cardTerminalId: "t1" },
        { total: 18, paymentChoice: "debitCard" },
        { total: 25, paymentChoice: "pixDirect" },
        { total: 10.1, paymentChoice: "cash" },
      ]),
    ).toEqual({ cash: 52.6, terminal: 48, pixDirect: 25, missingTerminal: 1 });
  });
});
