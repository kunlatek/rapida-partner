import { expect, test } from "bun:test";
import schema from "./project-store.ref.json";

test('a funcionalidade "delivery" está no enum de IProjectStore.features', () => {
  expect(JSON.stringify(schema)).toContain('"pickup","delivery","districtDelivery"');
});
