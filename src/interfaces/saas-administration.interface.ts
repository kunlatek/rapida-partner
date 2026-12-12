import type { ISellerServiceAuth } from "./project-backend.interface";
import type { TTranslatable } from "./translatable.interface";

export interface ISaasAdministration {
  products: {
    id: string;
    title: TTranslatable;
    apiBaseUrl: string;
    serviceAuth: ISellerServiceAuth;
  }[];
  // Operador que emite a NFS-e da mensalidade. CNPJ sem pontuação.
  billingIssuer: { cnpj: string };
}
