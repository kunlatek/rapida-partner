import type { IRecipeLine, IStockCostEntry, TMeasureUnit, TRecipeStockStage } from "../interfaces/recipe.interface";
import type { TStoreOrderFulfillmentStatus } from "../interfaces/store-order.interface";

export const RECIPE_STOCK_STAGES: TRecipeStockStage[] = ["received", "preparing", "delivered"];
export const DEFAULT_RECIPE_STOCK_STAGE: TRecipeStockStage = "preparing";

// Fator para a unidade base da família: massa em g, volume em ml.
const FAMILY: Partial<Record<TMeasureUnit, { family: "mass" | "volume"; factor: number }>> = {
  kg: { family: "mass", factor: 1000 },
  g: { family: "mass", factor: 1 },
  mg: { family: "mass", factor: 0.001 },
  l: { family: "volume", factor: 1000 },
  ml: { family: "volume", factor: 1 },
};

const round = (value: number, digits: number): number => Math.round(value * 10 ** digits) / 10 ** digits;

/**
 * Converte a quantidade da unidade da receita para a unidade do insumo (ex.: 150 g → 0,15 kg). Mesma unidade (ou
 * sem unidade na receita) não converte. Unidades de famílias diferentes devolvem null: a ficha técnica fica inválida.
 */
export const convertQuantity = (quantity: number, from: TMeasureUnit | undefined, to: TMeasureUnit | undefined): number | null => {
  if (!from || !to || from === to) return quantity;
  const source = FAMILY[from];
  const target = FAMILY[to];
  if (!source || !target || source.family !== target.family) return null;
  return round((quantity * source.factor) / target.factor, 6);
};

/** Custo médio ponderado: Σ(custo unitário × quantidade) / Σ quantidade das entradas com custo e quantidade positivos. */
export const weightedAverageCost = (entries: IStockCostEntry[]): number | null => {
  const valid = entries.filter((entry) => Number(entry.inputQuantity) > 0 && Number(entry.unitCost) > 0);
  const quantity = valid.reduce((sum, entry) => sum + Number(entry.inputQuantity), 0);
  if (quantity <= 0) return null;
  return round(valid.reduce((sum, entry) => sum + Number(entry.unitCost) * Number(entry.inputQuantity), 0) / quantity, 4);
};

export interface IRecipeInputInfo {
  unit?: TMeasureUnit;
  averageCost: number | null;
}

/**
 * Custo da ficha técnica: Σ quantidade convertida × custo médio do insumo. missing lista os insumos sem custo
 * (nenhuma entrada com custo) e invalid os de unidade incompatível; nos dois casos o custo fica parcial.
 */
export const recipeCostOf = (
  lines: IRecipeLine[],
  inputs: Map<string, IRecipeInputInfo>,
): { cost: number; missing: string[]; invalid: string[] } => {
  let cost = 0;
  const missing: string[] = [];
  const invalid: string[] = [];
  for (const line of lines) {
    const input = inputs.get(line.productInputId);
    const quantity = convertQuantity(Number(line.inputQuantity) || 0, line.inputUnit, input?.unit);
    if (quantity === null) invalid.push(line.productInputId);
    else if (!input || input.averageCost === null) missing.push(line.productInputId);
    else cost += quantity * input.averageCost;
  }
  return { cost: round(cost, 2), missing, invalid };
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

export interface IRecipeInputUnit {
  unit?: TMeasureUnit;
}

/**
 * Quanto de cada insumo um pedido consome: Σ quantidade do item × quantidade da linha, convertida para a unidade
 * do insumo. Linhas com unidade incompatível ficam de fora (a ficha precisa ser corrigida).
 */
export const recipeConsumptionOf = (
  items: { productId: string; quantity: number }[],
  recipes: Map<string, IRecipeLine[]>,
  inputs: Map<string, IRecipeInputUnit>,
): Map<string, number> => {
  const consumption = new Map<string, number>();
  for (const item of items) {
    for (const line of recipes.get(item.productId) ?? []) {
      const quantity = convertQuantity(Number(line.inputQuantity) || 0, line.inputUnit, inputs.get(line.productInputId)?.unit);
      if (quantity === null || quantity <= 0) continue;
      consumption.set(line.productInputId, round((consumption.get(line.productInputId) ?? 0) + quantity * item.quantity, 6));
    }
  }
  return consumption;
};

/**
 * Quantas unidades do produto preparado dá para fazer com o saldo dos insumos: o menor saldo ÷ consumo por unidade.
 * Sem ficha válida, 0 (esgotado).
 */
export const recipeAvailabilityOf = (
  lines: IRecipeLine[],
  balances: Record<string, number>,
  inputs: Map<string, IRecipeInputUnit>,
): number => {
  const perUnit = recipeConsumptionOf([{ productId: "_", quantity: 1 }], new Map([["_", lines]]), inputs);
  if (perUnit.size === 0) return 0;
  return Math.max(0, Math.min(...[...perUnit.entries()].map(([id, need]) => Math.floor(((balances[id] ?? 0) + 1e-9) / need))));
};
