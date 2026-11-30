import type { TCounterPaymentChoice } from "./counter.interface";

/** Suprimento (entra dinheiro no caixa) ou sangria (sai dinheiro do caixa). */
export type TCashMovementKind = "supply" | "withdrawal";

/**
 * Movimento do caixa durante o turno (Fase 2 do PDV). approvedBy só existe quando o
 * valor passou do limite da loja (IStoreSettings.cashApprovalLimit) e o gerente aprovou.
 */
export interface ICashMovement {
  kind: TCashMovementKind;
  amount: number;
  reason: string;
  createdBy: string;
  approvedBy?: string;
  createdAt: string;
}

/**
 * Turno de um caixa. Um caixa só pode ter um turno aberto. cashSales soma as vendas em
 * dinheiro do turno; countedAmount e justification existem depois do fechamento.
 */
export interface ICashShift {
  registerName: string;
  openedBy: string;
  openedAt: string;
  openingFloat: number;
  cashSales: number;
  movements: ICashMovement[];
  closedAt?: string;
  countedAmount?: number;
  justification?: string;
  // Balcão (Fase 6): vendas por forma de pagamento (já sem o troco), número de vendas e de cancelamentos,
  // e o que o operador contou de cada forma no fechamento (conferência por forma).
  salesByMethod?: Partial<Record<TCounterPaymentChoice, number>>;
  salesCount?: number;
  cancelledCount?: number;
  countedByMethod?: Partial<Record<TCounterPaymentChoice, number>>;
}
