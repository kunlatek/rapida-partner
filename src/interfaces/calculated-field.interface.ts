import type { IConditionElement } from "./condition.interface";

/**
 * Campo calculado: o valor vem de uma fórmula, ninguém digita.
 *
 * Comportamento esperado do gerador: o campo aparece desabilitado e é recalculado ao vivo na
 * tela; o backend recalcula ao criar e ao editar, ignorando o valor enviado pelo cliente.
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
  /** Preenche só quando o campo está vazio (valor padrão calculado). Sem ele, sempre recalcula. */
  onlyWhenEmpty?: boolean;
}
