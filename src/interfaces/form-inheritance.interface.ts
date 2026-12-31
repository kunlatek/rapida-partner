import type { IFormCondition } from "./condition.interface";
import type { IForm } from "./form.interface";
import type { IBusinessRule } from "./project.interface";

export interface IFormInheritance {
  type: "inheritance";
  name?: string;
  form: IForm;
  conditions?: IFormCondition;
  todo?: string;
  businessRules?: IBusinessRule[];
  /** Ajuda do campo: uma frase em linguagem de negócio. Aparece para o usuário na tela e no documento funcional. */
  elementDescription?: string;
}
