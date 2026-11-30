import type { ICashMovement, ICashShift, TCashMovementKind } from "../interfaces/cash.interface";

export type TCashResult<T> = { ok: true; value: T } | { ok: false; reason: TCashRefusal };

export type TCashRefusal = "shiftClosed" | "invalidAmount" | "reasonRequired" | "managerApprovalRequired" | "justificationRequired";

const cents = (value: number): number => Math.round(value * 100) / 100;

/** Sem limite configurado, qualquer movimento pede aprovação do gerente. */
export const cashMovementNeedsApproval = (amount: number, approvalLimit: number | undefined): boolean =>
  approvalLimit === undefined || amount > approvalLimit;

/** Dinheiro esperado na gaveta: fundo + vendas em dinheiro + suprimentos − sangrias. */
export const expectedCashOf = (shift: ICashShift): number => {
  const movementTotal = (kind: TCashMovementKind): number =>
    shift.movements.filter((movement: ICashMovement) => movement.kind === kind).reduce((sum, movement) => sum + movement.amount, 0);
  return cents(shift.openingFloat + shift.cashSales + movementTotal("supply") - movementTotal("withdrawal"));
};

/** Diferença do fechamento: contado − esperado (negativa = falta dinheiro). */
export const cashDifferenceOf = (shift: ICashShift, counted: number): number => cents(counted - expectedCashOf(shift));

/** Um turno aberto por caixa: abrir é permitido só se o caixa não tem turno aberto. */
export const canOpenShift = (registerHasOpenShift: boolean): boolean => !registerHasOpenShift;

/** Registra uma venda em dinheiro no turno aberto. */
export const withCashSale = (shift: ICashShift, amount: number): TCashResult<ICashShift> => {
  if (shift.closedAt) return { ok: false, reason: "shiftClosed" };
  if (!(amount > 0)) return { ok: false, reason: "invalidAmount" };
  return { ok: true, value: { ...shift, cashSales: cents(shift.cashSales + amount) } };
};

export interface ICashMovementInput {
  kind: TCashMovementKind;
  amount: number;
  reason: string;
  createdBy: string;
  createdAt: string;
  approvedBy?: string;
  approvalLimit?: number;
}

/**
 * Suprimento ou sangria. Acima do limite da loja, exige o gerente (approvedBy); abaixo,
 * a própria equipe registra. Quem fez e, se houver, quem aprovou ficam no movimento.
 */
export const recordCashMovement = (shift: ICashShift, input: ICashMovementInput): TCashResult<ICashShift> => {
  if (shift.closedAt) return { ok: false, reason: "shiftClosed" };
  if (!(input.amount > 0)) return { ok: false, reason: "invalidAmount" };
  if (!input.reason.trim()) return { ok: false, reason: "reasonRequired" };
  const needsApproval = cashMovementNeedsApproval(input.amount, input.approvalLimit);
  if (needsApproval && !input.approvedBy) return { ok: false, reason: "managerApprovalRequired" };
  const movement: ICashMovement = {
    kind: input.kind,
    amount: cents(input.amount),
    reason: input.reason.trim(),
    createdBy: input.createdBy,
    createdAt: input.createdAt,
    ...(needsApproval && input.approvedBy ? { approvedBy: input.approvedBy } : {}),
  };
  return { ok: true, value: { ...shift, movements: [...shift.movements, movement] } };
};

/**
 * Fechamento: compara contado com esperado. Diferença diferente de zero exige justificativa;
 * depois de fechado, o turno não aceita mais movimento.
 */
export const closeCashShift = (shift: ICashShift, counted: number, closedAt: string, justification?: string): TCashResult<ICashShift> => {
  if (shift.closedAt) return { ok: false, reason: "shiftClosed" };
  const difference = cashDifferenceOf(shift, counted);
  if (difference !== 0 && !(justification ?? "").trim()) return { ok: false, reason: "justificationRequired" };
  return {
    ok: true,
    value: {
      ...shift,
      closedAt,
      countedAmount: cents(counted),
      ...(difference !== 0 ? { justification: (justification ?? "").trim() } : {}),
    },
  };
};
