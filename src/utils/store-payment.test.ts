import { describe, expect, test } from "bun:test";
import settingsSchema from "../schemas/store-settings.ref.json";
import {
  isStorePaymentChoiceAllowed,
  STORE_DELIVERY_PAYMENT_CHOICES,
  STORE_PAYMENT_CHOICES,
  storeDeliveryPaymentChoicesOf,
  storePaymentChoicesOf,
} from "./store-payment";

describe("storePaymentChoicesOf", () => {
  test("mostra só as formas ligadas, na ordem do balcão", () => {
    expect(storePaymentChoicesOf({ paymentChoices: ["creditCard", "cash"], pixKey: "chave" })).toEqual(["cash", "creditCard"]);
  });

  test("sem lista, nenhuma forma detalhada aparece", () => {
    expect(storePaymentChoicesOf({})).toEqual([]);
    expect(storePaymentChoicesOf({ paymentChoices: [] })).toEqual([]);
  });

  test("Pix direto some sem chave da loja, mesmo ligado", () => {
    expect(storePaymentChoicesOf({ paymentChoices: ["pixDirect", "debitCard"] })).toEqual(["debitCard"]);
    expect(storePaymentChoicesOf({ paymentChoices: ["pixDirect"], pixKey: "   " })).toEqual([]);
    expect(storePaymentChoicesOf({ paymentChoices: ["pixDirect"], pixKey: "11999999999" })).toEqual(["pixDirect"]);
  });

  test("repetição na lista não duplica a forma", () => {
    expect(storePaymentChoicesOf({ paymentChoices: ["cash", "cash"] })).toEqual(["cash"]);
  });
});

describe("storeDeliveryPaymentChoicesOf", () => {
  test("só as formas da entrega, na ordem do checkout; Pix direto nunca entra", () => {
    expect(storeDeliveryPaymentChoicesOf({ deliveryPaymentChoices: ["cash", "debitCard"] })).toEqual(["debitCard", "cash"]);
    expect(storeDeliveryPaymentChoicesOf({ deliveryPaymentChoices: ["pixDirect" as never] })).toEqual([]);
    expect(storeDeliveryPaymentChoicesOf({})).toEqual([]);
  });
});

describe("isStorePaymentChoiceAllowed", () => {
  test("no balcão e na mesa, aceita só forma ligada e com destino", () => {
    const settings = { paymentChoices: ["pixTerminal" as const, "pixDirect" as const] };
    expect(isStorePaymentChoiceAllowed("pixTerminal", settings, "counter")).toBe(true);
    expect(isStorePaymentChoiceAllowed("pixDirect", settings, "counter")).toBe(false);
    expect(isStorePaymentChoiceAllowed("cash", settings, "counter")).toBe(false);
  });

  test("na entrega, vale deliveryPaymentChoices, não paymentChoices", () => {
    const settings = { paymentChoices: ["debitCard" as const], deliveryPaymentChoices: ["cash" as const] };
    expect(isStorePaymentChoiceAllowed("cash", settings, "delivery")).toBe(true);
    expect(isStorePaymentChoiceAllowed("cash", settings, "counter")).toBe(false);
    expect(isStorePaymentChoiceAllowed("debitCard", settings, "delivery")).toBe(false);
  });

  test("na entrega, Pix direto nunca vale, mesmo com chave da loja", () => {
    const settings = { deliveryPaymentChoices: ["pixDirect" as never], pixKey: "11999999999" };
    expect(isStorePaymentChoiceAllowed("pixDirect", settings, "delivery")).toBe(false);
  });
});

describe("store-settings.ref.json", () => {
  const enumOf = (property: "paymentChoices" | "deliveryPaymentChoices"): string[] =>
    [...settingsSchema.properties[property].items.enum].sort();

  test("o enum de paymentChoices tem as mesmas formas de STORE_PAYMENT_CHOICES", () => {
    expect(enumOf("paymentChoices")).toEqual([...STORE_PAYMENT_CHOICES].sort());
  });

  test("o enum de deliveryPaymentChoices tem as mesmas formas de STORE_DELIVERY_PAYMENT_CHOICES", () => {
    expect(enumOf("deliveryPaymentChoices")).toEqual([...STORE_DELIVERY_PAYMENT_CHOICES].sort());
  });
});
