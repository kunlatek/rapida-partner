/**
 * Quem enxerga, dentro do workspace, os registros das entidades de um módulo
 * (IModule.recordScope).
 *
 * - "workspace" (o padrão, igual a não declarar): todo membro com permissão no
 *   módulo vê todos os registros do workspace.
 * - "creator": cada membro só lista, lê, altera e exclui os registros que ele
 *   mesmo criou (createdBy), inclusive nas somas e agregações. Serve para um
 *   workspace central com membros que não podem ver os dados uns dos outros
 *   (ex.: revendedores de um clube de vendas).
 *
 * Com "creator", quem tem o papel 'owner' ou um dos papéis de bypassRoles
 * (pelo nome do papel) continua vendo todos os registros. Chamadas de serviço
 * confiável (IBackend.trustedCallers) não são filtradas. Numa rota pública
 * anônima, sem login, a entidade não devolve registro nenhum.
 */
export interface IRecordScope {
  type: "workspace" | "creator";
  bypassRoles?: string[];
}
