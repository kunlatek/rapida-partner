import type { ISellerServiceAuth } from "./project-backend.interface";
import type { TTranslatable } from "./translatable.interface";

// Agregados que o operador libera ao N3 além de saúde técnica e custo de
// infraestrutura, que sempre vão (D9). "subscriptionRevenue" (MRR, mensalidades
// e inadimplência) e "commission" (GMV, comissão, estornos, recebido e saldo)
// saem separados; o produto híbrido libera os dois (D13).
export type TPortfolioAggregate = "subscribers" | "subscriptionRevenue" | "commission";

// No N2: quem é o N3 e o que ele pode ler.
export interface ISaasPortfolioAccess {
  callerId: string;
  shares?: TPortfolioAggregate[];
}

// No N3: os administrativos (N2) consolidados. O N3 nunca fala com o N1.
export interface ISaasPortfolio {
  administrations: {
    id: string;
    title: TTranslatable;
    apiBaseUrl: string;
    serviceAuth: ISellerServiceAuth;
  }[];
}
