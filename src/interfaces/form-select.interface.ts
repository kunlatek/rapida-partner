import type { TTranslatable } from "./translatable.interface";
import type { IFormCondition } from "./condition.interface";
import type { IOptionsApi } from "./form-autocomplete.interface";
import type { IBusinessRule } from "./project.interface";
import type { EDataType } from "../enums/form.enum";

export interface IFormSelect {
  type: "select";
  name: string;
  dataType: EDataType;
  label: TTranslatable;
  placeholder?: TTranslatable;
  tooltip?: TTranslatable;
  isAutofocus?: boolean;
  isDisabled?: boolean;
  isDisabledOnUpdate?: boolean;
  isHidden?: boolean;
  isRequired?: boolean;
  isUnique?: boolean;
  conditions?: IFormCondition;
  validators?: ("cpf" | "cnpj")[];
  todo?: string;
  isMultiple?: boolean;
  options?: ISelectOption[];
  /** Valor inicial do campo ao criar um registro: o `value` de uma opção (texto, número ou booleano) ou, com `isMultiple`, uma lista deles. */
  defaultValue?: string | number | boolean | (string | number | boolean)[];
  optionsApi?: IOptionsApi;
  /** Opções que mudam conforme o valor de outro campo do mesmo formulário. Exclui `options` e `optionsApi`. */
  optionsDependentOn?: ISelectDependentOptions;
  businessRules?: IBusinessRule[];
  /** Ajuda do campo: uma frase em linguagem de negócio. Aparece para o usuário na tela e no documento funcional. */
  elementDescription?: string;
  space?: 1 | 2 | 3 | 4;
}

export interface ISelectOption {
  label: TTranslatable;
  value: string | number | boolean;
  isDisabled?: boolean;
  isSelected?: boolean;
}

/**
 * Opções de um `select` derivadas de outro campo do mesmo formulário.
 * Informe exatamente uma fonte: `optionsByValue` (opções fixas por valor do campo) ou
 * `stringListApi` (endpoint que devolve uma lista de textos).
 */
export interface ISelectDependentOptions {
  /** `name` do campo do mesmo formulário de que as opções dependem. */
  dependsOn: string;
  /** Opções fixas por valor de `dependsOn` (a chave é o valor em texto). Ex.: `{ weekly: [...], monthly: [...] }`. */
  optionsByValue?: Record<string, ISelectOption[]>;
  /** Endpoint que devolve uma lista de textos (ex.: horários "HH:MM"); cada texto vira uma opção. */
  stringListApi?: ISelectStringListApi;
  /** Esvazia o valor escolhido quando ele deixa de existir nas opções novas. Padrão: `true`. */
  clearInvalidValue?: boolean;
}

export interface ISelectStringListApi {
  endpoint: string;
  /** Nome do parâmetro de query que leva o valor do campo `dependsOn`. */
  paramName: string;
  /** Formato do valor enviado: `isoDate` converte `DD/MM/AAAA` (ou `AAAA-MM-DD`) para `AAAA-MM-DD`. Padrão: `raw`. */
  paramValueFormat?: "raw" | "isoDate";
  /** Nome do parâmetro de query que leva o id do registro em edição (para ele não se bloquear); vazio quando é criação. */
  excludeCurrentRecordParam?: string;
}
