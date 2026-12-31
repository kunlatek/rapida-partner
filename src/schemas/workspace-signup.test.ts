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

  test("valida o administrador e os dias de tolerância sem preencher campos omitidos", () => {
    expect(validate({ ...VALID, graceDays: 0, administration: { callerId: "admin" } })).toBe(true);
    for (const graceDays of [-1, 0.5, "5"]) {
      expect(validate({ ...VALID, graceDays })).toBe(false);
    }
    for (const administration of [{}, { callerId: " " }, { callerId: 1 }, { callerId: "admin", extra: true }]) {
      expect(validate({ ...VALID, administration })).toBe(false);
    }
    const minimal = { ...VALID };
    expect(validate(minimal)).toBe(true);
    expect(minimal).not.toHaveProperty("graceDays");
  });

  test("page é opcional e só aceita endereços http", () => {
    expect(validate({ ...VALID, page: {} })).toBe(true);
    expect(validate({ ...VALID, page: { siteUrl: "https://gustumo.com.br", termsUrl: "https://gustumo.com.br/termos", privacyUrl: "http://localhost:5173/privacidade" } })).toBe(true);
    expect(validate({ ...VALID, page: { termsUrl: "javascript:alert(1)" } })).toBe(false);
    expect(validate({ ...VALID, page: { logo: "x" } })).toBe(false);
  });

  test.each(["siteUrl", "termsUrl", "privacyUrl"])("page.%s exige uma URL http(s) completa", (field) => {
    for (const url of ["https://gustumo.com.br", "http://localhost:5173", "http://127.0.0.1:8080/termos", "http://[::1]:3000", "https://gustumo.com.br/termos?v=2#topo"]) {
      expect([url, validate({ ...VALID, page: { [field]: url } })]).toEqual([url, true]);
    }
    for (const url of ["", "https://", "http:///termos", "https://?v=2", "https://#topo", "https://:3000", "https://.", "https://gustumo .com.br", "https://gustumo.com.br/meus termos", "https://localhost:porta", "https://localhost:70000", "/termos", "gustumo.com.br", "ftp://gustumo.com.br"]) {
      expect([url, validate({ ...VALID, page: { [field]: url } })]).toEqual([url, false]);
    }
  });

  test("aceita adicionais e recusa os inválidos", () => {
    const addOn = { key: "totem", name: "Totem", pluralName: "Totens", price: { monthly: 89, yearly: 79 } };
    const withAddOns = (addOns: unknown[]) => ({ ...VALID, plan: { ...VALID.plan, addOns } });
    expect(validate(withAddOns([]))).toBe(true);
    expect(validate(withAddOns([addOn, { ...addOn, key: "outro", trialQuantity: 1 }]))).toBe(true);
    for (const invalid of [{ ...addOn, key: "Totem 1" }, { ...addOn, name: " " }, { ...addOn, pluralName: undefined }, { ...addOn, price: { monthly: 89 } }, { ...addOn, price: { monthly: -1, yearly: 1 } }, { ...addOn, trialQuantity: -1 }, { ...addOn, extra: true }]) {
      expect([invalid, validate(withAddOns([invalid]))]).toEqual([invalid, false]);
    }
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

  test("publicDirectory é opcional e só aceita booleano", () => {
    expect(validate({ ...VALID, publicDirectory: true })).toBe(true);
    expect(validate({ ...VALID, publicDirectory: false })).toBe(true);
    expect(validate({ ...VALID, publicDirectory: "yes" })).toBe(false);
  });

  test("publicDirectory aceita a busca por categoria de produto", () => {
    const directory = { categoriesEndpoint: "product-categories", productsEndpoint: "products", productCategoryField: "categoryId" };
    expect(validate({ ...VALID, publicDirectory: directory })).toBe(true);
    expect(validate({ ...VALID, publicDirectory: { ...directory, sellingSettingsEndpoint: "product-selling-settings" } })).toBe(true);
    expect(validate({ ...VALID, publicDirectory: { categoriesEndpoint: "product-categories" } })).toBe(false);
    expect(validate({ ...VALID, publicDirectory: { ...directory, extra: 1 } })).toBe(false);
  });

  test("storePaymentAccount aceita só o provedor asaas e não é preenchido por padrão", () => {
    expect(validate({ ...VALID, storePaymentAccount: { provider: "asaas" } })).toBe(true);
    expect(validate(VALID)).toBe(true);
    expect(validate({ ...VALID, storePaymentAccount: {} })).toBe(false);
    expect(validate({ ...VALID, storePaymentAccount: { provider: "mercadoPago" } })).toBe(false);
    expect(validate({ ...VALID, storePaymentAccount: { provider: "asaas", extra: 1 } })).toBe(false);
  });

  test("selfService é opcional, aceita cada variação e não preenche os padrões", () => {
    for (const selfService of [
      {},
      { cancellation: {} },
      { cancellation: { at: "periodEnd", survey: true } },
      { cancellation: { at: "immediate", survey: false } },
      { planChanges: false, enforceLimits: true },
    ]) {
      expect([selfService, validate({ ...VALID, selfService })]).toEqual([selfService, true]);
    }
    const selfService = { cancellation: {} };
    validate({ ...VALID, selfService });
    expect(selfService).toEqual({ cancellation: {} });
  });

  test("selfService recusa valor inválido e chave desconhecida", () => {
    for (const selfService of [
      true,
      { extra: true },
      { planChanges: "yes" },
      { enforceLimits: 1 },
      { cancellation: true },
      { cancellation: { at: "now" } },
      { cancellation: { survey: "no" } },
      { cancellation: { refund: true } },
    ]) {
      expect([selfService, validate({ ...VALID, selfService })]).toEqual([selfService, false]);
    }
  });
});
