import { describe, expect, test } from "bun:test";
import type { ICashShift } from "../interfaces/cash.interface";
import { canOpenShift, closeCashShift, cashDifferenceOf, expectedCashOf, recordCashMovement, withCashSale } from "./cash";

const openShift = (openingFloat: number): ICashShift => ({
  registerName: "Caixa 1",
  openedBy: "ana",
  openedAt: "2026-11-28T08:00:00.000Z",
  openingFloat,
  cashSales: 0,
  movements: [],
});

const at = "2026-11-28T10:00:00.000Z";

describe("abrir caixa", () => {
  test("um turno aberto por caixa: não abre se o caixa já tem turno", () => {
    expect(canOpenShift(false)).toBe(true);
    expect(canOpenShift(true)).toBe(false);
  });
});

describe("venda em dinheiro entra no turno", () => {
  test("soma no turno aberto e recusa com o turno fechado", () => {
    const sold = withCashSale(openShift(100), 24);
    expect(sold.ok && sold.value.cashSales).toBe(24);
    const closed = closeCashShift(openShift(100), 100, at);
    if (!closed.ok) throw new Error("fechamento deveria passar");
    expect(withCashSale(closed.value, 10)).toEqual({ ok: false, reason: "shiftClosed" });
  });
});

describe("suprimento e sangria: limite da loja", () => {
  test("abaixo do limite, a equipe registra sem gerente e fica quem fez", () => {
    const result = recordCashMovement(openShift(100), { kind: "withdrawal", amount: 100, reason: "troco", createdBy: "ana", createdAt: at, approvalLimit: 300 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.movements[0]).toEqual({ kind: "withdrawal", amount: 100, reason: "troco", createdBy: "ana", createdAt: at });
  });

  test("acima do limite, sem gerente, bloqueia", () => {
    const result = recordCashMovement(openShift(100), { kind: "withdrawal", amount: 500, reason: "pagamento", createdBy: "ana", createdAt: at, approvalLimit: 300 });
    expect(result).toEqual({ ok: false, reason: "managerApprovalRequired" });
  });

  test("acima do limite, com gerente, registra quem aprovou", () => {
    const result = recordCashMovement(openShift(100), { kind: "withdrawal", amount: 500, reason: "pagamento", createdBy: "ana", approvedBy: "carlos", createdAt: at, approvalLimit: 300 });
    expect(result.ok && result.value.movements[0]?.approvedBy).toBe("carlos");
  });

  test("sem limite configurado, sempre pede gerente; motivo e valor são obrigatórios", () => {
    expect(recordCashMovement(openShift(100), { kind: "supply", amount: 10, reason: "x", createdBy: "ana", createdAt: at })).toEqual({ ok: false, reason: "managerApprovalRequired" });
    expect(recordCashMovement(openShift(100), { kind: "supply", amount: 10, reason: " ", createdBy: "ana", createdAt: at, approvedBy: "carlos" })).toEqual({ ok: false, reason: "reasonRequired" });
    expect(recordCashMovement(openShift(100), { kind: "supply", amount: 0, reason: "x", createdBy: "ana", createdAt: at, approvedBy: "carlos" })).toEqual({ ok: false, reason: "invalidAmount" });
  });
});

describe("dinheiro esperado e fechamento", () => {
  test("esperado = fundo + vendas em dinheiro + suprimentos − sangrias", () => {
    let shift = openShift(100);
    const sold = withCashSale(shift, 80);
    if (!sold.ok) throw new Error("venda deveria passar");
    shift = sold.value;
    const supply = recordCashMovement(shift, { kind: "supply", amount: 20, reason: "reforço", createdBy: "ana", createdAt: at, approvalLimit: 300 });
    if (!supply.ok) throw new Error("suprimento deveria passar");
    const withdrawal = recordCashMovement(supply.value, { kind: "withdrawal", amount: 30, reason: "troco", createdBy: "ana", createdAt: at, approvalLimit: 300 });
    if (!withdrawal.ok) throw new Error("sangria deveria passar");
    expect(expectedCashOf(withdrawal.value)).toBe(170);
    expect(cashDifferenceOf(withdrawal.value, 165)).toBe(-5);
  });

  test("diferença de R$ 5,00 sem justificativa não fecha", () => {
    const shift = withCashSale(openShift(100), 80);
    if (!shift.ok) throw new Error("venda deveria passar");
    expect(closeCashShift(shift.value, 175, at)).toEqual({ ok: false, reason: "justificationRequired" });
    expect(closeCashShift(shift.value, 175, at, "   ")).toEqual({ ok: false, reason: "justificationRequired" });
  });

  test("diferença com justificativa fecha e guarda o contado e a justificativa", () => {
    const shift = withCashSale(openShift(100), 80);
    if (!shift.ok) throw new Error("venda deveria passar");
    const closed = closeCashShift(shift.value, 175, at, "troco errado");
    expect(closed.ok && closed.value.countedAmount).toBe(175);
    expect(closed.ok && closed.value.justification).toBe("troco errado");
  });

  test("sem diferença, fecha sem justificativa", () => {
    const closed = closeCashShift(openShift(100), 100, at);
    expect(closed.ok).toBe(true);
    expect(closed.ok && closed.value.justification).toBeUndefined();
  });

  test("turno fechado não aceita mais movimento", () => {
    const closed = closeCashShift(openShift(100), 100, at);
    if (!closed.ok) throw new Error("fechamento deveria passar");
    expect(recordCashMovement(closed.value, { kind: "supply", amount: 10, reason: "x", createdBy: "ana", createdAt: at, approvedBy: "carlos" })).toEqual({ ok: false, reason: "shiftClosed" });
  });
});
