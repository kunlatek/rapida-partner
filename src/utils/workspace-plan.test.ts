import { describe, expect, test } from "bun:test";
import { calculatePlan } from "./workspace-plan";

const PLAN = { base: { monthly: 195, yearly: 170 }, branch: { monthly: 50, yearly: 40 }, extraUser: { monthly: 3, yearly: 2 } };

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
