import type { TTranslatable } from "./translatable.interface";
import type { IFormCondition } from "./condition.interface";
import type { IBusinessRule } from "./project.interface";

export interface IFormNumericInput {
  type: "numeric";
  name: string;
  label: TTranslatable;
  placeholder?: TTranslatable;
  tooltip?: TTranslatable;
  prefix?: string;
  suffix?: string;
  decimalScale?: number;
  fixedDecimalScale?: boolean;
  thousandSeparator?: boolean;
  // Limites e passo do valor (equivalentes a min/max/step do input numérico).
  min?: number;
  max?: number;
  step?: number;
  isDisabled?: boolean;
  isDisabledOnUpdate?: boolean;
  isHidden?: boolean;
  isRequired?: boolean;
  isUnique?: boolean;
  conditions?: IFormCondition;
  todo?: string;
  businessRules?: IBusinessRule[];
}
