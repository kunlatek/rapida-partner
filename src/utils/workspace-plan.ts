import type { IWorkspacePlan, TBillingCycle } from "../interfaces/workspace-signup.interface";

export const DEFAULT_INCLUDED_USERS = 5;

export interface IPlanQuote {
  base: number;
  branchesAmount: number;
  extraUsers: number;
  extraUsersAmount: number;
  // Valor por mês no ciclo escolhido.
  perMonth: number;
  // Valor cobrado por ano (perMonth × 12).
  perYear: number;
  // Quanto o anual economiza por ano em relação ao mensal.
  yearlySavings: number;
}

const total = (plan: IWorkspacePlan, cycle: TBillingCycle, branches: number, extraUsers: number): number =>
  plan.base[cycle] + branches * plan.branch[cycle] + extraUsers * plan.extraUser[cycle];

const roundCents = (value: number): number => Math.round(value * 100) / 100;

/**
 * Valor do plano único: a base inclui `includedUsers` usuários (padrão 5) somando a matriz e as filiais;
 * cada filial e cada usuário acima disso somam ao valor do ciclo.
 */
export const calculatePlan = (plan: IWorkspacePlan, cycle: TBillingCycle, branches: number, users: number): IPlanQuote => {
  const safeBranches = Math.max(0, Math.trunc(branches) || 0);
  const included = plan.includedUsers ?? DEFAULT_INCLUDED_USERS;
  const extraUsers = Math.max(0, Math.trunc(users) - included) || 0;
  const perMonth = roundCents(total(plan, cycle, safeBranches, extraUsers));
  const monthly = total(plan, "monthly", safeBranches, extraUsers);
  const yearly = total(plan, "yearly", safeBranches, extraUsers);
  return {
    base: plan.base[cycle],
    branchesAmount: roundCents(safeBranches * plan.branch[cycle]),
    extraUsers,
    extraUsersAmount: roundCents(extraUsers * plan.extraUser[cycle]),
    perMonth,
    perYear: roundCents(perMonth * 12),
    yearlySavings: roundCents((monthly - yearly) * 12),
  };
};
