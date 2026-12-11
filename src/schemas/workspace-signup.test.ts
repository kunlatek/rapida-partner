import { describe, expect, test } from "bun:test";
import Ajv from "ajv";
import schema from "./project.schema.json";

const ajv = new Ajv({ strict: false });
const validate = ajv.compile((schema as any).properties.flows.properties.workspaceSignup);

const VALID = {
  plan: { base: { monthly: 195, yearly: 170 }, branch: { monthly: 50, yearly: 40 }, extraUser: { monthly: 3, yearly: 2 } },
  billing: { provider: "asaas" },
  storeActivation: { baseDomain: "gustumo.app" },
};

describe("flows.workspaceSignup no schema", () => {
  test("aceita a declaração mínima e a completa", () => {
    expect(validate(VALID)).toBe(true);
    expect(
      validate({
        ...VALID,
        trialDays: 7,
        plan: { ...VALID.plan, includedUsers: 5 },
        billing: { provider: "asaas", methods: ["pix", "creditCard"], maxYearlyInstallments: 12 },
        reminders: { daysBeforeTrialEnd: [3, 1], daysBeforeDue: [3] },
        retention: { blockedWorkspaceDays: 90, rejectedDocumentsDays: 30 },
        storeActivation: { baseDomain: "gustumo.app", reservedSubdomains: ["minha-marca"], requireOperatingLicense: false },
        companyRegistry: "brasilapi",
      }),
    ).toBe(true);
  });

  test("page é opcional e só aceita endereços http", () => {
    expect(validate({ ...VALID, page: {} })).toBe(true);
    expect(validate({ ...VALID, page: { siteUrl: "https://gustumo.com.br", termsUrl: "https://gustumo.com.br/termos", privacyUrl: "http://localhost:5173/privacidade" } })).toBe(true);
    expect(validate({ ...VALID, page: { termsUrl: "javascript:alert(1)" } })).toBe(false);
    expect(validate({ ...VALID, page: { logo: "x" } })).toBe(false);
  });

  test("recusa o que falta e o que é inválido", () => {
    const { billing, ...withoutBilling } = VALID;
    expect(validate(withoutBilling)).toBe(false);
    expect(validate({ ...VALID, billing: { provider: "stripe" } })).toBe(false);
    expect(validate({ ...VALID, billing: { provider: "asaas", methods: ["boleto"] } })).toBe(false);
    expect(validate({ ...VALID, storeActivation: { baseDomain: "Gustumo App" } })).toBe(false);
    expect(validate({ ...VALID, trialDays: 0 })).toBe(false);
    expect(validate({ ...VALID, plan: { ...VALID.plan, base: { monthly: 195 } } })).toBe(false);
  });
});
