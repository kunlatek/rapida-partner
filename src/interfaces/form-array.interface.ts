import type { TTranslatable } from "./translatable.interface";
import type { IFormCondition } from "./condition.interface";
import type { IFormElement } from "./form.interface";
import type { IBusinessRule } from "./project.interface";
import type { TMeasureUnit } from "./recipe.interface";

export interface IFormArray {
  type: "array";
  name: string;
  label: TTranslatable;
  elements: IFormElement[];
  tooltip?: TTranslatable;
  conditions?: IFormCondition;
  todo?: string;
  businessRules?: IBusinessRule[];
  /** Ajuda do campo: uma frase em linguagem de negócio. Aparece para o usuário na tela e no documento funcional. */
  elementDescription?: string;
  isRequired?: boolean;
  // Nome de um item, no singular ("dependente"), para "Adicionar dependente",
  // "Dependente 2" e "Remover dependente 2". Sem ele, a tela usa "item".
  itemLabel?: TTranslatable;
  // Só na tela: este array aparece dentro de cada item de outro array do mesmo
  // form. Continua gravado na raiz do registro, com o name dele.
  showInside?: IFormArrayShowInside;
  // Só na tela: em cada item, a unidade da quantidade, a conversão (ex.: 0,15 kg = 150 g) e um aviso quando a
  // quantidade parece grande demais. Vale também no array que aparece dentro de outro (showInside).
  quantityHint?: IFormArrayQuantityHint;
  // Só na tela: mostra o array como uma semana pronta, com os 7 dias, um interruptor aberto/fechado por dia,
  // vários intervalos por dia, copiar horário para outros dias e um resumo. O dado salvo continua sendo a lista
  // de itens do array (um por intervalo), então nada muda no banco nem no backend.
  weeklySchedule?: IFormArrayWeeklySchedule;
}

/**
 * Horário semanal: cada item do array é um intervalo aberto num dia. Dia fechado é nenhum item daquele dia.
 * Sem nenhum item, a regra de quem lê a lista decide (na loja, fica sempre aberta). O valor do dia é um de
 * "sunday" a "saturday" (TStoreWeekday) e as horas são "HH:MM"; fechar antes de abrir atravessa a meia-noite.
 */
export interface IFormArrayWeeklySchedule {
  // name do campo do dia da semana no item (select ou texto).
  weekdayFieldName: string;
  // name do campo "abre às" no item (input TIME).
  opensAtFieldName: string;
  // name do campo "fecha às" no item (input TIME).
  closesAtFieldName: string;
  // Aviso mostrado quando nenhum dia tem intervalo (ex.: "Sem nenhum dia aberto, a loja fica sempre aberta.").
  // Sem ele, a tela só diz que nenhum dia está aberto.
  emptyNotice?: TTranslatable;
}

/**
 * Ajuda da quantidade de cada item: a unidade vem do registro escolhido no autocomplete do item (ex.: o insumo
 * em kg). A quantidade é digitada nessa unidade; a tela mostra o equivalente (kg ↔ g, l ↔ ml, mg → g) para o
 * usuário conferir a conta e avisa quando ela passa do limite da unidade.
 */
export interface IFormArrayQuantityHint {
  // name do autocomplete do item (com optionsApi); o registro escolhido nele traz a unidade.
  recordFieldName: string;
  // Propriedade do registro com a unidade (TMeasureUnit), ex.: "saleMeasure".
  unitProperty: string;
  // name do campo com a quantidade.
  quantityFieldName: string;
  // Aviso quando a quantidade, na unidade do registro, passa deste valor. Ex.: { kg: 5, l: 5 }.
  warnAbove?: Partial<Record<TMeasureUnit, number>>;
  // A unidade está em outro registro, apontado pelo escolhido (ex.: a opção aponta o insumo em supplyProductId;
  // a unidade é a do insumo). Sem ele, a unidade é do próprio registro escolhido.
  unitRecord?: IFormArrayQuantityHintUnitRecord;
  // Quantidade obrigatória quando o item tem unidade (com unitRecord: quando o registro aponta um). O form não
  // salva com ela vazia.
  isRequired?: boolean;
  // Texto do item cujo registro não aponta unitRecord (ex.: "Esta opção não baixa insumo."): a quantidade não é usada.
  withoutUnitLabel?: TTranslatable;
}

export interface IFormArrayQuantityHintUnitRecord {
  // Propriedade do registro escolhido com o id do registro da unidade (ex.: "supplyProductId").
  idProperty: string;
  // Endpoint para buscar esses registros (ex.: "/products").
  endpoint: string;
  // Campo do id nos registros buscados. Padrão "_id".
  valueField?: string;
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
