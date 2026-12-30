import type { TTranslatable } from "./translatable.interface";
import type { EDataType } from "../enums/form.enum";
import type { IFormCondition } from "./condition.interface";
import type { IBusinessRule } from "./project.interface";

export interface IFormAutocomplete {
  type: "autocomplete";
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
  optionsApi?: IOptionsApi;
  optionsApiWithConditions?: IOptionsApi[];
  isMultiple?: boolean;
  /** Com `isMultiple`, o texto digitado que não está nas opções vira um valor novo, guardado como está. */
  allowCustomValues?: boolean;
  businessRules?: IBusinessRule[];
  /** Ajuda do campo: uma frase em linguagem de negócio. Aparece para o usuário na tela e no documento funcional. */
  elementDescription?: string;
  elementsToClearOnValueChange?: string[];
  space?: 1 | 2 | 3 | 4;
}

export interface IOptionsApi {
  endpoint: string;
  labelField: string[];
  valueField: string;
  paramsToFilter: string[];
  paramType: "query" | "path";
  relatedEntity: string;
  populate?: string[];
  formFieldsFilledByApiResponse?: IApiResponseField[];
  filtersFromOtherFormFields?: IApiResponseFieldFilter[];
  isNotKunlatekResponse?: boolean;
  rawQuery?: string;
  conditions?: IFormCondition;
  isExternal?: boolean;
}

export interface IApiResponseField {
  formFieldName: string;
  propertiesFromApiToFillFormField: string[];
  arrayParents?: string[];
}

export interface IApiResponseFieldFilter {
  formFieldName: string;
  filterPropertyName: string;
  conditions?: IFormCondition;
}
