import { describe, expect, test } from "bun:test";
import { convertQuantity, marginOf, reachedRecipeStage, recipeAvailabilityOf, recipeConsumptionOf, recipeCostOf, weightedAverageCost } from "./recipe";

describe("unidades", () => {
  test("converte dentro da família e recusa famílias diferentes", () => {
    expect(convertQuantity(150, "g", "kg")).toBe(0.15);
    expect(convertQuantity(0.2, "l", "ml")).toBe(200);
    expect(convertQuantity(2, undefined, "kg")).toBe(2);
    expect(convertQuantity(1, "unit", "unit")).toBe(1);
    expect(convertQuantity(100, "ml", "g")).toBeNull();
    expect(convertQuantity(1, "unit", "kg")).toBeNull();
  });
});

describe("custo médio ponderado", () => {
  test("pesa pela quantidade e ignora entradas sem custo", () => {
    expect(weightedAverageCost([{ inputQuantity: 10, unitCost: 30 }, { inputQuantity: 5, unitCost: 36 }, { inputQuantity: 3, unitCost: 0 }])).toBe(32);
    expect(weightedAverageCost([])).toBeNull();
  });
});

describe("custo da ficha técnica e margem", () => {
  test("X-Burger: 150 g de carne a R$ 40/kg, 1 pão a R$ 1,20 e 20 ml de molho sem custo", () => {
    const inputs = new Map([
      ["carne", { unit: "kg" as const, averageCost: 40 }],
      ["pao", { unit: "unit" as const, averageCost: 1.2 }],
      ["molho", { unit: "l" as const, averageCost: null }],
    ]);
    const result = recipeCostOf(
      [
        { productInputId: "carne", inputQuantity: 150, inputUnit: "g" },
        { productInputId: "pao", inputQuantity: 1 },
        { productInputId: "molho", inputQuantity: 20, inputUnit: "ml" },
        { productInputId: "pao", inputQuantity: 1, inputUnit: "kg" },
      ],
      inputs,
    );
    expect(result).toEqual({ cost: 7.2, missing: ["molho"], invalid: ["pao"] });
    expect(marginOf(25, 7.2)).toEqual({ amount: 17.8, percent: 71.2 });
    expect(marginOf(0, 7.2).percent).toBeNull();
  });
});

describe("baixa dos insumos (5.2)", () => {
  const inputs = new Map([["carne", { unit: "kg" as const }], ["pao", { unit: "unit" as const }]]);
  const burger = [{ productInputId: "carne", inputQuantity: 150, inputUnit: "g" as const }, { productInputId: "pao", inputQuantity: 1 }];

  test("etapa alcançada: em preparo vale também para enviado e entregue; cancelado nunca", () => {
    expect(reachedRecipeStage("received", "preparing")).toBe(false);
    expect(reachedRecipeStage("preparing", "preparing")).toBe(true);
    expect(reachedRecipeStage("delivered", "preparing")).toBe(true);
    expect(reachedRecipeStage("received", "received")).toBe(true);
    expect(reachedRecipeStage("cancelled", "received")).toBe(false);
  });

  test("consumo soma os itens na unidade do insumo", () => {
    const consumption = recipeConsumptionOf([{ productId: "x", quantity: 2 }, { productId: "y", quantity: 1 }], new Map([["x", burger]]), inputs);
    expect([...consumption.entries()]).toEqual([["carne", 0.3], ["pao", 2]]);
  });

  test("disponível é o menor 'quantos dá para fazer' entre os insumos", () => {
    expect(recipeAvailabilityOf(burger, { carne: 1, pao: 10 }, inputs)).toBe(6);
    expect(recipeAvailabilityOf(burger, { carne: 0.1, pao: 10 }, inputs)).toBe(0);
    expect(recipeAvailabilityOf([], { carne: 1 }, inputs)).toBe(0);
  });
});
