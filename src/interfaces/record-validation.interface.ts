import type { IConditionElement } from "./condition.interface";
import type { TTranslatable } from "./translatable.interface";

/**
 * Vigências que não se cruzam: dois registros do mesmo grupo não podem ter períodos que se
 * sobrepõem. Fim vazio quer dizer em aberto.
 */
export interface IRecordNoOverlap {
  /** Campo de data em que a vigência começa. */
  start: string;
  /** Campo de data em que a vigência termina. Vazio = em aberto. */
  end: string;
  /** Campos que definem o grupo: só registros com o mesmo valor neles são comparados. */
  sameValueIn?: string[];
}

/**
 * Soma limitada dentro de um grupo: a soma do campo nos registros do grupo, mais o valor novo,
 * não passa de `max`.
 */
export interface IRecordSumAtMost {
  /** Campo numérico que é somado. */
  field: string;
  /** Teto da soma. */
  max: number;
  /** Campos que definem o grupo: só registros com o mesmo valor neles entram na soma. */
  sameValueIn?: string[];
  /** A soma só vale quando todas as condições são verdadeiras. Sem `when`, vale sempre. */
  when?: IConditionElement[];
}

/**
 * Validação que olha além do próprio campo, declarada em `IContractRequest.validations`. Cada
 * item traz exatamente uma entre `noOverlap` e `sumAtMost`.
 *
 * Comportamento esperado do gerador:
 * - o grupo é sempre dentro do workspace, e os registros excluídos (soft delete) não contam;
 * - `sumAtMost` soma os registros do grupo sem o próprio registro e sem os excluídos;
 * - a API recusa com 400 e a `message`, avaliando no `create` e no `update` o corpo somado ao
 *   registro salvo (um `PATCH` parcial não escapa da validação);
 * - a tela mostra o mesmo aviso.
 * A conferência de que os campos citados existem no form fica no gerador.
 */
export interface IRecordValidation {
  noOverlap?: IRecordNoOverlap;
  sumAtMost?: IRecordSumAtMost;
  /** Texto da recusa. Sem ele, o gerador monta uma mensagem padrão. */
  message?: TTranslatable;
}
