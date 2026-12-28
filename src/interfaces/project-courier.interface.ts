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
export interface IProjectCourier {
  // Endereço da API do backoffice das lojas (ex.: "https://api.gustumo.app/api/v1"), onde ficam os convites, os
  // pedidos despachados e o código de entrega.
  storeBaseUrl: string;
  webPush: IWebPushCredentials;
}
