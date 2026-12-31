import { describe, expect, test } from "bun:test";
import { calculatePlan } from "./workspace-plan";

const PLAN = { base: { monthly: 195, yearly: 170 }, branch: { monthly: 50, yearly: 40 }, extraUser: { monthly: 3, yearly: 2 } };

const TOTEM = { key: "totem", name: "Totem", pluralName: "Totens", price: { monthly: 89.9, yearly: 79.9 }, trialQuantity: 1 };
const WITH_ADD_ONS = { ...PLAN, addOns: [TOTEM] };

describe("adicionais do plano", () => {
  test("somam quantidade × preço do ciclo", () => {
    const quote = calculatePlan(WITH_ADD_ONS, "monthly", 0, 1, { totem: 3 });
    expect(quote).toMatchObject({ addOns: [{ key: "totem", quantity: 3, amount: 269.7 }], addOnsAmount: 269.7, perMonth: 464.7 });
    const yearly = calculatePlan(WITH_ADD_ONS, "yearly", 0, 1, { totem: 2 });
    expect(yearly.perMonth).toBe(329.8);
    expect(yearly.yearlySavings).toBe((374.8 * 100 - 329.8 * 100) / 100 * 12);
  });

  test("sem quantidade, com valor inválido ou chave desconhecida, não cobram", () => {
    for (const addOns of [undefined, {}, { totem: -2 }, { totem: Number.NaN }, { outro: 5 }] as (Record<string, number> | undefined)[]) {
      expect(calculatePlan(WITH_ADD_ONS, "monthly", 0, 1, addOns)).toMatchObject({ addOnsAmount: 0, perMonth: 195 });
    }
  });

  test("plano sem adicionais calcula como antes", () => {
    expect(calculatePlan(PLAN, "monthly", 2, 7, { totem: 4 })).toMatchObject({ addOns: [], addOnsAmount: 0, perMonth: 301 });
  });
});

describe("valor do plano", () => {
  test("só a base: até 5 usuários inclusos", () => {
    expect(calculatePlan(PLAN, "monthly", 0, 5).perMonth).toBe(195);
    expect(calculatePlan(PLAN, "yearly", 0, 1).perMonth).toBe(170);
  });

  test("duas filiais e sete usuários no mensal: 195 + 2×50 + 2×3 = 301", () => {
    const quote = calculatePlan(PLAN, "monthly", 2, 7);
    expect(quote).toMatchObject({ base: 195, branchesAmount: 100, extraUsers: 2, extraUsersAmount: 6, perMonth: 301, perYear: 3612 });
  });

  test("anual: 170 + 2×40 + 2×2 = 254 por mês e economia sobre o mensal", () => {
    const quote = calculatePlan(PLAN, "yearly", 2, 7);
    expect(quote.perMonth).toBe(254);
    expect(quote.perYear).toBe(3048);
    expect(quote.yearlySavings).toBe((301 - 254) * 12);
  });

  test("os usuários inclusos são configuráveis e valores inválidos viram zero", () => {
    expect(calculatePlan({ ...PLAN, includedUsers: 10 }, "monthly", 0, 12).extraUsers).toBe(2);
    expect(calculatePlan(PLAN, "monthly", -3, -1)).toMatchObject({ branchesAmount: 0, extraUsers: 0, perMonth: 195 });
  });
});
