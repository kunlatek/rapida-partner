import type { TTranslatable } from "./translatable.interface";
import type { IFormCondition } from "./condition.interface";
import type { IBusinessRule } from "./project.interface";
import type { ICalculatedField } from "./calculated-field.interface";

export interface IFormDatePicker {
  type: "datepicker";
  name: string;
  label: TTranslatable;
  placeholder?: TTranslatable;
  tooltip?: TTranslatable;
  minDate?: string;
  maxDate?: string;
  // Nome de outro campo de data do mesmo form: esta data não pode ser anterior a ele. A API
  // recusa com 400 e a tela avisa. O gerador confere que o campo existe e é um datepicker.
  notBefore?: string;
  isDisabled?: boolean;
  isDisabledOnUpdate?: boolean;
  isHidden?: boolean;
  isRequired?: boolean;
  conditions?: IFormCondition;
  todo?: string;
  businessRules?: IBusinessRule[];
  /** Valor calculado por fórmula; o campo aparece desabilitado e o backend recalcula. */
  calculated?: ICalculatedField;
  /** Ajuda do campo: uma frase em linguagem de negócio. Aparece para o usuário na tela e no documento funcional. */
  elementDescription?: string;
  space?: 1 | 2 | 3 | 4;
  // Só em listFilters: vira um filtro de período, com "De" e "Até" e atalhos (hoje, esta
  // semana, este mês, mês passado). Busca os registros com a data dentro do período.
  // Em formulários é ignorado.
  range?: boolean;
  /** Só em formulários: sugere, como atalhos, as datas livres devolvidas por um endpoint. */
  availableDatesApi?: IDatePickerAvailableDatesApi;
}

export interface IDatePickerAvailableDatesApi {
  /** Endpoint que devolve uma lista de datas `AAAA-MM-DD`. */
  endpoint: string;
  /** Parâmetro de query que leva a data inicial da janela (hoje). Padrão: `from`. */
  fromParamName?: string;
  /** Parâmetro de query que leva o tamanho da janela, em dias. Padrão: `days`. */
  daysParamName?: string;
  /** Tamanho da janela, em dias. Padrão: 60. */
  windowDays?: number;
  /** Parâmetro de query que leva o id do registro em edição (para ele não se bloquear). */
  excludeCurrentRecordParam?: string;
  /** Quantas datas aparecem como atalho. Padrão: 14. */
  maxSuggestions?: number;
  /** Recusa, no formulário, data fora da lista devolvida. Padrão: `false`. */
  restrictToAvailable?: boolean;
}
