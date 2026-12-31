import type { IWorkspacePlan, TBillingCycle } from "../interfaces/workspace-signup.interface";

export const DEFAULT_INCLUDED_USERS = 5;

export interface IPlanAddOnQuote {
  key: string;
  quantity: number;
  // Valor por mês das unidades no ciclo escolhido.
  amount: number;
}

export interface IPlanQuote {
  base: number;
  branchesAmount: number;
  extraUsers: number;
  extraUsersAmount: number;
  // Um item por adicional do plano, inclusive os com quantidade zero.
  addOns: IPlanAddOnQuote[];
  addOnsAmount: number;
  // Valor por mês no ciclo escolhido.
  perMonth: number;
  // Valor cobrado por ano (perMonth × 12).
  perYear: number;
  // Quanto o anual economiza por ano em relação ao mensal.
  yearlySavings: number;
}

const roundCents = (value: number): number => Math.round(value * 100) / 100;

const safeQuantity = (value: number | undefined): number => Math.max(0, Math.trunc(value ?? 0) || 0);

/**
 * Valor do plano único: a base inclui `includedUsers` usuários (padrão 5) somando a matriz e as filiais;
 * cada filial, cada usuário acima disso e cada unidade de adicional somam ao valor do ciclo.
 * `addOns` traz a quantidade por `key`; chaves que o plano não declara são ignoradas.
 */
export const calculatePlan = (
  plan: IWorkspacePlan,
  cycle: TBillingCycle,
  branches: number,
  users: number,
  addOns: Readonly<Record<string, number>> = {},
): IPlanQuote => {
  const safeBranches = safeQuantity(branches);
  const extraUsers = Math.max(0, Math.trunc(users) - (plan.includedUsers ?? DEFAULT_INCLUDED_USERS)) || 0;
  const contracted = (plan.addOns ?? []).map((addOn) => ({ addOn, quantity: safeQuantity(addOns[addOn.key]) }));
  const addOnsTotal = (billing: TBillingCycle): number =>
    contracted.reduce((sum, { addOn, quantity }) => sum + quantity * addOn.price[billing], 0);
  const total = (billing: TBillingCycle): number =>
    plan.base[billing] + safeBranches * plan.branch[billing] + extraUsers * plan.extraUser[billing] + addOnsTotal(billing);
  const perMonth = roundCents(total(cycle));
  return {
    base: plan.base[cycle],
    branchesAmount: roundCents(safeBranches * plan.branch[cycle]),
    extraUsers,
    extraUsersAmount: roundCents(extraUsers * plan.extraUser[cycle]),
    addOns: contracted.map(({ addOn, quantity }) => ({ key: addOn.key, quantity, amount: roundCents(quantity * addOn.price[cycle]) })),
    addOnsAmount: roundCents(addOnsTotal(cycle)),
    perMonth,
    perYear: roundCents(perMonth * 12),
    yearlySavings: roundCents((total("monthly") - total("yearly")) * 12),
  };
};
