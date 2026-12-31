import type { ISellerServiceAuth } from "./project-backend.interface";

/**
 * App do entregador visto pela loja (funcionalidade "courierDelivery"). Declarado em IBackend.marketplace.
 *
 * - Webhook de despacho: ao despachar o pedido, o backend da loja chama o backend do app do entregador em `baseUrl`,
 *   assinando um JWT curto (RFC 7523). O backend do entregador o aceita por IBackend.trustedCallers.
 * - Emissor aceito: as rotas do entregador na API da loja (`store-courier/me/*`) passam a aceitar também o JWT emitido
 *   pelo app do entregador (issuer, jwksUri e audience abaixo, no formato de ITrustedCaller), e só nessas rotas.
 */
export interface ICourierApp {
  // Endereço da API do backend do app do entregador, onde a loja entrega o webhook de despacho
  // (ex.: "https://courier-api.gustumo.app/api/v1").
  baseUrl: string;
  // Emissor do JWT dos entregadores aceito na loja; deve bater com IProjectCourier.signing do app.
  issuer: string;
  jwksUri: string;
  audience: string;
  // Algoritmos aceitos. Apenas assimétricos; o gerador assume ["RS256"] se omitido.
  algorithms?: ("RS256" | "ES256")[];
  // Identidade com que a loja assina o webhook para o app. Se omitida, vale IMarketplace.sellerServiceAuth, que
  // então é obrigatório.
  serviceAuth?: ISellerServiceAuth;
}
