/**
 * Unidade de medida do produto (saleMeasure) e da linha da ficha técnica. Massa (kg, g, mg) e volume (l, ml)
 * convertem entre si dentro da família; "unit" e as medidas de comprimento, área e volume sólido não convertem.
 */
export type TMeasureUnit = "unit" | "kg" | "g" | "mg" | "m" | "cm" | "mm" | "l" | "ml" | "m2" | "m3";

/**
 * Linha da ficha técnica (aba "Insumos" do produto, productsInputs). inputQuantity aceita decimal e é digitada na
 * unidade do insumo (150 g de um insumo em kg é 0,15). inputUnit não aparece mais na tela: só linhas antigas o têm
 * (ex.: 150 + "g"), e nelas a quantidade continua convertida para a unidade do insumo. Sem inputUnit, vale a do insumo.
 */
export interface IRecipeLine {
  productInputId: string;
  inputQuantity: number;
  inputUnit?: TMeasureUnit;
  inputComment?: string;
}

/**
 * Produto com ficha técnica. stockByRecipe ("baixa pela ficha técnica"): o produto preparado não tem estoque
 * próprio; vender baixa os insumos, e ele fica disponível enquanto todos os insumos têm saldo para 1 unidade.
 */
export interface IRecipeProduct {
  saleMeasure?: TMeasureUnit;
  stockByRecipe?: boolean;
  productsInputs?: IRecipeLine[];
}

/** Entrada de estoque usada no custo médio ponderado: quantidade e custo unitário na unidade do produto. */
export interface IStockCostEntry {
  inputQuantity: number;
  unitCost: number;
}

/**
 * Etapa do pedido em que a ficha técnica baixa os insumos (Fase 5 do PDV). Padrão "preparing": pedido cancelado
 * antes de preparar não mexe no estoque. Uma vez só por pedido; cancelar estorna.
 */
export type TRecipeStockStage = "received" | "preparing" | "delivered";
