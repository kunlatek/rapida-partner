import { describe, expect, test } from "bun:test";
import Ajv from "ajv";
import backendSchema from "./backend.ref.json";

const split = (backendSchema as any).properties.marketplace.properties.paymentSplit;
const validateSplit = new Ajv({ strict: false }).compile(split);

const VALID = { provider: "asaas", feePayer: "store", refund: { decidedBy: "store", until: "preparing" } };

describe("marketplace.paymentSplit no schema", () => {
  test("aceita a divisão por loja decidida", () => {
    expect(validateSplit(VALID)).toBe(true);
  });

  test("recusa o que não foi decidido", () => {
    expect(validateSplit({ ...VALID, provider: "mercadoPago" })).toBe(false);
    expect(validateSplit({ ...VALID, feePayer: "platform" })).toBe(false);
    expect(validateSplit({ ...VALID, refund: { decidedBy: "platform", until: "preparing" } })).toBe(false);
    expect(validateSplit({ ...VALID, refund: { decidedBy: "store", until: "delivered" } })).toBe(false);
    expect(validateSplit({ ...VALID, commission: 5 })).toBe(false);
    expect(validateSplit({ provider: "asaas" })).toBe(false);
  });
});
