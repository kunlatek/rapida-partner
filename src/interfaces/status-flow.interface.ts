import type { IConditionElement } from "./condition.interface";
import type { TTranslatable } from "./translatable.interface";

/**
 * Entrada numa situação que exige campos preenchidos.
 *
 * Comportamento esperado do gerador: a API recusa a mudança de situação com 400 e a `message`
 * quando algum dos `fields` está vazio; a tela só oferece a mudança com os campos preenchidos.
 */
export interface IStatusFlowRequirement {
  /** Situações que disparam a exigência: entrar em qualquer uma delas. */
  enteringAny: string[];
  /** Campos do mesmo form que precisam estar preenchidos para entrar na situação. */
  fields: string[];
  /** Texto da recusa. Sem ele, o gerador monta uma mensagem padrão com os campos. */
  message?: TTranslatable;
  /** A exigência só vale quando todas as condições são verdadeiras. Sem `when`, vale sempre. */
  when?: IConditionElement[];
}

/**
 * Ciclo de vida do registro: transições permitidas, exigências de entrada, travas e campos
 * que só o sistema escreve. As cinco partes são independentes, e ao menos uma é obrigatória.
 *
 * Comportamento esperado do gerador:
 * - `startsAt`: o registro nasce nessa situação, e a API ignora a situação enviada ao criar;
 * - `moves`: a API recusa com 400 a transição que não está listada; sem `moves`, qualquer
 *   transição vale. A tela e o kanban só oferecem as transições válidas;
 * - `requires`: ver `IStatusFlowRequirement`;
 * - `lockedIn`: `update` e `delete` de um registro nessas situações respondem 409, e a tela
 *   desabilita o form;
 * - `systemOnly`: campos enviados pelo cliente são descartados; só o sistema os escreve.
 * A conferência de que as situações existem nas opções do campo `field`, e de que os campos
 * citados existem no form, fica no gerador.
 */
export interface IStatusFlow {
  /** Campo do form que guarda a situação do registro (ex.: `status`). */
  field: string;
  /** Situação em que todo registro novo começa. */
  startsAt?: string;
  /** Para cada situação de origem, as situações de destino permitidas. */
  moves?: Record<string, string[]>;
  requires?: IStatusFlowRequirement[];
  /** Situações em que o registro não muda nem é excluído. */
  lockedIn?: string[];
  /** Campos que só o sistema escreve; o que vier do cliente é descartado. */
  systemOnly?: string[];
}
