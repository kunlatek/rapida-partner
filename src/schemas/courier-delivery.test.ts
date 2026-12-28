import { describe, expect, test } from "bun:test";
import Ajv from "ajv";
import project from "./project.schema.json";
import settings from "./store-settings.ref.json";
import projectStore from "./project-store.ref.json";

type TProjectSchema = { properties: { skeleton: { enum: string[] }; courier: object } };
const projectSchema = project as unknown as TProjectSchema;

const ajv = new Ajv({ strict: false });
const validateCourier = ajv.compile(projectSchema.properties.courier);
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
