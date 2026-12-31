import { expect, test } from "bun:test";
import type { IProject } from "../interfaces/project.interface";
import { assertCourierApp, assertCourierProject } from "./courier-references";

const check = (project: object) => assertCourierProject(project as unknown as IProject);
const courier = { storeBaseUrl: "https://api.example.org/api/v1", webPush: { subject: "mailto:ops@example.org", publicKey: "pub", privateKey: "priv" } };

test("o skeleton courier exige IProject.courier", () => {
  check({ skeleton: "courier", courier });
  expect(() => check({ skeleton: "courier" })).toThrow("exige IProject.courier");
});

test("IProject.courier só vale no skeleton courier", () => {
  check({ skeleton: "backoffice" });
  expect(() => check({ skeleton: "backoffice", courier })).toThrow("só vale");
  expect(() => check({ skeleton: "marketplace", courier })).toThrow("só vale");
});

test("o skeleton courier não usa IProject.store", () => {
  expect(() => check({ skeleton: "courier", courier, store: { segment: "food" } })).toThrow("IProject.store");
});

test("o app do entregador na loja exige identidade de serviço para assinar o webhook", () => {
  const active = { environment: "dev", isActiveEnvironment: true };
  const app = { baseUrl: "https://courier.test/api/v1", issuer: "courier", jwksUri: "https://courier.test/jwks", audience: "store" };
  const auth = { issuer: "store", audience: "courier", privateKey: "test" };
  const run = (marketplace: object, extra: object = {}) =>
    assertCourierApp({ backend: [{ ...active, marketplace, ...extra }] } as unknown as IProject);
  run({ courierApp: { ...app, serviceAuth: auth } });
  run({ courierApp: app, sellerServiceAuth: auth });
  run({ paymentGateways: [] });
  expect(() => run({ courierApp: app })).toThrow("serviceAuth");
  assertCourierApp({ backend: [{ ...active, isActiveEnvironment: false, marketplace: { courierApp: app } }] } as unknown as IProject);
});
