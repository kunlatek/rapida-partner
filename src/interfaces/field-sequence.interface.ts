/**
 * Código sequencial gerado pelo sistema (ex.: `ABC-01`, `15/2026`), declarado em
 * `IFormInput.sequence`. Só vale em input de texto (`text`, `char`, `nchar`, `varchar`,
 * `varchar2` ou `nvarchar`).
 *
 * Comportamento esperado do gerador:
 * - a tela mostra o campo desabilitado, e o código aparece depois de salvar;
 * - o backend atribui o número no `create` com contador atômico: não repete mesmo com
 *   exclusão do registro ou criação simultânea, e um número usado nunca volta;
 * - o valor enviado pelo cliente é ignorado;
 * - o código não muda no `update`.
 * A conferência de que os campos citados em `format` e `countsWithin` existem no form fica no
 * gerador.
 */
export interface IFieldSequence {
  /**
   * Modelo do código. Precisa trazer o número, `{nº}` ou `{nº:N}` (N dígitos, com zeros à
   * esquerda). Aceita ainda `{campo}` e `{campo.relacionado}`, que vêm do registro, e `{ano}`,
   * o ano da criação. Ex.: `{projectId.identifier}-{nº:2}` e `{nº}/{ano}`.
   */
  format: string;
  /** Campo que define o grupo da contagem. Sem ele, o grupo é o workspace. */
  countsWithin?: string;
  /** A contagem recomeça a cada ano. Sem ele, nunca recomeça. */
  restartsEvery?: "year";
  /** Primeiro número da contagem. Padrão: 1. */
  startsAt?: number;
}
