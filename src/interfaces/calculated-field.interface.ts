import type { IConditionElement } from "./condition.interface";

/**
 * Campo calculado por fórmula, com preenchimento automático ou valor inicial editável.
 *
 * Por padrão, a tela desabilita o campo e recalcula ao vivo. Ao criar ou editar, o backend
 * ignora o valor enviado pelo cliente. Com `onlyWhenEmpty: true`, o campo continua editável
 * e o backend preserva valores preenchidos, inclusive zero. Nos dois modos, `when` controla
 * quando a fórmula se aplica.
 * A conferência de que os nomes citados na fórmula existem no form fica no gerador.
 */
export interface ICalculatedField {
  /**
   * Texto numa gramática fechada, como uma fórmula de planilha. Aceita:
   * - nomes de campos do mesmo form e números;
   * - `+ - * /` e parênteses;
   * - `soma(<campo array>, <expressão sobre os campos do item>)`;
   * - no `datepicker`, `<campo de data> + N dias`.
   */
  formula: string;
  /**
   * Quando a fórmula vale. Sem `when`, vale sempre. As condições são lidas da primeira à última e
   * ligadas pelo `logicalOperator` da condição **anterior**: `"||"` liga com "ou"; ausente, `"&&"`,
   * `"!"` e `"nor"` ligam com "e" (o gerador não trata `"!"` nem `"nor"` como negação aqui). Não há
   * parênteses: vale a precedência de uma expressão comum, em que "e" é resolvido antes de "ou".
   * `key` é um campo do próprio form (não aceita `array`, nem campo de item de lista). Com uma só
   * condição, o operador dela não muda nada.
   */
  when?: IConditionElement[];
  /** Se verdadeiro, aplica a fórmula apenas se o campo estiver vazio. */
  onlyWhenEmpty?: boolean;
}
