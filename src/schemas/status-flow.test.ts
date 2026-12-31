import { describe, expect, test } from "bun:test";
import Ajv from "ajv";
import { readdirSync, readFileSync } from "fs";

const ajv = new Ajv({ strict: false });
const schemas = new Map<string, object>();
for (const name of readdirSync(import.meta.dir).filter((f) => f.endsWith(".ref.json"))) {
  const schema = JSON.parse(readFileSync(`${import.meta.dir}/${name}`, "utf8")) as object;
  schemas.set(name, schema);
  ajv.addSchema(schema);
}
const validate = ajv.compile(schemas.get("form.ref.json") as object);

const form = {
  componentType: "form",
  id: "vehicleServiceQuoteForm",
  title: "Orçamento",
  elements: [{ type: "input", dataType: "text", name: "status", label: "Situação" }],
  contracts: [{ id: "quotes", endpoint: "/quotes", actions: ["create", "get"], request: { entity: "quotes", fields: [] } }],
};
const check = (statusFlow: unknown): boolean => validate({ ...form, statusFlow }) as boolean;

const complete = {
  field: "status",
  startsAt: "draft",
  moves: { draft: ["sent"], sent: ["negotiation", "approved", "rejected", "expired"], approved: ["inProgress"] },
  requires: [
    {
      enteringAny: ["sent", "negotiation", "approved"],
      fields: ["mechanicProfileId", "technicalReportSignedAt"],
      message: "O orçamento só vai ao cliente com o laudo assinado",
    },
    {
      enteringAny: ["readyForDelivery", "delivered"],
      fields: ["consentTermFile"],
      message: { "pt-BR": "Anexe o termo", "en-US": "Attach the term" },
      when: [{ key: "refusedParts", comparisonOperator: "!==", value: [] }],
    },
  ],
  lockedIn: ["sent", "authorized", "cancelled"],
  systemOnly: ["status", "number", "accessKey", "xml"],
};

describe("IForm.statusFlow", () => {
  test("aceita o ciclo completo e cada parte sozinha", () => {
    expect(check(complete)).toBe(true);
    expect(check({ field: "status", startsAt: "draft" })).toBe(true);
    expect(check({ field: "status", moves: { draft: ["sent"] } })).toBe(true);
    expect(check({ field: "status", requires: [{ enteringAny: ["sent"], fields: ["signedAt"] }] })).toBe(true);
    expect(check({ field: "status", lockedIn: ["authorized"] })).toBe(true);
    expect(check({ field: "status", systemOnly: ["number"] })).toBe(true);
  });
  test("form sem statusFlow continua válido", () => {
    expect(validate(form)).toBe(true);
  });
  test("rejeita statusFlow sem campo, sem nenhuma parte ou com chave desconhecida", () => {
    expect(check({ startsAt: "draft" })).toBe(false);
    expect(check({ field: "" })).toBe(false);
    expect(check({ field: "status" })).toBe(false);
    expect(check({ field: "status", startsAt: "draft", extra: true })).toBe(false);
    expect(check("status")).toBe(false);
  });
  test("rejeita moves vazio, com origem sem destino ou com destino inválido", () => {
    expect(check({ field: "status", moves: {} })).toBe(false);
    expect(check({ field: "status", moves: { draft: [] } })).toBe(false);
    expect(check({ field: "status", moves: { draft: [""] } })).toBe(false);
    expect(check({ field: "status", moves: { draft: "sent" } })).toBe(false);
    expect(check({ field: "status", moves: { draft: [1] } })).toBe(false);
  });
  test("rejeita requires sem fields, sem enteringAny, vazios ou com chave desconhecida", () => {
    expect(check({ field: "status", requires: [] })).toBe(false);
    expect(check({ field: "status", requires: [{ enteringAny: ["sent"] }] })).toBe(false);
    expect(check({ field: "status", requires: [{ fields: ["signedAt"] }] })).toBe(false);
    expect(check({ field: "status", requires: [{ enteringAny: ["sent"], fields: [] }] })).toBe(false);
    expect(check({ field: "status", requires: [{ enteringAny: [], fields: ["signedAt"] }] })).toBe(false);
    expect(check({ field: "status", requires: [{ enteringAny: ["sent"], fields: ["signedAt"], extra: 1 }] })).toBe(false);
    expect(check({ field: "status", requires: [{ enteringAny: ["sent"], fields: ["signedAt"], when: [{ key: "a" }] }] })).toBe(false);
    expect(check({ field: "status", requires: [{ enteringAny: ["sent"], fields: ["signedAt"], message: 1 }] })).toBe(false);
  });
  test("rejeita lockedIn e systemOnly vazios ou com itens inválidos", () => {
    expect(check({ field: "status", lockedIn: [] })).toBe(false);
    expect(check({ field: "status", systemOnly: [] })).toBe(false);
    expect(check({ field: "status", lockedIn: [""] })).toBe(false);
    expect(check({ field: "status", systemOnly: [2] })).toBe(false);
    expect(check({ field: "status", lockedIn: "sent" })).toBe(false);
  });
});
