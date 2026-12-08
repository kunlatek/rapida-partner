/**
 * Canais de venda externos (apps de entrega). Declarado no módulo que mostra o item "Canais de venda" no menu
 * (grupo Integrações). Os pedidos do canal entram no mesmo quadro de pedidos da loja.
 */
export interface ISalesChannels {
  // 99Food (DiDi Food Open Platform). Exige o quadro de pedidos (sem agenda), login, permissões e
  // backend.food99 com as credenciais do integrador.
  food99?: IFood99Channel;
  // iFood (Merchant API). Mesmas exigências, com backend.ifood. Os dois canais funcionam juntos ou sozinhos.
  ifood?: IIfoodChannel;
}

export interface IIfoodChannel {
  // Valor inicial do aceite automático de cada loja (padrão true: o iFood exige a confirmação em 8 minutos).
  autoAccept?: boolean;
}

export interface IFood99Channel {
  // Valor inicial do aceite automático de cada loja (padrão true: a 99 cancela o pedido não aceito em 5 minutos).
  // Cada loja muda na tela.
  autoAccept?: boolean;
  // Intervalo da consulta dos avisos de pedidos da 99, em segundos (padrão 15, mínimo 5).
  pollSeconds?: number;
}

/**
 * Credenciais da Kunlatek como integradora na 99 (iguais para todas as lojas). Importe de constants/secrets.
 * O token de cada loja não entra aqui: nasce no sistema quando o lojista conecta e autoriza na 99.
 */
export interface IFood99Credentials {
  appId: string;
  appSecret: string;
  // Endereço da API da 99 (padrão https://openapi.99food.com).
  baseUrl?: string;
}

/**
 * Tipo do app no Portal do Desenvolvedor iFood: "distributed" (padrão, cada lojista autoriza por código) ou
 * "centralized" (só as lojas da própria conta; use apenas em teste, pois todo workspace vê as lojas do app).
 */
export type TIfoodAppType = "distributed" | "centralized";

/**
 * Credenciais da Kunlatek como integradora no iFood. Importe de constants/secrets. Os tokens de cada loja não
 * entram aqui: nascem no sistema quando o lojista conecta e autoriza no iFood.
 */
export interface IIfoodCredentials {
  clientId: string;
  clientSecret: string;
  appType?: TIfoodAppType;
  // Endereço da API do iFood (padrão https://merchant-api.ifood.com.br).
  baseUrl?: string;
}
