import type { TTranslatable } from "./translatable.interface";
import type { IFormCondition } from "./condition.interface";
import type { IFormElement } from "./form.interface";
import type { IBusinessRule } from "./project.interface";

export interface IFormArray {
  type: "array";
  name: string;
  label: TTranslatable;
  elements: IFormElement[];
  tooltip?: TTranslatable;
  conditions?: IFormCondition;
  todo?: string;
  businessRules?: IBusinessRule[];
  elementDescription?: string;
  isRequired?: boolean;
  // Nome de um item, no singular ("dependente"), para "Adicionar dependente",
  // "Dependente 2" e "Remover dependente 2". Sem ele, a tela usa "item".
  itemLabel?: TTranslatable;
  // Só na tela: este array aparece dentro de cada item de outro array do mesmo
  // form. Continua gravado na raiz do registro, com o name dele.
  showInside?: IFormArrayShowInside;
}

/**
 * Sublista agrupada: cada item do array pai escolhe um registro (ex.: um grupo
 * de opções) e mostra os itens deste array que pertencem a ele. Ao escolher no
 * pai, entram todos os registros relacionados; trocar a escolha troca os itens.
 * Ao abrir um registro salvo, a tela mostra só o que foi salvo, e item cujo pai
 * não está na lista cria o item do pai. O mesmo registro não pode ser escolhido
 * em dois itens do pai. parentFieldName e itemFieldName precisam ser
 * autocomplete com optionsApi; o endpoint de busca dos itens é o de itemFieldName.
 */
export interface IFormArrayShowInside {
  // name do array pai, na raiz do form.
  arrayName: string;
  // name do autocomplete do item pai.
  parentFieldName: string;
  // name do autocomplete do item deste array.
  itemFieldName: string;
  // Propriedade do registro buscado em itemFieldName que aponta para o valor do pai.
  relationProperty: string;
  // Propriedade do registro que ordena os itens trazidos (menor primeiro).
  sortProperty?: string;
  // Texto do botão que traz os registros relacionados que faltam no item pai.
  fillMissingLabel: TTranslatable;
  // Mostra, em cada item, um valor do registro escolhido (ex.: o preço padrão).
  hint?: { property: string; label: TTranslatable };
}
