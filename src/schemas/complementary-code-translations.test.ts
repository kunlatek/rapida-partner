import { describe, expect, test } from "bun:test";
import Ajv from "ajv";
import { readFileSync } from "fs";

const ajv = new Ajv({ strict: false });
const validate = ajv.compile(
  JSON.parse(readFileSync(`${import.meta.dir}/business-rules.ref.json`, "utf8")) as object,
);
const code = [{ codeStartLocationReference: "after", codeStartLocation: "x", code: "y" }];
const translations = {
  "pt-BR": { "billing.emit.sending": "Enviando…" },
  "en-US": { "billing.emit.sending": "Sending…" },
  "es-ES": { "billing.emit.sending": "Enviando…" },
};
const front = (extra: object) => ({ framework: "angular", code, ...extra });
const rule = (frontendComplementaryCode: object) => [{ rule: { description: "r", frontendComplementaryCode } }];
const subrule = (frontendComplementaryCode: object) => [
  { rule: { description: "r", subrules: [{ subrule: { description: "s", frontendComplementaryCode } }] } },
];

describe("frontendComplementaryCode.translations", () => {
  test("aceita os três idiomas na regra e na subregra; sem o campo segue válido", () => {
    expect(validate(rule(front({ translations })))).toBe(true);
    expect(validate(subrule(front({ translations })))).toBe(true);
    expect(validate(rule(front({ translations: { "pt-BR": { a: "b" } } })))).toBe(true);
    expect(validate(rule(front({})))).toBe(true);
  });
  test("rejeita idioma desconhecido, valor não texto, e chave com ponto mal formado", () => {
    expect(validate(rule(front({ translations: { "fr-FR": { a: "b" } } })))).toBe(false);
    expect(validate(rule(front({ translations: { "pt-BR": { a: 1 } } })))).toBe(false);
    expect(validate(rule(front({ translations: { "pt-BR": { "a..b": "x" } } })))).toBe(false);
    expect(validate(subrule(front({ translations: { "pt-BR": { ".a": "x" } } })))).toBe(false);
  });
});
