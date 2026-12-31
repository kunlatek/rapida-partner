import { describe, expect, test } from "bun:test";
import Ajv from "ajv";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import project from "./project.schema.json";
import settings from "./store-settings.ref.json";
import projectStore from "./project-store.ref.json";
import backendSchema from "./backend.ref.json";
import sellerAuth from "./seller-service-auth.ref.json";

type TProjectSchema = { properties: { skeleton: { enum: string[] }; courier: object } };
const projectSchema = project as unknown as TProjectSchema;

const ajv = new Ajv({ strict: false, schemas: [sellerAuth as object] });
const validateCourier = ajv.compile(projectSchema.properties.courier);
// As referências ($ref) são arquivos de src/schemas, como no validador real (src/utils/json.ts).
function validateWithAllRefs(schema: object) {
  const refs = readdirSync(__dirname).filter((file) => file.endsWith(".ref.json"));
  const all = new Ajv({ strict: false, schemas: refs.map((file) => JSON.parse(readFileSync(join(__dirname, file), "utf8")) as object) });
  return all.compile(schema);
}
const validateSettings = new Ajv({ strict: false }).compile(settings as never);

const COURIER = { storeBaseUrl: "https://api.example.org/api/v1", webPush: { subject: "mailto:ops@example.org", publicKey: "pub", privateKey: "priv" } };

describe("skeleton courier", () => {
  test("o skeleton courier está no enum e o IProject.courier exige loja e Web Push", () => {
    expect(projectSchema.properties.skeleton.enum).toContain("courier");
    expect(validateCourier(COURIER)).toBe(true);
    expect(validateCourier({ storeBaseUrl: COURIER.storeBaseUrl })).toBe(false);
    expect(validateCourier({ ...COURIER, webPush: { subject: "x", publicKey: "p" } })).toBe(false);
    expect(validateCourier({ ...COURIER, extra: 1 })).toBe(false);
  });
});

describe("loja com entregador", () => {
  test('a funcionalidade "courierDelivery" está no enum e tem liga e desliga', () => {
    expect(JSON.stringify(projectStore)).toContain('"courierDelivery"');
    expect(validateSettings({ courierDeliveryEnabled: true })).toBe(true);
    expect(validateSettings({ courierDeliveryEnabled: "yes" })).toBe(false);
  });

  test("location e courierSearch aceitam só o que a loja marca", () => {
    const ok = { location: { latitude: -9.66, longitude: -35.73 }, courierSearch: { radiusKm: 5 } };
    expect(validateSettings(ok)).toBe(true);
    expect(validateSettings({ ...ok, courierSearch: { radiusKm: 5, acceptTimeoutMinutes: 15 } })).toBe(true);
    expect(validateSettings({ ...ok, location: { latitude: 91, longitude: 0 } })).toBe(false);
    expect(validateSettings({ ...ok, location: { latitude: 0, longitude: 181 } })).toBe(false);
    expect(validateSettings({ ...ok, location: { latitude: 0 } })).toBe(false);
    expect(validateSettings({ ...ok, courierSearch: {} })).toBe(false);
    expect(validateSettings({ ...ok, courierSearch: { radiusKm: 0 } })).toBe(false);
    expect(validateSettings({ ...ok, courierSearch: { radiusKm: 5, extra: 1 } })).toBe(false);
  });
});

const SIGNING = { issuer: "courier", audience: "store", privateKey: "test", keyId: "courier-key" };

describe("identidade do app do entregador", () => {
  test("IProject.courier.signing é opcional e segue o formato da identidade de serviço", () => {
    expect(validateCourier(COURIER)).toBe(true);
    expect(validateCourier({ ...COURIER, signing: SIGNING })).toBe(true);
    expect(validateCourier({ ...COURIER, signing: { issuer: "courier", audience: "store" } })).toBe(false);
    expect(validateCourier({ ...COURIER, signing: { ...SIGNING, extra: 1 } })).toBe(false);
  });
});

describe("loja que avisa e aceita o app do entregador", () => {
  const marketplaceSchema = (backendSchema as unknown as { properties: { marketplace: object } }).properties.marketplace;
  const validate = validateWithAllRefs(marketplaceSchema);
  const BASE = { paymentGateways: [{ provider: "asaas" }], productsAutocomplete: { type: "autocomplete", dataType: "text", name: "productId", label: "Produto" }, stockInEndpoint: "/stock-ins", stockOutEndpoint: "/stock-outs", productBaseUrl: "https://seller.test/api/v1" };
  const validateMarketplace = (extra: object) => { return validate({ ...BASE, ...extra }); };
  const APP = { baseUrl: "https://courier.test/api/v1", issuer: "courier", jwksUri: "https://courier.test/.well-known/jwks.json", audience: "store" };

  test("courierApp declara endereço do webhook e emissor aceito; é opcional", () => {
    expect(validateMarketplace({})).toBe(true);
    expect(validateMarketplace({ courierApp: APP })).toBe(true);
    expect(validateMarketplace({ courierApp: { ...APP, algorithms: ["ES256"], serviceAuth: { issuer: "store", audience: "courier", privateKey: "test" } } })).toBe(true);
  });

  test("courierApp rejeita campo faltando, algoritmo simétrico e campo desconhecido", () => {
    expect(validateMarketplace({ courierApp: { ...APP, baseUrl: undefined } })).toBe(false);
    expect(validateMarketplace({ courierApp: { ...APP, algorithms: ["HS256"] } })).toBe(false);
    expect(validateMarketplace({ courierApp: { ...APP, extra: 1 } })).toBe(false);
    expect(validateMarketplace({ courierApp: { ...APP, serviceAuth: { issuer: "store" } } })).toBe(false);
  });
});
