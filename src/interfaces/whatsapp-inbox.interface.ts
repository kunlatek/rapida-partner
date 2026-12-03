/**
 * Caixa de entrada do WhatsApp, declarada no módulo que tem os componentes do WhatsApp. Sem esta
 * declaração, o gerador produz exatamente o mesmo código de antes. Exige flows.authentication,
 * flows.permission, credenciais de WhatsApp no backend ativo e os fluxos de WhatsApp válidos.
 */
export interface IWhatsappInbox {
  // Respostas automáticas por workspace (palavra-chave, fora do horário, boas-vindas) e a tela de configuração.
  autoReplies?: boolean;
  // Cobrança Pix pela conversa, com ligação opcional à conta a receber do contato.
  pix?: boolean;
  // id de um stageBoard do projeto: a conversa mostra o registro dele ligado ao contato (pela pessoa ou empresa)
  // num painel ao lado, com a etapa, o valor e as ações do quadro, e a lista mostra a etapa de cada conversa.
  stageBoardId?: string;
}
