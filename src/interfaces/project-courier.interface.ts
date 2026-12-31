/**
 * Credenciais do Web Push (VAPID) que avisam o entregador de um chamado, mesmo com o app fechado. Vão para o .env
 * do backend do entregador. Importe de constants/secrets.
 */
export interface IWebPushCredentials {
  // Contato do remetente, no formato exigido pelo protocolo ("mailto:..." ou URL https).
  subject: string;
  publicKey: string;
  privateKey: string;
}

/**
 * App do entregador (skeleton "courier"). O entregador entra por convite de uma loja, e o mesmo entregador pode
 * ser convidado por várias lojas. O acerto com ele fica fora do sistema.
 */
export interface ICourierSigningIdentity {
  // Valor da claim "iss" dos JWTs que o backend do entregador emite; deve bater com ICourierApp.issuer na loja.
  issuer: string;
  // Valor da claim "aud" desses JWTs (identifica a API da loja); deve bater com ICourierApp.audience na loja.
  audience: string;
  // Chave privada RSA (PEM) com que o backend assina o JWT dos entregadores. Importe de constants/secrets.
  privateKey: string;
  // "kid" publicado no JWKS do backend do entregador; padrão "courier-key".
  keyId?: string;
}

export interface IProjectCourier {
  // Endereço da API do backoffice das lojas (ex.: "https://api.gustumo.app/api/v1"), onde ficam os convites, os
  // pedidos despachados e o código de entrega.
  storeBaseUrl: string;
  webPush: IWebPushCredentials;
  // Identidade de assinatura do backend do entregador: os usuários do app têm cadastro próprio (exigido o código do
  // convite), o backend emite o JWT RS256 deles e publica o JWKS, e a API da loja aceita esse emissor só nas rotas do
  // entregador (ICourierApp na loja). Os mesmos dados servem de identidade do app perante a loja. Opcional: sem ele, o
  // contrato continua o de antes.
  signing?: ICourierSigningIdentity;
}
