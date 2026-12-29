import type { TTranslatable } from "./translatable.interface";
import type { IFormCondition } from "./condition.interface";
import type { IFormElement } from "./form.interface";
import type { IBusinessRule } from "./project.interface";
import type { IStorefrontPreview } from "./store-settings.interface";

export interface IFormTab {
  type: "tab";
  todo?: string;
  id: string;
  tabs: {
    id: string;
    title: TTranslatable;
    elements: IFormElement[];
    conditions?: IFormCondition;
    // Prévia da loja ao lado dos campos da aba, atualizada enquanto o form é editado.
    storefrontPreview?: IStorefrontPreview;
  }[];
  conditions?: IFormCondition;
  businessRules?: IBusinessRule[];
  /** Ajuda do campo: uma frase em linguagem de negócio. Aparece para o usuário na tela e no documento funcional. */
  elementDescription?: string;
}