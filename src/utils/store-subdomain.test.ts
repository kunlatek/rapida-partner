import { describe, expect, test } from "bun:test";
import { finalizeSubdomain, normalizeSubdomain, validateSubdomain } from "./store-subdomain";

describe("endereço da loja", () => {
  test("corrige o que a pessoa digita", () => {
    expect(normalizeSubdomain("Jed Food")).toBe("jed-food");
    expect(normalizeSubdomain("Lanchonete São João & Filhos")).toBe("lanchonete-sao-joao-e-filhos");
    expect(finalizeSubdomain("jed-")).toBe("jed");
  });

  test("aceita nomes válidos", () => {
    expect(validateSubdomain("jed-food")).toBeNull();
    expect(validateSubdomain("abc")).toBeNull();
  });

  test("recusa maiúscula, espaço, acento, símbolo e hífen no começo, no fim ou repetido", () => {
    for (const bad of ["Jed-Food", "jed food", "jéd", "jed_food", "-jed", "jed-", "jed--food"]) {
      expect(validateSubdomain(bad)).toBe("invalidFormat");
    }
  });

  test("tamanho e nomes reservados, inclusive o da plataforma", () => {
    expect(validateSubdomain("ab")).toBe("tooShort");
    expect(validateSubdomain("a".repeat(41))).toBe("tooLong");
    expect(validateSubdomain("admin")).toBe("reserved");
    expect(validateSubdomain("gustumo", { platformName: "gustumo" })).toBe("reserved");
    expect(validateSubdomain("minha-marca", { reserved: ["minha-marca"] })).toBe("reserved");
  });
});
