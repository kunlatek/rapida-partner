/**
 * Totem de autoatendimento, declarado no módulo que abre o grupo de menu do totem: o gerador cria os pontos de
 * autoatendimento, os totens, as configurações e as rotas /totem/*. A venda segue o caminho da venda do balcão,
 * com salesChannel "totem" e sem turno de caixa. Exige flows.authentication, flows.permission, o quadro de
 * pedidos (storeOrdersBoard) e os formulários /products, /stock-outs e /product-selling-settings.
 */
export interface ISelfCheckout {
  // key do adicional em flows.workspaceSignup.plan.addOns: cada totem ativo ocupa uma unidade contratada e o
  // menu só aparece para quem contratou. Sem ele, não há limite de aparelhos.
  addOn?: string;
}
