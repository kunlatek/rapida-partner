import { expect, test } from "bun:test";
import type { IProject } from "../interfaces/project.interface";
import { assertStorePaymentSplit } from "./store-payment-split-references";

const check = (project: object) => assertStorePaymentSplit(project as unknown as IProject);
const paymentSplit = { provider: "asaas", feePayer: "store", refund: { decidedBy: "store", until: "preparing" } };
const marketplace = (extra: object = {}) => ({ multiStore: true, paymentGateways: [{ provider: "asaas" }], paymentSplit, ...extra });
const store = (overrides: object = {}, marketplaceExtra: object = {}) => ({
  environment: "dev",
  isActiveEnvironment: true,
  asaas: { apiKey: "k", webhookToken: "t" },
  marketplace: marketplace(marketplaceExtra),
  ...overrides,
});

test("aceita a loja com divisão e ignora ambiente inativo e projeto sem divisão", () => {
  check({ backend: [store()] });
  check({ backend: [store({ isActiveEnvironment: false, asaas: undefined })] });
  check({ backend: [store({}, { paymentSplit: undefined, paymentGateways: [{ provider: "mercadoPago" }], multiStore: false })] });
  check({});
});

test("recusa o que a divisão pressupõe e falta na loja", () => {
  expect(() => check({ backend: [store({}, { multiStore: false })] })).toThrow("multiStore");
  expect(() => check({ backend: [store({ asaas: undefined })] })).toThrow("backend.asaas");
  expect(() => check({ backend: [store({}, { paymentGateways: [] })] })).toThrow('"asaas"');
});

test("recusa o Mercado Pago junto da divisão", () => {
  expect(() => check({ backend: [store({}, { paymentGateways: [{ provider: "asaas" }, { provider: "mercadoPago" }] })] })).toThrow("mercadoPago");
});

test("o backoffice com storePaymentAccount exige as credenciais do Asaas, sem exigir marketplace", () => {
  const flows = { workspaceSignup: { storePaymentAccount: { provider: "asaas" } } };
  check({ flows, backend: [{ environment: "dev", isActiveEnvironment: true, asaas: { apiKey: "k", webhookToken: "t" } }] });
  expect(() => check({ flows, backend: [{ environment: "dev", isActiveEnvironment: true }] })).toThrow("storePaymentAccount");
});
