import type { TMonetization } from "./monetization.interface";
import type { ISaasPortfolioAccess } from "./saas-portfolio.interface";
import type { ISellerServiceAuth } from "./project-backend.interface";
import type { TTranslatable } from "./translatable.interface";

export interface ISaasAdministration {
  products: {
    id: string;
    title: TTranslatable;
    apiBaseUrl: string;
    serviceAuth: ISellerServiceAuth;
    monetization?: TMonetization;
  }[];
  // Operador que emite a NFS-e da mensalidade. CNPJ sem pontuação.
  billingIssuer: { cnpj: string };
  // Libera o contrato de portfólio para o N3.
  portfolio?: ISaasPortfolioAccess;
}
