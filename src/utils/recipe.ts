import type { IRecipeLine, IStockCostEntry, TRecipeStockStage } from "../interfaces/recipe.interface";
import type { TStoreOrderFulfillmentStatus } from "../interfaces/store-order.interface";

export const RECIPE_STOCK_STAGES: TRecipeStockStage[] = ["received", "preparing", "delivered"];
export const DEFAULT_RECIPE_STOCK_STAGE: TRecipeStockStage = "preparing";

const round = (value: number, digits: number): number => Math.round(value * 10 ** digits) / 10 ** digits;

/** Custo médio ponderado: Σ(custo unitário × quantidade) / Σ quantidade das entradas com custo e quantidade positivos. */
export const weightedAverageCost = (entries: IStockCostEntry[]): number | null => {
  const valid = entries.filter((entry) => Number(entry.inputQuantity) > 0 && Number(entry.unitCost) > 0);
  const quantity = valid.reduce((sum, entry) => sum + Number(entry.inputQuantity), 0);
  if (quantity <= 0) return null;
  return round(valid.reduce((sum, entry) => sum + Number(entry.unitCost) * Number(entry.inputQuantity), 0) / quantity, 4);
};

/**
 * Custo da ficha técnica: Σ quantidade × custo médio do insumo, com a quantidade na medida para venda do insumo.
 * averageCosts não tem os insumos sem entrada com custo: eles vão para missing e o custo fica parcial.
 */
export const recipeCostOf = (lines: IRecipeLine[], averageCosts: Map<string, number>): { cost: number; missing: string[] } => {
  let cost = 0;
  const missing: string[] = [];
  for (const line of lines) {
    const average = averageCosts.get(line.productInputId);
    if (average === undefined) missing.push(line.productInputId);
    else cost += (Number(line.inputQuantity) || 0) * average;
  }
  return { cost: round(cost, 2), missing };
};

/** Margem sobre o preço de venda: valor (preço − custo) e percentual sobre o preço. Sem preço, percentual null. */
export const marginOf = (price: number, cost: number): { amount: number; percent: number | null } => ({
  amount: round(price - cost, 2),
  percent: price > 0 ? round(((price - cost) / price) * 100, 2) : null,
});

// Ordem das etapas do pedido; "cancelled" fica fora: cancelar sempre estorna.
const STAGE_ORDER: TStoreOrderFulfillmentStatus[] = ["received", "preparing", "shipped", "delivered"];

/** O pedido já chegou (ou passou) da etapa em que a ficha técnica baixa os insumos. */
export const reachedRecipeStage = (status: TStoreOrderFulfillmentStatus, stage: TRecipeStockStage): boolean =>
  status !== "cancelled" && STAGE_ORDER.indexOf(status) >= STAGE_ORDER.indexOf(stage);

/**
 * Quanto de cada insumo um pedido consome, na medida para venda do insumo: Σ quantidade do item × quantidade da linha.
 */
export const recipeConsumptionOf = (
  items: { productId: string; quantity: number }[],
  recipes: Map<string, IRecipeLine[]>,
): Map<string, number> => {
  const consumption = new Map<string, number>();
  for (const item of items) {
    for (const line of recipes.get(item.productId) ?? []) {
      const quantity = Number(line.inputQuantity) || 0;
      if (quantity <= 0) continue;
      consumption.set(line.productInputId, round((consumption.get(line.productInputId) ?? 0) + quantity * item.quantity, 6));
    }
  }
  return consumption;
};

/**
 * Quantas unidades do produto preparado dá para fazer com o saldo dos insumos: o menor saldo ÷ consumo por unidade.
 * Sem ficha com quantidade, 0 (esgotado).
 */
export const recipeAvailabilityOf = (lines: IRecipeLine[], balances: Record<string, number>): number => {
  const perUnit = recipeConsumptionOf([{ productId: "_", quantity: 1 }], new Map([["_", lines]]));
  if (perUnit.size === 0) return 0;
  return Math.max(0, Math.min(...[...perUnit.entries()].map(([id, need]) => Math.floor(((balances[id] ?? 0) + 1e-9) / need))));
};
