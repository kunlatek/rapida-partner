import { describe, expect, test } from "bun:test";
import { marginOf, reachedRecipeStage, recipeAvailabilityOf, recipeConsumptionOf, recipeCostOf, weightedAverageCost } from "./recipe";

describe("custo médio ponderado", () => {
  test("pesa pela quantidade e ignora entradas sem custo", () => {
    expect(weightedAverageCost([{ inputQuantity: 10, unitCost: 30 }, { inputQuantity: 5, unitCost: 36 }, { inputQuantity: 3, unitCost: 0 }])).toBe(32);
    expect(weightedAverageCost([])).toBeNull();
  });
});

describe("custo da ficha técnica e margem", () => {
  test("X-Burger: 0,15 kg de carne a R$ 40/kg, 1 pão a R$ 1,20 e molho sem custo", () => {
    const result = recipeCostOf(
      [
        { productInputId: "carne", inputQuantity: 0.15 },
        { productInputId: "pao", inputQuantity: 1 },
        { productInputId: "molho", inputQuantity: 0.02 },
      ],
      new Map([["carne", 40], ["pao", 1.2]]),
    );
    expect(result).toEqual({ cost: 7.2, missing: ["molho"] });
    expect(marginOf(25, 7.2)).toEqual({ amount: 17.8, percent: 71.2 });
    expect(marginOf(0, 7.2).percent).toBeNull();
  });
});

describe("baixa dos insumos (5.2)", () => {
  const burger = [{ productInputId: "carne", inputQuantity: 0.15 }, { productInputId: "pao", inputQuantity: 1 }];

  test("etapa alcançada: em preparo vale também para enviado e entregue; cancelado nunca", () => {
    expect(reachedRecipeStage("received", "preparing")).toBe(false);
    expect(reachedRecipeStage("preparing", "preparing")).toBe(true);
    expect(reachedRecipeStage("delivered", "preparing")).toBe(true);
    expect(reachedRecipeStage("received", "received")).toBe(true);
    expect(reachedRecipeStage("cancelled", "received")).toBe(false);
  });

  test("consumo soma os itens na medida para venda do insumo", () => {
    const consumption = recipeConsumptionOf([{ productId: "x", quantity: 2 }, { productId: "y", quantity: 1 }], new Map([["x", burger]]));
    expect([...consumption.entries()]).toEqual([["carne", 0.3], ["pao", 2]]);
  });

  test("disponível é o menor 'quantos dá para fazer' entre os insumos", () => {
    expect(recipeAvailabilityOf(burger, { carne: 1, pao: 10 })).toBe(6);
    expect(recipeAvailabilityOf(burger, { carne: 0.1, pao: 10 })).toBe(0);
    expect(recipeAvailabilityOf([], { carne: 1 })).toBe(0);
  });
});
